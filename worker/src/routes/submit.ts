import type { Context } from "hono";
import { and, eq, gte, inArray, or, sql } from "drizzle-orm";
import type { EndpointOpener, SubmissionMeta, SubmissionStatus, SubmitFailure, SubmitSuccess } from "@sendm8/shared";
import { DEFAULT_LOCALE, detectLocale, messagesFor } from "@sendm8/shared/i18n";
import { createRouter, type AppEnv } from "../app";
import { getLimits } from "../config";
import { getDb, type BatchItem, type BatchList, type FormRow } from "../db/client";
import { blocklist, forms, submissions, usageDaily } from "../db/schema";
import { deleteSubmissionFiles, storeUploads, type StoreResult } from "../files/storage";
import { LOAD_SHED_SCOPE } from "../lib/usage";
import { hashIp } from "../lib/crypto";
import { inboxKey, ownDomain, plusBase, undeliverableDomain } from "../lib/email-address";
import { asksForJson, clientIp, escapeHtml, hostAllowed, ipNetwork, isLocalHost, parseHttpUrl, requestHost, wantsJson } from "../lib/http";
import { newId } from "../lib/ids";
import { decryptSecret } from "../lib/secrets";
import { hostAndParents, siteBlockKeys } from "../lib/site-block";
import { statusUrl } from "../lib/status-link";
import { newEndpointsPause } from "../lib/switches";
import { dayKey, hourKey, monthStartKey } from "../lib/time";
import { turnstileEnabled, verifyTurnstile } from "../lib/turnstile";
import { captureError } from "../ops/errors";
import { alertFormCreated, alertNewFormsPaused, alertNewFormsSurge, alertSubmissionHeld } from "../ops/events";
import { pageLink, renderPage, stamp } from "../pages/layout";
import { requestLocale, visitorMessage } from "../lib/i18n";
import { isNewEndpoint } from "../pipeline/ai-spam";
import { botSenderKey, botSenderQuery, provesBotSender, recordBotSender } from "../pipeline/bot-senders";
import { isEmail } from "../pipeline/deliver";
import { invalidFields, SubmitError } from "../pipeline/errors";
import { parseSubmission, type ParsedSubmission } from "../pipeline/parse";
import { countFormRefusal, countRefusal, refusalKind } from "../pipeline/refusals";
import { domainBouncing, domainBouncingError } from "../pipeline/bounce-breaker";
import { claimDomainForm, domainFormsError, releaseDomainForm } from "../pipeline/domain-forms";
import { assessSpam, disposableDomain, submitterEmail, SUSPICIOUS_SCORE } from "../pipeline/spam";
import { validateFields } from "../pipeline/validate";
import { SAME_TEXT, sameTextOpeners } from "../pipeline/same-text";
import { isTestFlag, TEST_HEADER, testReport, wouldDeliver, type CaptchaCheck, type TestFacts } from "../pipeline/test-submission";
import { claimZeroSignupHour, claimZeroSignupSlot, dispatchRetryAt, dispatchStored, formInbox, inboxStanding, newZeroSignupForm, pendingConfirmationNote, type PendingConfirmation, releaseZeroSignupHour, releaseZeroSignupSlot, sendOwnerConfirmation, statedSite, zeroSignupInserts } from "../pipeline/zero-signup";

export const submitRoutes = createRouter();

type Ctx = Context<AppEnv>;

/** What Cloudflare puts in `cf.country` for requests from Tor exit nodes. */
export const TOR_COUNTRY = "T1";

export function corsHeaders(c: Ctx, form?: Pick<FormRow, "allowedOrigins"> | null): Record<string, string> {
  const origin = c.req.header("origin");
  const headers: Record<string, string> = { vary: "Origin" };
  if (!origin) return headers;
  const host = parseHttpUrl(origin)?.hostname;
  const restricted = form && form.allowedOrigins.length > 0;
  if (!restricted || isLocalHost(host) || (host && hostAllowed(host, form.allowedOrigins))) {
    headers["access-control-allow-origin"] = origin;
  }
  return headers;
}

submitRoutes.options("/:formId", async (c) => {
  // The preflight has to answer with the form's own allowlist, or it promises access the POST then refuses.
  const form = await getDb(c.env)
    .select({ allowedOrigins: forms.allowedOrigins })
    .from(forms)
    .where(eq(forms.id, c.req.param("formId")))
    .get();
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(c, form),
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "Content-Type, Accept, X-Requested-With, X-Sendm8-Test",
      "access-control-max-age": "86400",
    },
  });
});

submitRoutes.get("/:formId", (c) => {
  const endpoint = `${c.env.APP_URL}/f/${c.req.param("formId")}`;
  return renderPage({
    title: "sendm8 form endpoint",
    heading: "This is a form endpoint.",
    body: `${stamp("POST only")}
<p>Point your form here and submissions will be delivered:</p>
<p><code>&lt;form action="${escapeHtml(endpoint)}" method="POST"&gt;</code></p>`,
  });
});

export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Whether this submission goes through sendm8's challenge page first. AJAX callers that ask for JSON can't
 * follow a redirect to it; they should use their own Turnstile widget. Callers that merely don't ask for
 * HTML still get the redirect, as they always have: otherwise any bot could skip a form's "always
 * challenge" setting by leaving out its Accept header.
 */
function needsChallenge(env: Env, form: FormRow, request: Request, status: SubmissionStatus, score: number): boolean {
  if (asksForJson(request) || status !== "ok" || form.turnstileSecretEnc || !turnstileEnabled(env)) return false;
  const mode = form.settings.challenge ?? "suspicious";
  return mode === "always" || (mode === "suspicious" && score >= SUSPICIOUS_SCORE);
}

submitRoutes.post("/:formId", async (c) => {
  // A test (pipeline/test-submission.ts) always answers JSON: with the header from the start, with `_test`
  // once the body is read.
  const testHeader = isTestFlag(c.req.header(TEST_HEADER));
  let json = testHeader || wantsJson(c.req.raw);
  let form: FormRow | undefined;
  let admitted = false;
  /** What was posted to, once cleaned up: a form ID or an email endpoint. */
  let postedTo = "";

  try {
    // No submissions through Tor, which Cloudflare reports as the country "T1". The Dec 2026 subscription
    // bombing came from ~450 Tor exits, each opening a few new endpoints, so per-IP limits barely slowed it;
    // only two genuine submissions ever arrived through Tor. Checked first, before any database work.
    if (c.req.raw.cf?.country === TOR_COUNTRY) {
      throw new SubmitError(403, "tor_not_allowed", "This form doesn't accept submissions sent through Tor. Please send it again without Tor.");
    }
    const env = c.env;
    const limits = getLimits(env);
    const now = Date.now();
    // A trailing dot on an email endpoint's domain (you@gmail.com.) reaches the same inbox, so it's the same
    // endpoint, not a second one with its own confirmation email.
    const endpoint = safeDecode(c.req.param("formId"))
      .trim()
      .toLowerCase()
      .replace(/^([^@]*@.*?)\.+$/, "$1");
    postedTo = endpoint;

    const db = getDb(env);
    const ip = clientIp(c.req.raw);
    const ipHash = await hashIp(env.IP_HASH_SECRET, ip);
    // New no-account endpoints are counted per network: an IPv6 /64 is one "IP" (see ipNetwork).
    const networkHash = ip && ipNetwork(ip) !== ip ? await hashIp(env.IP_HASH_SECRET, ipNetwork(ip)) : ipHash;

    const [ipBurst, formBurst] = await Promise.all([
      env.RL_SUBMIT_IP?.limit({ key: `${endpoint}:${ipHash ?? "unknown"}` }),
      env.RL_SUBMIT_FORM?.limit({ key: endpoint }),
    ]);
    if (ipBurst?.success === false || formBurst?.success === false) {
      throw new SubmitError(429, "rate_limited", "Whoa, slow down. Too many submissions, try again in a minute.");
    }
    // Refusals from here on are counted (pipeline/refusals.ts): the limiter, checked before anything else
    // about the endpoint for this reason, bounds how many there can be.
    admitted = true;

    const zeroSignupEmail = endpoint.includes("@") ? endpoint : null;
    if (zeroSignupEmail && !isEmail(zeroSignupEmail)) {
      throw new SubmitError(404, "form_not_found", "That isn't a valid email endpoint. Use /f/you@example.com or a form ID.");
    }
    // Confirming an endpoint proves someone can read its inbox. Anyone can read a throwaway inbox
    // (yopmail, mailinator…), so confirmation would prove nothing and the endpoint becomes an open relay.
    const throwaway = zeroSignupEmail ? disposableDomain(zeroSignupEmail) : null;
    if (throwaway) {
      throw new SubmitError(
        400,
        "disposable_endpoint",
        `Email endpoints need an address you own. Anyone can read ${throwaway} inboxes, so they can't receive submissions.`,
      );
    }
    if (zeroSignupEmail && ownDomain(zeroSignupEmail, env.APP_URL)) {
      throw new SubmitError(400, "undeliverable_endpoint", "Email endpoints need an address you own, not one on sendm8's own domain.");
    }
    // No page on sendm8 itself posts to an email endpoint (the homepage demo doesn't send), so a request
    // claiming to come from our own site is a script with a forged Referer, probing whether sendm8
    // will email addresses of its choosing.
    if (zeroSignupEmail && requestHost(c.req.raw) === new URL(env.APP_URL).hostname.toLowerCase()) {
      throw new SubmitError(400, "invalid_origin", "Email endpoints take submissions from your own site, not from sendm8.");
    }
    // Reserved domains (example.com, *.test…) can't receive mail: the confirmation would only bounce.
    const reserved = zeroSignupEmail ? undeliverableDomain(zeroSignupEmail) : null;
    if (reserved) {
      throw new SubmitError(
        400,
        "undeliverable_endpoint",
        `Email endpoints need a real address you own. ${reserved} is reserved for examples, so nothing can be delivered there.`,
      );
    }

    const parsed = await parseSubmission(c.req.raw, limits, { uploads: Boolean(env.FILES) });
    const email = submitterEmail(parsed);
    const test = testHeader || isTestFlag(parsed.special._test);
    if (test) json = true;

    // Email endpoints resolve to their form, or a new unclaimed one that's only created if a submission is stored.
    let formId = endpoint;
    let newZeroSignup: FormRow | undefined;
    if (zeroSignupEmail) {
      const existing = await db.select().from(forms).where(and(eq(forms.ownerEmail, zeroSignupEmail), eq(forms.kind, "form"))).get();
      newZeroSignup = existing ? undefined : newZeroSignupForm(zeroSignupEmail, now);
      formId = existing?.id ?? newZeroSignup!.id;
    }
    // A `_site` the submission names is a site it claims to come from, like its Referer, so site blocks cover it too.
    const stated = statedSite(parsed.special._site, new URL(env.APP_URL).hostname);
    const sites = [...new Set([...siteBlockKeys(c.req.raw), ...(stated ? hostAndParents(stated) : [])])];

    const botSender = await botSenderKey(env, email);

    // One round trip: the form, this month's usage, any blocklist hit for this IP or email, load shedding, and
    // whether a bot was caught writing from this address on another form.
    const [formRows, usageRows, blockedRows, shedRows, botSenderRows] = await db.batch([
      db.select().from(forms).where(eq(forms.id, formId)).limit(1),
      db
        .select({ total: sql<number>`coalesce(sum(${usageDaily.submissions}), 0)` })
        .from(usageDaily)
        .where(and(eq(usageDaily.scope, "form"), eq(usageDaily.scopeId, formId), gte(usageDaily.day, monthStartKey(now)))),
      db
        .select({ type: blocklist.type })
        .from(blocklist)
        .where(
          or(
            and(eq(blocklist.type, "ip_hash"), eq(blocklist.value, ipHash ?? "")),
            and(eq(blocklist.type, "email"), eq(blocklist.value, email ?? "")),
            and(eq(blocklist.type, "email_domain"), eq(blocklist.value, email?.split("@")[1] ?? "")),
            // The endpoint's own address too, so a blocked domain can't open a new /f/ endpoint under any
            // other address or +tag (a phishing kit tried four on one domain in three minutes, Nov 2026).
            and(eq(blocklist.type, "email"), eq(blocklist.value, zeroSignupEmail ?? "")),
            // A blocked address covers its +tags too (kim+1@, kim+2@… all reach kim@), and for Gmail its dotted spellings.
            and(eq(blocklist.type, "email"), inArray(blocklist.value, zeroSignupEmail ? [plusBase(zeroSignupEmail), inboxKey(zeroSignupEmail)] : [""])),
            and(eq(blocklist.type, "email_domain"), eq(blocklist.value, zeroSignupEmail?.split("@")[1] ?? "")),
            // The site it says it was sent from, or any parent domain of it (lib/site-block.ts).
            sites.length ? and(eq(blocklist.type, "site"), inArray(blocklist.value, sites)) : undefined,
          ),
        )
        .limit(1),
      db
        .select({ level: usageDaily.emails })
        .from(usageDaily)
        .where(and(eq(usageDaily.scope, LOAD_SHED_SCOPE), eq(usageDaily.scopeId, "all"), eq(usageDaily.day, dayKey(now)))),
      botSenderQuery(db, botSender, email, formId, now),
    ]);
    // Set hourly by the cron when today's D1 writes near the free-tier limit.
    const shedding = (shedRows[0]?.level ?? 0) > 0;

    form = formRows[0] ?? newZeroSignup;
    if (!form) throw new SubmitError(404, "form_not_found", "This form doesn't exist. Check the form's action URL.");
    // A list takes sign-ups at /l/ (routes/lists.ts), never messages.
    if (form.kind === "list") throw new SubmitError(404, "form_not_found", `That's a sign-up list. Send sign-ups to ${env.APP_URL}/l/${form.id}.`);
    if (form.status === "disabled") throw new SubmitError(410, "form_disabled", "This form has been disabled.");
    if (form.status === "paused") throw new SubmitError(423, "form_paused", "This form isn't accepting submissions right now.");
    // The same rule for an existing endpoint posted to by its form ID: an unclaimed form whose owner is a
    // throwaway inbox (made before that provider was on the list) stops taking submissions.
    if (!form.userId && !zeroSignupEmail && ownDomain(form.ownerEmail, env.APP_URL)) {
      throw new SubmitError(400, "undeliverable_endpoint", "Email endpoints need an address you own, not one on sendm8's own domain.");
    }
    const ownerThrowaway = !form.userId && !zeroSignupEmail ? disposableDomain(form.ownerEmail) : null;
    if (ownerThrowaway) {
      throw new SubmitError(
        400,
        "disposable_endpoint",
        `Email endpoints need an address you own. Anyone can read ${ownerThrowaway} inboxes, so they can't receive submissions.`,
      );
    }

    const submittingHost = requestHost(c.req.raw);
    const strictOrigin = form.settings.strictOrigin ?? true;
    let originAllowed = true;
    if (form.allowedOrigins.length > 0) {
      // Local dev servers always get through, so a form can be tested before its allowlist is relaxed.
      originAllowed = submittingHost ? isLocalHost(submittingHost) || hostAllowed(submittingHost, form.allowedOrigins) : !strictOrigin;
      // A test reports this instead, with everything else it checks.
      if (!originAllowed && !test) throw new SubmitError(403, "origin_not_allowed", "This form doesn't accept submissions from this website.");
    }

    if (blockedRows.some((row) => row.type === "site")) throw new SubmitError(403, "site_blocked", "Submissions from this website have been blocked.");
    if (blockedRows.length > 0) throw new SubmitError(403, "blocked", "This submission has been blocked.");

    const monthlyLimit = form.userId ? limits.submissionsPerFormPerMonth : limits.submissionsPerUnclaimedFormPerMonth;
    if ((usageRows[0]?.total ?? 0) >= monthlyLimit) {
      throw new SubmitError(429, "quota_exceeded", "This form has reached its monthly submission limit.");
    }

    let captcha: CaptchaCheck = "not_required";
    // A script can't solve the form's widget, and a test stores and sends nothing, so a test without a token
    // is reported as missing one rather than refused; a token it does send is checked like any other.
    if (form.turnstileSecretEnc && test && !parsed.special["cf-turnstile-response"]) captcha = "missing";
    else if (form.turnstileSecretEnc) {
      const result = await verifyTurnstile(await decryptSecret(env, form.turnstileSecretEnc), parsed.special["cf-turnstile-response"], { remoteIp: ip });
      captcha = result.success ? "passed" : result.unavailable ? "unavailable" : "failed";
      if (!result.success && !test) {
        if (result.unavailable) throw new SubmitError(503, "captcha_unavailable", "We couldn't check the captcha just now. Please try again.");
        throw new SubmitError(403, "captcha_failed", "Please complete the captcha and try again.");
      }
    }

    const verdict = assessSpam(parsed, form.settings, {
      reviewed: form.reviewedAt !== null,
      referrer: c.req.header("referer") ?? null,
      userAgent: c.req.header("user-agent") ?? null,
      // An owner's word, so only a form in an account can give it.
      serverPosts: Boolean(form.userId && form.settings.serverPosts),
      newEndpoint: isNewEndpoint(form, now),
      botSender: botSenderRows.length > 0,
    });
    // After the spam check, so a honeypot hit still gets its silent fake success instead of a hint.
    const fieldErrors = verdict.drop ? [] : validateFields(parsed);
    if (fieldErrors.length && !test) throw invalidFields(fieldErrors);

    let status = verdict.status;
    const reasons = [...verdict.reasons];
    if (status === "ok" && form.flaggedReason) {
      status = "held";
      reasons.push("form_flagged");
    }

    const id = newId();
    const next = resolveRedirect(parsed.special._next ?? parsed.special._redirect, form, submittingHost);
    const challenge = !test && needsChallenge(env, form, c.req.raw, status, verdict.score);
    if (challenge) status = "pending_challenge";
    let pending: PendingConfirmation | null = null;

    const testFacts: TestFacts | null = test
      ? { parsed, verdict, status: status as TestFacts["status"], reasons, fieldErrors, origin: { host: submittingHost, allowed: originAllowed }, captcha, next }
      : null;
    // Under load, spam isn't worth a D1 write. A test is never stored: it goes through the limits on new
    // endpoints below only when a real submission like it would be stored and delivered.
    const store = testFacts ? wouldDeliver(testFacts) : !verdict.drop && !(shedding && status === "spam");

    if (store) {
      // Limits on new and waiting endpoints, checked here, after the spam check, so a honeypot hit still gets
      // its silent fake success. In order: the inbox, then per IP, then the domain, then the whole instance,
      // so a refused request uses up no shared count.
      // The admin's emergency switch (lib/switches.ts): no new email endpoints until it's turned off. First,
      // because it's the same answer whatever the inbox or IP, and before any count is used up.
      if (newZeroSignup && (await newEndpointsPause(env))) {
        throw new SubmitError(503, "new_endpoints_paused", "New email endpoints are paused for now, so this message wasn't sent. Please try again later.");
      }
      // Then the owner address's domain, if our emails to it keep bouncing today (pipeline/bounce-breaker.ts).
      if (newZeroSignup && (await domainBouncing(env, newZeroSignup.ownerEmail!, now))) throw domainBouncingError(messagesFor("en").visitor.domain_bouncing, now);
      // First the inbox the endpoint lands in, across all its aliases (+tags, dots in Gmail). The Dec 2026
      // subscription bombing opened ~310 aliases per inbox, each with its own confirmation email. Two
      // requests at once can both pass this count and make one form too many; the per-inbox email cap is
      // exact, so that costs no extra email.
      const inbox = !form.userId && form.status === "pending_confirmation" ? formInbox(form) : null;
      if (inbox) {
        const standing = await inboxStanding(env, inbox);
        // "Not me" on one alias is "Not me" for them all, as it already was for the address itself. A new
        // endpoint gets its own explanation; "This form has been disabled" would puzzle someone setting one up.
        if (standing.declined && newZeroSignup) {
          throw new SubmitError(
            410,
            "inbox_declined",
            "The owner of this email address has asked us not to send it form submissions. If that's you, sign in to sendm8 with this address to set up forms.",
          );
        }
        if (standing.declined) throw new SubmitError(410, "form_disabled", "This form has been disabled.");
        if (newZeroSignup && standing.waiting >= limits.unconfirmedFormsPerInbox) {
          throw new SubmitError(
            429,
            "unconfirmed_forms_waiting",
            "This email address already has new forms waiting to be confirmed. Confirm them using the links in the emails we sent to it (check spam), or sign in to sendm8 with this address, then try again.",
          );
        }
      }
      if (newZeroSignup && (shedding || !(await claimZeroSignupSlot(env, networkHash, now)))) {
        throw new SubmitError(429, "too_many_new_forms", "Too many new form endpoints right now. Try again tomorrow.");
      }
      // Then the owner address's domain: a script opening one for each of a company's addresses.
      if (newZeroSignup && !(await claimDomainForm(env, newZeroSignup.ownerEmail!, now))) {
        await releaseZeroSignupSlot(env, networkHash, now);
        throw domainFormsError(messagesFor("en").visitor.domain_forms_paused);
      }
      // After the per-IP limit, so one IP that's already refused can't use up the whole instance's hour.
      if (newZeroSignup) {
        const opened = await claimZeroSignupHour(env, now);
        if (opened === null) {
          // No endpoint was made, so retries while paused don't use up the caller's day.
          await Promise.all([releaseZeroSignupSlot(env, networkHash, now), releaseDomainForm(env, newZeroSignup.ownerEmail!, now)]);
          alertNewFormsPaused(env, limits.zeroSignupFormsPerHour, hourKey(now));
          const paused = new SubmitError(
            429,
            "new_forms_paused",
            "Too many new form endpoints were opened on sendm8 in the last hour, so new ones are paused. Try again in an hour, or sign in to sendm8 to create a form now.",
          );
          paused.retryAfter = Math.ceil((Math.floor(now / 3600_000 + 1) * 3600_000 - now) / 1000);
          throw paused;
        }
        // An early warning at half the hour's allowance, from the one request that reached it.
        if (opened === Math.floor(limits.zeroSignupFormsPerHour / 2)) alertNewFormsSurge(env, opened, limits.zeroSignupFormsPerHour, hourKey(now));
      }
      if (testFacts) return await setUpFromTest(c, testFacts, { form, newZeroSignup, ipHash, networkHash, stated, now });

      // One text opening forms for one address after another (pipeline/same-text.ts): held, so this address isn't
      // emailed. After every limit and after tests, so only a message about to be stored counts. A count that
      // fails lets the message through.
      const sameText =
        newZeroSignup && status === "ok"
          ? await sameTextOpeners(env, parsed, newZeroSignup.ownerEmail!, networkHash, now).catch((error) => {
              c.executionCtx.waitUntil(captureError(env, error, { where: "same text", formId }));
              return null;
            })
          : null;
      if (sameText) {
        status = "held";
        reasons.push(SAME_TEXT);
      }

      // Files are only kept for submissions that might be delivered; spam and held ones don't get storage.
      const droppedFiles = [...parsed.droppedFiles];
      let uploads: StoreResult = { files: [], dropped: [] };
      if (parsed.files.length) {
        if (status === "spam" || status === "held") droppedFiles.push(...parsed.files.map((f) => f.field));
        else uploads = await storeUploads(env, form, id, parsed.files);
        droppedFiles.push(...uploads.dropped);
      }
      const fileMeta = uploads.files.length ? { files: uploads.files, storageScope: uploads.scope } : {};

      // The language to write to the owner in, decided once, by the first real submission to a form that
      // isn't in an account yet. New forms are inserted with it; older ones get it in this same batch.
      const locale =
        status === "ok" && !form.userId && !form.settings.locale
          ? (detectLocale({
              texts: Object.entries(parsed.fields).flatMap(([name, value]) => [name, ...[value].flat()]),
              ownerEmail: form.ownerEmail,
              referrer: c.req.header("referer"),
              acceptLanguage: c.req.header("accept-language"),
            }) ?? DEFAULT_LOCALE)
          : null;
      if (locale) form.settings = { ...form.settings, locale };

      // A new zero-signup form is inserted first, in the same batch, so the submission's foreign key holds.
      const write = async () =>
        db.batch([
          ...(newZeroSignup ? await zeroSignupInserts(db, newZeroSignup) : []),
          ...(locale && !newZeroSignup
            ? [
                db
                  .update(forms)
                  .set({ settings: sql`json_set(${forms.settings}, '$.locale', ${locale})` })
                  .where(and(eq(forms.id, formId), sql`json_extract(${forms.settings}, '$.locale') IS NULL`)),
              ]
            : []),
          db.insert(submissions).values({
            id,
            formId,
            data: parsed.fields,
            meta: {
              ...requestDetails(c, ipHash),
              special: { ...pickSpecial(parsed.special), ...(stated ? { _site: stated } : {}) },
              spamReasons: reasons,
              ...(droppedFiles.length ? { droppedFiles } : {}),
              ...fileMeta,
              ...(challenge && next ? { next } : {}),
            },
            spamScore: verdict.score,
            status,
            // Queued for the retry cron now, in case the dispatch below is cut off (dispatchRetryAt).
            retryAt: dispatchRetryAt(form!, status, now),
            createdAt: now,
          }),
          db
            .insert(usageDaily)
            .values({ scope: "form", scopeId: formId, day: dayKey(now), submissions: 1 })
            .onConflictDoUpdate({
              target: [usageDaily.scope, usageDaily.scopeId, usageDaily.day],
              set: { submissions: sql`${usageDaily.submissions} + 1` },
            }),
        ] as BatchItem[] as BatchList);
      const store = async () => {
        try {
          try {
            await write();
          } catch (error) {
            // Two first submissions to a new email endpoint (a double-click, a retry) race to create its form,
            // and the owner address is unique, so the loser's insert fails. Its submission belongs in the
            // winner's form: store it there instead of failing the visitor.
            const winner = newZeroSignup && isOwnerConflict(error) ? await db.select().from(forms).where(and(eq(forms.ownerEmail, newZeroSignup.ownerEmail!), eq(forms.kind, "form"))).get() : undefined;
            if (!winner || uploads.files.length) throw error;
            if (winner.status === "disabled") throw new SubmitError(410, "form_disabled", "This form has been disabled.");
            if (winner.status === "paused") throw new SubmitError(423, "form_paused", "This form isn't accepting submissions right now.");
            // The winner made the endpoint, so this request's per-IP and hourly counts go back.
            await Promise.all([releaseZeroSignupSlot(env, networkHash, now), releaseZeroSignupHour(env, now)]);
            newZeroSignup = undefined;
            form = winner;
            formId = winner.id;
            await write();
          }
        } catch (error) {
          // Don't leave orphaned files (or reserved bytes) behind if the row never made it.
          if (uploads.files.length) await deleteSubmissionFiles(env, [{ meta: fileMeta as SubmissionMeta }]);
          throw error;
        }
        // Read before dispatch runs, since dispatch may send the confirmation and move its timestamp.
        return status === "ok" ? pendingConfirmationNote(env, form!, now) : null;
      };
      const stored = store();
      if (status === "ok") {
        // A page with `Referrer-Policy: no-referrer` sends no Referer, but a browser still sends Origin with a
        // cross-site post: that is a page too, not a script, and it names the site just as well.
        const origin = { referrer: c.req.header("referer") ?? c.req.header("origin") ?? null, userAgent: c.req.header("user-agent") ?? null, site: stated };
        // Handed to waitUntil before the write starts, not after it: a client that hangs up while the write is
        // under way can cancel this handler, but work given to waitUntil runs on for up to 30 seconds. So a
        // message that was stored is dispatched (delivered, or its first confirmation sent) all the same.
        // A write that failed dispatches nothing; the handler below reports it.
        c.executionCtx.waitUntil(
          stored.then(
            () => dispatchStored(env, form!, id, origin).catch((error) => captureError(env, error, { where: "dispatch", formId, submissionId: id })),
            () => {},
          ),
        );
      }
      pending = await stored;
      if (newZeroSignup) alertFormCreated(env, newZeroSignup, { ownerEmail: newZeroSignup.ownerEmail, endpoint: "email", site: submittingHost });
      if (status === "held") alertSubmissionHeld(env, form, reasons, sameText);
      if (botSender && provesBotSender(reasons)) c.executionCtx.waitUntil(recordBotSender(env, botSender, formId, now));
    }

    if (testFacts) return c.json(testReport(testFacts, null), 200, corsHeaders(c, form));
    if (challenge) return c.redirect(new URL(`/c/${id}`, env.APP_URL).toString(), 303);
    // Whoever posts as JSON to a form that waits (in practice the assistant that set it up) can check on it.
    const statusLink = pending && json ? await statusUrl(env, form.id, now) : null;
    return success(c, form, id, next, pending, statusLink);
  } catch (caught) {
    if (!(caught instanceof SubmitError)) c.executionCtx.waitUntil(captureError(c.env, caught, { where: "submit", formId: form?.id }));
    const error = caught instanceof SubmitError ? caught : new SubmitError(500, "internal_error", "Something went wrong on our end. Please try again.");
    if (admitted) {
      const kind = refusalKind(c.req.raw.headers);
      c.executionCtx.waitUntil(countRefusal(c.env, error.code, kind));
      c.executionCtx.waitUntil(countFormRefusal(c.env, postedTo, error.code, kind));
    }
    return failure(c, json, form, error);
  }
});

/** What a stored message keeps about the request it came in: the IP only as its hash, and each header cut short. */
function requestDetails(c: Ctx, ipHash: string | null): Pick<SubmissionMeta, "ipHash" | "country" | "userAgent" | "referrer"> {
  return {
    ipHash,
    country: (c.req.raw.cf?.country as string | undefined) ?? null,
    userAgent: c.req.header("user-agent")?.slice(0, 300) ?? null,
    referrer: c.req.header("referer")?.slice(0, 500) ?? null,
  };
}

/**
 * The request that opened a no-account endpoint with a test post, which stores no message: what that
 * message's meta would have kept, so the admin console can show it and block by it. Only `_site` and `_via`
 * of its special fields: a `_replyto` or `_cc` is someone's address, and belongs to a message nobody kept.
 */
export function endpointOpener(c: Ctx, facts: TestFacts, ipHash: string | null, stated: string | null, now: number): EndpointOpener {
  const via = viaLabel(facts.parsed.special._via);
  return {
    ...requestDetails(c, ipHash),
    special: { ...(via ? { _via: via } : {}), ...(stated ? { _site: stated } : {}) },
    spamReasons: facts.reasons,
    test: true,
    at: now,
  };
}

/**
 * Special fields worth keeping: those used in delivery (subject line, reply-to, cc), and `_via`, the label
 * our published snippets carry (llms, mcp, guide-lovable…) so we can tell which docs people build from.
 * Captcha tokens are dropped.
 */
export function pickSpecial(special: Record<string, string>): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const key of ["_subject", "_replyto", "_cc"]) {
    const value = special[key];
    if (value) kept[key] = value.slice(0, 500);
  }
  const via = viaLabel(special._via);
  if (via) kept._via = via;
  return kept;
}

/** A short, plain label, or nothing: `_via` is free for anyone to set, so only a tidy slug is kept. */
export function viaLabel(value: string | undefined): string | null {
  const clean = (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "")
    .slice(0, 40);
  return clean || null;
}

/**
 * `_next` may only point at an allowed origin, or (when unrestricted) back to the site that
 * submitted, so sendm8 can't be abused as an open redirect. The owner-configured URL is trusted.
 */
export function resolveRedirect(next: string | undefined, form: FormRow, submittingHost: string | null): string | undefined {
  const url = parseHttpUrl(next);
  if (url) {
    const host = url.hostname.toLowerCase();
    // A local test page may send itself to a local thank-you page; anything else follows the allowlist.
    const localTest = isLocalHost(host) && isLocalHost(submittingHost);
    const ok = localTest || (form.allowedOrigins.length > 0 ? hostAllowed(host, form.allowedOrigins) : host === submittingHost);
    if (ok) return url.toString();
  }
  return parseHttpUrl(form.redirectUrl)?.toString();
}

/**
 * The default thank-you page. For a form that waits for its owner, it says the message will be passed on once
 * they confirm, and `link` has it tell the owner to look for our email (web/src/pages/thanks.astro).
 */
export function thanksUrl(appUrl: string, referer: string | undefined, pending: PendingConfirmation | null = null): string {
  const thanks = new URL("/thanks", appUrl);
  const back = parseHttpUrl(referer);
  if (back) thanks.searchParams.set("back", back.toString());
  if (pending) thanks.searchParams.set("pending", "1");
  if (pending?.link) thanks.searchParams.set("link", pending.link);
  return thanks.toString();
}

/**
 * Finishes a test that a real submission like it would be delivered. It has passed the limits on new
 * endpoints, so it opens a new email endpoint (the form alone, with no message) and asks the owner to
 * confirm, as a first real submission would, then reports.
 */
async function setUpFromTest(
  c: Ctx,
  facts: TestFacts,
  opts: { form: FormRow; newZeroSignup?: FormRow; ipHash: string | null; networkHash: string | null; stated: string | null; now: number },
): Promise<Response> {
  const env = c.env;
  const db = getDb(env);
  let form = opts.form;
  let created = false;
  if (opts.newZeroSignup) {
    // The language to write to the owner in, decided as a first real submission decides it.
    const locale = detectLocale({
      texts: Object.entries(facts.parsed.fields).flatMap(([name, value]) => [name, ...[value].flat()]),
      ownerEmail: form.ownerEmail,
      referrer: c.req.header("referer"),
      acceptLanguage: c.req.header("accept-language"),
    });
    // With no message stored, the form keeps its opening request for the admin console instead (Dec 2026: a
    // script opened 20 endpoints this way, and the console had no IP hash to show or block for any of them).
    form.settings = { ...form.settings, locale: locale ?? DEFAULT_LOCALE, opener: endpointOpener(c, facts, opts.ipHash, opts.stated, opts.now) };
    try {
      await db.batch((await zeroSignupInserts(db, form)) as BatchList);
      created = true;
    } catch (error) {
      // As with a real submission, a request at the same moment may have opened this endpoint first.
      const winner = isOwnerConflict(error) ? await db.select().from(forms).where(and(eq(forms.ownerEmail, form.ownerEmail!), eq(forms.kind, "form"))).get() : undefined;
      if (!winner) throw error;
      if (winner.status === "disabled") throw new SubmitError(410, "form_disabled", "This form has been disabled.");
      if (winner.status === "paused") throw new SubmitError(423, "form_paused", "This form isn't accepting submissions right now.");
      await Promise.all([releaseZeroSignupSlot(env, opts.networkHash, opts.now), releaseZeroSignupHour(env, opts.now)]);
      form = winner;
    }
  }

  const waiting = form.status === "pending_confirmation" && Boolean(form.ownerEmail);
  const note = waiting ? await pendingConfirmationNote(env, form, opts.now, { test: true }) : null;
  if (waiting) {
    const pageAddress = c.req.header("referer") ?? c.req.header("origin") ?? null;
    const origin = { referrer: pageAddress, userAgent: c.req.header("user-agent") ?? null, site: opts.stated };
    c.executionCtx.waitUntil(sendOwnerConfirmation(env, form, origin).catch((error) => captureError(env, error, { where: "test-confirmation", formId: form.id })));
  }
  if (created) alertFormCreated(env, form, { ownerEmail: form.ownerEmail, endpoint: "email", site: facts.origin.host });
  const state = waiting
    ? { status: "pending" as const, created, note: note?.message ?? null, statusUrl: await statusUrl(env, form.id, opts.now) }
    : { status: "active" as const, created, note: null, statusUrl: null };
  return c.json(testReport(facts, state), 200, corsHeaders(c, form));
}

function success(c: Ctx, form: FormRow, id: string, next: string | undefined, pending: PendingConfirmation | null, statusLink: string | null): Response {
  if (wantsJson(c.req.raw)) {
    const body: SubmitSuccess = {
      ok: true,
      id,
      ...(next ? { next } : {}),
      ...(pending ? { pending: "confirmation" as const, message: pending.message } : {}),
      ...(statusLink ? { status_url: statusLink } : {}),
    };
    return c.json(body, 200, corsHeaders(c, form));
  }
  if (next) return c.redirect(next, 303);
  return c.redirect(thanksUrl(c.env.APP_URL, c.req.header("referer"), pending), 303);
}

/** A failed post, as JSON or as a page. `list` for a sign-up to a list (`/l/`): its wording, never a form's. */
export function failure(c: Ctx, json: boolean, form: FormRow | undefined, error: SubmitError, opts: { list?: boolean } = {}): Response {
  // Visitors' browsers say which language they read; scripts and agents send no Accept-Language and get English.
  const locale = requestLocale(c.req.raw) ?? DEFAULT_LOCALE;
  const fields = error.fields.map((f) => ({ ...f, message: visitorMessage(locale, f.code, error.params, f.message, opts) }));
  const message = error.code === "invalid_fields" ? [...new Set(fields.map((f) => f.message))].join(" ") : visitorMessage(locale, error.code, error.params, error.message, opts);
  if (json) {
    const body: SubmitFailure = { ok: false, error: { code: error.code, message }, ...(fields.length && { errors: fields }) };
    return new Response(JSON.stringify(body), {
      status: error.status,
      headers: { "content-type": "application/json", ...corsHeaders(c, form), ...retryAfter(error) },
    });
  }
  const t = messagesFor(locale).page;
  const back = parseHttpUrl(c.req.header("referer"));
  const page = renderPage({
    status: error.status,
    locale,
    title: opts.list ? t.error.listTitle : t.error.title,
    heading: error.status === 429 ? t.error.slowDown : t.error.heading,
    body: `<p>${escapeHtml(message)}</p>
${back ? `<div class="actions">${pageLink(t.goBack, back.toString())}</div>` : ""}`,
  });
  for (const [name, value] of Object.entries(retryAfter(error))) page.headers.set(name, value);
  return page;
}

const retryAfter = (error: SubmitError): Record<string, string> => (error.retryAfter ? { "retry-after": String(error.retryAfter) } : {});

/** The insert lost a race for an email endpoint: another request created the form for that owner address first. */
export function isOwnerConflict(error: unknown): boolean {
  const text = (e: unknown): string => (e instanceof Error ? `${e.message} ${text(e.cause)}` : "");
  return /UNIQUE constraint failed: forms\.owner_email/.test(text(error));
}
