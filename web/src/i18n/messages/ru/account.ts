import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ru');

export const account: AppMessages['account'] = {
  title: 'Настройки',
  sub: 'Ваши адреса почты и то, как отправляются уведомления. Настройки каждой формы — в самой форме.',
  loadFailed: 'Не удалось загрузить настройки почты',

  addresses: {
    title: 'Адреса почты',
    help: 'Адреса, на которые могут приходить уведомления. Каждый сначала подтверждается по email.',
    bounced: 'Недоставка',
    bouncedHint: 'Письма на этот адрес не доходят или их пометили как спам, поэтому мы перестали туда писать.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `Подтверждён ${v.date}` : 'Подтверждён'}${v.login ? ' · адрес для входа' : ''}`,
    notVerified: 'Не подтверждён',
    sent: 'Отправлено',
    sentStop: 'Отправлено.',
    resendIn: (v: { time: string }) => `Повторно через ${v.time}`,
    resendLink: 'Отправить снова',
    resendLinkTo: (v: { email: string }) => `Отправить ссылку на ${v.email} ещё раз`,
    sending: 'Отправляем…',
    removeAddress: (v: { email: string }) => `Удалить ${v.email}`,
    addLabel: 'Добавить адрес',
    add: 'Добавить и подтвердить',
    linkSent: (v: { email: string }) => `Ссылка для подтверждения отправлена на ${v.email}.`,
    added: (v: { email: string }) => `${v.email} добавлен.`,
    checkInbox: (v: { email: string }) => `Проверьте ${v.email}: туда придёт ссылка для подтверждения.`,
    removed: (v: { email: string }) => `${v.email} удалён. Email-каналы на этот адрес остановлены.`,
    newEmpty: 'Введите адрес, на который присылать уведомления.',
    newBad: 'Этот адрес выглядит неправильно. Проверьте, нет ли опечаток.',
  },

  usage: {
    title: 'Дневной лимит писем',
    help: 'Общий для всех ваших форм. Сбрасывается в 00:00 UTC.',
    noLimit: (v: { from: string }) => `Без лимита. Письма уходят через ваш аккаунт Resend с адреса ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `Сегодня отправлено ${v.used} из ${v.limit}`,
    meterLabel: 'Письма, отправленные сегодня через наш сервис',
    meterValue: (v: { used: number; limit: number }) => `Сегодня отправлено ${v.used} из ${pl(v.limit, { one: `${v.limit} письма`, other: `${v.limit} писем` })}`,
    note: (v: { limit: number; digestAt: string }) =>
      `Когда лимит в ${v.limit} исчерпан, письма ждут сводки в ${v.digestAt}. Discord, Slack, Telegram и webhook не учитываются.`,
  },

  key: {
    title: 'Свой ключ Resend',
    help: 'Снимает дневной лимит, и письма уходят с вашего домена.',
    security: 'Хранится в зашифрованном виде. Показываются только последние четыре символа.',

    keyLabel: 'Ключ API Resend',
    show: 'Показать',
    hide: 'Скрыть',
    showKey: 'Показать ключ',
    hideKey: 'Скрыть ключ',
    keyHint: 'В Resend: API Keys → Create API key (Full access).',
    fromLabel: 'Отправлять уведомления с адреса',
    fromHint: 'Адрес должен быть на домене, подтверждённом в Resend.',
    checking: 'Проверяем…',
    replace: 'Заменить ключ',
    connect: 'Подключить',

    checkingWithResend: 'Проверяем в Resend…',
    checkFormat: 'Ключ похож на ключ Resend',
    checkWho: 'Спрашиваем Resend, кто вы',
    checkDomain: 'Проверяем ваш домен отправки',
    stepDone: '(готово)',
    stepNow: '(выполняется)',

    rejectedTitle: 'Resend это не принял',
    checkFailedTitle: 'Не удалось проверить ключ',
    nothingSaved: (v: { message: string }) => `${v.message} Ничего не сохранено.`,
    verifiedToast: 'Ключ подтверждён. Теперь письма без ограничений.',

    connected: 'Подключён',
    rejected: 'Resend отклонил ваш ключ',
    rejectedHelp: 'Пока вы его не замените, письма ждут сводки.',
    whatResendSaid: 'Ответ Resend',
    savedKey: 'Сохранённый ключ:',
    canSend: 'Может отправлять',
    rejectedTag: 'Отклонён',
    remove: 'Удалить ключ',
    removeTitle: 'Удалить ваш ключ?',
    removeBody: (v: { limit: number }) => `Письма снова пойдут через наш сервис, не больше ${v.limit} в день.`,
    keep: 'Оставить',
    removing: 'Удаляем…',
    confirmRemove: 'Да, удалить ключ',
    removedToast: (v: { n: number }) =>
      `Ключ удалён. Письма снова идут через наш сервис: ${pl(v.n, {
        one: `${v.n} мгновенное письмо`,
        few: `${v.n} мгновенных письма`,
        many: `${v.n} мгновенных писем`,
        other: `${v.n} мгновенного письма`,
      })} в день.`,
    removeFailed: (v: { error: string }) => `Не удалось удалить ключ: ${v.error}`,

    formatEmpty: 'Сначала вставьте ключ. Он начинается с re_.',
    formatSpace: 'Внутри есть пробел. В ключах пробелов не бывает, значит, скопировалось что-то лишнее.',
    formatPrefix: 'Ключи API Resend начинаются с re_. Убедитесь, что скопировали сам ключ, а не его название или ID.',
    formatShort: 'Слишком коротко для ключа Resend. Может, конец обрезался?',
    formatChars: 'Здесь есть символы, которых не бывает в ключах Resend. Попробуйте скопировать ещё раз.',
  },

  sender: {
    legend: 'Отправлять уведомления с адреса',
    nameLabel: 'Имя отправителя',
    localLabel: 'Имя до @',
    domainLabel: 'Подтверждённый домен',
    freeLabel: 'Адрес отправителя',
    you: 'Вы',
    restricted: 'Это ключ только для отправки, поэтому мы не можем получить список ваших доменов. Введите адрес на домене, подтверждённом в Resend.',
    domainsError: (v: { error: string }) => `${v.error} Введите адрес вручную.`,
    onlyVerified: 'Здесь показываются только домены, подтверждённые в Resend.',
    noDomains: 'В Resend пока нет подтверждённых доменов. Введите адрес на домене, который вы подтвердили.',
    inboxesSay: (v: { from: string }) => `Получатели увидят ${v.from}.`,
    checking: 'Проверяем в Resend…',
    save: 'Сохранить адрес',
    savedToast: (v: { from: string }) => `Адрес отправителя сохранён: ${v.from}`,
    fromEmpty: 'С какого адреса присылать уведомления? Он должен быть на домене, подтверждённом в Resend.',
    fromBad: 'Используйте адрес вида hello@yourdomain.com или Your Name <hello@yourdomain.com>.',
    localBad: 'До @ можно использовать буквы, цифры, точки, дефисы и плюсы.',
  },
};
