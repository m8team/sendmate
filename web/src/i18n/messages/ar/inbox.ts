import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ar');

/** "N submissions" as a subject (nominative): رسالتان، 5 رسائل، 11 رسالة. */
const submissions = (n: number) =>
  pl(n, { zero: `${n} رسالة`, one: 'رسالة واحدة', two: 'رسالتان', few: `${n} رسائل`, many: `${n} رسالة`, other: `${n} رسالة` });

/** The same after a preposition (genitive): رسالتين. */
const submissionsGen = (n: number) =>
  pl(n, { zero: `${n} رسالة`, one: 'رسالة واحدة', two: 'رسالتين', few: `${n} رسائل`, many: `${n} رسالة`, other: `${n} رسالة` });

/** "N days" after بعد (genitive). */
const days = (n: number) =>
  pl(n, { zero: `${n} يوم`, one: 'يوم واحد', two: 'يومين', few: `${n} أيام`, many: `${n} يومًا`, other: `${n} يوم` });

const tryHint = 'جرّب اسمًا أو بريدًا إلكترونيًا أو كلمة من الرسالة.';

export const inbox: AppMessages['inbox'] = {
  title: 'صندوق الوارد',
  pageTitle: (v: { name: string }) => `صندوق الوارد · ${v.name}`,
  crumbForms: 'النماذج',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'نسخ نقطة النهاية',
    endpointCopied: 'تم نسخ نقطة النهاية',
    settings: 'الإعدادات',
    export: 'تصدير',
  },

  exportMenu: {
    label: 'تصدير الرسائل',
    scopeDefault: 'يصدّر كل ما في المجلد الحالي',
    csvHint: 'لجداول البيانات',
    jsonHint: 'كل شيء، بما في ذلك سجل التسليم',
    scopeSearch: (v: { folder: string; query: string }) => `يصدّر ما في «${v.folder}» مما يطابق «${v.query}»`,
    scopeAll: (v: { folder: string }) => `يصدّر كل ما في «${v.folder}»`,
    scopeAllUnread: (v: { folder: string }) => `يصدّر كل ما في «${v.folder}» (المقروء منه وغير المقروء)`,
    packing: (v: { folder: string; format: string }) => `جارٍ تجهيز ${v.folder} بصيغة ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `جارٍ تجهيز ${v.folder} (نتائج البحث) بصيغة ${v.format}…`,
    nothing: 'لا شيء في هذا العرض لتصديره',
    exported: (v: { format: string }) => `تم التصدير بصيغة ${v.format}`,
    exportedN: (v: { n: number; format: string }) => `صُدِّرت ${submissions(v.n)} بصيغة ${v.format}`,
    failed: (v: { reason: string }) => `فشل التصدير: ${v.reason}`,
  },

  loader: {
    loading: 'جارٍ تحميل النموذج',
    notFoundCrumb: 'غير موجود',
    notFoundTitle: 'النموذج غير موجود',
    notFoundBody: 'إما أنه غير موجود أو يتبع حسابًا آخر. تحقق من الرابط، أو اختر أحد نماذجك.',
    allForms: 'كل النماذج',
    errorTitle: 'تعذّر فتح هذا النموذج',
  },

  folders: { inbox: 'صندوق الوارد', unread: 'غير المقروءة', starred: 'المميّزة بنجمة', spam: 'البريد العشوائي', held: 'المحتجزة', all: 'الكل' },
  foldersInline: {
    inbox: 'صندوق الوارد',
    unread: 'الرسائل غير المقروءة',
    starred: 'الرسائل المميّزة بنجمة',
    spam: 'البريد العشوائي',
    held: 'الرسائل المحتجزة',
    all: 'كل الرسائل',
  },
  filterLabel: 'تصفية الرسائل',

  list: {
    label: 'الرسائل',
    search: 'البحث في الرسائل',
    clearSearch: 'مسح البحث',
    count: (v: { n: number; more: boolean }) =>
      v.more
        ? `${v.n}+ عنصر`
        : pl(v.n, { zero: 'لا عناصر', one: 'عنصر واحد', two: 'عنصران', few: `${v.n} عناصر`, many: `${v.n} عنصرًا`, other: `${v.n} عنصر` }),
    countFound: (v: { n: number; more: boolean }) =>
      v.more
        ? `${v.n}+ نتيجة`
        : pl(v.n, { zero: 'لا نتائج', one: 'نتيجة واحدة', two: 'نتيجتان', few: `${v.n} نتائج`, many: `${v.n} نتيجة`, other: `${v.n} نتيجة` }),
    loading: 'جارٍ تحميل الرسائل',
    loadFailed: 'تعذّر تحميل الرسائل',
    loadOlder: 'تحميل الأقدم',
    loadOlderSubmissions: 'تحميل رسائل أقدم',
    backToInbox: 'العودة إلى صندوق الوارد',
    refreshFailed: (v: { reason: string }) => `تعذّر التحديث: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `تعذّر تحميل المزيد: ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `تعذّر فتح الرسالة المرتبطة: ${v.reason}`,
  },

  keys: { move: 'تنقّل', open: 'فتح', star: 'تمييز', select: 'تحديد', search: 'بحث' },

  empty: {
    noMatches: 'لا نتائج مطابقة',
    noMatchesBody: {
      inbox: (v: { query: string }) => `لا رسائل في صندوق الوارد تطابق «${v.query}». ${tryHint}`,
      unread: (v: { query: string }) => `لا رسائل غير مقروءة تطابق «${v.query}». ${tryHint}`,
      starred: (v: { query: string }) => `لا رسائل مميّزة بنجمة تطابق «${v.query}». ${tryHint}`,
      spam: (v: { query: string }) => `لا رسائل عشوائية تطابق «${v.query}». ${tryHint}`,
      held: (v: { query: string }) => `لا رسائل محتجزة تطابق «${v.query}». ${tryHint}`,
      all: (v: { query: string }) => `لا رسائل تطابق «${v.query}». ${tryHint}`,
    },
    unreadTitle: 'قرأت كل شيء',
    unreadBody: 'لا رسائل غير مقروءة.',
    starredTitle: 'لا رسائل مميّزة',
    starredBody: 'ميّز رسالة بنجمة (أو اضغط s) لتحتفظ بها هنا.',
    spamTitle: 'لا بريد عشوائي',
    spamBody: 'كل ما يلتقطه فحص البريد العشوائي يظهر هنا.',
    heldTitle: 'لا رسائل محتجزة',
    heldBody: 'الرسائل التي يحتجزها فحص التصيّد تظهر هنا للمراجعة.',
    inboxTitle: 'لا رسائل بعد',
    inboxBody: (v: { endpoint: string }) => `عندما يرسل أحدهم نموذجًا موجّهًا إلى ${v.endpoint}، ستظهر رسالته هنا.`,
    detailTitle: 'لم تُحدَّد أي رسالة',
    detailBody: 'اختر رسالة من القائمة لترى محتواها والوجهات التي سُلّمت إليها ونتيجة فحص البريد العشوائي.',
  },

  bulk: {
    deselectAll: 'إلغاء تحديد الكل',
    selectAll: (v: { n: number }) => `تحديد كل المعروض (${v.n})`,
    selected: (v: { n: number }) => `المحدَّد: ${v.n}`,
    read: 'مقروءة',
    star: 'تمييز',
    unstar: 'إزالة التمييز',
    spam: 'عشوائية',
    notSpam: 'ليست عشوائية',
  },

  row: {
    select: (v: { name: string }) => `تحديد الرسالة الواردة من ${v.name}`,
    star: (v: { name: string }) => `تمييز الرسالة الواردة من ${v.name} بنجمة`,
    unread: 'غير مقروءة.',
    noMessage: '(بلا نص)',
    hasAttachment: 'فيها مرفق',
    chipSpam: (v: { score: string }) => `عشوائية ${v.score}`,
    chipHeld: 'محتجزة',
    chipCaptcha: 'CAPTCHA',
    chipFailed: 'فشل التسليم',
    chipRetrying: 'إعادة المحاولة',
  },

  undo: {
    deletedOne: (v: { name: string }) => `حُذفت رسالة ${v.name}.`,
    deletedN: (v: { n: number }) => `حُذفت ${submissions(v.n)}.`,
    dismiss: 'تجاهل',
    failed: (v: { reason: string }) => `تعذّر الحذف: ${v.reason}`,
    restored: 'تمت الاستعادة',
    restoredN: (v: { n: number }) => `استُعيدت ${submissions(v.n)}`,
  },

  goLive: {
    title: 'أضف نموذجك إلى موقعك',
    body: 'لم تصلنا أي رسالة من موقعك بعد. أعطِ التعليمات لأداة الذكاء الاصطناعي التي تستخدمها أو لمن يبني موقعك، أو أضف كود HTML بنفسك. يختفي هذا التنبيه عند وصول رسالة من موقعك.',
    copyPrompt: 'نسخ تعليمات الذكاء الاصطناعي',
    promptCopied: 'تم نسخ التعليمات',
    copyHtml: 'نسخ HTML',
    htmlCopied: 'تم نسخ HTML',
  },

  banners: {
    spamWeek: (v: { n: number }) => `نُقلت ${submissions(v.n)} إلى البريد العشوائي هذا الأسبوع.`,
    reviewSpam: 'مراجعة البريد العشوائي',
    dismiss: 'تجاهل',
    underReview: 'هذا النموذج قيد المراجعة',
    someHeld: 'بعض الرسائل محتجزة',
    flagged: (v: { flag: string }) => `أُحيل إلى المراجعة (${v.flag})، لذا تُحتجز الرسائل الجديدة ولا تُسلَّم حتى تنتهي المراجعة.`,
    heldBody: 'يبدو أنها تجمع كلمات مرور أو بيانات بطاقات، لذا لم تُسلَّم.',
    reviewHeld: 'مراجعة المحتجزة',
    awaiting: (v: { email: string }) => `بانتظار تأكيد ${v.email}`,
    awaitingNoEmail: 'بانتظار تأكيد العنوان',
    awaitingBody: (v: { ago: string }) => `أرسلنا رسالة تأكيد ${v.ago}. وإلى أن يُنقر الرابط، تُحفظ الرسائل هنا دون أن تُسلَّم.`,
    disabledTitle: 'تم إيقاف هذا النموذج',
    disabledBody: 'لا يستقبل رسائل جديدة. الرسائل السابقة ما زالت هنا.',
    disabledBodyFlag: (v: { flag: string }) => `لا يستقبل رسائل جديدة (${v.flag}). الرسائل السابقة ما زالت هنا.`,
    resumedTitle: 'استُؤنف النموذج',
    pausedTitle: 'هذا النموذج متوقف مؤقتًا',
    resumedBody: 'عادت الرسائل الجديدة تصل. أما ما أُرسل أثناء الإيقاف فقد رُفض.',
    pausedBody: 'تُرفض الرسائل الجديدة (HTTP 423) ولا تُحفظ.',
    accepting: 'استقبال الرسائل',
    resume: 'استئناف النموذج',
    resumedToast: 'استُؤنف. عاد النموذج يستقبل البريد.',
    pausedToast: 'أُوقف مؤقتًا. ستُردّ الرسائل الجديدة إلى مُرسليها.',
    resumeFailed: (v: { reason: string }) => `تعذّر استئناف النموذج: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `تعذّر إيقاف النموذج مؤقتًا: ${v.reason}`,
  },

  detail: {
    label: 'تفاصيل الرسالة',
    newer: 'رسالة أحدث',
    older: 'رسالة أقدم',
    message: 'الرسالة',
    delivery: 'التسليم',
    spamCheck: 'فحص البريد العشوائي',
    details: 'التفاصيل',
    reply: 'رد',
    star: 'تمييز',
    starred: 'مميّزة',
    notSpam: 'ليست عشوائية',
    markAsSpam: 'تصنيف كعشوائية',
    spamShort: 'عشوائية',
    copyJson: 'نسخ JSON',
    copyAsJson: 'نسخ بصيغة JSON',
    copiedAsJson: 'تم النسخ بصيغة JSON',
    noReplyHeld: 'محتواها مخفي ما دامت محتجزة، فلا يوجد من ترد عليه.',
    noReplyNoEmail: 'لا تحتوي هذه الرسالة على حقل بريد إلكتروني، فلا يوجد من ترد عليه.',
    leftBlank: 'تُرك فارغًا',
    filesLabel: 'الملفات المرفقة',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · الحقل «${v.field}»`,
    fileTypeUnknown: 'ملف',
    filesDropped: (v: { names: string }) => `ملفات لم تُحفظ: ${v.names}`,
  },

  notice: {
    heldTitle: 'محتجزة للمراجعة',
    heldBody: 'يبدو أنها تجمع كلمات مرور أو بيانات بطاقات، لذا لم تُسلَّم وأُخفي محتواها. لا يمكن الإفراج عن الرسائل المحتجزة.',
    spamTitle: 'صُنّفت كبريد عشوائي',
    spamBody: (v: { days: number }) => `لم تُسلَّم، وستُحذف بعد ${days(v.days)}.`,
    notSpamMove: 'ليست عشوائية، إعادتها إلى الوارد',
    notSpamDeliver: 'ليست عشوائية، تسليمها',
    captchaTitle: 'بانتظار اختبار CAPTCHA',
    captchaBody: 'طُلب من الزائر اجتياز اختبار CAPTCHA، وستُسلَّم الرسالة عندما يجتازه.',
  },

  meta: {
    country: 'البلد',
    browser: 'المتصفح',
    referrer: 'الصفحة المُحيلة',
    unknown: 'غير معروف',
    direct: 'لا يوجد (مباشر)',
    ip: 'عنوان IP',
    ipNotStored: 'غير محفوظ (مُجزَّأ)',
    reference: 'المرجع',
    id: 'المعرّف',
  },

  gauge: {
    axisHuman: '0 · إنسان',
    axisSpam: (v: { line: string }) => `عشوائية من ${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `درجة البريد العشوائي ${v.score} من 1. كل ما يبلغ ${v.line} فأكثر يُعدّ عشوائيًا. الحكم: ${v.verdict}.`,
  },

  verdict: {
    held: 'محتجزة للمراجعة',
    captcha: 'بانتظار اختبار CAPTCHA',
    spam: 'بريد عشوائي',
    markedByYou: 'صنّفتها أنت كعشوائية',
    letThrough: 'مريبة، لكنك سمحت بمرورها',
    suspicious: 'مريبة قليلًا',
    probablyFine: 'سليمة على الأرجح',
    human: 'تبدو من إنسان',
  },

  sender: {
    held: 'محتجزة للمراجعة',
    anonymous: 'مجهول',
  },
  previewHeld: (v: { fields: string }) => `الحقول: ${v.fields}`,

  channels: { channel: 'قناة', email: 'البريد الإلكتروني', webhook: 'Webhook' },

  status: {
    spam: 'عشوائية',
    held: 'محتجزة',
    captcha: 'بانتظار CAPTCHA',
    inboxOnly: 'في الوارد فقط',
    partlyDelivered: 'سُلّمت جزئيًا',
    notDelivered: 'لم تُسلَّم',
    retrying: 'إعادة المحاولة',
    queuedDigest: 'بانتظار الملخص',
    delivered: 'سُلّمت',
  },

  journey: {
    stoppedSpam: 'لم تُسلَّم: صُنّفت كبريد عشوائي.',
    stoppedHeld: 'لا تُسلَّم ما دامت محتجزة.',
    stoppedCaptcha: 'تُسلَّم بعد أن يجتاز الزائر اختبار CAPTCHA.',
    setUpChannel: 'إعداد قناة',
    trying: 'جارٍ المحاولة…',
    retryAll: (v: { n: number }) => `إعادة محاولة الكل (${v.n})`,
    retryNow: 'إعادة المحاولة الآن',
    retryFailed: (v: { reason: string }) => `تعذّرت إعادة المحاولة: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, {
        one: 'أعدنا المحاولة. ما زالت عملية تسليم واحدة فاشلة.',
        two: 'أعدنا المحاولة. ما زالت عمليتا تسليم فاشلتين.',
        few: `أعدنا المحاولة. ما زالت ${v.n} عمليات تسليم فاشلة.`,
        other: `أعدنا المحاولة. ما زالت ${v.n} عملية تسليم فاشلة.`,
      }),
    retryAllWent: 'أعدنا المحاولة. وصل كل شيء.',

    received: 'استُلمت',
    saved: 'حُفظت',
    onHold: 'محتجزة',
    notSent: 'لم تُرسَل إلى أي وجهة',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `${v.country ? `من ${v.country}` : 'من مكان غير معروف'}، ${v.referrer ? `عبر ${v.referrer}` : 'بلا صفحة مُحيلة'}.`,
    confirmFirst: 'لا يُرسَل شيء حتى يتم تأكيد العنوان.',
    noChannels: 'لا توجد قنوات مُعدّة، لذا حُفظت هنا فقط.',

    tagHeld: 'محتجزة',
    tagCaptcha: 'CAPTCHA',
    tagSpam: 'عشوائية',
    tagLetThrough: 'سُمح بمرورها',
    tagPassed: 'اجتازت',
    checkHeld: (v: { score: string }) => `الدرجة ${v.score}. احتُجزت للمراجعة، فتوقفت هنا.`,
    checkCaptcha: (v: { score: string }) => `الدرجة ${v.score}. بدت مريبة قليلًا، لذا طُلب من الزائر اجتياز اختبار CAPTCHA سريع أولًا.`,
    checkSpamOver: (v: { score: string; line: string }) => `الدرجة ${v.score}، فوق حد ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `الدرجة ${v.score}. صنّفتها أنت كعشوائية.`,
    checkLetThrough: (v: { score: string }) => `الدرجة ${v.score}، فوق الحد، لكنك قلت إنها ليست عشوائية.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) =>
      `الدرجة ${v.score}. ${v.verdict}، لكنها دون حد البريد العشوائي ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `الدرجة ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `في مجلد البريد العشوائي. ستُحذف نهائيًا في حدود ${v.date} ما لم تنقذها.`,
    storedHeld: 'في مجلد المحتجزة، ولم تُرسَل إلى أي وجهة.',
    storedCaptcha: 'بانتظار أن يجتاز الزائر اختبار CAPTCHA. ستُسلَّم فور اجتيازه.',
    storedOk: 'حُفظت في صندوق الوارد هذا.',

    tagInDigest: 'في الملخص',
    tagDelivered: 'سُلّمت',
    tagDigest: 'الملخص',
    tagRetrying: 'إعادة المحاولة',
    tagFailed: 'فشلت',
    wentInDigest: (v: { date: string }) => `أُرسلت ضمن ملخص ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => `وصلت في المحاولة رقم ${v.n}.`,
    took: (v: { seconds: string }) => `استغرقت ${v.seconds} ث.`,
    delivered: 'سُلّمت.',
    due: (v: { time: string }) => `موعدها ${v.time} UTC`,
    nextDigest: 'الملخص التالي',
    next: (v: { time: string }) => `التالية ${v.time} UTC`,
    digestAt: (v: { time: string }) => `تصل ضمن الملخص الساعة ${v.time} UTC، مع بقية بريد اليوم.`,
    queuedNextDigest: 'بانتظار رسالة الملخص التالية.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `فشلت المحاولة ${v.n} من ${v.max}: ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `ستُعاد المحاولة تلقائيًا الساعة ${v.time} UTC، بعد ${v.in}.`,
    retryDueNow: 'حان موعد المحاولة التلقائية التالية.',
    keepTrying: 'سنواصل المحاولة تلقائيًا.',
    notDelivered: (v: { reason: string }) => `لم تُسلَّم: ${v.reason}`,
    gaveUp: (v: { n: number }) =>
      `توقفنا بعد ${pl(v.n, {
        zero: `${v.n} محاولة`,
        one: 'محاولة واحدة',
        two: 'محاولتين',
        few: `${v.n} محاولات`,
        many: `${v.n} محاولة`,
        other: `${v.n} محاولة`,
      })}.`,
    noAutoRetry: 'لن تُعاد المحاولة تلقائيًا.',
    noResponse: 'لا استجابة',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: رسالتك عبر ${v.form}`,
    quoteIntro: (v: { date: string; who: string }) => `في ${v.date}، كتب ${v.who}:`,
  },

  actions: {
    starred: (v: { name: string }) => `مُيّزت رسالة ${v.name} بنجمة`,
    starRemoved: 'أُزيلت النجمة',
    starFailed: (v: { reason: string }) => `تعذّر تمييزها بنجمة: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `تعذّرت إزالة النجمة: ${v.reason}`,
    heldNoSpam: 'لا يمكن نقل الرسائل المحتجزة إلى البريد العشوائي. احذفها إن لم تكن لك.',
    movedToSpam: (v: { days: number }) => `نُقلت إلى البريد العشوائي، وستُرمى في سلة المهملات بعد ${days(v.days)}.`,
    spamFailed: (v: { reason: string }) => `تعذّر نقلها إلى البريد العشوائي: ${v.reason}`,
    heldNoRelease: 'تبقى الرسائل المحتجزة في مكانها حتى تُراجَع. يمكنك تمييزها بنجمة أو حذفها.',
    rescued: 'أُنقذت. عادت إلى صندوق الوارد وأُدرجت للتسليم إلى قنواتك.',
    notSpam: 'ليست عشوائية. عادت إلى صندوق الوارد.',
    moveFailed: (v: { reason: string }) => `تعذّر نقلها: ${v.reason}`,
    markedRead: (v: { n: number }) => `عُلّمت ${submissions(v.n)} كمقروءة`,
    bulkFailed: (v: { reason: string }) => `لم تنجح العملية: ${v.reason}`,
    starredN: (v: { n: number }) => `مُيّزت ${submissions(v.n)} بنجمة`,
    unstarredN: (v: { n: number }) => `أُزيلت النجمة عن ${submissionsGen(v.n)}`,
    heldStay: 'تبقى الرسائل المحتجزة في مكانها حتى تُراجَع.',
    heldOnesStay: 'أما المحتجزة فتبقى في مكانها.',
    movedNToSpam: (v: { n: number }) => `نُقلت ${submissions(v.n)} إلى البريد العشوائي.`,
    rescuedN: (v: { n: number }) => `أُعيدت ${submissions(v.n)} إلى صندوق الوارد.`,
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `أُعيدت ${submissions(v.n)} إلى صندوق الوارد، وأُدرج منها للتسليم: ${v.queued}.`,
    rescueCapped: (v: { max: number }) => `لا يُسلَّم في كل دفعة سوى ${v.max}، لذا يبقى الباقي دون تسليم.`,
  },

  formStatus: {
    active: 'نشط',
    paused: 'متوقف مؤقتًا',
    awaiting: 'بانتظار التأكيد',
    disabled: 'معطّل',
  },

  time: {
    months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    dayMonth: (v: { day: number; month: string }) => `${v.day} ${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}، ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} د`,
    inHours: (v: { n: number }) => `${v.n} س`,
    justNow: 'قبل قليل',
    minutesAgo: (v: { n: number }) => `منذ ${v.n} د`,
    hoursAgo: (v: { n: number }) => `منذ ${v.n} س`,
    yesterday: 'أمس',
    daysAgo: (v: { n: number }) =>
      pl(v.n, { zero: `منذ ${v.n} يوم`, one: 'منذ يوم', two: 'منذ يومين', few: `منذ ${v.n} أيام`, many: `منذ ${v.n} يومًا`, other: `منذ ${v.n} يوم` }),
  },
};
