import type { SubmitFieldError, SubmitTestReport } from "@sendm8/shared";
import { isEmail } from "./deliver";
import type { ParsedSubmission } from "./parse";
import type { SpamVerdict } from "./spam";

/**
 * Test submissions: `_test=1` in the body, or the header `X-Sendm8-Test: 1`. An AI assistant setting a form
 * up sends one to check its work and to open the endpoint, without leaving a fake message in the owner's
 * inbox. A test is never stored or delivered and isn't counted against any cap of the form's own; every
 * limit that guards against abuse (rate limits, the caps on new endpoints, blocked senders and sites)
 * still applies, since a test to a new email endpoint emails its owner as a first real submission would.
 */
export const TEST_HEADER = "x-sendm8-test";

export const isTestFlag = (value: string | null | undefined) => /^(1|true)$/i.test(value?.trim() ?? "");

/** Special fields sendm8 acts on. Captcha tokens other than Turnstile's are dropped unchecked. */
const KNOWN_SPECIAL = new Set(["_subject", "_replyto", "_cc", "_next", "_redirect", "_gotcha", "_honeypot", "_site", "_via", "_test", "cf-turnstile-response"]);

export type CaptchaCheck = SubmitTestReport["captcha"];

export interface TestFacts {
  parsed: ParsedSubmission;
  verdict: SpamVerdict;
  /** The submission's status once the form's own state is counted (a flagged form holds everything). */
  status: "ok" | "held" | "spam";
  reasons: string[];
  fieldErrors: SubmitFieldError[];
  origin: SubmitTestReport["origin"];
  captcha: CaptchaCheck;
  next?: string;
}

/**
 * Why a real submission like this would be refused, in the order the submit route checks: the form's
 * allowed sites, its Turnstile check, then the fields. Null when it wouldn't be.
 */
function refusal(facts: TestFacts): string | null {
  if (!facts.origin.allowed) {
    return facts.origin.host ? `this form doesn't accept submissions from ${facts.origin.host}` : "this form only accepts submissions that name the site they come from (Origin or Referer)";
  }
  if (facts.captcha === "missing") return "this form requires a Turnstile token in cf-turnstile-response, and the test sent none";
  if (facts.captcha === "unavailable") return "the Turnstile token couldn't be checked just now";
  if (facts.captcha === "failed") return "its Turnstile token didn't pass";
  if (facts.fieldErrors.length) return `some fields aren't valid (see errors): ${[...new Set(facts.fieldErrors.map((e) => `${e.field}: ${e.message}`))].join(" ")}`;
  return null;
}

/** Whether a real submission like this would be stored as a message to deliver, so a test may set its form up. */
export const wouldDeliver = (facts: TestFacts) => refusal(facts) === null && !facts.verdict.drop && facts.status === "ok";

/** The reply-to address a notification would carry, as buildNotification picks it. */
export function replyToOf(parsed: Pick<ParsedSubmission, "fields" | "special">): string | null {
  // An empty `_replyto` isn't stored, so the `email` field stands in for it.
  const replyTo = parsed.special._replyto?.trim() || (typeof parsed.fields.email === "string" ? parsed.fields.email.trim() : undefined);
  return isEmail(replyTo) ? replyTo : null;
}

/** The special fields a submission sent, split into those sendm8 acts on and those it ignores. */
export function specialFields(parsed: Pick<ParsedSubmission, "special" | "replyToAlias">): { recognised: string[]; ignored: string[] } {
  const names = Object.keys(parsed.special);
  const recognised = names.filter((name) => KNOWN_SPECIAL.has(name));
  // An alias was moved into `_replyto`: report it by the name it was sent as.
  const shown = parsed.replyToAlias ? recognised.map((name) => (name === "_replyto" ? parsed.replyToAlias! : name)) : recognised;
  return { recognised: shown, ignored: names.filter((name) => !KNOWN_SPECIAL.has(name)) };
}

const NOTHING_SET_UP = "Nothing was stored or set up, and no email was sent.";

/**
 * The report for a test. `form` is the form's state when a real submission like this would be delivered:
 * never otherwise, so a test that wouldn't open an email endpoint says nothing about whether one exists.
 */
export function testReport(facts: TestFacts, form: { status: "active" | "pending"; created: boolean; note: string | null; statusUrl: string | null } | null): SubmitTestReport {
  const { recognised, ignored } = specialFields(facts.parsed);
  const verdict = facts.verdict.drop ? "spam" : facts.status === "ok" ? "delivered" : facts.status;
  // The outcome and its message first, then the form's state, then the details, so the answer reads top down.
  const report = (outcome: SubmitTestReport["outcome"], message: string, state: Partial<SubmitTestReport> = {}): SubmitTestReport => ({
    ok: true,
    test: true,
    stored: false,
    outcome,
    message,
    ...state,
    ...(facts.next ? { next: facts.next } : {}),
    spam: { verdict, score: facts.verdict.score, reasons: facts.reasons },
    special_fields: recognised,
    ignored_fields: ignored,
    reply_to: replyToOf(facts.parsed),
    origin: facts.origin,
    captcha: facts.captcha,
    errors: facts.fieldErrors,
  });

  if (form?.status === "pending") {
    return report("waiting", form.note ?? "Test received, nothing stored. Delivery starts once the form's owner confirms by email.", {
      form_status: "pending",
      ...(form.created ? { created: true as const } : {}),
      pending: "confirmation",
      ...(form.statusUrl ? { status_url: form.statusUrl } : {}),
    });
  }
  if (form) return report("delivered", "Test received, nothing stored or delivered. A real submission like this would be delivered.", { form_status: "active" });
  const refused = refusal(facts);
  if (refused) return report("refused", `A real submission like this would be refused: ${refused}. ${NOTHING_SET_UP}`);
  // Only when setting the form up was refused: the caller passes `form` whenever this would be delivered.
  if (verdict === "delivered") return report("refused", `A real submission like this would be accepted, but this test couldn't set the form up. ${NOTHING_SET_UP}`);
  const why = facts.reasons.length ? ` (${facts.reasons.join(", ")})` : "";
  const fate = verdict === "spam" ? "go to the form's spam folder, not be delivered" : "be held for review, not delivered";
  return report(verdict, `A real submission like this would ${fate}${why}. ${NOTHING_SET_UP}`);
}
