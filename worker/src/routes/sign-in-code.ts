import { z } from "zod";
import { createRouter, requireSameOrigin } from "../app";
import { getLimits } from "../config";
import { claimCounter } from "../email/budget";
import { ApiError, readJson } from "../lib/api-error";
import { hashIp } from "../lib/crypto";
import { clientIp, ipNetwork } from "../lib/http";
import { askedLocale, requestLocale } from "../lib/i18n";
import { dayKey } from "../lib/time";
import { captureError } from "../ops/errors";
import { isEmail } from "../pipeline/deliver";
import { claimAtSignIn, signedInAs } from "../pipeline/claim-at-sign-in";
import { sendSignInCode, signInWithCode, type CodeError } from "../pipeline/sign-in-code";

/**
 * Signing in with a one-time code sent by email, for addresses sendm8 already knows (pipeline/code-account.ts).
 * Public, so it's mounted before /api, whose middleware wants a signed-in user. Same-origin only, like the
 * dashboard's API: a page elsewhere can't ask for codes in a visitor's name, nor sign them in to an account
 * of its choosing.
 *
 * Nothing either route answers depends on the address: not the status, not the error, not the time taken.
 * Asking for a code always gets the same answer before anything is looked up; using one fails the same way
 * for an address that got a code and one that got a decoy. Only the per-IP limits answer differently, and
 * they don't look at the address.
 */
export const signInCodeRoutes = createRouter();

signInCodeRoutes.use("*", requireSameOrigin);

// A limit of 0 codes per inbox turns signing in with a code off (for a self-hosted copy without email, say).
// The answer is the same for every address, so it gives nothing away.
signInCodeRoutes.use("*", async (c, next) => {
  if (getLimits(c.env).signInCodesPerInboxPerDay <= 0) throw new ApiError(404, "sign_in_codes_off", "Signing in with a code is turned off here.");
  await next();
});

const tooMany = () => new ApiError(429, "rate_limited", "Slow down a little. Try again in a minute.");

/** Per IP, per minute where Cloudflare's rate limiter is bound (it isn't everywhere: the Docker build has its own, some setups none). */
async function limitPerMinute(env: Env, action: string, ipHash: string | null) {
  const limited = await env.RL_PUBLIC_ACTIONS?.limit({ key: `${action}:${ipHash ?? "unknown"}` });
  if (limited?.success === false) throw tooMany();
}

/** Who's asking, for the per-IP limits: an IPv6 /64 counts as one, as for new endpoints (lib/http ipNetwork). */
async function networkHash(env: Env, request: Request) {
  const ip = clientIp(request);
  return hashIp(env.IP_HASH_SECRET, ip ? ipNetwork(ip) : null);
}

const sendBody = z.object({ email: z.email().max(254).refine(isEmail), lang: z.string().max(10).optional() });

signInCodeRoutes.post("/send", async (c) => {
  const { email, lang } = await readJson(c.req.raw, sendBody);
  const ipHash = await networkHash(c.env, c.req.raw);
  await limitPerMinute(c.env, "sign-in-code", ipHash);
  const now = Date.now();
  // A daily count in D1 too, which holds wherever the Worker runs.
  if (!(await claimCounter(c.env.DB, "sign_in_code_ip", ipHash ?? "unknown", dayKey(now), getLimits(c.env).signInCodeRequestsPerIpPerDay))) throw tooMany();

  const locale = askedLocale(lang) ?? requestLocale(c.req.raw);
  c.executionCtx.waitUntil(sendSignInCode(c.env, email, locale, now).catch((error) => captureError(c.env, error, { where: "sign-in code" })));
  return c.json({ data: { sent: true } });
});

const verifyBody = z.object({ email: z.email().max(254).refine(isEmail), code: z.string().max(20) });

const CODE_ERRORS: Record<CodeError, string> = {
  invalid_code: "That code isn't right. Check it and try again, or send a new one.",
  code_expired: "That code has expired. Send a new one.",
  too_many_attempts: "Too many wrong tries for that code. Send a new one.",
};

signInCodeRoutes.post("/verify", async (c) => {
  const { email, code } = await readJson(c.req.raw, verifyBody);
  await limitPerMinute(c.env, "sign-in-verify", await networkHash(c.env, c.req.raw));
  // Spaces and dashes are how people copy codes; anything else that isn't six digits is wrong whoever asks.
  const digits = code.replace(/[\s-]/g, "");
  if (!/^\d{6}$/.test(digits)) throw new ApiError(400, "invalid_code", CODE_ERRORS.invalid_code);

  const result = await signInWithCode(c.env, c.req.raw.headers, email, digits);
  if (!result.ok) throw new ApiError(400, result.error, CODE_ERRORS[result.error]);
  await claimAtSignIn(c.env, c.executionCtx, await signedInAs(result.res));
  // Better Auth's session cookies, exactly as it set them. The /api middleware adds the signed-in marker.
  const res = c.json({ data: { signedIn: true } });
  for (const cookie of result.res.headers.getSetCookie()) res.headers.append("set-cookie", cookie);
  return res;
});
