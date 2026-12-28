import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');
const submissions = (n: number) => pl(n, { one: '1 submission', other: `${n} submissions` });

/**
 * A form's inbox (/app/forms/<id>): the list of submissions with its folders, search and bulk actions,
 * and the detail pane for the one that's open (who sent it, where it was delivered, the spam check).
 * "Post" and "binned" are a small postal theme the dashboard uses; keep it light.
 * `reason` values are already-translated error messages; `name` values are what the visitor typed.
 */
export const inbox = {
  /** Page title before the form has loaded. */
  title: 'Inbox',
  /** Page title (browser tab) once the form's name is known. */
  pageTitle: (v: { name: string }) => `${v.name} inbox`,
  /** First breadcrumb, a link back to the list of forms. */
  crumbForms: 'Forms',
  /** "N submissions", used inside toasts below. */
  submissions: (v: { n: number }) => submissions(v.n),

  /** Buttons in the topbar. Labels hide on narrow screens, so short is good. */
  topbar: {
    copyEndpoint: 'Copy endpoint',
    /** Toast after copying the form's endpoint URL. */
    endpointCopied: 'Endpoint copied',
    /** Link to this form's settings. */
    settings: 'Settings',
    export: 'Export',
  },

  /** The Export popover in the topbar. CSV and JSON are format names; keep them. */
  exportMenu: {
    label: 'Export submissions',
    /** Placeholder until the inbox says which folder is open. */
    scopeDefault: 'Exports everything in the current folder',
    csvHint: 'For spreadsheets',
    jsonHint: 'Everything, including delivery history',
    /** Top line of the menu. `folder` is a folder name from `folders` (Inbox, Spam…). */
    scopeSearch: (v: { folder: string; query: string }) => `Exports ${v.folder} matching “${v.query}”`,
    scopeAll: (v: { folder: string }) => `Exports everything in ${v.folder}`,
    /** The Unread folder exports the whole inbox. */
    scopeAllUnread: (v: { folder: string }) => `Exports everything in ${v.folder} (read and unread)`,
    /** Toast while the export runs. `folder` is from `foldersInline`, `format` is CSV or JSON. */
    packing: (v: { folder: string; format: string }) => `Packing ${v.folder} as ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `Packing ${v.folder} (search results) as ${v.format}…`,
    nothing: 'Nothing in this view to export',
    exported: (v: { format: string }) => `Exported as ${v.format}`,
    exportedN: (v: { n: number; format: string }) => `Exported ${submissions(v.n)} as ${v.format}`,
    failed: (v: { reason: string }) => `Export failed: ${v.reason}`,
  },

  /** While the form loads, and when it can't. */
  loader: {
    /** Screen-reader label on the loading placeholder. */
    loading: 'Loading form',
    /** Breadcrumb when the form doesn't exist. */
    notFoundCrumb: 'Not found',
    notFoundTitle: 'Form not found',
    notFoundBody: 'It doesn’t exist, or it belongs to another account. Check the link, or pick one of your forms.',
    /** Button back to the list of forms. */
    allForms: 'All forms',
    errorTitle: 'Couldn’t open this form',
  },

  /** Folder tabs above the list. */
  folders: { inbox: 'Inbox', unread: 'Unread', starred: 'Starred', spam: 'Spam', held: 'Held', all: 'All' },
  /** The same folders inside a sentence ("Packing spam as CSV…"). */
  foldersInline: { inbox: 'inbox', unread: 'unread', starred: 'starred', spam: 'spam', held: 'held', all: 'all' },
  /** Screen-reader label on the folder tabs. */
  filterLabel: 'Filter submissions',

  /** The list pane. */
  list: {
    /** Screen-reader label for the list pane. */
    label: 'Submissions',
    search: 'Search submissions',
    clearSearch: 'Clear search',
    /** Under the search box: how many are shown. "+" means more can be loaded. */
    count: (v: { n: number; more: boolean }) => (v.more ? `${v.n}+ items` : pl(v.n, { one: '1 item', other: `${v.n} items` })),
    countFound: (v: { n: number; more: boolean }) => (v.more ? `${v.n}+ items found` : pl(v.n, { one: '1 item found', other: `${v.n} items found` })),
    loading: 'Loading submissions',
    loadFailed: 'Couldn’t load submissions',
    /** Button at the bottom of the list. */
    loadOlder: 'Load older',
    loadOlderSubmissions: 'Load older submissions',
    backToInbox: 'Back to the inbox',
    refreshFailed: (v: { reason: string }) => `Couldn’t refresh: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `Couldn’t load more: ${v.reason}`,
    /** Toast when an email’s “View submission” link can’t open it (deleted, or not this form’s). */
    openLinkFailed: (v: { reason: string }) => `Couldn’t open the linked submission: ${v.reason}`,
  },

  /** The shortcut cheat sheet under the list. Each word follows its key: "j k move", "↵ open". */
  keys: { move: 'move', open: 'open', star: 'star', select: 'select', search: 'search' },

  /** What an empty folder says. */
  empty: {
    noMatches: 'No matches',
    /** After a search with no results, per folder. */
    noMatchesBody: {
      inbox: (v: { query: string }) => `No inbox submissions match “${v.query}”. Try a name, an email or a word from the message.`,
      unread: (v: { query: string }) => `No unread submissions match “${v.query}”. Try a name, an email or a word from the message.`,
      starred: (v: { query: string }) => `No starred submissions match “${v.query}”. Try a name, an email or a word from the message.`,
      spam: (v: { query: string }) => `No spam submissions match “${v.query}”. Try a name, an email or a word from the message.`,
      held: (v: { query: string }) => `No held submissions match “${v.query}”. Try a name, an email or a word from the message.`,
      all: (v: { query: string }) => `No submissions match “${v.query}”. Try a name, an email or a word from the message.`,
    },
    unreadTitle: 'All caught up',
    unreadBody: 'Nothing unread.',
    starredTitle: 'Nothing starred',
    /** "s" is the keyboard shortcut; keep it. */
    starredBody: 'Star a submission (or press s) to keep it here.',
    spamTitle: 'No spam',
    spamBody: 'Anything the spam check catches shows up here.',
    heldTitle: 'Nothing held',
    heldBody: 'Submissions held by the phishing check show up here for review.',
    inboxTitle: 'No submissions yet',
    /** `endpoint` is the form's address, e.g. sendm8.com/f/abc123. */
    inboxBody: (v: { endpoint: string }) => `When someone submits a form pointed at ${v.endpoint}, it shows up here.`,
    /** The detail pane with nothing open. */
    detailTitle: 'No submission selected',
    detailBody: 'Pick one from the list to see its contents, where it was delivered and its spam check.',
  },

  /** The bar that replaces the count once anything is ticked. */
  bulk: {
    deselectAll: 'Deselect all',
    selectAll: (v: { n: number }) => `Select all ${v.n} in view`,
    selected: (v: { n: number }) => `${v.n} selected`,
    /** Buttons: mark as read, star, unstar, move to spam, move out of spam. */
    read: 'Read',
    star: 'Star',
    unstar: 'Unstar',
    spam: 'Spam',
    notSpam: 'Not spam',
  },

  /** One row in the list. */
  row: {
    select: (v: { name: string }) => `Select submission from ${v.name}`,
    star: (v: { name: string }) => `Star submission from ${v.name}`,
    /** Read out before an unread row's sender. */
    unread: 'Unread.',
    noMessage: '(no message)',
    hasAttachment: 'Has attachment',
    /** Small status chips. `score` is like 0.93. */
    chipSpam: (v: { score: string }) => `Spam ${v.score}`,
    chipHeld: 'Held',
    chipCaptcha: 'Captcha',
    chipFailed: 'Delivery failed',
    chipRetrying: 'Retrying',
  },

  /** The toast after deleting, with Undo. */
  undo: {
    deletedOne: (v: { name: string }) => `Deleted ${v.name}.`,
    deletedN: (v: { n: number }) => pl(v.n, { one: 'Deleted 1.', other: `Deleted ${v.n}.` }),
    dismiss: 'Dismiss',
    failed: (v: { reason: string }) => `Couldn’t delete: ${v.reason}`,
    restored: 'Restored',
    restoredN: (v: { n: number }) => pl(v.n, { one: '1 restored', other: `${v.n} restored` }),
  },

  /** The strip over an inbox while no message has come from the owner's website. The prompt it copies is in English. */
  goLive: {
    title: 'Get your form on your website',
    body: 'We haven’t had a message from your website yet. Give the prompt to your AI tool or whoever builds your site, or add the HTML yourself. This notice goes once a message arrives from your site.',
    copyPrompt: 'Copy AI prompt',
    promptCopied: 'Prompt copied',
    copyHtml: 'Copy HTML',
    htmlCopied: 'HTML copied',
  },

  /** Strips across the top of the inbox. */
  banners: {
    /** `n` messages were filed as spam in the last week. */
    spamWeek: (v: { n: number }) => pl(v.n, { one: '1 message went to spam this week.', other: `${v.n} messages went to spam this week.` }),
    reviewSpam: 'Review spam',
    dismiss: 'Dismiss',
    underReview: 'This form is under review',
    someHeld: 'Some submissions are held',
    /** `flag` is a short reason code from our review. */
    flagged: (v: { flag: string }) => `It was flagged (${v.flag}), so new submissions are held and not delivered until the review is done.`,
    heldBody: 'They look like they’re collecting passwords or card details, so they weren’t delivered.',
    reviewHeld: 'Review held',
    awaiting: (v: { email: string }) => `Waiting for ${v.email} to confirm`,
    awaitingNoEmail: 'Waiting for the address to confirm',
    /** `ago` is a relative time from `time`, e.g. "2 h ago". */
    awaitingBody: (v: { ago: string }) => `We sent a confirmation email ${v.ago}. Until it’s clicked, submissions are saved here but not delivered.`,
    disabledTitle: 'This form has been switched off',
    disabledBody: 'It isn’t taking new submissions. Existing ones are still here.',
    disabledBodyFlag: (v: { flag: string }) => `It isn’t taking new submissions (${v.flag}). Existing ones are still here.`,
    resumedTitle: 'Form resumed',
    pausedTitle: 'This form is paused',
    resumedBody: 'New submissions are coming in again. Anything sent while it was paused was rejected.',
    /** HTTP 423 is a status code; keep it. */
    pausedBody: 'New submissions are rejected (HTTP 423) and not saved.',
    /** The on/off switch in the paused banner. */
    accepting: 'Accepting submissions',
    resume: 'Resume the form',
    resumedToast: 'Resumed. The form is taking post again.',
    pausedToast: 'Paused. New submissions get turned away.',
    resumeFailed: (v: { reason: string }) => `Couldn’t resume the form: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `Couldn’t pause the form: ${v.reason}`,
  },

  /** The open submission. */
  detail: {
    /** Screen-reader label for the detail pane. */
    label: 'Submission detail',
    /** Arrow buttons on phones. */
    newer: 'Newer submission',
    older: 'Older submission',
    /** Section headings. */
    message: 'Message',
    delivery: 'Delivery',
    spamCheck: 'Spam check',
    details: 'Details',
    /** Buttons in the header. */
    reply: 'Reply',
    star: 'Star',
    starred: 'Starred',
    notSpam: 'Not spam',
    markAsSpam: 'Mark as spam',
    /** Short form of "Mark as spam" on narrow screens. */
    spamShort: 'Spam',
    copyJson: 'Copy JSON',
    copyAsJson: 'Copy as JSON',
    copiedAsJson: 'Copied as JSON',
    noReplyHeld: 'Its contents are hidden while it’s held, so there’s nobody to reply to.',
    noReplyNoEmail: 'This submission has no email field, so there’s nobody to reply to.',
    /** Shown for a field the visitor left empty. */
    leftBlank: 'Left blank',
    filesLabel: 'Attached files',
    /** Under an attachment. `type` is like PDF or PNG; `field` is the form field's name. */
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · field “${v.field}”`,
    /** When the file type is unknown. */
    fileTypeUnknown: 'FILE',
    /** Files that arrived but weren't saved. `names` is a comma-separated list. */
    filesDropped: (v: { names: string }) => `Files not kept: ${v.names}`,
  },

  /** The yellow/grey notice explaining why a submission wasn't delivered. */
  notice: {
    heldTitle: 'Held for review',
    heldBody: 'It looks like it’s collecting passwords or card details, so it wasn’t delivered and its contents are hidden. Held submissions can’t be released.',
    spamTitle: 'Marked as spam',
    spamBody: (v: { days: number }) => pl(v.days, { one: 'It wasn’t delivered, and it’s deleted after 1 day.', other: `It wasn’t delivered, and it’s deleted after ${v.days} days.` }),
    /** Buttons: it was delivered before, or never was. */
    notSpamMove: 'Not spam, move to inbox',
    notSpamDeliver: 'Not spam, deliver it',
    captchaTitle: 'Waiting for a captcha',
    captchaBody: 'The visitor was asked to pass a captcha. It’s delivered when they do.',
  },

  /** The Details section. */
  meta: {
    country: 'Country',
    browser: 'Browser',
    referrer: 'Referrer',
    unknown: 'Unknown',
    /** No referring page. */
    direct: 'None (direct)',
    ip: 'IP address',
    ipNotStored: 'Not stored (hashed)',
    /** The submission's tracking number. */
    reference: 'Reference',
    id: 'ID',
  },

  /** The spam gauge: a 0–1 scale with the spam line marked. Scores look like 0.43. */
  gauge: {
    axisHuman: '0 · human',
    axisSpam: (v: { line: string }) => `spam from ${v.line}`,
    /** Screen-reader description. `verdict` is one of `verdict`. */
    label: (v: { score: string; line: string; verdict: string }) =>
      `Spam score ${v.score} out of 1. Anything from ${v.line} up counts as spam. Verdict: ${v.verdict}.`,
  },

  /** The spam check's verdict, in plain words. */
  verdict: {
    held: 'Held for review',
    captcha: 'Waiting for a captcha',
    spam: 'Spam',
    markedByYou: 'Marked as spam by you',
    letThrough: 'Spammy, but you let it through',
    suspicious: 'A bit suspicious',
    probablyFine: 'Probably fine',
    human: 'Looks human',
  },

  /** Who a submission is from, when there's no name or email to show. */
  sender: {
    held: 'Held for review',
    anonymous: 'Anonymous',
  },
  /** Row preview for a held submission, whose contents are hidden. `fields` is a list of field names. */
  previewHeld: (v: { fields: string }) => `Fields: ${v.fields}`,

  /** Channel types. Discord, Slack and Telegram are brand names and stay as they are. */
  channels: { channel: 'Channel', email: 'Email', webhook: 'Webhook' },

  /** The tag beside the sender: where the submission ended up. */
  status: {
    spam: 'Spam',
    held: 'Held',
    captcha: 'Waiting for captcha',
    inboxOnly: 'Inbox only',
    partlyDelivered: 'Partly delivered',
    notDelivered: 'Not delivered',
    retrying: 'Retrying',
    queuedDigest: 'Queued for digest',
    delivered: 'Delivered',
  },

  /** The Delivery section: one step per channel. `time` values are like 15:35 (UTC). */
  journey: {
    /** When a submission never reached delivery. */
    stoppedSpam: 'Not delivered: marked as spam.',
    stoppedHeld: 'Not delivered while it’s held.',
    stoppedCaptcha: 'Delivered once the visitor passes the captcha.',
    setUpChannel: 'Set up a channel',
    /** Retry button. */
    trying: 'Trying…',
    retryAll: (v: { n: number }) => `Retry all ${v.n}`,
    retryNow: 'Retry now',
    retryFailed: (v: { reason: string }) => `Couldn’t retry: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, { one: 'Tried again. 1 delivery still failed.', other: `Tried again. ${v.n} deliveries still failed.` }),
    retryAllWent: 'Tried again. Everything went through.',

    /** Step titles. */
    received: 'Received',
    saved: 'Saved',
    onHold: 'On hold',
    notSent: 'Not sent anywhere',
    /** Where it came from. Both values may be missing. */
    origin: (v: { country: string | null; referrer: string | null }) =>
      `${v.country ? `From ${v.country}` : 'From somewhere unknown'}, ${v.referrer ? `via ${v.referrer}` : 'no referrer'}.`,
    confirmFirst: 'Nothing goes out until the address is confirmed.',
    noChannels: 'No channels are set up, so it was only saved here.',

    /** The spam check step. Scores look like 0.43; `line` is the spam threshold, like 0.80. */
    tagHeld: 'Held',
    tagCaptcha: 'Captcha',
    tagSpam: 'Spam',
    tagLetThrough: 'Let through',
    tagPassed: 'Passed',
    checkHeld: (v: { score: string }) => `Score ${v.score}. Held for review, so it stopped here.`,
    checkCaptcha: (v: { score: string }) => `Score ${v.score}. Looked a bit suspicious, so the visitor was asked to pass a quick captcha first.`,
    checkSpamOver: (v: { score: string; line: string }) => `Score ${v.score}, over the ${v.line} line.`,
    checkSpamByYou: (v: { score: string }) => `Score ${v.score}. You marked it as spam.`,
    checkLetThrough: (v: { score: string }) => `Score ${v.score}, over the line, but you said it’s not spam.`,
    /** `verdict` is one of `verdict`, e.g. "A bit suspicious". */
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) => `Score ${v.score}. ${v.verdict}, but under the ${v.line} spam line.`,
    checkPassed: (v: { score: string; verdict: string }) => `Score ${v.score}. ${v.verdict}.`,

    /** Where it's kept. `date` is like "14 Oct". */
    storedSpam: (v: { date: string }) => `In the spam folder. Deleted for good around ${v.date} unless you rescue it.`,
    storedHeld: 'In the held folder, not sent anywhere.',
    storedCaptcha: 'Waiting for the visitor to pass the captcha. It’s delivered as soon as they do.',
    storedOk: 'Saved to this inbox.',

    /** Delivery steps. */
    tagInDigest: 'In digest',
    tagDelivered: 'Delivered',
    tagDigest: 'Digest',
    tagRetrying: 'Retrying',
    tagFailed: 'Failed',
    wentInDigest: (v: { date: string }) => `Went out in the ${v.date} digest.`,
    gotThereOnAttempt: (v: { n: number }) => `Got there on attempt ${v.n}.`,
    /** `seconds` is like 1.2. */
    took: (v: { seconds: string }) => `Took ${v.seconds}s.`,
    delivered: 'Delivered.',
    /** Short time labels beside a step. */
    due: (v: { time: string }) => `due ${v.time} UTC`,
    nextDigest: 'next digest',
    next: (v: { time: string }) => `next ${v.time} UTC`,
    digestAt: (v: { time: string }) => `Arrives in the digest at ${v.time} UTC, bundled with the rest of the day’s post.`,
    queuedNextDigest: 'Queued for the next digest email.',
    /** `reason` is what the destination said, or `noResponse`. */
    attemptFailed: (v: { n: number; max: number; reason: string }) => `Attempt ${v.n} of ${v.max} failed: ${v.reason}`,
    /** `in` is from `time.inMinutes`, e.g. "29 min". */
    retryAt: (v: { time: string; in: string }) => `Trying again automatically at ${v.time} UTC, in ${v.in}.`,
    retryDueNow: 'The next automatic try is due now.',
    keepTrying: 'We’ll keep trying automatically.',
    notDelivered: (v: { reason: string }) => `Not delivered: ${v.reason}`,
    gaveUp: (v: { n: number }) => `Gave up after ${v.n} attempts.`,
    noAutoRetry: 'It won’t be retried automatically.',
    noResponse: 'no response',
  },

  /** The reply email the owner's mail app opens, quoting the message back. */
  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    /** `form` is the form's name. */
    subjectDefault: (v: { form: string }) => `Re: your message via ${v.form}`,
    /** Above the quoted message. `date` is like "14 Sep". */
    quoteIntro: (v: { date: string; who: string }) => `On ${v.date}, ${v.who} wrote:`,
  },

  /** Toasts after acting on submissions. */
  actions: {
    starred: (v: { name: string }) => `Starred ${v.name}`,
    starRemoved: 'Star removed',
    starFailed: (v: { reason: string }) => `Couldn’t star it: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `Couldn’t unstar it: ${v.reason}`,
    heldNoSpam: 'Held submissions can’t be moved to spam. Delete it if it isn’t yours.',
    movedToSpam: (v: { days: number }) => pl(v.days, { one: 'Moved to spam. It’ll be binned in 1 day.', other: `Moved to spam. It’ll be binned in ${v.days} days.` }),
    spamFailed: (v: { reason: string }) => `Couldn’t move it to spam: ${v.reason}`,
    heldNoRelease: 'Held submissions stay put until they’ve been reviewed. You can star or delete it.',
    rescued: 'Rescued. Back in your inbox and queued for delivery to your channels.',
    notSpam: 'Not spam. It’s back in your inbox.',
    moveFailed: (v: { reason: string }) => `Couldn’t move it: ${v.reason}`,
    markedRead: (v: { n: number }) => `Marked ${submissions(v.n)} as read`,
    bulkFailed: (v: { reason: string }) => `That didn’t work: ${v.reason}`,
    starredN: (v: { n: number }) => `Starred ${submissions(v.n)}`,
    unstarredN: (v: { n: number }) => `Unstarred ${submissions(v.n)}`,
    heldStay: 'Held submissions stay put until they’ve been reviewed.',
    /** Added after a bulk toast when some picked submissions were held. */
    heldOnesStay: 'Held ones stay put.',
    movedNToSpam: (v: { n: number }) => `Moved ${submissions(v.n)} to spam.`,
    /** After bulk "Not spam". */
    rescuedN: (v: { n: number }) => `Moved ${submissions(v.n)} back to the inbox.`,
    rescuedNQueued: (v: { n: number; queued: number }) => `Moved ${submissions(v.n)} back to the inbox and queued ${v.queued} for delivery.`,
    /** Added after rescuedNQueued when more than `max` were picked. */
    rescueCapped: (v: { max: number }) => `Only ${v.max} are delivered per go, so the rest stay undelivered.`,
  },

  /** The form's status tag, here and in the forms list. */
  formStatus: {
    active: 'Active',
    paused: 'Paused',
    awaiting: 'Awaiting confirmation',
    disabled: 'Disabled',
  },

  /** Times and dates. All times are UTC. */
  time: {
    /** Short month names, January first. */
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    /** A day and a month from `months`, e.g. "14 Sep". */
    dayMonth: (v: { day: number; month: string }) => `${v.day} ${v.month}`,
    /** A date from `dayMonth` and a time, e.g. "14 Sep, 15:35:02 UTC". */
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    /** A time on its own, e.g. "15:35:03 UTC". */
    utc: (v: { time: string }) => `${v.time} UTC`,
    /** How long until something, e.g. "in 29 min". */
    inMinutes: (v: { n: number }) => `${v.n} min`,
    inHours: (v: { n: number }) => `${v.n} h`,
    /** How long ago. Short forms, shown in narrow list rows. */
    justNow: 'just now',
    minutesAgo: (v: { n: number }) => `${v.n} min ago`,
    hoursAgo: (v: { n: number }) => `${v.n} h ago`,
    yesterday: 'yesterday',
    daysAgo: (v: { n: number }) => pl(v.n, { one: '1 day ago', other: `${v.n} days ago` }),
  },
};
