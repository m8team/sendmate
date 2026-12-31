import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `בדיקה נוספת של AI: ${v.pct}% ביטחון שזה ספאם`,
    ai: 'בדיקה נוספת של AI העריכה שזה נראה כמו ספאם',
    links: (v: { n: number }) =>
      pl(v.n, { one: 'קישור אחד בהודעה אחת', two: 'שני קישורים בהודעה אחת', other: `${v.n} קישורים בהודעה אחת` }),
    linksMany: 'המון קישורים בהודעה אחת',
    phrases: (v: { n: number }) =>
      pl(v.n, { one: 'ביטוי ספאם מוכר', two: 'שני ביטויי ספאם מוכרים', other: `${v.n} ביטויי ספאם מוכרים` }),
    phrasesMany: 'כמה ביטויי ספאם מוכרים',
    markupLinks: 'קישורים שנכתבו ב־HTML או ב־BBCode, טריק אהוב על בוטים של ספאם',
    urlOnly: 'ההודעה היא רק קישור',
    disposable: 'נשלחה מספק מייל חד־פעמי',
    disposableFrom: (v: { domain: string }) => `נשלחה מספק מייל חד־פעמי (${v.domain})`,
    gibberish: 'ההודעה נראית כמו הקשות אקראיות על המקלדת',
    noBrowser: 'נשלחה מסקריפט: בלי דפדפן ובלי דף מקור',
    honeypot: 'שדה המלכודת הנסתר מולא',
    sensitive: 'יש בה שדה שנראה כאילו הוא אוסף סיסמאות או פרטי כרטיס אשראי',
    sensitiveField: (v: { field: string }) => `יש בה שדה שנראה כאילו הוא אוסף סיסמאות או פרטי כרטיס אשראי ("${v.field}")`,
    phishingLure: 'נראה כמו פישינג: בעיה בחשבון וקישור לאימות שלו',
    walletAddress: 'מכילה כתובת של ארנק קריפטו',
    botSender: 'נשלח מכתובת שבדיקת הבוטים שלנו תפסה בטופס אחר',
    sameText: 'אותו טקסט פתח כמה טפסים חדשים בתוך דקות',
    formFlagged: 'הטופס סומן לבדיקה',
    marketplacePhish: 'נראה כמו הונאת מכירות: ״הפריט שלך נמכר״ וקישור לקבלת הכסף',
    leadgenSender: 'נשלחה מדומיין שמשמש לפניות שיווקיות המוניות',
    placeholderPhone: 'יש בה מספר טלפון מזויף שבוט ספאם מוכר ממלא',
    generatedCompany: 'שם החברה נראה כאילו בוט המציא אותו',
    botLead: 'מולאה בפרטים מומצאים שבוט טפסים מוכר משתמש בהם',
    botCompany: 'מותג גדול מופיע כשם החברה, כמו שעושה בוט טפסים מוכר',
    botName: 'השם הפרטי ושם המשפחה צמודים, כמו שכותב אותם בוט טפסים מוכר',
    other: 'סומנה באחת הבדיקות האוטומטיות שלנו',
  },
  deliveryError: {
    recipient_removed: 'הכתובת הוסרה מהחשבון שלך',
    channel_disabled: 'הערוץ כובה לפני שהסיכום נשלח',
    recipient_unverified: 'הכתובת עדיין לא אומתה',
    byok_key_rejected: 'Resend דחה את מפתח ה־API שלך, ולכן ההודעה ממתינה לסיכום',
    instant_limit_reached: 'המיילים המיידיים של היום נוצלו, ולכן ההודעה ממתינה לסיכום',
    channel_type_unsupported: 'סוג הערוץ הזה לא נתמך בטופס הזה',
  },
  removedChannel: 'ערוץ שהוסר',
  request: {
    serverError: 'משהו השתבש אצלנו. אפשר לנסות שוב עוד רגע.',
    failed: 'זה לא הצליח. אפשר לנסות שוב.',
    network: 'אין גישה ל־sendm8. כדאי לבדוק את החיבור, או אם חוסם פרסומות עוצר את הבקשה, ולנסות שוב.',
    networkShort: 'אין גישה ל־sendm8. כדאי לבדוק את החיבור ולנסות שוב.',
    badResponse: 'השרת החזיר משהו שלא הבנו. אפשר לנסות שוב.',
  },
};
