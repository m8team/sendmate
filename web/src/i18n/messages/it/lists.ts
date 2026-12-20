import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('it');

export const lists: AppMessages['lists'] = {
  newList: 'Nuova lista',

  rack: {
    title: 'Liste',
    sub: 'Iscrizioni a liste d’attesa e newsletter. sendm8 le conserva e non scrive mai alle persone iscritte.',
    label: 'Le tue liste',
    colList: 'Lista',
    colPeople: 'Persone',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: '1 lista', other: `${v.n} liste` })} · ${pl(v.people, { one: '1 persona', other: `${v.count} persone` })}`,
    loadFailed: 'Impossibile caricare le tue liste',
    emptyTitle: 'Ancora nessuna lista',
    howItWorks: 'Come funzionano le liste',
  },

  create: {
    title: 'Nuova lista',
    sub: 'Una lista d’attesa o un campo di iscrizione a una newsletter. Le persone si iscrivono sul tuo sito, sendm8 conserva la lista e tu la esporti per scrivere loro dal tuo strumento di email.',
    nameLabel: 'Nome',
    namePlaceholder: 'Lista d’attesa per il lancio',
    create: 'Crea lista',
    creating: 'Creazione…',
  },

  page: {
    title: 'Lista',
    pageTitle: (v: { name: string }) => `${v.name} · Lista`,
    count: (v: { n: number; count: string }) => pl(v.n, { one: '1 persona nella lista', other: `${v.count} persone nella lista` }),
    exportCsv: 'Esporta CSV',
  },

  noEmail: {
    title: 'sendm8 non scrive mai alle persone di questa lista',
    body: 'Esportala per scrivere loro dal tuo strumento di email e rispetta lì le disiscrizioni. Quando qualcuno chiede di essere rimosso, rimuovilo qui.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `Abbiamo inviato un link a ${v.address}. Finché nessuno lo apre, le iscrizioni vengono salvate, ma la lista può accettarne solo poche.`,
    pausedTitle: 'Le iscrizioni sono in pausa',
    pausedBody: 'Chi prova a iscriversi viene respinto. Nessuno viene rimosso dalla lista.',
    openSettings: 'Riattiva nelle impostazioni',
    disabledTitle: 'Questa lista è stata disattivata',
    disabledBody: (v: { flag: string | null }) => `Non accetta iscrizioni${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'Aggiungila al tuo sito',
    intro:
      'Punta l’attributo <code>action</code> di un modulo su questo endpoint. Serve un campo <code>email</code>; anche un <code>name</code> e qualsiasi altro campo vengono salvati.',
    endpoint: 'Endpoint',
    snippetButton: 'Iscriviti alla lista d’attesa',
    snippetCopied: 'HTML copiato',
    countNote: (v: { url: string }) => `Per mostrare quante persone si sono iscritte, richiedi <code>${v.url}</code>.`,
  },

  people: {
    title: 'Persone',
    search: 'Cerca per indirizzo',
    colEmail: 'Email',
    colName: 'Nome',
    colSignedUp: 'Iscrizione',
    colSource: 'Iscritto su',
    colActions: 'Azioni',
    consent: (v: { text: string }) => `Ha accettato: «${v.text}»`,
    loading: 'Caricamento delle persone di questa lista',
    empty: 'Non si è ancora iscritto nessuno.',
    noMatches: (v: { q: string }) => `Nessun indirizzo della lista contiene «${v.q}».`,
    loadFailed: 'Impossibile caricare le persone di questa lista',
    loadMore: 'Carica altri',
    removeLabel: (v: { email: string }) => `Rimuovi ${v.email}`,
    confirmRemove: (v: { email: string }) => `Rimuovere ${v.email} dalla lista? Non si può annullare.`,
    removed: (v: { email: string }) => `${v.email} rimosso`,
    removeFailed: (v: { error: string }) => `Impossibile rimuoverlo: ${v.error}`,
  },

  removeAddress: {
    title: 'Rimuovi un indirizzo',
    desc: 'Per le richieste di disiscrizione e di cancellazione dei dati. Rimuove chiunque si sia iscritto con quell’indirizzo, comunque l’abbia scritto.',
    label: 'Indirizzo email',
    submit: 'Rimuovi',
    working: 'Rimozione…',
    invalid: 'Inserisci un indirizzo email.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, { one: `${v.email} rimosso dalla lista.`, other: `Rimosse ${v.n} iscrizioni con ${v.email}.` }),
    none: (v: { email: string }) => `Nessuno nella lista si è iscritto con ${v.email}.`,
  },

  summary: {
    sub: 'Cosa ti invia sendm8 su questa lista.',
    title: 'Email di riepilogo giornaliero',
    desc: (v: { time: string }) =>
      `Verso le ${v.time}, nei giorni in cui qualcuno si iscrive: quante persone si sono aggiunte. Arriva a te, mai alle persone della lista.`,
  },

  spamSub: 'Un campo honeypot e il tuo widget Turnstile tengono i bot lontani dalla lista.',

  danger: {
    resume: 'Riattiva le iscrizioni',
    pause: 'Metti in pausa le iscrizioni',
    tagActive: 'Accetta iscrizioni',
    locked: 'Al momento lo stato di questa lista non può essere cambiato da qui.',
    pausedDesc: 'Le nuove iscrizioni vengono respinte finché non le riattivi.',
    activeDesc: 'Smetti di accettare iscrizioni. Nessuno viene rimosso dalla lista.',
    resumed: 'Iscrizioni riattivate.',
    paused: 'Iscrizioni in pausa. Le nuove vengono respinte.',
    exportTitle: 'Esporta la lista',
    exportDesc: (v: { n: number; count: string }) =>
      pl(v.n, { one: 'L’unica persona della lista, in CSV.', other: `Tutte le ${v.count} persone della lista, in CSV.` }),
    deleteTitle: 'Elimina questa lista',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'Elimina la lista e l’unica persona che contiene. Non si può annullare.',
        other: `Elimina la lista e le ${v.count} persone che contiene. Non si può annullare.`,
      }),
    deleteForm: 'Elimina lista',
  },

  loader: {
    loading: 'Caricamento della lista',
    notFoundTitle: 'Lista non trovata',
    notFoundBody: 'Non esiste o appartiene a un altro account. Controlla il link o scegli una delle tue liste.',
    allLists: 'Tutte le liste',
    errorTitle: 'Impossibile aprire questa lista',
  },

  settings: {
    tabsLabel: 'Impostazioni della lista',
    nameLabel: 'Nome della lista',
    endpointDesc: 'Usalo come <code>action</code> del modulo di iscrizione.',
    redirectLabel: 'Reindirizzamento dopo l’iscrizione',
    redirectDesc: 'Dove vanno le persone dopo l’iscrizione. Lascia vuoto per usare la nostra pagina di ringraziamento.',
    domainsEmpty: 'Finché non aggiungi un dominio, qualsiasi sito può inviare a questa lista.',
    nameError: 'Una lista ha bisogno di un nome, anche buffo.',
    domainMax: 'Ne hai già dieci, il massimo per una lista.',
    deleted: 'Eliminata. Ti riportiamo alle tue liste…',
  },
};
