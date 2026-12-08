import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');

export const onboarding: AppMessages['onboarding'] = {
  title: 'טופס חדש',
  crumbForms: 'טפסים',
  heading: 'טופס חדש',
  sub: 'לתת לו שם, לבחור לאן ההודעות יגיעו, ואז להוסיף את קטע הקוד לאתר.',

  step: {
    open: 'לפתוח',
    editName: 'לערוך את השם',
    editDestinations: 'לערוך את היעדים',
    openSnippet: 'לפתוח את קטע הקוד',
    continue: 'להמשיך',
  },

  name: {
    heading: 'שם לטופס',
    label: 'שם הטופס',
    placeholder: 'יצירת קשר מהפורטפוליו',
    hint: 'השם גלוי רק לך.',
    creating: 'ביצירה…',
    required: 'צריך לתת לו שם. כל שם שיהיה קל לזהות ברשימה.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: 'השם מוגבל לתו אחד. הוא צריך להיכנס לתווית.',
        other: `השם מוגבל ל־${v.max} תווים. הוא צריך להיכנס לתווית.`,
      }),
  },

  destinations: {
    heading: 'לאן ההודעות יגיעו',
    intro: 'ההודעות תמיד מגיעות לתיבת הדואר הנכנס שלך. אפשר להוסיף כל יעד אחר, ולשנות את זה אחר כך.',
    otherChannels: 'ערוצים נוספים',
    optional: '(לא חובה)',
    notVerified: 'הכתובת {email} עדיין לא אומתה. המיילים יתחילו להישלח אחרי האימות.',
    errorTitle: 'עוד לא הכול מוגדר',
    emailFailed: (v: { error: string }) => `מייל: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'מייל',
    sub: 'מייל אחד לכל הודעה',
    sendTo: 'לשלוח אל',
    notVerified: 'לא מאומתת',
    pendingLabel: (v: { email: string }) => `${v.email}, ממתינה לאימות`,
    different: 'כתובת אחרת',
    newLabel: 'כתובת חדשה',
    placeholder: 'hello@yourdomain.com',
    newHint: 'נשלח אליה קישור אימות.',
    required: 'לאיזו כתובת לשלוח?',
    invalid: 'כתובת המייל לא נראית תקינה. כדאי לבדוק שאין בה שגיאת הקלדה.',
    alreadyVerified: 'חדשות טובות: הכתובת הזו כבר מאומתת. אפשר לבחור אותה מהרשימה למעלה.',
  },

  channel: {
    webhookSub: 'בקשת POST חתומה עם JSON',
    telegramSub: 'הודעה מבוט',
    chatSub: 'הודעת webhook',
    label: 'תווית',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'הטלפון שלי',
    chatPlaceholder: '#form-submissions',
    botToken: 'טוקן הבוט',
    chatId: 'מזהה הצ׳אט',
    endpointUrl: 'כתובת URL של נקודת הקצה',
    webhookUrl: (v: { channel: string }) => `כתובת ה־webhook של ${v.channel}`,
  },

  snippet: {
    heading: 'להוסיף לאתר',
    intro: 'נקודת הקצה שלך פעילה. אפשר להשתמש בה כ־<code>action</code> של הטופס.',
    endpointCopied: 'נקודת הקצה הועתקה',
    secretCopied: 'סוד החתימה הועתק',
    snippetCopied: 'קטע הקוד הועתק',
    secretTitle: 'כדאי להעתיק עכשיו את סוד החתימה של ה־webhook',
    secretBody: 'הוא מוצג רק פעם אחת. אפשר להחליף אותו בהגדרות הטופס.',
    framework: 'פריימוורק',
    testTitle: 'לשלוח בדיקה',
    testBody: 'נשלחת הודעה אמיתית לכל היעדים שבחרת.',
    sendTest: 'לשלוח בדיקה',
    sending: 'בשליחה…',
    goToInbox: 'לתיבת הדואר הנכנס',
    testInTransit: 'הודעת הבדיקה בדרך…',
    testFailed: (v: { error: string }) => `הבדיקה לא עברה: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `המשלוח ${v.tracking} יצא לדרך, אל ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'תיבת הדואר הנכנס שלך',
    emailHeld: 'מייל (ממתין עד שהכתובת תאומת)',
    testName: 'Test Mate',
    testMessage: 'אהלן! זו הודעת בדיקה שנשלחה מדף ההגדרה של sendm8.',
  },

  dest: {
    inbox: 'הדואר הנכנס בלוח הבקרה',
    alwaysOn: 'תמיד פעיל',
    email: 'מייל',
    addressToCome: 'הכתובת תתווסף בהמשך',
    awaitingVerification: 'ממתין לאימות',
    detailsToCome: 'הפרטים יתווספו בהמשך',
  },
};
