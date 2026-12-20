import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'لوحة التحكم',
    sections: 'أقسام لوحة التحكم',
    openMenu: 'فتح القائمة',
    closeMenu: 'إغلاق القائمة',
    forms: 'النماذج',
    newForm: 'نموذج جديد',
    settings: 'الإعدادات',
    admin: 'الإدارة',
    emailsToday: 'رسائل البريد اليوم',
    ownKey: 'مفتاحك · ∞',
    signOut: 'تسجيل الخروج',
    noForms: 'لا توجد نماذج بعد.',
    noLists: 'لا توجد قوائم بعد.',
    loadFailed: 'تعذّر تحميل النماذج.',
    listsLoadFailed: 'تعذّر تحميل القوائم.',
    inbox: 'صندوق الوارد',
    formSettings: 'الإعدادات',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' أو أكثر' : ''} غير مقروءة`,
  },
  breadcrumb: 'مسار التنقل',
  language: 'اللغة',
  languageSaveFailed: 'تعذّر حفظ اللغة. تغيّرت في هذا المتصفح فقط.',
};
