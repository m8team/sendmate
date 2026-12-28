import { plural } from "../locales";

const pl = plural("en");
const messages = (n: number) => pl(n, { one: "1 message", other: `${n} messages` });
const isAre = (n: number) => `${messages(n)} ${n === 1 ? "is" : "are"}`;
const signedUp = (n: number) => pl(n, { one: "1 person has signed up", other: `${n} people have signed up` });
const newSignUps = (n: number) => pl(n, { one: "1 new sign-up", other: `${n} new sign-ups` });
const signUps = (n: number) => pl(n, { one: "1 sign-up", other: `${n} sign-ups` });

/**
 * The English wording, and the shape every other language follows: `Messages` is this object's type,
 * so a translation that misses a string or takes different arguments doesn't compile.
 *
 * Functions take the values to put in. Values that become markup in HTML (an address in bold, an
 * endpoint in code) are passed already formatted, so a translation only decides where they go.
 * Thank-you page strings are plain text with {tokens}, because that page fills them in in the browser.
 */
export const en = {
  /** The language's own name, for the switcher on the confirm page. */
  languageName: "English",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Change",
    notification: {
      subject: (v: { form: string }) => `New submission: ${v.form}`,
      testPrefix: "[Test]",
      testTag: "Test",
      preheader: (v: { form: string }) => `${v.form} got a new submission.`,
      heading: (v: { form: string }) => `${v.form} has mail.`,
      /** Subject and heading for a form that still has the name it was given: the website the message came from, as the browser reported it. It names the form, not a sender, since a script can report any site. */
      newMessage: (v: { site: string | null }) => (v.site ? `New message from the ${v.site} form` : "New message from your form"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when} from ${v.site}` : v.when),
      message: "Message",
      leftBlank: "Left blank",
      noFields: "No fields were submitted.",
      attachments: "Attachments",
      attachmentsNote: "Download links expire after a week. Files stay in your dashboard.",
      claim: (v: { email: string }) =>
        `This form isn't in an account yet. Sign in with ${v.email} and it moves into one, with every message kept, a spam folder, and alerts in Discord or Slack if you want them. It's free.`,
      signIn: "Sign in to sendm8",
      /** Only when a reply really goes to the visitor. */
      reply: (v: { email: string }) => `Reply to this email to answer ${v.email}.`,
      open: "Open in sendm8",
      settings: "Notification settings",
      report: "Report abuse",
      /** A delivered message's link to the page that moves it to spam (routes/verdict.ts). */
      markSpam: "Mark as spam",
      /** A no-account form's link to turn off that one form's emails (page.formEmails). */
      stopForm: "Stop emails for this form",
      /** Instead of claim, once per no-account form: the first message that looks like it came from someone other than whoever set it up. */
      inviteHeading: "Looks like visitors have found your form.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `Sign in with ${v.email}, free, in a minute with Google, GitHub or a code by email, and the form moves into an account: ${v.accountLimit} messages a month instead of ${v.limit}, an inbox with search and CSV export, a spam folder you can check, and webhooks or alerts in Discord, Slack or Telegram.`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `Confirm form submissions on ${v.site}` : "Confirm form submissions"),
      preheader: (v: { waiting: number }) => `${isAre(v.waiting)} waiting for you. Confirm to receive them.`,
      tag: "Waiting for you",
      heading: "You've got mail waiting.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `A form${v.site ? ` on ${v.site}` : ""} is set up to send its submissions to ${v.email} using sendm8. ${isAre(v.waiting)} waiting.`,
      /** Instead of heading and lead when the form was set up by a script (an AI assistant, curl), not from a page in a browser. */
      scriptedHeading: "A form was set up for you.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `An AI assistant or a setup script has set up a form${v.site ? ` on ${v.site}` : ""} for you and sent a test message. The form uses sendm8, which emails you what visitors send through it. Confirm, and messages from your site will arrive at ${v.email}.`,
      /** A website named in the submission's `_site` field, when its request named none. Anyone can type one, so it's their word, not ours. */
      claimedSite: (v: { site: string }) => `Whoever set it up says the form is for ${v.site}. We haven't checked that.`,
      button: "Confirm and deliver",
      /** The decline button's name, as the confirm page shows it. */
      notMe: "Not me",
      notExpecting: (v: { notMe: string }) => `Not expecting this? Open the link and choose ${v.notMe}. We'll stop the form and never email you about it again.`,
      tip: (v: { endpoint: string }) => `Tip: to keep your address out of your page source, use ${v.endpoint} as the form action instead.`,
      footer: "You're receiving this once because a form submission named this address. The link expires in 24 hours.",
      /** Plain-text version, before the link. */
      linkLabel: "Confirm (or say it's not you)",
    },
    /** The one-off confirmation email for a no-account list (`/l/you@example.com`), to the owner only. */
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `Confirm your sign-up list on ${v.site}` : "Confirm your sign-up list"),
      preheader: (v: { waiting: number }) => `${signedUp(v.waiting)} so far. Confirm the list is yours.`,
      tag: "Waiting for you",
      heading: "People are signing up to your list.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `A sign-up form${v.site ? ` on ${v.site}` : ""} keeps its list with sendm8, for ${v.email}. ${signedUp(v.waiting)} so far.`,
      /** Instead of heading and lead when the list was set up by a script (an AI assistant, curl), not from a page in a browser. */
      scriptedHeading: "A sign-up list was set up for you.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `An AI assistant or a setup script has set up a sign-up list${v.site ? ` on ${v.site}` : ""} for you, such as a waitlist or a newsletter box, and signed up a test address. sendm8 keeps the list for ${v.email} to export.`,
      claimedSite: (v: { site: string }) => `Whoever set it up says the list is for ${v.site}. We haven't checked that.`,
      button: "Confirm the list",
      notExpecting: (v: { notMe: string }) => `Not expecting this? Open the link and choose ${v.notMe}. We'll stop the list, delete its sign-ups and never email you about it again.`,
      noEmail: "sendm8 never emails the people on your list. Sign in with this address to see who signed up and export the list for your own email tool.",
      footer: "You're receiving this once because a sign-up form named this address as its owner. The link expires in 24 hours.",
    },
    /** Once a day, only on days with sign-ups: how the owner's lists grew. To the owner only. */
    listSummary: {
      subject: (v: { total: number }) => `Your sendm8 lists: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} in the last 24 hours.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "Here's how your lists grew in the last 24 hours.",
      /** One line per list, after its name. The numbers come formatted for the language. */
      growth: (v: { added: string; total: string }) => `${v.added} new, ${v.total} in all`,
      open: "Open your lists",
      unclaimed: (v: { email: string }) => `Sign in with ${v.email} to see who signed up and export the list. It's free.`,
      signIn: "Sign in to see your list",
      noEmail: "sendm8 never emails the people on your list: export it and write to them from your own email tool.",
      footer: "One email a day, and only on days someone signs up.",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "Stop these summaries",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Still waiting: ${messages(v.waiting)}${v.site ? ` on ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${isAre(v.waiting)} waiting. Confirm to receive them. This is the only reminder.`,
      tag: "Reminder",
      heading: "Your form's post is piling up.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `On ${v.date} we asked whether ${v.email} should get submissions from a form${v.site ? ` on ${v.site}` : ""}. We haven't heard back, and ${isAre(v.waiting)} waiting.`,
      notYours: (v: { notMe: string }) => `Not yours? Open the link and choose ${v.notMe}, and the form stops for good.`,
      footer: "This is the only reminder we'll send about this form. The link expires in 24 hours.",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Still waiting: ${signUps(v.waiting)}${v.site ? ` on ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${signedUp(v.waiting)} so far. Confirm the list is yours. This is the only reminder.`,
      tag: "Reminder",
      heading: "Your list is still waiting for you.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `On ${v.date} we asked whether a sign-up list${v.site ? ` on ${v.site}` : ""} belongs to ${v.email}. We haven't heard back, and ${signedUp(v.waiting)} so far.`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) => `Until you confirm it, the list keeps at most ${v.limit} people. After that, anyone else who signs up is asked to try again later.`,
      notYours: (v: { notMe: string }) => `Not yours? Open the link and choose ${v.notMe}. We'll stop the list and delete its sign-ups.`,
      footer: "This is the only reminder we'll send about this list. The link expires in 24 hours.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full ? `Your form${v.site ? ` on ${v.site}` : ""} has hit its monthly limit` : `Your form${v.site ? ` on ${v.site}` : ""} has used ${v.used} of ${v.limit} free submissions`,
      preheader: (v: { full: boolean }): string => (v.full ? "New submissions are being turned away. Signing in lifts the limit." : "Sign in to lift the limit before it runs out."),
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Limit reached" : `${v.used} of ${v.limit} used`),
      heading: (v: { full: boolean }): string => (v.full ? "Your form has hit its monthly limit." : "Your form is getting popular."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Your sendm8 form${v.site ? ` on ${v.site}` : ""} has used all ${v.limit} of its free submissions this month, so new submissions are being turned away until the 1st, or until you sign in.`
          : `Your sendm8 form${v.site ? ` on ${v.site}` : ""} has used ${v.used} of the ${v.limit} free submissions a form without an account gets each month. At ${v.limit}, new submissions are turned away.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `Signing in with ${v.email} is free, takes a minute (Google, GitHub or a code by email), and lifts the limit to ${v.accountLimit} a month. Your form moves into a dashboard with all its submissions, search and CSV export, and can post to Discord, Slack, Telegram or a webhook too.`,
      instant: (v: { perDay: number; hour: string }) => `Without an account, only ${v.perDay} instant emails go out a day. The rest arrive in one digest at ${v.hour}.`,
      button: "Sign in and lift the limit",
      otherAddress: "Can't sign in with that address? Sign in with any account, then add it under Settings → Email addresses. Once it's verified, the form moves in.",
      footer: "We send this at most twice per form per month: once near the limit, once at it.",
    },
    spam: {
      subject: (v: { total: number }) => `${messages(v.total)} went to your spam folder`,
      headline: (v: { total: number }) => `${messages(v.total)} went to spam this week.`,
      keptOut: (v: { total: number }) => `We kept ${v.total === 1 ? "it" : "them"} out of your inbox.`,
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${v.total === 1 ? "It looked" : "They all looked"} clear-cut, but filters can be wrong.`
          : v.borderline === 1
            ? `${v.total === 1 ? "It was" : "One was"} a close call, so it's worth a quick look.`
            : `${v.borderline} were close calls, so they're worth a quick look.`,
      inSpam: (v: { n: number }) => `${v.n} in spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: "1 close call", other: `${v.n} close calls` }),
      reviewFolder: "Review this form's spam folder",
      reviewButton: "Review spam",
      unclaimed: (v: { total: number }) => `Sign in with this email address to see ${v.total === 1 ? "it" : "them"} and move anything real back to your inbox.`,
      signInButton: "Sign in to review",
      footer: (v: { days: number }) => `You get this at most once a week, and only when something lands in spam. Spam is kept for ${v.days} days, then deleted.`,
      /** A listed close call's link to the page that moves it to the inbox (routes/verdict.ts). */
      notSpam: "Not spam",
      notSpamHint: "The closest calls are listed below. Something real among them? Its Not spam link moves it to your inbox and sends it on to you.",
    },
    /** To an account when its forms pass 80% of the monthly cap (pipeline/limit-warnings.ts). */
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} is close to its monthly limit`,
      preheader: "At the limit, new submissions are turned away until the 1st.",
      tag: "Near the limit",
      heading: "A form is close to its monthly limit.",
      lead: (v: { limit: string }) => `Each form keeps ${v.limit} submissions a calendar month (UTC). So far this month:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} of ${v.limit}`,
      atCap: "At the limit, new submissions are turned away, not queued: visitors see an error saying the form has reached its monthly limit. The count starts again on the 1st.",
      fix: "Spam counts too. If a bot is filling a form in, its spam folder will show it, and a honeypot field, a captcha or a list of allowed websites in the form's settings will stop it. If the messages are real and you need more, sendm8 can be self-hosted without the limit.",
      button: "Check its spam folder",
      footer: "We send this at most once a month.",
    },
    /**
     * The last line of the monthly-limit emails: `ask`, then `tell` as a link that starts an email to the people
     * who run sendm8, with this subject and the two questions. In plain text, their address follows `tell`.
     */
    needMore: {
      ask: "Need more?",
      tell: "Tell us which extras you'd want, and whether you'd pay about $12 a month",
      subject: "Need more from sendm8",
      need: "Which would you want: automatic replies to your visitors, sendm8 branding removed, or higher limits? None of these exist yet, and everything that's free today stays free.",
      pay: "Would you pay about $12 a month for it?",
    },
    /** When file storage (an account's, or a no-account form's) passes 80% of its cap. */
    storage: {
      subject: (v: { used: string; limit: string }) => `Your sendm8 file storage: ${v.used} of ${v.limit} used`,
      tag: "Storage",
      heading: "Your file storage is filling up.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `Files uploaded through your forms take up ${v.used} of the ${v.limit} your account has.`
          : `Files uploaded through your form take up ${v.used} of the ${v.limit} a form without an account has.`,
      atCap: "Once it's full, messages still arrive, but the files sent with them aren't kept.",
      fixAccount: "Deleting messages you no longer need deletes their files too, and frees the space.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Sign in with ${v.email}, free, and new files count toward an account's ${v.accountLimit} instead. You can delete old messages there too, which frees their files' space.`,
      buttonAccount: "Open your forms",
      buttonUnclaimed: "Sign in",
      footer: "We send this at most once a month, while storage is over 80% full.",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list} is full` : `${v.list} is nearly full`),
      preheader: (v: { full: boolean }): string => (v.full ? "New sign-ups are being turned away." : "When it's full, new sign-ups are turned away."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Full" : `${v.count} of ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "Your list is full." : "Your list is nearly full."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `${v.list} has ${v.limit} people on it, the most it can hold. New sign-ups are being turned away: people who try to sign up are told the list is full.`
          : `${v.list} has ${v.count} people on it and can hold ${v.limit}. After that, new sign-ups are turned away: people who try to sign up are told the list is full.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Sign in with ${v.email}, free, and the list moves into an account, where it can hold ${v.accountLimit} people. You can see who signed up there and export the list.`,
      fixAccount: "Export the list and remove anyone who no longer needs to be on it, or move it to your own email tool. If you need a bigger list, sendm8 can be self-hosted without the limit.",
      buttonUnclaimed: "Sign in and lift the limit",
      buttonAccount: "Open your list",
      footer: "We send this at most twice a month per list: once when it's nearly full, once when it's full.",
    },
    digest: {
      subject: (v: { total: number }) => `Your sendm8 digest: ${pl(v.total, { one: "1 new submission", other: `${v.total} new submissions` })}`,
      preheader: (v: { total: number }) => `${pl(v.total, { one: "1 new submission", other: `${v.total} new submissions` })} today.`,
      heading: (v: { total: number }) => `${pl(v.total, { one: "1 new submission", other: `${v.total} new submissions` })}.`,
      intro: "Here's what came in since your last digest.",
      more: (v: { n: number }) => `…and ${v.n} more in your dashboard.`,
      noFields: "(no fields)",
      footer: "Want these instantly? Add your own Resend key for unlimited instant emails.",
      settings: "Email settings",
      /** In a digest carrying messages past the day's instant-email cap: why they came this way, and what lifts it. */
      instantCap: (v: { perDay: number }) =>
        `Why a digest? You reached ${v.perDay} instant emails in a day, the daily limit on sendm8's shared sender, so the rest waited for this email.`,
      instantCapFix: "Your own Resend key lifts the limit (Email & BYOK in the dashboard). Discord, Slack, Telegram and webhooks are never limited.",
      instantCapFixUnclaimed: "Sign in, free, to add your own Resend key, which lifts it, or to get every message in Discord, Slack, Telegram or a webhook, which are never limited.",
    },
    /** The one-time code to sign in with. Nothing in it signs anyone in: the code has to be typed in on the sign-in page. */
    signInCode: {
      subject: (v: { code: string }) => `${v.code} is your sendm8 sign-in code`,
      preheader: (v: { minutes: number }) => `Enter it on the sign-in page. It works once, for ${pl(v.minutes, { one: "1 minute", other: `${v.minutes} minutes` })}.`,
      heading: "Your sign-in code",
      lead: (v: { email: string }) => `Enter this code on the sendm8 sign-in page to sign in as ${v.email}.`,
      /** Above the code, and before it in the plain-text email. */
      codeLabel: "Sign-in code",
      expires: (v: { minutes: number }) => `It works once, for ${pl(v.minutes, { one: "1 minute", other: `${v.minutes} minutes` })}.`,
      notYou: "Didn't ask for it? You can ignore this email. Nobody can sign in without the code, and it stops working on its own.",
      footer: "You're getting this because someone asked to sign in to sendm8 with this address.",
    },
    /** Sent instead of a code to an address that's an extra address on an account, which a code would sign in to. */
    signInAttached: {
      subject: "Signing in to sendm8",
      preheader: "This address is part of a sendm8 account, so it doesn't get sign-in codes.",
      heading: "Sign in the way you usually do.",
      lead: (v: { email: string }) => `Someone asked for a sendm8 sign-in code for ${v.email}. That address is attached to a sendm8 account, so we don't send codes to it.`,
      fix: "Sign in to that account the way you usually do. Its forms are there.",
      button: "Go to sign-in",
      notYou: "Didn't ask? You can ignore this email. Nothing has changed.",
      footer: "You're getting this because someone asked to sign in to sendm8 with this address.",
    },
  },

  page: {
    languagePage: {
      title: "Email language",
      heading: "Which language should we write in?",
      lead: (v: { email: string }) => `Pick the language for the emails sendm8 sends to ${v.email} about forms that aren't in an account yet.`,
      saved: "Saved. We'll write to you in this language from now on.",
      none: "There's nothing to change here: this address's forms are in an account now, and account emails are in English for the moment.",
    },
    poweredBy: (v: { sendm8: string }) => `Powered by ${v.sendm8}`,
    language: "Language",
    back: (v: { host: string }) => `Back to ${v.host}`,
    goBack: "Go back",
    expired: {
      title: "Link expired",
      heading: "That link's gone stale.",
      body: "Confirmation links last 24 hours and work once. If we've sent you a newer one, use that. A fresh one is sent with the next submission.",
      /** Instead of body, when a fresh link can go to the same address (the address's form still waits). */
      resendBody: "Confirmation links last 24 hours. We can email a new one to the same address.",
      resend: "Email me a new link",
      /** Instead of body, for a list's link. */
      listBody: "Confirmation links last 24 hours and work once. If we've sent you a newer one, use that. A fresh one is sent with the next sign-up.",
    },
    /** Asking for a fresh confirmation link from the expired-link page. */
    resend: {
      title: "New link sent",
      heading: "Check your inbox.",
      body: "We've emailed a new confirmation link to the same address. It lasts 24 hours. If it isn't there in a few minutes, look in spam.",
      failedTitle: "Link not sent",
      failedHeading: "We couldn't send a new link.",
      failedBody: "Try again tomorrow. Or sign in to sendm8 with this address: its form moves into your account and the waiting messages arrive.",
      /** Instead of failedBody, for a list. */
      failedBodyList: "Try again tomorrow. Or sign in to sendm8 with this address: its list moves into your account, with everyone who signed up.",
    },
    confirm: {
      title: "Confirm form submissions",
      heading: "Deliver these to you?",
      lead: (v: { email: string }) => `A website form wants to send its submissions to ${v.email}.`,
      yes: "Yes, deliver them",
      no: "Not me, stop it",
    },
    /** The confirm page when everything waiting for the address is a list. */
    confirmList: {
      title: "Confirm your sign-up list",
      heading: "Is this list yours?",
      lead: (v: { email: string }) => `A website's sign-up form keeps its list of sign-ups for ${v.email}.`,
      yes: "Yes, it's mine",
    },
    confirmedList: {
      heading: "Sorted. Your list is live.",
      body: (v: { email: string }) => `The list belongs to ${v.email} now. You'll get a short summary on days people sign up. sendm8 never emails the people on it.`,
      pitch: "Sign in with this email to see who signed up, remove anyone who asks, and export the list as a CSV for your own email tool. It's free: sign in with Google, GitHub or a code we email to this address.",
      signIn: "Sign in to see your list",
    },
    declined: {
      title: "Stopped",
      heading: "Done. It's stopped.",
      body: (v: { email: string }) => `That form can't send anything to ${v.email} and we won't email you about it again. Waiting messages were deleted.`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) => `That sign-up list is stopped: it takes no more sign-ups and we won't email ${v.email} about it again. The sign-ups it gathered were deleted.`,
      mixedBody: (v: { email: string }) => `Those forms and sign-up lists are stopped and we won't email ${v.email} about them again. Waiting messages and the sign-ups the lists gathered were deleted.`,
    },
    unsubscribe: {
      title: "Unsubscribe",
      heading: "Stop emailing form submissions here?",
      lead: (v: { email: string }) =>
        `sendm8 will stop emailing ${v.email} the messages your forms receive. They're still kept, and you can turn the emails back on in the form's settings once you sign in.`,
      stop: "Stop the emails",
      done: "Done. No more submission emails.",
      doneBody: (v: { email: string }) =>
        `sendm8 won't email form submissions to ${v.email} any more. They're still kept: sign in with this address to read them or to turn the emails back on.`,
      /** Heading of the page a confirmation email's unsubscribe link opens, above the confirm page's lead and its "Not me" button. */
      stopForm: "Stop this form?",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "Stop this list?",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "Stop the daily summaries?",
      lead: (v: { email: string }) =>
        `sendm8 will stop emailing ${v.email} the daily count of people who signed up to your list. People can still sign up and the list keeps them. Sign in with this address to turn the summaries back on.`,
      done: "Done. No more daily summaries.",
      doneBody: (v: { email: string }) => `sendm8 won't email daily summaries to ${v.email} any more. People can still sign up: sign in with this address to see the list or to turn the summaries back on.`,
    },
    /** Where an email's "Mark as spam" and "Not spam" links land: one message, moved only by the page's button. */
    verdict: {
      title: "Spam or not",
      spamHeading: "Mark this message as spam?",
      spamLead: (v: { form: string }) => `It moves to the spam folder of ${v.form}, and the next message from the same sender to this form is more likely to land there too.`,
      spam: "Mark as spam",
      notSpamHeading: "Move this message to your inbox?",
      notSpamLead: (v: { form: string }) => `It moves out of the spam folder of ${v.form}, and the next message from the same sender is less likely to be caught.`,
      notSpam: "Not spam",
      spamDone: "Marked as spam.",
      spamDoneBody: (v: { form: string }) => `It's in the spam folder of ${v.form} now.`,
      notSpamDone: "Moved to your inbox.",
      notSpamDoneBody: (v: { form: string }) => `It's in the inbox of ${v.form} now.`,
      delivering: "It's being delivered to you now, as it would have been.",
      undo: "Undo",
      stuckHeading: "This message can't be moved from here.",
      stuckBody: "It's held for review, or it's no longer in the inbox or in spam. Sign in to see it.",
      expired: "Links to mark a message last a month. Sign in to move it from your dashboard.",
      signIn: "Sign in",
    },
    /** A "Stop emails for this form" link's page: one no-account form's emails, off and back on (routes/unsubscribe.ts). */
    formEmails: {
      title: "Emails for this form",
      stopHeading: (v: { form: string }) => `Stop emails for ${v.form}?`,
      stopLead: (v: { form: string; email: string }) => `sendm8 will stop emailing ${v.email} the messages ${v.form} receives. Messages are still kept, your other forms keep emailing you, and this same link turns the emails back on.`,
      stop: "Stop emails for this form",
      offHeading: (v: { form: string }) => `Emails for ${v.form} are off.`,
      offBody: (v: { email: string }) => `New messages are still kept, just not emailed. Sign in with ${v.email} to read them. Changed your mind? Turn the emails back on here, any time, from this same link.`,
      resume: "Turn emails back on",
      onHeading: (v: { form: string }) => `Emails for ${v.form} are back on.`,
      onBody: (v: { email: string }) => `New messages will be emailed to ${v.email} again. Any that came in while emails were off weren't emailed: sign in with this address to read them.`,
      signIn: "Sign in to read messages",
      claimedHeading: "This form is in an account now.",
      claimedBody: "Turn its emails on or off in the form's notification settings, once you've signed in.",
      settings: "Open notification settings",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "Daily summaries for this list",
      stopHeading: (v: { list: string }) => `Stop daily summaries for ${v.list}?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 will stop emailing ${v.email} the daily count of people who signed up to ${v.list}. People can still sign up and the list keeps them, and this same link turns the summaries back on.`,
      stop: "Stop these summaries",
      offHeading: (v: { list: string }) => `Daily summaries for ${v.list} are off.`,
      offBody: (v: { email: string }) => `People can still sign up and the list keeps them. Sign in with ${v.email} to see who signed up. Changed your mind? Turn the summaries back on here, any time, from this same link.`,
      resume: "Turn summaries back on",
      onHeading: (v: { list: string }) => `Daily summaries for ${v.list} are back on.`,
      onBody: (v: { email: string }) => `${v.email} will get a summary again on days people sign up.`,
      claimedHeading: "This list is in an account now.",
      claimedBody: "Turn its daily summary on or off in the list's settings, once you've signed in.",
      dashboard: "Open your dashboard",
    },
    confirmed: {
      title: "Confirmed",
      heading: "Sorted. Mail's on its way.",
      body: (v: { email: string }) => `Submissions will now arrive at ${v.email}, starting with any that were waiting.`,
      pitch:
        "Sign in with this email and the form moves into an account: every message kept in one place, a spam folder you can check, and alerts in Discord, Slack or Telegram if you want them. It's free: sign in with Google, GitHub or a code we email to this address.",
      signIn: "Sign in to see your messages",
    },
    /** On the confirmed page while no message has come from a real website: how to put the form on one. Followed by a prompt to copy, in English. */
    goLive: {
      heading: "One thing left: your website",
      body: "We haven't had a message from your website yet. If your form is already on it, send yourself a message from the live site to check. If not, give this to your AI tool, or to whoever builds your site:",
      /** Opens to show the form's HTML. */
      html: "Or add the form yourself with HTML",
    },
    /** The confirmed page's "Open your dashboard" button, and the pages it leads to (routes/confirm.ts). */
    openDashboard: {
      button: "Open your dashboard",
      /** Under the button. */
      note: (v: { email: string; minutes: number }) => `Signs you in as ${v.email}. No password needed. The button works for ${pl(v.minutes, { one: "1 minute", other: `${v.minutes} minutes` })}.`,
      /** Instead of confirmed.pitch, next to the button. */
      pitch: "Your form comes with a free dashboard too: every message kept in one place, a spam folder you can check, and alerts in Discord, Slack or Telegram if you want them.",
      /** Instead of confirmedList.pitch, next to the button. */
      listPitch: "Your list comes with a free dashboard too: see who signed up, remove anyone who asks, and export the list as a CSV for your own email tool.",
      /** Instead of the button, for a visitor signed in to another account: the button never switches accounts. */
      signedInOther: (v: { email: string; current: string }) =>
        `You're signed in as ${v.current}. To bring the forms and lists of ${v.email} into that account, add it under Settings → Email addresses.`,
      /** Instead of the button, for an address that is an extra address on an account. */
      attached: (v: { email: string }) => `${v.email} is part of a sendm8 account. Sign in to that account the way you usually do.`,
      title: "Sign in",
      expiredHeading: "That button has expired.",
      expiredBody: "It works once, for a few minutes after you confirm. Sign in instead, with GitHub, Google or a code we email you.",
      attachedHeading: "Sign in the way you usually do.",
      signedInHeading: "You're signed in to another account.",
      signIn: "Sign in",
    },
    /** The optional question under the confirmed page's next step, for owners with no account. Plain buttons, one tap. */
    heardFrom: {
      title: "How did you hear about sendm8?",
      /** Under the question, in grey. */
      oneTap: "Optional, one tap.",
      /** The answers, the same as the dashboard's. Product names stay as they are. */
      choices: {
        search: "Search engine",
        ai_tool: "An AI tool (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Social media",
        friend: "A friend or colleague",
        article: "A blog post or article",
        other: "Something else",
      },
      /** The heading after an answer. */
      thanks: "Thanks, that helps.",
      /** Over a row of AI product names to tap. */
      whichOne: "Which one?",
      optional: "(optional)",
      /** Label of the text box when names are shown above it, and for the other answers. */
      orTypeAnother: "Or type another",
      anythingToAdd: "Anything to add?",
      placeholderFriend: "Who should we thank?",
      placeholderAi: "Which one?",
      placeholderOther: "Which site, post or person?",
      save: "Save",
      /** After the name or words are saved, before them: "Saved: Muse". */
      saved: "Saved",
      /** A ticket that's used or too old. */
      expiredHeading: "This question has closed.",
      expiredBody: "It stays open for a few minutes after you confirm, and takes one answer. What you confirmed is live either way.",
    },
    challenge: {
      title: "One quick check",
      heading: "One quick check.",
      lead: (v: { form: string }) => `Your message to ${v.form} is ready to go. We just need to make sure you're human.`,
      noScript: "This check needs JavaScript. Please enable it and reload.",
      send: "Send my message",
      tooMany: "Too many attempts. Wait a minute and try again.",
      unavailable: "We couldn't run the check just now. Please try again.",
      failed: "That didn't pass. Please try the check again.",
      expiredTitle: "Link expired",
      expiredHeading: "This check has expired.",
      expiredBody: "Head back to the form and send your message again.",
    },
    /** Where a notification's "Report abuse" link lands: owners getting spam took it for a way to report the spammer. */
    ownForm: {
      title: "Spam through your form?",
      heading: "Getting spam through your form?",
      lead: "This link came from a sendm8 email about a message sent through your form. Reporting abuse reports the form itself, not whoever filled it in, so it won't stop the spam.",
      fix: "Sign in with the address these emails go to. It's free, and your form is there with a spam folder: move spam into it and we'll catch that sender sooner next time. You can also switch these emails to a daily digest, or turn them off.",
      signIn: "Sign in to sort it out",
      misused: "Is the form itself being used for phishing, scams or other abuse?",
      report: "Report the form",
    },
    error: {
      title: "Submission not sent",
      heading: "That didn't go through.",
      slowDown: "Hold up a sec.",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "Sign-up not sent",
    },
  },

  /** What a site's visitors see when a submission fails, by error code. Developer-facing errors stay English. */
  visitor: {
    rate_limited: "Whoa, slow down. Too many submissions, try again in a minute.",
    form_not_found: "This form doesn't exist. Check the form's action URL.",
    form_disabled: "This form has been disabled.",
    form_paused: "This form isn't accepting submissions right now.",
    origin_not_allowed: "This form doesn't accept submissions from this website.",
    blocked: "This submission has been blocked.",
    site_blocked: "Submissions from this website have been blocked.",
    new_endpoints_paused: "New email endpoints are paused for now, so this message wasn't sent. Please try again later.",
    domain_bouncing: "Our emails to this address's domain have been bouncing today, so new email endpoints there are paused until midnight UTC and this message wasn't sent. Check the address is right, or try again tomorrow.",
    quota_exceeded: "This form has reached its monthly submission limit.",
    captcha_unavailable: "We couldn't check the captcha just now. Please try again.",
    captcha_failed: "Please complete the captcha and try again.",
    too_many_new_forms: "Too many new form endpoints right now. Try again tomorrow.",
    tor_not_allowed: "This form doesn't accept submissions sent through Tor. Please send it again without Tor.",
    unconfirmed_forms_waiting: "This email address already has new forms waiting to be confirmed. Confirm them using the links in the emails we sent to it (check spam), or sign in to sendm8 with this address, then try again.",
    new_forms_paused: "Too many new form endpoints were opened on sendm8 in the last hour, so new ones are paused. Try again in an hour, or sign in to sendm8 to create a form now.",
    inbox_declined: "The owner of this email address has asked us not to send it form submissions. If that's you, sign in to sendm8 with this address to set up forms.",
    internal_error: "Something went wrong on our end. Please try again.",
    invalid_email: "Enter a valid email address.",
    list_not_found: "This sign-up list doesn't exist. Check the form's action URL.",
    list_paused: "This list isn't taking sign-ups right now.",
    list_full: "This list is full and isn't taking new sign-ups.",
    list_waiting: "This list is new and can't take more sign-ups until its owner confirms it. Please try again later.",
    email_required: "Enter your email address.",
    disposable_email: (v: { domain: string }) => `Please use an address you'll keep: ${v.domain} addresses are temporary.`,
    payload_too_large: (v: { size: string }) => `Submissions are limited to ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `The field "${v.field}" is too long (max ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `"${v.file}" is too big. Files are limited to ${v.size}.`,
    too_many_files: (v: { n: number }) => `Submissions are limited to ${v.n} files.`,
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "Whoa, slow down. Too many sign-ups, try again in a minute.",
    origin_not_allowed: "This list doesn't take sign-ups from this website.",
    blocked: "This sign-up has been blocked.",
    site_blocked: "Sign-ups from this website have been blocked.",
    tor_not_allowed: "This list doesn't take sign-ups sent through Tor. Please try again without Tor.",
    new_endpoints_paused: "New lists are paused for now, so you weren't signed up. Please try again later.",
    domain_bouncing: "Our emails to this list owner's domain have been bouncing today, so new lists there are paused until midnight UTC and you weren't signed up. Please try again tomorrow.",
    too_many_new_forms: "Too many new forms and lists right now, so this new list can't start yet and you weren't signed up. Try again tomorrow.",
    new_forms_paused: "Too many new forms and lists were opened on sendm8 in the last hour, so new ones are paused and you weren't signed up. Try again in an hour, or sign in to sendm8 to create a list now.",
    unconfirmed_forms_waiting: "This email address already has new forms or lists waiting to be confirmed. Confirm them using the links in the emails we sent to it (check spam), or sign in to sendm8 with this address, then try again.",
    inbox_declined: "The owner of this email address has asked us not to keep sign-up lists for it. If that's you, sign in to sendm8 with this address to set up a list.",
    payload_too_large: (v: { size: string }) => `Sign-ups are limited to ${v.size}.`,
  },

  /** The default thank-you page. Plain strings: {name}, {host} and {time} are filled in by the page. */
  thanks: {
    language: "Language",
    title: "Thanks",
    titleNamed: "Thanks · {name}",
    sent: "Message sent",
    headingStrong: "Thanks.",
    heading: "Your message is on its way.",
    body: "It’s been passed on to whoever runs the site. If they need to get back to you, they’ll use the details you gave.",
    bodyNamed: "It’s been passed on to {name}. If they need to get back to you, they’ll use the details you gave.",
    /** With `?pending=1`, instead of heading: the form waits for its owner, so the message isn’t on its way yet. */
    pendingHeading: "Your message is saved.",
    pending: "This form is new, so your message will be passed on as soon as whoever runs the site confirms their email address.",
    /**
     * With `&link=sent` or `&link=sending` too: a quiet line for whoever runs the site, only when a confirmation
     * email went or is going. Visitors see it as well, so it never names the address.
     */
    ownerSent: "Is this your form? We’ve emailed you a link to confirm it. Check your inbox and spam folder.",
    ownerSending: "Is this your form? We’re emailing you a link to confirm it. Check your inbox and spam folder.",
    /** After a sign-up to a list (`?list=1`), instead of the message wording. */
    listSent: "Signed up",
    listHeading: "You’re on the list.",
    listBody: "Thanks for signing up.",
    listBodyNamed: "Thanks for signing up with {name}.",
    /** With `&n=`, the sign-up's place on the list. */
    listPosition: "You’re number {n}.",
    /** The same line on a list that waits for its owner. */
    listOwnerSent: "Is this your list? We’ve emailed you a link to confirm it. Check your inbox and spam folder.",
    listOwnerSending: "Is this your list? We’re emailing you a link to confirm it. Check your inbox and spam folder.",
    back: "Back",
    backTo: "Back to {host}",
    received: "Received {time}",
    justNow: "just now",
    ref: "Ref",
    poweredBy: "Powered by {sendm8}",
    report: "Report abuse",
  },
};

export type Messages = typeof en;
