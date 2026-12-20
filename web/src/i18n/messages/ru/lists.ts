import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ru');
/** "3 человека": nominative after a number. */
const people = (n: number, count: string) =>
  pl(n, { one: `${count} человек`, few: `${count} человека`, many: `${count} человек`, other: `${count} человека` });

export const lists: AppMessages['lists'] = {
  newList: 'Новый список',

  rack: {
    title: 'Списки',
    sub: 'Записи в лист ожидания и на рассылку. sendm8 хранит их и никогда не пишет людям из списков.',
    label: 'Ваши списки',
    colList: 'Список',
    colPeople: 'Люди',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: `${v.n} список`, few: `${v.n} списка`, many: `${v.n} списков`, other: `${v.n} списка` })} · ${people(v.people, v.count)}`,
    loadFailed: 'Не удалось загрузить ваши списки',
    emptyTitle: 'Списков пока нет',
    howItWorks: 'Как работают списки',
  },

  create: {
    title: 'Новый список',
    sub: 'Форма записи в лист ожидания или подписки на рассылку. Люди записываются на вашем сайте, sendm8 хранит список, а вы экспортируете его и пишете им из своего сервиса рассылок.',
    nameLabel: 'Название',
    namePlaceholder: 'Лист ожидания запуска',
    create: 'Создать список',
    creating: 'Создаём…',
  },

  page: {
    title: 'Список',
    pageTitle: (v: { name: string }) => `${v.name} · Список`,
    count: (v: { n: number; count: string }) => `${people(v.n, v.count)} в списке`,
    exportCsv: 'Экспорт в CSV',
  },

  noEmail: {
    title: 'sendm8 никогда не пишет людям из этого списка',
    body: 'Экспортируйте его, чтобы писать им из своего сервиса рассылок, и учитывайте отписки там. Если кто-то просит удалить его из списка, удалите его здесь.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `Мы отправили ссылку на ${v.address}. Пока по ней не перейдут, записи сохраняются, но список может принять лишь несколько.`,
    pausedTitle: 'Запись приостановлена',
    pausedBody: 'Тем, кто пытается записаться, отказывают. Никто из списка не удаляется.',
    openSettings: 'Возобновить в настройках',
    disabledTitle: 'Этот список отключён',
    disabledBody: (v: { flag: string | null }) => `Он не принимает записи${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'Добавьте его на сайт',
    intro:
      'Укажите этот эндпоинт в атрибуте <code>action</code> формы. Форме нужно поле <code>email</code>; поле <code>name</code> и любые другие поля тоже сохраняются.',
    endpoint: 'Эндпоинт',
    snippetButton: 'Записаться в лист ожидания',
    snippetCopied: 'HTML скопирован',
    countNote: (v: { url: string }) => `Чтобы показать, сколько человек уже записалось, запросите <code>${v.url}</code>.`,
  },

  people: {
    title: 'Люди',
    search: 'Поиск по адресу',
    colEmail: 'Email',
    colName: 'Имя',
    colSignedUp: 'Дата записи',
    colSource: 'Где записался',
    colActions: 'Действия',
    consent: (v: { text: string }) => `Согласие: «${v.text}»`,
    loading: 'Загружаем людей из этого списка',
    empty: 'Пока никто не записался.',
    noMatches: (v: { q: string }) => `В списке нет адресов, содержащих «${v.q}».`,
    loadFailed: 'Не удалось загрузить людей из этого списка',
    loadMore: 'Загрузить ещё',
    removeLabel: (v: { email: string }) => `Удалить ${v.email}`,
    confirmRemove: (v: { email: string }) => `Удалить ${v.email} из списка? Это нельзя отменить.`,
    removed: (v: { email: string }) => `Удалено: ${v.email}`,
    removeFailed: (v: { error: string }) => `Не удалось удалить: ${v.error}`,
  },

  removeAddress: {
    title: 'Удалить адрес',
    desc: 'Для запросов на отписку и удаление данных. Удаляет всех, кто записался с этим адресом, как бы он ни был написан.',
    label: 'Адрес электронной почты',
    submit: 'Удалить',
    working: 'Удаляем…',
    invalid: 'Введите адрес электронной почты.',
    removed: (v: { n: number; email: string }) =>
      v.n === 1
        ? `Адрес ${v.email} удалён из списка.`
        : pl(v.n, {
            one: `Удалена ${v.n} запись с адресом ${v.email}.`,
            few: `Удалено ${v.n} записи с адресом ${v.email}.`,
            many: `Удалено ${v.n} записей с адресом ${v.email}.`,
            other: `Удалено ${v.n} записи с адресом ${v.email}.`,
          }),
    none: (v: { email: string }) => `Никто в списке не записывался с адресом ${v.email}.`,
  },

  summary: {
    sub: 'Что sendm8 присылает вам об этом списке.',
    title: 'Ежедневная сводка на почту',
    desc: (v: { time: string }) =>
      `Около ${v.time} в дни, когда кто-то записался: сколько человек добавилось. Сводка приходит вам и никогда — людям из списка.`,
  },

  spamSub: 'Поле-ловушка и ваш собственный виджет Turnstile не пускают ботов в список.',

  danger: {
    resume: 'Возобновить запись',
    pause: 'Приостановить запись',
    tagActive: 'Принимает записи',
    locked: 'Статус этого списка сейчас нельзя изменить отсюда.',
    pausedDesc: 'Новые записи отклоняются, пока вы не возобновите список.',
    activeDesc: 'Перестать принимать записи. Никто из списка не удаляется.',
    resumed: 'Запись возобновлена.',
    paused: 'Запись приостановлена. Новым записям отказывают.',
    exportTitle: 'Экспортировать список',
    exportDesc: (v: { n: number; count: string }) =>
      v.n === 1 ? 'Единственный человек в списке, в CSV.' : `Все ${people(v.n, v.count)} из списка, в CSV.`,
    deleteTitle: 'Удалить этот список',
    deleteDesc: (v: { n: number; count: string }) =>
      v.n === 1
        ? 'Удаляет список и единственного человека в нём. Это нельзя отменить.'
        : `Удаляет список и всех, кто в нём есть (${people(v.n, v.count)}). Это нельзя отменить.`,
    deleteForm: 'Удалить список',
  },

  loader: {
    loading: 'Загружаем список',
    notFoundTitle: 'Список не найден',
    notFoundBody: 'Его не существует, или он принадлежит другому аккаунту. Проверьте ссылку или выберите один из своих списков.',
    allLists: 'Все списки',
    errorTitle: 'Не удалось открыть этот список',
  },

  settings: {
    tabsLabel: 'Настройки списка',
    nameLabel: 'Название списка',
    endpointDesc: 'Укажите его в <code>action</code> формы записи.',
    redirectLabel: 'Переход после записи',
    redirectDesc: 'Куда попадают люди после записи. Оставьте пустым, чтобы показать нашу страницу благодарности.',
    domainsEmpty: 'Пока вы не добавите домен, в этот список может отправлять любой сайт.',
    nameError: 'Списку нужно название, пусть даже несерьёзное.',
    domainMax: 'Здесь уже десять доменов, больше у списка быть не может.',
    deleted: 'Удалено. Возвращаемся к вашим спискам…',
  },
};
