import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ar');

export const lists: AppMessages['lists'] = {
  newList: 'قائمة جديدة',

  rack: {
    title: 'القوائم',
    sub: 'تسجيلات قوائم الانتظار والنشرات البريدية. يحتفظ بها sendm8 ولا يرسل أبدًا أي رسائل إلى المسجّلين فيها.',
    label: 'قوائمك',
    colList: 'القائمة',
    colPeople: 'المسجّلون',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { zero: 'لا قوائم', one: 'قائمة واحدة', two: 'قائمتان', few: `${v.n} قوائم`, many: `${v.n} قائمة`, other: `${v.n} قائمة` })} · ${pl(v.people, { zero: 'لا أحد', one: 'شخص واحد', two: 'شخصان', few: `${v.count} أشخاص`, many: `${v.count} شخصًا`, other: `${v.count} شخص` })}`,
    loadFailed: 'تعذّر تحميل قوائمك',
    emptyTitle: 'لا توجد قوائم بعد',
    howItWorks: 'كيف تعمل القوائم',
  },

  create: {
    title: 'قائمة جديدة',
    sub: 'خانة تسجيل لقائمة انتظار أو نشرة بريدية. يسجّل الناس على موقعك، ويحتفظ sendm8 بالقائمة، ثم تصدّرها لتراسلهم من أداة البريد الإلكتروني الخاصة بك.',
    nameLabel: 'الاسم',
    namePlaceholder: 'قائمة انتظار الإطلاق',
    create: 'إنشاء القائمة',
    creating: 'جارٍ الإنشاء…',
  },

  page: {
    title: 'القائمة',
    pageTitle: (v: { name: string }) => `${v.name} · قائمة`,
    count: (v: { n: number; count: string }) =>
      pl(v.n, {
        zero: 'لا أحد في القائمة',
        one: 'شخص واحد في القائمة',
        two: 'شخصان في القائمة',
        few: `${v.count} أشخاص في القائمة`,
        many: `${v.count} شخصًا في القائمة`,
        other: `${v.count} شخص في القائمة`,
      }),
    exportCsv: 'تصدير CSV',
  },

  noEmail: {
    title: 'لا يرسل sendm8 أبدًا أي رسائل إلى المسجّلين في هذه القائمة',
    body: 'صدّرها لتراسلهم من أداة البريد الإلكتروني الخاصة بك، واحترم طلبات إلغاء الاشتراك هناك. وحين يطلب أحد إزالته، أزِله من هنا.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `أرسلنا رابطًا إلى ${v.address}. وإلى أن يُنقر، تُحفظ التسجيلات، لكن القائمة لا تستقبل إلا عددًا قليلًا منها.`,
    pausedTitle: 'التسجيل متوقف مؤقتًا',
    pausedBody: 'يُرفض من يحاول الانضمام. ولا يُزال أحد من القائمة.',
    openSettings: 'الاستئناف من الإعدادات',
    disabledTitle: 'تم إيقاف هذه القائمة',
    disabledBody: (v: { flag: string | null }) => `لا تستقبل تسجيلات${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'أضفها إلى موقعك',
    intro: 'وجّه خاصية <code>action</code> في نموذجك إلى نقطة النهاية هذه. يلزمها حقل <code>email</code>، ويُحفظ أيضًا حقل <code>name</code> وأي حقول أخرى.',
    endpoint: 'نقطة النهاية',
    snippetButton: 'انضم إلى قائمة الانتظار',
    snippetCopied: 'تم نسخ HTML',
    countNote: (v: { url: string }) => `لعرض عدد المسجّلين، اجلب <code>${v.url}</code>.`,
  },

  people: {
    title: 'المسجّلون',
    search: 'البحث بالعنوان',
    colEmail: 'البريد الإلكتروني',
    colName: 'الاسم',
    colSignedUp: 'تاريخ التسجيل',
    colSource: 'مكان التسجيل',
    colActions: 'إجراءات',
    consent: (v: { text: string }) => `وافق على: «${v.text}»`,
    loading: 'جارٍ تحميل المسجّلين في هذه القائمة',
    empty: 'لم يسجّل أحد بعد.',
    noMatches: (v: { q: string }) => `لا يوجد في القائمة عنوان يحتوي «${v.q}».`,
    loadFailed: 'تعذّر تحميل المسجّلين في هذه القائمة',
    loadMore: 'تحميل المزيد',
    removeLabel: (v: { email: string }) => `إزالة ${v.email}`,
    confirmRemove: (v: { email: string }) => `إزالة ${v.email} من القائمة؟ لا يمكن التراجع عن ذلك.`,
    removed: (v: { email: string }) => `أُزيل ${v.email}`,
    removeFailed: (v: { error: string }) => `تعذّرت الإزالة: ${v.error}`,
  },

  removeAddress: {
    title: 'إزالة عنوان',
    desc: 'لطلبات إلغاء الاشتراك والمحو. يزيل كل من سجّل بهذا العنوان، أيًّا كانت طريقة كتابته له.',
    label: 'عنوان البريد الإلكتروني',
    submit: 'إزالة',
    working: 'جارٍ الإزالة…',
    invalid: 'أدخل عنوان بريد إلكتروني.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, {
        one: `أُزيل ${v.email} من القائمة.`,
        two: `أُزيل تسجيلان بالعنوان ${v.email}.`,
        few: `أُزيلت ${v.n} تسجيلات بالعنوان ${v.email}.`,
        many: `أُزيل ${v.n} تسجيلًا بالعنوان ${v.email}.`,
        other: `أُزيل ${v.n} تسجيل بالعنوان ${v.email}.`,
      }),
    none: (v: { email: string }) => `لم يسجّل أحد في القائمة بالعنوان ${v.email}.`,
  },

  summary: {
    sub: 'ما يرسله إليك sendm8 بشأن هذه القائمة.',
    title: 'رسالة الملخص اليومي',
    desc: (v: { time: string }) =>
      `نحو الساعة ${v.time} في الأيام التي يسجّل فيها أحد: عدد من انضموا. تصلك أنت، ولا تصل أبدًا إلى المسجّلين في القائمة.`,
  },

  spamSub: 'حقل المصيدة وأداة Turnstile الخاصة بك يُبعدان برامج الروبوت عن القائمة.',

  danger: {
    resume: 'استئناف التسجيل',
    pause: 'إيقاف التسجيل مؤقتًا',
    tagActive: 'تستقبل التسجيلات',
    locked: 'لا يمكن تغيير حالة هذه القائمة من هنا الآن.',
    pausedDesc: 'تُرفض التسجيلات الجديدة حتى تستأنفها.',
    activeDesc: 'إيقاف استقبال التسجيلات. لن يُزال أحد من القائمة.',
    resumed: 'استُؤنف التسجيل.',
    paused: 'أُوقف التسجيل مؤقتًا. تُرفض التسجيلات الجديدة.',
    exportTitle: 'تصدير القائمة',
    exportDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'الشخص الوحيد فيها، بصيغة CSV.',
        two: 'الشخصان كلاهما، بصيغة CSV.',
        other: `كل المسجّلين فيها (${v.count})، بصيغة CSV.`,
      }),
    deleteTitle: 'حذف هذه القائمة',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        zero: 'يحذف القائمة، وهي فارغة. لا يمكن التراجع عن ذلك.',
        one: 'يحذف القائمة مع الشخص الوحيد فيها. لا يمكن التراجع عن ذلك.',
        two: 'يحذف القائمة مع الشخصين المسجّلين فيها. لا يمكن التراجع عن ذلك.',
        other: `يحذف القائمة مع كل المسجّلين فيها (${v.count}). لا يمكن التراجع عن ذلك.`,
      }),
    deleteForm: 'حذف القائمة',
  },

  loader: {
    loading: 'جارٍ تحميل القائمة',
    notFoundTitle: 'القائمة غير موجودة',
    notFoundBody: 'إما أنها غير موجودة أو تتبع حسابًا آخر. تحقق من الرابط، أو اختر إحدى قوائمك.',
    allLists: 'كل القوائم',
    errorTitle: 'تعذّر فتح هذه القائمة',
  },

  settings: {
    tabsLabel: 'إعدادات القائمة',
    nameLabel: 'اسم القائمة',
    endpointDesc: 'استخدمها قيمةً لخاصية <code>action</code> في نموذج التسجيل.',
    redirectLabel: 'إعادة التوجيه بعد التسجيل',
    redirectDesc: 'الصفحة التي ينتقل إليها الناس بعد التسجيل. اتركه فارغًا لاستخدام صفحة الشكر الخاصة بنا.',
    domainsEmpty: 'يمكن لأي موقع الإرسال إلى هذه القائمة حتى تضيف نطاقًا.',
    nameError: 'تحتاج القائمة إلى اسم، ولو كان طريفًا.',
    domainMax: 'لديك عشرة نطاقات، وهذا أقصى ما يمكن للقائمة.',
    deleted: 'تم الحذف. نعيدك إلى قوائمك…',
  },
};
