import type { SpamReason } from "@sendm8/shared";
import { and, eq, ne, sql } from "drizzle-orm";
import { getLimits } from "../config";
import { getDb, type FormRow, type SubmissionRow } from "../db/client";
import { submissions } from "../db/schema";
import { claimCount } from "../email/budget";
import { plusBase } from "../lib/email-address";
import { parseHttpUrl } from "../lib/http";
import { dayKey } from "../lib/time";
import { captureError } from "../ops/errors";
import { alertAiChecks } from "../ops/events";
import { NAME_FIELD, ownPageAddress, submitterEmail } from "./spam";

/**
 * Cloudflare retired the 8B model this used on 20 Nov 2026. On 134 past submissions this one caught the
 * same bot spam, scored every genuine one 0-10, and stopped flagging ordinary Persian and Chinese
 * enquiries. With the prompt below a check costs about 12 neurons, which stays inside the free allowance at
 * the aiSpamChecksPerDay cap. Llama 4 Scout missed repeat bot spam; Gemma 4 spends its few tokens thinking.
 * The 3B model before the 8B answered "83" to almost everything, genuine messages included.
 */
export const AI_SPAM_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
/**
 * Only a confident model answer bins a submission on its own. A genuine "I'd like to collaborate"
 * enquiry to a freelancer's portfolio scored exactly 80 in production, while real spam scores 95-100,
 * so the line sits at 90. Scores below it are still recorded, and show in the inbox as suspicious.
 */
export const AI_SPAM_THRESHOLD = 90;
/**
 * The much lower score at which a sender with a record on this form is binned again: enough that the
 * model has doubts, which it never had about a genuine message (those score 0-10). "RobertLiark" sent the
 * same short lead asking for the price in a new language each time; the model scored half of those 40, so
 * they reached the owner every other day while five earlier copies sat in spam (Dec 2026).
 * What counts as a record is in applyAiSpamCheck: not the model's own earlier verdict on a written message.
 */
export const REPEAT_SENDER_THRESHOLD = 35;
/**
 * How long after a form is made the model only flags and never bins on its own. A new form's first
 * messages are its owner trying it out, and binning those makes the service look broken on day one: of 52
 * tests the model binned, 48 arrived in the form's first day (33 in the first hour), against 2 of 57 spam
 * messages (Dec 2026). Bots need time to find a form. The heuristics, and the owner's own verdict on a
 * sender, still apply from the first minute.
 */
export const NEW_FORM_GRACE_MS = 24 * 60 * 60 * 1000;
const MAX_INPUT_CHARS = 2_000;
/**
 * D1 queries one check costs at most: claiming the daily counter, looking up the sender's earlier spam
 * (only when the model has doubts and the answer could change the verdict), then recording the score.
 */
export const AI_CHECK_QUERIES = 3;

/**
 * The earlier prompt named only contact-form spam and "gibberish", and half of what it binned at 90-100
 * wasn't spam: 52 owners trying out a new form ("TEST please ignore", "ping sendm8", "asdf") and 8
 * notifications a site's own app sent through its form ("Dudu added a film to your list", with a link
 * back to the app). So this one says what a test and a notification look like, and is told which site
 * the form is on, so a link to that site doesn't read as an advert.
 *
 * Replayed on 580 production submissions (Dec 2026): all 57 spam messages still score 90+, 44 of the 52
 * tests and all the notifications but one drop below 90, and of 300 ordinary messages 2 rose to 90 or more
 * (294 stayed below 35). The fused-name example is there because without it the "RobertLiark" bot leads
 * fell to 0-40. Change the wording only with a replay: the model swings on small edits.
 */
const SYSTEM_PROMPT =
  "You review messages sent through a form on a website or app, for the person who owns the form. " +
  "Reply with only a whole number from 0 to 100: the probability that the message is spam.\n\n" +
  "Spam is something the owner never asked for, sent by an outsider to sell or to scam: SEO, marketing or web design offers, " +
  "crypto, loan or money schemes, link dumps, adverts for another site or business, and forms filled in by bots " +
  '(a made-up run-together name such as "RobertLiark", a company given as "google", a one-line message that fits any site).\n\n' +
  "Not spam: genuine questions, leads, feedback and complaints, even if they're short, rude or contain a link. " +
  'Also not spam: a test from someone trying the form out ("test", "please ignore", "asdf", "123", one or two words, mashed keys, an almost empty form), ' +
  'and an automated notification from the owner\'s own site or app (a new order, booking, sign-up, "X added Y"), ' +
  "including one that links back to that site. When the site the form is on is known, the first line names it.";

export function submissionText(data: SubmissionRow["data"]): string {
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : value}`)
    .join("\n")
    .slice(0, MAX_INPUT_CHARS);
}

/**
 * What the model reads: the fields, under a line naming the site the form was sent from when the browser
 * said. The page address is the sender's claim, so it's only context for the model, never proof of anything.
 */
export function modelInput(submission: Pick<SubmissionRow, "data"> & { meta?: Pick<SubmissionRow["meta"], "referrer"> }): string {
  const site = parseHttpUrl(submission.meta?.referrer)?.hostname.toLowerCase();
  return (site ? `Form is on: ${site}\n\n` : "") + submissionText(submission.data);
}

/**
 * Workers AI answers in more than one shape: `response` can be a string or already a number, and
 * newer models also return an OpenAI-style `choices[0].message.content`. Accept all of them.
 */
export function parseScore(output: unknown): number | null {
  const body = output as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null;
  const candidate = typeof output === "string" || typeof output === "number" ? output : (body?.response ?? body?.choices?.[0]?.message?.content);

  const score = typeof candidate === "number" ? candidate : typeof candidate === "string" ? Number(candidate.match(/\b(\d{1,3})\b/)?.[1]) : NaN;
  return Number.isInteger(score) && score >= 0 && score <= 100 ? score : null;
}

/**
 * Scores a stored submission with Workers AI. Returns null when AI isn't bound, the daily cap is
 * used, or the model fails. It never blocks delivery on an AI problem.
 */
export async function aiSpamScore(env: Env, submission: Pick<SubmissionRow, "data"> & { meta?: Pick<SubmissionRow["meta"], "referrer"> }, now = Date.now()): Promise<number | null> {
  if (!env.AI) return null;
  const limit = getLimits(env).aiSpamChecksPerDay;
  const used = await claimCount(env.DB, "ai_spam_check", "all", dayKey(now), limit);
  if (used === null) return null;
  alertAiChecks(env, used, limit, dayKey(now));
  try {
    const output = await env.AI.run(AI_SPAM_MODEL as never, {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: modelInput(submission) },
      ],
      max_tokens: 4,
      temperature: 0,
    } as never);
    return parseScore(output);
  } catch (error) {
    await captureError(env, error, { where: "AI spam check" });
    return null;
  }
}

/** Share of letters in `text` that aren't Latin script, or null when there are too few to judge. */
function nonLatinShare(text: string): number | null {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length < 4) return null;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return (letters.length - latin) / letters.length;
}

export function mostlyNonLatin(data: SubmissionRow["data"]): boolean {
  const isEmail = (v: string) => /^[^\s@]+@[^\s@]+$/.test(v.trim());
  const text = Object.values(data)
    .flat()
    .filter((v): v is string => typeof v === "string" && !isEmail(v))
    .join(" ");
  return (nonLatinShare(text) ?? 0) >= 0.5;
}

/**
 * The model is small and judges mostly English well, but it scored ordinary Persian and Chinese
 * enquiries 100. So for text mostly in a non-Latin script its score is kept, and shows as suspicious,
 * but it can't bin the message on its own. The heuristics still apply to everything.
 *
 * Not when a Latin-script name sits on a non-Latin message, though: that's what form-spam bots send
 * ("Brianric", "google", Russian text). Real senders write their name in their own script.
 */
export function aiMayNotBinAlone(data: SubmissionRow["data"]): boolean {
  if (!mostlyNonLatin(data)) return false;
  const names = Object.entries(data)
    .filter(([key]) => NAME_FIELD.test(key.trim()))
    .flatMap(([, value]) => value)
    .join(" ");
  const nameShare = nonLatinShare(names);
  return nameShare === null || nameShare >= 0.5;
}

/**
 * A sign-up made of short structured answers (a raffle entry, a booking request): name, phone, ticket
 * count, a few choices. There's no free text for the model to judge, and it scored a genuine company
 * lead 95 on exactly that. Spared only when four or more fields are all short, none has a link, and
 * nothing else (the heuristics, a missing browser) already looked wrong.
 *
 * A hidden field holding the page's own address isn't a link or an answer, so it's left out: a callback
 * form's name and phone number were binned at 90-100 because of one (Dec 2026).
 */
export function looksStructured(submission: Pick<SubmissionRow, "data" | "meta">): boolean {
  if (submission.meta.spamReasons.length > 0) return false;
  const values = Object.values(submission.data)
    .flat()
    .map((v) => String(v).trim())
    .filter((v) => v && !/^[^\s@]+@[^\s@]+$/.test(v) && !ownPageAddress(v, submission.meta.referrer));
  if (Object.keys(submission.data).length < 4) return false;
  return values.every((v) => v.length <= 80 && !/https?:\/\/|www\./i.test(v));
}

/**
 * What this form already knows about a sender: whether an earlier submission of theirs is in its spam
 * folder, and whether the owner ever moved one of theirs into spam or back out themselves. A bot that fills
 * a lead form with short answers keeps coming back from the same address ("RobertLiark", Nov 2026), and an
 * earlier one being binned is better evidence than the shape of the form.
 */
async function senderHistory(env: Env, submission: Pick<SubmissionRow, "id" | "formId" | "data" | "meta">): Promise<{ inSpam: boolean; ownerSaysSpam: boolean; ownerSaysFine: boolean }> {
  const none = { inSpam: false, ownerSaysSpam: false, ownerSaysFine: false };
  const from = submitterEmail({ fields: submission.data, special: submission.meta.special });
  if (!from) return none;
  const row = await getDb(env)
    .select({
      inSpam: sql<number>`coalesce(max(${submissions.status} = 'spam'), 0)`,
      ownerSaysSpam: sql<number>`coalesce(max(json_extract(${submissions.meta}, '$.ownerVerdict') = 'spam'), 0)`,
      ownerSaysFine: sql<number>`coalesce(max(json_extract(${submissions.meta}, '$.ownerVerdict') = 'not_spam'), 0)`,
    })
    .from(submissions)
    .where(
      and(
        eq(submissions.formId, submission.formId),
        ne(submissions.id, submission.id),
        sql`exists (select 1 from json_each(${submissions.data}) where lower(trim(json_each.value)) = ${from})`,
      ),
    )
    .get();
  return row ? { inSpam: Boolean(row.inSpam), ownerSaysSpam: Boolean(row.ownerSaysSpam), ownerSaysFine: Boolean(row.ownerSaysFine) } : none;
}

/**
 * Someone trying out their own form signs it with their own address, and their "is this thing on?"
 * message reads like junk to the model (one scored 95). Only a clean submission is let off: the
 * endpoint address is public, so a spammer could copy it, but links or other red flags still count.
 */
export function ownerIsTesting(submission: Pick<SubmissionRow, "data" | "meta">, ownerEmail: string | null): boolean {
  if (!ownerEmail || submission.meta.spamReasons.length > 0) return false;
  const from = submitterEmail({ fields: submission.data, special: submission.meta.special });
  return from !== null && plusBase(from) === plusBase(ownerEmail);
}

/** The form details the check goes by: who owns it, to spot their own tests, and when it was made. */
export type CheckedForm = { ownerEmail: string | null; createdAt: number };

/** Whether a submission reached its form inside the form's first day (see NEW_FORM_GRACE_MS). */
export function arrivedOnNewForm(submission: Pick<SubmissionRow, "createdAt">, form: Pick<CheckedForm, "createdAt"> | null | undefined): boolean {
  return Boolean(form) && submission.createdAt - form!.createdAt < NEW_FORM_GRACE_MS;
}

/**
 * A no-account endpoint nobody has answered for yet, or one still in its first day. Anyone can open one for
 * any address, and until the day is over the model bins nothing sent to it.
 */
export function isNewEndpoint(form: Pick<FormRow, "userId" | "ownerEmail" | "status" | "createdAt">, now: number): boolean {
  return !form.userId && Boolean(form.ownerEmail) && (form.status === "pending_confirmation" || now - form.createdAt < NEW_FORM_GRACE_MS);
}

/**
 * Runs the AI check and records what the model thought, so the inbox can show "a bit suspicious"
 * instead of a bare zero. Only a confident score moves the submission to spam, or a doubtful one from
 * a sender with a record on this form. In a form's first day a confident score isn't enough either: it
 * shows as suspicious and the message is delivered.
 *
 * A record is one of two things. The owner moved a message of theirs to spam: their word, whatever the
 * message looks like. Or the submission is a structured sign-up (no free text, so the score is close to
 * noise) and an earlier one from the same sender is in spam. It is NOT the model having binned the sender's
 * written messages before: that only repeats its own mistake. A couple's film-list app had five genuine
 * notifications binned at 90-100, and "already in spam" then binned the next at 80 (Dec 2026).
 * And once the owner has taken a sender's message out of spam, the model doesn't bin that sender here again.
 *
 * Returns true when the submission was moved to spam, which stops delivery and takes it off the retry queue.
 */
export async function applyAiSpamCheck(
  env: Env,
  submission: Pick<SubmissionRow, "id" | "formId" | "data" | "meta" | "spamScore" | "createdAt">,
  form: CheckedForm | null = null,
): Promise<boolean> {
  if (ownerIsTesting(submission, form?.ownerEmail ?? null)) return false;
  const score = await aiSpamScore(env, submission);
  if (score === null) return false;
  const structured = looksStructured(submission);
  // One lookup, and only when the model has doubts: below that nothing is binned whatever the history.
  const history = score >= REPEAT_SENDER_THRESHOLD ? await senderHistory(env, submission) : null;
  const ownerSaysSpam = history?.ownerSaysSpam ?? false;
  // If the owner has gone both ways about a sender, spam wins: it's the stronger statement of the two.
  const ownerSaysFine = Boolean(history?.ownerSaysFine) && !ownerSaysSpam;
  const record = ownerSaysSpam || (structured && Boolean(history?.inSpam));
  const onItsOwn = score >= AI_SPAM_THRESHOLD && !aiMayNotBinAlone(submission.data) && !structured && !arrivedOnNewForm(submission, form);
  const spam = !ownerSaysFine && (onItsOwn || (score >= REPEAT_SENDER_THRESHOLD && record));
  await getDb(env)
    .update(submissions)
    .set({
      ...(spam && { status: "spam", retryAt: null }),
      spamScore: Math.max(submission.spamScore, score / 100),
      meta: { ...submission.meta, spamReasons: [...submission.meta.spamReasons, `ai:${score}` satisfies SpamReason] },
    })
    .where(eq(submissions.id, submission.id));
  return spam;
}
