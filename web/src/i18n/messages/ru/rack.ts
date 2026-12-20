import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ru');
const forms = (n: number) => pl(n, { one: `${n} форма`, few: `${n} формы`, many: `${n} форм`, other: `${n} формы` });

export const rack: AppMessages['rack'] = {
  title: 'Формы',
  newForm: 'Новая форма',
  formCount: (v: { n: number }) => forms(v.n),
  formCountUnread: (v: { n: number; unread: string }) => `${forms(v.n)} · непрочитанных: ${v.unread}`,
  loadFailed: 'Не удалось загрузить ваши формы',

  table: {
    label: 'Ваши формы',
    colForm: 'Форма',
    colUnread: 'Непрочит.',
    colMonth: 'За месяц',
    colLast: 'Последняя заявка',
    colEndpoint: 'Эндпоинт',
    emptyTitle: 'Форм пока нет',
    emptyBody: 'Создайте форму, чтобы получить эндпоинт, и направьте на него форму на своём сайте.',
    listsElsewhere: 'Ваши списки в разделе «Списки»',
  },

  row: {
    pending: (v: { address: string }) => `Подтвердите письмо, которое мы отправили на ${v.address}, чтобы началась доставка.`,
    pendingNoAddress: 'Подтвердите письмо, которое мы отправили на этот адрес, чтобы началась доставка.',
    paused: 'Новые заявки отклоняются, пока вы не возобновите форму.',
    disabled: 'Не принимает заявки.',
    disabledFlag: (v: { flag: string }) => `Не принимает заявки (${v.flag}).`,
    unreadSuffix: ' непрочит.',
    monthSuffix: ' за месяц',
    noneYet: 'Пока нет',
    copyEndpoint: 'Скопировать эндпоинт',
    copyEndpointFor: (v: { name: string }) => `Скопировать эндпоинт формы «${v.name}»`,
    endpointCopied: 'Эндпоинт скопирован',
  },

  otherAddress: {
    title: 'Ждали здесь форму?',
    sent: (v: { email: string }) => `Мы отправили ссылку на ${v.email}. Перейдите по ней, и все формы, которые отправляют на этот адрес, переедут сюда.`,
    body: (v: { email: string }) =>
      `Формы, созданные с адресом в URL (например, <code>/f/hello@yourbusiness.com</code>), принадлежат этому адресу. Вы вошли как ${v.email}. Добавьте другой адрес, чтобы перенести его формы сюда.`,
    inputLabel: 'Адрес, на который отправляет ваша форма',
    send: 'Отправить ссылку',
    sending: 'Отправляем…',
    invalid: 'Введите адрес, на который отправляет ваша форма.',
  },

  heardFrom: {
    title: 'Как вы узнали о sendm8?',
    sub: 'Один вопрос, всего один раз. Так мы поймём, что работает.',
    thanks: 'Спасибо, это очень помогает.',
    choices: {
      search: 'Поисковик',
      ai_assistant: 'ИИ-ассистент (ChatGPT, Claude…)',
      ai_builder: 'ИИ-конструктор сайтов или приложений (Lovable, Bolt…)',
      github: 'GitHub',
      social: 'Соцсети',
      friend: 'Друг или коллега',
      article: 'Статья или пост в блоге',
      other: 'Другое',
      skipped: 'Пропустили вопрос',
    },
    whichOne: 'Какой именно?',
    optional: '(необязательно)',
    orTypeAnother: 'Или впишите другой',
    anythingToAdd: 'Хотите что-то добавить?',
    placeholderFriend: 'Кого нам поблагодарить?',
    placeholderAi: 'Какой именно?',
    placeholderOther: 'Какой сайт, пост или человек?',
    skip: 'Пропустить',
    send: 'Отправить',
  },
};
