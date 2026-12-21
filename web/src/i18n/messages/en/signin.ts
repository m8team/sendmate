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
  noPasswordsBody: 'You sign in with GitHub or Google. We never see a password, so there’s nothing of yours to leak or forget.',
  basicsTitle: 'We only take the basics',
  basicsBody: 'Your name and verified email. That’s it. No contacts, no repos, no posting on your behalf.',
  zeroSignupTitle: 'Used a form without an account?',
  /** HTML. */
  zeroSignupBody: 'Sign in with the same email and any forms you set up at <code>/f/you@example.com</code> move into your dashboard, submissions and all.',
  /** Under zeroSignup: the address their forms use isn't one they can sign in with. */
  otherAddressTitle: 'Can’t sign in with that address?',
  /** Settings and Email addresses are the names of the dashboard's settings page and its section. */
  otherAddressBody: 'Sign in with any account, then add the address under Settings → Email addresses. Once it’s verified, forms sent to it move into your account.',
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
    firstTime: 'First time? Same buttons. We’ll make your account on the way in.',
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
  offTo: (v: { provider: string }) => `Off to ${v.provider}…`,
  failed: (v: { provider: string; reason: string }) => `Couldn’t start signing in with ${v.provider}. ${v.reason}`,
};
