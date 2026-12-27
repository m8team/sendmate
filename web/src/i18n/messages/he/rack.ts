import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');
const forms = (n: number) => pl(n, { one: 'טופס אחד', two: 'שני טפסים', other: `${n} טפסים` });

export const rack: AppMessages['rack'] = {
  title: 'טפסים',
  newForm: 'טופס חדש',
  formCount: (v: { n: number }) => forms(v.n),
  formCountUnread: (v: { n: number; unread: string }) => `${forms(v.n)} · ${v.unread} לא נקראו`,
  loadFailed: 'לא הצלחנו לטעון את הטפסים שלך',

  table: {
    label: 'הטפסים שלך',
    colForm: 'טופס',
    colUnread: 'לא נקראו',
    colMonth: 'החודש',
    colLast: 'הודעה אחרונה',
    colEndpoint: 'נקודת קצה',
    emptyTitle: 'עדיין אין טפסים',
    emptyBody: 'אפשר ליצור טופס כדי לקבל נקודת קצה, ואז לכוון אליה את הטופס שבאתר שלך.',
    monthlyLimit: (v: { limit: string }) => `כל טופס מקבל עד ${v.limit} הודעות בחודש.`,
    listsElsewhere: 'הרשימות שלך נמצאות בקטע רשימות',
  },

  row: {
    pending: (v: { address: string }) => `צריך לאשר את המייל ששלחנו אל ${v.address} כדי שהמסירה תתחיל.`,
    pendingNoAddress: 'צריך לאשר את המייל ששלחנו לכתובת כדי שהמסירה תתחיל.',
    paused: 'הודעות חדשות נדחות עד שהטופס יחודש.',
    disabled: 'לא מקבל הודעות.',
    disabledFlag: (v: { flag: string }) => `לא מקבל הודעות (${v.flag}).`,
    unreadSuffix: ' לא נקראו',
    monthSuffix: ' החודש',
    noneYet: 'עדיין אין',
    copyEndpoint: 'להעתיק נקודת קצה',
    copyEndpointFor: (v: { name: string }) => `להעתיק את נקודת הקצה של ${v.name}`,
    endpointCopied: 'נקודת הקצה הועתקה',
  },

  otherAddress: {
    title: 'ציפית לראות כאן טופס?',
    sent: (v: { email: string }) => `שלחנו קישור אל ${v.email}. צריך לפתוח אותו ולבחור להעביר לכאן את הטפסים של הכתובת הזו.`,
    body: (v: { email: string }) =>
      `טפסים שנוצרו עם כתובת ב־URL (כמו <code>/f/hello@yourbusiness.com</code>) שייכים לכתובת הזו. ההתחברות הנוכחית היא עם ${v.email}. אפשר להוסיף את הכתובת השנייה כדי להביא לכאן את הטפסים שלה.`,
    inputLabel: 'הכתובת שהטופס שלך שולח אליה',
    send: 'לשלוח קישור',
    sending: 'בשליחה…',
    invalid: 'יש להזין את כתובת המייל שהטופס שולח אליה.',
  },

  heardFrom: {
    title: 'איך שמעת על sendm8?',
    sub: 'שאלה אחת, פעם אחת. זה עוזר לנו לדעת מה עובד.',
    thanks: 'תודה, זה עוזר.',
    choices: {
      search: 'מנוע חיפוש',
      ai_tool: 'כלי AI (ChatGPT, Claude, Lovable ועוד)',
      github: 'GitHub',
      social: 'רשתות חברתיות',
      friend: 'חברים או עמיתים לעבודה',
      article: 'פוסט בבלוג או כתבה',
      other: 'משהו אחר',
      skipped: 'דילוג על השאלה',
    },
    whichOne: 'איזה מהם?',
    optional: '(לא חובה)',
    orTypeAnother: 'או להקליד אחר',
    anythingToAdd: 'משהו להוסיף?',
    placeholderFriend: 'למי להגיד תודה?',
    placeholderAi: 'איזה?',
    placeholderOther: 'איזה אתר, פוסט או אדם?',
    skip: 'לדלג',
  },
};
