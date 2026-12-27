/**
 * The sign-in page, dressed as a "Sorry we missed you" postal card. Strings marked HTML are put in as
 * markup: keep their tags as they are.
 */
export const signin = {
  title: 'Sign in',
  kicker: 'Delivery attempted · 15:42',
  /** The heading is split so "missed you." can be styled; the two parts read as one sentence. */
  headingStart: 'Sorry we',
  headingEnd: 'missed you.',
  lede: 'We tried to deliver your submissions, but you weren’t signed in. They’re safe in the sorting office. Sign in to collect.',
  noPasswordsTitle: 'No passwords. We don’t want them.',
  noPasswordsBody: 'You sign in with GitHub, Google or a one-time code we email you. We never see a password, so there’s nothing of yours to leak or forget.',
  basicsTitle: 'We only take the basics',
  basicsBody: 'Your name and verified email. That’s it. No contacts, no repos, no posting on your behalf.',
  zeroSignupTitle: 'Used a form without an account?',
  /** HTML. */
  zeroSignupBody: 'Sign in with the same email and any forms you set up at <code>/f/you@example.com</code> move into your dashboard, submissions and all.',
  /** Under zeroSignup: the address their forms use isn't one they can sign in with. */
  otherAddressTitle: 'Can’t sign in with that address?',
  /** Settings and Email addresses are the names of the dashboard's settings page and its section. */
  otherAddressBody: 'Sign in with any account, then add the address under Settings → Email addresses. Open the link we email it, and you can move its forms into your account.',
  card: {
    title: 'Sorry we missed you',
    number: 'Card No. 0001',
    for: 'For',
    forValue: 'Whoever runs these forms',
    item: 'Item',
    itemValue: 'Your submissions',
    itemNote: '(kept safe, nothing dropped)',
    reasonsLegend: 'We couldn’t deliver because',
    reasonSignedOut: 'You weren’t signed in',
    reasonTooBig: 'Too big for the letterbox',
    reasonDog: 'Dog looked unfriendly',
    ticked: '(ticked)',
    notTicked: '(not ticked)',
    collect: 'To collect, sign in with',
    github: 'Continue with GitHub',
    google: 'Continue with Google',
    firstTime: 'First time? GitHub or Google makes your account on the way in. So does a code, for an address whose form you’ve confirmed.',
    /** HTML. */
    legal: 'By signing in you agree to the <a href="/terms/">Terms of service</a> and <a href="/privacy/">Privacy policy</a>.',
    stamp: 'Attempted',
  },
  stub: {
    cut: '✂ Tear here',
    title: 'Don’t fancy an account?',
    body: 'You don’t need one to start. Point a form at your email address and it just works:',
    link: 'How zero-signup forms work',
  },
  /** Signing in with a one-time code sent by email, under the GitHub and Google buttons. */
  code: {
    /** Divider between the buttons and the code form. */
    or: 'or get a code by email',
    emailLabel: 'Email address',
    /** Button. */
    send: 'Email me a code',
    sending: 'Sending…',
    /**
     * After asking. Worded so it never says whether the address gets a code: sendm8 only sends one to an
     * address it knows, and won't tell anyone which those are.
     */
    sent: (v: { email: string; minutes: number }) =>
      `If ${v.email} has sendm8 forms or an account, a code is on its way. It works for ${v.minutes === 1 ? '1 minute' : `${v.minutes} minutes`}. Nothing after a minute? Check spam.`,
    codeLabel: 'Sign-in code',
    codeHint: 'The 6 digits from the email.',
    /** Button. */
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    /** Button. */
    resend: 'Send a new code',
    /** The same button while it waits; `seconds` counts down. */
    resendIn: (v: { seconds: number }) => `Send a new code in ${v.seconds}s`,
    resent: 'A new code is on its way. Use the newest one.',
    /** Button: back to the email field. */
    change: 'Use a different address',
    who: 'Codes go to addresses with sendm8 forms you’ve confirmed, and to the address an account signs in with.',
    badEmail: 'That email doesn’t look quite right. Check for typos.',
    noCode: 'Type the 6-digit code from the email.',
    invalid: 'That code isn’t right. Check it and try again, or send a new one.',
    expired: 'That code has expired. Send a new one.',
    tooManyTries: 'Too many wrong tries for that code. Send a new one.',
    tooManyRequests: 'Too many requests from here. Wait a minute and try again.',
    /** `reason` is a full sentence. */
    /** The server's operator turned code sign-in off. */
    off: 'Signing in with a code is turned off on this server. Use GitHub or Google.',
    failed: (v: { reason: string }) => `That didn’t work. ${v.reason}`,
  },
  /** Back from GitHub or Google with `?error=account_not_linked`: the provider hasn't verified that email. */
  notLinked:
    'That GitHub or Google account’s email isn’t verified, so we couldn’t match it to your sendm8 account. Verify the email there, or sign in with a code.',
  /** Back from GitHub or Google with any other error. */
  providerFailed: 'Signing in didn’t finish. Try again, or sign in another way.',
  offTo: (v: { provider: string }) => `Off to ${v.provider}…`,
  failed: (v: { provider: string; reason: string }) => `Couldn’t start signing in with ${v.provider}. ${v.reason}`,
};
