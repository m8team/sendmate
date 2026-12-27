import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');

export const account: AppMessages['account'] = {
  title: 'הגדרות',
  sub: 'כתובות המייל שלך ואופן שליחת ההתראות. ההגדרות של כל טופס נמצאות תחת הטופס עצמו.',
  loadFailed: 'לא הצלחנו לטעון את הגדרות המייל שלך',

  addresses: {
    title: 'כתובות מייל',
    help: 'כתובות שיכולות לקבל התראות. כל כתובת מאשרת קודם במייל.',
    claimNote: 'טפסים שהוגדרו לכתובת, כמו <code>/f/hello@yourbusiness.com</code>, יכולים לעבור לחשבון הזה: מוסיפים את הכתובת, פותחים את הקישור שנשלח אליה ובוחרים להעביר אותם. לטופס שנוצר מאוחר יותר, מוסיפים את הכתובת שוב.',
    bounced: 'הוחזרה',
    bouncedHint: 'דואר לכתובת הזו הוחזר, או שדווח כספאם, ולכן הפסקנו לשלוח אליה.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `אומתה ב־${v.date}` : 'מאומתת'}${v.login ? ' · כתובת ההתחברות שלך' : ''}`,
    notVerified: 'לא מאומתת',
    sent: 'נשלח',
    sentStop: 'נשלח.',
    resendIn: (v: { time: string }) => `שליחה חוזרת בעוד ${v.time}`,
    resendLink: 'לשלוח שוב את הקישור',
    resendLinkTo: (v: { email: string }) => `לשלוח שוב את הקישור אל ${v.email}`,
    sending: 'בשליחה…',
    removeAddress: (v: { email: string }) => `להסיר את ${v.email}`,
    addLabel: 'הוספת כתובת',
    add: 'להוסיף ולאמת',
    linkSent: (v: { email: string }) => `קישור אימות נשלח אל ${v.email}.`,
    added: (v: { email: string }) => `הכתובת ${v.email} נוספה.`,
    checkInbox: (v: { email: string }) => `קישור אימות מחכה בתיבה של ${v.email}.`,
    removed: (v: { email: string }) => `הכתובת ${v.email} הוסרה. ערוצי המייל ששלחו אליה הופסקו.`,
    newEmpty: 'יש להקליד את הכתובת שאליה יישלחו ההתראות.',
    newBad: 'כתובת המייל לא נראית תקינה. כדאי לבדוק שאין בה שגיאת הקלדה.',
  },

  usage: {
    title: 'מכסת מיילים יומית',
    help: 'משותפת לכל הטפסים שלך. מתאפסת ב־00:00 UTC.',
    noLimit: (v: { from: string }) => `בלי מכסה. המיילים נשלחים דרך חשבון ה־Resend שלך, מהכתובת ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `נשלחו היום ${v.used} מתוך ${v.limit}`,
    meterLabel: 'מיילים שנשלחו היום דרך השולח שלנו',
    meterValue: (v: { used: number; limit: number }) => `נשלחו היום ${v.used} מתוך ${v.limit} מיילים`,
    note: (v: { limit: number; digestAt: string }) =>
      `אחרי ${v.limit}, המיילים ממתינים לסיכום של ${v.digestAt}. Discord, Slack, Telegram ו־webhooks לא נספרים.`,
  },

  key: {
    title: 'מפתח Resend משלך',
    help: 'מסיר את המכסה היומית ושולח מהדומיין שלך.',
    security: 'נשמר מוצפן. רק ארבעת התווים האחרונים מוצגים.',

    keyLabel: 'מפתח API של Resend',
    show: 'להציג',
    hide: 'להסתיר',
    showKey: 'להציג את המפתח',
    hideKey: 'להסתיר את המפתח',
    keyHint: 'ב־Resend: API Keys → Create API key (full access).',
    fromLabel: 'לשלוח התראות מהכתובת',
    fromHint: 'חייבת להיות בדומיין שאימתת ב־Resend.',
    checking: 'בבדיקה…',
    replace: 'להחליף מפתח',
    connect: 'לחבר',

    checkingWithResend: 'בודקים מול Resend…',
    checkFormat: 'המפתח נראה כמו מפתח Resend',
    checkWho: 'מבררים מול Resend למי שייך המפתח',
    checkDomain: 'בודקים את דומיין השליחה שלך',
    stepDone: '(הושלם)',
    stepNow: '(בתהליך)',

    rejectedTitle: 'Resend לא קיבל את המפתח',
    checkFailedTitle: 'לא הצלחנו לבדוק את המפתח',
    nothingSaved: (v: { message: string }) => `${v.message} שום דבר לא נשמר.`,
    verifiedToast: 'המפתח אומת. מעכשיו המיילים בלי הגבלה.',

    connected: 'מחובר',
    rejected: 'Resend דחה את המפתח שלך',
    rejectedHelp: 'המיילים ממתינים לסיכום עד שהמפתח יוחלף.',
    whatResendSaid: 'מה Resend אמר',
    savedKey: 'מפתח שמור:',
    canSend: 'יכול לשלוח',
    rejectedTag: 'נדחה',
    remove: 'להסיר את המפתח',
    removeTitle: 'להסיר את המפתח?',
    removeBody: (v: { limit: number }) => `המיילים יחזרו להישלח דרך השולח שלנו, עם מכסה של ${v.limit} ביום.`,
    keep: 'להשאיר',
    removing: 'בהסרה…',
    confirmRemove: 'כן, להסיר את המפתח',
    removedToast: (v: { n: number }) =>
      `המפתח הוסר. חזרה לשולח שלנו, עם ${pl(v.n, {
        one: 'מייל מיידי אחד ביום',
        two: 'שני מיילים מיידיים ביום',
        other: `${v.n} מיילים מיידיים ביום`,
      })}.`,
    removeFailed: (v: { error: string }) => `לא הצלחנו להסיר את המפתח: ${v.error}`,

    formatEmpty: 'קודם צריך להדביק את המפתח. הוא מתחיל ב־re_.',
    formatSpace: 'יש שם רווח. במפתחות אין רווחים, אז כנראה הועתק משהו מיותר.',
    formatPrefix: 'מפתחות API של Resend מתחילים ב־re_. כדאי לוודא שהועתק המפתח עצמו, ולא השם או המזהה שלו.',
    formatShort: 'זה קצר מדי בשביל מפתח Resend. אולי הסוף נחתך?',
    formatChars: 'יש בו תווים שלא מופיעים במפתחות Resend. כדאי לנסות להעתיק שוב.',
  },

  sender: {
    legend: 'לשלוח התראות מהכתובת',
    nameLabel: 'שם השולח',
    localLabel: 'השם שלפני ה־@',
    domainLabel: 'דומיין מאומת',
    freeLabel: 'כתובת השולח',
    you: 'השם שלך',
    restricted: 'זה מפתח לשליחה בלבד, ולכן אי אפשר להציג את הדומיינים שלך. יש להקליד כתובת בדומיין שאימתת ב־Resend.',
    domainsError: (v: { error: string }) => `${v.error} אפשר להקליד את הכתובת במקום.`,
    onlyVerified: 'רק דומיינים שאימתת ב־Resend מופיעים כאן.',
    noDomains: 'עדיין לא נמצאו דומיינים מאומתים ב־Resend. יש להקליד כתובת בדומיין שאימתת.',
    inboxesSay: (v: { from: string }) => `בתיבות הדואר יופיע ${v.from}.`,
    checking: 'בודקים מול Resend…',
    save: 'לשמור את כתובת השולח',
    savedToast: (v: { from: string }) => `כתובת השולח נשמרה: ${v.from}`,
    fromEmpty: 'מאיזו כתובת יישלחו ההתראות? היא חייבת להיות בדומיין שאימתת ב־Resend.',
    fromBad: 'יש להשתמש בכתובת כמו hello@yourdomain.com, או Your Name <hello@yourdomain.com>.',
    localBad: 'לפני ה־@ אפשר להשתמש באותיות, ספרות, נקודות, מקפים או סימני פלוס.',
  },
};
