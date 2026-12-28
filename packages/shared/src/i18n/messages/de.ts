import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("de");
const messages = (n: number) => pl(n, { one: `${n} Nachricht`, other: `${n} Nachrichten` });
const waits = (n: number) => pl(n, { one: `${messages(n)} wartet`, other: `${messages(n)} warten` });
const newSubmissions = (n: number) => pl(n, { one: `${n} neue Einsendung`, other: `${n} neue Einsendungen` });
/** After "Bisher": "Bisher haben sich 3 Personen eingetragen." */
const signedUp = (n: number) => pl(n, { one: `hat sich ${n} Person eingetragen`, other: `haben sich ${n} Personen eingetragen` });
const newSignUps = (n: number) => pl(n, { one: `${n} neuer Eintrag`, other: `${n} neue Einträge` });
const signUps = (n: number) => pl(n, { one: `${n} Eintrag`, other: `${n} Einträge` });

export const de: Messages = {
  languageName: "Deutsch",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Ändern",
    notification: {
      subject: (v: { form: string }) => `Neue Einsendung: ${v.form}`,
      testPrefix: "[Test]",
      testTag: "Test",
      preheader: (v: { form: string }) => `${v.form} hat eine neue Einsendung erhalten.`,
      heading: (v: { form: string }) => `Post für ${v.form}.`,
      newMessage: (v: { site: string | null }) => (v.site ? `Neue Nachricht über das Formular auf ${v.site}` : "Neue Nachricht über Ihr Formular"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, von ${v.site}` : v.when),
      message: "Nachricht",
      leftBlank: "Nicht ausgefüllt",
      noFields: "Es wurden keine Felder übermittelt.",
      attachments: "Anhänge",
      attachmentsNote: "Download-Links laufen nach einer Woche ab. Die Dateien bleiben in Ihrem Dashboard.",
      claim: (v: { email: string }) =>
        `Dieses Formular gehört noch zu keinem Konto. Melden Sie sich mit ${v.email} an, dann zieht es in ein Konto um – mit allen bisherigen Nachrichten, einem Spam-Ordner und auf Wunsch Benachrichtigungen in Discord oder Slack. Das ist kostenlos.`,
      signIn: "Bei sendm8 anmelden",
      reply: (v: { email: string }) => `Antworten Sie einfach auf diese E-Mail, um ${v.email} zu antworten.`,
      open: "In sendm8 öffnen",
      settings: "Benachrichtigungseinstellungen",
      report: "Missbrauch melden",
      markSpam: "Als Spam markieren",
      stopForm: "E-Mails für dieses Formular stoppen",
      inviteHeading: "Sieht aus, als hätten Besucher Ihr Formular gefunden.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `Melden Sie sich kostenlos mit ${v.email} an (in einer Minute, mit Google, GitHub oder einem Code per E-Mail), dann zieht das Formular in ein Konto um: ${v.accountLimit} Einsendungen pro Monat statt ${v.limit}, ein Posteingang mit Suche und CSV-Export, ein Spam-Ordner zum Nachsehen sowie Webhooks oder Benachrichtigungen in Discord, Slack oder Telegram.`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `Formulareinsendungen auf ${v.site} bestätigen` : "Formulareinsendungen bestätigen"),
      preheader: (v: { waiting: number }) => `${waits(v.waiting)} auf Sie. Bestätigen Sie, um sie zu erhalten.`,
      tag: "Wartet auf Sie",
      heading: "Für Sie liegt Post bereit.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Ein Formular${v.site ? ` auf ${v.site}` : ""} ist so eingerichtet, dass es seine Einsendungen über sendm8 an ${v.email} schickt. ${waits(v.waiting)} bereits.`,
      scriptedHeading: "Für Sie wurde ein Formular eingerichtet.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Ein KI-Assistent oder ein Einrichtungsskript hat gerade ein Formular${v.site ? ` auf ${v.site}` : ""} für Sie eingerichtet und eine Testnachricht geschickt. Das Formular nutzt sendm8, das Ihnen per E-Mail weiterleitet, was Besucher darüber senden. Wenn Sie bestätigen, kommen Nachrichten von Ihrer Website an ${v.email} an.`,
      claimedSite: (v: { site: string }) => `Laut der Person, die es eingerichtet hat, ist das Formular für ${v.site}. Das haben wir nicht geprüft.`,
      button: "Bestätigen und zustellen",
      notMe: "Das bin ich nicht",
      notExpecting: (v: { notMe: string }) =>
        `Nicht damit gerechnet? Öffnen Sie den Link und wählen Sie „${v.notMe}“. Dann stoppen wir das Formular, und Sie hören nie wieder von uns dazu.`,
      tip: (v: { endpoint: string }) =>
        `Tipp: Damit Ihre Adresse nicht im Quelltext Ihrer Seite steht, verwenden Sie stattdessen ${v.endpoint} als action des Formulars.`,
      footer: "Sie erhalten diese E-Mail einmalig, weil bei einer Formulareinsendung diese Adresse angegeben wurde. Der Link läuft in 24 Stunden ab.",
      linkLabel: "Bestätigen (oder angeben, dass Sie es nicht sind)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `Anmeldeliste auf ${v.site} bestätigen` : "Anmeldeliste bestätigen"),
      preheader: (v: { waiting: number }) => `Bisher ${signedUp(v.waiting)}. Bestätigen Sie, dass die Liste Ihnen gehört.`,
      tag: "Wartet auf Sie",
      heading: "Auf Ihrer Liste tragen sich Leute ein.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Ein Anmeldeformular${v.site ? ` auf ${v.site}` : ""} führt seine Liste bei sendm8, für ${v.email}. Bisher ${signedUp(v.waiting)}.`,
      scriptedHeading: "Für Sie wurde eine Anmeldeliste eingerichtet.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Ein KI-Assistent oder ein Einrichtungsskript hat für Sie eine Anmeldeliste${v.site ? ` auf ${v.site}` : ""} eingerichtet, etwa eine Warteliste oder ein Newsletter-Feld, und eine Testadresse eingetragen. sendm8 führt die Liste für ${v.email}, damit Sie sie exportieren können.`,
      claimedSite: (v: { site: string }) => `Laut der Person, die sie eingerichtet hat, ist die Liste für ${v.site}. Das haben wir nicht geprüft.`,
      button: "Liste bestätigen",
      notExpecting: (v: { notMe: string }) =>
        `Nicht damit gerechnet? Öffnen Sie den Link und wählen Sie „${v.notMe}“. Dann stoppen wir die Liste, löschen ihre Einträge und schreiben Ihnen nie wieder dazu.`,
      noEmail:
        "sendm8 schreibt den Personen auf Ihrer Liste nie. Melden Sie sich mit dieser Adresse an, um zu sehen, wer sich eingetragen hat, und die Liste für Ihr eigenes E-Mail-Tool zu exportieren.",
      footer: "Sie erhalten diese E-Mail einmalig, weil ein Anmeldeformular diese Adresse als Inhaber angegeben hat. Der Link läuft in 24 Stunden ab.",
    },
    listSummary: {
      subject: (v: { total: number }) => `Ihre sendm8-Listen: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} in den letzten 24 Stunden.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "So sind Ihre Listen in den letzten 24 Stunden gewachsen.",
      growth: (v: { added: string; total: string }) => `${v.added} neu, ${v.total} insgesamt`,
      open: "Ihre Listen öffnen",
      unclaimed: (v: { email: string }) =>
        `Melden Sie sich mit ${v.email} an, um zu sehen, wer sich eingetragen hat, und die Liste zu exportieren. Das ist kostenlos.`,
      signIn: "Anmelden und Liste ansehen",
      noEmail: "sendm8 schreibt den Personen auf Ihrer Liste nie: Exportieren Sie sie und schreiben Sie ihnen aus Ihrem eigenen E-Mail-Tool.",
      footer: "Eine E-Mail pro Tag, und nur an Tagen, an denen sich jemand einträgt.",
      stop: "Diese Zusammenfassungen stoppen",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Noch offen: ${messages(v.waiting)}${v.site ? ` auf ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${waits(v.waiting)}. Bestätigen Sie, um sie zu erhalten. Dies ist die einzige Erinnerung.`,
      tag: "Erinnerung",
      heading: "Die Post Ihres Formulars stapelt sich.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Am ${v.date} haben wir gefragt, ob ${v.email} Einsendungen von einem Formular${v.site ? ` auf ${v.site}` : ""} erhalten soll. Bisher kam keine Antwort, und inzwischen ${pl(v.waiting, {
          one: `wartet ${messages(v.waiting)}`,
          other: `warten ${messages(v.waiting)}`,
        })}.`,
      notYours: (v: { notMe: string }) =>
        `Nicht Ihr Formular? Öffnen Sie den Link und wählen Sie „${v.notMe}“, dann wird das Formular endgültig gestoppt.`,
      footer: "Das ist die einzige Erinnerung, die wir zu diesem Formular senden. Der Link läuft in 24 Stunden ab.",
    },
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Noch offen: ${signUps(v.waiting)}${v.site ? ` auf ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `Bisher ${signedUp(v.waiting)}. Bestätigen Sie, dass die Liste Ihnen gehört. Dies ist die einzige Erinnerung.`,
      tag: "Erinnerung",
      heading: "Ihre Liste wartet noch auf Sie.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Am ${v.date} haben wir gefragt, ob eine Anmeldeliste${v.site ? ` auf ${v.site}` : ""} zu ${v.email} gehört. Bisher kam keine Antwort, und inzwischen ${signedUp(v.waiting)}.`,
      cap: (v: { limit: string }) =>
        `Bis Sie sie bestätigen, nimmt die Liste höchstens ${v.limit} Personen auf. Wer sich danach eintragen möchte, wird gebeten, es später erneut zu versuchen.`,
      notYours: (v: { notMe: string }) =>
        `Nicht Ihre Liste? Öffnen Sie den Link und wählen Sie „${v.notMe}“. Dann stoppen wir die Liste und löschen ihre Einträge.`,
      footer: "Das ist die einzige Erinnerung, die wir zu dieser Liste senden. Der Link läuft in 24 Stunden ab.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Ihr Formular${v.site ? ` auf ${v.site}` : ""} hat sein Monatslimit erreicht`
          : `Ihr Formular${v.site ? ` auf ${v.site}` : ""} hat ${v.used} von ${v.limit} kostenlosen Einsendungen verbraucht`,
      preheader: (v: { full: boolean }) =>
        v.full
          ? "Neue Einsendungen werden abgewiesen. Melden Sie sich an, um das Limit anzuheben."
          : "Melden Sie sich an, um das Limit anzuheben, bevor es erreicht ist.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Limit erreicht" : `${v.used} von ${v.limit} verbraucht`),
      heading: (v: { full: boolean }) => (v.full ? "Ihr Formular hat sein Monatslimit erreicht." : "Ihr Formular ist gefragt."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Ihr sendm8-Formular${v.site ? ` auf ${v.site}` : ""} hat alle ${v.limit} kostenlosen Einsendungen dieses Monats verbraucht. Neue Einsendungen werden deshalb bis zum Monatsersten abgewiesen – oder bis Sie sich anmelden.`
          : `Ihr sendm8-Formular${v.site ? ` auf ${v.site}` : ""} hat ${v.used} der ${v.limit} kostenlosen Einsendungen verbraucht, die ein Formular ohne Konto pro Monat erhält. Ist das Limit erreicht, werden neue Einsendungen abgewiesen.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `Die Anmeldung mit ${v.email} ist kostenlos, dauert eine Minute (mit Google, GitHub oder einem Code per E-Mail) und hebt das Limit auf ${v.accountLimit} Einsendungen pro Monat an. Ihr Formular zieht in ein Dashboard mit allen Einsendungen, Suche und CSV-Export und kann außerdem an Discord, Slack, Telegram oder einen Webhook senden.`,
      instant: (v: { perDay: number; hour: string }) =>
        `${pl(v.perDay, {
          one: `Ohne Konto wird pro Tag nur ${v.perDay} E-Mail sofort verschickt.`,
          other: `Ohne Konto werden pro Tag nur ${v.perDay} E-Mails sofort verschickt.`,
        })} Alle weiteren kommen gesammelt in einer Zusammenfassung um ${v.hour}.`,
      button: "Anmelden und Limit anheben",
      otherAddress:
        "Sie können sich mit dieser Adresse nicht anmelden? Melden Sie sich mit einem beliebigen Konto an und fügen Sie sie dann unter „Einstellungen → E-Mail-Adressen“ hinzu. Sobald sie bestätigt ist, zieht das Formular um.",
      footer: "Wir senden diese E-Mail höchstens zweimal pro Formular und Monat: einmal kurz vor dem Limit und einmal, wenn es erreicht ist.",
    },
    spam: {
      subject: (v: { total: number }) =>
        pl(v.total, {
          one: `${messages(v.total)} ist in Ihrem Spam-Ordner gelandet`,
          other: `${messages(v.total)} sind in Ihrem Spam-Ordner gelandet`,
        }),
      headline: (v: { total: number }) =>
        pl(v.total, {
          one: `${messages(v.total)} ist diese Woche im Spam gelandet.`,
          other: `${messages(v.total)} sind diese Woche im Spam gelandet.`,
        }),
      keptOut: (_v: { total: number }) => "Wir haben sie aus Ihrem Posteingang ferngehalten.",
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? pl(v.total, {
              one: "Sie wirkte eindeutig, aber Filter können sich irren.",
              other: "Alle wirkten eindeutig, aber Filter können sich irren.",
            })
          : v.borderline === 1
            ? pl(v.total, {
                one: "Es war ein Grenzfall – ein kurzer Blick lohnt sich.",
                other: "Eine davon war ein Grenzfall – ein kurzer Blick lohnt sich.",
              })
            : `${v.borderline} davon waren Grenzfälle – ein kurzer Blick lohnt sich.`,
      inSpam: (v: { n: number }) => `${v.n} im Spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: `${v.n} Grenzfall`, other: `${v.n} Grenzfälle` }),
      reviewFolder: "Spam-Ordner dieses Formulars prüfen",
      reviewButton: "Spam prüfen",
      unclaimed: (v: { total: number }) =>
        pl(v.total, {
          one: "Melden Sie sich mit dieser E-Mail-Adresse an, um sie anzusehen und bei Bedarf zurück in Ihren Posteingang zu holen.",
          other: "Melden Sie sich mit dieser E-Mail-Adresse an, um sie anzusehen und echte Nachrichten zurück in Ihren Posteingang zu holen.",
        }),
      signInButton: "Anmelden und prüfen",
      footer: (v: { days: number }) =>
        `Sie erhalten diese E-Mail höchstens einmal pro Woche und nur, wenn etwas im Spam landet. Spam wird ${pl(v.days, { one: `${v.days} Tag`, other: `${v.days} Tage` })} aufbewahrt und dann gelöscht.`,
      notSpam: "Kein Spam",
      notSpamHint: "Die knappsten Fälle stehen unten. Ist etwas Echtes dabei? Über „Kein Spam“ kommt es in Ihren Posteingang und wird Ihnen zugestellt.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} nähert sich seinem Monatslimit`,
      preheader: "Am Limit werden neue Einsendungen bis zum 1. abgewiesen.",
      tag: "Fast am Limit",
      heading: "Ein Formular ist fast an seinem Monatslimit.",
      lead: (v: { limit: string }) => `Jedes Formular nimmt ${v.limit} Einsendungen pro Kalendermonat (UTC) an. Bisher in diesem Monat:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} von ${v.limit}`,
      atCap: "Am Limit werden neue Einsendungen abgewiesen, nicht zurückgestellt: Besucher sehen eine Fehlermeldung, dass das Formular sein Monatslimit erreicht hat. Am 1. beginnt die Zählung neu.",
      fix: "Spam zählt mit. Füllt ein Bot ein Formular aus, sehen Sie das in seinem Spam-Ordner, und ein Honeypot-Feld, ein Captcha oder eine Liste erlaubter Websites in den Einstellungen des Formulars stoppen ihn. Sind die Nachrichten echt und brauchen Sie mehr, können Sie sendm8 ohne Limit selbst hosten.",
      button: "Spam-Ordner prüfen",
      footer: "Wir schicken das höchstens einmal im Monat.",
    },
    needMore: {
      ask: "Brauchen Sie mehr?",
      tell: "Sagen Sie uns, welche Extras Sie gern hätten und ob Sie dafür etwa 12 $ im Monat bezahlen würden",
      subject: "Mehr von sendm8",
      need: "Was hätten Sie gern: automatische Antworten an Ihre Besucher, kein sendm8-Branding oder höhere Limits? Noch gibt es nichts davon, und alles, was heute kostenlos ist, bleibt kostenlos.",
      pay: "Würden Sie dafür etwa 12 $ im Monat bezahlen?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `Ihr sendm8-Dateispeicher: ${v.used} von ${v.limit} belegt`,
      tag: "Speicher",
      heading: "Ihr Dateispeicher wird voll.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `Über Ihre Formulare hochgeladene Dateien belegen ${v.used} der ${v.limit}, die Ihr Konto hat.`
          : `Über Ihr Formular hochgeladene Dateien belegen ${v.used} der ${v.limit}, die ein Formular ohne Konto hat.`,
      atCap: "Ist er voll, kommen Nachrichten weiter an, aber die mitgeschickten Dateien werden nicht gespeichert.",
      fixAccount: "Wenn Sie Nachrichten löschen, die Sie nicht mehr brauchen, werden auch ihre Dateien gelöscht und der Platz wird frei.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Melden Sie sich kostenlos mit ${v.email} an, dann zählen neue Dateien zu den ${v.accountLimit} eines Kontos. Dort können Sie auch alte Nachrichten löschen und so den Platz ihrer Dateien freigeben.`,
      buttonAccount: "Zu Ihren Formularen",
      buttonUnclaimed: "Anmelden",
      footer: "Wir schicken das höchstens einmal im Monat, solange der Speicher zu über 80 % belegt ist.",
    },
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list} ist voll` : `${v.list} ist fast voll`),
      preheader: (v: { full: boolean }): string => (v.full ? "Neue Einträge werden abgewiesen." : "Ist sie voll, werden neue Einträge abgewiesen."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Voll" : `${v.count} von ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "Ihre Liste ist voll." : "Ihre Liste ist fast voll."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `Auf ${v.list} stehen ${v.limit} Personen, mehr kann sie nicht aufnehmen. Neue Einträge werden abgewiesen: Wer sich eintragen möchte, erfährt, dass die Liste voll ist.`
          : `Auf ${v.list} stehen ${v.count} Personen, Platz ist für ${v.limit}. Danach werden neue Einträge abgewiesen: Wer sich eintragen möchte, erfährt, dass die Liste voll ist.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Melden Sie sich kostenlos mit ${v.email} an, dann zieht die Liste in ein Konto um, wo sie ${v.accountLimit} Personen aufnehmen kann. Dort sehen Sie, wer sich eingetragen hat, und können die Liste exportieren.`,
      fixAccount:
        "Exportieren Sie die Liste und entfernen Sie alle, die nicht mehr darauf stehen müssen, oder übertragen Sie sie in Ihr eigenes E-Mail-Tool. Brauchen Sie eine größere Liste, können Sie sendm8 ohne Limit selbst hosten.",
      buttonUnclaimed: "Anmelden und Limit anheben",
      buttonAccount: "Ihre Liste öffnen",
      footer: "Wir senden diese E-Mail höchstens zweimal pro Liste und Monat: einmal, wenn sie fast voll ist, und einmal, wenn sie voll ist.",
    },
    digest: {
      subject: (v: { total: number }) => `Ihre sendm8-Zusammenfassung: ${newSubmissions(v.total)}`,
      preheader: (v: { total: number }) => `Heute: ${newSubmissions(v.total)}.`,
      heading: (v: { total: number }) => `${newSubmissions(v.total)}.`,
      intro: "Das ist seit Ihrer letzten Zusammenfassung eingegangen.",
      more: (v: { n: number }) => `…und ${v.n} weitere in Ihrem Dashboard.`,
      noFields: "(keine Felder)",
      footer: "Lieber sofort? Hinterlegen Sie Ihren eigenen Resend-Schlüssel für unbegrenzt viele Sofort-E-Mails.",
      settings: "E-Mail-Einstellungen",
      instantCap: (v: { perDay: number }) =>
        `Warum eine Zusammenfassung? An einem Tag wurde das Tageslimit von ${v.perDay} Sofort-E-Mails des gemeinsamen sendm8-Absenders erreicht, also haben die übrigen Nachrichten auf diese E-Mail gewartet.`,
      instantCapFix: "Ihr eigener Resend-Schlüssel hebt das Limit auf (unter „Email & BYOK“ im Dashboard). Discord, Slack, Telegram und Webhooks sind nie begrenzt.",
      instantCapFixUnclaimed: "Melden Sie sich kostenlos an, dann können Sie einen eigenen Resend-Schlüssel hinterlegen, der das Limit aufhebt, oder jede Nachricht in Discord, Slack, Telegram oder per Webhook erhalten – die sind nie begrenzt.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} ist Ihr sendm8-Anmeldecode`,
      preheader: (v: { minutes: number }) => `Geben Sie ihn auf der Anmeldeseite ein. Er gilt einmal, ${pl(v.minutes, { one: "1 Minute", other: `${v.minutes} Minuten` })} lang.`,
      heading: "Ihr Anmeldecode",
      lead: (v: { email: string }) => `Geben Sie diesen Code auf der Anmeldeseite von sendm8 ein, um sich als ${v.email} anzumelden.`,
      codeLabel: "Anmeldecode",
      expires: (v: { minutes: number }) => `Er gilt einmal, ${pl(v.minutes, { one: "1 Minute", other: `${v.minutes} Minuten` })} lang.`,
      notYou: "Nicht angefordert? Dann können Sie diese E-Mail ignorieren. Ohne den Code kann sich niemand anmelden, und er verfällt von selbst.",
      footer: "Sie erhalten diese E-Mail, weil jemand sich mit dieser Adresse bei sendm8 anmelden wollte.",
    },
    signInAttached: {
      subject: "Anmelden bei sendm8",
      preheader: "Diese Adresse gehört zu einem sendm8-Konto und erhält deshalb keine Anmeldecodes.",
      heading: "Melden Sie sich wie gewohnt an.",
      lead: (v: { email: string }) => `Jemand hat einen sendm8-Anmeldecode für ${v.email} angefordert. Diese Adresse ist mit einem sendm8-Konto verknüpft, deshalb senden wir ihr keine Codes.`,
      fix: "Melden Sie sich bei diesem Konto so an, wie Sie es gewohnt sind. Dort finden Sie seine Formulare.",
      button: "Zur Anmeldung",
      notYou: "Nicht angefordert? Dann können Sie diese E-Mail ignorieren. Es hat sich nichts geändert.",
      footer: "Sie erhalten diese E-Mail, weil jemand sich mit dieser Adresse bei sendm8 anmelden wollte.",
    },
  },

  page: {
    languagePage: {
      title: "E-Mail-Sprache",
      heading: "In welcher Sprache sollen wir Ihnen schreiben?",
      lead: (v: { email: string }) => `Wählen Sie die Sprache der E-Mails, die sendm8 an ${v.email} zu Formularen ohne Konto schickt.`,
      saved: "Gespeichert. Ab jetzt schreiben wir Ihnen in dieser Sprache.",
      none: "Hier gibt es nichts zu ändern: Die Formulare dieser Adresse liegen jetzt in einem Konto, und Konto-E-Mails gibt es vorerst nur auf Englisch.",
    },
    poweredBy: (v: { sendm8: string }) => `Bereitgestellt von ${v.sendm8}`,
    language: "Sprache",
    back: (v: { host: string }) => `Zurück zu ${v.host}`,
    goBack: "Zurück",
    expired: {
      title: "Link abgelaufen",
      heading: "Dieser Link hat ausgedient.",
      body: "Bestätigungslinks gelten 24 Stunden und funktionieren nur einmal. Falls wir Ihnen schon einen neueren geschickt haben, nehmen Sie den. Mit der nächsten Einsendung kommt ein neuer.",
      resendBody: "Bestätigungslinks gelten 24 Stunden. Wir können einen neuen an dieselbe Adresse schicken.",
      resend: "Neuen Link schicken",
      listBody: "Bestätigungslinks gelten 24 Stunden und funktionieren nur einmal. Falls wir Ihnen schon einen neueren geschickt haben, nehmen Sie den. Mit dem nächsten Eintrag kommt ein neuer.",
    },
    resend: {
      title: "Neuer Link verschickt",
      heading: "Schauen Sie in Ihr Postfach.",
      body: "Wir haben einen neuen Bestätigungslink an dieselbe Adresse geschickt. Er gilt 24 Stunden. Ist er in ein paar Minuten nicht da, sehen Sie im Spam-Ordner nach.",
      failedTitle: "Link nicht verschickt",
      failedHeading: "Wir konnten keinen neuen Link schicken.",
      failedBody: "Versuchen Sie es morgen noch einmal. Oder melden Sie sich mit dieser Adresse bei sendm8 an: Dann kommt das Formular in Ihr Konto, und die wartenden Nachrichten werden zugestellt.",
      failedBodyList:
        "Versuchen Sie es morgen noch einmal. Oder melden Sie sich mit dieser Adresse bei sendm8 an: Dann kommt die Liste in Ihr Konto, mit allen, die sich eingetragen haben.",
    },
    confirm: {
      title: "Formulareinsendungen bestätigen",
      heading: "Diese Nachrichten an Sie zustellen?",
      lead: (v: { email: string }) => `Ein Formular auf einer Website möchte seine Einsendungen an ${v.email} senden.`,
      yes: "Ja, zustellen",
      no: "Das bin ich nicht – stoppen",
    },
    confirmList: {
      title: "Anmeldeliste bestätigen",
      heading: "Ist das Ihre Liste?",
      lead: (v: { email: string }) => `Ein Anmeldeformular auf einer Website führt seine Liste der Einträge für ${v.email}.`,
      yes: "Ja, das ist meine",
    },
    confirmedList: {
      heading: "Alles klar. Ihre Liste ist live.",
      body: (v: { email: string }) =>
        `Die Liste gehört jetzt ${v.email}. An Tagen, an denen sich jemand einträgt, bekommen Sie eine kurze Zusammenfassung. sendm8 schreibt den Personen darauf nie.`,
      pitch:
        "Melden Sie sich mit dieser E-Mail-Adresse an, um zu sehen, wer sich eingetragen hat, Personen auf Wunsch zu entfernen und die Liste als CSV für Ihr eigenes E-Mail-Tool zu exportieren. Kostenlos: Melden Sie sich mit Google, GitHub oder einem Code an, den wir an diese Adresse senden.",
      signIn: "Anmelden und Liste ansehen",
    },
    declined: {
      title: "Gestoppt",
      heading: "Erledigt. Das Formular ist gestoppt.",
      body: (v: { email: string }) =>
        `Dieses Formular kann nichts mehr an ${v.email} senden, und wir schreiben Ihnen nicht mehr dazu. Wartende Nachrichten wurden gelöscht.`,
    },
    declinedList: {
      body: (v: { email: string }) =>
        `Diese Anmeldeliste ist gestoppt: Sie nimmt keine Einträge mehr an, und wir schreiben ${v.email} nicht mehr dazu. Die gesammelten Einträge wurden gelöscht.`,
      mixedBody: (v: { email: string }) =>
        `Diese Formulare und Anmeldelisten sind gestoppt, und wir schreiben ${v.email} nicht mehr dazu. Wartende Nachrichten und die Einträge der Listen wurden gelöscht.`,
    },
    unsubscribe: {
      title: "Abmelden",
      heading: "Keine Einsendungen mehr an diese Adresse mailen?",
      lead: (v: { email: string }) =>
        `sendm8 schickt dann keine Nachrichten Ihrer Formulare mehr an ${v.email}. Sie bleiben gespeichert, und Sie können die E-Mails nach der Anmeldung in den Einstellungen des Formulars wieder einschalten.`,
      stop: "E-Mails stoppen",
      done: "Erledigt. Keine E-Mails zu Einsendungen mehr.",
      doneBody: (v: { email: string }) =>
        `sendm8 schickt keine Einsendungen mehr an ${v.email}. Sie bleiben gespeichert: Melden Sie sich mit dieser Adresse an, um sie zu lesen oder die E-Mails wieder einzuschalten.`,
      stopForm: "Dieses Formular stoppen?",
      stopList: "Diese Liste stoppen?",
    },
    unsubscribeList: {
      heading: "Die täglichen Zusammenfassungen stoppen?",
      lead: (v: { email: string }) =>
        `sendm8 schickt ${v.email} dann nicht mehr täglich die Zahl der Personen, die sich auf Ihrer Liste eingetragen haben. Man kann sich weiter eintragen, und die Liste behält alle Einträge. Melden Sie sich mit dieser Adresse an, um die Zusammenfassungen wieder einzuschalten.`,
      done: "Erledigt. Keine täglichen Zusammenfassungen mehr.",
      doneBody: (v: { email: string }) =>
        `sendm8 schickt keine täglichen Zusammenfassungen mehr an ${v.email}. Man kann sich weiter eintragen: Melden Sie sich mit dieser Adresse an, um die Liste zu sehen oder die Zusammenfassungen wieder einzuschalten.`,
    },
    verdict: {
      title: "Spam oder nicht",
      spamHeading: "Diese Nachricht als Spam markieren?",
      spamLead: (v: { form: string }) => `Sie wandert in den Spam-Ordner von ${v.form}, und die nächste Nachricht desselben Absenders an dieses Formular landet eher auch dort.`,
      spam: "Als Spam markieren",
      notSpamHeading: "Diese Nachricht in den Posteingang verschieben?",
      notSpamLead: (v: { form: string }) => `Sie kommt aus dem Spam-Ordner von ${v.form} heraus, und die nächste Nachricht desselben Absenders wird seltener aussortiert.`,
      notSpam: "Kein Spam",
      spamDone: "Als Spam markiert.",
      spamDoneBody: (v: { form: string }) => `Sie liegt jetzt im Spam-Ordner von ${v.form}.`,
      notSpamDone: "In den Posteingang verschoben.",
      notSpamDoneBody: (v: { form: string }) => `Sie liegt jetzt im Posteingang von ${v.form}.`,
      delivering: "Sie wird Ihnen jetzt zugestellt, wie es von Anfang an hätte sein sollen.",
      undo: "Rückgängig",
      stuckHeading: "Diese Nachricht lässt sich hier nicht verschieben.",
      stuckBody: "Sie wird gerade geprüft oder liegt weder im Posteingang noch im Spam. Melden Sie sich an, um sie zu sehen.",
      expired: "Links zum Markieren einer Nachricht gelten einen Monat. Melden Sie sich an, um sie im Dashboard zu verschieben.",
      signIn: "Anmelden",
    },
    formEmails: {
      title: "E-Mails für dieses Formular",
      stopHeading: (v: { form: string }) => `E-Mails für ${v.form} stoppen?`,
      stopLead: (v: { form: string; email: string }) => `sendm8 schickt die Nachrichten, die ${v.form} erhält, dann nicht mehr an ${v.email}. Die Nachrichten bleiben gespeichert, Ihre anderen Formulare mailen Ihnen weiter, und über denselben Link schalten Sie die E-Mails wieder ein.`,
      stop: "E-Mails für dieses Formular stoppen",
      offHeading: (v: { form: string }) => `Die E-Mails für ${v.form} sind aus.`,
      offBody: (v: { email: string }) => `Neue Nachrichten werden weiter gespeichert, nur nicht mehr gemailt. Melden Sie sich mit ${v.email} an, um sie zu lesen. Doch anders entschieden? Über denselben Link schalten Sie sie hier jederzeit wieder ein.`,
      resume: "E-Mails wieder einschalten",
      onHeading: (v: { form: string }) => `Die E-Mails für ${v.form} sind wieder an.`,
      onBody: (v: { email: string }) => `Neue Nachrichten gehen wieder an ${v.email}. Was in der Zwischenzeit kam, wurde nicht gemailt: Melden Sie sich mit dieser Adresse an, um es zu lesen.`,
      signIn: "Anmelden und Nachrichten lesen",
      claimedHeading: "Dieses Formular gehört jetzt zu einem Konto.",
      claimedBody: "Schalten Sie seine E-Mails nach der Anmeldung in den Benachrichtigungseinstellungen des Formulars ein oder aus.",
      settings: "Benachrichtigungseinstellungen öffnen",
    },
    listSummaries: {
      title: "Tägliche Zusammenfassungen für diese Liste",
      stopHeading: (v: { list: string }) => `Tägliche Zusammenfassungen für ${v.list} stoppen?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 schickt ${v.email} dann nicht mehr täglich die Zahl der Personen, die sich bei ${v.list} eingetragen haben. Man kann sich weiter eintragen, die Liste behält alle Einträge, und über denselben Link schalten Sie die Zusammenfassungen wieder ein.`,
      stop: "Diese Zusammenfassungen stoppen",
      offHeading: (v: { list: string }) => `Die täglichen Zusammenfassungen für ${v.list} sind aus.`,
      offBody: (v: { email: string }) =>
        `Man kann sich weiter eintragen, und die Liste behält alle Einträge. Melden Sie sich mit ${v.email} an, um zu sehen, wer sich eingetragen hat. Doch anders entschieden? Über denselben Link schalten Sie die Zusammenfassungen hier jederzeit wieder ein.`,
      resume: "Zusammenfassungen wieder einschalten",
      onHeading: (v: { list: string }) => `Die täglichen Zusammenfassungen für ${v.list} sind wieder an.`,
      onBody: (v: { email: string }) => `${v.email} bekommt wieder eine Zusammenfassung an Tagen, an denen sich jemand einträgt.`,
      claimedHeading: "Diese Liste gehört jetzt zu einem Konto.",
      claimedBody: "Schalten Sie ihre tägliche Zusammenfassung nach der Anmeldung in den Einstellungen der Liste ein oder aus.",
      dashboard: "Dashboard öffnen",
    },
    confirmed: {
      title: "Bestätigt",
      heading: "Alles klar. Die Post ist unterwegs.",
      body: (v: { email: string }) => `Einsendungen gehen ab jetzt an ${v.email} – angefangen mit denen, die schon gewartet haben.`,
      pitch:
        "Melden Sie sich mit dieser E-Mail-Adresse an, und das Formular zieht in ein Konto um: alle Nachrichten an einem Ort, ein Spam-Ordner, den Sie prüfen können, und auf Wunsch Benachrichtigungen in Discord, Slack oder Telegram. Kostenlos: Melden Sie sich mit Google, GitHub oder einem Code an, den wir an diese Adresse senden.",
      signIn: "Anmelden und Nachrichten ansehen",
    },
    goLive: {
      heading: "Nur eins fehlt noch: Ihre Website",
      body: "Von Ihrer Website ist noch keine Nachricht angekommen. Ist das Formular dort schon eingebaut, schicken Sie sich zur Probe eine Nachricht über die veröffentlichte Website. Wenn nicht, geben Sie diesen Text Ihrem KI-Tool oder der Person, die Ihre Website baut:",
      html: "Oder das Formular selbst mit HTML einbauen",
    },
    openDashboard: {
      button: "Dashboard öffnen",
      note: (v: { email: string; minutes: number }) => `Meldet Sie als ${v.email} an, ganz ohne Passwort. Der Knopf funktioniert ${pl(v.minutes, { one: "1 Minute", other: `${v.minutes} Minuten` })} lang.`,
      pitch: "Zu Ihrem Formular gehört auch ein kostenloses Dashboard: alle Nachrichten an einem Ort, ein Spam-Ordner, den Sie prüfen können, und auf Wunsch Benachrichtigungen in Discord, Slack oder Telegram.",
      listPitch: "Zu Ihrer Liste gehört auch ein kostenloses Dashboard: Sehen Sie, wer sich eingetragen hat, entfernen Sie Personen auf Wunsch und exportieren Sie die Liste als CSV für Ihr eigenes E-Mail-Tool.",
      signedInOther: (v: { email: string; current: string }) =>
        `Sie sind als ${v.current} angemeldet. Um die Formulare und Listen von ${v.email} in dieses Konto zu holen, fügen Sie die Adresse unter „Einstellungen → E-Mail-Adressen“ hinzu.`,
      attached: (v: { email: string }) => `${v.email} gehört zu einem sendm8-Konto. Melden Sie sich bei diesem Konto so an, wie Sie es gewohnt sind.`,
      title: "Anmelden",
      expiredHeading: "Dieser Knopf ist abgelaufen.",
      expiredBody: "Er funktioniert einmal, für ein paar Minuten nach dem Bestätigen. Melden Sie sich stattdessen an: mit GitHub, Google oder einem Code, den wir Ihnen per E-Mail schicken.",
      attachedHeading: "Melden Sie sich wie gewohnt an.",
      signedInHeading: "Sie sind bei einem anderen Konto angemeldet.",
      signIn: "Anmelden",
    },
    heardFrom: {
      title: "Wie haben Sie von sendm8 erfahren?",
      oneTap: "Optional, ein Tippen genügt.",
      choices: {
        search: "Suchmaschine",
        ai_tool: "Ein KI-Tool (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Soziale Medien",
        friend: "Freunde oder Kollegen",
        article: "Ein Blogbeitrag oder Artikel",
        other: "Etwas anderes",
      },
      thanks: "Danke, das hilft uns.",
      whichOne: "Welcher?",
      optional: "(optional)",
      orTypeAnother: "Oder einen anderen eingeben",
      anythingToAdd: "Noch etwas hinzuzufügen?",
      placeholderFriend: "Wem dürfen wir danken?",
      placeholderAi: "Welcher?",
      placeholderOther: "Welche Website, welcher Beitrag, welche Person?",
      save: "Speichern",
      saved: "Gespeichert",
      expiredHeading: "Diese Frage ist geschlossen.",
      expiredBody: "Sie ist nach dem Bestätigen ein paar Minuten lang offen und nimmt eine Antwort an. Was Sie bestätigt haben, ist so oder so aktiv.",
    },
    challenge: {
      title: "Kurze Prüfung",
      heading: "Nur eine kurze Prüfung.",
      lead: (v: { form: string }) => `Ihre Nachricht an ${v.form} ist startklar. Wir müssen nur kurz sicherstellen, dass Sie ein Mensch sind.`,
      noScript: "Diese Prüfung braucht JavaScript. Bitte aktivieren Sie es und laden Sie die Seite neu.",
      send: "Nachricht senden",
      tooMany: "Zu viele Versuche. Warten Sie eine Minute und versuchen Sie es erneut.",
      unavailable: "Die Prüfung konnte gerade nicht ausgeführt werden. Bitte versuchen Sie es erneut.",
      failed: "Das hat nicht geklappt. Bitte versuchen Sie die Prüfung noch einmal.",
      expiredTitle: "Link abgelaufen",
      expiredHeading: "Diese Prüfung ist abgelaufen.",
      expiredBody: "Gehen Sie zurück zum Formular und senden Sie Ihre Nachricht erneut.",
    },
    ownForm: {
      title: "Spam über Ihr Formular?",
      heading: "Bekommen Sie Spam über Ihr Formular?",
      lead: "Dieser Link stammt aus einer sendm8-E-Mail über eine Nachricht, die über Ihr Formular kam. Eine Missbrauchsmeldung meldet das Formular selbst, nicht die Person, die es ausgefüllt hat – den Spam stoppt sie also nicht.",
      fix: "Melden Sie sich mit der Adresse an, an die diese E-Mails gehen. Das ist kostenlos, und dort finden Sie Ihr Formular mit einem Spam-Ordner: Verschieben Sie Spam dorthin, dann erkennen wir diesen Absender beim nächsten Mal schneller. Sie können diese E-Mails auch auf eine tägliche Zusammenfassung umstellen oder abschalten.",
      signIn: "Anmelden und aufräumen",
      misused: "Wird das Formular selbst für Phishing, Betrug oder anderen Missbrauch verwendet?",
      report: "Formular melden",
    },
    error: {
      title: "Nicht gesendet",
      heading: "Das hat nicht geklappt.",
      slowDown: "Moment mal.",
      listTitle: "Eintrag nicht gesendet",
    },
  },

  visitor: {
    rate_limited: "Langsam! Zu viele Einsendungen. Versuchen Sie es in einer Minute erneut.",
    form_not_found: "Dieses Formular existiert nicht. Prüfen Sie die action-URL des Formulars.",
    form_disabled: "Dieses Formular wurde deaktiviert.",
    form_paused: "Dieses Formular nimmt gerade keine Einsendungen an.",
    origin_not_allowed: "Dieses Formular nimmt keine Einsendungen von dieser Website an.",
    blocked: "Diese Einsendung wurde blockiert.",
    site_blocked: "Einsendungen von dieser Website wurden blockiert.",
    new_endpoints_paused: "Neue E-Mail-Endpunkte sind vorübergehend pausiert, daher wurde diese Nachricht nicht gesendet. Bitte versuchen Sie es später erneut.",
    domain_bouncing: "Unsere E-Mails an die Domain dieser Adresse kommen heute als unzustellbar zurück, daher sind neue E-Mail-Endpunkte dort bis Mitternacht UTC pausiert, und diese Nachricht wurde nicht gesendet. Prüfen Sie die Adresse oder versuchen Sie es morgen erneut.",
    quota_exceeded: "Dieses Formular hat sein monatliches Limit an Einsendungen erreicht.",
    captcha_unavailable: "Das Captcha konnte gerade nicht geprüft werden. Bitte versuchen Sie es erneut.",
    captcha_failed: "Bitte lösen Sie das Captcha und versuchen Sie es erneut.",
    too_many_new_forms: "Gerade werden zu viele neue Formulare angelegt. Versuchen Sie es morgen erneut.",
    tor_not_allowed: "Dieses Formular nimmt keine Einsendungen über Tor an. Bitte senden Sie es ohne Tor erneut.",
    unconfirmed_forms_waiting: "Für diese E-Mail-Adresse warten bereits neue Formulare auf Bestätigung. Bestätigen Sie sie über die Links in den E-Mails, die wir an diese Adresse geschickt haben (auch im Spam nachsehen), oder melden Sie sich mit dieser Adresse bei sendm8 an. Versuchen Sie es dann erneut.",
    new_forms_paused: "In der letzten Stunde wurden auf sendm8 zu viele neue Formulare angelegt, daher ist das Anlegen neuer Formulare pausiert. Versuchen Sie es in einer Stunde erneut oder melden Sie sich bei sendm8 an, um jetzt ein Formular zu erstellen.",
    inbox_declined: "Der Inhaber dieser E-Mail-Adresse hat uns gebeten, ihr keine Formulareinsendungen zu schicken. Wenn Sie das sind, melden Sie sich mit dieser Adresse bei sendm8 an, um Formulare einzurichten.",
    internal_error: "Bei uns ist etwas schiefgelaufen. Bitte versuchen Sie es erneut.",
    invalid_email: "Geben Sie eine gültige E-Mail-Adresse ein.",
    list_not_found: "Diese Anmeldeliste existiert nicht. Prüfen Sie die action-URL des Formulars.",
    list_paused: "Diese Liste nimmt gerade keine Einträge an.",
    list_full: "Diese Liste ist voll und nimmt keine neuen Einträge an.",
    list_waiting: "Diese Liste ist neu und nimmt erst weitere Einträge an, wenn ihr Inhaber sie bestätigt hat. Bitte versuchen Sie es später erneut.",
    email_required: "Geben Sie Ihre E-Mail-Adresse ein.",
    disposable_email: (v: { domain: string }) => `Bitte verwenden Sie eine Adresse, die Sie behalten: Adressen von ${v.domain} sind nur vorübergehend.`,
    payload_too_large: (v: { size: string }) => `Einsendungen dürfen höchstens ${v.size} groß sein.`,
    field_too_large: (v: { field: string; size: string }) => `Das Feld „${v.field}“ ist zu lang (max. ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `„${v.file}“ ist zu groß. Dateien dürfen höchstens ${v.size} groß sein.`,
    too_many_files: (v: { n: number }) =>
      pl(v.n, { one: `Pro Einsendung ist höchstens ${v.n} Datei erlaubt.`, other: `Pro Einsendung sind höchstens ${v.n} Dateien erlaubt.` }),
  },

  visitorList: {
    rate_limited: "Langsam! Zu viele Einträge. Versuchen Sie es in einer Minute erneut.",
    origin_not_allowed: "Diese Liste nimmt keine Einträge von dieser Website an.",
    blocked: "Dieser Eintrag wurde blockiert.",
    site_blocked: "Einträge von dieser Website wurden blockiert.",
    tor_not_allowed: "Diese Liste nimmt keine Einträge über Tor an. Bitte versuchen Sie es ohne Tor erneut.",
    new_endpoints_paused: "Neue Listen sind vorübergehend pausiert, daher wurden Sie nicht eingetragen. Bitte versuchen Sie es später erneut.",
    domain_bouncing: "Unsere E-Mails an die Domain des Listeninhabers kommen heute als unzustellbar zurück, daher sind neue Listen dort bis Mitternacht UTC pausiert, und Sie wurden nicht eingetragen. Bitte versuchen Sie es morgen erneut.",
    too_many_new_forms:
      "Gerade werden zu viele neue Formulare und Listen angelegt, daher kann diese neue Liste noch nicht starten, und Sie wurden nicht eingetragen. Versuchen Sie es morgen erneut.",
    new_forms_paused:
      "In der letzten Stunde wurden auf sendm8 zu viele neue Formulare und Listen angelegt, daher ist das Anlegen neuer pausiert, und Sie wurden nicht eingetragen. Versuchen Sie es in einer Stunde erneut oder melden Sie sich bei sendm8 an, um jetzt eine Liste zu erstellen.",
    unconfirmed_forms_waiting:
      "Für diese E-Mail-Adresse warten bereits neue Formulare oder Listen auf Bestätigung. Bestätigen Sie sie über die Links in den E-Mails, die wir an diese Adresse geschickt haben (auch im Spam nachsehen), oder melden Sie sich mit dieser Adresse bei sendm8 an. Versuchen Sie es dann erneut.",
    inbox_declined:
      "Der Inhaber dieser E-Mail-Adresse hat uns gebeten, keine Anmeldelisten für sie zu führen. Wenn Sie das sind, melden Sie sich mit dieser Adresse bei sendm8 an, um eine Liste einzurichten.",
    payload_too_large: (v: { size: string }) => `Einträge dürfen höchstens ${v.size} groß sein.`,
  },

  thanks: {
    language: "Sprache",
    title: "Danke",
    titleNamed: "Danke · {name}",
    sent: "Nachricht gesendet",
    headingStrong: "Danke.",
    heading: "Ihre Nachricht ist unterwegs.",
    body: "Sie wurde an die Person weitergeleitet, die die Website betreibt. Für eine Antwort werden die Kontaktdaten verwendet, die Sie angegeben haben.",
    bodyNamed: "Sie wurde an {name} weitergeleitet. Für eine Antwort werden die Kontaktdaten verwendet, die Sie angegeben haben.",
    pendingHeading: "Ihre Nachricht ist gespeichert.",
    pending: "Dieses Formular ist neu, deshalb wird Ihre Nachricht weitergeleitet, sobald die Person, die die Website betreibt, ihre E-Mail-Adresse bestätigt hat.",
    ownerSent: "Ist das Ihr Formular? Wir haben Ihnen einen Bestätigungslink per E-Mail geschickt. Sehen Sie im Posteingang und im Spam-Ordner nach.",
    ownerSending: "Ist das Ihr Formular? Wir schicken Ihnen gerade einen Bestätigungslink per E-Mail. Sehen Sie im Posteingang und im Spam-Ordner nach.",
    listSent: "Eingetragen",
    listHeading: "Sie stehen auf der Liste.",
    listBody: "Danke für Ihre Anmeldung.",
    listBodyNamed: "Danke, dass Sie sich bei {name} eingetragen haben.",
    listPosition: "Sie sind Nummer {n}.",
    listOwnerSent: "Ist das Ihre Liste? Wir haben Ihnen einen Bestätigungslink per E-Mail geschickt. Sehen Sie im Posteingang und im Spam-Ordner nach.",
    listOwnerSending: "Ist das Ihre Liste? Wir schicken Ihnen gerade einen Bestätigungslink per E-Mail. Sehen Sie im Posteingang und im Spam-Ordner nach.",
    back: "Zurück",
    backTo: "Zurück zu {host}",
    received: "Eingegangen: {time}",
    justNow: "gerade eben",
    ref: "Ref.",
    poweredBy: "Bereitgestellt von {sendm8}",
    report: "Missbrauch melden",
  },
};
