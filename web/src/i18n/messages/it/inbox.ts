import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('it');
const submissions = (n: number) => pl(n, { one: '1 messaggio', other: `${n} messaggi` });
const tryHint = 'Prova con un nome, un’email o una parola del messaggio.';

export const inbox: AppMessages['inbox'] = {
  title: 'Posta in arrivo',
  pageTitle: (v: { name: string }) => `Posta in arrivo · ${v.name}`,
  crumbForms: 'Moduli',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'Copia endpoint',
    endpointCopied: 'Endpoint copiato',
    settings: 'Impostazioni',
    export: 'Esporta',
  },

  exportMenu: {
    label: 'Esporta messaggi',
    scopeDefault: 'Esporta tutto ciò che c’è nella cartella attuale',
    csvHint: 'Per i fogli di calcolo',
    jsonHint: 'Tutto, compresa la cronologia delle consegne',
    scopeSearch: (v: { folder: string; query: string }) => `Esporta i messaggi in «${v.folder}» che corrispondono a «${v.query}»`,
    scopeAll: (v: { folder: string }) => `Esporta tutto ciò che c’è in «${v.folder}»`,
    scopeAllUnread: (v: { folder: string }) => `Esporta tutto ciò che c’è in «${v.folder}» (letti e da leggere)`,
    packing: (v: { folder: string; format: string }) => `Impacchetto ${v.folder} in ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `Impacchetto ${v.folder} (risultati della ricerca) in ${v.format}…`,
    nothing: 'Niente da esportare in questa vista',
    exported: (v: { format: string }) => `Esportato in ${v.format}`,
    exportedN: (v: { n: number; format: string }) =>
      pl(v.n, { one: `1 messaggio esportato in ${v.format}`, other: `${v.n} messaggi esportati in ${v.format}` }),
    failed: (v: { reason: string }) => `Esportazione non riuscita: ${v.reason}`,
  },

  loader: {
    loading: 'Caricamento del modulo',
    notFoundCrumb: 'Non trovato',
    notFoundTitle: 'Modulo non trovato',
    notFoundBody: 'Non esiste o appartiene a un altro account. Controlla il link o scegli uno dei tuoi moduli.',
    allForms: 'Tutti i moduli',
    errorTitle: 'Impossibile aprire questo modulo',
  },

  folders: { inbox: 'In arrivo', unread: 'Da leggere', starred: 'Con stella', spam: 'Spam', held: 'Trattenuti', all: 'Tutti' },
  foldersInline: {
    inbox: 'la posta in arrivo',
    unread: 'i messaggi da leggere',
    starred: 'i messaggi con stella',
    spam: 'lo spam',
    held: 'i messaggi trattenuti',
    all: 'tutti i messaggi',
  },
  filterLabel: 'Filtra i messaggi',

  list: {
    label: 'Messaggi',
    search: 'Cerca nei messaggi',
    clearSearch: 'Cancella ricerca',
    count: (v: { n: number; more: boolean }) => (v.more ? `${v.n}+ elementi` : pl(v.n, { one: '1 elemento', other: `${v.n} elementi` })),
    countFound: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n}+ elementi trovati` : pl(v.n, { one: '1 elemento trovato', other: `${v.n} elementi trovati` }),
    loading: 'Caricamento dei messaggi',
    loadFailed: 'Impossibile caricare i messaggi',
    loadOlder: 'Carica i precedenti',
    loadOlderSubmissions: 'Carica i messaggi precedenti',
    backToInbox: 'Torna alla posta in arrivo',
    refreshFailed: (v: { reason: string }) => `Impossibile aggiornare: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `Impossibile caricarne altri: ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `Impossibile aprire il messaggio collegato: ${v.reason}`,
  },

  keys: { move: 'scorri', open: 'apri', star: 'stella', select: 'seleziona', search: 'cerca' },

  empty: {
    noMatches: 'Nessun risultato',
    noMatchesBody: {
      inbox: (v: { query: string }) => `Nessun messaggio nella posta in arrivo corrisponde a «${v.query}». ${tryHint}`,
      unread: (v: { query: string }) => `Nessun messaggio da leggere corrisponde a «${v.query}». ${tryHint}`,
      starred: (v: { query: string }) => `Nessun messaggio con stella corrisponde a «${v.query}». ${tryHint}`,
      spam: (v: { query: string }) => `Nessun messaggio nello spam corrisponde a «${v.query}». ${tryHint}`,
      held: (v: { query: string }) => `Nessun messaggio trattenuto corrisponde a «${v.query}». ${tryHint}`,
      all: (v: { query: string }) => `Nessun messaggio corrisponde a «${v.query}». ${tryHint}`,
    },
    unreadTitle: 'Sei in pari',
    unreadBody: 'Niente da leggere.',
    starredTitle: 'Nessun messaggio con stella',
    starredBody: 'Metti la stella a un messaggio (o premi s) per tenerlo qui.',
    spamTitle: 'Niente spam',
    spamBody: 'Tutto ciò che il controllo spam intercetta finisce qui.',
    heldTitle: 'Niente di trattenuto',
    heldBody: 'I messaggi trattenuti dal controllo phishing compaiono qui per la verifica.',
    inboxTitle: 'Ancora nessun messaggio',
    inboxBody: (v: { endpoint: string }) => `Quando qualcuno invia un modulo collegato a ${v.endpoint}, il messaggio compare qui.`,
    detailTitle: 'Nessun messaggio selezionato',
    detailBody: 'Scegline uno dall’elenco per vederne il contenuto, dove è stato consegnato e il controllo spam.',
  },

  bulk: {
    deselectAll: 'Deseleziona tutto',
    selectAll: (v: { n: number }) => pl(v.n, { one: 'Seleziona l’unico visibile', other: `Seleziona tutti i ${v.n} visibili` }),
    selected: (v: { n: number }) => pl(v.n, { one: `${v.n} selezionato`, other: `${v.n} selezionati` }),
    read: 'Segna letti',
    star: 'Metti stella',
    unstar: 'Togli stella',
    spam: 'Spam',
    notSpam: 'Non spam',
  },

  row: {
    select: (v: { name: string }) => `Seleziona il messaggio di ${v.name}`,
    star: (v: { name: string }) => `Metti la stella al messaggio di ${v.name}`,
    unread: 'Da leggere.',
    noMessage: '(nessun testo)',
    hasAttachment: 'Con allegato',
    chipSpam: (v: { score: string }) => `Spam ${v.score}`,
    chipHeld: 'Trattenuto',
    chipCaptcha: 'Captcha',
    chipFailed: 'Consegna fallita',
    chipRetrying: 'Nuovo tentativo',
  },

  undo: {
    deletedOne: (v: { name: string }) => `Messaggio di ${v.name} eliminato.`,
    deletedN: (v: { n: number }) => pl(v.n, { one: '1 eliminato.', other: `${v.n} eliminati.` }),
    dismiss: 'Chiudi',
    failed: (v: { reason: string }) => `Impossibile eliminare: ${v.reason}`,
    restored: 'Ripristinato',
    restoredN: (v: { n: number }) => pl(v.n, { one: '1 ripristinato', other: `${v.n} ripristinati` }),
  },

  goLive: {
    title: 'Metti il modulo sul tuo sito',
    body: 'Non abbiamo ancora ricevuto messaggi dal tuo sito. Dai il prompt al tuo strumento di IA o a chi realizza il sito, oppure aggiungi l’HTML da te. Questo avviso sparisce quando arriva un messaggio dal tuo sito.',
    copyPrompt: 'Copia prompt per l’IA',
    promptCopied: 'Prompt copiato',
    copyHtml: 'Copia HTML',
    htmlCopied: 'HTML copiato',
  },

  banners: {
    spamWeek: (v: { n: number }) =>
      pl(v.n, {
        one: 'Questa settimana 1 messaggio è finito nello spam.',
        other: `Questa settimana ${v.n} messaggi sono finiti nello spam.`,
      }),
    reviewSpam: 'Controlla lo spam',
    dismiss: 'Chiudi',
    underReview: 'Questo modulo è in fase di verifica',
    someHeld: 'Alcuni messaggi sono trattenuti',
    flagged: (v: { flag: string }) =>
      `È stato segnalato (${v.flag}), quindi i nuovi messaggi vengono trattenuti e non consegnati finché la verifica non è conclusa.`,
    heldBody: 'Sembrano raccogliere password o dati di carte, quindi non sono stati consegnati.',
    reviewHeld: 'Controlla i trattenuti',
    awaiting: (v: { email: string }) => `In attesa della conferma di ${v.email}`,
    awaitingNoEmail: 'In attesa della conferma dell’indirizzo',
    awaitingBody: (v: { ago: string }) =>
      `Abbiamo inviato un’email di conferma ${v.ago}. Finché nessuno apre il link, i messaggi vengono salvati qui ma non consegnati.`,
    disabledTitle: 'Questo modulo è stato disattivato',
    disabledBody: 'Non accetta nuovi messaggi. Quelli già arrivati restano qui.',
    disabledBodyFlag: (v: { flag: string }) => `Non accetta nuovi messaggi (${v.flag}). Quelli già arrivati restano qui.`,
    resumedTitle: 'Modulo riattivato',
    pausedTitle: 'Questo modulo è in pausa',
    resumedBody: 'I nuovi messaggi tornano ad arrivare. Quelli inviati durante la pausa sono stati rifiutati.',
    pausedBody: 'I nuovi messaggi vengono rifiutati (HTTP 423) e non salvati.',
    accepting: 'Accetta messaggi',
    resume: 'Riattiva il modulo',
    resumedToast: 'Riattivato. Il modulo riceve di nuovo posta.',
    pausedToast: 'In pausa. I nuovi messaggi vengono respinti al mittente.',
    resumeFailed: (v: { reason: string }) => `Impossibile riattivare il modulo: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `Impossibile mettere in pausa il modulo: ${v.reason}`,
  },

  detail: {
    label: 'Dettaglio del messaggio',
    newer: 'Messaggio più recente',
    older: 'Messaggio precedente',
    message: 'Messaggio',
    delivery: 'Consegna',
    spamCheck: 'Controllo spam',
    details: 'Dettagli',
    reply: 'Rispondi',
    star: 'Metti stella',
    starred: 'Con stella',
    notSpam: 'Non è spam',
    markAsSpam: 'Segna come spam',
    spamShort: 'Spam',
    copyJson: 'Copia JSON',
    copyAsJson: 'Copia come JSON',
    copiedAsJson: 'Copiato come JSON',
    noReplyHeld: 'Il contenuto è nascosto finché è trattenuto, quindi non c’è nessuno a cui rispondere.',
    noReplyNoEmail: 'Questo messaggio non ha un campo email, quindi non c’è nessuno a cui rispondere.',
    leftBlank: 'Non compilato',
    filesLabel: 'File allegati',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · campo «${v.field}»`,
    fileTypeUnknown: 'FILE',
    filesDropped: (v: { names: string }) => `File non conservati: ${v.names}`,
  },

  notice: {
    heldTitle: 'Trattenuto per verifica',
    heldBody:
      'Sembra raccogliere password o dati di carte, quindi non è stato consegnato e il contenuto è nascosto. I messaggi trattenuti non possono essere sbloccati.',
    spamTitle: 'Segnato come spam',
    spamBody: (v: { days: number }) =>
      pl(v.days, {
        one: 'Non è stato consegnato e verrà eliminato dopo 1 giorno.',
        other: `Non è stato consegnato e verrà eliminato dopo ${v.days} giorni.`,
      }),
    notSpamMove: 'Non è spam, spostalo in arrivo',
    notSpamDeliver: 'Non è spam, consegnalo',
    captchaTitle: 'In attesa del captcha',
    captchaBody: 'Al visitatore è stato chiesto di superare un captcha. Verrà consegnato appena lo supera.',
  },

  meta: {
    country: 'Paese',
    browser: 'Browser',
    referrer: 'Provenienza',
    unknown: 'Sconosciuto',
    direct: 'Nessuna (accesso diretto)',
    ip: 'Indirizzo IP',
    ipNotStored: 'Non salvato (hash)',
    reference: 'Riferimento',
    id: 'ID',
  },

  gauge: {
    axisHuman: '0 · umano',
    axisSpam: (v: { line: string }) => `spam da ${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `Punteggio spam ${v.score} su 1. Da ${v.line} in su è spam. Verdetto: ${v.verdict}.`,
  },

  verdict: {
    held: 'Trattenuto per verifica',
    captcha: 'In attesa del captcha',
    spam: 'Spam',
    markedByYou: 'Segnato da te come spam',
    letThrough: 'Sospetto, ma l’hai lasciato passare',
    suspicious: 'Un po’ sospetto',
    probablyFine: 'Probabilmente a posto',
    human: 'Sembra umano',
  },

  sender: {
    held: 'Trattenuto per verifica',
    anonymous: 'Anonimo',
  },
  previewHeld: (v: { fields: string }) => `Campi: ${v.fields}`,

  channels: { channel: 'Canale', email: 'Email', webhook: 'Webhook' },

  status: {
    spam: 'Spam',
    held: 'Trattenuto',
    captcha: 'In attesa del captcha',
    inboxOnly: 'Solo posta in arrivo',
    partlyDelivered: 'Consegnato in parte',
    notDelivered: 'Non consegnato',
    retrying: 'Nuovo tentativo',
    queuedDigest: 'In coda per il riepilogo',
    delivered: 'Consegnato',
  },

  journey: {
    stoppedSpam: 'Non consegnato: segnato come spam.',
    stoppedHeld: 'Non viene consegnato finché è trattenuto.',
    stoppedCaptcha: 'Verrà consegnato quando il visitatore supera il captcha.',
    setUpChannel: 'Configura un canale',
    trying: 'Nuovo tentativo…',
    retryAll: (v: { n: number }) => pl(v.n, { one: 'Riprova', other: `Riprova tutte e ${v.n}` }),
    retryNow: 'Riprova ora',
    retryFailed: (v: { reason: string }) => `Impossibile riprovare: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, {
        one: 'Nuovo tentativo fatto. 1 consegna non è ancora riuscita.',
        other: `Nuovo tentativo fatto. ${v.n} consegne non sono ancora riuscite.`,
      }),
    retryAllWent: 'Nuovo tentativo fatto. È andato tutto a buon fine.',

    received: 'Ricevuto',
    saved: 'Salvato',
    onHold: 'Trattenuto',
    notSent: 'Non inviato da nessuna parte',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `${v.country ? `Inviato da: ${v.country}` : 'Inviato da un luogo sconosciuto'}, ${v.referrer ? `tramite ${v.referrer}` : 'senza pagina di provenienza'}.`,
    confirmFirst: 'Non parte nulla finché l’indirizzo non è confermato.',
    noChannels: 'Nessun canale configurato, quindi è stato solo salvato qui.',

    tagHeld: 'Trattenuto',
    tagCaptcha: 'Captcha',
    tagSpam: 'Spam',
    tagLetThrough: 'Lasciato passare',
    tagPassed: 'Superato',
    checkHeld: (v: { score: string }) => `Punteggio ${v.score}. Trattenuto per verifica, quindi si è fermato qui.`,
    checkCaptcha: (v: { score: string }) =>
      `Punteggio ${v.score}. Sembrava un po’ sospetto, quindi al visitatore è stato chiesto prima di superare un captcha veloce.`,
    checkSpamOver: (v: { score: string; line: string }) => `Punteggio ${v.score}, sopra la soglia di ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `Punteggio ${v.score}. L’hai segnato tu come spam.`,
    checkLetThrough: (v: { score: string }) => `Punteggio ${v.score}, sopra la soglia, ma hai indicato che non è spam.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) =>
      `Punteggio ${v.score}. ${v.verdict}, ma sotto la soglia spam di ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `Punteggio ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `Nella cartella spam. Verrà eliminato definitivamente verso il ${v.date}, a meno che tu non lo recuperi.`,
    storedHeld: 'Nella cartella dei trattenuti, non inviato da nessuna parte.',
    storedCaptcha: 'In attesa che il visitatore superi il captcha. Verrà consegnato appena lo supera.',
    storedOk: 'Salvato in questa posta in arrivo.',

    tagInDigest: 'Nel riepilogo',
    tagDelivered: 'Consegnato',
    tagDigest: 'Riepilogo',
    tagRetrying: 'Nuovo tentativo',
    tagFailed: 'Non riuscito',
    wentInDigest: (v: { date: string }) => `Partito con il riepilogo del ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => `Arrivato al tentativo n. ${v.n}.`,
    took: (v: { seconds: string }) => `Ci ha messo ${v.seconds} s.`,
    delivered: 'Consegnato.',
    due: (v: { time: string }) => `previsto alle ${v.time} UTC`,
    nextDigest: 'prossimo riepilogo',
    next: (v: { time: string }) => `prossimo alle ${v.time} UTC`,
    digestAt: (v: { time: string }) => `Arriva nel riepilogo delle ${v.time} UTC, insieme al resto della posta del giorno.`,
    queuedNextDigest: 'In coda per la prossima email di riepilogo.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `Tentativo ${v.n} di ${v.max} non riuscito: ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `Nuovo tentativo automatico alle ${v.time} UTC, tra ${v.in}.`,
    retryDueNow: 'Il prossimo tentativo automatico è previsto adesso.',
    keepTrying: 'Continueremo a riprovare in automatico.',
    notDelivered: (v: { reason: string }) => `Non consegnato: ${v.reason}`,
    gaveUp: (v: { n: number }) => pl(v.n, { one: 'Abbiamo rinunciato dopo 1 tentativo.', other: `Abbiamo rinunciato dopo ${v.n} tentativi.` }),
    noAutoRetry: 'Non verrà ritentato in automatico.',
    noResponse: 'nessuna risposta',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: il tuo messaggio tramite ${v.form}`,
    quoteIntro: (v: { date: string; who: string }) => `Il ${v.date}, ${v.who} ha scritto:`,
  },

  actions: {
    starred: (v: { name: string }) => `Stella aggiunta al messaggio di ${v.name}`,
    starRemoved: 'Stella tolta',
    starFailed: (v: { reason: string }) => `Impossibile mettere la stella: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `Impossibile togliere la stella: ${v.reason}`,
    heldNoSpam: 'I messaggi trattenuti non possono essere spostati nello spam. Eliminalo se non è tuo.',
    movedToSpam: (v: { days: number }) =>
      pl(v.days, { one: 'Spostato nello spam. Finirà nel cestino tra 1 giorno.', other: `Spostato nello spam. Finirà nel cestino tra ${v.days} giorni.` }),
    spamFailed: (v: { reason: string }) => `Impossibile spostarlo nello spam: ${v.reason}`,
    heldNoRelease: 'I messaggi trattenuti restano dove sono finché non vengono verificati. Puoi mettergli la stella o eliminarlo.',
    rescued: 'Recuperato. È di nuovo nella posta in arrivo e in coda per la consegna ai tuoi canali.',
    notSpam: 'Non è spam. È di nuovo nella posta in arrivo.',
    moveFailed: (v: { reason: string }) => `Impossibile spostarlo: ${v.reason}`,
    markedRead: (v: { n: number }) =>
      pl(v.n, { one: '1 messaggio segnato come letto', other: `${v.n} messaggi segnati come letti` }),
    bulkFailed: (v: { reason: string }) => `Non ha funzionato: ${v.reason}`,
    starredN: (v: { n: number }) => `Stella aggiunta a ${submissions(v.n)}`,
    unstarredN: (v: { n: number }) => `Stella tolta da ${submissions(v.n)}`,
    heldStay: 'I messaggi trattenuti restano dove sono finché non vengono verificati.',
    heldOnesStay: 'Quelli trattenuti restano dove sono.',
    movedNToSpam: (v: { n: number }) =>
      pl(v.n, { one: '1 messaggio spostato nello spam.', other: `${v.n} messaggi spostati nello spam.` }),
    rescuedN: (v: { n: number }) =>
      pl(v.n, { one: '1 messaggio riportato nella posta in arrivo.', other: `${v.n} messaggi riportati nella posta in arrivo.` }),
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `${pl(v.n, { one: '1 messaggio riportato', other: `${v.n} messaggi riportati` })} nella posta in arrivo, ${v.queued} in coda per la consegna.`,
    rescueCapped: (v: { max: number }) => `Se ne consegnano al massimo ${v.max} alla volta, quindi gli altri restano non consegnati.`,
  },

  formStatus: {
    active: 'Attivo',
    paused: 'In pausa',
    awaiting: 'In attesa di conferma',
    disabled: 'Disattivato',
  },

  time: {
    months: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
    dayMonth: (v: { day: number; month: string }) => `${v.day} ${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} min`,
    inHours: (v: { n: number }) => `${v.n} h`,
    justNow: 'proprio ora',
    minutesAgo: (v: { n: number }) => `${v.n} min fa`,
    hoursAgo: (v: { n: number }) => `${v.n} h fa`,
    yesterday: 'ieri',
    daysAgo: (v: { n: number }) => pl(v.n, { one: '1 giorno fa', other: `${v.n} giorni fa` }),
  },
};
