import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('it');

export const rack: AppMessages['rack'] = {
  title: 'Moduli',
  newForm: 'Nuovo modulo',
  formCount: (v: { n: number }) => pl(v.n, { one: '1 modulo', other: `${v.n} moduli` }),
  formCountUnread: (v: { n: number; unread: string }) =>
    pl(v.n, { one: `1 modulo · ${v.unread} da leggere`, other: `${v.n} moduli · ${v.unread} da leggere` }),
  loadFailed: 'Impossibile caricare i tuoi moduli',

  table: {
    label: 'I tuoi moduli',
    colForm: 'Modulo',
    colUnread: 'Da leggere',
    colMonth: 'Questo mese',
    colLast: 'Ultimo messaggio',
    colEndpoint: 'Endpoint',
    emptyTitle: 'Ancora nessun modulo',
    emptyBody: 'Crea un modulo per avere un endpoint, poi collegaci il modulo del tuo sito.',
    monthlyLimit: (v: { limit: string }) => `Ogni modulo accetta ${v.limit} messaggi al mese.`,
    listsElsewhere: 'Le tue liste sono in Liste',
  },

  row: {
    pending: (v: { address: string }) => `Conferma l’email che abbiamo inviato a ${v.address} per avviare le consegne.`,
    pendingNoAddress: 'Conferma l’email che abbiamo inviato all’indirizzo per avviare le consegne.',
    paused: 'I nuovi messaggi vengono rifiutati finché non lo riattivi.',
    disabled: 'Non accetta messaggi.',
    disabledFlag: (v: { flag: string }) => `Non accetta messaggi (${v.flag}).`,
    unreadSuffix: ' da leggere',
    monthSuffix: ' questo mese',
    noneYet: 'Ancora nessuno',
    copyEndpoint: 'Copia endpoint',
    copyEndpointFor: (v: { name: string }) => `Copia l’endpoint di ${v.name}`,
    endpointCopied: 'Endpoint copiato',
  },

  otherAddress: {
    title: 'Ti aspettavi di trovare un modulo qui?',
    sent: (v: { email: string }) => `Abbiamo inviato un link a ${v.email}. Aprilo e i moduli che inviano a quell’indirizzo verranno spostati qui.`,
    body: (v: { email: string }) =>
      `I moduli creati con un indirizzo nell’URL (come <code>/f/hello@yourbusiness.com</code>) appartengono a quell’indirizzo. Hai fatto l’accesso come ${v.email}. Aggiungi l’altro indirizzo per portare qui i suoi moduli.`,
    inputLabel: 'L’indirizzo a cui invia il tuo modulo',
    send: 'Invia link',
    sending: 'Invio…',
    invalid: 'Inserisci l’indirizzo email a cui invia il tuo modulo.',
  },

  heardFrom: {
    title: 'Come hai conosciuto sendm8?',
    sub: 'Una domanda, una volta sola. Ci aiuta a capire cosa funziona.',
    thanks: 'Grazie, ci è utile.',
    choices: {
      search: 'Motore di ricerca',
      ai_tool: 'Uno strumento di AI (ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: 'Social media',
      friend: 'Un amico o un collega',
      article: 'Un post o un articolo',
      other: 'Altro',
      skipped: 'Ha saltato la domanda',
    },
    whichOne: 'Quale?',
    optional: '(facoltativo)',
    orTypeAnother: 'Oppure scrivine un altro',
    anythingToAdd: 'Vuoi aggiungere qualcosa?',
    placeholderFriend: 'Chi dobbiamo ringraziare?',
    placeholderAi: 'Quale?',
    placeholderOther: 'Quale sito, post o persona?',
    skip: 'Salta',
  },
};
