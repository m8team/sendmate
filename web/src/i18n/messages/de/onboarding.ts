import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('de');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Neues Formular',
  crumbForms: 'Formulare',
  heading: 'Neues Formular',
  sub: 'Geben Sie ihm einen Namen, wählen Sie, wohin die Einsendungen gehen, und fügen Sie dann das Snippet in Ihre Website ein.',

  step: {
    open: 'Öffnen',
    editName: 'Name bearbeiten',
    editDestinations: 'Ziele bearbeiten',
    openSnippet: 'Snippet öffnen',
    continue: 'Weiter',
  },

  name: {
    heading: 'Name vergeben',
    label: 'Name des Formulars',
    placeholder: 'Kontakt Portfolio',
    hint: 'Nur Sie sehen ihn.',
    creating: 'Wird angelegt…',
    required: 'Geben Sie ihm einen Namen. Alles, was Sie in einer Liste wiedererkennen, ist recht.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Höchstens ${v.max} Zeichen, bitte. Er muss aufs Etikett passen.`,
        other: `Höchstens ${v.max} Zeichen, bitte. Er muss aufs Etikett passen.`,
      }),
  },

  destinations: {
    heading: 'Wohin die Einsendungen gehen',
    intro: 'Einsendungen landen immer in Ihrem Posteingang. Fügen Sie hinzu, wo Sie sie sonst noch haben möchten. Das können Sie später ändern.',
    otherChannels: 'Weitere Kanäle',
    optional: '(optional)',
    notVerified: '{email} ist noch nicht bestätigt. Nach der Bestätigung gehen E-Mails los.',
    errorTitle: 'Noch nicht alles eingerichtet',
    emailFailed: (v: { error: string }) => `E-Mail: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'E-Mail',
    sub: 'Eine E-Mail pro Einsendung',
    sendTo: 'Senden an',
    notVerified: 'Nicht bestätigt',
    pendingLabel: (v: { email: string }) => `${v.email}, wartet auf Bestätigung`,
    different: 'Eine andere Adresse',
    newLabel: 'Neue Adresse',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Wir schicken ihr einen Bestätigungslink.',
    required: 'An welche Adresse sollen wir senden?',
    invalid: 'Diese E-Mail-Adresse sieht nicht ganz richtig aus. Prüfen Sie sie auf Tippfehler.',
    alreadyVerified: 'Gute Nachricht: Diese ist schon bestätigt. Wählen Sie sie oben aus der Liste.',
  },

  channel: {
    webhookSub: 'Signierter JSON-POST',
    telegramSub: 'Bot-Nachricht',
    chatSub: 'Webhook-Nachricht',
    label: 'Bezeichnung',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Mein Handy',
    chatPlaceholder: '#formular-einsendungen',
    botToken: 'Bot-Token',
    chatId: 'Chat-ID',
    endpointUrl: 'Endpunkt-URL',
    webhookUrl: (v: { channel: string }) => `${v.channel}-Webhook-URL`,
  },

  snippet: {
    heading: 'In Ihre Website einbauen',
    intro: 'Ihr Endpunkt ist live. Verwenden Sie ihn als <code>action</code> Ihres Formulars.',
    endpointCopied: 'Endpunkt kopiert',
    secretCopied: 'Signaturschlüssel kopiert',
    snippetCopied: 'Snippet kopiert',
    secretTitle: 'Kopieren Sie jetzt den Signaturschlüssel Ihres Webhooks',
    secretBody: 'Er wird nur einmal angezeigt. In den Einstellungen des Formulars können Sie ihn erneuern.',
    framework: 'Framework',
    testTitle: 'Test senden',
    testBody: 'Schickt eine echte Einsendung an jedes gewählte Ziel.',
    sendTest: 'Test senden',
    sending: 'Wird gesendet…',
    goToInbox: 'Zum Posteingang',
    testInTransit: 'Testeinsendung unterwegs…',
    testFailed: (v: { error: string }) => `Der Test ist nicht durchgegangen: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `${v.tracking} aufgegeben. Geht an: ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'Ihr Posteingang',
    emailHeld: 'E-Mail (wartet, bis Sie die Adresse bestätigen)',
    testName: 'Test Mate',
    testMessage: 'Moin! Das ist eine Testeinsendung von der Einrichtungsseite von sendm8.',
  },

  dest: {
    inbox: 'Dashboard-Posteingang',
    alwaysOn: 'Immer aktiv',
    email: 'E-Mail',
    addressToCome: 'Adresse folgt',
    awaitingVerification: 'Wartet auf Bestätigung',
    detailsToCome: 'Angaben folgen',
  },
};
