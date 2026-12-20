import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ar');

const forms = (n: number) =>
  pl(n, { zero: 'لا نماذج', one: 'نموذج واحد', two: 'نموذجان', few: `${n} نماذج`, many: `${n} نموذجًا`, other: `${n} نموذج` });

export const rack: AppMessages['rack'] = {
  title: 'النماذج',
  newForm: 'نموذج جديد',
  formCount: (v: { n: number }) => forms(v.n),
  formCountUnread: (v: { n: number; unread: string }) => `${forms(v.n)} · ${v.unread} غير مقروءة`,
  loadFailed: 'تعذّر تحميل نماذجك',

  table: {
    label: 'نماذجك',
    colForm: 'النموذج',
    colUnread: 'غير مقروءة',
    colMonth: 'هذا الشهر',
    colLast: 'آخر رسالة',
    colEndpoint: 'نقطة النهاية',
    emptyTitle: 'لا توجد نماذج بعد',
    emptyBody: 'أنشئ نموذجًا لتحصل على نقطة نهاية، ثم وجّه نموذج موقعك إليها.',
    listsElsewhere: 'قوائمك موجودة في قسم القوائم',
  },

  row: {
    pending: (v: { address: string }) => `أكّد الرسالة التي أرسلناها إلى ${v.address} ليبدأ التسليم.`,
    pendingNoAddress: 'أكّد الرسالة التي أرسلناها إلى العنوان ليبدأ التسليم.',
    paused: 'تُرفض الرسائل الجديدة حتى تستأنفه.',
    disabled: 'لا يستقبل رسائل.',
    disabledFlag: (v: { flag: string }) => `لا يستقبل رسائل (${v.flag}).`,
    unreadSuffix: ' غير مقروءة',
    monthSuffix: ' هذا الشهر',
    noneYet: 'لا شيء بعد',
    copyEndpoint: 'نسخ نقطة النهاية',
    copyEndpointFor: (v: { name: string }) => `نسخ نقطة النهاية للنموذج ${v.name}`,
    endpointCopied: 'تم نسخ نقطة النهاية',
  },

  otherAddress: {
    title: 'كنت تتوقع وجود نموذج هنا؟',
    sent: (v: { email: string }) => `أرسلنا رابطًا إلى ${v.email}. انقره وستنتقل إلى هنا أي نماذج ترسل إلى ذلك العنوان.`,
    body: (v: { email: string }) =>
      `النماذج المُنشأة بعنوان بريد في الرابط (مثل <code>/f/hello@yourbusiness.com</code>) تتبع ذلك العنوان. أنت مسجّل الدخول بالعنوان ${v.email}. أضف العنوان الآخر لتنقل نماذجه إلى هنا.`,
    inputLabel: 'العنوان الذي يرسل إليه نموذجك',
    send: 'إرسال الرابط',
    sending: 'جارٍ الإرسال…',
    invalid: 'أدخل عنوان البريد الإلكتروني الذي يرسل إليه نموذجك.',
  },

  heardFrom: {
    title: 'كيف سمعت عن sendm8؟',
    sub: 'سؤال واحد، نطرحه مرة واحدة فقط. يساعدنا على معرفة ما ينجح.',
    thanks: 'شكرًا، هذا يفيدنا.',
    choices: {
      search: 'محرك بحث',
      ai_assistant: 'مساعد ذكاء اصطناعي (ChatGPT، Claude…)',
      ai_builder: 'أداة لبناء المواقع أو التطبيقات بالذكاء الاصطناعي (Lovable، Bolt…)',
      github: 'GitHub',
      social: 'وسائل التواصل الاجتماعي',
      friend: 'صديق أو زميل',
      article: 'تدوينة أو مقال',
      other: 'مصدر آخر',
      skipped: 'تخطّى السؤال',
    },
    whichOne: 'أيّها؟',
    optional: '(اختياري)',
    orTypeAnother: 'أو اكتب غيره',
    anythingToAdd: 'هل من إضافة؟',
    placeholderFriend: 'من نشكر؟',
    placeholderAi: 'أيّها؟',
    placeholderOther: 'أي موقع أو منشور أو شخص؟',
    skip: 'تخطٍّ',
    send: 'إرسال',
  },
};
