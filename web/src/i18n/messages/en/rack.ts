import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');

/**
 * The forms list (/app), the dashboard's home page: the header, the table of forms, the card for
 * people who signed in with a different address than their forms use, and the one-off
 * "How did you hear about sendm8?" question.
 */
export const rack = {
  /** Page title (browser tab and breadcrumb) and the page heading. */
  title: 'Forms',
  /** Button in the page header. */
  newForm: 'New form',
  /** Under the heading, before the unread counts have loaded. */
  formCount: (v: { n: number }) => pl(v.n, { one: '1 form', other: `${v.n} forms` }),
  /** Under the heading once unread counts are in. `unread` is a number, maybe with "+" (e.g. "25", "100+"). */
  formCountUnread: (v: { n: number; unread: string }) =>
    pl(v.n, { one: `1 form · ${v.unread} unread`, other: `${v.n} forms · ${v.unread} unread` }),
  /** Heading of the error notice when the list won't load. */
  loadFailed: 'Couldn’t load your forms',

  table: {
    /** Screen-reader name for the table. */
    label: 'Your forms',
    /** Column headings. Keep them short: the columns are narrow. */
    colForm: 'Form',
    colUnread: 'Unread',
    colMonth: 'This month',
    colLast: 'Last submission',
    /** Screen-reader only: the column holding each form's copy button. */
    colEndpoint: 'Endpoint',
    emptyTitle: 'No forms yet',
    emptyBody: 'Create a form to get an endpoint, then point your site’s form at it.',
    /** Under the table, before "Need more?". The number comes formatted. */
    monthlyLimit: (v: { limit: string }) => `Each form keeps ${v.limit} submissions a month.`,
    /** Link under the empty forms table, for someone who has lists but no forms. "Lists" is the name of that section. */
    listsElsewhere: 'Your lists are under Lists',
  },

  row: {
    /** Under a form waiting for its owner to confirm by email. `address` is an email address. */
    pending: (v: { address: string }) => `Confirm the email we sent to ${v.address} to start delivering.`,
    /** The same, when we don't know the address. */
    pendingNoAddress: 'Confirm the email we sent to the address to start delivering.',
    paused: 'New submissions are rejected until you resume it.',
    /** Under a form an admin has switched off. `flag` is the reason code, left untranslated. */
    disabled: 'Not taking submissions.',
    disabledFlag: (v: { flag: string }) => `Not taking submissions (${v.flag}).`,
    /**
     * Phones only: the row's numbers sit on one line with these after them, e.g. "2 unread" and
     * "0 / 1,000 this month". Each starts with a space and follows the number.
     */
    unreadSuffix: ' unread',
    monthSuffix: ' this month',
    /** In the "Last submission" column when nothing has come in. */
    noneYet: 'None yet',
    /** Tooltip on the copy button. */
    copyEndpoint: 'Copy endpoint',
    /** Screen-reader label for the copy button. `name` is the form's name. */
    copyEndpointFor: (v: { name: string }) => `Copy endpoint for ${v.name}`,
    /** Toast after copying. */
    endpointCopied: 'Endpoint copied',
  },

  /** Shown on an empty list, for people whose forms belong to another email address. */
  otherAddress: {
    title: 'Expecting a form here?',
    /** HTML. `email` is the address the link went to, already escaped and wrapped in <strong>. */
    sent: (v: { email: string }) => `We emailed ${v.email} a link. Open it and choose to move that address’s forms here.`,
    /**
     * HTML. Keep the tags. `email` is the address they're signed in with, already escaped and wrapped
     * in <strong>.
     */
    body: (v: { email: string }) =>
      `Forms made with an address in the URL (like <code>/f/hello@yourbusiness.com</code>) belong to that address. You’re signed in as ${v.email}. Add the other address to bring its forms here.`,
    /** Screen-reader label for the email box. */
    inputLabel: 'The address your form sends to',
    /** Button. */
    send: 'Send link',
    sending: 'Sending…',
    /** Error when what they typed isn't an email address. */
    invalid: 'Enter the email address your form sends to.',
  },

  /** A small card under the forms table, until they answer or skip it. */
  heardFrom: {
    title: 'How did you hear about sendm8?',
    sub: 'One quick question. It helps us know what’s working.',
    /** Shown briefly after they answer. */
    thanks: 'Thanks, that helps.',
    /** The answers. Product names stay as they are. */
    choices: {
      search: 'Search engine',
      /** One choice for every AI tool, assistant or builder: people split the same tool across two. */
      ai_tool: 'An AI tool (ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: 'Social media',
      friend: 'A friend or colleague',
      article: 'A blog post or article',
      other: 'Something else',
      /** Not a choice: how the admin panel lists people who closed the question. */
      skipped: 'Skipped the question',
    },
    /** Heading over a row of AI product names to tap. */
    whichOne: 'Which one?',
    /** After a field label, in grey. */
    optional: '(optional)',
    /** Label of the free-text box when product names are shown above it. */
    orTypeAnother: 'Or type another',
    /** Label of the free-text box for the other answers. */
    anythingToAdd: 'Anything to add?',
    /** Placeholders for the free-text box. */
    placeholderFriend: 'Who should we thank?',
    placeholderAi: 'Which one?',
    placeholderOther: 'Which site, post or person?',
    /** Buttons. */
    skip: 'Skip',
  },
};
