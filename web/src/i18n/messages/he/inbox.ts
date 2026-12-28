import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');
const submissions = (n: number) => pl(n, { one: 'הודעה אחת', two: 'שתי הודעות', other: `${n} הודעות` });
/** A past-tense verb agreeing with "submission(s)" (feminine). */
const verb = (n: number, one: string, other: string) => pl(n, { one, other });
const days = (n: number) => pl(n, { one: 'יום אחד', two: 'יומיים', other: `${n} ימים` });
const tryWords = 'אפשר לנסות שם, כתובת מייל או מילה מההודעה.';

export const inbox: AppMessages['inbox'] = {
  title: 'דואר נכנס',
  pageTitle: (v: { name: string }) => `${v.name} · דואר נכנס`,
  crumbForms: 'טפסים',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'להעתיק נקודת קצה',
    endpointCopied: 'נקודת הקצה הועתקה',
    settings: 'הגדרות',
    export: 'לייצא',
  },

  exportMenu: {
    label: 'ייצוא הודעות',
    scopeDefault: 'ייצוא של כל מה שבתיקייה הנוכחית',
    csvHint: 'לגיליונות אלקטרוניים',
    jsonHint: 'הכול, כולל היסטוריית המסירה',
    scopeSearch: (v: { folder: string; query: string }) => `ייצוא ההודעות מהתיקייה "${v.folder}" שתואמות ל־"${v.query}"`,
    scopeAll: (v: { folder: string }) => `ייצוא של כל מה שבתיקייה "${v.folder}"`,
    scopeAllUnread: (v: { folder: string }) => `ייצוא של כל מה שבתיקייה "${v.folder}" (נקראו ולא נקראו)`,
    packing: (v: { folder: string; format: string }) => `אורזים את ${v.folder} כ־${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `אורזים את ${v.folder} (תוצאות החיפוש) כ־${v.format}…`,
    nothing: 'אין בתצוגה הזו מה לייצא',
    exported: (v: { format: string }) => `הייצוא ל־${v.format} הושלם`,
    exportedN: (v: { n: number; format: string }) => `${submissions(v.n)} ${verb(v.n, 'יוצאה', 'יוצאו')} ל־${v.format}`,
    failed: (v: { reason: string }) => `הייצוא נכשל: ${v.reason}`,
  },

  loader: {
    loading: 'טעינת הטופס',
    notFoundCrumb: 'לא נמצא',
    notFoundTitle: 'הטופס לא נמצא',
    notFoundBody: 'הוא לא קיים, או שהוא שייך לחשבון אחר. כדאי לבדוק את הקישור, או לבחור אחד מהטפסים שלך.',
    allForms: 'כל הטפסים',
    errorTitle: 'לא הצלחנו לפתוח את הטופס הזה',
  },

  folders: { inbox: 'דואר נכנס', unread: 'לא נקראו', starred: 'עם כוכב', spam: 'ספאם', held: 'מעוכבות', all: 'הכול' },
  foldersInline: {
    inbox: 'הדואר הנכנס',
    unread: 'ההודעות שלא נקראו',
    starred: 'ההודעות שסומנו בכוכב',
    spam: 'הספאם',
    held: 'ההודעות המעוכבות',
    all: 'כל ההודעות',
  },
  filterLabel: 'סינון הודעות',

  list: {
    label: 'הודעות',
    search: 'חיפוש בהודעות',
    clearSearch: 'ניקוי החיפוש',
    count: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n}+ פריטים` : pl(v.n, { one: 'פריט אחד', two: 'שני פריטים', other: `${v.n} פריטים` }),
    countFound: (v: { n: number; more: boolean }) =>
      v.more
        ? `נמצאו ${v.n}+ פריטים`
        : pl(v.n, { one: 'נמצא פריט אחד', two: 'נמצאו שני פריטים', other: `נמצאו ${v.n} פריטים` }),
    loading: 'טעינת ההודעות',
    loadFailed: 'לא הצלחנו לטעון את ההודעות',
    loadOlder: 'לטעון ישנות יותר',
    loadOlderSubmissions: 'לטעון הודעות ישנות יותר',
    backToInbox: 'חזרה לדואר הנכנס',
    refreshFailed: (v: { reason: string }) => `לא הצלחנו לרענן: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `לא הצלחנו לטעון עוד: ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `לא הצלחנו לפתוח את ההודעה מהקישור: ${v.reason}`,
  },

  keys: { move: 'מעבר', open: 'פתיחה', star: 'כוכב', select: 'בחירה', search: 'חיפוש' },

  empty: {
    noMatches: 'אין תוצאות',
    noMatchesBody: {
      inbox: (v: { query: string }) => `אין בדואר הנכנס הודעות שתואמות ל־"${v.query}". ${tryWords}`,
      unread: (v: { query: string }) => `אין הודעות שלא נקראו שתואמות ל־"${v.query}". ${tryWords}`,
      starred: (v: { query: string }) => `אין הודעות עם כוכב שתואמות ל־"${v.query}". ${tryWords}`,
      spam: (v: { query: string }) => `אין בספאם הודעות שתואמות ל־"${v.query}". ${tryWords}`,
      held: (v: { query: string }) => `אין הודעות מעוכבות שתואמות ל־"${v.query}". ${tryWords}`,
      all: (v: { query: string }) => `אין הודעות שתואמות ל־"${v.query}". ${tryWords}`,
    },
    unreadTitle: 'הכול נקרא',
    unreadBody: 'אין הודעות שלא נקראו.',
    starredTitle: 'אין הודעות עם כוכב',
    starredBody: 'אפשר לסמן הודעה בכוכב (או ללחוץ s) כדי לשמור אותה כאן.',
    spamTitle: 'אין ספאם',
    spamBody: 'כל מה שבדיקת הספאם תופסת יופיע כאן.',
    heldTitle: 'אין הודעות מעוכבות',
    heldBody: 'הודעות שבדיקת הפישינג עיכבה יופיעו כאן לבדיקה.',
    inboxTitle: 'עדיין אין הודעות',
    inboxBody: (v: { endpoint: string }) => `כשמישהו ישלח טופס שמכוון אל ${v.endpoint}, ההודעה תופיע כאן.`,
    detailTitle: 'לא נבחרה הודעה',
    detailBody: 'אפשר לבחור הודעה מהרשימה כדי לראות את התוכן שלה, לאן היא נמסרה ואת בדיקת הספאם שלה.',
  },

  bulk: {
    deselectAll: 'לבטל את הבחירה',
    selectAll: (v: { n: number }) => `לבחור את כל ה־${v.n} שבתצוגה`,
    selected: (v: { n: number }) => pl(v.n, { one: `${v.n} נבחרה`, other: `${v.n} נבחרו` }),
    read: 'לסמן כנקרא',
    star: 'לסמן בכוכב',
    unstar: 'להסיר כוכב',
    spam: 'לספאם',
    notSpam: 'לא ספאם',
  },

  row: {
    select: (v: { name: string }) => `לבחור את ההודעה מאת ${v.name}`,
    star: (v: { name: string }) => `לסמן בכוכב את ההודעה מאת ${v.name}`,
    unread: 'לא נקראה.',
    noMessage: '(ללא תוכן)',
    hasAttachment: 'יש קובץ מצורף',
    chipSpam: (v: { score: string }) => `ספאם ${v.score}`,
    chipHeld: 'מעוכבת',
    chipCaptcha: 'CAPTCHA',
    chipFailed: 'המסירה נכשלה',
    chipRetrying: 'בניסיון חוזר',
  },

  undo: {
    deletedOne: (v: { name: string }) => `ההודעה מאת ${v.name} נמחקה.`,
    deletedN: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'נמחקה', 'נמחקו')}.`,
    dismiss: 'לסגור',
    failed: (v: { reason: string }) => `לא הצלחנו למחוק: ${v.reason}`,
    restored: 'שוחזר',
    restoredN: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'שוחזרה', 'שוחזרו')}`,
  },

  goLive: {
    title: 'הטופס עוד צריך להגיע לאתר שלך',
    body: 'עדיין לא קיבלנו הודעה מהאתר שלך. אפשר לתת את ההנחיה לכלי הבינה המלאכותית שלך או למי שבונה את האתר, או להוסיף את ה־HTML בעצמך. ההודעה הזאת תיעלם כשתגיע הודעה מהאתר.',
    copyPrompt: 'להעתיק הנחיה ל־AI',
    promptCopied: 'ההנחיה הועתקה',
    copyHtml: 'להעתיק HTML',
    htmlCopied: 'ה־HTML הועתק',
  },

  banners: {
    spamWeek: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'הועברה', 'הועברו')} לספאם השבוע.`,
    reviewSpam: 'לבדוק את הספאם',
    dismiss: 'לסגור',
    underReview: 'הטופס הזה בבדיקה',
    someHeld: 'חלק מההודעות מעוכבות',
    flagged: (v: { flag: string }) => `הטופס סומן (${v.flag}), ולכן הודעות חדשות מעוכבות ולא נמסרות עד שהבדיקה תסתיים.`,
    heldBody: 'נראה שהן אוספות סיסמאות או פרטי כרטיס אשראי, ולכן הן לא נמסרו.',
    reviewHeld: 'לבדוק את המעוכבות',
    awaiting: (v: { email: string }) => `ממתינים לאישור מ־${v.email}`,
    awaitingNoEmail: 'ממתינים לאישור הכתובת',
    awaitingBody: (v: { ago: string }) => `מייל האישור נשלח ${v.ago}. עד שילחצו עליו, ההודעות נשמרות כאן אבל לא נמסרות.`,
    disabledTitle: 'הטופס הזה הושבת',
    disabledBody: 'הוא לא מקבל הודעות חדשות. ההודעות הקיימות עדיין כאן.',
    disabledBodyFlag: (v: { flag: string }) => `הוא לא מקבל הודעות חדשות (${v.flag}). ההודעות הקיימות עדיין כאן.`,
    resumedTitle: 'הטופס חודש',
    pausedTitle: 'הטופס הזה מושהה',
    resumedBody: 'הודעות חדשות מגיעות שוב. מה שנשלח בזמן ההשהיה נדחה.',
    pausedBody: 'הודעות חדשות נדחות (HTTP 423) ולא נשמרות.',
    accepting: 'קבלת הודעות',
    resume: 'לחדש את הטופס',
    resumedToast: 'חודש. הטופס שוב מקבל דואר.',
    pausedToast: 'הושהה. הודעות חדשות מוחזרות לשולח.',
    resumeFailed: (v: { reason: string }) => `לא הצלחנו לחדש את הטופס: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `לא הצלחנו להשהות את הטופס: ${v.reason}`,
  },

  detail: {
    label: 'פרטי ההודעה',
    newer: 'הודעה חדשה יותר',
    older: 'הודעה ישנה יותר',
    message: 'הודעה',
    delivery: 'מסירה',
    spamCheck: 'בדיקת ספאם',
    details: 'פרטים',
    reply: 'להשיב',
    star: 'לסמן בכוכב',
    starred: 'עם כוכב',
    notSpam: 'לא ספאם',
    markAsSpam: 'לסמן כספאם',
    spamShort: 'ספאם',
    copyJson: 'להעתיק JSON',
    copyAsJson: 'להעתיק כ־JSON',
    copiedAsJson: 'הועתק כ־JSON',
    noReplyHeld: 'התוכן שלה מוסתר כל עוד היא מעוכבת, ולכן אין למי להשיב.',
    noReplyNoEmail: 'אין בהודעה הזו שדה מייל, ולכן אין למי להשיב.',
    leftBlank: 'לא מולא',
    filesLabel: 'קבצים מצורפים',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · השדה "${v.field}"`,
    fileTypeUnknown: 'קובץ',
    filesDropped: (v: { names: string }) => `קבצים שלא נשמרו: ${v.names}`,
  },

  notice: {
    heldTitle: 'מעוכבת לבדיקה',
    heldBody: 'נראה שהיא אוספת סיסמאות או פרטי כרטיס אשראי, ולכן היא לא נמסרה והתוכן שלה מוסתר. אי אפשר לשחרר הודעות מעוכבות.',
    spamTitle: 'סומנה כספאם',
    spamBody: (v: { days: number }) => `היא לא נמסרה, והיא תימחק אחרי ${days(v.days)}.`,
    notSpamMove: 'לא ספאם, להעביר לדואר הנכנס',
    notSpamDeliver: 'לא ספאם, למסור אותה',
    captchaTitle: 'ממתינה ל־CAPTCHA',
    captchaBody: 'נשלחה בקשה לעבור בדיקת CAPTCHA. ההודעה תימסר אחרי שהבדיקה תעבור.',
  },

  meta: {
    country: 'מדינה',
    browser: 'דפדפן',
    referrer: 'דף מפנה',
    unknown: 'לא ידוע',
    direct: 'אין (כניסה ישירה)',
    ip: 'כתובת IP',
    ipNotStored: 'לא נשמרה (מגובבת)',
    reference: 'אסמכתה',
    id: 'מזהה',
  },

  gauge: {
    axisHuman: '0 · אדם',
    axisSpam: (v: { line: string }) => `ספאם מ־${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `ציון ספאם ${v.score} מתוך 1. כל ציון מ־${v.line} ומעלה נחשב ספאם. הכרעה: ${v.verdict}.`,
  },

  verdict: {
    held: 'מעוכבת לבדיקה',
    captcha: 'ממתינה ל־CAPTCHA',
    spam: 'ספאם',
    markedByYou: 'סימנת אותה כספאם',
    letThrough: 'חשודה כספאם, אבל אישרת אותה',
    suspicious: 'קצת חשודה',
    probablyFine: 'כנראה בסדר',
    human: 'נראית אנושית',
  },

  sender: {
    held: 'מעוכבת לבדיקה',
    anonymous: 'ללא שם',
  },
  previewHeld: (v: { fields: string }) => `שדות: ${v.fields}`,

  channels: { channel: 'ערוץ', email: 'מייל', webhook: 'Webhook' },

  status: {
    spam: 'ספאם',
    held: 'מעוכבת',
    captcha: 'ממתינה ל־CAPTCHA',
    inboxOnly: 'רק בדואר הנכנס',
    partlyDelivered: 'נמסרה חלקית',
    notDelivered: 'לא נמסרה',
    retrying: 'בניסיון חוזר',
    queuedDigest: 'ממתינה לסיכום',
    delivered: 'נמסרה',
  },

  journey: {
    stoppedSpam: 'לא נמסרה: סומנה כספאם.',
    stoppedHeld: 'לא תימסר כל עוד היא מעוכבת.',
    stoppedCaptcha: 'תימסר אחרי שבדיקת ה־CAPTCHA תעבור.',
    setUpChannel: 'להגדיר ערוץ',
    trying: 'מנסים…',
    retryAll: (v: { n: number }) => `לנסות שוב את כל ה־${v.n}`,
    retryNow: 'לנסות שוב עכשיו',
    retryFailed: (v: { reason: string }) => `לא הצלחנו לנסות שוב: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, {
        one: 'ניסינו שוב. מסירה אחת עדיין נכשלה.',
        two: 'ניסינו שוב. שתי מסירות עדיין נכשלו.',
        other: `ניסינו שוב. ${v.n} מסירות עדיין נכשלו.`,
      }),
    retryAllWent: 'ניסינו שוב. הכול עבר.',

    received: 'התקבלה',
    saved: 'נשמרה',
    onHold: 'בעיכוב',
    notSent: 'לא נשלחה לשום מקום',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `${v.country ? `נשלחה מ־${v.country}` : 'נשלחה ממקום לא ידוע'}, ${v.referrer ? `דרך ${v.referrer}` : 'בלי דף מפנה'}.`,
    confirmFirst: 'שום דבר לא יוצא עד שהכתובת תאושר.',
    noChannels: 'אין ערוצים מוגדרים, ולכן היא נשמרה רק כאן.',

    tagHeld: 'מעוכבת',
    tagCaptcha: 'CAPTCHA',
    tagSpam: 'ספאם',
    tagLetThrough: 'אושרה',
    tagPassed: 'עברה',
    checkHeld: (v: { score: string }) => `ציון ${v.score}. מעוכבת לבדיקה, ולכן נעצרה כאן.`,
    checkCaptcha: (v: { score: string }) => `ציון ${v.score}. נראתה קצת חשודה, ולכן התבקשה קודם בדיקת CAPTCHA קצרה.`,
    checkSpamOver: (v: { score: string; line: string }) => `ציון ${v.score}, מעל הסף של ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `ציון ${v.score}. סימנת אותה כספאם.`,
    checkLetThrough: (v: { score: string }) => `ציון ${v.score}, מעל הסף, אבל ציינת שזה לא ספאם.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) =>
      `ציון ${v.score}. ${v.verdict}, אבל מתחת לסף הספאם של ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `ציון ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `בתיקיית הספאם. תימחק לצמיתות בסביבות ${v.date}, אלא אם היא תחולץ משם.`,
    storedHeld: 'בתיקיית המעוכבות, לא נשלחה לשום מקום.',
    storedCaptcha: 'ממתינה לבדיקת ה־CAPTCHA. היא תימסר ברגע שהבדיקה תעבור.',
    storedOk: 'נשמרה בתיבת הדואר הנכנס הזו.',

    tagInDigest: 'בסיכום',
    tagDelivered: 'נמסרה',
    tagDigest: 'סיכום',
    tagRetrying: 'בניסיון חוזר',
    tagFailed: 'נכשלה',
    wentInDigest: (v: { date: string }) => `יצאה בסיכום של ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => `הגיעה בניסיון מס׳ ${v.n}.`,
    took: (v: { seconds: string }) => `לקח ${v.seconds} שנ׳.`,
    delivered: 'נמסרה.',
    due: (v: { time: string }) => `מתוכנן ל־${v.time} UTC`,
    nextDigest: 'הסיכום הבא',
    next: (v: { time: string }) => `הבא ב־${v.time} UTC`,
    digestAt: (v: { time: string }) => `תגיע בסיכום של ${v.time} UTC, יחד עם שאר הדואר של היום.`,
    queuedNextDigest: 'ממתינה למייל הסיכום הבא.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `ניסיון ${v.n} מתוך ${v.max} נכשל: ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `ננסה שוב אוטומטית ב־${v.time} UTC, בעוד ${v.in}.`,
    retryDueNow: 'הניסיון האוטומטי הבא אמור להתבצע עכשיו.',
    keepTrying: 'נמשיך לנסות אוטומטית.',
    notDelivered: (v: { reason: string }) => `לא נמסרה: ${v.reason}`,
    gaveUp: (v: { n: number }) => `ויתרנו אחרי ${v.n} ניסיונות.`,
    noAutoRetry: 'לא יהיה ניסיון חוזר אוטומטי.',
    noResponse: 'אין תגובה',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: ההודעה שלך דרך ${v.form}`,
    quoteIntro: (v: { date: string; who: string }) => `ההודעה מ־${v.date}, מאת ${v.who}:`,
  },

  actions: {
    starred: (v: { name: string }) => `ההודעה מאת ${v.name} סומנה בכוכב`,
    starRemoved: 'הכוכב הוסר',
    starFailed: (v: { reason: string }) => `לא הצלחנו לסמן בכוכב: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `לא הצלחנו להסיר את הכוכב: ${v.reason}`,
    heldNoSpam: 'אי אפשר להעביר הודעות מעוכבות לספאם. אם ההודעה לא שלך, אפשר למחוק אותה.',
    movedToSpam: (v: { days: number }) => `הועברה לספאם. היא תושלך לפח בעוד ${days(v.days)}.`,
    spamFailed: (v: { reason: string }) => `לא הצלחנו להעביר לספאם: ${v.reason}`,
    heldNoRelease: 'הודעות מעוכבות נשארות במקום עד שהן נבדקות. אפשר לסמן אותה בכוכב או למחוק אותה.',
    rescued: 'חולצה. היא חזרה לתיבת הדואר הנכנס ובדרך לערוצים שלך.',
    notSpam: 'לא ספאם. היא חזרה לתיבת הדואר הנכנס.',
    moveFailed: (v: { reason: string }) => `לא הצלחנו להעביר אותה: ${v.reason}`,
    markedRead: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'סומנה כנקראה', 'סומנו כנקראו')}`,
    bulkFailed: (v: { reason: string }) => `זה לא הצליח: ${v.reason}`,
    starredN: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'סומנה בכוכב', 'סומנו בכוכב')}`,
    unstarredN: (v: { n: number }) =>
      pl(v.n, { one: 'הכוכב הוסר מהודעה אחת', two: 'הכוכב הוסר משתי הודעות', other: `הכוכב הוסר מ־${v.n} הודעות` }),
    heldStay: 'הודעות מעוכבות נשארות במקום עד שהן נבדקות.',
    heldOnesStay: 'המעוכבות נשארות במקום.',
    movedNToSpam: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'הועברה', 'הועברו')} לספאם.`,
    rescuedN: (v: { n: number }) => `${submissions(v.n)} ${verb(v.n, 'חזרה', 'חזרו')} לתיבת הדואר הנכנס.`,
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `${submissions(v.n)} ${verb(v.n, 'חזרה', 'חזרו')} לתיבת הדואר הנכנס, ${pl(v.queued, {
        one: 'ואחת בדרך למסירה',
        two: 'ושתיים בדרך למסירה',
        other: `ו־${v.queued} בדרך למסירה`,
      })}.`,
    rescueCapped: (v: { max: number }) => `רק ${v.max} נמסרות בכל פעם, ולכן השאר לא יימסרו.`,
  },

  formStatus: {
    active: 'פעיל',
    paused: 'מושהה',
    awaiting: 'ממתין לאישור',
    disabled: 'מושבת',
  },

  time: {
    months: ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'],
    dayMonth: (v: { day: number; month: string }) => `${v.day} ב${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} דק׳`,
    inHours: (v: { n: number }) => `${v.n} שע׳`,
    justNow: 'עכשיו',
    minutesAgo: (v: { n: number }) => `לפני ${v.n} דק׳`,
    hoursAgo: (v: { n: number }) => `לפני ${v.n} שע׳`,
    yesterday: 'אתמול',
    daysAgo: (v: { n: number }) => pl(v.n, { one: 'לפני יום', two: 'לפני יומיים', other: `לפני ${v.n} ימים` }),
  },
};
