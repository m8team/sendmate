import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');

/** Words for what the API reports in codes: why something was marked as spam, why a delivery failed. */
export const data = {
  /** Shown in a submission's spam check list. */
  spamReason: {
    aiSure: (v: { pct: number }) => `AI double-check: ${v.pct}% sure it’s spam`,
    ai: 'AI double-check thought it looked like spam',
    links: (v: { n: number }) => pl(v.n, { one: '1 link in one message', other: `${v.n} links in one message` }),
    linksMany: 'Lots of links in one message',
    phrases: (v: { n: number }) => pl(v.n, { one: 'A known spam phrase', other: `${v.n} known spam phrases` }),
    phrasesMany: 'Several known spam phrases',
    markupLinks: 'Links written as HTML or BBCode, a favourite of spam bots',
    urlOnly: 'The message is just a link',
    disposable: 'Sent from a throwaway email provider',
    disposableFrom: (v: { domain: string }) => `Sent from a throwaway email provider (${v.domain})`,
    gibberish: 'The message reads like keyboard mash',
    noBrowser: 'Posted by a script: no browser and no page it came from',
    honeypot: 'The hidden honeypot field was filled in',
    sensitive: 'Has a field that looks like it collects passwords or card details',
    sensitiveField: (v: { field: string }) => `Has a field that looks like it collects passwords or card details (“${v.field}”)`,
    phishingLure: 'Reads like phishing: an account problem and a link to verify it',
    walletAddress: 'Has a crypto wallet address in it',
    botSender: 'Sent from an address our bot check caught on another form',
    sameText: 'The same text opened several new forms within minutes',
    formFlagged: 'The form is flagged for review',
    marketplacePhish: 'Reads like a marketplace scam: “your item sold”, with a link to get paid',
    leadgenSender: 'Sent from a domain used for lead-generation pitches',
    placeholderPhone: 'Has a fake phone number that a known spam bot fills in',
    generatedCompany: 'The company name looks made up by a bot',
    botLead: 'Filled in with the made-up details a known form bot uses',
    /** One hint of that bot, not enough to call it spam. */
    botCompany: 'Gives a big brand as the company, as a known form bot does',
    botName: 'First and last name run together, as a known form bot writes them',
    /** A code this page has no wording for, such as one from a newer Worker. */
    other: 'Flagged by one of our automatic checks',
  },
  /** Why a delivery didn't happen. Lower case: it follows "Not sent: " or similar in the delivery list. */
  deliveryError: {
    recipient_removed: 'the address was removed from your account',
    channel_disabled: 'the channel was turned off before the digest went out',
    recipient_unverified: 'the address hasn’t been verified yet',
    byok_key_rejected: 'Resend rejected your API key, so it waits for the digest',
    instant_limit_reached: 'today’s instant emails were used up, so it waits for the digest',
    channel_type_unsupported: 'this kind of channel isn’t supported for this form',
  },
  /** A delivery to a channel that has since been deleted. */
  removedChannel: 'Removed channel',
  /** When a request fails before the API could say why. */
  request: {
    serverError: 'Something went wrong on our end. Try again in a moment.',
    failed: 'That didn’t work. Try again.',
    network: 'Couldn’t reach sendm8. Check your connection, or whether an ad blocker is stopping the request, and try again.',
    networkShort: 'Couldn’t reach sendm8. Check your connection and try again.',
    badResponse: 'The server sent something we didn’t understand. Try again.',
  },
};
