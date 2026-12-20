import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('tr');

export const rack: AppMessages['rack'] = {
  title: 'Formlar',
  newForm: 'Yeni form',
  formCount: (v: { n: number }) => pl(v.n, { other: `${v.n} form` }),
  formCountUnread: (v: { n: number; unread: string }) => pl(v.n, { other: `${v.n} form · ${v.unread} okunmamış` }),
  loadFailed: 'Formlarınız yüklenemedi',

  table: {
    label: 'Formlarınız',
    colForm: 'Form',
    colUnread: 'Okunmamış',
    colMonth: 'Bu ay',
    colLast: 'Son gönderim',
    colEndpoint: 'Uç nokta',
    emptyTitle: 'Henüz form yok',
    emptyBody: 'Bir uç nokta almak için form oluşturun, ardından sitenizdeki formu ona yönlendirin.',
    listsElsewhere: 'Listeleriniz Listeler bölümünde',
  },

  row: {
    pending: (v: { address: string }) => `Teslimatın başlaması için ${v.address} adresine gönderdiğimiz e-postayı onaylayın.`,
    pendingNoAddress: 'Teslimatın başlaması için adrese gönderdiğimiz e-postayı onaylayın.',
    paused: 'Siz yeniden açana kadar yeni gönderimler reddedilir.',
    disabled: 'Gönderim kabul etmiyor.',
    disabledFlag: (v: { flag: string }) => `Gönderim kabul etmiyor (${v.flag}).`,
    unreadSuffix: ' okunmamış',
    monthSuffix: ' bu ay',
    noneYet: 'Henüz yok',
    copyEndpoint: 'Uç noktayı kopyala',
    copyEndpointFor: (v: { name: string }) => `Uç noktayı kopyala: ${v.name}`,
    endpointCopied: 'Uç nokta kopyalandı',
  },

  otherAddress: {
    title: 'Burada bir form mu bekliyordunuz?',
    sent: (v: { email: string }) => `${v.email} adresine bir bağlantı gönderdik. Tıkladığınızda o adrese gönderim yapan formlar buraya taşınır.`,
    body: (v: { email: string }) =>
      `URL’sinde bir adres olan formlar (<code>/f/hello@yourbusiness.com</code> gibi) o adrese aittir. Şu anda ${v.email} adresiyle giriş yaptınız. O adresin formlarını buraya getirmek için diğer adresi ekleyin.`,
    inputLabel: 'Formunuzun gönderim yaptığı adres',
    send: 'Bağlantı gönder',
    sending: 'Gönderiliyor…',
    invalid: 'Formunuzun gönderim yaptığı e-posta adresini girin.',
  },

  heardFrom: {
    title: 'sendm8’i nereden duydunuz?',
    sub: 'Tek soru, bir kez soruluyor. Neyin işe yaradığını anlamamıza yardımcı oluyor.',
    thanks: 'Teşekkürler, çok işimize yarar.',
    choices: {
      search: 'Arama motoru',
      ai_assistant: 'Yapay zekâ asistanı (ChatGPT, Claude…)',
      ai_builder: 'Yapay zekâ site ya da uygulama oluşturucu (Lovable, Bolt…)',
      github: 'GitHub',
      social: 'Sosyal medya',
      friend: 'Bir arkadaş ya da iş arkadaşı',
      article: 'Bir blog yazısı ya da makale',
      other: 'Başka bir yer',
      skipped: 'Soruyu atladı',
    },
    whichOne: 'Hangisi?',
    optional: '(isteğe bağlı)',
    orTypeAnother: 'Ya da başka birini yazın',
    anythingToAdd: 'Eklemek istediğiniz bir şey var mı?',
    placeholderFriend: 'Kime teşekkür edelim?',
    placeholderAi: 'Hangisi?',
    placeholderOther: 'Hangi site, yazı ya da kişi?',
    skip: 'Atla',
    send: 'Gönder',
  },
};
