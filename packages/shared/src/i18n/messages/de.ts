import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("de");
const messages = (n: number) => pl(n, { one: `${n} Nachricht`, other: `${n} Nachrichten` });
const waits = (n: number) => pl(n, { one: `${messages(n)} wartet`, other: `${messages(n)} warten` });
const newSubmissions = (n: number) => pl(n, { one: `${n} neue Einsendung`, other: `${n} neue Einsendungen` });
/** After "Bisher": "Bisher haben sich 3 Personen eingetragen." */
const signedUp = (n: number) => pl(n, { one: `hat sich ${n} Person eingetragen`, other: `haben sich ${n} Personen eingetragen` });
const newSignUps = (n: number) => pl(n, { one: `${n} neuer Eintrag`, other: `${n} neue Einträge` });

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
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, von ${v.site}` : v.when),
      message: "Nachricht",
      leftBlank: "Nicht ausgefüllt",
      noFields: "Es wurden keine Felder übermittelt.",
      attachments: "Anhänge",
      attachmentsNote: "Download-Links laufen nach einer Woche ab. Die Dateien bleiben in Ihrem Dashboard.",
      claim: (v: { email: string }) =>
        `Dieses Formular gehört noch zu keinem Konto. Melden Sie sich mit ${v.email} an, dann zieht es in ein Konto um – mit allen bisherigen Nachrichten, einem Spam-Ordner und auf Wunsch Benachrichtigungen in Discord oder Slack. Das ist kostenlos.`,
      signIn: "Anmelden und ansehen",
      open: "In sendm8 öffnen",
      settings: "Benachrichtigungseinstellungen",
      report: "Missbrauch melden",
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
        `Die Anmeldung mit ${v.email} ist kostenlos, dauert eine Minute (mit Google oder GitHub) und hebt das Limit auf ${v.accountLimit} Einsendungen pro Monat an. Ihr Formular zieht in ein Dashboard mit allen Einsendungen, Suche und CSV-Export und kann außerdem an Discord, Slack, Telegram oder einen Webhook senden.`,
      instant: (v: { perDay: number; hour: string }) =>
        `${pl(v.perDay, {
          one: `Ohne Konto wird pro Tag nur ${v.perDay} E-Mail sofort verschickt.`,
          other: `Ohne Konto werden pro Tag nur ${v.perDay} E-Mails sofort verschickt.`,
        })} Alle weiteren kommen gesammelt in einer Zusammenfassung um ${v.hour}.`,
      button: "Anmelden und Limit anheben",
      otherAddress:
        "Sie können sich mit dieser Adresse nicht anmelden? Melden Sie sich mit einer anderen an und fügen Sie die ursprüngliche dann unter „Email & BYOK“ hinzu. Sobald sie bestätigt ist, zieht das Formular um.",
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
      body: "Bestätigungslinks gelten 24 Stunden und funktionieren nur einmal. Mit der nächsten Einsendung kommt ein neuer.",
      resendBody: "Bestätigungslinks gelten 24 Stunden. Wir können einen neuen an dieselbe Adresse schicken.",
      resend: "Neuen Link schicken",
    },
    resend: {
      title: "Neuer Link verschickt",
      heading: "Schauen Sie in Ihr Postfach.",
      body: "Wir haben einen neuen Bestätigungslink an dieselbe Adresse geschickt. Er gilt 24 Stunden. Ist er in ein paar Minuten nicht da, sehen Sie im Spam-Ordner nach.",
      failedTitle: "Link nicht verschickt",
      failedHeading: "Wir konnten keinen neuen Link schicken.",
      failedBody: "Versuchen Sie es morgen noch einmal. Oder melden Sie sich mit dieser Adresse bei sendm8 an: Dann kommt das Formular in Ihr Konto, und die wartenden Nachrichten werden zugestellt.",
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
        "Melden Sie sich mit dieser E-Mail-Adresse an, um zu sehen, wer sich eingetragen hat, Personen auf Wunsch zu entfernen und die Liste als CSV für Ihr eigenes E-Mail-Tool zu exportieren. Kostenlos und mit einem Klick über Google oder GitHub.",
      signIn: "Anmelden und Liste ansehen",
    },
    declined: {
      title: "Gestoppt",
      heading: "Erledigt. Das Formular ist gestoppt.",
      body: (v: { email: string }) =>
        `Dieses Formular kann nichts mehr an ${v.email} senden, und wir schreiben Ihnen nicht mehr dazu. Wartende Nachrichten wurden gelöscht.`,
    },
    confirmed: {
      title: "Bestätigt",
      heading: "Alles klar. Die Post ist unterwegs.",
      body: (v: { email: string }) => `Einsendungen gehen ab jetzt an ${v.email} – angefangen mit denen, die schon gewartet haben.`,
      pitch:
        "Melden Sie sich mit dieser E-Mail-Adresse an, und das Formular zieht in ein Konto um: alle Nachrichten an einem Ort, ein Spam-Ordner, den Sie prüfen können, und auf Wunsch Benachrichtigungen in Discord, Slack oder Telegram. Kostenlos und mit einem Klick über Google oder GitHub.",
      signIn: "Anmelden und Nachrichten ansehen",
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

  thanks: {
    language: "Sprache",
    title: "Danke",
    titleNamed: "Danke · {name}",
    sent: "Nachricht gesendet",
    headingStrong: "Danke.",
    heading: "Ihre Nachricht ist unterwegs.",
    body: "Sie wurde an die Person weitergeleitet, die die Website betreibt. Für eine Antwort werden die Kontaktdaten verwendet, die Sie angegeben haben.",
    bodyNamed: "Sie wurde an {name} weitergeleitet. Für eine Antwort werden die Kontaktdaten verwendet, die Sie angegeben haben.",
    pending: "Sie ist sicher gespeichert. Dieses Formular ist neu, deshalb wird Ihre Nachricht weitergeleitet, sobald die Person, die die Website betreibt, ihre E-Mail-Adresse bestätigt hat.",
    listSent: "Eingetragen",
    listHeading: "Sie stehen auf der Liste.",
    listBody: "Danke für Ihre Anmeldung.",
    listBodyNamed: "Danke, dass Sie sich bei {name} eingetragen haben.",
    listPosition: "Sie sind Nummer {n}.",
    back: "Zurück",
    backTo: "Zurück zu {host}",
    received: "Eingegangen: {time}",
    justNow: "gerade eben",
    ref: "Ref.",
    poweredBy: "Bereitgestellt von {sendm8}",
    report: "Missbrauch melden",
  },
};
