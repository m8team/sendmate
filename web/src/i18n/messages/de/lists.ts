import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('de');

export const lists: AppMessages['lists'] = {
  newList: 'Neue Liste',

  rack: {
    title: 'Listen',
    sub: 'Einträge für Wartelisten und Newsletter. sendm8 führt die Listen und schreibt den Personen darauf nie.',
    label: 'Ihre Listen',
    colList: 'Liste',
    colPeople: 'Personen',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: '1 Liste', other: `${v.n} Listen` })} · ${pl(v.people, { one: '1 Person', other: `${v.count} Personen` })}`,
    loadFailed: 'Ihre Listen konnten nicht geladen werden',
    emptyTitle: 'Noch keine Listen',
    howItWorks: 'So funktionieren Listen',
  },

  create: {
    title: 'Neue Liste',
    sub: 'Eine Warteliste oder ein Newsletter-Feld. Besucher tragen sich auf Ihrer Website ein, sendm8 führt die Liste, und Sie exportieren sie, um ihnen aus Ihrem eigenen E-Mail-Tool zu schreiben.',
    nameLabel: 'Name',
    namePlaceholder: 'Warteliste zum Start',
    create: 'Liste anlegen',
    creating: 'Wird angelegt…',
  },

  page: {
    title: 'Liste',
    pageTitle: (v: { name: string }) => `${v.name} · Liste`,
    count: (v: { n: number; count: string }) => pl(v.n, { one: '1 Person auf der Liste', other: `${v.count} Personen auf der Liste` }),
    exportCsv: 'Als CSV exportieren',
  },

  noEmail: {
    title: 'sendm8 schreibt den Personen auf dieser Liste nie',
    body: 'Exportieren Sie die Liste, um ihnen aus Ihrem eigenen E-Mail-Tool zu schreiben, und beachten Sie Abmeldungen dort. Wenn jemand entfernt werden möchte, entfernen Sie die Person hier.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `Wir haben einen Link an ${v.address} geschickt. Bis darauf geklickt wird, werden Einträge gespeichert, aber die Liste nimmt nur wenige an.`,
    pausedTitle: 'Einträge sind pausiert',
    pausedBody: 'Wer sich eintragen möchte, wird abgewiesen. Niemand wird von der Liste entfernt.',
    openSettings: 'In den Einstellungen fortsetzen',
    disabledTitle: 'Diese Liste wurde abgeschaltet',
    disabledBody: (v: { flag: string | null }) => `Sie nimmt keine Einträge an${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'Auf Ihrer Website einbinden',
    intro:
      'Richten Sie die <code>action</code> eines Formulars auf diesen Endpunkt aus. Es braucht ein <code>email</code>-Feld; ein <code>name</code> und alle weiteren Felder werden ebenfalls gespeichert.',
    endpoint: 'Endpunkt',
    snippetButton: 'Auf die Warteliste',
    snippetCopied: 'HTML kopiert',
    countNote: (v: { url: string }) => `Um anzuzeigen, wie viele sich eingetragen haben, rufen Sie <code>${v.url}</code> ab.`,
  },

  people: {
    title: 'Personen',
    search: 'Nach Adresse suchen',
    colEmail: 'E-Mail',
    colName: 'Name',
    colSignedUp: 'Eingetragen',
    colSource: 'Eingetragen auf',
    colActions: 'Aktionen',
    consent: (v: { text: string }) => `Zugestimmt: „${v.text}“`,
    loading: 'Personen auf dieser Liste werden geladen',
    empty: 'Noch hat sich niemand eingetragen.',
    noMatches: (v: { q: string }) => `Keine Adresse auf der Liste enthält „${v.q}“.`,
    loadFailed: 'Die Personen auf dieser Liste konnten nicht geladen werden',
    loadMore: 'Mehr laden',
    removeLabel: (v: { email: string }) => `${v.email} entfernen`,
    confirmRemove: (v: { email: string }) => `${v.email} von der Liste entfernen? Das lässt sich nicht rückgängig machen.`,
    removed: (v: { email: string }) => `${v.email} entfernt`,
    removeFailed: (v: { error: string }) => `Entfernen fehlgeschlagen: ${v.error}`,
  },

  removeAddress: {
    title: 'Adresse entfernen',
    desc: 'Für Abmeldungen und Löschanfragen. Entfernt alle, die sich mit dieser Adresse eingetragen haben, egal in welcher Schreibweise.',
    label: 'E-Mail-Adresse',
    submit: 'Entfernen',
    working: 'Wird entfernt…',
    invalid: 'Geben Sie eine E-Mail-Adresse ein.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, { one: `${v.email} von der Liste entfernt.`, other: `${v.n} Einträge mit ${v.email} entfernt.` }),
    none: (v: { email: string }) => `Niemand auf der Liste hat sich mit ${v.email} eingetragen.`,
  },

  summary: {
    sub: 'Was sendm8 Ihnen zu dieser Liste schickt.',
    title: 'Tägliche Zusammenfassung per E-Mail',
    desc: (v: { time: string }) =>
      `Gegen ${v.time} an Tagen, an denen sich jemand einträgt: wie viele dazugekommen sind. Sie geht an Sie, nie an die Personen auf der Liste.`,
  },

  spamSub: 'Ein Honeypot-Feld und Ihr eigenes Turnstile-Widget halten Bots von der Liste fern.',

  danger: {
    resume: 'Einträge fortsetzen',
    pause: 'Einträge pausieren',
    tagActive: 'Nimmt Einträge an',
    locked: 'Der Status dieser Liste lässt sich hier gerade nicht ändern.',
    pausedDesc: 'Neue Einträge werden abgewiesen, bis Sie sie fortsetzen.',
    activeDesc: 'Keine Einträge mehr annehmen. Niemand wird von der Liste entfernt.',
    resumed: 'Einträge fortgesetzt.',
    paused: 'Einträge pausiert. Neue werden abgewiesen.',
    exportTitle: 'Liste exportieren',
    exportDesc: (v: { n: number; count: string }) => pl(v.n, { one: 'Die eine Person darauf, als CSV.', other: `Alle ${v.count} Personen darauf, als CSV.` }),
    deleteTitle: 'Diese Liste löschen',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'Löscht die Liste samt der einen Person darauf. Das lässt sich nicht rückgängig machen.',
        other: `Löscht die Liste samt den ${v.count} Personen darauf. Das lässt sich nicht rückgängig machen.`,
      }),
    deleteForm: 'Liste löschen',
  },

  loader: {
    loading: 'Liste wird geladen',
    notFoundTitle: 'Liste nicht gefunden',
    notFoundBody: 'Sie existiert nicht oder gehört zu einem anderen Konto. Prüfen Sie den Link oder wählen Sie eine Ihrer Listen.',
    allLists: 'Alle Listen',
    errorTitle: 'Diese Liste konnte nicht geöffnet werden',
  },

  settings: {
    tabsLabel: 'Listeneinstellungen',
    nameLabel: 'Name der Liste',
    endpointDesc: 'Verwenden Sie ihn als <code>action</code> Ihres Anmeldeformulars.',
    redirectLabel: 'Weiterleitung nach dem Eintragen',
    redirectDesc: 'Wohin Besucher nach dem Eintragen gelangen. Leer lassen für unsere Danke-Seite.',
    domainsEmpty: 'Solange Sie keine Domain hinzufügen, darf jede Website an diese Liste senden.',
    nameError: 'Eine Liste braucht einen Namen, und sei er noch so albern.',
    domainMax: 'Das sind schon zehn, mehr kann eine Liste nicht haben.',
    deleted: 'Gelöscht. Zurück zu Ihren Listen…',
  },
};
