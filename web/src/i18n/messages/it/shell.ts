import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Dashboard',
    sections: 'Sezioni della dashboard',
    openMenu: 'Apri menu',
    closeMenu: 'Chiudi menu',
    forms: 'Moduli',
    newForm: 'Nuovo modulo',
    settings: 'Impostazioni',
    admin: 'Admin',
    emailsToday: 'Email di oggi',
    ownKey: 'La tua chiave · ∞',
    signOut: 'Esci',
    noForms: 'Ancora nessun modulo.',
    noLists: 'Ancora nessuna lista.',
    loadFailed: 'Impossibile caricare i moduli.',
    listsLoadFailed: 'Impossibile caricare le liste.',
    inbox: 'Posta in arrivo',
    formSettings: 'Impostazioni',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' o più' : ''} da leggere`,
  },
  breadcrumb: 'Percorso',
  language: 'Lingua',
  languageSaveFailed: 'Impossibile salvare la lingua. È cambiata solo in questo browser.',
};
