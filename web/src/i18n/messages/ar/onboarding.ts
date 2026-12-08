import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ar');

export const onboarding: AppMessages['onboarding'] = {
  title: 'نموذج جديد',
  crumbForms: 'النماذج',
  heading: 'نموذج جديد',
  sub: 'سمِّه، واختر وجهة رسائله، ثم أضف المقتطف البرمجي إلى موقعك.',

  step: {
    open: 'فتح',
    editName: 'تعديل الاسم',
    editDestinations: 'تعديل الوجهات',
    openSnippet: 'فتح المقتطف',
    continue: 'متابعة',
  },

  name: {
    heading: 'سمِّه',
    label: 'اسم النموذج',
    placeholder: 'نموذج التواصل في معرض أعمالي',
    hint: 'لا يراه أحد سواك.',
    creating: 'جارٍ الإنشاء…',
    required: 'اختر له اسمًا. أي اسم تعرفه حين تراه في القائمة يفي بالغرض.',
    tooLong: (v: { max: number }) =>
      `اجعله أقل من ${pl(v.max, {
        zero: `${v.max} حرف`,
        one: 'حرف واحد',
        two: 'حرفين',
        few: `${v.max} أحرف`,
        many: `${v.max} حرفًا`,
        other: `${v.max} حرف`,
      })}، فيجب أن يتسع له الملصق.`,
  },

  destinations: {
    heading: 'وجهة الرسائل',
    intro: 'تصل الرسائل دائمًا إلى صندوق الوارد. أضف أي وجهة أخرى تريدها، ويمكنك تغيير ذلك لاحقًا.',
    otherChannels: 'قنوات أخرى',
    optional: '(اختياري)',
    notVerified: 'لم يتم التحقق من {email} بعد. يبدأ الإرسال إليه فور التحقق منه.',
    errorTitle: 'لم يكتمل الإعداد بعد',
    emailFailed: (v: { error: string }) => `البريد الإلكتروني: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'البريد الإلكتروني',
    sub: 'بريد إلكتروني لكل رسالة',
    sendTo: 'الإرسال إلى',
    notVerified: 'لم يُتحقَّق منه',
    pendingLabel: (v: { email: string }) => `${v.email}، بانتظار التحقق`,
    different: 'عنوان آخر',
    newLabel: 'عنوان جديد',
    placeholder: 'hello@yourdomain.com',
    newHint: 'سنرسل إليه رابط تحقق.',
    required: 'إلى أي عنوان نرسل؟',
    invalid: 'يبدو أن هذا البريد الإلكتروني غير صحيح. تحقق من الأخطاء الإملائية.',
    alreadyVerified: 'خبر سار: تم التحقق من هذا العنوان بالفعل. اختره من القائمة أعلاه.',
  },

  channel: {
    webhookSub: 'طلب POST موقَّع بصيغة JSON',
    telegramSub: 'رسالة من بوت',
    chatSub: 'رسالة عبر webhook',
    label: 'التسمية',
    webhookPlaceholder: 'Zapier، نظام CRM…',
    telegramPlaceholder: 'هاتفي',
    chatPlaceholder: '#form-submissions',
    botToken: 'رمز البوت',
    chatId: 'معرّف المحادثة',
    endpointUrl: 'رابط نقطة النهاية',
    webhookUrl: (v: { channel: string }) => `رابط webhook في ${v.channel}`,
  },

  snippet: {
    heading: 'أضفه إلى موقعك',
    intro: 'نقطة النهاية الخاصة بك تعمل الآن. استخدمها قيمةً لخاصية <code>action</code> في نموذجك.',
    endpointCopied: 'تم نسخ نقطة النهاية',
    secretCopied: 'تم نسخ سر التوقيع',
    snippetCopied: 'تم نسخ المقتطف',
    secretTitle: 'انسخ سر توقيع webhook الآن',
    secretBody: 'لا يظهر إلا مرة واحدة. يمكنك تجديده من إعدادات النموذج.',
    framework: 'إطار العمل',
    testTitle: 'إرسال تجربة',
    testBody: 'يرسل رسالة حقيقية إلى كل وجهة اخترتها.',
    sendTest: 'إرسال تجربة',
    sending: 'جارٍ الإرسال…',
    goToInbox: 'الذهاب إلى صندوق الوارد',
    testInTransit: 'الرسالة التجريبية في الطريق…',
    testFailed: (v: { error: string }) => `لم تصل التجربة: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `أُرسلت الشحنة ${v.tracking}، وهي في طريقها إلى: ${v.list}.`,
    listSeparator: '، ',
    yourInbox: 'صندوق الوارد',
    emailHeld: 'البريد الإلكتروني (محتجز حتى تتحقق من العنوان)',
    testName: 'رفيق التجربة',
    testMessage: 'أهلًا وسهلًا! هذه رسالة تجريبية من صفحة إعداد sendm8.',
  },

  dest: {
    inbox: 'صندوق الوارد في لوحة التحكم',
    alwaysOn: 'مفعّل دائمًا',
    email: 'البريد الإلكتروني',
    addressToCome: 'العنوان لاحقًا',
    awaitingVerification: 'بانتظار التحقق',
    detailsToCome: 'التفاصيل لاحقًا',
  },
};
