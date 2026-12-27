/** The dashboard's frame: the rail (sidebar), the topbar and the language menu. */
export const shell = {
  rail: {
    label: 'Dashboard',
    sections: 'Dashboard sections',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    forms: 'Forms',
    newForm: 'New form',
    settings: 'Settings',
    admin: 'Admin',
    emailsToday: 'Emails today',
    /** The email meter when they use their own Resend key, which has no daily cap. */
    ownKey: 'Your key · ∞',
    signOut: 'Sign out',
    noForms: 'No forms yet.',
    noLists: 'No lists yet.',
    loadFailed: 'Couldn’t load forms.',
    listsLoadFailed: 'Couldn’t load lists.',
    inbox: 'Inbox',
    formSettings: 'Settings',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' or more' : ''} unread`,
  },
  /**
   * "Send feedback" at the bottom of the rail: a bug report or a feature request, posted to the team that
   * runs this site. "We" and "us" are that team.
   */
  feedback: {
    open: 'Send feedback',
    title: 'Send feedback',
    sub: 'Tell us what isn’t working, or what you’d like to see.',
    kindLabel: 'What is it?',
    bug: 'Report a bug',
    feature: 'Request a feature',
    bugLabel: 'What happened?',
    bugHint: 'What you did, what happened, and what you expected instead.',
    featureLabel: 'What would you like?',
    featureHint: 'What you’d like to be able to do, and what it would help you with.',
    replyLabel: 'Include my email address',
    replyTo: (v: { email: string }) => `We’ll reply to ${v.email}.`,
    noReply: 'Sent without your address, so we can’t reply.',
    whatsSent: 'What’s sent',
    /** One label per posted field, shown beside the exact value under "What's sent". */
    fields: {
      kind: 'Kind',
      message: 'Message',
      subject: 'Subject',
      replyTo: 'Reply to',
      page: 'Page',
      language: 'Language',
      browser: 'Browser',
    },
    /** Below the list: what any request to a form carries, that the page doesn't choose. */
    alsoRecorded: 'Like any form submission, it’s also stored with your country and a hashed copy of your IP address, never the IP itself.',
    send: 'Send',
    sending: 'Sending…',
    sent: 'Thanks, it’s on its way.',
    another: 'Send another',
    failed: {
      rate_limited: 'Too many messages just now. Wait a minute, then try again.',
      offline: 'Couldn’t send it. Check your connection and try again.',
      refused: 'It couldn’t be sent just now. Try again in a little while.',
    },
    /** After any failure: nothing typed is lost. */
    kept: 'Your message is still here.',
  },
  /**
   * "Need more?" beside a limit and in a form's notification settings, and the two questions it opens in the
   * feedback dialog. It asks; it sells nothing, and there's no paid plan to announce. The other labels in the
   * dialog are feedback's.
   */
  needMore: {
    /** The link beside a limit. */
    open: 'Need more?',
    title: 'Would you pay for extras?',
    /** Honest on purpose: none of it exists, no date, and it says the same as the pricing page about what stays free. */
    sub:
      'We’re thinking about a paid plan with extras on top, for about $12 a month. None of these exist yet, and we can’t promise a date. Everything that’s free today stays free.',
    wantsLabel: 'Which would you want?',
    wants: {
      auto_reply: 'Automatic replies to your visitors',
      no_branding: 'sendm8 branding removed',
      higher_limits: 'Higher limits',
    },
    payLabel: 'Would you pay about $12 a month for it?',
    pay: { yes: 'Yes', maybe: 'Maybe', no: 'No' },
    /** Under the choices, then in its place once one is saved, or isn't. */
    saveNote: 'Your choices are saved with your account as you tap.',
    saved: 'Saved. Thank you.',
    notSaved: 'Couldn’t save that. Check your connection, then tap again.',
    moreLabel: 'Anything to add? (optional)',
    moreHint: 'For example, what the reply should say, or which limit is too low.',
    /** Under "What's sent": the labels beside their choices. */
    fields: { wants: 'Would want', wouldPay: 'Would pay' },
  },
  breadcrumb: 'Breadcrumb',
  language: 'Language',
  languageSaveFailed: 'Couldn’t save your language. It’s changed in this browser only.',
};
