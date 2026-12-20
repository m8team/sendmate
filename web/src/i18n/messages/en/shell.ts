/** The dashboard's frame: the rail (sidebar), the topbar and the language menu. */
export const shell = {
  rail: {
    label: 'Dashboard',
    sections: 'Dashboard sections',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    forms: 'Forms',
    newForm: 'New form',
    settings: 'Settings',
    admin: 'Admin',
    emailsToday: 'Emails today',
    /** The email meter when they use their own Resend key, which has no daily cap. */
    ownKey: 'Your key · ∞',
    signOut: 'Sign out',
    noForms: 'No forms yet.',
    noLists: 'No lists yet.',
    loadFailed: 'Couldn’t load forms.',
    listsLoadFailed: 'Couldn’t load lists.',
    inbox: 'Inbox',
    formSettings: 'Settings',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' or more' : ''} unread`,
  },
  breadcrumb: 'Breadcrumb',
  language: 'Language',
  languageSaveFailed: 'Couldn’t save your language. It’s changed in this browser only.',
};
