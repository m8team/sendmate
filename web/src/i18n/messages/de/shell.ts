import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Dashboard',
    sections: 'Dashboard-Bereiche',
    openMenu: 'Menü öffnen',
    closeMenu: 'Menü schließen',
    forms: 'Formulare',
    newForm: 'Neues Formular',
    settings: 'Einstellungen',
    admin: 'Admin',
    emailsToday: 'E-Mails heute',
    ownKey: 'Eigener Schlüssel · ∞',
    signOut: 'Abmelden',
    noForms: 'Noch keine Formulare.',
    noLists: 'Noch keine Listen.',
    loadFailed: 'Formulare konnten nicht geladen werden.',
    listsLoadFailed: 'Listen konnten nicht geladen werden.',
    inbox: 'Posteingang',
    formSettings: 'Einstellungen',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' oder mehr' : ''} ungelesen`,
  },
  breadcrumb: 'Brotkrumennavigation',
  language: 'Sprache',
  languageSaveFailed: 'Ihre Sprache konnte nicht gespeichert werden. Sie gilt nur in diesem Browser.',
};
