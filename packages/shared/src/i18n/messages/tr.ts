import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("tr");
// Turkish nouns stay singular after a number ("3 mesaj"), so one and other read the same.
const messages = (n: number) => pl(n, { other: `${n} mesaj` });
const newSubmissions = (n: number) => pl(n, { other: `${n} yeni gönderim` });
// Inserted values never take a suffix directly (its vowel would depend on how the value is read),
// so they lean on a noun that does: "example.com sitesindeki", "ad@example.com adresine".
const formOn = (site: string | null) => (site ? `${site} sitesindeki formunuz` : "Formunuz");
const signedUp = (n: number) => pl(n, { other: `${n} kişi kaydoldu` });
const newSignUps = (n: number) => pl(n, { other: `${n} yeni kayıt` });
const signUps = (n: number) => pl(n, { other: `${n} kayıt` });

export const tr: Messages = {
  languageName: "Türkçe",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Değiştir",
    notification: {
      subject: (v: { form: string }) => `Yeni gönderim: ${v.form}`,
      testPrefix: "[Test]",
      testTag: "Test",
      preheader: (v: { form: string }) => `${v.form} yeni bir gönderim aldı.`,
      heading: (v: { form: string }) => `${v.form} için yeni posta var.`,
      newMessage: (v: { site: string | null }) => (v.site ? `${v.site} sitesindeki formdan yeni mesaj` : "Formunuzdan yeni mesaj"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, ${v.site} sitesinden` : v.when),
      message: "Mesaj",
      leftBlank: "Boş bırakıldı",
      noFields: "Hiçbir alan gönderilmedi.",
      attachments: "Ekler",
      attachmentsNote: "İndirme bağlantıları bir hafta sonra geçersiz olur. Dosyalar panelinizde kalır.",
      claim: (v: { email: string }) =>
        `Bu form henüz bir hesaba bağlı değil. ${v.email} adresiyle giriş yaptığınızda tüm mesajlarıyla birlikte bir hesaba taşınır; bir spam klasörü ve isterseniz Discord ya da Slack bildirimleri de gelir. Ücretsizdir.`,
      signIn: "sendm8'e giriş yapın",
      reply: (v: { email: string }) => `${v.email} adresine yanıt vermek için bu e-postayı yanıtlayın.`,
      open: "sendm8'de aç",
      settings: "Bildirim ayarları",
      report: "Kötüye kullanımı bildir",
      markSpam: "Spam olarak işaretle",
      stopForm: "Bu formun e-postalarını durdur",
      inviteHeading: "Görünüşe göre ziyaretçiler formunuzu buldu.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `${v.email} adresiyle ücretsiz giriş yapın (bir dakika sürer, Google, GitHub ya da e-postayla gelen bir kodla), form bir hesaba taşınsın: ${v.limit} yerine ayda ${v.accountLimit} mesaj, arama ve CSV dışa aktarma içeren bir gelen kutusu, kontrol edebileceğiniz bir spam klasörü ve webhook'lar ya da Discord, Slack veya Telegram bildirimleri.`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `${v.site} sitesindeki form gönderimlerini onaylayın` : "Form gönderimlerini onaylayın"),
      preheader: (v: { waiting: number }) => `${messages(v.waiting)} sizi bekliyor. Almak için onaylayın.`,
      tag: "Sizi bekliyor",
      heading: "Bekleyen postanız var.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site} sitesindeki bir form` : "Bir form"}, gönderimlerini sendm8 aracılığıyla ${v.email} adresine iletecek şekilde ayarlanmış. ${messages(v.waiting)} bekliyor.`,
      scriptedHeading: "Sizin için bir form kuruldu.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Bir yapay zekâ asistanı ya da kurulum betiği sizin için ${v.site ? `${v.site} sitesinde ` : ""}bir form kurdu ve bir test mesajı gönderdi. Form, ziyaretçilerin form üzerinden gönderdiklerini size e-postayla ileten sendm8 hizmetini kullanıyor. Onaylarsanız sitenizden gelen mesajlar ${v.email} adresine ulaşır.`,
      claimedSite: (v: { site: string }) => `Formu kuran kişiye göre form ${v.site} sitesi için. Bunu doğrulamadık.`,
      button: "Onayla ve teslim et",
      notMe: "Ben değilim",
      notExpecting: (v: { notMe: string }) =>
        `Böyle bir e-posta beklemiyor muydunuz? Bağlantıyı açıp “${v.notMe}” seçeneğini seçin. Formu durdururuz ve bu konuda size bir daha asla e-posta göndermeyiz.`,
      tip: (v: { endpoint: string }) => `İpucu: adresinizin sayfa kaynağında görünmemesi için form action'ı olarak bunun yerine ${v.endpoint} adresini kullanın.`,
      footer: "Bir form gönderiminde bu adres belirtildiği için bu e-postayı yalnızca bir kez alıyorsunuz. Bağlantı 24 saat geçerlidir.",
      linkLabel: "Onaylayın (ya da siz olmadığınızı bildirin)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `${v.site} sitesindeki kayıt listenizi onaylayın` : "Kayıt listenizi onaylayın"),
      preheader: (v: { waiting: number }) => `Şu ana kadar ${signedUp(v.waiting)}. Listenin size ait olduğunu onaylayın.`,
      tag: "Sizi bekliyor",
      heading: "Listenize kaydolanlar var.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site} sitesindeki bir kayıt formu` : "Bir kayıt formu"}, listesini ${v.email} adına sendm8'de tutuyor. Şu ana kadar ${signedUp(v.waiting)}.`,
      scriptedHeading: "Sizin için bir kayıt listesi kuruldu.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Bir yapay zekâ asistanı ya da kurulum betiği sizin için ${v.site ? `${v.site} sitesinde ` : ""}bir kayıt listesi kurdu (örneğin bir bekleme listesi ya da bülten kayıt kutusu) ve bir test adresini kaydetti. sendm8, dışa aktarabilmeniz için listeyi ${v.email} adına saklıyor.`,
      claimedSite: (v: { site: string }) => `Listeyi kuran kişiye göre liste ${v.site} sitesi için. Bunu doğrulamadık.`,
      button: "Listeyi onayla",
      notExpecting: (v: { notMe: string }) =>
        `Böyle bir e-posta beklemiyor muydunuz? Bağlantıyı açıp “${v.notMe}” seçeneğini seçin. Listeyi durdururuz, kayıtlarını sileriz ve bu konuda size bir daha asla e-posta göndermeyiz.`,
      noEmail:
        "sendm8, listenizdeki kişilere asla e-posta göndermez. Kimlerin kaydolduğunu görmek ve listeyi kendi e-posta aracınız için dışa aktarmak üzere bu adresle giriş yapın.",
      footer: "Bir kayıt formu bu adresi listenin sahibi olarak belirttiği için bu e-postayı yalnızca bir kez alıyorsunuz. Bağlantı 24 saat geçerlidir.",
    },
    listSummary: {
      subject: (v: { total: number }) => `sendm8 listeleriniz: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `Son 24 saatte ${newSignUps(v.total)}.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "Son 24 saatte listeleriniz şöyle büyüdü.",
      growth: (v: { added: string; total: string }) => `${v.added} yeni, toplam ${v.total}`,
      open: "Listelerinizi açın",
      unclaimed: (v: { email: string }) => `Kimlerin kaydolduğunu görmek ve listeyi dışa aktarmak için ${v.email} adresiyle giriş yapın. Ücretsizdir.`,
      signIn: "Listenizi görmek için giriş yapın",
      noEmail: "sendm8, listenizdeki kişilere asla e-posta göndermez: listeyi dışa aktarın ve onlara kendi e-posta aracınızdan yazın.",
      footer: "Günde en fazla bir e-posta, yalnızca birinin kaydolduğu günlerde.",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "Bu özetleri durdur",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Hâlâ bekliyor: ${messages(v.waiting)}${v.site ? ` (${v.site})` : ""}`,
      preheader: (v: { waiting: number }) => `${messages(v.waiting)} bekliyor. Almak için onaylayın. Bu tek hatırlatmamız.`,
      tag: "Hatırlatma",
      heading: "Formunuzun postası birikiyor.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date} tarihinde, ${v.site ? `${v.site} sitesindeki ` : ""}bir formun gönderimlerinin ${v.email} adresine gelip gelmeyeceğini sorduk. Henüz yanıt alamadık ve ${messages(v.waiting)} bekliyor.`,
      notYours: (v: { notMe: string }) => `Sizin değil mi? Bağlantıyı açıp “${v.notMe}” seçeneğini seçin, form da tamamen dursun.`,
      footer: "Bu form için göndereceğimiz tek hatırlatma bu. Bağlantı 24 saat geçerlidir.",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Hâlâ bekliyor: ${signUps(v.waiting)}${v.site ? ` (${v.site})` : ""}`,
      preheader: (v: { waiting: number }) => `Şu ana kadar ${signedUp(v.waiting)}. Listenin size ait olduğunu onaylayın. Bu tek hatırlatmamız.`,
      tag: "Hatırlatma",
      heading: "Listeniz hâlâ sizi bekliyor.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date} tarihinde, ${v.site ? `${v.site} sitesindeki ` : ""}bir kayıt listesinin ${v.email} adresine ait olup olmadığını sorduk. Henüz yanıt alamadık ve şu ana kadar ${signedUp(v.waiting)}.`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) =>
        `Siz onaylayana kadar listede en fazla ${v.limit} kişi tutulur. Sonrasında kaydolmaya çalışan herkesten daha sonra tekrar denemesi istenir.`,
      notYours: (v: { notMe: string }) => `Sizin değil mi? Bağlantıyı açıp “${v.notMe}” seçeneğini seçin. Listeyi durdurur ve kayıtlarını sileriz.`,
      footer: "Bu liste için göndereceğimiz tek hatırlatma bu. Bağlantı 24 saat geçerlidir.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full ? `${formOn(v.site)} aylık limitine ulaştı` : `${formOn(v.site)} ${v.limit} ücretsiz gönderimin ${v.used} tanesini kullandı`,
      preheader: (v: { full: boolean }) =>
        v.full ? "Yeni gönderimler geri çevriliyor. Giriş yaptığınızda limit kalkar." : "Limit dolmadan giriş yapıp kaldırın.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Limit doldu" : `${v.used}/${v.limit} kullanıldı`),
      heading: (v: { full: boolean }) => (v.full ? "Formunuz aylık limitine ulaştı." : "Formunuz ilgi görüyor."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `${v.site ? `${v.site} sitesindeki ` : ""}sendm8 formunuz bu ayki ${v.limit} ücretsiz gönderimin tamamını kullandı. Bu yüzden yeni gönderimler ayın 1'ine kadar ya da siz giriş yapana kadar geri çevriliyor.`
          : `${v.site ? `${v.site} sitesindeki ` : ""}sendm8 formunuz, hesabı olmayan bir formun her ay aldığı ${v.limit} ücretsiz gönderimin ${v.used} tanesini kullandı. Sayı ${v.limit} gönderime ulaştığında yeni gönderimler geri çevrilir.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `${v.email} adresiyle giriş yapmak ücretsizdir, bir dakika sürer (Google, GitHub ya da e-postayla gelen bir kodla) ve limiti ayda ${v.accountLimit} gönderime çıkarır. Formunuz tüm gönderimleri, arama ve CSV dışa aktarma ile birlikte bir panele taşınır; isterseniz Discord, Slack, Telegram ya da bir webhook'a da gönderim yapabilir.`,
      instant: (v: { perDay: number; hour: string }) =>
        `Hesap olmadan günde yalnızca ${v.perDay} anlık e-posta gönderilir. Geri kalanı tek bir özet halinde gelir (saat ${v.hour}).`,
      button: "Giriş yap ve limiti kaldır",
      otherAddress:
        "O adresle giriş yapamıyor musunuz? Herhangi bir hesapla giriş yapın, ardından bu adresi Ayarlar → E-posta adresleri bölümünden ekleyin. Adres doğrulanınca form hesabınıza taşınır.",
      footer: "Bu e-postayı her form için ayda en fazla iki kez göndeririz: biri limite yaklaşıldığında, biri limit dolduğunda.",
    },
    spam: {
      subject: (v: { total: number }) => `${messages(v.total)} spam klasörünüze düştü`,
      headline: (v: { total: number }) => `Bu hafta ${messages(v.total)} spam klasörüne düştü.`,
      keptOut: (_v: { total: number }) => "Gelen kutunuzu temiz tuttuk.",
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? "Karar net görünüyordu ama filtreler de yanılabilir."
          : v.borderline === 1
            ? v.total === 1
              ? "Kıl payı bir karardı, bir göz atmaya değer."
              : "Biri kıl payıydı, bir göz atmaya değer."
            : `${v.borderline} tanesi kıl payıydı, bir göz atmaya değer.`,
      inSpam: (v: { n: number }) => `${v.n} spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { other: `${v.n} kıl payı` }),
      reviewFolder: "Bu formun spam klasörünü inceleyin",
      reviewButton: "Spam klasörünü incele",
      unclaimed: (_v: { total: number }) => "Mesajları görmek ve gerçek olanları gelen kutunuza geri taşımak için bu e-posta adresiyle giriş yapın.",
      signInButton: "Giriş yap ve incele",
      footer: (v: { days: number }) =>
        `Bu e-postayı haftada en fazla bir kez ve yalnızca spam klasörüne bir şey düştüğünde alırsınız. Spam ${v.days} gün saklanır, ardından silinir.`,
      notSpam: "Spam değil",
      notSpamHint: "Kıl payı spam sayılanlar aşağıda. Aralarında gerçek bir mesaj mı var? “Spam değil” bağlantısı onu gelen kutunuza taşır ve size iletir.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} aylık sınırına yaklaştı`,
      preheader: "Sınıra ulaşıldığında yeni gönderimler ayın 1'ine kadar reddedilir.",
      tag: "Sınıra yakın",
      heading: "Bir form aylık sınırına yaklaştı.",
      lead: (v: { limit: string }) => `Her form takvim ayı başına (UTC) ${v.limit} gönderim kabul eder. Bu ay şimdiye kadar:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} / ${v.limit}`,
      atCap: "Sınıra ulaşıldığında yeni gönderimler sıraya alınmaz, reddedilir: ziyaretçiler formun aylık sınırına ulaştığını söyleyen bir hata görür. Sayaç ayın 1'inde sıfırlanır.",
      fix: "Spam da sayılır. Bir formu bir bot dolduruyorsa bunu formun spam klasöründe görürsünüz; form ayarlarındaki bir honeypot alanı, bir captcha ya da izin verilen siteler listesi onu durdurur. Mesajlar gerçekse ve daha fazlasına ihtiyacınız varsa, sendm8'i sınır olmadan kendiniz barındırabilirsiniz.",
      button: "Spam klasörünü kontrol et",
      footer: "Bunu ayda en fazla bir kez gönderiyoruz.",
    },
    needMore: {
      ask: "Daha fazlası mı gerekiyor?",
      tell: "Hangi ek özellikleri istediğinizi ve ayda yaklaşık 12 $ ödeyip ödemeyeceğinizi bize yazın",
      subject: "sendm8'den daha fazlası gerekiyor",
      need: "Hangilerini isterdiniz: ziyaretçilerinize otomatik yanıtlar, sendm8 markasının kaldırılması ya da daha yüksek limitler? Bunların hiçbiri henüz yok ve bugün ücretsiz olan her şey ücretsiz kalacak.",
      pay: "Bunun için ayda yaklaşık 12 $ öder miydiniz?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `sendm8 dosya alanınız: ${v.limit} alanın ${v.used} kadarı dolu`,
      tag: "Depolama",
      heading: "Dosya alanınız doluyor.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `Formlarınız üzerinden yüklenen dosyalar, hesabınızın ${v.limit} alanının ${v.used} kadarını kaplıyor.`
          : `Formunuz üzerinden yüklenen dosyalar, hesabı olmayan bir formun ${v.limit} alanının ${v.used} kadarını kaplıyor.`,
      atCap: "Alan dolduğunda mesajlar gelmeye devam eder, ancak onlarla gönderilen dosyalar saklanmaz.",
      fixAccount: "Artık ihtiyacınız olmayan mesajları silerseniz dosyaları da silinir ve yer açılır.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `${v.email} ile ücretsiz giriş yapın; yeni dosyalar bir hesabın ${v.accountLimit} alanından sayılır. Orada eski mesajları silerek dosyalarının kapladığı yeri de açabilirsiniz.`,
      buttonAccount: "Formlarınızı açın",
      buttonUnclaimed: "Giriş yap",
      footer: "Bunu, alan %80'in üzerinde dolu kaldığı sürece ayda en fazla bir kez gönderiyoruz.",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list} listesi doldu` : `${v.list} listesi dolmak üzere`),
      preheader: (v: { full: boolean }): string => (v.full ? "Yeni kayıtlar geri çevriliyor." : "Liste dolduğunda yeni kayıtlar geri çevrilir."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Dolu" : `${v.count} / ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "Listeniz doldu." : "Listeniz dolmak üzere."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `${v.list} listesinde ${v.limit} kişi var; bu, listenin alabileceği en fazla sayı. Yeni kayıtlar geri çevriliyor: kaydolmaya çalışanlara listenin dolu olduğu söyleniyor.`
          : `${v.list} listesinde ${v.count} kişi var ve liste en fazla ${v.limit} kişi alabilir. Sonrasında yeni kayıtlar geri çevrilir: kaydolmaya çalışanlara listenin dolu olduğu söylenir.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `${v.email} adresiyle ücretsiz giriş yapın; liste bir hesaba taşınır ve orada ${v.accountLimit} kişiye kadar alabilir. Kimlerin kaydolduğunu orada görebilir ve listeyi dışa aktarabilirsiniz.`,
      fixAccount:
        "Listeyi dışa aktarın ve artık listede olması gerekmeyenleri çıkarın ya da listeyi kendi e-posta aracınıza taşıyın. Daha büyük bir listeye ihtiyacınız varsa, sendm8'i sınır olmadan kendiniz barındırabilirsiniz.",
      buttonUnclaimed: "Giriş yap ve limiti kaldır",
      buttonAccount: "Listenizi açın",
      footer: "Bunu her liste için ayda en fazla iki kez göndeririz: biri liste dolmak üzereyken, biri dolduğunda.",
    },
    digest: {
      subject: (v: { total: number }) => `sendm8 özetiniz: ${newSubmissions(v.total)}`,
      preheader: (v: { total: number }) => `Bugün ${newSubmissions(v.total)} var.`,
      heading: (v: { total: number }) => `${newSubmissions(v.total)}.`,
      intro: "Son özetinizden bu yana gelenler burada.",
      more: (v: { n: number }) => `…ve panelinizde ${v.n} tane daha.`,
      noFields: "(alan yok)",
      footer: "Bunları anında mı almak istersiniz? Sınırsız anlık e-posta için kendi Resend anahtarınızı ekleyin.",
      settings: "E-posta ayarları",
      instantCap: (v: { perDay: number }) =>
        `Neden özet? Bir günde ${v.perDay} anlık e-postaya ulaştınız; bu, sendm8'in ortak göndericisinin günlük sınırı. Bu yüzden kalanlar bu e-postayı bekledi.`,
      instantCapFix: "Kendi Resend anahtarınız sınırı kaldırır (panelde “Email & BYOK” altında). Discord, Slack, Telegram ve webhook'lar hiçbir zaman sınırlı değildir.",
      instantCapFixUnclaimed: "Ücretsiz giriş yapın: sınırı kaldıran kendi Resend anahtarınızı ekleyebilir ya da her mesajı hiçbir zaman sınırlı olmayan Discord, Slack, Telegram veya bir webhook üzerinden alabilirsiniz.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code}, sendm8 giriş kodunuz`,
      preheader: (v: { minutes: number }) => `Giriş sayfasına yazın. Bir kez ve ${`${v.minutes} dakika`} boyunca geçerlidir.`,
      heading: "Giriş kodunuz",
      lead: (v: { email: string }) => `${v.email} olarak giriş yapmak için bu kodu sendm8 giriş sayfasına yazın.`,
      codeLabel: "Giriş kodu",
      expires: (v: { minutes: number }) => `Bir kez ve ${`${v.minutes} dakika`} boyunca geçerlidir.`,
      notYou: "Siz istemediyseniz bu e-postayı yok sayabilirsiniz. Kod olmadan kimse giriş yapamaz ve kodun süresi kendiliğinden dolar.",
      footer: "Bu e-postayı, biri bu adresle sendm8’e giriş yapmak istediği için aldınız.",
    },
    signInAttached: {
      subject: "sendm8’e giriş",
      preheader: "Bu adres bir sendm8 hesabına ait olduğu için giriş kodu almaz.",
      heading: "Her zamanki gibi giriş yapın.",
      lead: (v: { email: string }) => `Biri ${v.email} için bir sendm8 giriş kodu istedi. Bu adres bir sendm8 hesabına bağlı olduğu için ona kod göndermiyoruz.`,
      fix: "O hesaba her zamanki yönteminizle giriş yapın. Formları orada.",
      button: "Giriş sayfasına git",
      notYou: "Siz istemediyseniz bu e-postayı yok sayabilirsiniz. Hiçbir şey değişmedi.",
      footer: "Bu e-postayı, biri bu adresle sendm8’e giriş yapmak istediği için aldınız.",
    },
  },

  page: {
    languagePage: {
      title: "E-posta dili",
      heading: "Size hangi dilde yazalım?",
      lead: (v: { email: string }) => `Henüz bir hesaba bağlı olmayan formlar için sendm8'in ${v.email} adresine gönderdiği e-postaların dilini seçin.`,
      saved: "Kaydedildi. Bundan sonra size bu dilde yazacağız.",
      none: "Burada değiştirilecek bir şey yok: bu adresin formları artık bir hesapta ve hesap e-postaları şimdilik yalnızca İngilizce.",
    },
    poweredBy: (v: { sendm8: string }) => `${v.sendm8} ile çalışır`,
    language: "Dil",
    back: (v: { host: string }) => `${v.host} sitesine dön`,
    goBack: "Geri dön",
    expired: {
      title: "Bağlantının süresi doldu",
      heading: "Bu bağlantı bayatlamış.",
      body: "Onay bağlantıları 24 saat geçerlidir ve tek kullanımlıktır. Size daha yeni bir bağlantı gönderdiysek onu kullanın. Yenisi bir sonraki gönderimle birlikte gelir.",
      resendBody: "Onay bağlantıları 24 saat geçerlidir. Aynı adrese yeni bir bağlantı gönderebiliriz.",
      resend: "Bana yeni bağlantı gönder",
      /** Instead of body, for a list's link. */
      listBody: "Onay bağlantıları 24 saat geçerlidir ve tek kullanımlıktır. Size daha yeni bir bağlantı gönderdiysek onu kullanın. Yenisi bir sonraki kayıtla birlikte gelir.",
    },
    resend: {
      title: "Yeni bağlantı gönderildi",
      heading: "Gelen kutunuza bakın.",
      body: "Aynı adrese yeni bir onay bağlantısı gönderdik. 24 saat geçerlidir. Birkaç dakika içinde gelmezse istenmeyen e-posta klasörüne bakın.",
      failedTitle: "Bağlantı gönderilmedi",
      failedHeading: "Yeni bir bağlantı gönderemedik.",
      failedBody: "Yarın tekrar deneyin. Ya da bu adresle sendm8'de oturum açın: form hesabınıza taşınır ve bekleyen mesajlar size ulaşır.",
      /** Instead of failedBody, for a list. */
      failedBodyList: "Yarın tekrar deneyin. Ya da bu adresle sendm8'de oturum açın: liste, kaydolan herkesle birlikte hesabınıza taşınır.",
    },
    confirm: {
      title: "Form gönderimlerini onaylayın",
      heading: "Bunlar size teslim edilsin mi?",
      lead: (v: { email: string }) => `Bir web sitesindeki form, gönderimlerini ${v.email} adresine iletmek istiyor.`,
      yes: "Evet, teslim et",
      no: "Ben değilim, durdur",
    },
    confirmList: {
      title: "Kayıt listenizi onaylayın",
      heading: "Bu liste sizin mi?",
      lead: (v: { email: string }) => `Bir web sitesindeki kayıt formu, kaydolanların listesini ${v.email} adına tutuyor.`,
      yes: "Evet, benim",
    },
    confirmedList: {
      heading: "Tamamdır. Listeniz yayında.",
      body: (v: { email: string }) =>
        `Liste artık ${v.email} adresine ait. Birilerinin kaydolduğu günlerde kısa bir özet alacaksınız. sendm8, listedeki kişilere asla e-posta göndermez.`,
      pitch:
        "Kimlerin kaydolduğunu görmek, isteyenleri listeden çıkarmak ve listeyi kendi e-posta aracınız için CSV olarak dışa aktarmak için bu e-posta adresiyle giriş yapın. Ücretsizdir: Google, GitHub ya da bu adrese gönderdiğimiz bir kodla giriş yapın.",
      signIn: "Listenizi görmek için giriş yapın",
    },
    declined: {
      title: "Durduruldu",
      heading: "Tamam. Durduruldu.",
      body: (v: { email: string }) =>
        `Bu form artık ${v.email} adresine hiçbir şey gönderemez ve bu konuda size bir daha e-posta göndermeyiz. Bekleyen mesajlar silindi.`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) =>
        `Bu kayıt listesi durduruldu: artık kayıt kabul etmiyor ve bu konuda ${v.email} adresine bir daha e-posta göndermeyeceğiz. Listenin topladığı kayıtlar silindi.`,
      mixedBody: (v: { email: string }) =>
        `Bu formlar ve kayıt listeleri durduruldu; bunlarla ilgili ${v.email} adresine bir daha e-posta göndermeyeceğiz. Bekleyen mesajlar ve listelerin topladığı kayıtlar silindi.`,
    },
    unsubscribe: {
      title: "Abonelikten çık",
      heading: "Form gönderimleri artık bu adrese e-postayla gelmesin mi?",
      lead: (v: { email: string }) =>
        `sendm8, formlarınıza gelen mesajları artık ${v.email} adresine göndermeyecek. Mesajlar saklanmaya devam eder; giriş yaptıktan sonra e-postaları formun ayarlarından yeniden açabilirsiniz.`,
      stop: "E-postaları durdur",
      done: "Tamam. Artık gönderim e-postası yok.",
      doneBody: (v: { email: string }) =>
        `sendm8 artık form gönderimlerini ${v.email} adresine göndermeyecek. Gönderimler saklanmaya devam eder: okumak ya da e-postaları yeniden açmak için bu adresle giriş yapın.`,
      stopForm: "Bu form durdurulsun mu?",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "Bu liste durdurulsun mu?",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "Günlük özetler durdurulsun mu?",
      lead: (v: { email: string }) =>
        `sendm8, listenize kaç kişinin kaydolduğunu gösteren günlük özeti artık ${v.email} adresine göndermeyecek. İnsanlar yine kaydolabilir ve liste onları tutmaya devam eder. Özetleri yeniden açmak için bu adresle giriş yapın.`,
      done: "Tamam. Artık günlük özet yok.",
      doneBody: (v: { email: string }) =>
        `sendm8 artık ${v.email} adresine günlük özet göndermeyecek. İnsanlar yine kaydolabilir: listeyi görmek ya da özetleri yeniden açmak için bu adresle giriş yapın.`,
    },
    verdict: {
      title: "Spam mı, değil mi",
      spamHeading: "Bu mesaj spam olarak işaretlensin mi?",
      spamLead: (v: { form: string }) => `Mesaj ${v.form} formunun spam klasörüne taşınır ve aynı göndericiden bu forma gelecek bir sonraki mesajın da oraya düşme olasılığı artar.`,
      spam: "Spam olarak işaretle",
      notSpamHeading: "Bu mesaj gelen kutusuna taşınsın mı?",
      notSpamLead: (v: { form: string }) => `Mesaj ${v.form} formunun spam klasöründen çıkar ve aynı göndericiden gelecek bir sonraki mesajın yakalanma olasılığı azalır.`,
      notSpam: "Spam değil",
      spamDone: "Spam olarak işaretlendi.",
      spamDoneBody: (v: { form: string }) => `Mesaj artık ${v.form} formunun spam klasöründe.`,
      notSpamDone: "Gelen kutusuna taşındı.",
      notSpamDoneBody: (v: { form: string }) => `Mesaj artık ${v.form} formunun gelen kutusunda.`,
      delivering: "Mesaj, en baştan olması gerektiği gibi şimdi size iletiliyor.",
      undo: "Geri al",
      stuckHeading: "Bu mesaj buradan taşınamaz.",
      stuckBody: "Mesaj inceleme için bekletiliyor ya da artık ne gelen kutusunda ne de spam klasöründe. Görmek için giriş yapın.",
      expired: "Mesaj işaretleme bağlantıları bir ay geçerlidir. Mesajı panelinizden taşımak için giriş yapın.",
      signIn: "Giriş yap",
    },
    formEmails: {
      title: "Bu formun e-postaları",
      stopHeading: (v: { form: string }) => `${v.form} formunun e-postaları durdurulsun mu?`,
      stopLead: (v: { form: string; email: string }) => `sendm8, ${v.form} formuna gelen mesajları artık ${v.email} adresine göndermeyecek. Mesajlar saklanmaya devam eder, diğer formlarınız size yazmayı sürdürür ve bu bağlantı e-postaları yeniden açar.`,
      stop: "Bu formun e-postalarını durdur",
      offHeading: (v: { form: string }) => `${v.form} formunun e-postaları kapalı.`,
      offBody: (v: { email: string }) => `Yeni mesajlar saklanmaya devam eder, yalnızca e-postayla gönderilmez. Okumak için ${v.email} ile giriş yapın. Fikrinizi mi değiştirdiniz? E-postaları istediğiniz zaman bu bağlantıyla buradan yeniden açabilirsiniz.`,
      resume: "E-postaları yeniden aç",
      onHeading: (v: { form: string }) => `${v.form} formunun e-postaları yeniden açık.`,
      onBody: (v: { email: string }) => `Yeni mesajlar yeniden ${v.email} adresine gönderilecek. E-postalar kapalıyken gelenler gönderilmedi: okumak için bu adresle giriş yapın.`,
      signIn: "Mesajları okumak için giriş yapın",
      claimedHeading: "Bu form artık bir hesapta.",
      claimedBody: "Giriş yaptıktan sonra e-postalarını formun bildirim ayarlarından açıp kapatabilirsiniz.",
      settings: "Bildirim ayarlarını aç",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "Bu listenin günlük özetleri",
      stopHeading: (v: { list: string }) => `${v.list} listesinin günlük özetleri durdurulsun mu?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8, ${v.list} listesine kaç kişinin kaydolduğunu gösteren günlük özeti artık ${v.email} adresine göndermeyecek. İnsanlar yine kaydolabilir ve liste onları tutmaya devam eder; bu bağlantı özetleri yeniden açar.`,
      stop: "Bu özetleri durdur",
      offHeading: (v: { list: string }) => `${v.list} listesinin günlük özetleri kapalı.`,
      offBody: (v: { email: string }) =>
        `İnsanlar yine kaydolabilir ve liste onları tutmaya devam eder. Kimlerin kaydolduğunu görmek için ${v.email} ile giriş yapın. Fikrinizi mi değiştirdiniz? Özetleri istediğiniz zaman bu bağlantıyla buradan yeniden açabilirsiniz.`,
      resume: "Özetleri yeniden aç",
      onHeading: (v: { list: string }) => `${v.list} listesinin günlük özetleri yeniden açık.`,
      onBody: (v: { email: string }) => `Birilerinin kaydolduğu günlerde ${v.email} adresine yeniden özet gelecek.`,
      claimedHeading: "Bu liste artık bir hesapta.",
      claimedBody: "Giriş yaptıktan sonra günlük özetini listenin ayarlarından açıp kapatabilirsiniz.",
      dashboard: "Panelinizi açın",
    },
    confirmed: {
      title: "Onaylandı",
      heading: "Tamamdır. Postanız yolda.",
      body: (v: { email: string }) => `Gönderimler artık ${v.email} adresine gelecek; önce bekleyenler.`,
      pitch:
        "Bu e-posta adresiyle giriş yaptığınızda form bir hesaba taşınır: tüm mesajlar tek bir yerde, kontrol edebileceğiniz bir spam klasörü ve isterseniz Discord, Slack ya da Telegram bildirimleri. Ücretsizdir: Google, GitHub ya da bu adrese gönderdiğimiz bir kodla giriş yapın.",
      signIn: "Mesajlarınızı görmek için giriş yapın",
    },
    goLive: {
      heading: "Tek bir adım kaldı: web siteniz",
      body: "Web sitenizden henüz bir mesaj almadık. Formunuz zaten sitedeyse, kontrol etmek için yayındaki siteden kendinize bir mesaj gönderin. Değilse bu metni yapay zekâ aracınıza ya da sitenizi yapan kişiye verin:",
      html: "Ya da formu HTML ile kendiniz ekleyin",
    },
    openDashboard: {
      button: "Panelinizi açın",
      note: (v: { email: string; minutes: number }) => `Şifresiz olarak ${v.email} hesabıyla giriş yapar. Düğme ${`${v.minutes} dakika`} boyunca çalışır.`,
      pitch: "Formunuzla birlikte ücretsiz bir panel de gelir: tüm mesajlar tek bir yerde, kontrol edebileceğiniz bir spam klasörü ve isterseniz Discord, Slack ya da Telegram bildirimleri.",
      listPitch: "Listenizle birlikte ücretsiz bir panel de gelir: kimlerin kaydolduğunu görün, isteyenleri çıkarın ve listeyi kendi e-posta aracınız için CSV olarak dışa aktarın.",
      signedInOther: (v: { email: string; current: string }) =>
        `${v.current} olarak giriş yaptınız. ${v.email} adresinin formlarını ve listelerini bu hesaba almak için adresi Ayarlar → E-posta adresleri bölümünden ekleyin.`,
      attached: (v: { email: string }) => `${v.email} bir sendm8 hesabına ait. O hesaba her zamanki yönteminizle giriş yapın.`,
      title: "Giriş yap",
      expiredHeading: "Bu düğmenin süresi doldu.",
      expiredBody: "Onayladıktan sonra yalnızca birkaç dakika ve bir kez çalışır. Bunun yerine GitHub, Google ya da e-postayla gönderdiğimiz bir kodla giriş yapın.",
      attachedHeading: "Her zamanki gibi giriş yapın.",
      signedInHeading: "Başka bir hesapla giriş yapmışsınız.",
      signIn: "Giriş yap",
    },
    heardFrom: {
      title: "sendm8’i nereden duydunuz?",
      oneTap: "İsteğe bağlı, tek dokunuş.",
      choices: {
        search: "Arama motoru",
        ai_tool: "Bir yapay zekâ aracı (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Sosyal medya",
        friend: "Bir arkadaş ya da iş arkadaşı",
        article: "Bir blog yazısı ya da makale",
        other: "Başka bir yer",
      },
      thanks: "Teşekkürler, çok işimize yarar.",
      whichOne: "Hangisi?",
      optional: "(isteğe bağlı)",
      orTypeAnother: "Ya da başka birini yazın",
      anythingToAdd: "Eklemek istediğiniz bir şey var mı?",
      placeholderFriend: "Kime teşekkür edelim?",
      placeholderAi: "Hangisi?",
      placeholderOther: "Hangi site, yazı ya da kişi?",
      save: "Kaydet",
      saved: "Kaydedildi",
      expiredHeading: "Bu soru kapandı.",
      expiredBody: "Onayladıktan sonra birkaç dakika açık kalır ve tek bir yanıt alır. Onayladığınız şey her durumda çalışıyor.",
    },
    challenge: {
      title: "Kısa bir kontrol",
      heading: "Kısa bir kontrol.",
      lead: (v: { form: string }) => `${v.form} için mesajınız gönderilmeye hazır. Yalnızca insan olduğunuzdan emin olmamız gerekiyor.`,
      noScript: "Bu kontrol için JavaScript gerekiyor. Lütfen etkinleştirip sayfayı yenileyin.",
      send: "Mesajımı gönder",
      tooMany: "Çok fazla deneme yapıldı. Bir dakika bekleyip tekrar deneyin.",
      unavailable: "Kontrolü şu anda çalıştıramadık. Lütfen tekrar deneyin.",
      failed: "Kontrol geçilemedi. Lütfen tekrar deneyin.",
      expiredTitle: "Bağlantının süresi doldu",
      expiredHeading: "Bu kontrolün süresi doldu.",
      expiredBody: "Forma geri dönüp mesajınızı yeniden gönderin.",
    },
    ownForm: {
      title: "Formunuzdan spam mi geliyor?",
      heading: "Formunuz üzerinden spam mi alıyorsunuz?",
      lead: "Bu bağlantı, formunuz üzerinden gönderilen bir mesajla ilgili bir sendm8 e-postasından geldi. Kötüye kullanımı bildirmek, formu dolduran kişiyi değil formun kendisini bildirir; yani spamı durdurmaz.",
      fix: "Bu e-postaların gittiği adresle giriş yapın. Ücretsizdir ve formunuz orada bir spam klasörüyle sizi bekler: spamı oraya taşıyın, bir dahaki sefere o göndereni daha çabuk tanıyalım. Bu e-postaları günlük bir özete çevirebilir ya da kapatabilirsiniz de.",
      signIn: "Giriş yap ve düzelt",
      misused: "Formun kendisi kimlik avı, dolandırıcılık ya da başka bir kötüye kullanım için mi kullanılıyor?",
      report: "Formu bildir",
    },
    error: {
      title: "Gönderim başarısız",
      heading: "Mesaj iletilemedi.",
      slowDown: "Bir saniye, yavaş olun.",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "Kayıt başarısız",
    },
  },

  visitor: {
    rate_limited: "Biraz yavaş! Çok fazla gönderim yapıldı, bir dakika sonra tekrar deneyin.",
    form_not_found: "Bu form mevcut değil. Formun action URL'sini kontrol edin.",
    form_disabled: "Bu form devre dışı bırakıldı.",
    form_paused: "Bu form şu anda gönderim kabul etmiyor.",
    origin_not_allowed: "Bu form, bu web sitesinden gelen gönderimleri kabul etmiyor.",
    blocked: "Bu gönderim engellendi.",
    site_blocked: "Bu web sitesinden gönderimler engellendi.",
    new_endpoints_paused: "Yeni e-posta adresleri şimdilik duraklatıldı, bu yüzden bu mesaj gönderilmedi. Lütfen daha sonra tekrar deneyin.",
    domain_bouncing: "Bu adresin alan adına gönderdiğimiz e-postalar bugün geri dönüyor, bu yüzden oradaki yeni e-posta adresleri UTC gece yarısına kadar duraklatıldı ve bu mesaj gönderilmedi. Adresin doğru olduğunu kontrol edin veya yarın tekrar deneyin.",
    quota_exceeded: "Bu form aylık gönderim limitine ulaştı.",
    captcha_unavailable: "Captcha şu anda doğrulanamadı. Lütfen tekrar deneyin.",
    captcha_failed: "Lütfen captcha'yı tamamlayıp tekrar deneyin.",
    too_many_new_forms: "Şu anda çok fazla yeni form adresi oluşturuluyor. Yarın tekrar deneyin.",
    tor_not_allowed: "Bu form Tor üzerinden yapılan gönderimleri kabul etmiyor. Lütfen Tor olmadan tekrar gönderin.",
    unconfirmed_forms_waiting: "Bu e-posta adresinin onay bekleyen yeni formları zaten var. Gönderdiğimiz e-postalardaki bağlantılarla onları onaylayın (spam klasörüne de bakın) ya da bu adresle sendm8'e giriş yapın, sonra tekrar deneyin.",
    new_forms_paused: "Son bir saatte sendm8'de çok fazla yeni form adresi oluşturuldu, bu yüzden yenileri duraklatıldı. Bir saat sonra tekrar deneyin ya da hemen bir form oluşturmak için sendm8'e giriş yapın.",
    inbox_declined: "Bu e-posta adresinin sahibi, form gönderimlerinin kendisine gönderilmemesini istedi. Bu sizseniz, form kurmak için bu adresle sendm8'e giriş yapın.",
    internal_error: "Bizim tarafımızda bir sorun oluştu. Lütfen tekrar deneyin.",
    invalid_email: "Geçerli bir e-posta adresi girin.",
    list_not_found: "Bu kayıt listesi mevcut değil. Formun action URL'sini kontrol edin.",
    list_paused: "Bu liste şu anda kayıt kabul etmiyor.",
    list_full: "Bu liste dolu ve yeni kayıt kabul etmiyor.",
    list_waiting: "Bu liste yeni ve sahibi onaylayana kadar başka kayıt kabul edemiyor. Lütfen daha sonra tekrar deneyin.",
    email_required: "E-posta adresinizi girin.",
    disposable_email: (v: { domain: string }) => `Lütfen kalıcı bir adres kullanın: ${v.domain} adresleri geçicidir.`,
    payload_too_large: (v: { size: string }) => `Bir gönderim en fazla ${v.size} olabilir.`,
    field_too_large: (v: { field: string; size: string }) => `“${v.field}” alanı çok uzun (en fazla ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `“${v.file}” dosyası çok büyük. Dosyalar en fazla ${v.size} olabilir.`,
    too_many_files: (v: { n: number }) => `Bir gönderimde en fazla ${v.n} dosya olabilir.`,
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "Biraz yavaş! Çok fazla kayıt yapıldı, bir dakika sonra tekrar deneyin.",
    origin_not_allowed: "Bu liste, bu web sitesinden gelen kayıtları kabul etmiyor.",
    blocked: "Bu kayıt engellendi.",
    site_blocked: "Bu web sitesinden kayıtlar engellendi.",
    tor_not_allowed: "Bu liste Tor üzerinden yapılan kayıtları kabul etmiyor. Lütfen Tor olmadan tekrar deneyin.",
    new_endpoints_paused: "Yeni listeler şimdilik duraklatıldı, bu yüzden kaydınız yapılmadı. Lütfen daha sonra tekrar deneyin.",
    domain_bouncing: "Bu listenin sahibinin alan adına gönderdiğimiz e-postalar bugün geri dönüyor, bu yüzden oradaki yeni listeler UTC gece yarısına kadar duraklatıldı ve kaydınız yapılmadı. Yarın tekrar deneyin.",
    too_many_new_forms: "Şu anda çok fazla yeni form ve liste oluşturuluyor, bu yüzden bu yeni liste henüz başlayamıyor ve kaydınız yapılmadı. Yarın tekrar deneyin.",
    new_forms_paused:
      "Son bir saatte sendm8'de çok fazla yeni form ve liste oluşturuldu, bu yüzden yenileri duraklatıldı ve kaydınız yapılmadı. Bir saat sonra tekrar deneyin ya da hemen bir liste oluşturmak için sendm8'e giriş yapın.",
    unconfirmed_forms_waiting:
      "Bu e-posta adresinin onay bekleyen yeni formları ya da listeleri zaten var. Gönderdiğimiz e-postalardaki bağlantılarla onları onaylayın (spam klasörüne de bakın) ya da bu adresle sendm8'e giriş yapın, sonra tekrar deneyin.",
    inbox_declined: "Bu e-posta adresinin sahibi, kendisi adına kayıt listesi tutulmamasını istedi. Bu sizseniz, bir liste kurmak için bu adresle sendm8'e giriş yapın.",
    payload_too_large: (v: { size: string }) => `Bir kayıt en fazla ${v.size} olabilir.`,
  },

  thanks: {
    language: "Dil",
    title: "Teşekkürler",
    titleNamed: "Teşekkürler · {name}",
    sent: "Mesaj gönderildi",
    headingStrong: "Teşekkürler.",
    heading: "Mesajınız yolda.",
    body: "Mesajınız sitenin sahibine iletildi. Size dönmeleri gerekirse verdiğiniz bilgileri kullanacaklar.",
    bodyNamed: "Mesajınız {name} tarafına iletildi. Size dönmeleri gerekirse verdiğiniz bilgileri kullanacaklar.",
    pendingHeading: "Mesajınız kaydedildi.",
    pending: "Bu form yeni; site sahibi e-posta adresini onaylar onaylamaz mesajınız iletilecek.",
    ownerSent: "Bu form sizin mi? Onaylamanız için size e-postayla bir bağlantı gönderdik. Gelen kutunuza ve spam klasörünüze bakın.",
    ownerSending: "Bu form sizin mi? Onaylamanız için size e-postayla bir bağlantı gönderiyoruz. Gelen kutunuza ve spam klasörünüze bakın.",
    listSent: "Kaydoldunuz",
    listHeading: "Listedesiniz.",
    listBody: "Kaydolduğunuz için teşekkürler.",
    listBodyNamed: "{name} listesine kaydolduğunuz için teşekkürler.",
    listPosition: "Sıranız: {n}.",
    listOwnerSent: "Bu liste sizin mi? Onaylamanız için size e-postayla bir bağlantı gönderdik. Gelen kutunuza ve spam klasörünüze bakın.",
    listOwnerSending: "Bu liste sizin mi? Onaylamanız için size e-postayla bir bağlantı gönderiyoruz. Gelen kutunuza ve spam klasörünüze bakın.",
    back: "Geri",
    backTo: "{host} sitesine dön",
    received: "Alındı: {time}",
    justNow: "az önce",
    ref: "Referans",
    poweredBy: "{sendm8} ile çalışır",
    report: "Kötüye kullanımı bildir",
  },
};
