import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("ru");
/** "3 сообщения", nominative. */
const messages = (n: number) => pl(n, { one: `${n} сообщение`, few: `${n} сообщения`, many: `${n} сообщений`, other: `${n} сообщения` });
/** "3 сообщения ждут". */
const waiting = (n: number) =>
  pl(n, { one: `${n} сообщение ждёт`, few: `${n} сообщения ждут`, many: `${n} сообщений ждут`, other: `${n} сообщения ждут` });
/** "3 сообщения попали". */
const landed = (n: number) =>
  pl(n, { one: `${n} сообщение попало`, few: `${n} сообщения попали`, many: `${n} сообщений попали`, other: `${n} сообщения попали` });
/** "3 заявки", nominative. */
const submissions = (n: number) => pl(n, { one: `${n} заявка`, few: `${n} заявки`, many: `${n} заявок`, other: `${n} заявки` });
/** "3 новые заявки". */
const newSubmissions = (n: number) =>
  pl(n, { one: `${n} новая заявка`, few: `${n} новые заявки`, many: `${n} новых заявок`, other: `${n} новой заявки` });
/** "из 100 бесплатных заявок": genitive after a number. */
const ofFree = (n: number) => pl(n, { one: `${n} бесплатной заявки`, other: `${n} бесплатных заявок` });
const onSite = (site: string | null) => (site ? ` на сайте ${site}` : "");

export const ru: Messages = {
  languageName: "Русский",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Изменить",
    notification: {
      subject: (v: { form: string }) => `Новая заявка: ${v.form}`,
      testPrefix: "[Тест]",
      testTag: "Тест",
      preheader: (v: { form: string }) => `В форму «${v.form}» пришла новая заявка.`,
      heading: (v: { form: string }) => `В форме «${v.form}» новая почта.`,
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, с сайта ${v.site}` : v.when),
      message: "Сообщение",
      leftBlank: "Не заполнено",
      noFields: "Поля не переданы.",
      attachments: "Вложения",
      attachmentsNote: "Ссылки для скачивания действуют неделю. Сами файлы остаются в панели управления.",
      claim: (v: { email: string }) =>
        `Эта форма пока не привязана к аккаунту. Войдите с адресом ${v.email}, и она переедет в аккаунт со всеми сообщениями, папкой «Спам» и, если захотите, уведомлениями в Discord или Slack. Это бесплатно.`,
      signIn: "Войти и посмотреть",
      open: "Открыть в sendm8",
      settings: "Настройки уведомлений",
      report: "Пожаловаться",
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `Подтвердите получение заявок с сайта ${v.site}` : "Подтвердите получение заявок"),
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)} вас. Подтвердите адрес, чтобы получать заявки.`,
      tag: "Ждёт вас",
      heading: "Вас ждёт почта.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Форма${onSite(v.site)} настроена отправлять заявки на ${v.email} через sendm8. ${waiting(v.waiting)} доставки.`,
      button: "Подтвердить и доставить",
      notMe: "Это не я",
      notExpecting: (v: { notMe: string }) =>
        `Не ждали такого письма? Откройте ссылку и выберите «${v.notMe}». Мы остановим форму и больше никогда не напишем вам о ней.`,
      tip: (v: { endpoint: string }) => `Совет: чтобы ваш адрес не светился в коде страницы, укажите в action формы ${v.endpoint}.`,
      footer: "Это письмо приходит один раз: ваш адрес указали при отправке формы. Ссылка действует 24 часа.",
      linkLabel: "Подтвердить (или сообщить, что это не вы)",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Всё ещё ждут: ${messages(v.waiting)}${v.site ? ` с сайта ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)} доставки. Подтвердите адрес, чтобы получать заявки. Это единственное напоминание.`,
      tag: "Напоминание",
      heading: "Письма вашей формы копятся.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date} мы спросили, нужно ли пересылать на ${v.email} заявки с формы${onSite(v.site)}. Ответа так и не было, а ${waiting(v.waiting)} доставки.`,
      notYours: (v: { notMe: string }) => `Не ваше? Откройте ссылку и выберите «${v.notMe}» — и форма остановится навсегда.`,
      footer: "Других напоминаний об этой форме не будет. Ссылка действует 24 часа.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Ваша форма${onSite(v.site)} исчерпала месячный лимит`
          : `Ваша форма${onSite(v.site)} использовала ${v.used} из ${ofFree(v.limit)}`,
      preheader: (v: { full: boolean }) =>
        v.full ? "Новые заявки отклоняются. После входа лимит снимается." : "Войдите, чтобы снять лимит, пока он не исчерпан.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Лимит исчерпан" : `Использовано ${v.used} из ${v.limit}`),
      heading: (v: { full: boolean }) => (v.full ? "Ваша форма исчерпала месячный лимит." : "Ваша форма набирает популярность."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Ваша форма sendm8${onSite(v.site)} израсходовала весь бесплатный лимит на этот месяц — ${submissions(v.limit)}. Новые заявки отклоняются до 1-го числа или пока вы не войдёте.`
          : `Ваша форма sendm8${onSite(v.site)} использовала ${v.used} из ${ofFree(v.limit)}, которые форма без аккаунта получает каждый месяц. Когда счётчик дойдёт до ${v.limit}, новые заявки начнут отклоняться.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `Вход с адресом ${v.email} бесплатный, занимает минуту (через Google или GitHub) и поднимает лимит до ${v.accountLimit} в месяц. Форма переедет в панель управления со всеми заявками, поиском и экспортом в CSV, а ещё сможет отправлять их в Discord, Slack, Telegram или webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        `Без аккаунта в день отправляется не больше ${pl(v.perDay, { one: `${v.perDay} мгновенного письма`, other: `${v.perDay} мгновенных писем` })}. Остальные придут одной сводкой в ${v.hour}.`,
      button: "Войти и снять лимит",
      otherAddress:
        "Не получается войти с этим адресом? Войдите с другим, а потом добавьте этот в разделе Email & BYOK. Как только адрес будет подтверждён, форма переедет к вам.",
      footer: "Мы присылаем такое письмо не чаще двух раз в месяц для каждой формы: когда лимит близко и когда он исчерпан.",
    },
    spam: {
      subject: (v: { total: number }) => `${landed(v.total)} в папку «Спам»`,
      headline: (v: { total: number }) => `За эту неделю ${landed(v.total)} в спам.`,
      keptOut: (_v: { total: number }) => "Ваши входящие остались чистыми.",
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? "Всё выглядело однозначно, но и фильтры ошибаются."
          : v.borderline === 1
            ? v.total === 1
              ? "Случай был спорный, так что стоит быстро взглянуть."
              : "Одно было спорным, так что стоит быстро взглянуть."
            : `Спорных — ${v.borderline}, так что на них стоит быстро взглянуть.`,
      inSpam: (v: { n: number }) => `${v.n} в спаме`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: `${v.n} спорное`, few: `${v.n} спорных`, many: `${v.n} спорных`, other: `${v.n} спорного` }),
      reviewFolder: "Проверить папку «Спам» этой формы",
      reviewButton: "Проверить спам",
      unclaimed: (_v: { total: number }) => "Войдите с этим адресом, чтобы посмотреть письма и вернуть во входящие всё, что не спам.",
      signInButton: "Войти и проверить",
      footer: (v: { days: number }) =>
        `Это письмо приходит не чаще раза в неделю и только если что-то попало в спам. Спам хранится ${pl(v.days, { one: `${v.days} день`, few: `${v.days} дня`, many: `${v.days} дней`, other: `${v.days} дня` })}, потом удаляется.`,
    },
    digest: {
      subject: (v: { total: number }) => `Ваша сводка sendm8: ${newSubmissions(v.total)}`,
      preheader: (v: { total: number }) => `Сегодня: ${newSubmissions(v.total)}.`,
      heading: (v: { total: number }) => `${newSubmissions(v.total)}.`,
      intro: "Вот что пришло со времени прошлой сводки.",
      more: (v: { n: number }) => `…и ещё ${v.n} в панели управления.`,
      noFields: "(без полей)",
      footer: "Хотите получать их сразу? Добавьте свой ключ Resend — и мгновенных писем будет сколько угодно.",
      settings: "Настройки почты",
    },
  },

  page: {
    languagePage: {
      title: "Язык писем",
      heading: "На каком языке вам писать?",
      lead: (v: { email: string }) => `Выберите язык писем, которые sendm8 отправляет на ${v.email} о формах, ещё не привязанных к аккаунту.`,
      saved: "Сохранено. Теперь мы будем писать вам на этом языке.",
      none: "Здесь нечего менять: формы этого адреса уже в аккаунте, а письма аккаунта пока только на английском.",
    },
    poweredBy: (v: { sendm8: string }) => `Работает на ${v.sendm8}`,
    language: "Язык",
    back: (v: { host: string }) => `Вернуться на ${v.host}`,
    goBack: "Назад",
    expired: {
      title: "Ссылка устарела",
      heading: "Эта ссылка уже выдохлась.",
      body: "Ссылки для подтверждения действуют 24 часа и срабатывают один раз. Новую мы пришлём вместе со следующей заявкой.",
    },
    confirm: {
      title: "Подтверждение получения заявок",
      heading: "Доставлять их вам?",
      lead: (v: { email: string }) => `Форма на одном сайте хочет отправлять заявки на ${v.email}.`,
      yes: "Да, доставлять",
      no: "Это не я, остановить",
    },
    declined: {
      title: "Остановлено",
      heading: "Готово. Форма остановлена.",
      body: (v: { email: string }) =>
        `Эта форма больше ничего не сможет отправить на ${v.email}, и мы не будем вам о ней писать. Ожидавшие сообщения удалены.`,
    },
    confirmed: {
      title: "Подтверждено",
      heading: "Готово. Почта уже в пути.",
      body: (v: { email: string }) => `Теперь заявки будут приходить на ${v.email}, начиная с тех, что ждали.`,
      pitch:
        "Войдите с этим адресом, и форма переедет в аккаунт: все сообщения в одном месте, папка «Спам», которую можно проверить, и уведомления в Discord, Slack или Telegram, если захотите. Это бесплатно и делается в один клик через Google или GitHub.",
      signIn: "Войти и посмотреть сообщения",
    },
    challenge: {
      title: "Небольшая проверка",
      heading: "Небольшая проверка.",
      lead: (v: { form: string }) => `Ваше сообщение для «${v.form}» готово к отправке. Осталось убедиться, что вы человек.`,
      noScript: "Для проверки нужен JavaScript. Включите его и обновите страницу.",
      send: "Отправить сообщение",
      tooMany: "Слишком много попыток. Подождите минуту и попробуйте снова.",
      unavailable: "Сейчас не получилось провести проверку. Попробуйте ещё раз.",
      failed: "Проверка не пройдена. Попробуйте ещё раз.",
      expiredTitle: "Ссылка устарела",
      expiredHeading: "Время проверки истекло.",
      expiredBody: "Вернитесь к форме и отправьте сообщение ещё раз.",
    },
    error: {
      title: "Сообщение не отправлено",
      heading: "Отправить не получилось.",
      slowDown: "Не так быстро.",
    },
  },

  visitor: {
    rate_limited: "Ого, не так быстро. Слишком много отправок — попробуйте через минуту.",
    form_not_found: "Такой формы не существует. Проверьте URL в атрибуте action формы.",
    form_disabled: "Эта форма отключена.",
    form_paused: "Эта форма сейчас не принимает сообщения.",
    origin_not_allowed: "Эта форма не принимает сообщения с этого сайта.",
    blocked: "Отправка заблокирована.",
    quota_exceeded: "Эта форма исчерпала месячный лимит сообщений.",
    captcha_unavailable: "Сейчас не удалось проверить капчу. Попробуйте ещё раз.",
    captcha_failed: "Пройдите капчу и попробуйте снова.",
    too_many_new_forms: "Сейчас создаётся слишком много новых форм. Попробуйте завтра.",
    tor_not_allowed: "Эта форма не принимает отправки через Tor. Отправьте ещё раз без Tor.",
    unconfirmed_forms_waiting: "Для этого адреса уже есть новые формы, которые ждут подтверждения. Подтвердите их по ссылкам из писем, которые мы на него отправили (проверьте спам), или войдите в sendm8 с этим адресом, а затем попробуйте снова.",
    internal_error: "Что-то пошло не так на нашей стороне. Попробуйте ещё раз.",
    invalid_email: "Введите корректный адрес электронной почты.",
    payload_too_large: (v: { size: string }) => `Размер отправки — не больше ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `Поле «${v.field}» слишком длинное (максимум ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `Файл «${v.file}» слишком большой. Максимальный размер файла — ${v.size}.`,
    too_many_files: (v: { n: number }) => `Можно приложить не больше ${pl(v.n, { one: `${v.n} файла`, other: `${v.n} файлов` })}.`,
  },

  thanks: {
    language: "Язык",
    title: "Спасибо",
    titleNamed: "Спасибо · {name}",
    sent: "Сообщение отправлено",
    headingStrong: "Спасибо.",
    heading: "Ваше сообщение уже в пути.",
    body: "Мы передали его владельцу сайта. Если с вами захотят связаться, используют контакты, которые вы оставили.",
    bodyNamed: "Мы передали его получателю: {name}. Если с вами захотят связаться, используют контакты, которые вы оставили.",
    pending: "Оно надёжно сохранено. Форма новая, поэтому сообщение передадут, как только владелец сайта подтвердит свой адрес почты.",
    back: "Назад",
    backTo: "Вернуться на {host}",
    received: "Получено {time}",
    justNow: "только что",
    ref: "Номер",
    poweredBy: "Работает на {sendm8}",
    report: "Пожаловаться",
  },
};
