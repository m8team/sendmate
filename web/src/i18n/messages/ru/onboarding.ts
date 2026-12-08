import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ru');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Новая форма',
  crumbForms: 'Формы',
  heading: 'Новая форма',
  sub: 'Назовите её, выберите, куда отправлять заявки, и добавьте код на сайт.',

  step: {
    open: 'Открыть',
    editName: 'Изменить название',
    editDestinations: 'Изменить получателей',
    openSnippet: 'Открыть код',
    continue: 'Продолжить',
  },

  name: {
    heading: 'Название',
    label: 'Название формы',
    placeholder: 'Контакты с портфолио',
    hint: 'Его видите только вы.',
    creating: 'Создаём…',
    required: 'Дайте ей название. Подойдёт любое, которое вы узнаете в списке.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Уложитесь в ${v.max} символ. Название должно поместиться на ярлыке.`,
        few: `Уложитесь в ${v.max} символа. Название должно поместиться на ярлыке.`,
        many: `Уложитесь в ${v.max} символов. Название должно поместиться на ярлыке.`,
        other: `Уложитесь в ${v.max} символа. Название должно поместиться на ярлыке.`,
      }),
  },

  destinations: {
    heading: 'Куда отправлять заявки',
    intro: 'Заявки всегда попадают во входящие. Добавьте другие места, куда их пересылать. Это можно изменить позже.',
    otherChannels: 'Другие каналы',
    optional: '(необязательно)',
    notVerified: 'Адрес {email} ещё не подтверждён. Письма начнут приходить после подтверждения.',
    errorTitle: 'Настроено ещё не всё',
    emailFailed: (v: { error: string }) => `Email: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'Email',
    sub: 'Одно письмо на заявку',
    sendTo: 'Куда отправлять',
    notVerified: 'Не подтверждён',
    pendingLabel: (v: { email: string }) => `${v.email}, ждёт подтверждения`,
    different: 'Другой адрес',
    newLabel: 'Новый адрес',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Мы отправим на него ссылку для подтверждения.',
    required: 'На какой адрес отправлять?',
    invalid: 'Этот адрес выглядит неправильно. Проверьте, нет ли опечаток.',
    alreadyVerified: 'Хорошие новости: этот адрес уже подтверждён. Выберите его в списке выше.',
  },

  channel: {
    webhookSub: 'Подписанный JSON POST',
    telegramSub: 'Сообщение от бота',
    chatSub: 'Сообщение через webhook',
    label: 'Метка',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Мой телефон',
    chatPlaceholder: '#заявки-с-сайта',
    botToken: 'Токен бота',
    chatId: 'ID чата',
    endpointUrl: 'URL эндпоинта',
    webhookUrl: (v: { channel: string }) => `URL webhook в ${v.channel}`,
  },

  snippet: {
    heading: 'Добавьте форму на сайт',
    intro: 'Ваш эндпоинт уже работает. Укажите его в <code>action</code> формы.',
    endpointCopied: 'Эндпоинт скопирован',
    secretCopied: 'Секрет подписи скопирован',
    snippetCopied: 'Код скопирован',
    secretTitle: 'Скопируйте секрет подписи webhook прямо сейчас',
    secretBody: 'Он показывается только один раз. Сменить его можно в настройках формы.',
    framework: 'Фреймворк',
    testTitle: 'Отправить тест',
    testBody: 'Отправляет настоящую заявку всем выбранным получателям.',
    sendTest: 'Отправить тест',
    sending: 'Отправляем…',
    goToInbox: 'Перейти во входящие',
    testInTransit: 'Тестовая заявка в пути…',
    testFailed: (v: { error: string }) => `Тест не прошёл: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `Отправлено ${v.tracking}. Доставляем: ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'входящие',
    emailHeld: 'Email (ждёт подтверждения адреса)',
    testName: 'Тест Тестович',
    testMessage: 'Привет! Это тестовая заявка со страницы настройки sendm8.',
  },

  dest: {
    inbox: 'Входящие в панели',
    alwaysOn: 'Всегда включено',
    email: 'Email',
    addressToCome: 'адрес пока не указан',
    awaitingVerification: 'Ждёт подтверждения',
    detailsToCome: 'данные пока не указаны',
  },
};
