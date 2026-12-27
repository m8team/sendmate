import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');

/**
 * The account Settings page (/app/account/email): the addresses notifications can go to, today's
 * email allowance, and connecting the account's own Resend key and sender address.
 *
 * A few functions are called with an invisible marker in place of a value, so the value can be shown
 * in bold or monospace: write the whole sentence, and put the value wherever it belongs.
 */
export const account = {
  /** The page title, its heading and its breadcrumb. */
  title: 'Settings',
  sub: 'Your email addresses and how notifications are sent. Each form’s own settings are under the form.',
  loadFailed: 'Couldn’t load your email settings',

  /** The list of addresses that can receive notifications. */
  addresses: {
    title: 'Email addresses',
    help: 'Addresses that can receive notifications. Each one confirms by email first.',
    /** HTML. Under help: how the no-account forms sent to an address can move in. */
    claimNote: 'Forms set up for an address, like <code>/f/hello@yourbusiness.com</code>, can move into this account: add the address, open the link we email it, and choose to move them. For a form made later, add the address again.',
    /** Tag on an address. Tooltip below explains it. */
    bounced: 'Bounced',
    bouncedHint: 'Mail to this address bounced, or it was reported as spam, so we’ve stopped sending to it.',
    /**
     * Tag on a confirmed address. `date` is a short day and month ("3 Mar"), or null if unknown;
     * `login` is true for the address they sign in with.
     */
    verified: (v: { date: string | null; login: boolean }) => `${v.date ? `Verified ${v.date}` : 'Verified'}${v.login ? ' · your login' : ''}`,
    notVerified: 'Not verified',
    /** Shown after resending a confirmation link. */
    sent: 'Sent',
    sentStop: 'Sent.',
    /** Countdown until the link can be sent again; `time` is like "0:42". */
    resendIn: (v: { time: string }) => `Resend in ${v.time}`,
    /** Button. */
    resendLink: 'Resend link',
    /** The same button, read out by screen readers. */
    resendLinkTo: (v: { email: string }) => `Resend link to ${v.email}`,
    sending: 'Sending…',
    /** Screen-reader label for the bin button on an address. */
    removeAddress: (v: { email: string }) => `Remove ${v.email}`,
    /** Screen-reader label for the new-address field. */
    addLabel: 'Add an address',
    /** Button next to the new-address field. */
    add: 'Add and verify',
    linkSent: (v: { email: string }) => `Verification link sent to ${v.email}.`,
    added: (v: { email: string }) => `${v.email} added.`,
    checkInbox: (v: { email: string }) => `Check ${v.email} for a verification link.`,
    removed: (v: { email: string }) => `Removed ${v.email}. Email channels sending there have stopped.`,
    /** Errors under the new-address field. */
    newEmpty: 'Type the address you want notifications sent to.',
    newBad: 'That email doesn’t look quite right. Check for typos.',
  },

  /** Today's emails against the daily limit. */
  usage: {
    title: 'Daily email limit',
    help: 'Shared by all your forms. Resets at 00:00 UTC.',
    /** With their own working key. `from` is their sender address, shown in bold. */
    noLimit: (v: { from: string }) => `No limit. Emails go through your own Resend account from ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `${v.used} of ${v.limit} sent today`,
    /** Screen-reader name of the meter. */
    meterLabel: 'Emails sent through our sender today',
    meterValue: (v: { used: number; limit: number }) => `${v.used} of ${v.limit} emails sent today`,
    /** `digestAt` is a time of day, like "18:00". */
    note: (v: { limit: number; digestAt: string }) =>
      `After ${v.limit}, emails wait for the ${v.digestAt} digest. Discord, Slack, Telegram and webhooks don’t count.`,
  },

  /** Their own Resend key (BYOK): the panel, the form to paste it in, and the saved key. */
  key: {
    title: 'Your own Resend key',
    help: 'Removes the daily limit and sends from your own domain.',
    security: 'Stored encrypted. Only the last four characters are ever shown.',

    /** The form. */
    keyLabel: 'Resend API key',
    /** Button that shows or hides the typed key. Short: on small screens only the icon shows. */
    show: 'Show',
    hide: 'Hide',
    /** The same button, read out by screen readers. */
    showKey: 'Show key',
    hideKey: 'Hide key',
    /** "API Keys" and "Create API key" are Resend's own menu names. */
    keyHint: 'In Resend: API Keys → Create API key (full access).',
    fromLabel: 'Send notifications from',
    fromHint: 'Must be on a domain you’ve verified in Resend.',
    checking: 'Checking…',
    /** Button. */
    replace: 'Replace key',
    /** Button: saves a key for the first time. */
    connect: 'Connect',

    /** The checklist while Resend checks a key. */
    checkingWithResend: 'Checking with Resend…',
    checkFormat: 'Key looks like a Resend key',
    checkWho: 'Asking Resend who you are',
    checkDomain: 'Checking your sending domain',
    /** Read out by screen readers after a step. */
    stepDone: '(done)',
    stepNow: '(in progress)',

    /** Errors from connecting. `message` is the reason, already a sentence. */
    rejectedTitle: 'Resend didn’t accept that',
    checkFailedTitle: 'Couldn’t check the key',
    nothingSaved: (v: { message: string }) => `${v.message} Nothing was saved.`,
    verifiedToast: 'Key verified. You’re on unlimited email.',

    /** The saved key. */
    connected: 'Connected',
    rejected: 'Resend rejected your key',
    rejectedHelp: 'Emails wait for the digest until you replace it.',
    /** Heading over Resend's own error message. */
    whatResendSaid: 'What Resend said',
    /** Screen-reader label before the key's last four characters. */
    savedKey: 'Saved key:',
    /** Tags on the saved key. */
    canSend: 'Can send',
    rejectedTag: 'Rejected',
    /** Button. */
    remove: 'Remove key',
    removeTitle: 'Remove your key?',
    removeBody: (v: { limit: number }) => `Emails go back to our sender, limited to ${v.limit} a day.`,
    keep: 'Keep it',
    removing: 'Removing…',
    confirmRemove: 'Yes, remove key',
    removedToast: (v: { n: number }) =>
      `Key removed. You’re back on our sender, ${pl(v.n, { one: '1 instant email a day', other: `${v.n} instant emails a day` })}.`,
    removeFailed: (v: { error: string }) => `Couldn’t remove the key: ${v.error}`,

    /** Why a pasted key can't be right. */
    formatEmpty: 'Paste your key first. It starts with re_.',
    formatSpace: 'There’s a space in there. Keys don’t have spaces, so something extra got copied.',
    formatPrefix: 'Resend API keys start with re_. Check you copied the key itself, not its name or id.',
    formatShort: 'That’s too short to be a Resend key. Did the end get cut off?',
    formatChars: 'That has characters Resend keys don’t use. Try copying it again.',
  },

  /** Choosing the address notifications come from, with a saved key. */
  sender: {
    legend: 'Send notifications from',
    /** Screen-reader labels for the fields. */
    nameLabel: 'Sender name',
    localLabel: 'Name before the @',
    domainLabel: 'Verified domain',
    freeLabel: 'From address',
    /** Placeholder for the sender name when the account has no name. */
    you: 'You',
    restricted: 'That’s a sending-only key, so we can’t list your domains. Type an address on a domain you’ve verified in Resend.',
    /** `error` is why the domains couldn't be loaded, already a sentence. */
    domainsError: (v: { error: string }) => `${v.error} Type the address instead.`,
    onlyVerified: 'Only domains you’ve verified in Resend show up here.',
    noDomains: 'No verified domains found in Resend yet. Type an address on a domain you’ve verified.',
    /** `from` is the sender address, shown in bold. */
    inboxesSay: (v: { from: string }) => `Inboxes will say ${v.from}.`,
    checking: 'Checking with Resend…',
    /** Button. */
    save: 'Save from address',
    savedToast: (v: { from: string }) => `From address saved: ${v.from}`,
    /** Errors. hello@yourdomain.com is an example address; keep it as it is. */
    fromEmpty: 'Which address should notifications come from? It has to be on a domain you’ve verified in Resend.',
    fromBad: 'Use an address like hello@yourdomain.com, or Your Name <hello@yourdomain.com>.',
    localBad: 'Use letters, numbers, dots, dashes or plus signs before the @.',
  },
};
