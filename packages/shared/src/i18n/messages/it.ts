import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("it");
const messages = (n: number) => pl(n, { one: `${n} messaggio`, other: `${n} messaggi` });
const waiting = (n: number) => pl(n, { one: `${messages(n)} è in attesa`, other: `${messages(n)} sono in attesa` });
const thereAreWaiting = (n: number) => pl(n, { one: `c’è ${messages(n)} in attesa`, other: `ci sono ${messages(n)} in attesa` });
const receiveThem = (n: number) => pl(n, { one: "Conferma per riceverlo.", other: "Conferma per riceverli." });
const newMessages = (n: number) => pl(n, { one: `${n} nuovo messaggio`, other: `${n} nuovi messaggi` });
/** After "Finora": "Finora si sono iscritte 3 persone." */
const signedUp = (n: number) => pl(n, { one: `si è iscritta ${n} persona`, other: `si sono iscritte ${n} persone` });
const newSignUps = (n: number) => pl(n, { one: `${n} nuova iscrizione`, other: `${n} nuove iscrizioni` });
const signUps = (n: number) => pl(n, { one: `${n} iscrizione`, other: `${n} iscrizioni` });

export const it: Messages = {
  languageName: "Italiano",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Cambia",
    notification: {
      subject: (v: { form: string }) => `Nuovo messaggio: ${v.form}`,
      testPrefix: "[Test]",
      testTag: "Test",
      preheader: (v: { form: string }) => `${v.form} ha ricevuto un nuovo messaggio.`,
      heading: (v: { form: string }) => `C’è posta per ${v.form}.`,
      newMessage: (v: { site: string | null }) => (v.site ? `Nuovo messaggio dal modulo di ${v.site}` : "Nuovo messaggio dal tuo modulo"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, da ${v.site}` : v.when),
      message: "Messaggio",
      leftBlank: "Non compilato",
      noFields: "Non è stato inviato nessun campo.",
      attachments: "Allegati",
      attachmentsNote: "I link per scaricarli scadono dopo una settimana. I file restano nella tua dashboard.",
      claim: (v: { email: string }) =>
        `Questo modulo non è ancora collegato a un account. Accedi con ${v.email} e verrà spostato in un account, con tutti i messaggi conservati, una cartella spam e, se vuoi, avvisi su Discord o Slack. È gratis.`,
      signIn: "Accedi a sendm8",
      reply: (v: { email: string }) => `Rispondi a questa email per scrivere a ${v.email}.`,
      open: "Apri in sendm8",
      settings: "Impostazioni notifiche",
      report: "Segnala un abuso",
      markSpam: "Segna come spam",
      stopForm: "Blocca le email di questo modulo",
      inviteHeading: "Sembra che i visitatori abbiano trovato il tuo modulo.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `Accedi gratis con ${v.email} (in un minuto, con Google, GitHub o un codice via email) e il modulo passa in un account: ${v.accountLimit} messaggi al mese invece di ${v.limit}, una posta in arrivo con ricerca ed esportazione CSV, una cartella spam da controllare e webhook o avvisi su Discord, Slack o Telegram.`,
    },
    confirm: {
      subject: (v: { site: string | null }) =>
        v.site ? `Conferma la ricezione dei messaggi dal modulo su ${v.site}` : "Conferma la ricezione dei messaggi da un modulo",
      preheader: (v: { waiting: number }) =>
        pl(v.waiting, {
          one: `${messages(v.waiting)} ti aspetta. Conferma per riceverlo.`,
          other: `${messages(v.waiting)} ti aspettano. Conferma per riceverli.`,
        }),
      tag: "In attesa",
      heading: "C’è posta che ti aspetta.",
      lead: (v: { site: string | null; email: string; waiting: number }) => {
        const n = thereAreWaiting(v.waiting);
        return `Un modulo${v.site ? ` su ${v.site}` : ""} è configurato per inviare i suoi messaggi a ${v.email} tramite sendm8. ${n.charAt(0).toUpperCase()}${n.slice(1)}.`;
      },
      scriptedHeading: "Qualcuno ha configurato un modulo per te.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un assistente IA o uno script di configurazione ha appena configurato un modulo${v.site ? ` su ${v.site}` : ""} per te e ha inviato un messaggio di prova. Il modulo usa sendm8, che ti inoltra via email quello che i visitatori inviano tramite il modulo. Conferma e i messaggi dal tuo sito arriveranno a ${v.email}.`,
      claimedSite: (v: { site: string }) => `Chi l’ha configurato dice che il modulo è per ${v.site}. Non l’abbiamo verificato.`,
      button: "Conferma e ricevi",
      notMe: "Non sono io",
      notExpecting: (v: { notMe: string }) =>
        `Non te lo aspettavi? Apri il link e scegli «${v.notMe}». Bloccheremo il modulo e non ti scriveremo mai più a riguardo.`,
      tip: (v: { endpoint: string }) =>
        `Suggerimento: per non mostrare il tuo indirizzo nel codice sorgente della pagina, usa invece ${v.endpoint} come action del modulo.`,
      footer: "Ricevi questa email una sola volta perché in un messaggio inviato tramite un modulo è stato indicato questo indirizzo. Il link scade tra 24 ore.",
      linkLabel: "Conferma (o segnala che non sei tu)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `Conferma la tua lista di iscrizione su ${v.site}` : "Conferma la tua lista di iscrizione"),
      preheader: (v: { waiting: number }) => `Finora ${signedUp(v.waiting)}. Conferma che la lista è tua.`,
      tag: "In attesa",
      heading: "C’è gente che si iscrive alla tua lista.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un modulo di iscrizione${v.site ? ` su ${v.site}` : ""} conserva la sua lista su sendm8, per ${v.email}. Finora ${signedUp(v.waiting)}.`,
      scriptedHeading: "Qualcuno ha configurato una lista di iscrizione per te.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un assistente IA o uno script di configurazione ha configurato per te una lista di iscrizione${v.site ? ` su ${v.site}` : ""}, come una lista d’attesa o un campo di iscrizione a una newsletter, e ha iscritto un indirizzo di prova. sendm8 conserva la lista per ${v.email}, così puoi esportarla.`,
      claimedSite: (v: { site: string }) => `Chi l’ha configurata dice che la lista è per ${v.site}. Non l’abbiamo verificato.`,
      button: "Conferma la lista",
      notExpecting: (v: { notMe: string }) =>
        `Non te lo aspettavi? Apri il link e scegli «${v.notMe}». Bloccheremo la lista, cancelleremo le sue iscrizioni e non ti scriveremo mai più a riguardo.`,
      noEmail:
        "sendm8 non scrive mai alle persone della tua lista. Accedi con questo indirizzo per vedere chi si è iscritto ed esportare la lista per il tuo strumento di email.",
      footer: "Ricevi questa email una sola volta perché un modulo di iscrizione ha indicato questo indirizzo come quello del proprietario della lista. Il link scade tra 24 ore.",
    },
    listSummary: {
      subject: (v: { total: number }) => `Le tue liste sendm8: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} nelle ultime 24 ore.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "Ecco come sono cresciute le tue liste nelle ultime 24 ore.",
      growth: (v: { added: string; total: string }) => `nuove: ${v.added}, totale: ${v.total}`,
      open: "Apri le tue liste",
      unclaimed: (v: { email: string }) => `Accedi con ${v.email} per vedere chi si è iscritto ed esportare la lista. È gratis.`,
      signIn: "Accedi per vedere la tua lista",
      noEmail: "sendm8 non scrive mai alle persone della tua lista: esportala e scrivi loro dal tuo strumento di email.",
      footer: "Un’email al giorno, e solo nei giorni in cui qualcuno si iscrive.",
      stop: "Disattiva questi riepiloghi",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Ancora in attesa: ${messages(v.waiting)}${v.site ? ` su ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. ${receiveThem(v.waiting)} Questo è l’unico promemoria.`,
      tag: "Promemoria",
      heading: "La posta del tuo modulo si sta accumulando.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Il giorno ${v.date} ti abbiamo chiesto se ${v.email} dovesse ricevere i messaggi di un modulo${v.site ? ` su ${v.site}` : ""}. Non abbiamo avuto risposta e intanto ${thereAreWaiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) => `Non è tuo? Apri il link e scegli «${v.notMe}»: il modulo verrà bloccato per sempre.`,
      footer: "È l’unico promemoria che invieremo per questo modulo. Il link scade tra 24 ore.",
    },
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Ancora in attesa: ${signUps(v.waiting)}${v.site ? ` su ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `Finora ${signedUp(v.waiting)}. Conferma che la lista è tua. Questo è l’unico promemoria.`,
      tag: "Promemoria",
      heading: "La tua lista ti sta ancora aspettando.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Il giorno ${v.date} ti abbiamo chiesto se una lista di iscrizione${v.site ? ` su ${v.site}` : ""} fosse di ${v.email}. Non abbiamo avuto risposta e finora ${signedUp(v.waiting)}.`,
      cap: (v: { limit: string }) =>
        `Finché non la confermi, la lista accoglie al massimo ${v.limit} persone. Oltre quel numero, a chi prova a iscriversi viene chiesto di riprovare più tardi.`,
      notYours: (v: { notMe: string }) => `Non è tua? Apri il link e scegli «${v.notMe}». Bloccheremo la lista e cancelleremo le sue iscrizioni.`,
      footer: "È l’unico promemoria che invieremo per questa lista. Il link scade tra 24 ore.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Il tuo modulo${v.site ? ` su ${v.site}` : ""} ha raggiunto il limite mensile`
          : `Il tuo modulo${v.site ? ` su ${v.site}` : ""} ha usato ${v.used} messaggi gratuiti su ${v.limit}`,
      preheader: (v: { full: boolean }) =>
        v.full ? "I nuovi messaggi vengono rifiutati. Accedi per alzare il limite." : "Accedi per alzare il limite prima di raggiungerlo.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Limite raggiunto" : `${v.used} su ${v.limit} usati`),
      heading: (v: { full: boolean }) => (v.full ? "Il tuo modulo ha raggiunto il limite mensile." : "Il tuo modulo va forte."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Il tuo modulo sendm8${v.site ? ` su ${v.site}` : ""} ha raggiunto quota ${v.limit} messaggi gratuiti questo mese, quindi i nuovi messaggi verranno rifiutati fino al primo del mese prossimo o finché non accedi.`
          : `Il tuo modulo sendm8${v.site ? ` su ${v.site}` : ""} ha usato ${v.used} messaggi gratuiti su ${v.limit}, il massimo mensile per un modulo senza account. Raggiunta quota ${v.limit}, i nuovi messaggi vengono rifiutati.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `Accedere con ${v.email} è gratis, richiede un minuto (con Google, GitHub o un codice via email) e alza il limite a ${v.accountLimit} messaggi al mese. Il tuo modulo passa in una dashboard con tutti i messaggi, la ricerca e l’esportazione CSV, e può anche inviare a Discord, Slack, Telegram o a un webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        `${pl(v.perDay, {
          one: `Senza account, ogni giorno parte solo ${v.perDay} email immediata.`,
          other: `Senza account, ogni giorno partono solo ${v.perDay} email immediate.`,
        })} Le altre arrivano in un unico riepilogo alle ore ${v.hour}.`,
      button: "Accedi e alza il limite",
      otherAddress:
        "Non puoi accedere con quell’indirizzo? Accedi con un account qualsiasi, poi aggiungilo in «Impostazioni → Indirizzi email». Appena è verificato, il modulo passa nel tuo account.",
      footer: "Inviamo questa email al massimo due volte al mese per modulo: una quando ti avvicini al limite, una quando lo raggiungi.",
    },
    spam: {
      subject: (v: { total: number }) =>
        pl(v.total, {
          one: `${messages(v.total)} è finito nella cartella spam`,
          other: `${messages(v.total)} sono finiti nella cartella spam`,
        }),
      headline: (v: { total: number }) =>
        pl(v.total, {
          one: `Questa settimana ${messages(v.total)} è finito nello spam.`,
          other: `Questa settimana ${messages(v.total)} sono finiti nello spam.`,
        }),
      keptOut: (v: { total: number }) =>
        pl(v.total, {
          one: "L’abbiamo tenuto fuori dalla tua posta in arrivo.",
          other: "Li abbiamo tenuti fuori dalla tua posta in arrivo.",
        }),
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? pl(v.total, {
              one: "Sembrava un caso netto, ma i filtri possono sbagliare.",
              other: "Sembravano tutti casi netti, ma i filtri possono sbagliare.",
            })
          : v.borderline === 1
            ? pl(v.total, {
                one: "Era un caso dubbio, quindi conviene darci un’occhiata.",
                other: "Uno era un caso dubbio, quindi conviene darci un’occhiata.",
              })
            : `${v.borderline} erano casi dubbi, quindi conviene darci un’occhiata.`,
      inSpam: (v: { n: number }) => `${v.n} nello spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: `${v.n} caso dubbio`, other: `${v.n} casi dubbi` }),
      reviewFolder: "Controlla la cartella spam di questo modulo",
      reviewButton: "Controlla lo spam",
      unclaimed: (v: { total: number }) =>
        pl(v.total, {
          one: "Accedi con questo indirizzo email per vederlo e, se è un messaggio vero, rimetterlo nella posta in arrivo.",
          other: "Accedi con questo indirizzo email per vederli e rimettere nella posta in arrivo quelli veri.",
        }),
      signInButton: "Accedi per controllare",
      footer: (v: { days: number }) =>
        `Ricevi questa email al massimo una volta a settimana, e solo quando qualcosa finisce nello spam. Lo spam viene conservato per ${pl(v.days, { one: `${v.days} giorno`, other: `${v.days} giorni` })}, poi eliminato.`,
      notSpam: "Non è spam",
      notSpamHint: "Qui sotto trovi i casi più incerti. C’è qualcosa di vero? Il suo link «Non è spam» lo sposta nella posta in arrivo e te lo inoltra.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} è vicino al suo limite mensile`,
      preheader: "Al limite, i nuovi invii vengono rifiutati fino al 1° del mese.",
      tag: "Vicino al limite",
      heading: "Un modulo è vicino al suo limite mensile.",
      lead: (v: { limit: string }) => `Ogni modulo accetta ${v.limit} invii per mese solare (UTC). Finora questo mese:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} su ${v.limit}`,
      atCap: "Al limite, i nuovi invii vengono rifiutati, non messi in coda: i visitatori vedono un errore che dice che il modulo ha raggiunto il limite mensile. Il conteggio riparte il 1° del mese.",
      fix: "Anche lo spam conta. Se un bot sta compilando un modulo, la sua cartella spam lo mostrerà, e un campo honeypot, un captcha o un elenco di siti consentiti nelle impostazioni del modulo lo fermeranno. Se i messaggi sono veri e te ne servono di più, puoi ospitare sendm8 in proprio senza limite.",
      button: "Controlla la sua cartella spam",
      footer: "Ti mandiamo questa email al massimo una volta al mese.",
    },
    needMore: {
      ask: "Ti serve di più?",
      tell: "Dicci quali extra vorresti e se pagheresti circa 12 $ al mese",
      subject: "Mi serve di più da sendm8",
      need: "Quali vorresti: risposte automatiche ai tuoi visitatori, niente marchio sendm8 o limiti più alti? Per ora non ne esiste nessuno, e tutto ciò che è gratis oggi resta gratis.",
      pay: "Pagheresti circa 12 $ al mese?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `Il tuo spazio file su sendm8: ${v.used} su ${v.limit} usati`,
      tag: "Spazio",
      heading: "Il tuo spazio per i file si sta riempiendo.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `I file caricati tramite i tuoi moduli occupano ${v.used} dei ${v.limit} del tuo account.`
          : `I file caricati tramite il tuo modulo occupano ${v.used} dei ${v.limit} a disposizione di un modulo senza account.`,
      atCap: "Quando è pieno, i messaggi continuano ad arrivare, ma i file inviati con loro non vengono salvati.",
      fixAccount: "Eliminando i messaggi che non ti servono più elimini anche i loro file e liberi spazio.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Accedi gratis con ${v.email} e i nuovi file conteranno sui ${v.accountLimit} di un account. Lì puoi anche eliminare i vecchi messaggi, liberando lo spazio dei loro file.`,
      buttonAccount: "Apri i tuoi moduli",
      buttonUnclaimed: "Accedi",
      footer: "Ti mandiamo questa email al massimo una volta al mese, finché lo spazio è pieno oltre l’80%.",
    },
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `La lista ${v.list} è al completo` : `La lista ${v.list} è quasi al completo`),
      preheader: (v: { full: boolean }): string =>
        v.full ? "Le nuove iscrizioni vengono rifiutate." : "Quando sarà al completo, le nuove iscrizioni verranno rifiutate.",
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Al completo" : `${v.count} su ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "La tua lista è al completo." : "La tua lista è quasi al completo."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `La lista ${v.list} ha ${v.limit} persone, il massimo che può contenere. Le nuove iscrizioni vengono rifiutate: a chi prova a iscriversi viene detto che la lista è al completo.`
          : `La lista ${v.list} ha ${v.count} persone e può contenerne ${v.limit}. Oltre quel numero, le nuove iscrizioni verranno rifiutate: a chi prova a iscriversi verrà detto che la lista è al completo.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Accedi gratis con ${v.email} e la lista passa in un account, dove può contenere ${v.accountLimit} persone. Lì puoi vedere chi si è iscritto ed esportare la lista.`,
      fixAccount:
        "Esporta la lista e rimuovi chi non ha più bisogno di esserci, oppure spostala nel tuo strumento di email. Se ti serve una lista più grande, puoi ospitare sendm8 in proprio senza limite.",
      buttonUnclaimed: "Accedi e alza il limite",
      buttonAccount: "Apri la tua lista",
      footer: "Inviamo questa email al massimo due volte al mese per lista: una quando è quasi al completo, una quando è al completo.",
    },
    digest: {
      subject: (v: { total: number }) => `Il tuo riepilogo sendm8: ${newMessages(v.total)}`,
      preheader: (v: { total: number }) => `Oggi: ${newMessages(v.total)}.`,
      heading: (v: { total: number }) => `${newMessages(v.total)}.`,
      intro: "Ecco cosa è arrivato dall’ultimo riepilogo.",
      more: (v: { n: number }) =>
        pl(v.n, { one: `…e ${v.n} altro nella tua dashboard.`, other: `…e altri ${v.n} nella tua dashboard.` }),
      noFields: "(nessun campo)",
      footer: "Li vuoi subito? Aggiungi la tua chiave Resend per avere email immediate senza limiti.",
      settings: "Impostazioni email",
      instantCap: (v: { perDay: number }) =>
        `Perché un riepilogo? Hai raggiunto ${v.perDay} email immediate in un giorno, il limite giornaliero del mittente condiviso di sendm8, quindi le altre hanno aspettato questa email.`,
      instantCapFix: "La tua chiave Resend elimina il limite (in «Email & BYOK» nella dashboard). Discord, Slack, Telegram e i webhook non hanno mai limiti.",
      instantCapFixUnclaimed: "Accedi gratis per aggiungere la tua chiave Resend, che elimina il limite, o per ricevere ogni messaggio su Discord, Slack, Telegram o tramite webhook, che non hanno mai limiti.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} è il tuo codice di accesso a sendm8`,
      preheader: (v: { minutes: number }) => `Inseriscilo nella pagina di accesso. Vale una volta, per ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minuti` })}.`,
      heading: "Il tuo codice di accesso",
      lead: (v: { email: string }) => `Inserisci questo codice nella pagina di accesso di sendm8 per accedere come ${v.email}.`,
      codeLabel: "Codice di accesso",
      expires: (v: { minutes: number }) => `Vale una volta, per ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minuti` })}.`,
      notYou: "Non l’hai chiesto tu? Puoi ignorare questa email. Nessuno può accedere senza il codice, e scade da solo.",
      footer: "Ricevi questa email perché qualcuno ha chiesto di accedere a sendm8 con questo indirizzo.",
    },
    signInAttached: {
      subject: "Accedere a sendm8",
      preheader: "Questo indirizzo fa parte di un account sendm8, quindi non riceve codici di accesso.",
      heading: "Accedi come fai di solito.",
      lead: (v: { email: string }) => `Qualcuno ha chiesto un codice di accesso a sendm8 per ${v.email}. Quell’indirizzo è collegato a un account sendm8, quindi non gli inviamo codici.`,
      fix: "Accedi a quell’account come fai di solito. I suoi moduli sono lì.",
      button: "Vai all’accesso",
      notYou: "Non l’hai chiesto tu? Puoi ignorare questa email. Non è cambiato nulla.",
      footer: "Ricevi questa email perché qualcuno ha chiesto di accedere a sendm8 con questo indirizzo.",
    },
  },

  page: {
    languagePage: {
      title: "Lingua delle email",
      heading: "In che lingua ti scriviamo?",
      lead: (v: { email: string }) => `Scegli la lingua delle email che sendm8 invia a ${v.email} per i moduli non ancora collegati a un account.`,
      saved: "Salvato. D’ora in poi ti scriveremo in questa lingua.",
      none: "Qui non c’è niente da cambiare: i moduli di questo indirizzo ora sono in un account, e per il momento le email degli account sono in inglese.",
    },
    poweredBy: (v: { sendm8: string }) => `Con la tecnologia di ${v.sendm8}`,
    language: "Lingua",
    back: (v: { host: string }) => `Torna a ${v.host}`,
    goBack: "Torna indietro",
    expired: {
      title: "Link scaduto",
      heading: "Questo link ha fatto il suo tempo.",
      body: "I link di conferma durano 24 ore e funzionano una sola volta. Se te ne abbiamo già mandato uno più recente, usa quello. Te ne arriverà uno nuovo con il prossimo messaggio.",
      resendBody: "I link di conferma durano 24 ore. Possiamo inviarne uno nuovo allo stesso indirizzo.",
      resend: "Inviami un nuovo link",
      listBody: "I link di conferma durano 24 ore e funzionano una sola volta. Se te ne abbiamo già mandato uno più recente, usa quello. Te ne arriverà uno nuovo con la prossima iscrizione.",
    },
    resend: {
      title: "Nuovo link inviato",
      heading: "Controlla la tua casella di posta.",
      body: "Abbiamo inviato un nuovo link di conferma allo stesso indirizzo. Dura 24 ore. Se tra qualche minuto non lo trovi, guarda nello spam.",
      failedTitle: "Link non inviato",
      failedHeading: "Non siamo riusciti a inviare un nuovo link.",
      failedBody: "Riprova domani. Oppure accedi a sendm8 con questo indirizzo: il modulo passa nel tuo account e i messaggi in attesa ti arrivano.",
      failedBodyList: "Riprova domani. Oppure accedi a sendm8 con questo indirizzo: la lista passa nel tuo account, con tutte le persone che si sono iscritte.",
    },
    confirm: {
      title: "Conferma la ricezione dei messaggi",
      heading: "Li inviamo a te?",
      lead: (v: { email: string }) => `Il modulo di un sito web vuole inviare i suoi messaggi a ${v.email}.`,
      yes: "Sì, inviameli",
      no: "Non sono io, blocca tutto",
    },
    confirmList: {
      title: "Conferma la tua lista di iscrizione",
      heading: "Questa lista è tua?",
      lead: (v: { email: string }) => `Il modulo di iscrizione di un sito conserva la sua lista di iscritti per ${v.email}.`,
      yes: "Sì, è mia",
    },
    confirmedList: {
      heading: "Tutto a posto. La tua lista è attiva.",
      body: (v: { email: string }) =>
        `Ora la lista appartiene a ${v.email}. Nei giorni in cui qualcuno si iscrive riceverai un breve riepilogo. sendm8 non scrive mai alle persone della lista.`,
      pitch:
        "Accedi con questa email per vedere chi si è iscritto, rimuovere chi te lo chiede ed esportare la lista in CSV per il tuo strumento di email. È gratis: accedi con Google, GitHub o un codice che inviamo a questo indirizzo.",
      signIn: "Accedi per vedere la tua lista",
    },
    declined: {
      title: "Bloccato",
      heading: "Fatto. Il modulo è bloccato.",
      body: (v: { email: string }) =>
        `Quel modulo non può più inviare nulla a ${v.email} e non ti scriveremo più a riguardo. I messaggi in attesa sono stati eliminati.`,
    },
    declinedList: {
      body: (v: { email: string }) =>
        `Quella lista di iscrizione è bloccata: non accetta più iscrizioni e non scriveremo più a ${v.email} a riguardo. Le iscrizioni raccolte sono state eliminate.`,
      mixedBody: (v: { email: string }) =>
        `Quei moduli e quelle liste di iscrizione sono bloccati e non scriveremo più a ${v.email} a riguardo. I messaggi in attesa e le iscrizioni raccolte dalle liste sono stati eliminati.`,
    },
    unsubscribe: {
      title: "Annulla iscrizione",
      heading: "Non inviare più qui i messaggi dei moduli?",
      lead: (v: { email: string }) =>
        `sendm8 smetterà di inviare a ${v.email} i messaggi che ricevono i tuoi moduli. Restano salvati, e puoi riattivare le email nelle impostazioni del modulo dopo aver effettuato l’accesso.`,
      stop: "Blocca le email",
      done: "Fatto. Niente più email dei messaggi.",
      doneBody: (v: { email: string }) =>
        `sendm8 non invierà più i messaggi dei moduli a ${v.email}. Restano salvati: accedi con questo indirizzo per leggerli o per riattivare le email.`,
      stopForm: "Bloccare questo modulo?",
      stopList: "Bloccare questa lista?",
    },
    unsubscribeList: {
      heading: "Disattivare i riepiloghi giornalieri?",
      lead: (v: { email: string }) =>
        `sendm8 smetterà di inviare a ${v.email} il conteggio giornaliero delle persone che si sono iscritte alla tua lista. Le persone possono ancora iscriversi e la lista le conserva. Accedi con questo indirizzo per riattivare i riepiloghi.`,
      done: "Fatto. Niente più riepiloghi giornalieri.",
      doneBody: (v: { email: string }) =>
        `sendm8 non invierà più riepiloghi giornalieri a ${v.email}. Le persone possono ancora iscriversi: accedi con questo indirizzo per vedere la lista o per riattivare i riepiloghi.`,
    },
    verdict: {
      title: "Spam o no",
      spamHeading: "Segnare questo messaggio come spam?",
      spamLead: (v: { form: string }) => `Finisce nella cartella spam di ${v.form}, e il prossimo messaggio dello stesso mittente a questo modulo avrà più probabilità di finirci anche lui.`,
      spam: "Segna come spam",
      notSpamHeading: "Spostare questo messaggio nella posta in arrivo?",
      notSpamLead: (v: { form: string }) => `Esce dalla cartella spam di ${v.form}, e il prossimo messaggio dello stesso mittente avrà meno probabilità di essere bloccato.`,
      notSpam: "Non è spam",
      spamDone: "Segnato come spam.",
      spamDoneBody: (v: { form: string }) => `Ora è nella cartella spam di ${v.form}.`,
      notSpamDone: "Spostato nella posta in arrivo.",
      notSpamDoneBody: (v: { form: string }) => `Ora è nella posta in arrivo di ${v.form}.`,
      delivering: "Te lo stiamo consegnando ora, come sarebbe dovuto arrivare.",
      undo: "Annulla",
      stuckHeading: "Questo messaggio non si può spostare da qui.",
      stuckBody: "È in attesa di revisione, oppure non è più né nella posta in arrivo né nello spam. Accedi per vederlo.",
      expired: "I link per segnare un messaggio durano un mese. Accedi per spostarlo dalla dashboard.",
      signIn: "Accedi",
    },
    formEmails: {
      title: "Email di questo modulo",
      stopHeading: (v: { form: string }) => `Bloccare le email di ${v.form}?`,
      stopLead: (v: { form: string; email: string }) => `sendm8 smetterà di inviare a ${v.email} i messaggi che riceve ${v.form}. I messaggi restano salvati, gli altri tuoi moduli continuano a scriverti e questo stesso link riattiva le email.`,
      stop: "Blocca le email di questo modulo",
      offHeading: (v: { form: string }) => `Le email di ${v.form} sono disattivate.`,
      offBody: (v: { email: string }) => `I nuovi messaggi restano salvati, solo non vengono inviati per email. Accedi con ${v.email} per leggerli. Hai cambiato idea? Riattivale qui quando vuoi, con questo stesso link.`,
      resume: "Riattiva le email",
      onHeading: (v: { form: string }) => `Le email di ${v.form} sono di nuovo attive.`,
      onBody: (v: { email: string }) => `I nuovi messaggi verranno di nuovo inviati a ${v.email}. Quelli arrivati mentre le email erano disattivate non sono stati inviati: accedi con questo indirizzo per leggerli.`,
      signIn: "Accedi per leggere i messaggi",
      claimedHeading: "Questo modulo ora fa parte di un account.",
      claimedBody: "Attiva o disattiva le sue email nelle impostazioni notifiche del modulo, dopo aver effettuato l’accesso.",
      settings: "Apri le impostazioni notifiche",
    },
    listSummaries: {
      title: "Riepiloghi giornalieri di questa lista",
      stopHeading: (v: { list: string }) => `Disattivare i riepiloghi giornalieri di ${v.list}?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 smetterà di inviare a ${v.email} il conteggio giornaliero delle persone che si sono iscritte a ${v.list}. Le persone possono ancora iscriversi e la lista le conserva, e questo stesso link riattiva i riepiloghi.`,
      stop: "Disattiva questi riepiloghi",
      offHeading: (v: { list: string }) => `I riepiloghi giornalieri di ${v.list} sono disattivati.`,
      offBody: (v: { email: string }) =>
        `Le persone possono ancora iscriversi e la lista le conserva. Accedi con ${v.email} per vedere chi si è iscritto. Hai cambiato idea? Riattiva i riepiloghi qui quando vuoi, con questo stesso link.`,
      resume: "Riattiva i riepiloghi",
      onHeading: (v: { list: string }) => `I riepiloghi giornalieri di ${v.list} sono di nuovo attivi.`,
      onBody: (v: { email: string }) => `${v.email} riceverà di nuovo un riepilogo nei giorni in cui qualcuno si iscrive.`,
      claimedHeading: "Questa lista ora fa parte di un account.",
      claimedBody: "Attiva o disattiva il suo riepilogo giornaliero nelle impostazioni della lista, dopo aver effettuato l’accesso.",
      dashboard: "Apri la tua dashboard",
    },
    confirmed: {
      title: "Confermato",
      heading: "Tutto a posto. La posta è in arrivo.",
      body: (v: { email: string }) => `Da ora i messaggi arriveranno a ${v.email}, a partire da quelli in attesa.`,
      pitch:
        "Accedi con questa email e il modulo passa in un account: tutti i messaggi in un unico posto, una cartella spam da controllare e, se vuoi, avvisi su Discord, Slack o Telegram. È gratis: accedi con Google, GitHub o un codice che inviamo a questo indirizzo.",
      signIn: "Accedi per vedere i tuoi messaggi",
    },
    goLive: {
      heading: "Manca solo una cosa: il tuo sito",
      body: "Non abbiamo ancora ricevuto messaggi dal tuo sito. Se il modulo c’è già, inviati un messaggio dal sito pubblicato per verificare. Altrimenti, dai questo testo al tuo strumento di IA o a chi realizza il sito:",
      html: "Oppure aggiungi il modulo da te con l’HTML",
    },
    openDashboard: {
      button: "Apri la tua dashboard",
      note: (v: { email: string; minutes: number }) => `Ti fa accedere come ${v.email}, senza password. Il pulsante funziona per ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minuti` })}.`,
      pitch: "Il tuo modulo include anche una dashboard gratuita: tutti i messaggi in un unico posto, una cartella spam da controllare e, se vuoi, avvisi su Discord, Slack o Telegram.",
      listPitch: "La tua lista include anche una dashboard gratuita: vedi chi si è iscritto, rimuovi chi lo chiede ed esporta la lista in CSV per il tuo strumento email.",
      signedInOther: (v: { email: string; current: string }) =>
        `Hai effettuato l’accesso come ${v.current}. Per portare i moduli e le liste di ${v.email} in quell’account, aggiungi l’indirizzo in «Impostazioni → Indirizzi email».`,
      attached: (v: { email: string }) => `${v.email} fa parte di un account sendm8. Accedi a quell’account come fai di solito.`,
      title: "Accedi",
      expiredHeading: "Quel pulsante è scaduto.",
      expiredBody: "Funziona una volta, per qualche minuto dopo la conferma. Accedi in un altro modo: con GitHub, Google o un codice che ti inviamo via email.",
      attachedHeading: "Accedi come fai di solito.",
      signedInHeading: "Hai effettuato l’accesso con un altro account.",
      signIn: "Accedi",
    },
    heardFrom: {
      title: "Come hai conosciuto sendm8?",
      oneTap: "Facoltativo, basta un tocco.",
      choices: {
        search: "Motore di ricerca",
        ai_tool: "Uno strumento di AI (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Social media",
        friend: "Un amico o un collega",
        article: "Un post o un articolo",
        other: "Altro",
      },
      thanks: "Grazie, ci è utile.",
      whichOne: "Quale?",
      optional: "(facoltativo)",
      orTypeAnother: "Oppure scrivine un altro",
      anythingToAdd: "Vuoi aggiungere qualcosa?",
      placeholderFriend: "Chi dobbiamo ringraziare?",
      placeholderAi: "Quale?",
      placeholderOther: "Quale sito, post o persona?",
      save: "Salva",
      saved: "Salvato",
      expiredHeading: "Questa domanda è chiusa.",
      expiredBody: "Resta aperta per qualche minuto dopo la conferma e accetta una sola risposta. Quello che hai confermato funziona comunque.",
    },
    challenge: {
      title: "Un controllo veloce",
      heading: "Un controllo veloce.",
      lead: (v: { form: string }) => `Il tuo messaggio per ${v.form} è pronto a partire. Dobbiamo solo verificare che tu sia una persona.`,
      noScript: "Questo controllo richiede JavaScript. Attivalo e ricarica la pagina.",
      send: "Invia il messaggio",
      tooMany: "Troppi tentativi. Aspetta un minuto e riprova.",
      unavailable: "Al momento non riusciamo a eseguire il controllo. Riprova.",
      failed: "Controllo non superato. Riprova.",
      expiredTitle: "Link scaduto",
      expiredHeading: "Questo controllo è scaduto.",
      expiredBody: "Torna al modulo e invia di nuovo il messaggio.",
    },
    ownForm: {
      title: "Spam dal tuo modulo?",
      heading: "Ricevi spam dal tuo modulo?",
      lead: "Questo link era in un’email di sendm8 su un messaggio inviato con il tuo modulo. Segnalare un abuso segnala il modulo stesso, non chi l’ha compilato, quindi non ferma lo spam.",
      fix: "Accedi con l’indirizzo a cui arrivano queste email. È gratis, e lì trovi il tuo modulo con una cartella spam: sposta lì lo spam e la prossima volta riconosceremo prima quel mittente. Puoi anche ricevere queste email in un riepilogo giornaliero, o disattivarle.",
      signIn: "Accedi e sistema",
      misused: "Il modulo stesso viene usato per phishing, truffe o altri abusi?",
      report: "Segnala il modulo",
    },
    error: {
      title: "Messaggio non inviato",
      heading: "Qualcosa non ha funzionato.",
      slowDown: "Un attimo.",
      listTitle: "Iscrizione non inviata",
    },
  },

  visitor: {
    rate_limited: "Ehi, piano! Troppi invii, riprova tra un minuto.",
    form_not_found: "Questo modulo non esiste. Controlla l’URL nell’attributo action del modulo.",
    form_disabled: "Questo modulo è stato disattivato.",
    form_paused: "Al momento questo modulo non accetta invii.",
    origin_not_allowed: "Questo modulo non accetta invii da questo sito.",
    blocked: "Questo invio è stato bloccato.",
    site_blocked: "Gli invii da questo sito sono stati bloccati.",
    new_endpoints_paused: "I nuovi endpoint email sono in pausa per ora, quindi questo messaggio non è stato inviato. Riprova più tardi.",
    domain_bouncing: "Le nostre email al dominio di questo indirizzo oggi tornano indietro, quindi i nuovi endpoint email su quel dominio sono in pausa fino alla mezzanotte UTC e questo messaggio non è stato inviato. Controlla che l’indirizzo sia giusto o riprova domani.",
    quota_exceeded: "Questo modulo ha raggiunto il limite mensile di invii.",
    captcha_unavailable: "Al momento non riusciamo a verificare il captcha. Riprova.",
    captcha_failed: "Completa il captcha e riprova.",
    too_many_new_forms: "Troppi nuovi moduli creati in questo momento. Riprova domani.",
    tor_not_allowed: "Questo modulo non accetta invii fatti tramite Tor. Invialo di nuovo senza Tor.",
    unconfirmed_forms_waiting: "Questo indirizzo email ha già nuovi moduli in attesa di conferma. Confermali con i link nelle email che gli abbiamo inviato (controlla lo spam) oppure accedi a sendm8 con questo indirizzo, poi riprova.",
    new_forms_paused: "Nell’ultima ora sono stati creati troppi nuovi moduli su sendm8, quindi la creazione è in pausa. Riprova tra un’ora oppure accedi a sendm8 per creare subito un modulo.",
    inbox_declined: "Il titolare di questo indirizzo email ci ha chiesto di non inviargli messaggi dai moduli. Se sei tu, accedi a sendm8 con questo indirizzo per configurare i moduli.",
    internal_error: "Qualcosa è andato storto da parte nostra. Riprova.",
    invalid_email: "Inserisci un indirizzo email valido.",
    list_not_found: "Questa lista di iscrizione non esiste. Controlla l’URL nell’attributo action del modulo.",
    list_paused: "Al momento questa lista non accetta iscrizioni.",
    list_full: "Questa lista è al completo e non accetta nuove iscrizioni.",
    list_waiting: "Questa lista è nuova e non può accettare altre iscrizioni finché il proprietario non la conferma. Riprova più tardi.",
    email_required: "Inserisci il tuo indirizzo email.",
    disposable_email: (v: { domain: string }) => `Usa un indirizzo che terrai: gli indirizzi ${v.domain} sono temporanei.`,
    payload_too_large: (v: { size: string }) => `Gli invii non possono superare ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `Il campo «${v.field}» è troppo lungo (max ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `«${v.file}» è troppo grande. I file non possono superare ${v.size}.`,
    too_many_files: (v: { n: number }) => `Puoi allegare al massimo ${v.n} file per invio.`,
  },

  visitorList: {
    rate_limited: "Ehi, piano! Troppe iscrizioni, riprova tra un minuto.",
    origin_not_allowed: "Questa lista non accetta iscrizioni da questo sito.",
    blocked: "Questa iscrizione è stata bloccata.",
    site_blocked: "Le iscrizioni da questo sito sono state bloccate.",
    tor_not_allowed: "Questa lista non accetta iscrizioni fatte tramite Tor. Riprova senza Tor.",
    new_endpoints_paused: "Le nuove liste sono in pausa per ora, quindi la tua iscrizione non è stata registrata. Riprova più tardi.",
    domain_bouncing: "Le nostre email al dominio del proprietario di questa lista oggi tornano indietro, quindi le nuove liste su quel dominio sono in pausa fino alla mezzanotte UTC e la tua iscrizione non è stata registrata. Riprova domani.",
    too_many_new_forms:
      "Troppi nuovi moduli e liste creati in questo momento, quindi questa nuova lista non può ancora partire e la tua iscrizione non è stata registrata. Riprova domani.",
    new_forms_paused:
      "Nell’ultima ora sono stati creati troppi nuovi moduli e liste su sendm8, quindi la creazione è in pausa e la tua iscrizione non è stata registrata. Riprova tra un’ora oppure accedi a sendm8 per creare subito una lista.",
    unconfirmed_forms_waiting:
      "Questo indirizzo email ha già nuovi moduli o liste in attesa di conferma. Confermali con i link nelle email che gli abbiamo inviato (controlla lo spam) oppure accedi a sendm8 con questo indirizzo, poi riprova.",
    inbox_declined:
      "Il titolare di questo indirizzo email ci ha chiesto di non gestire liste di iscrizione per suo conto. Se sei tu, accedi a sendm8 con questo indirizzo per configurare una lista.",
    payload_too_large: (v: { size: string }) => `Le iscrizioni non possono superare ${v.size}.`,
  },

  thanks: {
    language: "Lingua",
    title: "Grazie",
    titleNamed: "Grazie · {name}",
    sent: "Messaggio inviato",
    headingStrong: "Grazie.",
    heading: "Il tuo messaggio è in viaggio.",
    body: "È stato inoltrato a chi gestisce il sito. Se dovrà risponderti, userà i recapiti che hai indicato.",
    bodyNamed: "È stato inoltrato a {name}. Se dovrà risponderti, userà i recapiti che hai indicato.",
    pendingHeading: "Il tuo messaggio è stato salvato.",
    pending: "Questo modulo è nuovo, quindi il tuo messaggio verrà inoltrato non appena chi gestisce il sito avrà confermato il proprio indirizzo email.",
    ownerSent: "Il modulo è tuo? Ti abbiamo inviato via email un link per confermarlo. Controlla la posta in arrivo e la cartella spam.",
    ownerSending: "Il modulo è tuo? Ti stiamo inviando via email un link per confermarlo. Controlla la posta in arrivo e la cartella spam.",
    listSent: "Iscrizione registrata",
    listHeading: "Sei nella lista.",
    listBody: "Grazie per l’iscrizione.",
    listBodyNamed: "Grazie per l’iscrizione alla lista di {name}.",
    listPosition: "Il tuo numero è {n}.",
    listOwnerSent: "La lista è tua? Ti abbiamo inviato via email un link per confermarla. Controlla la posta in arrivo e la cartella spam.",
    listOwnerSending: "La lista è tua? Ti stiamo inviando via email un link per confermarla. Controlla la posta in arrivo e la cartella spam.",
    back: "Indietro",
    backTo: "Torna a {host}",
    received: "Ricevuto: {time}",
    justNow: "proprio ora",
    ref: "Rif.",
    poweredBy: "Con la tecnologia di {sendm8}",
    report: "Segnala un abuso",
  },
};
