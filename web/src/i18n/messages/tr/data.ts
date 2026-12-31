import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('tr');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `Yapay zekâ kontrolü: %${v.pct} ihtimalle spam`,
    ai: 'Yapay zekâ kontrolü spam gibi göründüğünü düşündü',
    links: (v: { n: number }) => pl(v.n, { other: `Tek mesajda ${v.n} bağlantı` }),
    linksMany: 'Tek mesajda çok sayıda bağlantı',
    phrases: (v: { n: number }) => pl(v.n, { one: 'Bilinen bir spam ifadesi', other: `Bilinen ${v.n} spam ifadesi` }),
    phrasesMany: 'Bilinen birkaç spam ifadesi',
    markupLinks: 'HTML ya da BBCode ile yazılmış bağlantılar; spam botlarının gözdesi',
    urlOnly: 'Mesaj yalnızca bir bağlantıdan ibaret',
    disposable: 'Tek kullanımlık bir e-posta sağlayıcısından gönderilmiş',
    disposableFrom: (v: { domain: string }) => `Tek kullanımlık bir e-posta sağlayıcısından gönderilmiş (${v.domain})`,
    gibberish: 'Mesaj, klavyeye rastgele basılmış gibi',
    noBrowser: 'Bir betikle gönderilmiş: ne tarayıcı var ne de geldiği bir sayfa',
    honeypot: 'Gizli bal küpü (honeypot) alanı doldurulmuş',
    sensitive: 'Şifre ya da kart bilgisi topluyor gibi görünen bir alan var',
    sensitiveField: (v: { field: string }) => `Şifre ya da kart bilgisi topluyor gibi görünen bir alan var (“${v.field}”)`,
    phishingLure: 'Oltalama gibi görünüyor: bir hesap sorunu ve doğrulama bağlantısı',
    walletAddress: 'İçinde bir kripto cüzdan adresi var',
    botSender: 'Bot denetimimizin başka bir formda yakaladığı bir adresten gönderildi',
    sameText: 'Aynı metin birkaç dakika içinde birden fazla yeni form açtı',
    formFlagged: 'Form, inceleme için işaretlenmiş',
    marketplacePhish: 'Pazar yeri dolandırıcılığı gibi görünüyor: “ürününüz satıldı” ve ödeme almak için bir bağlantı',
    leadgenSender: 'Toplu satış teklifleri için kullanılan bir alan adından gönderildi',
    placeholderPhone: 'Bilinen bir spam botunun yazdığı sahte bir telefon numarası var',
    generatedCompany: 'Şirket adı bir bot tarafından uydurulmuş gibi',
    botLead: 'Bilinen bir form botunun kullandığı uydurma bilgilerle doldurulmuş',
    botCompany: 'Bilinen bir form botunun yaptığı gibi, şirket olarak büyük bir marka yazılmış',
    botName: 'Ad ve soyad, bilinen bir form botunun yazdığı gibi bitişik',
    other: 'Otomatik denetimlerimizden biri işaretledi',
  },
  deliveryError: {
    recipient_removed: 'adres hesabınızdan kaldırıldı',
    channel_disabled: 'kanal, özet gönderilmeden önce kapatıldı',
    recipient_unverified: 'adres henüz doğrulanmadı',
    byok_key_rejected: 'Resend API anahtarınızı reddetti, bu yüzden özeti bekliyor',
    instant_limit_reached: 'bugünkü anlık e-postalar tükendi, bu yüzden özeti bekliyor',
    channel_type_unsupported: 'bu kanal türü bu form için desteklenmiyor',
  },
  removedChannel: 'Kaldırılmış kanal',
  request: {
    serverError: 'Bizim tarafımızda bir sorun oluştu. Birazdan tekrar deneyin.',
    failed: 'Olmadı. Tekrar deneyin.',
    network: 'sendm8’e ulaşılamadı. Bağlantınızı ya da isteği bir reklam engelleyicinin durdurup durdurmadığını kontrol edip tekrar deneyin.',
    networkShort: 'sendm8’e ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.',
    badResponse: 'Sunucu anlayamadığımız bir yanıt gönderdi. Tekrar deneyin.',
  },
};
