import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('it');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Nuovo modulo',
  crumbForms: 'Moduli',
  heading: 'Nuovo modulo',
  sub: 'Dagli un nome, scegli dove inviare i messaggi, poi aggiungi lo snippet al tuo sito.',

  step: {
    open: 'Apri',
    editName: 'Modifica nome',
    editDestinations: 'Modifica destinazioni',
    openSnippet: 'Apri snippet',
    continue: 'Continua',
  },

  name: {
    heading: 'Dagli un nome',
    label: 'Nome del modulo',
    placeholder: 'Contatti portfolio',
    hint: 'Lo vedi solo tu.',
    creating: 'Creazione…',
    required: 'Dagli un nome. Va bene qualsiasi cosa che riconosceresti in un elenco.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Resta sotto ${v.max} carattere. Deve stare sull’etichetta.`,
        other: `Resta sotto i ${v.max} caratteri. Deve stare sull’etichetta.`,
      }),
  },

  destinations: {
    heading: 'Dove vanno i messaggi',
    intro: 'I messaggi arrivano sempre nella tua posta in arrivo. Aggiungi altri posti dove riceverli. Puoi cambiarlo in seguito.',
    otherChannels: 'Altri canali',
    optional: '(facoltativo)',
    notVerified: '{email} non è ancora verificato. Le email partiranno appena lo sarà.',
    errorTitle: 'Non è ancora tutto pronto',
    emailFailed: (v: { error: string }) => `Email: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'Email',
    sub: 'Un’email per ogni messaggio',
    sendTo: 'Invia a',
    notVerified: 'Non verificato',
    pendingLabel: (v: { email: string }) => `${v.email}, in attesa di verifica`,
    different: 'Un altro indirizzo',
    newLabel: 'Nuovo indirizzo',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Gli invieremo un link di verifica.',
    required: 'A quale indirizzo dobbiamo inviare?',
    invalid: 'Quell’email non sembra corretta. Controlla che non ci siano errori di battitura.',
    alreadyVerified: 'Buone notizie: quello è già verificato. Sceglilo dall’elenco qui sopra.',
  },

  channel: {
    webhookSub: 'POST JSON firmato',
    telegramSub: 'Messaggio del bot',
    chatSub: 'Messaggio via webhook',
    label: 'Etichetta',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Il mio telefono',
    chatPlaceholder: '#messaggi-moduli',
    botToken: 'Token del bot',
    chatId: 'ID chat',
    endpointUrl: 'URL dell’endpoint',
    webhookUrl: (v: { channel: string }) => `URL del webhook ${v.channel}`,
  },

  snippet: {
    heading: 'Aggiungilo al tuo sito',
    intro: 'Il tuo endpoint è attivo. Usalo come <code>action</code> del modulo.',
    endpointCopied: 'Endpoint copiato',
    secretCopied: 'Secret di firma copiato',
    snippetCopied: 'Snippet copiato',
    secretTitle: 'Copia subito il secret di firma del webhook',
    secretBody: 'Viene mostrato una sola volta. Puoi rigenerarlo nelle impostazioni del modulo.',
    framework: 'Framework',
    testTitle: 'Invia una prova',
    testBody: 'Invia un messaggio vero a tutte le destinazioni che hai scelto.',
    sendTest: 'Invia prova',
    sending: 'Invio…',
    goToInbox: 'Vai alla posta in arrivo',
    testInTransit: 'Messaggio di prova in viaggio…',
    testFailed: (v: { error: string }) => `La prova non è andata a buon fine: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `Spedito ${v.tracking}. In consegna a: ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'la tua posta in arrivo',
    emailHeld: 'Email (in attesa finché non verifichi l’indirizzo)',
    testName: 'Test Mate',
    testMessage: 'Ciao! Questo è un messaggio di prova inviato dalla pagina di configurazione di sendm8.',
  },

  dest: {
    inbox: 'Posta in arrivo della dashboard',
    alwaysOn: 'Sempre attiva',
    email: 'Email',
    addressToCome: 'indirizzo da inserire',
    awaitingVerification: 'In attesa di verifica',
    detailsToCome: 'dati da inserire',
  },
};
