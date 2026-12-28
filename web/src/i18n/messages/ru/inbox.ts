import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ru');
/** "3 заявки", nominative. */
const submissions = (n: number) => pl(n, { one: `${n} заявка`, few: `${n} заявки`, many: `${n} заявок`, other: `${n} заявки` });
/** "3 записи", nominative. */
const items = (n: number) => pl(n, { one: `${n} запись`, few: `${n} записи`, many: `${n} записей`, other: `${n} записи` });
/** "через 3 дня", accusative. */
const days = (n: number) => pl(n, { one: `${n} день`, few: `${n} дня`, many: `${n} дней`, other: `${n} дня` });
const tryHint = 'Попробуйте имя, email или слово из сообщения.';

export const inbox: AppMessages['inbox'] = {
  title: 'Входящие',
  pageTitle: (v: { name: string }) => `${v.name} — входящие`,
  crumbForms: 'Формы',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'Скопировать эндпоинт',
    endpointCopied: 'Эндпоинт скопирован',
    settings: 'Настройки',
    export: 'Экспорт',
  },

  exportMenu: {
    label: 'Экспорт заявок',
    scopeDefault: 'Экспортирует всё в текущей папке',
    csvHint: 'Для таблиц',
    jsonHint: 'Всё, включая историю доставки',
    scopeSearch: (v: { folder: string; query: string }) => `Экспортирует из папки «${v.folder}» всё, что подходит под «${v.query}»`,
    scopeAll: (v: { folder: string }) => `Экспортирует всё из папки «${v.folder}»`,
    scopeAllUnread: (v: { folder: string }) => `Экспортирует всё из папки «${v.folder}» (прочитанные и непрочитанные)`,
    packing: (v: { folder: string; format: string }) => `Упаковываем папку «${v.folder}» в ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `Упаковываем папку «${v.folder}» (результаты поиска) в ${v.format}…`,
    nothing: 'Здесь нечего экспортировать',
    exported: (v: { format: string }) => `Экспортировано в ${v.format}`,
    exportedN: (v: { n: number; format: string }) => `Экспортировано в ${v.format}: ${submissions(v.n)}`,
    failed: (v: { reason: string }) => `Экспорт не удался: ${v.reason}`,
  },

  loader: {
    loading: 'Загружаем форму',
    notFoundCrumb: 'Не найдено',
    notFoundTitle: 'Форма не найдена',
    notFoundBody: 'Её не существует, или она принадлежит другому аккаунту. Проверьте ссылку или выберите одну из своих форм.',
    allForms: 'Все формы',
    errorTitle: 'Не удалось открыть эту форму',
  },

  folders: { inbox: 'Входящие', unread: 'Непрочитанные', starred: 'Избранные', spam: 'Спам', held: 'Задержанные', all: 'Все' },
  /** Russian puts the folder's own name in «» after "папка", so these match `folders`. */
  foldersInline: { inbox: 'Входящие', unread: 'Непрочитанные', starred: 'Избранные', spam: 'Спам', held: 'Задержанные', all: 'Все' },
  filterLabel: 'Фильтр заявок',

  list: {
    label: 'Заявки',
    search: 'Поиск по заявкам',
    clearSearch: 'Очистить поиск',
    count: (v: { n: number; more: boolean }) => (v.more ? `${v.n}+ записей` : items(v.n)),
    countFound: (v: { n: number; more: boolean }) => `Найдено: ${v.more ? `${v.n}+ записей` : items(v.n)}`,
    loading: 'Загружаем заявки',
    loadFailed: 'Не удалось загрузить заявки',
    loadOlder: 'Загрузить ещё',
    loadOlderSubmissions: 'Загрузить более старые заявки',
    backToInbox: 'Назад во входящие',
    refreshFailed: (v: { reason: string }) => `Не удалось обновить: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `Не удалось загрузить ещё: ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `Не удалось открыть заявку по ссылке: ${v.reason}`,
  },

  keys: { move: 'листать', open: 'открыть', star: 'в избранное', select: 'выбрать', search: 'поиск' },

  empty: {
    noMatches: 'Ничего не найдено',
    noMatchesBody: {
      inbox: (v: { query: string }) => `Во входящих нет заявок по запросу «${v.query}». ${tryHint}`,
      unread: (v: { query: string }) => `Среди непрочитанных нет заявок по запросу «${v.query}». ${tryHint}`,
      starred: (v: { query: string }) => `Среди избранных нет заявок по запросу «${v.query}». ${tryHint}`,
      spam: (v: { query: string }) => `В спаме нет заявок по запросу «${v.query}». ${tryHint}`,
      held: (v: { query: string }) => `Среди задержанных нет заявок по запросу «${v.query}». ${tryHint}`,
      all: (v: { query: string }) => `Нет заявок по запросу «${v.query}». ${tryHint}`,
    },
    unreadTitle: 'Всё прочитано',
    unreadBody: 'Непрочитанных нет.',
    starredTitle: 'В избранном пусто',
    starredBody: 'Добавьте заявку в избранное (или нажмите s), чтобы она хранилась здесь.',
    spamTitle: 'Спама нет',
    spamBody: 'Всё, что поймает спам-фильтр, появится здесь.',
    heldTitle: 'Задержанных нет',
    heldBody: 'Здесь появляются заявки, задержанные проверкой на фишинг.',
    inboxTitle: 'Заявок пока нет',
    inboxBody: (v: { endpoint: string }) => `Когда кто-то отправит форму, направленную на ${v.endpoint}, заявка появится здесь.`,
    detailTitle: 'Заявка не выбрана',
    detailBody: 'Выберите заявку в списке, чтобы увидеть её содержимое, куда она доставлена и результат проверки на спам.',
  },

  bulk: {
    deselectAll: 'Снять выделение',
    selectAll: (v: { n: number }) => `Выбрать все в списке (${v.n})`,
    selected: (v: { n: number }) => `Выбрано: ${v.n}`,
    read: 'Прочитано',
    star: 'В избранное',
    unstar: 'Из избранного',
    spam: 'Спам',
    notSpam: 'Не спам',
  },

  row: {
    select: (v: { name: string }) => `Выбрать заявку от ${v.name}`,
    star: (v: { name: string }) => `Добавить в избранное заявку от ${v.name}`,
    unread: 'Не прочитано.',
    noMessage: '(без сообщения)',
    hasAttachment: 'Есть вложение',
    chipSpam: (v: { score: string }) => `Спам ${v.score}`,
    chipHeld: 'Задержано',
    chipCaptcha: 'Капча',
    chipFailed: 'Не доставлено',
    chipRetrying: 'Повтор',
  },

  undo: {
    deletedOne: (v: { name: string }) => `Удалено: ${v.name}.`,
    deletedN: (v: { n: number }) => `Удалено: ${v.n}.`,
    dismiss: 'Закрыть',
    failed: (v: { reason: string }) => `Не удалось удалить: ${v.reason}`,
    restored: 'Восстановлено',
    restoredN: (v: { n: number }) => `Восстановлено: ${v.n}`,
  },

  goLive: {
    title: 'Разместите форму на своём сайте',
    body: 'С вашего сайта ещё не приходило сообщений. Передайте промпт своему ИИ-инструменту или тому, кто делает ваш сайт, либо добавьте HTML сами. Это уведомление исчезнет, когда с сайта придёт сообщение.',
    copyPrompt: 'Скопировать промпт для ИИ',
    promptCopied: 'Промпт скопирован',
    copyHtml: 'Скопировать HTML',
    htmlCopied: 'HTML скопирован',
  },

  banners: {
    spamWeek: (v: { n: number }) =>
      pl(v.n, {
        one: `За эту неделю ${v.n} сообщение попало в спам.`,
        few: `За эту неделю ${v.n} сообщения попали в спам.`,
        many: `За эту неделю ${v.n} сообщений попали в спам.`,
        other: `За эту неделю ${v.n} сообщения попали в спам.`,
      }),
    reviewSpam: 'Проверить спам',
    dismiss: 'Закрыть',
    underReview: 'Эта форма на проверке',
    someHeld: 'Часть заявок задержана',
    flagged: (v: { flag: string }) => `Форма отмечена (${v.flag}), поэтому новые заявки задерживаются и не доставляются, пока проверка не закончится.`,
    heldBody: 'Похоже, они собирают пароли или данные карт, поэтому их не доставили.',
    reviewHeld: 'Проверить задержанные',
    awaiting: (v: { email: string }) => `Ждём подтверждения от ${v.email}`,
    awaitingNoEmail: 'Ждём подтверждения адреса',
    awaitingBody: (v: { ago: string }) => `Мы отправили письмо для подтверждения (${v.ago}). Пока по ссылке не перейдут, заявки сохраняются здесь, но не доставляются.`,
    disabledTitle: 'Эта форма отключена',
    disabledBody: 'Она не принимает новые заявки. Старые остались здесь.',
    disabledBodyFlag: (v: { flag: string }) => `Она не принимает новые заявки (${v.flag}). Старые остались здесь.`,
    resumedTitle: 'Форма снова работает',
    pausedTitle: 'Эта форма на паузе',
    resumedBody: 'Новые заявки снова принимаются. Всё, что отправили во время паузы, было отклонено.',
    pausedBody: 'Новые заявки отклоняются (HTTP 423) и не сохраняются.',
    accepting: 'Принимать заявки',
    resume: 'Возобновить форму',
    resumedToast: 'Возобновлено. Форма снова принимает почту.',
    pausedToast: 'Пауза. Новые заявки получают отказ.',
    resumeFailed: (v: { reason: string }) => `Не удалось возобновить форму: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `Не удалось поставить форму на паузу: ${v.reason}`,
  },

  detail: {
    label: 'Подробности заявки',
    newer: 'Более новая заявка',
    older: 'Более старая заявка',
    message: 'Сообщение',
    delivery: 'Доставка',
    spamCheck: 'Проверка на спам',
    details: 'Подробности',
    reply: 'Ответить',
    star: 'В избранное',
    starred: 'В избранном',
    notSpam: 'Не спам',
    markAsSpam: 'Пометить как спам',
    spamShort: 'Спам',
    copyJson: 'Копировать JSON',
    copyAsJson: 'Копировать как JSON',
    copiedAsJson: 'Скопировано как JSON',
    noReplyHeld: 'Пока заявка задержана, её содержимое скрыто, так что отвечать некому.',
    noReplyNoEmail: 'В этой заявке нет поля email, так что отвечать некому.',
    leftBlank: 'Не заполнено',
    filesLabel: 'Вложенные файлы',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · поле «${v.field}»`,
    fileTypeUnknown: 'ФАЙЛ',
    filesDropped: (v: { names: string }) => `Не сохранены файлы: ${v.names}`,
  },

  notice: {
    heldTitle: 'Задержано для проверки',
    heldBody: 'Похоже, она собирает пароли или данные карт, поэтому её не доставили, а содержимое скрыто. Задержанные заявки нельзя выпустить.',
    spamTitle: 'Помечено как спам',
    spamBody: (v: { days: number }) => `Заявка не доставлена и будет удалена через ${days(v.days)}.`,
    notSpamMove: 'Не спам, во входящие',
    notSpamDeliver: 'Не спам, доставить',
    captchaTitle: 'Ждёт капчу',
    captchaBody: 'Посетителя попросили пройти капчу. Заявка будет доставлена, когда он её пройдёт.',
  },

  meta: {
    country: 'Страна',
    browser: 'Браузер',
    referrer: 'Источник',
    unknown: 'Неизвестно',
    direct: 'Нет (прямой заход)',
    ip: 'IP-адрес',
    ipNotStored: 'Не хранится (хеширован)',
    reference: 'Номер',
    id: 'ID',
  },

  gauge: {
    axisHuman: '0 · человек',
    axisSpam: (v: { line: string }) => `спам от ${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `Оценка спама: ${v.score} из 1. Всё от ${v.line} и выше считается спамом. Вердикт: ${v.verdict}.`,
  },

  verdict: {
    held: 'Задержано для проверки',
    captcha: 'Ждёт капчу',
    spam: 'Спам',
    markedByYou: 'Вы пометили как спам',
    letThrough: 'Похоже на спам, но вы пропустили',
    suspicious: 'Немного подозрительно',
    probablyFine: 'Скорее всего, в порядке',
    human: 'Похоже на человека',
  },

  sender: {
    held: 'Задержано для проверки',
    anonymous: 'Аноним',
  },
  previewHeld: (v: { fields: string }) => `Поля: ${v.fields}`,

  channels: { channel: 'Канал', email: 'Email', webhook: 'Webhook' },

  status: {
    spam: 'Спам',
    held: 'Задержано',
    captcha: 'Ждёт капчу',
    inboxOnly: 'Только входящие',
    partlyDelivered: 'Доставлено частично',
    notDelivered: 'Не доставлено',
    retrying: 'Повторяем',
    queuedDigest: 'Ждёт сводки',
    delivered: 'Доставлено',
  },

  journey: {
    stoppedSpam: 'Не доставлено: помечено как спам.',
    stoppedHeld: 'Не доставляется, пока задержано.',
    stoppedCaptcha: 'Будет доставлено, когда посетитель пройдёт капчу.',
    setUpChannel: 'Настроить канал',
    trying: 'Пробуем…',
    retryAll: (v: { n: number }) => `Повторить все (${v.n})`,
    retryNow: 'Повторить сейчас',
    retryFailed: (v: { reason: string }) => `Не удалось повторить: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, {
        one: `Попробовали снова. ${v.n} доставка всё ещё не прошла.`,
        few: `Попробовали снова. ${v.n} доставки всё ещё не прошли.`,
        many: `Попробовали снова. ${v.n} доставок всё ещё не прошли.`,
        other: `Попробовали снова. ${v.n} доставки всё ещё не прошли.`,
      }),
    retryAllWent: 'Попробовали снова. Всё дошло.',

    received: 'Получено',
    saved: 'Сохранено',
    onHold: 'Задержано',
    notSent: 'Никуда не отправлено',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `Страна: ${v.country ?? 'неизвестна'}, источник: ${v.referrer ?? 'нет'}.`,
    confirmFirst: 'Ничего не отправляется, пока адрес не подтверждён.',
    noChannels: 'Каналы не настроены, поэтому заявка только сохранена здесь.',

    tagHeld: 'Задержано',
    tagCaptcha: 'Капча',
    tagSpam: 'Спам',
    tagLetThrough: 'Пропущено',
    tagPassed: 'Пройдено',
    checkHeld: (v: { score: string }) => `Оценка ${v.score}. Задержано для проверки, поэтому дальше не пошло.`,
    checkCaptcha: (v: { score: string }) => `Оценка ${v.score}. Выглядело немного подозрительно, поэтому посетителя попросили сначала пройти короткую капчу.`,
    checkSpamOver: (v: { score: string; line: string }) => `Оценка ${v.score}, выше порога ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `Оценка ${v.score}. Вы пометили это как спам.`,
    checkLetThrough: (v: { score: string }) => `Оценка ${v.score}, выше порога, но вы сказали, что это не спам.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) => `Оценка ${v.score}. ${v.verdict}, но ниже порога спама ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `Оценка ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `В папке «Спам». Примерно ${v.date} заявка удалится навсегда, если вы её не спасёте.`,
    storedHeld: 'В папке «Задержанные», никуда не отправлено.',
    storedCaptcha: 'Ждём, пока посетитель пройдёт капчу. Заявка будет доставлена сразу после этого.',
    storedOk: 'Сохранено в этих входящих.',

    tagInDigest: 'В сводке',
    tagDelivered: 'Доставлено',
    tagDigest: 'Сводка',
    tagRetrying: 'Повторяем',
    tagFailed: 'Ошибка',
    wentInDigest: (v: { date: string }) => `Ушло в сводке за ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => `Доставлено с ${v.n}-й попытки.`,
    took: (v: { seconds: string }) => `Заняло ${v.seconds} с.`,
    delivered: 'Доставлено.',
    due: (v: { time: string }) => `в ${v.time} UTC`,
    nextDigest: 'следующая сводка',
    next: (v: { time: string }) => `далее в ${v.time} UTC`,
    digestAt: (v: { time: string }) => `Придёт в сводке в ${v.time} UTC вместе с остальной почтой за день.`,
    queuedNextDigest: 'Ждёт следующего письма со сводкой.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `Попытка ${v.n} из ${v.max} не удалась: ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `Автоматически попробуем снова в ${v.time} UTC, через ${v.in}.`,
    retryDueNow: 'Следующая автоматическая попытка — прямо сейчас.',
    keepTrying: 'Мы продолжим пробовать автоматически.',
    notDelivered: (v: { reason: string }) => `Не доставлено: ${v.reason}`,
    gaveUp: (v: { n: number }) => pl(v.n, { one: `Сдались после ${v.n} попытки.`, other: `Сдались после ${v.n} попыток.` }),
    noAutoRetry: 'Автоматически повторять не будем.',
    noResponse: 'нет ответа',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: ваше сообщение через форму «${v.form}»`,
    quoteIntro: (v: { date: string; who: string }) => `${v.date}, ${v.who} пишет:`,
  },

  actions: {
    starred: (v: { name: string }) => `В избранном: ${v.name}`,
    starRemoved: 'Убрано из избранного',
    starFailed: (v: { reason: string }) => `Не удалось добавить в избранное: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `Не удалось убрать из избранного: ${v.reason}`,
    heldNoSpam: 'Задержанные заявки нельзя переместить в спам. Если она не ваша, удалите её.',
    movedToSpam: (v: { days: number }) => `Перемещено в спам. Через ${days(v.days)} отправится в корзину.`,
    spamFailed: (v: { reason: string }) => `Не удалось переместить в спам: ${v.reason}`,
    heldNoRelease: 'Задержанные заявки остаются на месте до проверки. Её можно добавить в избранное или удалить.',
    rescued: 'Спасено. Заявка снова во входящих и ждёт доставки в ваши каналы.',
    notSpam: 'Не спам. Заявка снова во входящих.',
    moveFailed: (v: { reason: string }) => `Не удалось переместить: ${v.reason}`,
    markedRead: (v: { n: number }) => `Отмечено как прочитанные: ${submissions(v.n)}`,
    bulkFailed: (v: { reason: string }) => `Не получилось: ${v.reason}`,
    starredN: (v: { n: number }) => `Добавлено в избранное: ${submissions(v.n)}`,
    unstarredN: (v: { n: number }) => `Убрано из избранного: ${submissions(v.n)}`,
    heldStay: 'Задержанные заявки остаются на месте до проверки.',
    heldOnesStay: 'Задержанные остались на месте.',
    movedNToSpam: (v: { n: number }) => `Перемещено в спам: ${submissions(v.n)}.`,
    rescuedN: (v: { n: number }) => `Возвращено во входящие: ${submissions(v.n)}.`,
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `Возвращено во входящие: ${submissions(v.n)}. Поставлено в очередь на доставку: ${v.queued}.`,
    rescueCapped: (v: { max: number }) => `За раз доставляется не больше ${v.max}, остальные остаются недоставленными.`,
  },

  formStatus: {
    active: 'Активна',
    paused: 'На паузе',
    awaiting: 'Ждёт подтверждения',
    disabled: 'Отключена',
  },

  time: {
    /** Genitive short month names, as they follow a day: "14 сен". */
    months: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
    dayMonth: (v: { day: number; month: string }) => `${v.day} ${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} мин`,
    inHours: (v: { n: number }) => `${v.n} ч`,
    justNow: 'только что',
    minutesAgo: (v: { n: number }) => `${v.n} мин назад`,
    hoursAgo: (v: { n: number }) => `${v.n} ч назад`,
    yesterday: 'вчера',
    daysAgo: (v: { n: number }) =>
      pl(v.n, { one: `${v.n} день назад`, few: `${v.n} дня назад`, many: `${v.n} дней назад`, other: `${v.n} дня назад` }),
  },
};
