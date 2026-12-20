import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');

/**
 * Sign-up lists (a waitlist, a newsletter box): the Lists page (/app/lists), the list's own page
 * (/app/lists/<id>), and what changes on the settings page for a list. sendm8 keeps the people who sign
 * up and never emails them: the owner exports the list and writes to them from their own email tool.
 * Keep that meaning exact wherever it comes up.
 */
export const lists = {
  /** Button on the Lists page, and the name of the + next to Lists in the sidebar. */
  newList: 'New list',

  /** The Lists page (/app/lists). */
  rack: {
    /** Page title, heading, and the section's name in the sidebar and breadcrumbs. */
    title: 'Lists',
    /** A note above the table of lists. */
    sub: 'Waitlist and newsletter sign-ups. sendm8 keeps them and never emails the people on them.',
    /** Screen-reader name for the table. */
    label: 'Your lists',
    /** Column headings. */
    colList: 'List',
    colPeople: 'People',
    /** Under the Lists page heading: how many lists, and how many people on them in all. `count` is `people` formatted. */
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: '1 list', other: `${v.n} lists` })} · ${pl(v.people, { one: '1 person', other: `${v.count} people` })}`,
    /** Heading of the error notice when the lists won't load. */
    loadFailed: 'Couldn’t load your lists',
    /** The Lists page with no lists: a heading, then lists.create.sub, then a button and this link to the docs. */
    emptyTitle: 'No lists yet',
    howItWorks: 'How lists work',
  },

  /** The small dialog "New list" opens. */
  create: {
    title: 'New list',
    sub: 'A waitlist or newsletter sign-up box. People sign up on your site, sendm8 keeps the list, and you export it to email them from your own tool.',
    nameLabel: 'Name',
    namePlaceholder: 'Launch waitlist',
    create: 'Create list',
    creating: 'Creating…',
  },

  /** The list's page. */
  page: {
    /** Browser tab and breadcrumb until the list has loaded. */
    title: 'List',
    /** Browser tab once it has. */
    pageTitle: (v: { name: string }) => `${v.name} · List`,
    /** Under the list's name. `count` is `n` formatted, like "1,234". */
    count: (v: { n: number; count: string }) => pl(v.n, { one: '1 person on the list', other: `${v.count} people on the list` }),
    /** Button that downloads the whole list. CSV is a format name: keep it. */
    exportCsv: 'Export CSV',
  },

  /** The standing note on the list's page. */
  noEmail: {
    title: 'sendm8 never emails the people on this list',
    body: 'Export it to write to them from your own email tool, and honour unsubscribes there. When someone asks to be removed, remove them here.',
  },

  /** Notices when the list isn't simply taking sign-ups. The settings page shows them too. */
  state: {
    /** HTML. `address` is already formatted (bold). */
    pendingBody: (v: { address: string }) => `We sent a link to ${v.address}. Until it’s clicked, sign-ups are kept but the list can only take a few.`,
    pausedTitle: 'Sign-ups are paused',
    pausedBody: 'People who try to join are turned away. Nobody on the list is removed.',
    /** Link to the settings page, where the list can be resumed. */
    openSettings: 'Resume in settings',
    disabledTitle: 'This list has been switched off',
    /** `flag` is a short reason from our moderation, in English, or null. */
    disabledBody: (v: { flag: string | null }) => `It isn’t taking sign-ups${v.flag ? ` (${v.flag})` : ''}.`,
  },

  /** How to put the list on a site. */
  setup: {
    title: 'Add it to your site',
    /** HTML. Keep the tags. */
    intro: 'Point a form’s <code>action</code> at this endpoint. It needs an <code>email</code> field; a <code>name</code> and any other fields are kept too.',
    /** Screen-reader name for the endpoint box. */
    endpoint: 'Endpoint',
    /** The button's text inside the copyable HTML. */
    snippetButton: 'Join the waitlist',
    snippetCopied: 'HTML copied',
    /** HTML. `url` is already escaped. */
    countNote: (v: { url: string }) => `To show how many have signed up, fetch <code>${v.url}</code>.`,
  },

  /** The table of people on the list. */
  people: {
    title: 'People',
    search: 'Search by address',
    /** Column headings. */
    colEmail: 'Email',
    colName: 'Name',
    colSignedUp: 'Signed up',
    colSource: 'Signed up on',
    /** Screen-reader only: the column of remove buttons. */
    colActions: 'Actions',
    /** Under an address: what the sign-up form said they agreed to. `text` is the site's own words. */
    consent: (v: { text: string }) => `Agreed to: “${v.text}”`,
    loading: 'Loading the people on this list',
    empty: 'Nobody has signed up yet.',
    noMatches: (v: { q: string }) => `No address on the list contains “${v.q}”.`,
    loadFailed: 'Couldn’t load the people on this list',
    loadMore: 'Load more',
    /** Screen-reader name for a row's remove button. */
    removeLabel: (v: { email: string }) => `Remove ${v.email}`,
    confirmRemove: (v: { email: string }) => `Remove ${v.email} from the list? This can’t be undone.`,
    removed: (v: { email: string }) => `Removed ${v.email}`,
    removeFailed: (v: { error: string }) => `Couldn’t remove them: ${v.error}`,
  },

  /** For unsubscribe and erasure requests. */
  removeAddress: {
    title: 'Remove an address',
    desc: 'For unsubscribe and erasure requests. Removes whoever signed up with the address, however they spelled it.',
    label: 'Email address',
    submit: 'Remove',
    working: 'Removing…',
    invalid: 'Enter an email address.',
    /** `n` is how many sign-ups went: one address can have signed up as you+news@ and you@. */
    removed: (v: { n: number; email: string }) => pl(v.n, { one: `Removed ${v.email} from the list.`, other: `Removed ${v.n} sign-ups with ${v.email}.` }),
    none: (v: { email: string }) => `Nobody on the list signed up with ${v.email}.`,
  },

  /** The Notifications tab of a list's settings: one switch. */
  summary: {
    sub: 'What sendm8 sends you about this list.',
    title: 'Daily summary email',
    /** `time` is a time of day, like "08:00". */
    desc: (v: { time: string }) => `Around ${v.time} on days people sign up: how many joined. It goes to you, never to the people on the list.`,
  },

  /** Under the Spam tab's heading, for a list. */
  spamSub: 'A honeypot field and your own Turnstile widget keep bots off the list.',

  /** The Danger zone tab, for a list. Keys match the form's, so the panel can swap them. */
  danger: {
    /** Row title and button. */
    resume: 'Resume sign-ups',
    pause: 'Pause sign-ups',
    /** The tag next to Pause / Resume. */
    tagActive: 'Taking sign-ups',
    locked: 'This list’s status can’t be changed from here right now.',
    pausedDesc: 'New sign-ups are turned away until you resume it.',
    activeDesc: 'Stop taking sign-ups. Nobody on the list is removed.',
    /** Toasts. */
    resumed: 'Sign-ups resumed.',
    paused: 'Sign-ups paused. New ones are turned away.',
    exportTitle: 'Export the list',
    /** `count` is `n` formatted. */
    exportDesc: (v: { n: number; count: string }) => pl(v.n, { one: 'The 1 person on it, as CSV.', other: `All ${v.count} people on it, as CSV.` }),
    deleteTitle: 'Delete this list',
    /** `count` is `n` formatted. */
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, { one: 'Deletes the list and the 1 person on it. This can’t be undone.', other: `Deletes the list and the ${v.count} people on it. This can’t be undone.` }),
    /** Button. */
    deleteForm: 'Delete list',
  },

  /** A list's page or settings when the list can't be shown. */
  loader: {
    /** Screen-reader label on the loading placeholder. */
    loading: 'Loading list',
    notFoundTitle: 'List not found',
    notFoundBody: 'It doesn’t exist, or it belongs to another account. Check the link, or pick one of your lists.',
    /** Button back to the Lists page. */
    allLists: 'All lists',
    errorTitle: 'Couldn’t open this list',
  },

  /** The settings page's wording that differs for a list. Everything else there reads the same for a form and a list. */
  settings: {
    /** Screen-reader name for the list of tabs. */
    tabsLabel: 'List settings',
    nameLabel: 'List name',
    /** HTML. */
    endpointDesc: 'Use it as your sign-up form’s <code>action</code>.',
    redirectLabel: 'Redirect after sign-up',
    redirectDesc: 'Where people go after signing up. Leave empty for our thank-you page.',
    /** Under Allowed domains when there are none. */
    domainsEmpty: 'Any website can post to this list until you add a domain.',
    /** Field errors. */
    nameError: 'A list needs a name, even a silly one.',
    domainMax: 'That’s ten already, the most a list can have.',
    /** After deleting the list, on the way back to the Lists page. */
    deleted: 'Deleted. Taking you back to your lists…',
  },
};
