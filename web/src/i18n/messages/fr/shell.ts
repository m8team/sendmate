import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Tableau de bord',
    sections: 'Sections du tableau de bord',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    forms: 'Formulaires',
    newForm: 'Nouveau formulaire',
    settings: 'Paramètres',
    admin: 'Admin',
    emailsToday: 'E-mails du jour',
    ownKey: 'Votre clé · ∞',
    signOut: 'Se déconnecter',
    noForms: 'Aucun formulaire pour l’instant.',
    noLists: 'Aucune liste pour l’instant.',
    loadFailed: 'Impossible de charger les formulaires.',
    listsLoadFailed: 'Impossible de charger les listes.',
    inbox: 'Boîte de réception',
    formSettings: 'Paramètres',
    unread: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n} non lus ou plus` : pl(v.n, { one: `${v.n} non lu`, other: `${v.n} non lus` }),
  },
  breadcrumb: 'Fil d’Ariane',
  language: 'Langue',
  languageSaveFailed: 'Impossible d’enregistrer votre langue. Elle n’est changée que dans ce navigateur.',
};
