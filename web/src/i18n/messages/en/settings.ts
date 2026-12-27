/**
 * A form's settings page: the General, Notifications, Channels, Spam and Danger zone tabs, plus the
 * channel rules onboarding shares. Strings marked HTML are put in as markup: keep their tags as they
 * are. Values marked "already formatted" arrive as markup (a bold address, a styled name), so only
 * decide where they go.
 */
import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');

export const settings = {
  /** Page title and heading. */
  title: 'Settings',
  /** The browser tab title once the form has loaded. Keep {name}: it becomes the form's name. */
  titleTemplate: 'Settings · {name}',
  /** Breadcrumb back to the list of forms. */
  crumbForms: 'Forms',
  /** Topbar button to the form's inbox. */
  inbox: 'Inbox',

  /** The tag next to the form's name under the heading. */
  status: {
    active: 'Active',
    paused: 'Paused',
    pending: 'Waiting for confirmation',
    disabled: 'Disabled',
  },

  /** Notices across the top of the page. */
  banner: {
    pendingTitle: 'Waiting for confirmation',
    /** HTML. `address` is already formatted (bold). */
    pendingBody: (v: { address: string }) => `We sent a link to ${v.address}. Until it’s clicked, submissions are saved but not delivered.`,
    /** Stands in for the address in pendingBody when we don't know it. */
    theAddress: 'the address',
    disabledTitle: 'This form has been switched off',
    /** `flag` is a short reason from our moderation, in English, or null. */
    disabledBody: (v: { flag: string | null }) => `It isn’t taking submissions${v.flag ? ` (${v.flag})` : ''}.`,
  },

  /** The tab rail on the left. */
  tabs: {
    /** Screen-reader name for the list of tabs. */
    label: 'Form settings',
    general: 'General',
    notifications: 'Notifications',
    channels: 'Channels',
    spam: 'Spam',
    danger: 'Danger zone',
    /** Screen-reader text for the count badge on the Channels tab. */
    channelCount: (v: { n: number }) => pl(v.n, { one: '1 channel', other: `${v.n} channels` }),
    /** Screen-reader text after a tab whose panel has an invalid field. */
    hasError: '(has an error)',
  },

  /** The sticky bar that appears with unsaved changes. */
  saveBar: {
    /** Screen-reader name for the bar, and its text. */
    unsaved: 'Unsaved changes',
    notSaved: 'Not saved',
    /** Button. */
    discard: 'Discard',
    fixFirst: 'Not saved. Fix the highlighted field first.',
    /** Toast. `error` is a full sentence. */
    failed: (v: { error: string }) => `Not saved: ${v.error}`,
    saved: 'Saved. Changes are live.',
    discarded: 'Changes discarded.',
    /** Browser confirm dialog when leaving the page. */
    leave: 'You have unsaved changes. Leave without saving?',
  },

  general: {
    title: 'General',
    nameLabel: 'Form name',
    nameDesc: 'Only you see this.',
    endpoint: 'Endpoint',
    /** HTML. */
    endpointDesc: 'Use it as your form’s <code>action</code>.',
    /** Toast after copying. */
    endpointCopied: 'Endpoint copied',
    /** Screen-reader name for the second endpoint, the /f/you@example.com one. */
    emailEndpoint: 'Email address endpoint',
    emailEndpointCopied: 'Email endpoint copied',
    redirectLabel: 'Redirect after submit',
    redirectDesc: 'Where people go after submitting. Leave empty for our thank-you page.',
    /** HTML. */
    redirectHint: 'A hidden <code>_next</code> field overrides this.',
  },

  domains: {
    title: 'Allowed domains',
    /** HTML. */
    desc: 'Only these sites (and their subdomains) can post here. <code>localhost</code> always works.',
    /** Screen-reader name for a domain chip's × button. */
    remove: (v: { domain: string }) => `Remove ${v.domain}`,
    empty: 'Any website can post to this form until you add a domain.',
    /** Screen-reader label for the input. */
    addLabel: 'Add a domain',
    /** Button next to the input. */
    add: 'Add',
  },

  notifications: {
    title: 'Notifications',
    sub: 'Email only. Other channels are always instant.',
    emailMe: 'Email me',
    /** `names` is a list of the email channels' labels. Followed by a "Change" link. */
    emailTo: (v: { names: string }) => `To ${v.names}`,
    /** Link-style button to the Channels tab. */
    change: 'Change',
    noEmail: 'No email address is set up for this form.',
    addEmail: 'Add an email address',
    instantTitle: 'Every submission',
    instantDesc: 'One email per submission. Counts towards your daily limit.',
    digestTitle: 'Daily digest',
    /** `time` is like "18:00 UTC". */
    digestDesc: (v: { time: string }) => `One summary email a day at ${v.time}.`,
    offTitle: 'No emails',
    offDesc: 'Submissions still arrive in your inbox and other channels.',
    limitTitle: 'Daily email limit',
    limitDesc: (v: { time: string }) => `Shared by all your forms. Over the limit, emails wait for the ${v.time} digest.`,
    /** The email header. */
    replyTitle: 'Reply-To',
    replyDesc: 'Replying to a notification emails the person who submitted.',
    /** Under it, on sendm8.com only: there are no automatic replies. Followed by the link, which opens "Need more?". */
    autoReply: 'Want your visitors to get an automatic reply? sendm8 can’t do that yet.',
    autoReplyTell: 'Tell us if you’d use it',
    /** HTML. */
    replyAdd: 'Add a field named <code>email</code> or <code>_replyto</code>.',
    /** Tag. */
    ready: 'Ready',
    /** HTML. */
    replyUsing: 'Using your <code>email</code> field.',
    /** Tag. */
    noEmailField: 'No email field',
    subjectTitle: 'Subject line',
    /** HTML. `name` is the form's name, already formatted. The quoted part is the default email subject. */
    /** For a form that still has the name it was given. */
    subjectDescUnnamed: 'Default: “New message from the yoursite.com form”, naming the website each message came from. Set your own with a hidden <code>_subject</code> field.',
    subjectDesc: (v: { name: string }) => `Default: “New submission: ${v.name}”. Set your own with a hidden <code>_subject</code> field.`,
    snippetCopied: 'Snippet copied',
  },

  /** Today's instant-email meter on the Notifications tab. */
  budget: {
    byok: 'No limit: you’re sending with your own Resend key.',
    used: (v: { used: number; limit: number }) => `${v.used} of ${v.limit} used today`,
    /** Tag. */
    limitReached: 'Limit reached',
    /** Screen-reader name and value for the meter. */
    meterLabel: 'Instant emails used today',
    meterValue: (v: { used: number; limit: number }) => `${v.used} of ${v.limit}`,
    overTitle: 'Sending the digest for the rest of today',
    overBody: (v: { time: string }) => `New emails arrive in the ${v.time} digest.`,
    removeLimit: 'Remove the limit with your own Resend key',
    /** Toggle button: pretends the cap is reached, and back. */
    showReal: 'Show real usage',
    preview: 'Preview the limit',
    /** HTML. */
    keyRejected: 'Resend rejected your key, so emails wait for the digest. <a href="/app/account/email">Fix it</a>',
  },

  channels: {
    title: 'Channels',
    sub: (v: { n: number }) =>
      pl(v.n, {
        one: 'Where submissions are delivered. Failed deliveries are retried up to 1 time.',
        other: `Where submissions are delivered. Failed deliveries are retried up to ${v.n} times.`,
      }),
    empty: 'No channels yet. Submissions are only saved to your inbox.',
    checkInboxTitle: 'Check your inbox',
    /** HTML. `address` is already formatted (bold). */
    checkInboxBody: (v: { address: string }) => `We sent a verification link to ${v.address}. Emails to it start once it’s clicked.`,
    /** Buttons. */
    addChannel: 'Add channel',
    addEmail: 'Add email address',
    /** Channel type names. Discord, Slack and Telegram stay as they are. */
    email: 'Email',
    webhook: 'Webhook',
    /** Tags on an email channel. */
    verified: 'Verified',
    notVerified: 'Not verified yet',
  },

  /** One channel in the list, drawn as a routing slip. */
  slip: {
    /** Screen-reader label for the rename input. */
    labelField: 'Channel label',
    /** Screen-reader name for the rename button. */
    renameNamed: (v: { label: string }) => `Rename ${v.label}`,
    rename: 'Rename',
    /** Next to the on/off switch. */
    on: 'On',
    off: 'Off',
    /** HTML. */
    waitingVerify: 'Waiting for this address to click the verification link. <a href="/app/account/email">Resend it</a>',
    /** Button while the test is on its way. */
    sending: 'Sending…',
    sendTest: 'Send test',
    /** Screen-reader name for the Remove button. */
    removeNamed: (v: { label: string }) => `Remove ${v.label}`,
    /** Screen-reader name for the confirm group. */
    confirmLabel: (v: { label: string }) => `Remove ${v.label}?`,
    /** HTML. `label` is already formatted (bold). */
    confirm: (v: { label: string }) => `Remove ${v.label}?`,
    keep: 'Keep it',
    yesRemove: 'Yes, remove',
  },

  /** The latest "Send test" result on a slip. The time after it is like "2 min ago". */
  test: {
    /** Tag, followed by inTransit. */
    sending: 'Sending…',
    inTransit: 'Test in transit',
    ok: 'Test ok',
    failed: 'Test failed',
    notTested: 'Not tested yet',
    /** Shown after "Test ok". */
    emailSent: 'Test email sent',
    delivered: 'Delivered',
  },

  /** Toasts and screen-reader announcements for channel actions. `label` is the channel's name. */
  channelToasts: {
    sendingTest: (v: { label: string }) => `Sending a test to ${v.label}…`,
    testWorked: (v: { label: string }) => `Test to ${v.label} worked.`,
    testFailed: (v: { label: string; error: string }) => `Test to ${v.label} failed: ${v.error}`,
    renamed: (v: { label: string }) => `Renamed to ${v.label}.`,
    on: (v: { label: string }) => `${v.label} is on. It’ll get the next submission.`,
    off: (v: { label: string }) => `${v.label} is off. Nothing will be sent there.`,
    switchOnFailed: (v: { label: string; error: string }) => `Couldn’t switch ${v.label} on: ${v.error}`,
    switchOffFailed: (v: { label: string; error: string }) => `Couldn’t switch ${v.label} off: ${v.error}`,
    removed: (v: { label: string }) => `Removed ${v.label}.`,
    removeFailed: (v: { error: string }) => `Couldn’t remove it: ${v.error}`,
    rotated: 'New signing secret made. The old one stopped working just now.',
    rotateFailed: (v: { error: string }) => `Couldn’t rotate the secret: ${v.error}`,
    emailAdded: (v: { address: string }) => `Email channel added. Check ${v.address} for a verification link.`,
    /** `name` is a channel type: Discord, Slack, Telegram or Webhook. */
    added: (v: { name: string }) => `${v.name} channel added. Send it a test.`,
  },

  /** A webhook channel's signing secret. */
  secret: {
    label: 'Signing secret',
    /** Toggle button. */
    hide: 'Hide',
    reveal: 'Reveal',
    copied: 'Signing secret copied',
    /** Button: makes a new secret. */
    rotate: 'Rotate',
    copyNow: 'Copy it now: it’s only shown this once.',
    onlyOnce: 'Only shown when it’s made. Lost it? Rotate for a new one (the old one stops working straight away).',
    /** HTML. Keep the code as it is. `seconds` is a number. */
    howTo: (v: { seconds: number }) =>
      `Every request carries <code>X-Sendm8-Signature: t=…,v1=…</code>. Check that <code>v1</code> is the HMAC-SHA256 of <code>t.body</code> using this secret, and reject anything older than 5 minutes. We give up after ${v.seconds}s, so reply fast and do the heavy lifting later.`,
  },

  /** The "Add a channel" form. */
  add: {
    title: 'Add a channel',
    type: 'Type',
    label: 'Label',
    /** After "Label". */
    optional: '(optional)',
    labelHint: 'How it shows up here and in the delivery journey. Leave it empty and we’ll name it for you.',
    /** Placeholders for the label input: what we'll call the channel if it's left empty. */
    labelPlaceholders: {
      email: 'The address',
      discord: 'Your Discord webhook’s name',
      slack: 'Slack webhook',
      telegram: 'The chat’s name',
      webhook: 'The URL’s host',
    },
    /** Submit button while we test the destination. */
    checking: 'Checking…',
    /** Submit button. `name` is a channel type: Email, Discord, Slack, Telegram or Webhook. */
    submit: (v: { name: string }) => `Add ${v.name}`,
    sendTo: 'Send to',
    differentAddress: 'A different address',
    newAddress: 'New address',
    newAddressHint: 'We’ll email it a verification link. Nothing is sent there until it’s clicked.',
    botToken: 'Bot token',
    chatId: 'Chat id',
    endpointUrl: 'Endpoint URL',
    /** `name` is Discord or Slack. */
    webhookUrl: (v: { name: string }) => `${v.name} webhook URL`,
    /** Follows the webhook hint. */
    secretNote: 'We’ll generate a signing secret when you add it.',
  },

  /** Where to find each channel's details. */
  channelHints: {
    discord: 'In Discord: Server settings → Integrations → Webhooks → New webhook → Copy URL.',
    slack: 'In Slack: add the “Incoming Webhooks” app, pick a channel, copy the URL.',
    telegram: 'Message @BotFather, send /newbot, then add your bot to the chat you want pinged.',
    webhook: 'We POST JSON to this URL, signed with your secret. Public https only.',
  },

  /** A Telegram channel, masked for display. `bot` and `chat` are partly hidden ids. */
  telegramMasked: (v: { bot: string; chat: string }) => `Bot ${v.bot} → chat ${v.chat}`,

  /** Field errors. Keep the example URLs and ids as they are. */
  errors: {
    name: 'A form needs a name, even a silly one.',
    nameLong: 'Keep it under 100 characters.',
    honeypot: 'Start with a letter, then letters, numbers, dashes or underscores. For example website_url.',
    turnstileMissing: 'Paste your Turnstile secret key, or pick another mode.',
    turnstileInvalid: 'Turnstile secret keys start with 0x and are about 35 characters long. Check you copied the secret, not the site key.',
    domainEmpty: 'Type a domain first, like example.com.',
    domainInvalid: (v: { domain: string }) => `“${v.domain}” doesn’t look like a domain. Just the hostname, e.g. example.com.`,
    domainDuplicate: (v: { domain: string }) => `${v.domain} is already an allowed domain.`,
    domainMax: 'That’s ten already, the most a form can have.',
    redirectInvalid: 'That doesn’t look like a full URL. Start it with https://',
    redirectHttp: 'Use https:// so visitors don’t get a browser warning on the way back.',
    /** `host` is the redirect's hostname, `first` the first allowed domain. */
    redirectDomain: (v: { host: string; first: string }) => `${v.host} isn’t on your allowed domains list. Add it below, or redirect to ${v.first}.`,
    renameEmpty: 'Give it a name, or cancel to keep the old one.',
    renameLong: 'Keep it to 60 characters.',
    labelLong: 'Keep the label to 60 characters.',
    emailEmpty: 'Which address should we send to?',
    emailInvalid: 'That email doesn’t look quite right. Check for typos.',
    discordEmpty: 'Paste the webhook URL from Discord.',
    discordInvalid: 'That isn’t a Discord webhook. It should start with https://discord.com/api/webhooks/',
    slackEmpty: 'Paste the incoming webhook URL from Slack.',
    slackInvalid: 'That isn’t a Slack incoming webhook. It should start with https://hooks.slack.com/services/',
    botTokenEmpty: 'Paste the token @BotFather gave you.',
    botTokenInvalid: 'Bot tokens look like 123456789:AAH…, a number, a colon, then a long string.',
    chatIdEmpty: 'Which chat should we post to?',
    chatIdInvalid: 'Use a numeric chat id (e.g. -1001234567890) or a public @channelname.',
    webhookEmpty: 'Where should we POST each submission?',
    webhookInvalid: 'That doesn’t look like a URL. Include the https:// bit.',
    webhookHttp: 'Webhooks have to use https://, so submissions aren’t sent in the clear.',
    webhookIp: 'Use a hostname, not an IP address. We block raw IPs to keep private networks private.',
    webhookPrivate: 'We can’t reach localhost or internal hostnames from the internet. Use a public URL.',
  },

  spam: {
    title: 'Spam',
    sub: (v: { days: number }) =>
      pl(v.days, {
        one: 'Spam is kept in your Spam folder for 1 day but never delivered.',
        other: `Spam is kept in your Spam folder for ${v.days} days but never delivered.`,
      }),
    honeypot: 'Honeypot field',
    /** HTML. */
    honeypotDesc: 'A hidden field only bots fill in. <code>_gotcha</code> always works.',
    /** Input placeholder. Keep _gotcha. */
    honeypotPlaceholder: '_gotcha (built in)',
    /** Button that empties the field. */
    clear: 'Clear',
    /** Screen-reader name for the Clear button. */
    clearHoneypot: 'Clear custom honeypot',
    /** `field` is the field name being removed. Keep _gotcha and _honeypot. */
    removesCustom: (v: { field: string }) => `Saving removes “${v.field}”. The built-in _gotcha and _honeypot keep working.`,
    honeypotOptional: 'Optional. Add a custom field name.',
    honeypotCopied: 'Honeypot copied',
    ai: 'AI spam check',
    aiDesc: 'Reads submissions that pass the other checks and catches spam by its wording.',
    /** The switch for forms a server or app posts to, not a page in a browser. */
    serverPosts: 'Posts from my server or app',
    serverPostsDesc: 'Turn this on if your own server, script or app posts to this form. A post that doesn’t come from a browser then isn’t counted as a sign of spam.',
    /** Next to the switch. */
    on: 'On',
    off: 'Off',
    phishing: 'Phishing check',
    /** Tag after "Phishing check", and the title of the last row. */
    alwaysOn: 'Always on',
    /** HTML. */
    phishingDesc: 'Submissions with fields like <code>password</code> or <code>card_number</code> are held, not delivered.',
    checkedLater: 'Checked when the first submission arrives.',
    /** Tag. */
    allClear: 'All clear',
    noRisky: 'No risky fields in recent submissions.',
    /** Tag. */
    held: 'Held',
    /** Followed by a list of field names. */
    riskyFields: 'Risky fields:',
    rateLimit: (v: { perVisitor: number; perForm: number }) => `Rate limit: ${v.perVisitor}/min per visitor, ${v.perForm}/min per form`,
    otherChecks: 'Checks for spammy links, phrases and throwaway email addresses',
  },

  /** The Cloudflare Turnstile row on the Spam tab. */
  turnstile: {
    desc: 'A quick “are you human” check.',
    off: 'Off',
    offDesc: 'Fine for most small sites.',
    challenge: 'Suspicious submissions only',
    challengeDesc: 'No setup. Works with plain HTML forms.',
    always: 'Every submission',
    alwaysDesc: 'No setup. Not for AJAX forms.',
    byo: 'Your own widget',
    byoDesc: 'Add Turnstile to your site and paste its secret key. Works with AJAX.',
    secretLabel: 'Turnstile secret key',
    /** Placeholder when a key is already saved. Keep the masked key. */
    savedPlaceholder: '0x4AAA•••••••••••••• (saved)',
    /** Screen-reader names for the eye button. */
    showSecret: 'Show secret key',
    hideSecret: 'Hide secret key',
    savedHint: 'Saved. Paste a new one to replace it.',
    storedHint: 'Stored encrypted. It won’t be shown again.',
  },

  danger: {
    title: 'Danger zone',
    /** Row title and button. */
    resume: 'Resume form',
    pause: 'Pause form',
    working: 'Working…',
    /** The tag next to Pause / Resume. */
    tagPaused: 'Paused',
    tagActive: 'Accepting post',
    tagDisabled: 'Switched off',
    tagPending: 'Awaiting confirmation',
    locked: 'This form’s status can’t be changed from here right now.',
    pausedDesc: 'New submissions are rejected until you resume it.',
    activeDesc: 'Stop accepting submissions. Nothing is deleted.',
    resumed: 'Form resumed. Open for post.',
    paused: 'Form paused. New submissions get turned away and nothing is stored.',
    resumeFailed: (v: { error: string }) => `Couldn’t resume it: ${v.error}`,
    pauseFailed: (v: { error: string }) => `Couldn’t pause it: ${v.error}`,
    exportTitle: 'Export everything',
    /** `count` is `n` formatted, like "1,234". */
    exportAll: (v: { n: number; count: string }) =>
      pl(v.n, { one: 'All 1 submission, including spam and held.', other: `All ${v.count} submissions, including spam and held.` }),
    exportEvery: 'Every submission, including spam and held.',
    /** Toasts. `format` is CSV or JSON. */
    packing: (v: { format: string }) => `Packing every submission as ${v.format}. Your download starts when it’s ready.`,
    exported: (v: { format: string }) => `Exported as ${v.format}`,
    exportedRows: (v: { n: number; count: string; format: string }) =>
      pl(v.n, { one: `Exported 1 submission as ${v.format}`, other: `Exported ${v.count} submissions as ${v.format}` }),
    exportFailed: (v: { error: string }) => `Export failed: ${v.error}`,
    deleteTitle: 'Delete this form',
    /** `n` is the number of submissions, or null before it has loaded; `count` is it formatted. */
    deleteDesc: (v: { n: number | null; count: string; channels: number }) => {
      const subs = v.n === null ? 'all its submissions' : pl(v.n, { one: 'its 1 submission', other: `its ${v.count} submissions` });
      const chans = pl(v.channels, { one: '1 channel', other: `${v.channels} channels` });
      return `Deletes the form, ${subs} and ${chans}. This can’t be undone.`;
    },
    deleted: 'Deleted. Taking you back to your forms…',
    /** HTML. `name` is the form's name, already formatted. */
    confirmLabel: (v: { name: string }) => `Type ${v.name} to confirm`,
    nameMatches: 'Name matches.',
    mustMatch: 'Must match exactly.',
    deleting: 'Deleting…',
    deleteForm: 'Delete form',
  },

  /** "1 submission" / "1,234 submissions". `count` is `n` formatted. */
  submissions: (v: { n: number; count: string }) => pl(v.n, { one: '1 submission', other: `${v.count} submissions` }),
};
