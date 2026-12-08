import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('de');

export const account: AppMessages['account'] = {
  title: 'Einstellungen',
  sub: 'Ihre E-Mail-Adressen und wie Benachrichtigungen verschickt werden. Die Einstellungen der einzelnen Formulare finden Sie beim jeweiligen Formular.',
  loadFailed: 'Ihre E-Mail-Einstellungen konnten nicht geladen werden',

  addresses: {
    title: 'E-Mail-Adressen',
    help: 'Adressen, die Benachrichtigungen erhalten können. Jede wird zuerst per E-Mail bestätigt.',
    bounced: 'Unzustellbar',
    bouncedHint: 'E-Mails an diese Adresse kamen zurück oder wurden als Spam gemeldet, daher senden wir nicht mehr dorthin.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `Bestätigt am ${v.date}` : 'Bestätigt'}${v.login ? ' · Ihre Anmeldeadresse' : ''}`,
    notVerified: 'Nicht bestätigt',
    sent: 'Gesendet',
    sentStop: 'Gesendet.',
    resendIn: (v: { time: string }) => `Erneut senden in ${v.time}`,
    resendLink: 'Link erneut senden',
    resendLinkTo: (v: { email: string }) => `Link erneut an ${v.email} senden`,
    sending: 'Wird gesendet…',
    removeAddress: (v: { email: string }) => `${v.email} entfernen`,
    addLabel: 'Adresse hinzufügen',
    add: 'Hinzufügen und bestätigen',
    linkSent: (v: { email: string }) => `Bestätigungslink an ${v.email} gesendet.`,
    added: (v: { email: string }) => `${v.email} hinzugefügt.`,
    checkInbox: (v: { email: string }) => `Bei ${v.email} wartet ein Bestätigungslink.`,
    removed: (v: { email: string }) => `${v.email} entfernt. E-Mail-Kanäle, die dorthin gesendet haben, sind gestoppt.`,
    newEmpty: 'Geben Sie die Adresse ein, an die Benachrichtigungen gehen sollen.',
    newBad: 'Diese E-Mail-Adresse sieht nicht ganz richtig aus. Prüfen Sie sie auf Tippfehler.',
  },

  usage: {
    title: 'Tägliches E-Mail-Limit',
    help: 'Gilt für alle Ihre Formulare. Wird um 00:00 UTC zurückgesetzt.',
    noLimit: (v: { from: string }) => `Kein Limit. E-Mails gehen über Ihr eigenes Resend-Konto von ${v.from} aus.`,
    sentToday: (v: { used: number; limit: number }) => `${v.used} von ${v.limit} heute gesendet`,
    meterLabel: 'Heute über unseren Absender gesendete E-Mails',
    meterValue: (v: { used: number; limit: number }) => `${v.used} von ${v.limit} E-Mails heute gesendet`,
    note: (v: { limit: number; digestAt: string }) =>
      `Nach ${v.limit} E-Mails warten weitere auf die Zusammenfassung um ${v.digestAt}. Discord, Slack, Telegram und Webhooks zählen nicht mit.`,
  },

  key: {
    title: 'Ihr eigener Resend-Schlüssel',
    help: 'Hebt das Tageslimit auf und sendet von Ihrer eigenen Domain.',
    security: 'Verschlüsselt gespeichert. Angezeigt werden immer nur die letzten vier Zeichen.',

    keyLabel: 'Resend-API-Schlüssel',
    show: 'Anzeigen',
    hide: 'Verbergen',
    showKey: 'Schlüssel anzeigen',
    hideKey: 'Schlüssel verbergen',
    keyHint: 'In Resend: API Keys → Create API key (Vollzugriff).',
    fromLabel: 'Benachrichtigungen senden von',
    fromHint: 'Muss auf einer Domain liegen, die Sie in Resend bestätigt haben.',
    checking: 'Wird geprüft…',
    replace: 'Schlüssel ersetzen',
    connect: 'Verbinden',

    checkingWithResend: 'Wird bei Resend geprüft…',
    checkFormat: 'Schlüssel sieht wie ein Resend-Schlüssel aus',
    checkWho: 'Resend fragen, wer Sie sind',
    checkDomain: 'Ihre Absenderdomain wird geprüft',
    stepDone: '(erledigt)',
    stepNow: '(läuft)',

    rejectedTitle: 'Resend hat das nicht akzeptiert',
    checkFailedTitle: 'Der Schlüssel konnte nicht geprüft werden',
    nothingSaved: (v: { message: string }) => `${v.message} Es wurde nichts gespeichert.`,
    verifiedToast: 'Schlüssel bestätigt. Sie senden jetzt unbegrenzt E-Mails.',

    connected: 'Verbunden',
    rejected: 'Resend hat Ihren Schlüssel abgelehnt',
    rejectedHelp: 'E-Mails warten auf die Zusammenfassung, bis Sie ihn ersetzen.',
    whatResendSaid: 'Antwort von Resend',
    savedKey: 'Gespeicherter Schlüssel:',
    canSend: 'Kann senden',
    rejectedTag: 'Abgelehnt',
    remove: 'Schlüssel entfernen',
    removeTitle: 'Ihren Schlüssel entfernen?',
    removeBody: (v: { limit: number }) => `E-Mails gehen dann wieder über unseren Absender, begrenzt auf ${v.limit} pro Tag.`,
    keep: 'Behalten',
    removing: 'Wird entfernt…',
    confirmRemove: 'Ja, Schlüssel entfernen',
    removedToast: (v: { n: number }) =>
      `Schlüssel entfernt. Sie senden wieder über unseren Absender, mit ${pl(v.n, { one: '1 Sofort-E-Mail pro Tag', other: `${v.n} Sofort-E-Mails pro Tag` })}.`,
    removeFailed: (v: { error: string }) => `Der Schlüssel konnte nicht entfernt werden: ${v.error}`,

    formatEmpty: 'Fügen Sie zuerst Ihren Schlüssel ein. Er beginnt mit re_.',
    formatSpace: 'Da ist ein Leerzeichen drin. Schlüssel enthalten keine Leerzeichen, es wurde also etwas zu viel kopiert.',
    formatPrefix: 'Resend-API-Schlüssel beginnen mit re_. Prüfen Sie, ob Sie den Schlüssel selbst kopiert haben und nicht seinen Namen oder seine ID.',
    formatShort: 'Das ist zu kurz für einen Resend-Schlüssel. Wurde das Ende abgeschnitten?',
    formatChars: 'Das enthält Zeichen, die in Resend-Schlüsseln nicht vorkommen. Kopieren Sie ihn noch einmal.',
  },

  sender: {
    legend: 'Benachrichtigungen senden von',
    nameLabel: 'Absendername',
    localLabel: 'Name vor dem @',
    domainLabel: 'Bestätigte Domain',
    freeLabel: 'Absenderadresse',
    you: 'Sie',
    restricted: 'Das ist ein Schlüssel nur zum Senden, daher können wir Ihre Domains nicht auflisten. Geben Sie eine Adresse auf einer Domain ein, die Sie in Resend bestätigt haben.',
    domainsError: (v: { error: string }) => `${v.error} Geben Sie die Adresse stattdessen direkt ein.`,
    onlyVerified: 'Hier erscheinen nur Domains, die Sie in Resend bestätigt haben.',
    noDomains: 'In Resend wurden noch keine bestätigten Domains gefunden. Geben Sie eine Adresse auf einer Domain ein, die Sie bestätigt haben.',
    inboxesSay: (v: { from: string }) => `Im Posteingang steht dann ${v.from}.`,
    checking: 'Wird bei Resend geprüft…',
    save: 'Absenderadresse speichern',
    savedToast: (v: { from: string }) => `Absenderadresse gespeichert: ${v.from}`,
    fromEmpty: 'Von welcher Adresse sollen Benachrichtigungen kommen? Sie muss auf einer Domain liegen, die Sie in Resend bestätigt haben.',
    fromBad: 'Verwenden Sie eine Adresse wie hello@yourdomain.com oder Ihr Name <hello@yourdomain.com>.',
    localBad: 'Verwenden Sie vor dem @ nur Buchstaben, Ziffern, Punkte, Bindestriche oder Pluszeichen.',
  },
};
