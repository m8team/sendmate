import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('he');

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'לוח הבקרה',
    sections: 'אזורי לוח הבקרה',
    openMenu: 'לפתוח תפריט',
    closeMenu: 'לסגור תפריט',
    forms: 'טפסים',
    newForm: 'טופס חדש',
    settings: 'הגדרות',
    admin: 'ניהול',
    emailsToday: 'מיילים היום',
    ownKey: 'המפתח שלך · ∞',
    signOut: 'להתנתק',
    noForms: 'עדיין אין טפסים.',
    noLists: 'עדיין אין רשימות.',
    loadFailed: 'לא הצלחנו לטעון את הטפסים.',
    listsLoadFailed: 'לא הצלחנו לטעון את הרשימות.',
    inbox: 'דואר נכנס',
    formSettings: 'הגדרות',
    unread: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n} ומעלה לא נקראו` : pl(v.n, { one: `${v.n} לא נקראה`, other: `${v.n} לא נקראו` }),
  },
  breadcrumb: 'נתיב ניווט',
  language: 'שפה',
  languageSaveFailed: 'לא הצלחנו לשמור את השפה. היא השתנתה רק בדפדפן הזה.',
};
