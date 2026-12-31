import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('de');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `KI-Gegenprüfung: zu ${v.pct} % sicher, dass es Spam ist`,
    ai: 'Die KI-Gegenprüfung hielt es für Spam',
    links: (v: { n: number }) => pl(v.n, { one: '1 Link in einer Nachricht', other: `${v.n} Links in einer Nachricht` }),
    linksMany: 'Sehr viele Links in einer Nachricht',
    phrases: (v: { n: number }) => pl(v.n, { one: 'Eine bekannte Spam-Formulierung', other: `${v.n} bekannte Spam-Formulierungen` }),
    phrasesMany: 'Mehrere bekannte Spam-Formulierungen',
    markupLinks: 'Links als HTML oder BBCode, beliebt bei Spam-Bots',
    urlOnly: 'Die Nachricht besteht nur aus einem Link',
    disposable: 'Von einem Wegwerf-E-Mail-Anbieter gesendet',
    disposableFrom: (v: { domain: string }) => `Von einem Wegwerf-E-Mail-Anbieter gesendet (${v.domain})`,
    gibberish: 'Die Nachricht liest sich wie wildes Tastaturgehämmer',
    noBrowser: 'Von einem Skript gesendet: kein Browser und keine Herkunftsseite',
    honeypot: 'Das versteckte Honeypot-Feld wurde ausgefüllt',
    sensitive: 'Enthält ein Feld, das nach Passwörtern oder Kartendaten zu fragen scheint',
    sensitiveField: (v: { field: string }) => `Enthält ein Feld, das nach Passwörtern oder Kartendaten zu fragen scheint („${v.field}“)`,
    phishingLure: 'Klingt nach Phishing: ein Kontoproblem und ein Link zur Bestätigung',
    walletAddress: 'Enthält eine Krypto-Wallet-Adresse',
    botSender: 'Von einer Adresse gesendet, die unsere Bot-Prüfung bei einem anderen Formular erkannt hat',
    sameText: 'Derselbe Text hat innerhalb weniger Minuten mehrere neue Formulare eröffnet',
    formFlagged: 'Das Formular ist zur Prüfung markiert',
    marketplacePhish: 'Klingt nach Marktplatz-Betrug: „Ihr Artikel ist verkauft“ und ein Link zur Auszahlung',
    leadgenSender: 'Von einer Domain gesendet, die für Akquise-Werbung genutzt wird',
    placeholderPhone: 'Enthält eine falsche Telefonnummer, die ein bekannter Spam-Bot einträgt',
    generatedCompany: 'Der Firmenname sieht aus, als hätte ihn ein Bot erfunden',
    botLead: 'Mit erfundenen Angaben ausgefüllt, wie ein bekannter Formular-Bot sie verwendet',
    botCompany: 'Nennt eine große Marke als Firma, wie es ein bekannter Formular-Bot tut',
    botName: 'Vor- und Nachname zusammengeschrieben, wie es ein bekannter Formular-Bot tut',
    other: 'Von einer unserer automatischen Prüfungen markiert',
  },
  deliveryError: {
    recipient_removed: 'die Adresse wurde aus Ihrem Konto entfernt',
    channel_disabled: 'der Kanal wurde ausgeschaltet, bevor die Zusammenfassung verschickt wurde',
    recipient_unverified: 'die Adresse ist noch nicht bestätigt',
    byok_key_rejected: 'Resend hat Ihren API-Schlüssel abgelehnt, daher wartet sie auf die Zusammenfassung',
    instant_limit_reached: 'die Sofort-E-Mails für heute sind aufgebraucht, daher wartet sie auf die Zusammenfassung',
    channel_type_unsupported: 'diese Art von Kanal wird für dieses Formular nicht unterstützt',
  },
  removedChannel: 'Entfernter Kanal',
  request: {
    serverError: 'Bei uns ist etwas schiefgelaufen. Versuchen Sie es gleich noch einmal.',
    failed: 'Das hat nicht geklappt. Versuchen Sie es erneut.',
    network: 'sendm8 ist nicht erreichbar. Prüfen Sie Ihre Verbindung oder ob ein Werbeblocker die Anfrage aufhält, und versuchen Sie es erneut.',
    networkShort: 'sendm8 ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    badResponse: 'Der Server hat etwas gesendet, das wir nicht verstehen. Versuchen Sie es erneut.',
  },
};
