import { plural } from '@sendm8/shared/i18n';

const pl = plural('en');

/** The new-form flow (/app/onboarding): name the form, choose where submissions go, add the snippet. */
export const onboarding = {
  /** Page title (browser tab) and the last breadcrumb. */
  title: 'New form',
  /** First breadcrumb, linking to the list of forms. */
  crumbForms: 'Forms',
  heading: 'New form',
  /** One line under the page heading. */
  sub: 'Name it, choose where submissions go, then add the snippet to your site.',

  /** The button in a step's header, once the step is behind you. */
  step: {
    /** Button that reopens the snippet step. Short. */
    open: 'Open',
    /** Read out by screen readers for the Edit/Open buttons, in place of the short visible label. */
    editName: 'Edit name',
    editDestinations: 'Edit destinations',
    openSnippet: 'Open snippet',
    /** Primary button that moves to the next step. */
    continue: 'Continue',
  },

  /** Step 1: the form's name. */
  name: {
    heading: 'Name it',
    label: 'Form name',
    /** Example form name in the empty input. */
    placeholder: 'Portfolio contact',
    hint: 'Only you see this.',
    /** The Continue button while the form is being created. */
    creating: 'Creating…',
    required: 'Give it a name. Anything you’ll recognise in a list will do.',
    /** `max` is the longest name allowed (100). */
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Keep it under ${v.max} character. It has to fit on the label.`,
        other: `Keep it under ${v.max} characters. It has to fit on the label.`,
      }),
  },

  /** Step 2: where submissions go. */
  destinations: {
    heading: 'Where submissions go',
    intro: 'Submissions always go to your inbox. Add anywhere else you want them. You can change this later.',
    /** Heading over the Discord, Slack, Telegram and webhook switches. */
    otherChannels: 'Other channels',
    /** After a label or heading, in muted text. */
    optional: '(optional)',
    /** `{email}` is replaced by the chosen address, shown in bold. Keep `{email}` as it is. */
    notVerified: '{email} isn’t verified yet. Emails start once it is.',
    /** Title of the error box when a destination couldn't be created. */
    errorTitle: 'Not all set up yet',
    /** `error` is an explanation that's already translated. */
    emailFailed: (v: { error: string }) => `Email: ${v.error}`,
    /** `channel` is Discord, Slack, Telegram or Webhook; `error` is an explanation that's already translated. */
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  /** The email destination's card. */
  email: {
    name: 'Email',
    /** Short line on the right of the switch. */
    sub: 'One email per submission',
    /** Heading over the list of addresses to pick from. */
    sendTo: 'Send to',
    /** Tag next to an address that hasn't been confirmed yet. */
    notVerified: 'Not verified',
    /** Screen-reader name for an unverified address's radio button. */
    pendingLabel: (v: { email: string }) => `${v.email}, waiting for verification`,
    /** The last radio button, which opens an input for another address. */
    different: 'A different address',
    newLabel: 'New address',
    /** Example address in the empty input. */
    placeholder: 'hello@yourdomain.com',
    newHint: 'We’ll send it a verification link.',
    required: 'Which address should we send to?',
    invalid: 'That email doesn’t look quite right. Check for typos.',
    alreadyVerified: 'Good news: that one’s already verified. Pick it from the list above.',
  },

  /** The Discord, Slack, Telegram and webhook cards. */
  channel: {
    /** Short line on the right of the webhook switch. */
    webhookSub: 'Signed JSON POST',
    /** Short line on the right of the Telegram switch. */
    telegramSub: 'Bot message',
    /** Short line on the right of the Discord and Slack switches. */
    chatSub: 'Webhook message',
    /** The optional name for the channel. Followed by "(optional)". */
    label: 'Label',
    /** Example names in the empty Label input, for a webhook, Telegram, and Discord or Slack. */
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'My phone',
    chatPlaceholder: '#form-submissions',
    botToken: 'Bot token',
    /** Telegram's chat identifier. */
    chatId: 'Chat id',
    /** Label of the webhook's URL input. */
    endpointUrl: 'Endpoint URL',
    /** `channel` is Discord or Slack. */
    webhookUrl: (v: { channel: string }) => `${v.channel} webhook URL`,
  },

  /** Step 3: the endpoint, the code snippet and a test submission. */
  snippet: {
    heading: 'Add it to your site',
    /** HTML. Keep `<code>action</code>` as it is: it's the HTML attribute's name. */
    intro: 'Your endpoint is live. Use it as your form’s <code>action</code>.',
    /** Toasts after a copy button is pressed. */
    endpointCopied: 'Endpoint copied',
    secretCopied: 'Signing secret copied',
    snippetCopied: 'Snippet copied',
    secretTitle: 'Copy your webhook signing secret now',
    secretBody: 'It’s only shown once. You can rotate it in the form’s settings.',
    /** Screen-reader name for the row of tabs (HTML, React, …) over the code. */
    framework: 'Framework',
    testTitle: 'Send a test',
    testBody: 'Posts a real submission to every destination you picked.',
    /** Button. */
    sendTest: 'Send test',
    /** The Send test button while it's sending. */
    sending: 'Sending…',
    /** Button shown once the test has gone through. */
    goToInbox: 'Go to your inbox',
    testInTransit: 'Test submission in transit…',
    /** `error` is an explanation that's already translated. */
    testFailed: (v: { error: string }) => `The test didn’t go through: ${v.error}`,
    /**
     * After the test went through. `tracking` is a code like "SM8 1234 5678 90"; `list` is the
     * destinations, joined with `listSeparator`, e.g. "your inbox, Email, Discord".
     */
    testSent: (v: { tracking: string; list: string }) => `Posted ${v.tracking}. Sending it to ${v.list}.`,
    /** Between the destinations in testSent's list. */
    listSeparator: ', ',
    /** The dashboard inbox, in testSent's list. */
    yourInbox: 'your inbox',
    /** The email destination in testSent's list, when the address isn't verified yet. */
    emailHeld: 'Email (held until you verify the address)',
    /** Sender name on the test submission, when the account has no name. A play on "sendm8". */
    testName: 'Test Mate',
    /** The message of the test submission, which lands in their inbox and destinations. */
    testMessage: 'G’day! This is a test submission sent from the sendm8 setup page.',
  },

  /** The list of destinations: where a submission will go. */
  dest: {
    inbox: 'Dashboard inbox',
    alwaysOn: 'Always on',
    email: 'Email',
    /** In place of the email address, before one is entered. */
    addressToCome: 'address to come',
    awaitingVerification: 'Awaiting verification',
    /** In place of a channel's URL or token, before they're entered. */
    detailsToCome: 'details to come',
  },
};
