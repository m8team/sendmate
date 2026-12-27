import { NEED_MORE_PAY, NEED_MORE_WANTS, type AdminNeedMoreDto, type NeedMoreAnswer, type NeedMorePay } from "@sendm8/shared";
import { dayKey } from "./time";

/** The people who run sendm8.com, and where to write to them. web/src/config/site.ts has the same address (helloEmail). */
const HOSTED = { origin: "https://sendm8.com", email: "hello@sendm8.com" };

/**
 * Where "Need more?" in the monthly-limit emails writes to, or null to leave the line out.
 *
 * Only sendm8.com has an address here. A self-hosted copy runs this same code with its own limits, so its
 * users' answers would mean nothing to sendm8.com, and it has no setting for its operator's address.
 */
export function needMoreAddress(appUrl: string): string | null {
  try {
    return new URL(appUrl).origin === HOSTED.origin ? HOSTED.email : null;
  } catch {
    return null;
  }
}

/** A mailto: link that starts an email with the subject and the two questions filled in, and room to answer each. */
export function needMoreLink(address: string, t: { subject: string; need: string; pay: string }): string {
  const body = `${t.need}\r\n\r\n\r\n${t.pay}\r\n\r\n`;
  return `mailto:${address}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * usage_daily scope of what the dashboard's "Need more?" records. Scope id `<what>|<account id>`, where what is
 * `open` or one choice, so an account counts once a day however often it opens the dialog or taps. Never what
 * they typed: that's posted to the feedback form, if they send it. Gone with the other counters after about 100 days.
 */
export const NEED_MORE_SCOPE = "need_more";
const WANT = NEED_MORE_WANTS.map((w) => `want:${w}` as const);
const PAY = NEED_MORE_PAY.map((p) => `pay:${p}` as const);

const MARK = "INSERT INTO usage_daily (scope, scope_id, day, submissions, emails) VALUES (?1, ?2, ?3, 0, 1) ON CONFLICT DO NOTHING";

export async function countNeedMoreOpen(db: D1Database, userId: string, now = Date.now()): Promise<void> {
  await db.prepare(MARK).bind(NEED_MORE_SCOPE, `open|${userId}`, dayKey(now)).run();
}

/** Keeps an account's answer in place of any earlier one, so changing their mind doesn't count twice. */
export async function saveNeedMoreAnswer(db: D1Database, userId: string, answer: NeedMoreAnswer, now = Date.now()): Promise<void> {
  const picked = [...new Set(answer.wants.map((w) => `want:${w}`)), ...(answer.pay ? [`pay:${answer.pay}`] : [])];
  await db.batch([
    db.prepare("DELETE FROM usage_daily WHERE scope = ?1 AND scope_id IN (SELECT value FROM json_each(?2))").bind(NEED_MORE_SCOPE, JSON.stringify([...WANT, ...PAY].map((c) => `${c}|${userId}`))),
    ...picked.map((choice) => db.prepare(MARK).bind(NEED_MORE_SCOPE, `${choice}|${userId}`, dayKey(now))),
  ]);
}

/** Reads the totals: `rows` is one row per account and choice (needMoreRows). */
export function needMoreTotals(rows: { key: string }[]): AdminNeedMoreDto {
  const accounts = new Map<string, Set<string>>();
  for (const { key } of rows) {
    const at = key.indexOf("|");
    const user = key.slice(at + 1);
    accounts.set(user, (accounts.get(user) ?? new Set()).add(key.slice(0, at)));
  }
  const all = [...accounts.values()];
  const count = (...picked: string[]) => all.filter((a) => picked.every((p) => a.has(p))).length;
  const byPay = (...picked: string[]) => Object.fromEntries(NEED_MORE_PAY.map((p) => [p, count(...picked, `pay:${p}`)])) as Record<NeedMorePay, number>;
  return {
    opened: count("open"),
    answered: all.filter((a) => [...a].some((p) => p !== "open")).length,
    pay: byPay(),
    wants: NEED_MORE_WANTS.map((want) => ({ want, accounts: count(`want:${want}`), ...byPay(`want:${want}`) })),
  };
}

export const needMoreRows = (db: D1Database) => db.prepare("SELECT DISTINCT scope_id AS key FROM usage_daily WHERE scope = ?1").bind(NEED_MORE_SCOPE);
