import type { Context } from "hono";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import type { ListSignUpSuccess } from "@sendm8/shared";
import { DEFAULT_LOCALE, detectLocale, messagesFor } from "@sendm8/shared/i18n";
import { createRouter, type AppEnv } from "../app";
import { getLimits } from "../config";
import { getDb, type BatchItem, type BatchList, type FormRow } from "../db/client";
import { blocklist, forms, subscribers, usageDaily } from "../db/schema";
import { hashIp } from "../lib/crypto";
import { inboxKey, ownDomain, plusBase, undeliverableDomain } from "../lib/email-address";
import { clientIp, escapeHtml, hostAllowed, ipNetwork, isLocalHost, requestHost, wantsJson } from "../lib/http";
import { newId } from "../lib/ids";
import { listCap } from "../lib/list-cap";
import { decryptSecret } from "../lib/secrets";
import { hostAndParents, siteBlockKeys } from "../lib/site-block";
import { statusUrl } from "../lib/status-link";
import { newEndpointsPause } from "../lib/switches";
import { dayKey, hourKey } from "../lib/time";
import { verifyTurnstile } from "../lib/turnstile";
import { LOAD_SHED_SCOPE } from "../lib/usage";
import { captureError } from "../ops/errors";
import { alertFormCreated, alertNewFormsPaused, alertNewFormsSurge } from "../ops/events";
import { renderPage, stamp } from "../pages/layout";
import { domainBouncing, domainBouncingError } from "../pipeline/bounce-breaker";
import { claimDomainForm, domainFormsError, releaseDomainForm } from "../pipeline/domain-forms";
import { isEmail } from "../pipeline/deliver";
import { listCapLevel, sendListCapWarning } from "../pipeline/limit-warnings";
import { alertIfListSurging, noteSensitiveFields, sensitiveFields, surgeCheckDue } from "../pipeline/list-watch";
import { SubmitError } from "../pipeline/errors";
import { parseSubmission } from "../pipeline/parse";
import { MAX_SOURCE_LENGTH, readSignUp, signUpEmail, type SignUp } from "../pipeline/sign-up";
import { assessSpam, disposableDomain } from "../pipeline/spam";
import { isTestFlag, TEST_HEADER } from "../pipeline/test-submission";
import {
  claimZeroSignupHour,
  claimZeroSignupSlot,
  formInbox,
  inboxStanding,
  newZeroSignupForm,
  pendingConfirmationNote,
  type PendingConfirmation,
  releaseZeroSignupHour,
  releaseZeroSignupSlot,
  sendOwnerConfirmation,
  statedSite,
  zeroSignupInserts,
} from "../pipeline/zero-signup";
import { corsHeaders, failure, isOwnerConflict, resolveRedirect, safeDecode, thanksUrl, TOR_COUNTRY } from "./submit";

/**
 * List endpoints: `POST /l/<list id>`, or with no account `POST /l/you@example.com`, take sign-ups for a
 * waitlist or newsletter box. A no-account list starts the way a form endpoint does (routes/submit.ts): the
 * first sign-up creates it and emails its owner one confirmation link, within the same allowances.
 *
 * sendm8 never emails anyone on a list. Nothing in this file sends email. The one email a sign-up can lead
 * to is the owner's confirmation, which sendOwnerConfirmation sends to the address on the list's own row,
 * never to an address someone typed into the form. The owner exports the list and writes to people with
 * their own tool.
 */
export const listRoutes = createRouter();

type Ctx = Context<AppEnv>;

/** How long a list's public count is cached, at the edge and in browsers. */
export const COUNT_MAX_AGE_SECONDS = 60;

const LIST_PAUSED = "This list isn't taking sign-ups right now.";
const LIST_WAITING = "This list is new and can't take more sign-ups until its owner confirms it. Please try again later.";
/**
 * The refusals a list shares with forms, in a list's words (English; failure() translates them by code).
 * The codes stay the ones forms use, so a site's own handler can treat both alike.
 */
const SAYS = messagesFor("en").visitorList;

/** `You@Gmail.com.` is the same endpoint as `you@gmail.com`, as on /f/. */
const normaliseEndpoint = (raw: string) =>
  safeDecode(raw)
    .trim()
    .toLowerCase()
    .replace(/^([^@]*@.*?)\.+$/, "$1");

/**
 * The refusals a new form endpoint's owner address gets (routes/submit.ts), for the owner address a
 * no-account list names: one someone can own, read and confirm from.
 */
function checkOwnerAddress(env: Env, request: Request, address: string) {
  if (!isEmail(address)) throw new SubmitError(404, "list_not_found", "That isn't a valid email endpoint. Use /l/you@example.com or a list ID.");
  const throwaway = disposableDomain(address);
  if (throwaway) {
    throw new SubmitError(400, "disposable_endpoint", `Email endpoints need an address you own. Anyone can read ${throwaway} inboxes, so they can't own a list.`);
  }
  if (ownDomain(address, env.APP_URL)) throw new SubmitError(400, "undeliverable_endpoint", "Email endpoints need an address you own, not one on sendm8's own domain.");
  // No page on sendm8 posts to an email endpoint, so a request claiming to come from it is a script.
  if (requestHost(request) === new URL(env.APP_URL).hostname.toLowerCase()) {
    throw new SubmitError(400, "invalid_origin", "Email endpoints take sign-ups from your own site, not from sendm8.");
  }
  const reserved = undeliverableDomain(address);
  if (reserved) {
    throw new SubmitError(400, "undeliverable_endpoint", `Email endpoints need a real address you own. ${reserved} is reserved for examples, so nothing can be delivered there.`);
  }
}

listRoutes.options("/:listId", async (c) => {
  // The preflight answers with the list's own allowlist, as the POST will.
  const list = await getDb(c.env)
    .select({ allowedOrigins: forms.allowedOrigins })
    .from(forms)
    .where(and(eq(forms.id, c.req.param("listId")), eq(forms.kind, "list")))
    .get();
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(c, list),
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "Content-Type, Accept, X-Requested-With",
      "access-control-max-age": "86400",
    },
  });
});

listRoutes.get("/:listId", (c) => {
  const endpoint = `${c.env.APP_URL}/l/${c.req.param("listId")}`;
  return renderPage({
    title: "sendm8 list endpoint",
    heading: "This is a sign-up list endpoint.",
    body: `${stamp("POST only")}
<p>Point a sign-up form here and each address joins the list. sendm8 never emails the people on it.</p>
<p><code>&lt;form action="${escapeHtml(endpoint)}" method="POST"&gt;</code></p>`,
  });
});

/**
 * `GET /l/<list id or owner address>/count`: how many people are on a confirmed list, for a page to show
 * ("1,204 on the waitlist"). Open to any site and cached for a minute at the edge and in the browser, so a
 * busy page reads D1 about once a minute per Cloudflare location.
 */
listRoutes.get("/:listId/count", async (c) => {
  const endpoint = normaliseEndpoint(c.req.param("listId"));
  const key = new Request(`${c.env.APP_URL}/l/${encodeURIComponent(endpoint)}/count`);
  const cache = typeof caches === "undefined" ? null : caches.default;
  const hit = await cache?.match(key);
  if (hit) return hit;

  const list = await getDb(c.env)
    .select({ status: forms.status, count: forms.subscriberCount })
    .from(forms)
    .where(and(endpoint.includes("@") ? eq(forms.ownerEmail, endpoint) : eq(forms.id, endpoint), eq(forms.kind, "list")))
    .get();
  // Public once the owner has confirmed the list (or made it in an account). Pausing sign-ups keeps it.
  const live = list && (list.status === "active" || list.status === "paused");
  const headers = { "access-control-allow-origin": "*", "cache-control": `public, max-age=${COUNT_MAX_AGE_SECONDS}` };
  const res = live
    ? Response.json({ ok: true, count: list.count }, { headers })
    : Response.json(
        { ok: false, error: { code: "list_not_found", message: "There's no confirmed list here. A no-account list's count is public once its owner confirms it." } },
        { status: 404, headers },
      );
  if (cache) c.executionCtx.waitUntil(cache.put(key, res.clone()));
  return res;
});

listRoutes.post("/:listId", async (c) => {
  const json = wantsJson(c.req.raw);
  let list: FormRow | undefined;

  try {
    // No sign-ups through Tor, for the same reason as form submissions (routes/submit.ts).
    if (c.req.raw.cf?.country === TOR_COUNTRY) {
      throw new SubmitError(403, "tor_not_allowed", SAYS.tor_not_allowed);
    }
    const env = c.env;
    const now = Date.now();
    const endpoint = normaliseEndpoint(c.req.param("listId"));
    const ownerAddress = endpoint.includes("@") ? endpoint : null;
    if (ownerAddress) checkOwnerAddress(env, c.req.raw, ownerAddress);

    const db = getDb(env);
    const ip = clientIp(c.req.raw);
    const ipHash = await hashIp(env.IP_HASH_SECRET, ip);
    const networkHash = ip && ipNetwork(ip) !== ip ? await hashIp(env.IP_HASH_SECRET, ipNetwork(ip)) : ipHash;

    // Counted apart from form endpoints. The per-IP limit is also what slows anyone trying addresses one by
    // one to learn who is on a list, since a repeat sign-up answers with its old place.
    const [ipBurst, listBurst] = await Promise.all([
      env.RL_SUBMIT_IP?.limit({ key: `list:${endpoint}:${ipHash ?? "unknown"}` }),
      env.RL_SUBMIT_FORM?.limit({ key: `list:${endpoint}` }),
    ]);
    if (ipBurst?.success === false || listBurst?.success === false) {
      throw new SubmitError(429, "rate_limited", SAYS.rate_limited);
    }

    // A list keeps no files, so file inputs are dropped unread.
    const parsed = await parseSubmission(c.req.raw, getLimits(env), { uploads: false }).catch((error: unknown) => {
      // The one parse refusal that names what was sent: a sign-up, not a submission.
      if (error instanceof SubmitError && error.code === "payload_too_large") {
        throw new SubmitError(413, error.code, SAYS.payload_too_large({ size: String(error.params.size) }), [], error.params);
      }
      throw error;
    });
    const email = signUpEmail(parsed);
    const inbox = email ? inboxKey(email) : "";

    let listId = endpoint;
    let newList: FormRow | undefined;
    if (ownerAddress) {
      const existing = await db.select().from(forms).where(and(eq(forms.ownerEmail, ownerAddress), eq(forms.kind, "list"))).get();
      newList = existing ? undefined : newZeroSignupForm(ownerAddress, now, "list");
      listId = existing?.id ?? newList!.id;
    }
    // A `_site` the post names is a site it claims to come from, like its Referer, so site blocks cover it.
    const stated = statedSite(parsed.special._site, new URL(env.APP_URL).hostname);
    const sites = [...new Set([...siteBlockKeys(c.req.raw), ...(stated ? hostAndParents(stated) : [])])];

    // One round trip: the list, any blocklist hit, load shedding, this inbox's place if it's on the list
    // already, and how many people the list's account holds across all its lists.
    const [listRows, blockedRows, shedRows, existingRows, accountRows] = await db.batch([
      db.select().from(forms).where(eq(forms.id, listId)).limit(1),
      db
        .select({ type: blocklist.type })
        .from(blocklist)
        .where(
          or(
            and(eq(blocklist.type, "ip_hash"), eq(blocklist.value, ipHash ?? "")),
            // The sign-up's address, as typed and as the inbox it lands in.
            and(eq(blocklist.type, "email"), inArray(blocklist.value, email ? [email, plusBase(email), inbox] : [""])),
            and(eq(blocklist.type, "email_domain"), eq(blocklist.value, email?.split("@")[1] ?? "")),
            // The owner address of a no-account list, so a blocked address or domain can't open a list either.
            and(eq(blocklist.type, "email"), inArray(blocklist.value, ownerAddress ? [ownerAddress, plusBase(ownerAddress), inboxKey(ownerAddress)] : [""])),
            and(eq(blocklist.type, "email_domain"), eq(blocklist.value, ownerAddress?.split("@")[1] ?? "")),
            sites.length ? and(eq(blocklist.type, "site"), inArray(blocklist.value, sites)) : undefined,
          ),
        )
        .limit(1),
      db
        .select({ level: usageDaily.emails })
        .from(usageDaily)
        .where(and(eq(usageDaily.scope, LOAD_SHED_SCOPE), eq(usageDaily.scopeId, "all"), eq(usageDaily.day, dayKey(now)))),
      db
        .select({ position: subscribers.position })
        .from(subscribers)
        .where(and(eq(subscribers.listId, listId), eq(subscribers.inbox, inbox)))
        .limit(1),
      db
        .select({ total: sql<number>`coalesce(sum(${forms.subscriberCount}), 0)` })
        .from(forms)
        .where(sql`${forms.userId} = (SELECT user_id FROM forms WHERE id = ${listId})`),
    ]);

    const found = listRows[0] ?? newList;
    if (!found) throw new SubmitError(404, "list_not_found", "This sign-up list doesn't exist. Check the form's action URL.");
    if (found.kind !== "list") {
      throw new SubmitError(404, "list_not_found", `That's a form, not a sign-up list. Send its messages to ${env.APP_URL}/f/${found.id}.`);
    }
    list = found;
    // Disabled (by an admin, or by its owner saying "Not me"), paused, or flagged by abuse reports.
    if (list.status === "disabled") throw new SubmitError(410, "list_paused", LIST_PAUSED);
    if (list.status === "paused" || list.flaggedReason) throw new SubmitError(423, "list_paused", LIST_PAUSED);
    // Lists made before an owner address was refused still exist: they take nothing more.
    if (!list.userId && !ownerAddress && (ownDomain(list.ownerEmail, env.APP_URL) || disposableDomain(list.ownerEmail))) {
      throw new SubmitError(400, "undeliverable_endpoint", "Email endpoints need an address you own.");
    }

    const submittingHost = requestHost(c.req.raw);
    if (list.allowedOrigins.length > 0) {
      // Local dev servers always get through, so a sign-up form can be tested before its allowlist is relaxed.
      const allowed = submittingHost ? isLocalHost(submittingHost) || hostAllowed(submittingHost, list.allowedOrigins) : !(list.settings.strictOrigin ?? true);
      if (!allowed) throw new SubmitError(403, "origin_not_allowed", SAYS.origin_not_allowed);
    }
    if (blockedRows.some((row) => row.type === "site")) throw new SubmitError(403, "site_blocked", SAYS.site_blocked);
    if (blockedRows.length > 0) throw new SubmitError(403, "blocked", SAYS.blocked);

    if (list.turnstileSecretEnc) {
      const result = await verifyTurnstile(await decryptSecret(env, list.turnstileSecretEnc), parsed.special["cf-turnstile-response"], { remoteIp: ip });
      if (!result.success) {
        if (result.unavailable) throw new SubmitError(503, "captcha_unavailable", "We couldn't check the captcha just now. Please try again.");
        throw new SubmitError(403, "captcha_failed", "Please complete the captcha and try again.");
      }
    }

    const next = resolveRedirect(parsed.special._next ?? parsed.special._redirect, list, submittingHost);
    // A honeypot hit gets the usual silent success and nothing is stored. Only the honeypot counts: the rest
    // of assessSpam judges a message's text, and a sign-up has none. (It also drops the list's own honeypot
    // field from the fields, so it's never kept.)
    if (assessSpam(parsed, list.settings).drop) {
      const fake = list.subscriberCount + 1;
      return success(c, list, { position: fake, count: fake }, next, null, null);
    }
    const signUp = readSignUp(parsed);
    // The page it came from: a browser sends Origin with a cross-site post even when it sends no Referer.
    const source = (c.req.header("referer") ?? c.req.header("origin") ?? "").slice(0, MAX_SOURCE_LENGTH) || null;

    // Already on the list: the same place as the first time, and nothing written.
    const existing = existingRows[0];
    // A test sign-up (`_test`, or the X-Sendm8-Test header, as on a form) passes every check above and adds
    // nobody: it answers, always as JSON, with the place a real one would get. It never creates a list.
    if (isTestFlag(parsed.special._test) || isTestFlag(c.req.header(TEST_HEADER))) {
      // A real sign-up takes the place after the highest one given out, which is past the count once
      // someone has been removed. The test says the same number.
      const last = existing
        ? null
        : await db
            .select({ position: sql<number>`coalesce(max(${subscribers.position}), 0)` })
            .from(subscribers)
            .where(eq(subscribers.listId, list.id))
            .get();
      const body: ListSignUpSuccess = {
        ok: true,
        test: true,
        position: existing?.position ?? (last?.position ?? 0) + 1,
        count: list.subscriberCount,
        message: newList
          ? "Test received, nobody was added. This list doesn't exist yet: its first real sign-up creates it and emails the owner a confirmation link."
          : "Test received, nobody was added to the list.",
      };
      return c.json(body, 200, corsHeaders(c, list));
    }
    const target = list;
    const store = async () => {
      const place = existing
        ? { position: existing.position, count: target.subscriberCount }
        : await addSubscriber(c, {
            list: target,
            newList,
            signUp,
            source,
            ipHash,
            networkHash,
            shedding: (shedRows[0]?.level ?? 0) > 0,
            accountTotal: accountRows[0]?.total ?? 0,
            now,
          });
      const stored = "list" in place && place.list ? place.list : target;
      // Read before the confirmation goes, since sending it moves the timestamp the note reports.
      const note = stored.status === "pending_confirmation" ? await pendingConfirmationNote(env, stored, now) : null;
      return { place, stored, note };
    };
    const signedUp = store();
    // To the owner address on the list's row, at most once a day (sendOwnerConfirmation), never to the sign-up's.
    // Handed to waitUntil before the write starts, as a form's dispatch is (routes/submit.ts): a client that
    // hangs up during the write doesn't stop the confirmation of a list it opened. A refused or failed
    // sign-up sends nothing; the handler below answers it.
    const origin = { referrer: source, userAgent: c.req.header("user-agent") ?? null, site: stated };
    c.executionCtx.waitUntil(
      signedUp.then(
        ({ stored }) =>
          stored.status === "pending_confirmation"
            ? sendOwnerConfirmation(env, stored, origin).catch((error) => captureError(env, error, { where: "list confirmation", listId: stored.id }))
            : undefined,
        () => {},
      ),
    );
    const { place, stored, note: pending } = await signedUp;
    list = stored;
    // A form that asks for password-like or other sensitive-looking fields is noted for the operator (names only).
    const sensitive = sensitiveFields(signUp);
    if (sensitive.refused.length || sensitive.watch.length) {
      const watched = list;
      c.executionCtx.waitUntil(noteSensitiveFields(env, watched, sensitive, source, now).catch((error) => captureError(env, error, { where: "list field watch", listId: watched.id })));
    }

    // Whoever posts as JSON to a list that waits (in practice the assistant that set it up) can check on it.
    const statusLink = pending && json ? await statusUrl(env, list.id, now, "list") : null;
    return success(c, list, { position: place.position, count: place.count }, next, pending, statusLink);
  } catch (error) {
    if (error instanceof SubmitError) return failure(c, json, list, error, { list: true });
    c.executionCtx.waitUntil(captureError(c.env, error, { where: "list sign-up", listId: list?.id }));
    return failure(c, json, list, new SubmitError(500, "internal_error", "Something went wrong on our end. Please try again."), { list: true });
  }
});

interface NewSubscriber {
  list: FormRow;
  /** Set when this sign-up is the first to a new `/l/you@example.com` and creates the list. */
  newList: FormRow | undefined;
  signUp: SignUp;
  source: string | null;
  ipHash: string | null;
  networkHash: string | null;
  shedding: boolean;
  /** People across all the lists of the list's account, when it's in one. */
  accountTotal: number;
  now: number;
}

/**
 * Adds someone who isn't on the list yet. Checks the list's caps and, for a new no-account list, the
 * allowances a new form endpoint has; then stores and counts them in one batch. Returns their place, and
 * the list row when another request created the list first and this one joined it.
 */
async function addSubscriber(c: Ctx, input: NewSubscriber): Promise<{ position: number; count: number; list?: FormRow }> {
  const { list, signUp, now } = input;
  const env = c.env;
  const limits = getLimits(env);
  const db = getDb(env);
  const newList = input.newList;

  // Nobody has vouched for a list that waits for confirmation, so under load it takes nothing new.
  const waiting = list.status === "pending_confirmation";
  if (waiting && input.shedding) {
    if (newList) throw new SubmitError(429, "too_many_new_forms", SAYS.too_many_new_forms);
    throw new SubmitError(503, "list_waiting", LIST_WAITING);
  }
  const cap = listCap(limits, list);
  if (list.subscriberCount >= cap) {
    if (waiting) throw new SubmitError(429, "list_waiting", LIST_WAITING);
    throw new SubmitError(409, "list_full", "This list is full and isn't taking new sign-ups.");
  }
  if (list.userId && input.accountTotal >= limits.subscribersPerUser) throw new SubmitError(409, "list_full", "This list is full and isn't taking new sign-ups.");

  // A no-account list's owner address, as on /f/: "Not me" on any alias closes it, and a new list opens only
  // within the inbox's, the network's and the instance's allowances, in that order, so a refused request
  // uses up no shared count.
  if (newList && (await newEndpointsPause(env))) {
    throw new SubmitError(503, "new_endpoints_paused", SAYS.new_endpoints_paused);
  }
  if (newList && (await domainBouncing(env, newList.ownerEmail!, now))) throw domainBouncingError(SAYS.domain_bouncing, now);
  const ownerInbox = !list.userId && waiting ? formInbox(list) : null;
  if (ownerInbox) {
    const standing = await inboxStanding(env, ownerInbox);
    if (standing.declined && newList) {
      throw new SubmitError(410, "inbox_declined", SAYS.inbox_declined);
    }
    if (standing.declined) throw new SubmitError(410, "list_paused", LIST_PAUSED);
    if (newList && standing.waiting >= limits.unconfirmedFormsPerInbox) {
      throw new SubmitError(429, "unconfirmed_forms_waiting", SAYS.unconfirmed_forms_waiting);
    }
  }
  if (newList) {
    if (!(await claimZeroSignupSlot(env, input.networkHash, now))) throw new SubmitError(429, "too_many_new_forms", SAYS.too_many_new_forms);
    if (!(await claimDomainForm(env, newList.ownerEmail!, now))) {
      await releaseZeroSignupSlot(env, input.networkHash, now);
      throw domainFormsError(SAYS.domain_forms_paused);
    }
    const opened = await claimZeroSignupHour(env, now);
    if (opened === null) {
      await Promise.all([releaseZeroSignupSlot(env, input.networkHash, now), releaseDomainForm(env, newList.ownerEmail!, now)]);
      alertNewFormsPaused(env, limits.zeroSignupFormsPerHour, hourKey(now));
      const paused = new SubmitError(429, "new_forms_paused", SAYS.new_forms_paused);
      paused.retryAfter = Math.ceil((Math.floor(now / 3600_000 + 1) * 3600_000 - now) / 1000);
      throw paused;
    }
    if (opened === Math.floor(limits.zeroSignupFormsPerHour / 2)) alertNewFormsSurge(env, opened, limits.zeroSignupFormsPerHour, hourKey(now));
  }

  // The language of the owner's emails, decided once, by the first sign-up to a list outside an account.
  const locale =
    !list.userId && !list.settings.locale
      ? (detectLocale({
          texts: Object.entries(signUp.fields).flat(),
          ownerEmail: list.ownerEmail,
          referrer: c.req.header("referer"),
          acceptLanguage: c.req.header("accept-language"),
        }) ?? DEFAULT_LOCALE)
      : null;
  if (locale) list.settings = { ...list.settings, locale };

  const id = newId();
  const write = async (target: FormRow, created: FormRow | undefined) => {
    const results = await db.batch([
      // A new list goes in first, in the same batch, so the subscriber's foreign key holds.
      ...(created ? await zeroSignupInserts(db, created) : []),
      ...(locale && !created
        ? [
            db
              .update(forms)
              .set({ settings: sql`json_set(${forms.settings}, '$.locale', ${locale})` })
              .where(and(eq(forms.id, target.id), sql`json_extract(${forms.settings}, '$.locale') IS NULL`)),
          ]
        : []),
      // The next place on the list is taken inside the insert, so two sign-ups at once can't share one. A
      // repeat of the same inbox that arrived meanwhile meets the (list, inbox) index and is skipped.
      db
        .insert(subscribers)
        .values({
          id,
          listId: target.id,
          email: signUp.email,
          inbox: signUp.inbox,
          name: signUp.name,
          fields: signUp.fields,
          position: sql`(SELECT coalesce(max(${subscribers.position}), 0) + 1 FROM ${subscribers} WHERE ${subscribers.listId} = ${target.id})`,
          consent: signUp.consent,
          source: input.source,
          ipHash: input.ipHash,
          createdAt: now,
        })
        .onConflictDoNothing(),
      // Counted only when this request's row went in.
      db
        .update(forms)
        .set({ subscriberCount: sql`${forms.subscriberCount} + 1` })
        .where(and(eq(forms.id, target.id), sql`EXISTS (SELECT 1 FROM ${subscribers} WHERE ${subscribers.id} = ${id})`)),
      db
        .select({ position: subscribers.position })
        .from(subscribers)
        .where(and(eq(subscribers.listId, target.id), eq(subscribers.inbox, signUp.inbox))),
      db.select({ count: forms.subscriberCount }).from(forms).where(eq(forms.id, target.id)),
    ] as BatchItem[] as BatchList);
    const [row] = results.at(-2) as { position: number }[];
    const [total] = results.at(-1) as { count: number }[];
    return { position: row!.position, count: total!.count };
  };

  let stored: Awaited<ReturnType<typeof write>>;
  try {
    stored = await write(list, newList);
  } catch (error) {
    // Two first sign-ups to a new /l/you@example.com race to create the list; the loser joins the winner's.
    const winner = newList && isOwnerConflict(error) ? await db.select().from(forms).where(and(eq(forms.ownerEmail, newList.ownerEmail!), eq(forms.kind, "list"))).get() : undefined;
    if (!winner) throw error;
    if (winner.status !== "active" && winner.status !== "pending_confirmation") throw new SubmitError(423, "list_paused", LIST_PAUSED);
    // The winner made the list, so this request's per-network and hourly counts go back.
    await Promise.all([releaseZeroSignupSlot(env, input.networkHash, now), releaseZeroSignupHour(env, now)]);
    return { ...(await write(winner, undefined)), list: winner };
  }
  if (newList) alertFormCreated(env, newList, { ownerEmail: newList.ownerEmail, endpoint: "email", site: requestHost(c.req.raw) });
  // The sign-up that took a confirmed list to 80% of its cap, or to the cap, warns its owner (once a month).
  const level = waiting ? null : listCapLevel(stored.count, cap);
  if (level) c.executionCtx.waitUntil(sendListCapWarning(env, list.id, level, now).catch((error) => captureError(env, error, { where: "list cap warning", listId: list.id })));
  // Every so many sign-ups, a look at whether they all just arrived: the operator hears about a burst.
  if (surgeCheckDue(env, stored.position)) {
    c.executionCtx.waitUntil(alertIfListSurging(env, list, stored, cap, now).catch((error) => captureError(env, error, { where: "list surge check", listId: list.id })));
  }
  return stored;
}

function success(c: Ctx, list: FormRow, place: { position: number; count: number }, next: string | undefined, pending: PendingConfirmation | null, statusLink: string | null): Response {
  if (wantsJson(c.req.raw)) {
    const body: ListSignUpSuccess = {
      ok: true,
      ...place,
      ...(next ? { next } : {}),
      ...(pending ? { pending: "confirmation" as const, message: pending.message } : {}),
      ...(statusLink ? { status_url: statusLink } : {}),
    };
    return c.json(body, 200, corsHeaders(c, list));
  }
  if (next) return c.redirect(next, 303);
  // The default thank-you page, in its sign-up wording, with the person's place on the list.
  const thanks = new URL(thanksUrl(c.env.APP_URL, c.req.header("referer"), pending));
  thanks.searchParams.set("list", "1");
  thanks.searchParams.set("n", String(place.position));
  return c.redirect(thanks.toString(), 303);
}
