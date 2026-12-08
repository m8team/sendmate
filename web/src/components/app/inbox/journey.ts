/**
 * Pure logic for the submission detail: the status tag, the delivery steps,
 * the reply link and the spam gauge label. No DOM.
 */
import type { IconName } from '../../ui/icons';
import type { Delivery, Form, Submission } from '../../../lib/api/types';
import { clipText, deliveryErrorLabel } from '../../../lib/api/adapters';
import { intlLocale, t } from '../../../i18n';
import { DAY, SPAM_LINE, channelIcon, channelName, dayMonth, digestTime, hhmm, hhmmss, fullTime, inMinutes, verdict } from '../InboxUtils';

export type Tone = 'done' | 'bad' | 'warn' | 'wait' | 'skip';

export interface Step {
  key: string;
  tone: Tone;
  icon: IconName;
  title: string;
  tag?: { text: string; cls: string };
  time?: string;
  lines: string[];
  target?: string;
  /** Failed or retrying delivery: offer "Retry now". */
  retryable?: boolean;
}

const j = t.inbox.journey;
const line = SPAM_LINE.toFixed(2);
const oneDecimal = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const TONE_ICON: Record<Tone, IconName> = { done: 'check', bad: 'x', warn: 'refresh', wait: 'clock', skip: 'minus' };

/** The status tag beside the sender: where this submission ended up, in plain words. */
export function deliveryStatus(s: Submission): { text: string; cls: string } {
  const st = t.inbox.status;
  if (s.status === 'spam') return { text: st.spam, cls: 'tag-signal' };
  if (s.status === 'held') return { text: st.held, cls: 'tag-warn' };
  if (s.status === 'pending_challenge') return { text: st.captcha, cls: 'tag-warn' };
  const ds = s.deliveries;
  if (!ds.length) return { text: st.inboxOnly, cls: '' };
  if (ds.some((d) => d.status === 'failed')) return { text: ds.some((d) => d.status === 'delivered') ? st.partlyDelivered : st.notDelivered, cls: 'tag-signal' };
  if (ds.some((d) => d.status === 'retrying')) return { text: st.retrying, cls: 'tag-warn' };
  if (ds.every((d) => d.status === 'digest')) return { text: st.queuedDigest, cls: '' };
  return { text: st.delivered, cls: 'tag-ok' };
}

/** Destinations sometimes answer with a whole HTML page; keep the first bit. */
const clip = (err?: string) => clipText(deliveryErrorLabel(err)) || j.noResponse;

/** "Discord · #leads", without repeating the channel name when the label already starts with it. */
export function deliveryTitle(d: Delivery) {
  const name = channelName(d.type);
  return d.label && d.label !== name ? `${name} · ${d.label.replace(new RegExp(`^${name} · `), '')}` : name;
}

export interface JourneyContext {
  formId: string;
  formStatus: Form['status'];
  now: number;
  digestHourUtc: number;
  spamRetentionDays: number;
  maxDeliveryAttempts: number;
}

function checkStep(s: Submission): Step {
  const score = s.spamScore.toFixed(2);
  const base = { key: 'check', icon: 'shield' as const, title: t.inbox.detail.spamCheck };
  if (s.status === 'held') return { ...base, tone: 'warn', tag: { text: j.tagHeld, cls: 'tag-warn' }, lines: [j.checkHeld({ score })] };
  if (s.status === 'pending_challenge') return { ...base, tone: 'wait', tag: { text: j.tagCaptcha, cls: 'tag-warn' }, lines: [j.checkCaptcha({ score })] };
  if (s.status === 'spam')
    return { ...base, tone: 'bad', tag: { text: j.tagSpam, cls: 'tag-signal' }, lines: [s.spamScore >= SPAM_LINE ? j.checkSpamOver({ score, line }) : j.checkSpamByYou({ score })] };
  if (s.spamScore >= SPAM_LINE) return { ...base, tone: 'warn', tag: { text: j.tagLetThrough, cls: 'tag-warn' }, lines: [j.checkLetThrough({ score })] };
  const v = verdict(s);
  if (v.tone === 'warn') return { ...base, tone: 'done', tag: { text: j.tagPassed, cls: 'tag-warn' }, lines: [j.checkPassedWarn({ score, verdict: v.word, line })] };
  return { ...base, tone: 'done', tag: { text: j.tagPassed, cls: 'tag-ok' }, lines: [j.checkPassed({ score, verdict: v.word })] };
}

function storedLine(s: Submission, spamRetentionDays: number) {
  if (s.status === 'spam') return j.storedSpam({ date: dayMonth(s.createdAt + spamRetentionDays * DAY) });
  if (s.status === 'held') return j.storedHeld;
  if (s.status === 'pending_challenge') return j.storedCaptcha;
  return j.storedOk;
}

function deliveryStep(s: Submission, d: Delivery, ctx: JourneyContext): Step | null {
  const base = { key: d.channelId, icon: channelIcon(d.type), title: deliveryTitle(d) };
  switch (d.status) {
    case 'delivered': {
      if (d.viaDigest)
        return { ...base, tone: 'done', tag: { text: j.tagInDigest, cls: 'tag-ok' }, time: t.inbox.time.at({ date: dayMonth(d.at), time: hhmm(d.at) }), lines: [j.wentInDigest({ date: dayMonth(d.at) })] };
      const took = (d.at - s.createdAt) / 1000;
      return {
        ...base,
        tone: 'done',
        tag: { text: j.tagDelivered, cls: 'tag-ok' },
        time: t.inbox.time.utc({ time: hhmmss(d.at) }),
        lines: [d.attempts > 1 ? j.gotThereOnAttempt({ n: d.attempts }) : took >= 0 && took < 3600 ? j.took({ seconds: oneDecimal.format(took) }) : j.delivered],
      };
    }
    case 'digest': {
      const at = digestTime(s.createdAt, ctx.digestHourUtc);
      const due = at > ctx.now;
      return {
        ...base,
        tone: 'wait',
        tag: { text: j.tagDigest, cls: '' },
        time: due ? j.due({ time: hhmm(at) }) : j.nextDigest,
        lines: [due ? j.digestAt({ time: hhmm(at) }) : j.queuedNextDigest],
      };
    }
    case 'retrying': {
      const next = s.retryAt;
      return {
        ...base,
        tone: 'warn',
        tag: { text: j.tagRetrying, cls: 'tag-warn' },
        time: next ? j.next({ time: hhmm(next) }) : t.inbox.time.utc({ time: hhmm(d.at) }),
        lines: [
          j.attemptFailed({ n: d.attempts, max: ctx.maxDeliveryAttempts, reason: clip(d.error) }),
          next && next > ctx.now ? j.retryAt({ time: hhmm(next), in: inMinutes(next - ctx.now) }) : next ? j.retryDueNow : j.keepTrying,
        ],
        retryable: true,
      };
    }
    case 'failed':
      return {
        ...base,
        tone: 'bad',
        tag: { text: j.tagFailed, cls: 'tag-signal' },
        time: t.inbox.time.utc({ time: hhmmss(d.at) }),
        lines: [j.notDelivered({ reason: clip(d.error) }), d.attempts > 1 ? j.gaveUp({ n: d.attempts }) : j.noAutoRetry],
        retryable: true,
      };
    default:
      return null;
  }
}

/** Received → spam check → saved → one step per channel. */
export function journeySteps(s: Submission, ctx: JourneyContext): Step[] {
  const origin = j.origin({ country: s.meta.countryName ?? null, referrer: s.meta.referrer ?? null });
  const out: Step[] = [
    { key: 'received', tone: 'done', icon: 'arrow-down', title: j.received, time: fullTime(s.createdAt), target: `POST /f/${ctx.formId}`, lines: [origin] },
    checkStep(s),
    { key: 'stored', tone: 'done', icon: 'inbox', title: j.saved, lines: [storedLine(s, ctx.spamRetentionDays)] },
  ];
  if (s.status === 'spam' || s.status === 'held' || s.status === 'pending_challenge') return out;

  for (const d of s.deliveries) {
    const step = deliveryStep(s, d, ctx);
    if (step) out.push(step);
  }
  if (!s.deliveries.length && ctx.formStatus === 'pending_confirmation') {
    out.push({ key: 'confirm', tone: 'skip', icon: 'send', title: j.onHold, lines: [j.confirmFirst] });
  } else if (!s.deliveries.length) {
    out.push({ key: 'none', tone: 'skip', icon: 'send', title: j.notSent, lines: [j.noChannels] });
  }
  return out;
}

/** A mailto: link that quotes the message back, like a mail client's reply. */
export function replyMailto(s: Submission, email: string, who: string, formName: string) {
  const first = Object.entries(s.data).find(([k]) => k === 'message' || k === 'steps')?.[1] ?? '';
  const quoted = first
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n');
  const r = t.inbox.reply;
  const subject = s.special._subject ? r.subject({ subject: s.special._subject }) : r.subjectDefault({ form: formName });
  const body = `\n\n---\n${r.quoteIntro({ date: dayMonth(s.createdAt), who })}\n${quoted}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function gaugeLabel(s: Submission) {
  return t.inbox.gauge.label({ score: s.spamScore.toFixed(2), line, verdict: verdict(s).word });
}
