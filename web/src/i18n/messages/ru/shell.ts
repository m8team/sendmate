import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'Панель управления',
    sections: 'Разделы панели управления',
    openMenu: 'Открыть меню',
    closeMenu: 'Закрыть меню',
    forms: 'Формы',
    newForm: 'Новая форма',
    settings: 'Настройки',
    admin: 'Админка',
    emailsToday: 'Писем сегодня',
    ownKey: 'Ваш ключ · ∞',
    signOut: 'Выйти',
    noForms: 'Форм пока нет.',
    noLists: 'Списков пока нет.',
    loadFailed: 'Не удалось загрузить формы.',
    listsLoadFailed: 'Не удалось загрузить списки.',
    inbox: 'Входящие',
    formSettings: 'Настройки',
    unread: (v: { n: number; more: boolean }) => `Непрочитанных: ${v.n}${v.more ? ' или больше' : ''}`,
  },
  breadcrumb: 'Навигационная цепочка',
  language: 'Язык',
  languageSaveFailed: 'Не удалось сохранить язык. Он изменён только в этом браузере.',
};
