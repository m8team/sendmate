import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Panel',
    sections: 'Panel bölümleri',
    openMenu: 'Menüyü aç',
    closeMenu: 'Menüyü kapat',
    forms: 'Formlar',
    newForm: 'Yeni form',
    settings: 'Ayarlar',
    admin: 'Yönetim',
    emailsToday: 'Bugünkü e-postalar',
    ownKey: 'Kendi anahtarınız · ∞',
    signOut: 'Çıkış yap',
    noForms: 'Henüz form yok.',
    noLists: 'Henüz liste yok.',
    loadFailed: 'Formlar yüklenemedi.',
    listsLoadFailed: 'Listeler yüklenemedi.',
    inbox: 'Gelen kutusu',
    formSettings: 'Ayarlar',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? '+' : ''} okunmamış`,
  },
  breadcrumb: 'Sayfa yolu',
  language: 'Dil',
  languageSaveFailed: 'Dil tercihiniz kaydedilemedi. Yalnızca bu tarayıcıda değişti.',
};
