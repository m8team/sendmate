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

/** "N people have signed up", verb first. */
const signedUp = (n: number) =>
  pl(n, {
    zero: "لم يسجّل أحد",
    one: "سجّل شخص واحد",
    two: "سجّل شخصان",
    few: `سجّل ${n} أشخاص`,
    many: `سجّل ${n} شخصًا`,
    other: `سجّل ${n} شخص`,
  });

const newSignUps = (n: number) =>
  pl(n, {
    zero: "لا تسجيلات جديدة",
    one: "تسجيل جديد واحد",
    two: "تسجيلان جديدان",
    few: `${n} تسجيلات جديدة`,
    many: `${n} تسجيلًا جديدًا`,
    other: `${n} تسجيل جديد`,
  });

/** "N sign-ups" as a subject (nominative). */
const signUps = (n: number) =>
  pl(n, {
    zero: `${n} تسجيل`,
    one: "تسجيل واحد",
    two: "تسجيلان",
    few: `${n} تسجيلات`,
    many: `${n} تسجيلًا`,
    other: `${n} تسجيل`,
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
      markSpam: "ضعها في البريد العشوائي",
      stopForm: "أوقف رسائل هذا النموذج",
      inviteHeading: "يبدو أن الزوار وجدوا نموذجك.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `سجّل الدخول مجانًا باستخدام ${v.email} (دقيقة واحدة عبر Google أو GitHub أو رمز يصلك بالبريد) لينتقل النموذج إلى حساب: ${v.accountLimit} رسالة شهريًا بدلًا من ${v.limit}، وصندوق وارد مع البحث والتصدير بصيغة CSV، ومجلد بريد عشوائي يمكنك مراجعته، وwebhooks أو تنبيهات على Discord أو Slack أو Telegram.`,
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
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `تأكيد قائمة التسجيل على ${v.site}` : "تأكيد قائمة التسجيل"),
      preheader: (v: { waiting: number }) => `${signedUp(v.waiting)} حتى الآن. أكّد أن القائمة لك.`,
      tag: "بانتظارك",
      heading: "هناك من يسجّل في قائمتك.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `يحتفظ sendm8 بقائمة نموذج تسجيل${on(v.site)} من أجل ${v.email}. ${signedUp(v.waiting)} حتى الآن.`,
      scriptedHeading: "أُعِدّت قائمة تسجيل من أجلك.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `أعدّ مساعد ذكاء اصطناعي أو سكربت إعداد قائمة تسجيل${on(v.site)} من أجلك، مثل قائمة انتظار أو خانة اشتراك في نشرة بريدية، وسجّل فيها عنوانًا تجريبيًا. يحتفظ sendm8 بالقائمة من أجل ${v.email} لتصديرها.`,
      claimedSite: (v: { site: string }) => `يقول من أعدّ القائمة إنها مخصّصة لـ ${v.site}. لم نتحقق من ذلك.`,
      button: "تأكيد القائمة",
      notExpecting: (v: { notMe: string }) =>
        `لم تكن تتوقع هذه الرسالة؟ افتح الرابط واختر «${v.notMe}». سنوقف القائمة ونحذف التسجيلات فيها، ولن نراسلك بشأنها مرة أخرى.`,
      noEmail: "لا يرسل sendm8 أي رسائل إلى المسجّلين في قائمتك. سجّل الدخول بهذا العنوان لترى من سجّل، وصدّر القائمة إلى أداة البريد الإلكتروني الخاصة بك.",
      footer: "تصلك هذه الرسالة مرة واحدة فقط، لأن نموذج تسجيل حدّد هذا العنوان مالكًا له. تنتهي صلاحية الرابط خلال 24 ساعة.",
    },
    listSummary: {
      subject: (v: { total: number }) => `قوائمك على sendm8: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} خلال آخر 24 ساعة.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "إليك كيف نمت قوائمك خلال آخر 24 ساعة.",
      growth: (v: { added: string; total: string }) => `جديدة: ${v.added}، الإجمالي: ${v.total}`,
      open: "فتح قوائمك",
      unclaimed: (v: { email: string }) => `سجّل الدخول باستخدام ${v.email} لترى من سجّل وتصدّر القائمة. الخدمة مجانية.`,
      signIn: "تسجيل الدخول لعرض قائمتك",
      noEmail: "لا يرسل sendm8 أي رسائل إلى المسجّلين في قائمتك: صدّرها وراسلهم من أداة البريد الإلكتروني الخاصة بك.",
      footer: "رسالة واحدة في اليوم، وفقط في الأيام التي يسجّل فيها أحد.",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "أوقف هذه الملخصات",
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
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `ما زالت بانتظارك: ${signUps(v.waiting)}${on(v.site)}`,
      preheader: (v: { waiting: number }) => `${signedUp(v.waiting)} حتى الآن. أكّد أن القائمة لك. هذا هو التذكير الوحيد.`,
      tag: "تذكير",
      heading: "قائمتك ما زالت بانتظارك.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `في ${v.date} سألنا ما إذا كانت قائمة تسجيل${on(v.site)} تخصّ ${v.email}. لم يصلنا ردّ بعد، و${signedUp(v.waiting)} حتى الآن.`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) =>
        `إلى أن تؤكدها، يبقى الحد الأقصى لعدد المسجّلين في القائمة ${v.limit}. بعد ذلك يُطلب من أي شخص آخر يحاول التسجيل أن يحاول لاحقًا.`,
      notYours: (v: { notMe: string }) => `ليست لك؟ افتح الرابط واختر «${v.notMe}». سنوقف القائمة ونحذف التسجيلات فيها.`,
      footer: "هذا هو التذكير الوحيد الذي سنرسله بشأن هذه القائمة. تنتهي صلاحية الرابط خلال 24 ساعة.",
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
        `تسجيل الدخول باستخدام ${v.email} مجاني ويستغرق دقيقة (عبر Google أو GitHub أو رمز يصلك بالبريد)، ويرفع الحد إلى ${v.accountLimit} رسالة شهريًا. سينتقل نموذجك إلى لوحة تحكم تضم كل رسائله مع البحث والتصدير بصيغة CSV، ويمكنه أيضًا الإرسال إلى Discord أو Slack أو Telegram أو webhook.`,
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
      otherAddress: "يتعذّر عليك تسجيل الدخول بهذا العنوان؟ سجّل الدخول بأي حساب، ثم أضِفه من «الإعدادات» ثم «عناوين البريد الإلكتروني». وبعد التحقق منه ينتقل النموذج إلى حسابك.",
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
      notSpam: "ليست بريدًا عشوائيًا",
      notSpamHint: "أقرب الحالات إلى الحدّ مذكورة أدناه. هل بينها رسالة حقيقية؟ رابط «ليست بريدًا عشوائيًا» ينقلها إلى صندوق الوارد ويرسلها إليك.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `اقترب ${v.form} من حدّه الشهري`,
      preheader: "عند بلوغ الحدّ تُرفض الإرسالات الجديدة حتى أول الشهر.",
      tag: "قريب من الحدّ",
      heading: "اقترب أحد النماذج من حدّه الشهري.",
      lead: (v: { limit: string }) => `يستقبل كل نموذج ${v.limit} من الإرسالات في الشهر الميلادي (UTC). حتى الآن هذا الشهر:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} من ${v.limit}`,
      atCap: "عند بلوغ الحدّ تُرفض الإرسالات الجديدة ولا توضع في قائمة انتظار: يرى الزوار رسالة خطأ تقول إن النموذج بلغ حدّه الشهري. يبدأ العدّ من جديد في أول الشهر.",
      fix: "البريد العشوائي يُحسب أيضًا. إذا كان روبوت يملأ أحد النماذج فسيظهر ذلك في مجلد البريد العشوائي الخاص به، ويمكن إيقافه بحقل فخّ (honeypot) أو اختبار captcha أو قائمة بالمواقع المسموح بها في إعدادات النموذج. وإذا كانت الرسائل حقيقية واحتجت إلى المزيد، يمكنك استضافة sendm8 بنفسك من دون هذا الحدّ.",
      button: "راجع مجلد البريد العشوائي",
      footer: "نرسل هذا مرة واحدة في الشهر على الأكثر.",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `مساحة ملفاتك في sendm8: مستخدم ${v.used} من ${v.limit}`,
      tag: "المساحة",
      heading: "مساحة ملفاتك تمتلئ.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `تشغل الملفات المرفوعة عبر نماذجك ${v.used} من مساحة حسابك البالغة ${v.limit}.`
          : `تشغل الملفات المرفوعة عبر نموذجك ${v.used} من المساحة البالغة ${v.limit} المتاحة لنموذج بلا حساب.`,
      atCap: "عندما تمتلئ تستمر الرسائل في الوصول، لكن الملفات المرسلة معها لا تُحفظ.",
      fixAccount: "حذف الرسائل التي لم تعد تحتاجها يحذف ملفاتها أيضًا ويحرّر المساحة.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `سجّل الدخول مجانًا بـ ${v.email} لتُحسب الملفات الجديدة من مساحة الحساب البالغة ${v.accountLimit}. ويمكنك هناك أيضًا حذف الرسائل القديمة لتحرير مساحة ملفاتها.`,
      buttonAccount: "افتح نماذجك",
      buttonUnclaimed: "تسجيل الدخول",
      footer: "نرسل هذا مرة واحدة في الشهر على الأكثر، ما دامت المساحة ممتلئة بأكثر من 80%.",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `امتلأت القائمة ${v.list}` : `أوشكت القائمة ${v.list} على الامتلاء`),
      preheader: (v: { full: boolean }): string => (v.full ? "تُرفض التسجيلات الجديدة حاليًا." : "عندما تمتلئ القائمة، تُرفض التسجيلات الجديدة."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "ممتلئة" : `${v.count} من ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "امتلأت قائمتك." : "أوشكت قائمتك على الامتلاء."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `بلغ عدد المسجّلين في القائمة ${v.list} ${v.limit}، وهو أقصى ما يمكنها استيعابه. تُرفض التسجيلات الجديدة حاليًا: يُقال لمن يحاول التسجيل إن القائمة ممتلئة.`
          : `عدد المسجّلين في القائمة ${v.list} الآن ${v.count}، ويمكنها استيعاب ${v.limit}. بعد ذلك تُرفض التسجيلات الجديدة: يُقال لمن يحاول التسجيل إن القائمة ممتلئة.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `سجّل الدخول مجانًا بـ ${v.email} لتنتقل القائمة إلى حساب، حيث يرتفع الحد الأقصى لعدد المسجّلين فيها إلى ${v.accountLimit}. ويمكنك هناك أن ترى من سجّل وتصدّر القائمة.`,
      fixAccount:
        "صدّر القائمة واحذف منها من لم يعد بحاجة إلى البقاء فيها، أو انقلها إلى أداة البريد الإلكتروني الخاصة بك. وإذا احتجت إلى قائمة أكبر، يمكنك استضافة sendm8 بنفسك من دون هذا الحدّ.",
      buttonUnclaimed: "تسجيل الدخول ورفع الحد",
      buttonAccount: "افتح قائمتك",
      footer: "نرسل هذا مرتين على الأكثر في الشهر لكل قائمة: مرة عندما تقترب من الامتلاء، ومرة عندما تمتلئ.",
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
      instantCap: (v: { perDay: number }) =>
        `لماذا ملخص؟ بلغتَ في يوم واحد الحدّ اليومي للرسائل الفورية من مُرسِل sendm8 المشترك (${v.perDay})، فانتظرت بقية الرسائل هذا البريد.`,
      instantCapFix: "مفتاح Resend الخاص بك يرفع هذا الحدّ (من «Email & BYOK» في لوحة التحكم). أما Discord وSlack وTelegram وwebhooks فلا حدّ لها أبدًا.",
      instantCapFixUnclaimed: "سجّل الدخول مجانًا لتضيف مفتاح Resend الخاص بك فيرتفع الحدّ، أو لتستقبل كل رسالة عبر Discord أو Slack أو Telegram أو webhook، ولا حدّ لها أبدًا.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} هو رمز تسجيل الدخول إلى sendm8`,
      preheader: (v: { minutes: number }) => `أدخله في صفحة تسجيل الدخول. يصلح مرة واحدة، لمدة ${pl(v.minutes, { one: "دقيقة واحدة", two: "دقيقتين", few: `${v.minutes} دقائق`, many: `${v.minutes} دقيقة`, other: `${v.minutes} دقيقة` })}.`,
      heading: "رمز تسجيل الدخول",
      lead: (v: { email: string }) => `أدخل هذا الرمز في صفحة تسجيل الدخول إلى sendm8 لتسجّل الدخول باسم ${v.email}.`,
      codeLabel: "رمز تسجيل الدخول",
      expires: (v: { minutes: number }) => `يصلح مرة واحدة، لمدة ${pl(v.minutes, { one: "دقيقة واحدة", two: "دقيقتين", few: `${v.minutes} دقائق`, many: `${v.minutes} دقيقة`, other: `${v.minutes} دقيقة` })}.`,
      notYou: "لم تطلبه؟ يمكنك تجاهل هذه الرسالة. لا أحد يستطيع تسجيل الدخول بدون الرمز، وتنتهي صلاحيته من تلقاء نفسه.",
      footer: "تصلك هذه الرسالة لأن أحدًا طلب تسجيل الدخول إلى sendm8 بهذا العنوان.",
    },
    signInAttached: {
      subject: "تسجيل الدخول إلى sendm8",
      preheader: "هذا العنوان جزء من حساب على sendm8، لذلك لا تصله رموز تسجيل الدخول.",
      heading: "سجّل الدخول بالطريقة المعتادة.",
      lead: (v: { email: string }) => `طلب أحدهم رمز تسجيل دخول إلى sendm8 للعنوان ${v.email}. هذا العنوان مرتبط بحساب على sendm8، لذلك لا نرسل إليه رموزًا.`,
      fix: "سجّل الدخول إلى ذلك الحساب بالطريقة التي تستخدمها عادةً. ستجد نماذجه هناك.",
      button: "الانتقال إلى تسجيل الدخول",
      notYou: "لم تطلب ذلك؟ يمكنك تجاهل هذه الرسالة. لم يتغيّر شيء.",
      footer: "تصلك هذه الرسالة لأن أحدًا طلب تسجيل الدخول إلى sendm8 بهذا العنوان.",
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
      resendBody: "تبقى روابط التأكيد صالحة لمدة 24 ساعة. يمكننا إرسال رابط جديد إلى العنوان نفسه.",
      resend: "أرسلوا لي رابطًا جديدًا",
      /** Instead of body, for a list's link. */
      listBody: "روابط التأكيد صالحة لمدة 24 ساعة ولمرة واحدة فقط. سيُرسَل رابط جديد مع التسجيل التالي.",
    },
    resend: {
      title: "أُرسل رابط جديد",
      heading: "تفقّد بريدك الوارد.",
      body: "أرسلنا رابط تأكيد جديدًا إلى العنوان نفسه، وهو صالح لمدة 24 ساعة. إن لم يصلك خلال بضع دقائق، فابحث في مجلد الرسائل غير المرغوب فيها.",
      failedTitle: "لم يُرسَل الرابط",
      failedHeading: "تعذّر علينا إرسال رابط جديد.",
      failedBody: "حاول مرة أخرى غدًا. أو سجّل الدخول إلى sendm8 بهذا العنوان: سينتقل النموذج إلى حسابك وستصلك الرسائل المنتظرة.",
      /** Instead of failedBody, for a list. */
      failedBodyList: "حاول مرة أخرى غدًا. أو سجّل الدخول إلى sendm8 بهذا العنوان: ستنتقل القائمة إلى حسابك مع كل من سجّل فيها.",
    },
    confirm: {
      title: "تأكيد استلام رسائل النموذج",
      heading: "هل نرسلها إليك؟",
      lead: (v: { email: string }) => `يريد نموذج على أحد المواقع إرسال رسائله إلى ${v.email}.`,
      yes: "نعم، أرسلوها إليّ",
      no: "لستُ أنا، أوقفوه",
    },
    confirmList: {
      title: "تأكيد قائمة التسجيل",
      heading: "هل هذه القائمة لك؟",
      lead: (v: { email: string }) => `يحتفظ نموذج تسجيل على أحد المواقع بقائمة المسجّلين فيه من أجل ${v.email}.`,
      yes: "نعم، إنها لي",
    },
    confirmedList: {
      heading: "تمام. قائمتك تعمل الآن.",
      body: (v: { email: string }) =>
        `أصبحت القائمة تابعة لـ ${v.email}. سيصلك ملخص قصير في الأيام التي يسجّل فيها أحد. ولا يرسل sendm8 أي رسائل إلى المسجّلين فيها.`,
      pitch:
        "سجّل الدخول بهذا البريد لترى من سجّل، وتحذف من يطلب ذلك، وتصدّر القائمة بصيغة CSV إلى أداة البريد الإلكتروني الخاصة بك. الخدمة مجانية: سجّل الدخول عبر Google أو GitHub أو برمز نرسله إلى هذا العنوان.",
      signIn: "تسجيل الدخول لعرض قائمتك",
    },
    declined: {
      title: "تم الإيقاف",
      heading: "تم. أُوقف.",
      body: (v: { email: string }) =>
        `لم يعد بإمكان هذا النموذج إرسال أي شيء إلى ${v.email}، ولن نراسلك بشأنه مرة أخرى. وحُذفت الرسائل التي كانت في الانتظار.`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) =>
        `أُوقفت قائمة التسجيل هذه: لم تعد تستقبل تسجيلات، ولن نراسل ${v.email} بشأنها مرة أخرى. وحُذفت التسجيلات التي جمعتها.`,
      mixedBody: (v: { email: string }) =>
        `أُوقفت هذه النماذج وقوائم التسجيل، ولن نراسل ${v.email} بشأنها مرة أخرى. وحُذفت الرسائل التي كانت في الانتظار والتسجيلات التي جمعتها القوائم.`,
    },
    unsubscribe: {
      title: "إلغاء الاشتراك",
      heading: "هل نتوقف عن إرسال رسائل النماذج إلى هذا العنوان؟",
      lead: (v: { email: string }) =>
        `سيتوقف sendm8 عن إرسال الرسائل التي تستقبلها نماذجك إلى ${v.email}. ستبقى محفوظة، ويمكنك إعادة تشغيل الرسائل من إعدادات النموذج بعد تسجيل الدخول.`,
      stop: "أوقف الرسائل",
      done: "تم. لن تصلك رسائل النماذج بعد الآن.",
      doneBody: (v: { email: string }) =>
        `لن يرسل sendm8 رسائل النماذج إلى ${v.email} بعد الآن. ستبقى محفوظة: سجّل الدخول بهذا العنوان لقراءتها أو لإعادة تشغيل الرسائل.`,
      stopForm: "هل نوقف هذا النموذج؟",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "هل نوقف هذه القائمة؟",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "هل نوقف الملخصات اليومية؟",
      lead: (v: { email: string }) =>
        `سيتوقف sendm8 عن إرسال العدد اليومي للمسجّلين في قائمتك إلى ${v.email}. سيظل بإمكان الناس التسجيل، وستحتفظ بهم القائمة. سجّل الدخول بهذا العنوان لإعادة تشغيل الملخصات.`,
      done: "تم. لن تصلك ملخصات يومية بعد الآن.",
      doneBody: (v: { email: string }) =>
        `لن يرسل sendm8 الملخصات اليومية إلى ${v.email} بعد الآن. سيظل بإمكان الناس التسجيل: سجّل الدخول بهذا العنوان لعرض القائمة أو لإعادة تشغيل الملخصات.`,
    },
    verdict: {
      title: "عشوائي أم لا",
      spamHeading: "هل تريد وضع هذه الرسالة في البريد العشوائي؟",
      spamLead: (v: { form: string }) => `ستنتقل إلى مجلد البريد العشوائي في ${v.form}، وسيزداد احتمال أن تذهب الرسالة التالية من المرسل نفسه إلى هذا النموذج إلى هناك أيضًا.`,
      spam: "ضعها في البريد العشوائي",
      notSpamHeading: "هل تريد نقل هذه الرسالة إلى صندوق الوارد؟",
      notSpamLead: (v: { form: string }) => `ستخرج من مجلد البريد العشوائي في ${v.form}، وسيقلّ احتمال حجز الرسالة التالية من المرسل نفسه.`,
      notSpam: "ليست بريدًا عشوائيًا",
      spamDone: "نُقلت إلى البريد العشوائي.",
      spamDoneBody: (v: { form: string }) => `أصبحت الآن في مجلد البريد العشوائي في ${v.form}.`,
      notSpamDone: "نُقلت إلى صندوق الوارد.",
      notSpamDoneBody: (v: { form: string }) => `أصبحت الآن في صندوق الوارد في ${v.form}.`,
      delivering: "نرسلها إليك الآن كما كان ينبغي أن تصل.",
      undo: "تراجع",
      stuckHeading: "لا يمكن نقل هذه الرسالة من هنا.",
      stuckBody: "إنها محتجزة للمراجعة، أو لم تعد في صندوق الوارد ولا في البريد العشوائي. سجّل الدخول لرؤيتها.",
      expired: "تبقى روابط تصنيف الرسائل صالحة لمدة شهر. سجّل الدخول لنقل الرسالة من لوحة التحكم.",
      signIn: "تسجيل الدخول",
    },
    formEmails: {
      title: "رسائل هذا النموذج",
      stopHeading: (v: { form: string }) => `هل نوقف رسائل ${v.form}؟`,
      stopLead: (v: { form: string; email: string }) => `سيتوقف sendm8 عن إرسال الرسائل التي يستقبلها ${v.form} إلى ${v.email}. ستبقى الرسائل محفوظة، وستستمر نماذجك الأخرى في مراسلتك، ويعيد هذا الرابط نفسه تشغيل الرسائل.`,
      stop: "أوقف رسائل هذا النموذج",
      offHeading: (v: { form: string }) => `رسائل ${v.form} متوقفة.`,
      offBody: (v: { email: string }) => `تبقى الرسائل الجديدة محفوظة، لكنها لا تُرسل بالبريد. سجّل الدخول بـ ${v.email} لقراءتها. غيّرت رأيك؟ أعد تشغيلها من هنا في أي وقت بالرابط نفسه.`,
      resume: "أعد تشغيل الرسائل",
      onHeading: (v: { form: string }) => `عادت رسائل ${v.form} إلى العمل.`,
      onBody: (v: { email: string }) => `ستُرسل الرسائل الجديدة إلى ${v.email} من جديد. أما التي وصلت أثناء الإيقاف فلم تُرسل: سجّل الدخول بهذا العنوان لقراءتها.`,
      signIn: "سجّل الدخول لقراءة الرسائل",
      claimedHeading: "أصبح هذا النموذج ضمن حساب الآن.",
      claimedBody: "شغّل رسائله أو أوقفها من إعدادات الإشعارات الخاصة بالنموذج بعد تسجيل الدخول.",
      settings: "افتح إعدادات الإشعارات",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "الملخصات اليومية لهذه القائمة",
      stopHeading: (v: { list: string }) => `هل نوقف الملخصات اليومية للقائمة ${v.list}؟`,
      stopLead: (v: { list: string; email: string }) =>
        `سيتوقف sendm8 عن إرسال العدد اليومي للمسجّلين في القائمة ${v.list} إلى ${v.email}. سيظل بإمكان الناس التسجيل وستحتفظ بهم القائمة، ويعيد هذا الرابط نفسه تشغيل الملخصات.`,
      stop: "أوقف هذه الملخصات",
      offHeading: (v: { list: string }) => `الملخصات اليومية للقائمة ${v.list} متوقفة.`,
      offBody: (v: { email: string }) =>
        `سيظل بإمكان الناس التسجيل وستحتفظ بهم القائمة. سجّل الدخول بـ ${v.email} لترى من سجّل. غيّرت رأيك؟ أعد تشغيل الملخصات من هنا في أي وقت بالرابط نفسه.`,
      resume: "أعد تشغيل الملخصات",
      onHeading: (v: { list: string }) => `عادت الملخصات اليومية للقائمة ${v.list} إلى العمل.`,
      onBody: (v: { email: string }) => `سيصل ملخص إلى ${v.email} من جديد في الأيام التي يسجّل فيها أحد.`,
      claimedHeading: "أصبحت هذه القائمة ضمن حساب الآن.",
      claimedBody: "شغّل ملخصها اليومي أو أوقفه من إعدادات القائمة بعد تسجيل الدخول.",
      dashboard: "افتح لوحة التحكم",
    },
    confirmed: {
      title: "تم التأكيد",
      heading: "تمام. البريد في طريقه إليك.",
      body: (v: { email: string }) => `ستصل الرسائل من الآن إلى ${v.email}، بدءًا بأي رسائل كانت في الانتظار.`,
      pitch:
        "عند تسجيل الدخول بهذا البريد ينتقل النموذج إلى حساب: كل الرسائل محفوظة في مكان واحد، ومجلد للبريد العشوائي يمكنك مراجعته، وتنبيهات على Discord أو Slack أو Telegram إن أردت. الخدمة مجانية: سجّل الدخول عبر Google أو GitHub أو برمز نرسله إلى هذا العنوان.",
      signIn: "تسجيل الدخول لعرض رسائلك",
    },
    openDashboard: {
      button: "افتح لوحة التحكم",
      note: (v: { email: string; minutes: number }) => `يسجّل دخولك باسم ${v.email} دون كلمة مرور. يعمل الزر لمدة ${pl(v.minutes, { one: "دقيقة واحدة", two: "دقيقتين", few: `${v.minutes} دقائق`, many: `${v.minutes} دقيقة`, other: `${v.minutes} دقيقة` })}.`,
      pitch: "يأتي نموذجك أيضًا مع لوحة تحكم مجانية: كل الرسائل محفوظة في مكان واحد، ومجلد للبريد العشوائي يمكنك مراجعته، وتنبيهات على Discord أو Slack أو Telegram إن أردت.",
      listPitch: "تأتي قائمتك أيضًا مع لوحة تحكم مجانية: اعرف من سجّل، واحذف من يطلب ذلك، وصدّر القائمة بصيغة CSV إلى أداة البريد الإلكتروني الخاصة بك.",
      signedInOther: (v: { email: string; current: string }) =>
        `أنت مسجّل الدخول باسم ${v.current}. لنقل نماذج ${v.email} وقوائمه إلى ذلك الحساب، أضِف العنوان من «الإعدادات» ثم «عناوين البريد الإلكتروني».`,
      attached: (v: { email: string }) => `${v.email} جزء من حساب على sendm8. سجّل الدخول إلى ذلك الحساب بالطريقة التي تستخدمها عادةً.`,
      title: "تسجيل الدخول",
      expiredHeading: "انتهت صلاحية هذا الزر.",
      expiredBody: "يعمل مرة واحدة فقط، لبضع دقائق بعد التأكيد. سجّل الدخول بطريقة أخرى: عبر GitHub أو Google أو برمز نرسله إلى بريدك.",
      attachedHeading: "سجّل الدخول بالطريقة المعتادة.",
      signedInHeading: "أنت مسجّل الدخول بحساب آخر.",
      signIn: "تسجيل الدخول",
    },
    heardFrom: {
      title: "كيف سمعت عن sendm8؟",
      oneTap: "اختياري، بنقرة واحدة.",
      choices: {
        search: "محرك بحث",
        ai_tool: "أداة ذكاء اصطناعي (ChatGPT وClaude وLovable وغيرها)",
        github: "GitHub",
        social: "وسائل التواصل الاجتماعي",
        friend: "صديق أو زميل",
        article: "تدوينة أو مقال",
        other: "مصدر آخر",
      },
      thanks: "شكرًا، هذا يفيدنا.",
      whichOne: "أيّها؟",
      optional: "(اختياري)",
      orTypeAnother: "أو اكتب غيره",
      anythingToAdd: "هل من إضافة؟",
      placeholderFriend: "من نشكر؟",
      placeholderAi: "أيّها؟",
      placeholderOther: "أي موقع أو منشور أو شخص؟",
      save: "حفظ",
      saved: "تم الحفظ",
      expiredHeading: "انتهت مدة هذا السؤال.",
      expiredBody: "يبقى مفتوحًا لبضع دقائق بعد التأكيد، ويقبل إجابة واحدة. ما أكدته يعمل في كل الأحوال.",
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
      /** Instead of title, for a sign-up to a list. */
      listTitle: "لم يُرسَل التسجيل",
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
    list_not_found: "قائمة التسجيل هذه غير موجودة. يُرجى التحقق من عنوان action للنموذج.",
    list_paused: "لا تستقبل هذه القائمة تسجيلات حاليًا.",
    list_full: "هذه القائمة ممتلئة ولا تستقبل تسجيلات جديدة.",
    list_waiting: "هذه القائمة جديدة، ولا يمكنها استقبال مزيد من التسجيلات حتى يؤكدها صاحبها. يُرجى المحاولة لاحقًا.",
    email_required: "يُرجى إدخال عنوان بريدك الإلكتروني.",
    disposable_email: (v: { domain: string }) => `يُرجى استخدام عنوان دائم: عناوين ${v.domain} مؤقتة.`,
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

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "مهلًا! محاولات تسجيل كثيرة جدًا. يُرجى المحاولة بعد دقيقة.",
    origin_not_allowed: "لا تقبل هذه القائمة تسجيلات من هذا الموقع.",
    blocked: "تم حظر هذا التسجيل.",
    site_blocked: "تم حظر التسجيلات المرسلة من هذا الموقع.",
    tor_not_allowed: "لا تقبل هذه القائمة التسجيل عبر Tor. يُرجى المحاولة مرة أخرى بدون Tor.",
    new_endpoints_paused: "تم إيقاف إنشاء القوائم الجديدة مؤقتًا، لذا لم يتم تسجيلك. يُرجى المحاولة لاحقًا.",
    too_many_new_forms: "عدد كبير جدًا من النماذج والقوائم الجديدة حاليًا، لذا لا يمكن لهذه القائمة الجديدة أن تبدأ بعد، ولم يتم تسجيلك. يُرجى المحاولة غدًا.",
    new_forms_paused:
      "أُنشئ عدد كبير جدًا من النماذج والقوائم الجديدة على sendm8 خلال الساعة الأخيرة، لذا أُوقف إنشاء الجديد منها مؤقتًا، ولم يتم تسجيلك. حاول مرة أخرى بعد ساعة، أو سجّل الدخول إلى sendm8 لإنشاء قائمة الآن.",
    unconfirmed_forms_waiting:
      "لدى عنوان البريد الإلكتروني هذا نماذج أو قوائم جديدة بانتظار التأكيد. أكّدها عبر الروابط في الرسائل التي أرسلناها إليه (تحقّق من مجلد الرسائل غير المرغوب فيها)، أو سجّل الدخول إلى sendm8 بهذا العنوان، ثم حاول مرة أخرى.",
    inbox_declined: "طلب صاحب عنوان البريد الإلكتروني هذا ألا نحتفظ بقوائم تسجيل من أجله. إن كنت أنت، فسجّل الدخول إلى sendm8 بهذا العنوان لإعداد قائمة.",
    payload_too_large: (v: { size: string }) => `الحد الأقصى لحجم التسجيل ${v.size}.`,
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
    pendingHeading: "رسالتك محفوظة.",
    pending: "هذا النموذج جديد، لذا ستُسلَّم رسالتك فور أن يؤكد القائم على الموقع عنوان بريده الإلكتروني.",
    listSent: "تم التسجيل",
    listHeading: "أنت الآن في القائمة.",
    listBody: "شكرًا على تسجيلك.",
    listBodyNamed: "شكرًا على تسجيلك لدى {name}.",
    listPosition: "ترتيبك في القائمة: {n}.",
    back: "رجوع",
    backTo: "العودة إلى {host}",
    received: "وقت الاستلام: {time}",
    justNow: "الآن",
    ref: "المرجع",
    poweredBy: "بدعم من {sendm8}",
    report: "الإبلاغ عن إساءة",
  },
};
