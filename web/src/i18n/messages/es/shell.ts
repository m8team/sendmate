import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Panel',
    sections: 'Secciones del panel',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    forms: 'Formularios',
    newForm: 'Nuevo formulario',
    settings: 'Ajustes',
    admin: 'Admin',
    emailsToday: 'Correos hoy',
    ownKey: 'Tu clave · ∞',
    signOut: 'Cerrar sesión',
    noForms: 'Aún no hay formularios.',
    noLists: 'Aún no hay listas.',
    loadFailed: 'No se pudieron cargar los formularios.',
    listsLoadFailed: 'No se pudieron cargar las listas.',
    inbox: 'Recibidos',
    formSettings: 'Ajustes',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' o más' : ''} sin leer`,
  },
  breadcrumb: 'Ruta de navegación',
  language: 'Idioma',
  languageSaveFailed: 'No se pudo guardar tu idioma. Solo ha cambiado en este navegador.',
};
