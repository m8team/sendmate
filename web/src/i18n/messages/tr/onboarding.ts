import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('tr');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Yeni form',
  crumbForms: 'Formlar',
  heading: 'Yeni form',
  sub: 'Adını koyun, gönderimlerin nereye gideceğini seçin, ardından kod parçasını sitenize ekleyin.',

  step: {
    open: 'Aç',
    editName: 'Adı düzenle',
    editDestinations: 'Hedefleri düzenle',
    openSnippet: 'Kod parçasını aç',
    continue: 'Devam',
  },

  name: {
    heading: 'Adını koyun',
    label: 'Form adı',
    placeholder: 'Portfolyo iletişim',
    hint: 'Bunu yalnızca siz görürsünüz.',
    creating: 'Oluşturuluyor…',
    required: 'Bir ad verin. Listede tanıyacağınız herhangi bir şey olur.',
    tooLong: (v: { max: number }) => pl(v.max, { other: `En fazla ${v.max} karakter olsun. Etikete sığması gerekiyor.` }),
  },

  destinations: {
    heading: 'Gönderimler nereye gitsin',
    intro: 'Gönderimler her zaman gelen kutunuza gelir. Başka nereye gitmesini istiyorsanız ekleyin. Bunu sonra değiştirebilirsiniz.',
    otherChannels: 'Diğer kanallar',
    optional: '(isteğe bağlı)',
    notVerified: '{email} henüz doğrulanmadı. Doğrulanınca e-postalar başlar.',
    errorTitle: 'Henüz her şey kurulmadı',
    emailFailed: (v: { error: string }) => `E-posta: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'E-posta',
    sub: 'Gönderim başına bir e-posta',
    sendTo: 'Alıcı',
    notVerified: 'Doğrulanmadı',
    pendingLabel: (v: { email: string }) => `${v.email}, doğrulama bekliyor`,
    different: 'Başka bir adres',
    newLabel: 'Yeni adres',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Adrese bir doğrulama bağlantısı göndereceğiz.',
    required: 'Hangi adrese gönderelim?',
    invalid: 'Bu e-posta pek doğru görünmüyor. Yazım hatası olup olmadığına bakın.',
    alreadyVerified: 'İyi haber: bu adres zaten doğrulanmış. Yukarıdaki listeden seçin.',
  },

  channel: {
    webhookSub: 'İmzalı JSON POST',
    telegramSub: 'Bot mesajı',
    chatSub: 'Webhook mesajı',
    label: 'Etiket',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Telefonum',
    chatPlaceholder: '#form-gonderimleri',
    botToken: 'Bot token',
    chatId: 'Chat ID',
    endpointUrl: 'Uç nokta URL’si',
    webhookUrl: (v: { channel: string }) => `${v.channel} webhook URL’si`,
  },

  snippet: {
    heading: 'Sitenize ekleyin',
    intro: 'Uç noktanız yayında. Formunuzun <code>action</code> değeri olarak kullanın.',
    endpointCopied: 'Uç nokta kopyalandı',
    secretCopied: 'İmzalama anahtarı kopyalandı',
    snippetCopied: 'Kod parçası kopyalandı',
    secretTitle: 'Webhook imzalama anahtarınızı şimdi kopyalayın',
    secretBody: 'Yalnızca bir kez gösterilir. Formun ayarlarından yenileyebilirsiniz.',
    framework: 'Framework',
    testTitle: 'Test gönderin',
    testBody: 'Seçtiğiniz her hedefe gerçek bir gönderim yollar.',
    sendTest: 'Test gönder',
    sending: 'Gönderiliyor…',
    goToInbox: 'Gelen kutunuza gidin',
    testInTransit: 'Test gönderimi yolda…',
    testFailed: (v: { error: string }) => `Test ulaşmadı: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `${v.tracking} numaralı gönderi postalandı. Gittiği yerler: ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'gelen kutunuz',
    emailHeld: 'E-posta (adresi doğrulayana kadar bekletiliyor)',
    testName: 'Test Mate',
    testMessage: 'Merhabalar! Bu, sendm8 kurulum sayfasından gönderilmiş bir test gönderimidir.',
  },

  dest: {
    inbox: 'Panel gelen kutusu',
    alwaysOn: 'Her zaman açık',
    email: 'E-posta',
    addressToCome: 'adres girilecek',
    awaitingVerification: 'Doğrulama bekleniyor',
    detailsToCome: 'ayrıntılar girilecek',
  },
};
