import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("ar");

/** "N messages" as a subject (nominative): رسالتان, 5 رسائل, 11 رسالة. */
const messages = (n: number) =>
  pl(n, { zero: `${n} رسالة`, one: "رسالة واحدة", two: "رسالتان", few: `${n} رسائل`, many: `${n} رسالة`, other: `${n} رسالة` });

/** "There are N messages waiting." */
const waiting = (n: number) =>
  pl(n, {
    zero: "لا توجد رسائل في الانتظار",
    one: "هناك رسالة واحدة في الانتظار",
    two: "هناك رسالتان في الانتظار",
    few: `هناك ${n} رسائل في الانتظار`,
    many: `هناك ${n} رسالة في الانتظار`,
    other: `هناك ${n} رسالة في الانتظار`,
  });

/** "N free messages" after "من أصل" (genitive). */
const freeMessages = (n: number) =>
  pl(n, {
    zero: `${n} رسالة مجانية`,
    one: "رسالة مجانية واحدة",
    two: "رسالتين مجانيتين",
    few: `${n} رسائل مجانية`,
    many: `${n} رسالة مجانية`,
    other: `${n} رسالة مجانية`,
  });

const newMessages = (n: number) =>
  pl(n, {
    zero: "لا رسائل جديدة",
    one: "رسالة جديدة واحدة",
    two: "رسالتان جديدتان",
    few: `${n} رسائل جديدة`,
    many: `${n} رسالة جديدة`,
    other: `${n} رسالة جديدة`,
  });

const on = (site: string | null) => (site ? ` على ${site}` : "");

export const ar: Messages = {
  languageName: "العربية",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "تغيير",
    notification: {
      subject: (v: { form: string }) => `رسالة جديدة: ${v.form}`,
      testPrefix: "[تجربة]",
      testTag: "تجربة",
      preheader: (v: { form: string }) => `وصلت رسالة جديدة عبر ${v.form}.`,
      heading: (v: { form: string }) => `وصلك بريد عبر ${v.form}.`,
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when} من ${v.site}` : v.when),
      message: "الرسالة",
      leftBlank: "تُرك فارغًا",
      noFields: "لم تُرسَل أي حقول.",
      attachments: "المرفقات",
      attachmentsNote: "تنتهي صلاحية روابط التنزيل بعد أسبوع، وتبقى الملفات في لوحة التحكم.",
      claim: (v: { email: string }) =>
        `هذا النموذج غير مرتبط بأي حساب بعد. عند تسجيل الدخول باستخدام ${v.email} ينتقل إلى حساب تُحفظ فيه كل رسائله، مع مجلد للبريد العشوائي وتنبيهات على Discord أو Slack إن أردت. وكل ذلك مجانًا.`,
      signIn: "تسجيل الدخول لعرضها",
      open: "فتح في sendm8",
      settings: "إعدادات الإشعارات",
      report: "الإبلاغ عن إساءة",
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `تأكيد استلام رسائل النموذج على ${v.site}` : "تأكيد استلام رسائل النموذج"),
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. يكفي التأكيد لاستلامها.`,
      tag: "بانتظارك",
      heading: "لديك بريد ينتظرك.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `أحد النماذج${on(v.site)} مُعَدّ لإرسال رسائله إلى ${v.email} عبر sendm8. ${waiting(v.waiting)}.`,
      scriptedHeading: "أُعِدّ نموذج من أجلك.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `أعدّ مساعد ذكاء اصطناعي أو سكربت إعداد نموذجًا${on(v.site)} من أجلك للتو، وأرسل رسالة تجريبية. يستخدم النموذج sendm8، الذي يرسل إليك بالبريد الإلكتروني ما يرسله الزوار عبره. أكّد، وستصل الرسائل من موقعك إلى ${v.email}.`,
      claimedSite: (v: { site: string }) => `يقول من أعدّ النموذج إنه مخصّص لـ ${v.site}. لم نتحقق من ذلك.`,
      button: "تأكيد واستلام الرسائل",
      notMe: "لستُ أنا",
      notExpecting: (v: { notMe: string }) =>
        `لم تكن تتوقع هذه الرسالة؟ افتح الرابط واختر «${v.notMe}». سنوقف النموذج ولن نراسلك بشأنه مرة أخرى.`,
      tip: (v: { endpoint: string }) => `نصيحة: لإخفاء عنوانك من مصدر الصفحة، استخدم ${v.endpoint} في خاصية action للنموذج بدلًا منه.`,
      footer: "تصلك هذه الرسالة مرة واحدة فقط، لأن رسالة أُرسلت عبر أحد النماذج حدّدت هذا العنوان مستلمًا. تنتهي صلاحية الرابط خلال 24 ساعة.",
      linkLabel: "التأكيد (أو إخبارنا بأن الأمر لا يعنيك)",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `ما زالت بانتظارك: ${messages(v.waiting)}${on(v.site)}`,
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. يكفي التأكيد لاستلامها. هذا هو التذكير الوحيد.`,
      tag: "تذكير",
      heading: "بريد نموذجك يتكدّس.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `في ${v.date} سألنا ما إذا كان ينبغي أن يستلم العنوان ${v.email} الرسائل الواردة من نموذج${on(v.site)}. لم يصلنا ردّ بعد، و${waiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) => `ليس لك؟ افتح الرابط واختر «${v.notMe}»، وسيتوقف النموذج نهائيًا.`,
      footer: "هذا هو التذكير الوحيد الذي سنرسله بشأن هذا النموذج. تنتهي صلاحية الرابط خلال 24 ساعة.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `بلغ نموذجك${on(v.site)} حدّه الشهري`
          : `استهلك نموذجك${on(v.site)} ${v.used} من أصل ${freeMessages(v.limit)}`,
      preheader: (v: { full: boolean }) =>
        v.full ? "تُرفض الرسائل الجديدة حاليًا. تسجيل الدخول يرفع الحد." : "سجّل الدخول لرفع الحد قبل أن ينفد.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "بلغ الحد" : `استُخدم ${v.used} من ${v.limit}`),
      heading: (v: { full: boolean }) => (v.full ? "بلغ نموذجك حدّه الشهري." : "نموذجك يلقى رواجًا."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `استهلك نموذج sendm8 الخاص بك${on(v.site)} كل رسائله المجانية لهذا الشهر وعددها ${v.limit}، لذا تُرفض الرسائل الجديدة حتى اليوم الأول من الشهر القادم، أو حتى تسجيل الدخول.`
          : `استهلك نموذج sendm8 الخاص بك${on(v.site)} ${v.used} من أصل ${freeMessages(v.limit)} يحصل عليها كل نموذج بلا حساب شهريًا. وعند بلوغ ${v.limit} تُرفض الرسائل الجديدة.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `تسجيل الدخول باستخدام ${v.email} مجاني ويستغرق دقيقة (عبر Google أو GitHub)، ويرفع الحد إلى ${v.accountLimit} رسالة شهريًا. سينتقل نموذجك إلى لوحة تحكم تضم كل رسائله مع البحث والتصدير بصيغة CSV، ويمكنه أيضًا الإرسال إلى Discord أو Slack أو Telegram أو webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        `بدون حساب، لا يُرسَل يوميًا سوى ${pl(v.perDay, {
          zero: `${v.perDay} رسالة فورية`,
          one: "رسالة فورية واحدة",
          two: "رسالتين فوريتين",
          few: `${v.perDay} رسائل فورية`,
          many: `${v.perDay} رسالة فورية`,
          other: `${v.perDay} رسالة فورية`,
        })}، ويصل الباقي في ملخص واحد عند الساعة ${v.hour}.`,
      button: "تسجيل الدخول ورفع الحد",
      otherAddress: "يتعذّر عليك تسجيل الدخول بهذا العنوان؟ سجّل الدخول بعنوان آخر، ثم أضِفه من قسم «Email & BYOK». وبعد التحقق منه ينتقل النموذج إلى حسابك.",
      footer: "نرسل هذه الرسالة مرتين على الأكثر لكل نموذج في الشهر: مرة عند الاقتراب من الحد، ومرة عند بلوغه.",
    },
    spam: {
      subject: (v: { total: number }) => `نُقلت ${messages(v.total)} إلى مجلد البريد العشوائي`,
      headline: (v: { total: number }) => `نُقلت ${messages(v.total)} إلى البريد العشوائي هذا الأسبوع.`,
      keptOut: (v: { total: number }) =>
        pl(v.total, { two: "أبعدناهما عن صندوق الوارد لديك.", other: "أبعدناها عن صندوق الوارد لديك." }),
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${pl(v.total, { one: "بدت واضحة تمامًا", two: "بدت كلتاهما واضحة تمامًا", other: "بدت كلها واضحة تمامًا" })}، لكن عوامل التصفية قد تخطئ.`
          : v.borderline === 1
            ? `${pl(v.total, { one: "كانت ملتبسة", two: "كانت إحداهما ملتبسة", other: "كانت إحداها ملتبسة" })}، لذا تستحق نظرة سريعة.`
            : v.borderline === v.total
              ? pl(v.total, { two: "كانت كلتاهما ملتبسة، لذا تستحقان نظرة سريعة.", other: "كانت كلها ملتبسة، لذا تستحق نظرة سريعة." })
              : pl(v.borderline, {
                two: "كانت اثنتان منها ملتبستين، لذا تستحقان نظرة سريعة.",
                other: `كانت ${v.borderline} منها ملتبسة، لذا تستحق نظرة سريعة.`,
              }),
      inSpam: (v: { n: number }) => `${v.n} في البريد العشوائي`,
      closeCalls: (v: { n: number }) =>
        pl(v.n, {
          zero: `${v.n} حالة ملتبسة`,
          one: "حالة ملتبسة واحدة",
          two: "حالتان ملتبستان",
          few: `${v.n} حالات ملتبسة`,
          many: `${v.n} حالة ملتبسة`,
          other: `${v.n} حالة ملتبسة`,
        }),
      reviewFolder: "مراجعة مجلد البريد العشوائي لهذا النموذج",
      reviewButton: "مراجعة البريد العشوائي",
      unclaimed: (v: { total: number }) =>
        `سجّل الدخول بعنوان البريد هذا ${pl(v.total, { two: "لعرضهما", other: "لعرضها" })} وإعادة أي رسالة حقيقية إلى صندوق الوارد.`,
      signInButton: "تسجيل الدخول للمراجعة",
      footer: (v: { days: number }) =>
        `تصلك هذه الرسالة مرة في الأسبوع على الأكثر، وفقط عندما يصل شيء إلى البريد العشوائي. تُحفظ الرسائل العشوائية لمدة ${pl(v.days, {
          zero: `${v.days} يوم`,
          one: "يوم واحد",
          two: "يومين",
          few: `${v.days} أيام`,
          many: `${v.days} يومًا`,
          other: `${v.days} يوم`,
        })} ثم تُحذف.`,
    },
    digest: {
      subject: (v: { total: number }) => `ملخصك من sendm8: ${newMessages(v.total)}`,
      preheader: (v: { total: number }) => `${newMessages(v.total)} اليوم.`,
      heading: (v: { total: number }) => `${newMessages(v.total)}.`,
      intro: "إليك ما وصل منذ ملخصك الأخير.",
      more: (v: { n: number }) => `…و${v.n} غيرها في لوحة التحكم.`,
      noFields: "(لا حقول)",
      footer: "أتريدها فور وصولها؟ أضف مفتاح Resend الخاص بك لتصلك الرسائل فورًا بلا حدود.",
      settings: "إعدادات البريد الإلكتروني",
    },
  },

  page: {
    languagePage: {
      title: "لغة الرسائل",
      heading: "بأي لغة نكتب إليك؟",
      lead: (v: { email: string }) => `اختر لغة الرسائل التي يرسلها sendm8 إلى ${v.email} بشأن النماذج غير المرتبطة بحساب بعد.`,
      saved: "تم الحفظ. سنكتب إليك بهذه اللغة من الآن فصاعدًا.",
      none: "لا يوجد ما يمكن تغييره هنا: نماذج هذا العنوان أصبحت مرتبطة بحساب، ورسائل الحسابات متاحة بالإنجليزية فقط حاليًا.",
    },
    poweredBy: (v: { sendm8: string }) => `بدعم من ${v.sendm8}`,
    language: "اللغة",
    back: (v: { host: string }) => `العودة إلى ${v.host}`,
    goBack: "رجوع",
    expired: {
      title: "انتهت صلاحية الرابط",
      heading: "فات أوان هذا الرابط.",
      body: "روابط التأكيد صالحة لمدة 24 ساعة ولمرة واحدة فقط. سيُرسَل رابط جديد مع الرسالة التالية.",
    },
    confirm: {
      title: "تأكيد استلام رسائل النموذج",
      heading: "هل نرسلها إليك؟",
      lead: (v: { email: string }) => `يريد نموذج على أحد المواقع إرسال رسائله إلى ${v.email}.`,
      yes: "نعم، أرسلوها إليّ",
      no: "لستُ أنا، أوقفوه",
    },
    declined: {
      title: "تم الإيقاف",
      heading: "تم. أُوقف النموذج.",
      body: (v: { email: string }) =>
        `لم يعد بإمكان هذا النموذج إرسال أي شيء إلى ${v.email}، ولن نراسلك بشأنه مرة أخرى. وحُذفت الرسائل التي كانت في الانتظار.`,
    },
    confirmed: {
      title: "تم التأكيد",
      heading: "تمام. البريد في طريقه إليك.",
      body: (v: { email: string }) => `ستصل الرسائل من الآن إلى ${v.email}، بدءًا بأي رسائل كانت في الانتظار.`,
      pitch:
        "عند تسجيل الدخول بهذا البريد ينتقل النموذج إلى حساب: كل الرسائل محفوظة في مكان واحد، ومجلد للبريد العشوائي يمكنك مراجعته، وتنبيهات على Discord أو Slack أو Telegram إن أردت. الخدمة مجانية، ويكفي نقرة واحدة عبر Google أو GitHub.",
      signIn: "تسجيل الدخول لعرض رسائلك",
    },
    challenge: {
      title: "تحقق سريع",
      heading: "تحقق سريع.",
      lead: (v: { form: string }) => `رسالتك إلى ${v.form} جاهزة للإرسال. علينا فقط التأكد من أنك إنسان.`,
      noScript: "يتطلب هذا التحقق JavaScript. يُرجى تفعيله ثم إعادة تحميل الصفحة.",
      send: "إرسال رسالتي",
      tooMany: "محاولات كثيرة جدًا. يُرجى الانتظار دقيقة ثم المحاولة مرة أخرى.",
      unavailable: "تعذّر إجراء التحقق الآن. يُرجى المحاولة مرة أخرى.",
      failed: "لم يتم اجتياز التحقق. يُرجى المحاولة مرة أخرى.",
      expiredTitle: "انتهت صلاحية الرابط",
      expiredHeading: "انتهت صلاحية هذا التحقق.",
      expiredBody: "يُرجى العودة إلى النموذج وإرسال رسالتك من جديد.",
    },
    ownForm: {
      title: "رسائل مزعجة عبر نموذجك؟",
      heading: "هل تصلك رسائل مزعجة عبر نموذجك؟",
      lead: "جاء هذا الرابط في بريد من sendm8 عن رسالة أُرسلت عبر نموذجك. الإبلاغ عن إساءة يُبلغ عن النموذج نفسه، لا عن الشخص الذي ملأه، لذا لن يوقف الرسائل المزعجة.",
      fix: "سجّل الدخول بالعنوان الذي تصله هذه الرسائل. التسجيل مجاني، وستجد نموذجك هناك مع مجلد للبريد العشوائي: انقل الرسائل المزعجة إليه وسنتعرّف على هذا المرسِل أسرع في المرة القادمة. ويمكنك أيضًا تحويل هذه الرسائل إلى ملخص يومي، أو إيقافها.",
      signIn: "سجّل الدخول وعالج الأمر",
      misused: "هل يُستخدم النموذج نفسه للتصيّد أو الاحتيال أو أي إساءة أخرى؟",
      report: "الإبلاغ عن النموذج",
    },
    error: {
      title: "لم تُرسَل الرسالة",
      heading: "لم يتم الإرسال.",
      slowDown: "مهلًا لحظة.",
    },
  },

  visitor: {
    rate_limited: "مهلًا! محاولات إرسال كثيرة جدًا. يُرجى المحاولة بعد دقيقة.",
    form_not_found: "هذا النموذج غير موجود. يُرجى التحقق من عنوان action للنموذج.",
    form_disabled: "تم تعطيل هذا النموذج.",
    form_paused: "لا يستقبل هذا النموذج رسائل حاليًا.",
    origin_not_allowed: "لا يقبل هذا النموذج رسائل من هذا الموقع.",
    blocked: "تم حظر هذه الرسالة.",
    site_blocked: "تم حظر الرسائل المرسلة من هذا الموقع.",
    new_endpoints_paused: "تم إيقاف نقاط استقبال البريد الجديدة مؤقتًا، لذا لم تُرسل هذه الرسالة. يُرجى المحاولة لاحقًا.",
    quota_exceeded: "بلغ هذا النموذج حدّه الشهري من الرسائل.",
    captcha_unavailable: "تعذّر إجراء اختبار CAPTCHA الآن. يُرجى المحاولة مرة أخرى.",
    captcha_failed: "يُرجى إكمال اختبار CAPTCHA ثم المحاولة مرة أخرى.",
    too_many_new_forms: "عدد كبير جدًا من النماذج الجديدة حاليًا. يُرجى المحاولة غدًا.",
    tor_not_allowed: "لا يقبل هذا النموذج الإرسال عبر Tor. يُرجى الإرسال مرة أخرى بدون Tor.",
    unconfirmed_forms_waiting: "لدى عنوان البريد الإلكتروني هذا نماذج جديدة بانتظار التأكيد. أكّدها عبر الروابط في الرسائل التي أرسلناها إليه (تحقّق من مجلد الرسائل غير المرغوب فيها)، أو سجّل الدخول إلى sendm8 بهذا العنوان، ثم حاول مرة أخرى.",
    new_forms_paused: "أُنشئ عدد كبير جدًا من النماذج الجديدة على sendm8 خلال الساعة الأخيرة، لذا أُوقف إنشاء نماذج جديدة مؤقتًا. حاول مرة أخرى بعد ساعة، أو سجّل الدخول إلى sendm8 لإنشاء نموذج الآن.",
    inbox_declined: "طلب صاحب عنوان البريد الإلكتروني هذا ألا نرسل إليه رسائل النماذج. إن كنت أنت، فسجّل الدخول إلى sendm8 بهذا العنوان لإعداد النماذج.",
    internal_error: "حدث خطأ من جهتنا. يُرجى المحاولة مرة أخرى.",
    invalid_email: "يُرجى إدخال عنوان بريد إلكتروني صالح.",
    payload_too_large: (v: { size: string }) => `الحد الأقصى لحجم الرسالة ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `الحقل «${v.field}» طويل جدًا (الحد الأقصى ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `الملف «${v.file}» كبير جدًا. الحد الأقصى لحجم الملف ${v.size}.`,
    too_many_files: (v: { n: number }) =>
      `لا يمكن إرفاق أكثر من ${pl(v.n, {
        zero: `${v.n} ملف`,
        one: "ملف واحد",
        two: "ملفين",
        few: `${v.n} ملفات`,
        many: `${v.n} ملفًا`,
        other: `${v.n} ملف`,
      })} بالرسالة.`,
  },

  thanks: {
    language: "اللغة",
    title: "شكرًا",
    titleNamed: "شكرًا · {name}",
    sent: "تم إرسال الرسالة",
    headingStrong: "شكرًا.",
    heading: "رسالتك في طريقها.",
    body: "وصلت إلى القائمين على الموقع. وإذا لزم التواصل معك، فستُستخدم البيانات التي قدّمتها.",
    bodyNamed: "وصلت إلى {name}. وإذا لزم التواصل معك، فستُستخدم البيانات التي قدّمتها.",
    pending: "رسالتك محفوظة بأمان. هذا النموذج جديد، لذا ستُسلَّم فور أن يؤكد القائم على الموقع عنوان بريده الإلكتروني.",
    back: "رجوع",
    backTo: "العودة إلى {host}",
    received: "وقت الاستلام: {time}",
    justNow: "الآن",
    ref: "المرجع",
    poweredBy: "بدعم من {sendm8}",
    report: "الإبلاغ عن إساءة",
  },
};
