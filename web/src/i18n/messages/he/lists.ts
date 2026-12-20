import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');

export const lists: AppMessages['lists'] = {
  newList: 'רשימה חדשה',

  rack: {
    title: 'רשימות',
    sub: 'הרשמות לרשימות המתנה ולניוזלטרים. sendm8 שומר אותן ואף פעם לא שולח מיילים לאנשים שבהן.',
    label: 'הרשימות שלך',
    colList: 'רשימה',
    colPeople: 'אנשים',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: 'רשימה אחת', two: 'שתי רשימות', other: `${v.n} רשימות` })} · ${pl(v.people, { one: 'אדם אחד', two: 'שני אנשים', other: `${v.count} אנשים` })}`,
    loadFailed: 'לא הצלחנו לטעון את הרשימות שלך',
    emptyTitle: 'עדיין אין רשימות',
    howItWorks: 'איך רשימות עובדות',
  },

  create: {
    title: 'רשימה חדשה',
    sub: 'תיבת הרשמה לרשימת המתנה או לניוזלטר. אנשים נרשמים באתר שלך, sendm8 שומר את הרשימה, ואפשר לייצא אותה ולכתוב להם מכלי המייל שלך.',
    nameLabel: 'שם',
    namePlaceholder: 'רשימת המתנה להשקה',
    create: 'ליצור רשימה',
    creating: 'ביצירה…',
  },

  page: {
    title: 'רשימה',
    pageTitle: (v: { name: string }) => `${v.name} · רשימה`,
    count: (v: { n: number; count: string }) =>
      pl(v.n, { one: 'אדם אחד ברשימה', two: 'שני אנשים ברשימה', other: `${v.count} אנשים ברשימה` }),
    exportCsv: 'לייצא ל־CSV',
  },

  noEmail: {
    title: 'sendm8 אף פעם לא שולח מיילים לאנשים ברשימה הזו',
    body: 'אפשר לייצא אותה כדי לכתוב להם מכלי המייל שלך, ושם צריך לכבד בקשות לביטול הרשמה. כשמישהו מבקש שיסירו אותו, צריך להסיר אותו כאן.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `שלחנו קישור אל ${v.address}. עד שילחצו עליו, ההרשמות נשמרות, אבל הרשימה יכולה לקבל רק מעט מהן.`,
    pausedTitle: 'ההרשמה מושהית',
    pausedBody: 'מי שמנסה להצטרף נדחה. אף אחד לא מוסר מהרשימה.',
    openSettings: 'לחדש בהגדרות',
    disabledTitle: 'הרשימה הזו הושבתה',
    disabledBody: (v: { flag: string | null }) => `היא לא מקבלת הרשמות${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'הוספה לאתר שלך',
    intro: 'צריך לכוון את ה־<code>action</code> של טופס לנקודת הקצה הזו. הטופס צריך שדה <code>email</code>; גם <code>name</code> וכל שדה אחר נשמרים.',
    endpoint: 'נקודת קצה',
    snippetButton: 'להצטרף לרשימת ההמתנה',
    snippetCopied: 'ה־HTML הועתק',
    countNote: (v: { url: string }) => `כדי להציג כמה אנשים נרשמו, אפשר לשלוף את <code>${v.url}</code>.`,
  },

  people: {
    title: 'אנשים',
    search: 'חיפוש לפי כתובת',
    colEmail: 'מייל',
    colName: 'שם',
    colSignedUp: 'תאריך הרשמה',
    colSource: 'נרשמו דרך',
    colActions: 'פעולות',
    consent: (v: { text: string }) => `הסכמה ל: "${v.text}"`,
    loading: 'טוענים את האנשים ברשימה',
    empty: 'עדיין אף אחד לא נרשם.',
    noMatches: (v: { q: string }) => `אין ברשימה כתובת שמכילה "${v.q}".`,
    loadFailed: 'לא הצלחנו לטעון את האנשים ברשימה',
    loadMore: 'לטעון עוד',
    removeLabel: (v: { email: string }) => `להסיר את ${v.email}`,
    confirmRemove: (v: { email: string }) => `להסיר את ${v.email} מהרשימה? אי אפשר לבטל את הפעולה.`,
    removed: (v: { email: string }) => `הכתובת ${v.email} הוסרה`,
    removeFailed: (v: { error: string }) => `לא הצלחנו להסיר: ${v.error}`,
  },

  removeAddress: {
    title: 'הסרת כתובת',
    desc: 'לבקשות לביטול הרשמה ולמחיקת מידע. מסיר את כל מי שנרשם עם הכתובת, בכל צורת כתיבה שלה.',
    label: 'כתובת מייל',
    submit: 'להסיר',
    working: 'בהסרה…',
    invalid: 'יש להזין כתובת מייל.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, {
        one: `הכתובת ${v.email} הוסרה מהרשימה.`,
        two: `הוסרו שתי הרשמות עם ${v.email}.`,
        other: `הוסרו ${v.n} הרשמות עם ${v.email}.`,
      }),
    none: (v: { email: string }) => `אף אחד ברשימה לא נרשם עם ${v.email}.`,
  },

  summary: {
    sub: 'מה sendm8 שולח לך על הרשימה הזו.',
    title: 'מייל סיכום יומי',
    desc: (v: { time: string }) =>
      `בסביבות ${v.time} בימים שאנשים נרשמים: כמה הצטרפו. המייל נשלח אליך, ואף פעם לא לאנשים ברשימה.`,
  },

  spamSub: 'שדה מלכודת והווידג׳ט של Turnstile משלך שומרים על הרשימה מפני בוטים.',

  danger: {
    resume: 'לחדש את ההרשמה',
    pause: 'להשהות את ההרשמה',
    tagActive: 'מקבלת הרשמות',
    locked: 'אי אפשר לשנות כרגע את הסטטוס של הרשימה הזו מכאן.',
    pausedDesc: 'הרשמות חדשות נדחות עד שהרשימה תחודש.',
    activeDesc: 'הפסקת קבלת ההרשמות. אף אחד לא מוסר מהרשימה.',
    resumed: 'ההרשמה חודשה.',
    paused: 'ההרשמה הושהתה. הרשמות חדשות נדחות.',
    exportTitle: 'ייצוא הרשימה',
    exportDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'האדם היחיד שבה, כקובץ CSV.',
        two: 'שני האנשים שבה, כקובץ CSV.',
        other: `כל ${v.count} האנשים שבה, כקובץ CSV.`,
      }),
    deleteTitle: 'מחיקת הרשימה',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'הפעולה מוחקת את הרשימה ואת האדם היחיד שבה. אי אפשר לבטל אותה.',
        two: 'הפעולה מוחקת את הרשימה ואת שני האנשים שבה. אי אפשר לבטל אותה.',
        other: `הפעולה מוחקת את הרשימה ואת כל ${v.count} האנשים שבה. אי אפשר לבטל אותה.`,
      }),
    deleteForm: 'למחוק את הרשימה',
  },

  loader: {
    loading: 'טעינת הרשימה',
    notFoundTitle: 'הרשימה לא נמצאה',
    notFoundBody: 'היא לא קיימת, או שהיא שייכת לחשבון אחר. כדאי לבדוק את הקישור, או לבחור אחת מהרשימות שלך.',
    allLists: 'כל הרשימות',
    errorTitle: 'לא הצלחנו לפתוח את הרשימה הזו',
  },

  settings: {
    tabsLabel: 'הגדרות הרשימה',
    nameLabel: 'שם הרשימה',
    endpointDesc: 'אפשר להשתמש בה כ־<code>action</code> של טופס ההרשמה.',
    redirectLabel: 'הפניה אחרי הרשמה',
    redirectDesc: 'לאן מגיעים אחרי ההרשמה. אם משאירים ריק, יוצג דף התודה שלנו.',
    domainsEmpty: 'כל אתר יכול לשלוח לרשימה הזו עד שיתווסף דומיין.',
    nameError: 'לרשימה צריך שם, אפילו שם מטופש.',
    domainMax: 'יש כבר עשרה, המקסימום לרשימה.',
    deleted: 'נמחקה. חוזרים לרשימות שלך…',
  },
};
