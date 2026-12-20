import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Painel',
    sections: 'Seções do painel',
    openMenu: 'Abrir menu',
    closeMenu: 'Fechar menu',
    forms: 'Formulários',
    newForm: 'Novo formulário',
    settings: 'Configurações',
    admin: 'Admin',
    emailsToday: 'E-mails hoje',
    ownKey: 'Sua chave · ∞',
    signOut: 'Sair',
    noForms: 'Nenhum formulário ainda.',
    noLists: 'Nenhuma lista ainda.',
    loadFailed: 'Não foi possível carregar os formulários.',
    listsLoadFailed: 'Não foi possível carregar as listas.',
    inbox: 'Caixa de entrada',
    formSettings: 'Configurações',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' ou mais' : ''} sem ler`,
  },
  breadcrumb: 'Trilha de navegação',
  language: 'Idioma',
  languageSaveFailed: 'Não foi possível salvar seu idioma. Ele mudou só neste navegador.',
};
