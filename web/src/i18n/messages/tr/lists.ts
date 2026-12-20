import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('tr');

export const lists: AppMessages['lists'] = {
  newList: 'Yeni liste',

  rack: {
    title: 'Listeler',
    sub: 'Bekleme listesi ve bülten kayıtları. sendm8 bunları saklar ve listelerdeki kişilere asla e-posta göndermez.',
    label: 'Listeleriniz',
    colList: 'Liste',
    colPeople: 'Kişi',
    count: (v: { n: number; people: number; count: string }) => pl(v.n, { other: `${v.n} liste · ${v.count} kişi` }),
    loadFailed: 'Listeleriniz yüklenemedi',
    emptyTitle: 'Henüz liste yok',
    howItWorks: 'Listeler nasıl çalışır',
  },

  create: {
    title: 'Yeni liste',
    sub: 'Bir bekleme listesi ya da bülten kayıt kutusu. Kişiler sitenizden kaydolur, sendm8 listeyi saklar, siz de onlara kendi aracınızdan e-posta göndermek için listeyi dışa aktarırsınız.',
    nameLabel: 'Ad',
    namePlaceholder: 'Lansman bekleme listesi',
    create: 'Liste oluştur',
    creating: 'Oluşturuluyor…',
  },

  page: {
    title: 'Liste',
    pageTitle: (v: { name: string }) => `${v.name} · Liste`,
    count: (v: { n: number; count: string }) => pl(v.n, { other: `Listede ${v.count} kişi var` }),
    exportCsv: 'CSV olarak dışa aktar',
  },

  noEmail: {
    title: 'sendm8, bu listedeki kişilere asla e-posta göndermez',
    body: 'Onlara kendi e-posta aracınızdan yazmak için listeyi dışa aktarın ve abonelikten çıkma isteklerine orada uyun. Biri listeden çıkarılmak istediğinde onu buradan çıkarın.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `${v.address} adresine bir bağlantı gönderdik. Bağlantıya tıklanana kadar kayıtlar saklanır ama liste yalnızca birkaç kayıt alabilir.`,
    pausedTitle: 'Kayıtlar duraklatıldı',
    pausedBody: 'Katılmaya çalışanlar geri çevrilir. Listeden kimse çıkarılmaz.',
    openSettings: 'Ayarlardan yeniden açın',
    disabledTitle: 'Bu liste kapatıldı',
    disabledBody: (v: { flag: string | null }) => `Kayıt kabul etmiyor${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'Sitenize ekleyin',
    intro:
      'Bir formun <code>action</code> özelliğini bu uç noktaya yönlendirin. Formda bir <code>email</code> alanı olmalı; <code>name</code> ve diğer tüm alanlar da saklanır.',
    endpoint: 'Uç nokta',
    snippetButton: 'Bekleme listesine katıl',
    snippetCopied: 'HTML kopyalandı',
    countNote: (v: { url: string }) => `Kaç kişinin kaydolduğunu göstermek için <code>${v.url}</code> adresini sorgulayın.`,
  },

  people: {
    title: 'Kişiler',
    search: 'Adrese göre ara',
    colEmail: 'E-posta',
    colName: 'Ad',
    colSignedUp: 'Kayıt tarihi',
    colSource: 'Kaydolduğu yer',
    colActions: 'İşlemler',
    consent: (v: { text: string }) => `Onayladığı metin: “${v.text}”`,
    loading: 'Bu listedeki kişiler yükleniyor',
    empty: 'Henüz kimse kaydolmadı.',
    noMatches: (v: { q: string }) => `Listede “${v.q}” içeren bir adres yok.`,
    loadFailed: 'Bu listedeki kişiler yüklenemedi',
    loadMore: 'Daha fazla yükle',
    removeLabel: (v: { email: string }) => `${v.email} adresini çıkar`,
    confirmRemove: (v: { email: string }) => `${v.email} adresi listeden çıkarılsın mı? Bu işlem geri alınamaz.`,
    removed: (v: { email: string }) => `${v.email} adresi çıkarıldı`,
    removeFailed: (v: { error: string }) => `Çıkarılamadı: ${v.error}`,
  },

  removeAddress: {
    title: 'Bir adresi çıkar',
    desc: 'Abonelikten çıkma ve silme talepleri için. Bu adresle kaydolan herkesi, adresi nasıl yazmış olursa olsun çıkarır.',
    label: 'E-posta adresi',
    submit: 'Çıkar',
    working: 'Çıkarılıyor…',
    invalid: 'Bir e-posta adresi girin.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, { one: `${v.email} adresi listeden çıkarıldı.`, other: `${v.email} adresiyle yapılmış ${v.n} kayıt çıkarıldı.` }),
    none: (v: { email: string }) => `Listede ${v.email} adresiyle kaydolan kimse yok.`,
  },

  summary: {
    sub: 'sendm8’in bu liste hakkında size gönderdikleri.',
    title: 'Günlük özet e-postası',
    desc: (v: { time: string }) =>
      `Birilerinin kaydolduğu günlerde saat ${v.time} civarında: kaç kişinin katıldığı. Özet size gider, listedeki kişilere asla gitmez.`,
  },

  spamSub: 'Bir bal küpü alanı ve kendi Turnstile widget’ınız botları listeden uzak tutar.',

  danger: {
    resume: 'Kayıtları yeniden aç',
    pause: 'Kayıtları duraklat',
    tagActive: 'Kayıt kabul ediyor',
    locked: 'Bu listenin durumu şu anda buradan değiştirilemez.',
    pausedDesc: 'Siz yeniden açana kadar yeni kayıtlar reddedilir.',
    activeDesc: 'Kayıt kabul etmeyi durdurun. Listeden kimse çıkarılmaz.',
    resumed: 'Kayıtlar yeniden açıldı.',
    paused: 'Kayıtlar duraklatıldı. Yenileri geri çevrilir.',
    exportTitle: 'Listeyi dışa aktar',
    exportDesc: (v: { n: number; count: string }) =>
      pl(v.n, { one: 'Listedeki tek kişi, CSV olarak.', other: `Listedeki ${v.count} kişinin tamamı, CSV olarak.` }),
    deleteTitle: 'Bu listeyi sil',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'Listeyi ve içindeki tek kişiyi siler. Bu işlem geri alınamaz.',
        other: `Listeyi ve içindeki ${v.count} kişiyi siler. Bu işlem geri alınamaz.`,
      }),
    deleteForm: 'Listeyi sil',
  },

  loader: {
    loading: 'Liste yükleniyor',
    notFoundTitle: 'Liste bulunamadı',
    notFoundBody: 'Böyle bir liste yok ya da başka bir hesaba ait. Bağlantıyı kontrol edin ya da listelerinizden birini seçin.',
    allLists: 'Tüm listeler',
    errorTitle: 'Bu liste açılamadı',
  },

  settings: {
    tabsLabel: 'Liste ayarları',
    nameLabel: 'Liste adı',
    endpointDesc: 'Kayıt formunuzun <code>action</code> değeri olarak kullanın.',
    redirectLabel: 'Kayıttan sonra yönlendir',
    redirectDesc: 'Kaydolanların sonra gideceği yer. Teşekkür sayfamız için boş bırakın.',
    domainsEmpty: 'Bir alan adı ekleyene kadar her web sitesi bu listeye gönderim yapabilir.',
    nameError: 'Listenin bir adı olmalı, saçma bir ad bile olur.',
    domainMax: 'Zaten on tane var; bir listenin alabileceği en fazla sayı bu.',
    deleted: 'Silindi. Listelerinize dönüyorsunuz…',
  },
};
