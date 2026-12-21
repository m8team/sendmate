import { HEARD_FROM_DETAIL_MAX, HEARD_FROM_DETAIL_MINUTES, HEARD_FROM_SOURCES, heardFromGroup, type EmailSettingsDto, type HeardFrom } from "@sendm8/shared";
import { LOCALES } from "@sendm8/shared/i18n";
import { eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { createRouter } from "../../app";
import { getLimits } from "../../config";
import { getDb } from "../../db/client";
import { userSettings } from "../../db/schema";
import { instantEmailsUsedToday } from "../../email/budget";
import { listResendDomains, validateResendKey } from "../../email/resend";
import { ApiError, readJson } from "../../lib/api-error";
import { decryptSecret, encryptSecret } from "../../lib/secrets";
import { alertHeardFrom } from "../../ops/events";
import { isEmail } from "../../pipeline/deliver";

export const settingsRoutes = createRouter();

// The legacy AI answers are still accepted (an old cached dashboard may send one) and stored as ai_tool.
const heardFromSchema = z.object({
  source: z.enum([...HEARD_FROM_SOURCES, "skipped"]).transform(heardFromGroup),
  detail: z.string().trim().max(HEARD_FROM_DETAIL_MAX).optional(),
});

/**
 * Saves the answer to "How did you hear about sendm8?" (or that they skipped it), so it's asked once. The
 * dashboard saves it on one tap. The answer is written once and never switched afterwards: it's what the
 * admin counts, and a second tab or a replayed request mustn't rewrite it. A repeat gets the stored answer back.
 */
settingsRoutes.put("/heard-from", async (c) => {
  const input = await readJson(c.req.raw, heardFromSchema);
  const user = c.get("user");
  const answered = input.source !== "skipped";
  const values = { heardFrom: input.source, heardFromDetail: answered ? input.detail || null : null, heardFromAt: Date.now() };
  const db = getDb(c.env);
  const written = await db
    .insert(userSettings)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: userSettings.userId, set: values, setWhere: isNull(userSettings.heardFrom) })
    .returning({ heardFrom: userSettings.heardFrom });
  if (written.length === 0) {
    const stored = await db.select({ heardFrom: userSettings.heardFrom }).from(userSettings).where(eq(userSettings.userId, user.id)).get();
    return c.json({ data: { heardFrom: stored?.heardFrom ?? input.source } });
  }
  if (input.source !== "skipped") alertHeardFrom(c.env, user, input.source, values.heardFromDetail);
  return c.json({ data: { heardFrom: input.source } });
});

const heardFromDetailSchema = z.object({ detail: z.string().trim().max(HEARD_FROM_DETAIL_MAX) });

/**
 * The few words under an answer (which AI tool, who to thank), added or changed after the one tap. Only
 * for HEARD_FROM_DETAIL_MINUTES after answering, while the question is still on screen; after that the
 * answer is fixed. Empty clears them. A skip has nothing to add to.
 */
settingsRoutes.patch("/heard-from", async (c) => {
  const { detail } = await readJson(c.req.raw, heardFromDetailSchema);
  const user = c.get("user");
  const updated = await c.env.DB.prepare(
    `UPDATE user_settings SET heard_from_detail = ?1
     WHERE user_id = ?2 AND heard_from IS NOT NULL AND heard_from != 'skipped' AND heard_from_at > ?3
     RETURNING heard_from AS heardFrom`,
  )
    .bind(detail || null, user.id, Date.now() - HEARD_FROM_DETAIL_MINUTES * 60_000)
    .first<{ heardFrom: HeardFrom }>();
  if (!updated) throw new ApiError(409, "heard_from_fixed", "There's no answer to add to, or it was given too long ago to change.");
  if (detail) alertHeardFrom(c.env, user, updated.heardFrom, detail);
  return c.json({ data: { heardFromDetail: detail || null } });
});

const localeSchema = z.object({ locale: z.enum(LOCALES) });

/** The dashboard's language. Their emails are written in it too. */
settingsRoutes.put("/locale", async (c) => {
  const { locale } = await readJson(c.req.raw, localeSchema);
  await getDb(c.env)
    .insert(userSettings)
    .values({ userId: c.get("user").id, locale })
    .onConflictDoUpdate({ target: userSettings.userId, set: { locale } });
  return c.json({ data: { locale } });
});

settingsRoutes.get("/email", async (c) => {
  const db = getDb(c.env);
  const userId = c.get("user").id;
  const limits = getLimits(c.env);
  const [settings, instantToday] = await Promise.all([
    db.select().from(userSettings).where(eq(userSettings.userId, userId)).get(),
    instantEmailsUsedToday(c.env.DB, userId, Date.now()),
  ]);

  const body: EmailSettingsDto = {
    byok: {
      configured: Boolean(settings?.resendKeyEnc),
      keyHint: settings?.resendKeyHint ?? null,
      from: settings?.resendFrom ?? null,
      healthy: Boolean(settings?.resendKeyEnc) && !settings?.resendKeyError,
      error: settings?.resendKeyError ?? null,
    },
    usage: { instantToday, instantLimit: limits.instantEmailsPerUserPerDay },
    digestHourUtc: limits.digestHourUtc,
  };
  return c.json({ data: body });
});

/** Accepts `you@domain.com` or `Your Name <you@domain.com>`. */
function parseFrom(value: string): { from: string; address: string } | null {
  const from = value.replace(/[\r\n]/g, "").trim();
  const match = from.match(/^(?:[^<>]{1,100}<([^<>]+)>|([^<>\s]+))$/);
  const address = (match?.[1] ?? match?.[2])?.trim();
  return isEmail(address) ? { from, address } : null;
}

const byokSchema = z.object({
  apiKey: z.string().trim().regex(/^re_[A-Za-z0-9_-]{8,200}$/, "must be a Resend API key (starts with re_)"),
  from: z.string().max(200),
});

settingsRoutes.put("/resend", async (c) => {
  const input = await readJson(c.req.raw, byokSchema);
  const parsed = parseFrom(input.from);
  if (!parsed) throw new ApiError(422, "validation_failed", 'from: use an address like "Your Name <hello@yourdomain.com>".');

  const validation = await validateResendKey(input.apiKey, parsed.address);
  if (!validation.ok) throw new ApiError(422, "resend_key_invalid", validation.error);

  const db = getDb(c.env);
  const userId = c.get("user").id;
  const values = {
    resendKeyEnc: await encryptSecret(c.env, input.apiKey),
    resendKeyHint: `re_••••${input.apiKey.slice(-4)}`,
    resendFrom: parsed.from,
    resendVerifiedAt: Date.now(),
    resendKeyError: null,
  };
  await db
    .insert(userSettings)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: userSettings.userId, set: values });

  return c.json({ data: { keyHint: values.resendKeyHint, from: values.resendFrom, restricted: validation.restricted } });
});

async function storedKey(env: Env, userId: string) {
  const settings = await getDb(env).select().from(userSettings).where(eq(userSettings.userId, userId)).get();
  if (!settings?.resendKeyEnc) throw new ApiError(404, "resend_not_configured", "Add a Resend API key first.");
  return { settings, apiKey: await decryptSecret(env, settings.resendKeyEnc) };
}

/** Changes the sender address using the stored key, without re-entering it. */
settingsRoutes.patch("/resend", async (c) => {
  const input = await readJson(c.req.raw, z.object({ from: z.string().max(200) }));
  const parsed = parseFrom(input.from);
  if (!parsed) throw new ApiError(422, "validation_failed", 'from: use an address like "Your Name <hello@yourdomain.com>".');

  const userId = c.get("user").id;
  const { apiKey } = await storedKey(c.env, userId);
  const validation = await validateResendKey(apiKey, parsed.address);
  if (!validation.ok) throw new ApiError(422, "resend_key_invalid", validation.error);

  await getDb(c.env)
    .update(userSettings)
    .set({ resendFrom: parsed.from, resendVerifiedAt: Date.now(), resendKeyError: null })
    .where(eq(userSettings.userId, userId));
  return c.json({ data: { from: parsed.from, restricted: validation.restricted } });
});

/** Verified sending domains for the stored key, for the "from" picker. */
settingsRoutes.get("/resend/domains", async (c) => {
  const { apiKey } = await storedKey(c.env, c.get("user").id);
  const list = await listResendDomains(apiKey);
  if (!list.ok) throw new ApiError(502, "resend_unavailable", list.error);
  return c.json({ data: { restricted: list.restricted, domains: list.domains.filter((d) => d.status === "verified").map((d) => d.name) } });
});

settingsRoutes.delete("/resend", async (c) => {
  const db = getDb(c.env);
  await db
    .update(userSettings)
    .set({ resendKeyEnc: null, resendKeyHint: null, resendFrom: null, resendVerifiedAt: null, resendKeyError: null })
    .where(eq(userSettings.userId, c.get("user").id));
  return c.body(null, 204);
});
