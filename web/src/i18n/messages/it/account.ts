import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('it');

export const account: AppMessages['account'] = {
  title: 'Impostazioni',
  sub: 'I tuoi indirizzi email e come vengono inviate le notifiche. Le impostazioni di ogni modulo si trovano nel modulo stesso.',
  loadFailed: 'Impossibile caricare le impostazioni email',

  addresses: {
    title: 'Indirizzi email',
    help: 'Indirizzi che possono ricevere notifiche. Ognuno deve prima confermare via email.',
    bounced: 'Respinto',
    bouncedHint: 'La posta per questo indirizzo è stata respinta o segnalata come spam, quindi abbiamo smesso di scrivergli.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `Verificato il ${v.date}` : 'Verificato'}${v.login ? ' · indirizzo di accesso' : ''}`,
    notVerified: 'Non verificato',
    sent: 'Inviato',
    sentStop: 'Inviato.',
    resendIn: (v: { time: string }) => `Reinvia tra ${v.time}`,
    resendLink: 'Reinvia link',
    resendLinkTo: (v: { email: string }) => `Reinvia il link a ${v.email}`,
    sending: 'Invio…',
    removeAddress: (v: { email: string }) => `Rimuovi ${v.email}`,
    addLabel: 'Aggiungi un indirizzo',
    add: 'Aggiungi e verifica',
    linkSent: (v: { email: string }) => `Link di verifica inviato a ${v.email}.`,
    added: (v: { email: string }) => `${v.email} aggiunto.`,
    checkInbox: (v: { email: string }) => `Controlla ${v.email}: c’è un link di verifica.`,
    removed: (v: { email: string }) => `${v.email} rimosso. I canali email che inviavano lì si sono fermati.`,
    newEmpty: 'Scrivi l’indirizzo a cui vuoi ricevere le notifiche.',
    newBad: 'Quell’email non sembra corretta. Controlla che non ci siano errori di battitura.',
  },

  usage: {
    title: 'Limite giornaliero di email',
    help: 'Condiviso da tutti i tuoi moduli. Si azzera alle 00:00 UTC.',
    noLimit: (v: { from: string }) => `Nessun limite. Le email partono dal tuo account Resend, da ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `${v.used} di ${v.limit} inviate oggi`,
    meterLabel: 'Email inviate oggi tramite il nostro mittente',
    meterValue: (v: { used: number; limit: number }) => `${v.used} di ${v.limit} email inviate oggi`,
    note: (v: { limit: number; digestAt: string }) =>
      `Dopo ${v.limit}, le email aspettano il riepilogo delle ${v.digestAt}. Discord, Slack, Telegram e i webhook non contano.`,
  },

  key: {
    title: 'La tua chiave Resend',
    help: 'Elimina il limite giornaliero e invia dal tuo dominio.',
    security: 'Conservata cifrata. Ne mostriamo sempre e solo gli ultimi quattro caratteri.',

    keyLabel: 'Chiave API di Resend',
    show: 'Mostra',
    hide: 'Nascondi',
    showKey: 'Mostra chiave',
    hideKey: 'Nascondi chiave',
    keyHint: 'In Resend: API Keys → Create API key (accesso completo).',
    fromLabel: 'Invia le notifiche da',
    fromHint: 'Deve essere su un dominio che hai verificato in Resend.',
    checking: 'Verifica…',
    replace: 'Sostituisci chiave',
    connect: 'Collega',

    checkingWithResend: 'Verifica con Resend…',
    checkFormat: 'La chiave sembra una chiave Resend',
    checkWho: 'Chiediamo a Resend chi sei',
    checkDomain: 'Controlliamo il tuo dominio di invio',
    stepDone: '(fatto)',
    stepNow: '(in corso)',

    rejectedTitle: 'Resend non l’ha accettata',
    checkFailedTitle: 'Impossibile verificare la chiave',
    nothingSaved: (v: { message: string }) => `${v.message} Non è stato salvato nulla.`,
    verifiedToast: 'Chiave verificata. Ora hai email illimitate.',

    connected: 'Collegata',
    rejected: 'Resend ha rifiutato la tua chiave',
    rejectedHelp: 'Le email aspettano il riepilogo finché non la sostituisci.',
    whatResendSaid: 'La risposta di Resend',
    savedKey: 'Chiave salvata:',
    canSend: 'Può inviare',
    rejectedTag: 'Rifiutata',
    remove: 'Rimuovi chiave',
    removeTitle: 'Rimuovere la tua chiave?',
    removeBody: (v: { limit: number }) => `Le email tornano a partire dal nostro mittente, con un limite di ${v.limit} al giorno.`,
    keep: 'Tienila',
    removing: 'Rimozione…',
    confirmRemove: 'Sì, rimuovi la chiave',
    removedToast: (v: { n: number }) =>
      `Chiave rimossa. Torni al nostro mittente, con ${pl(v.n, { one: '1 email immediata al giorno', other: `${v.n} email immediate al giorno` })}.`,
    removeFailed: (v: { error: string }) => `Impossibile rimuovere la chiave: ${v.error}`,

    formatEmpty: 'Prima incolla la chiave. Inizia con re_.',
    formatSpace: 'C’è uno spazio. Le chiavi non hanno spazi, quindi è stato copiato qualcosa in più.',
    formatPrefix: 'Le chiavi API di Resend iniziano con re_. Controlla di aver copiato la chiave e non il suo nome o ID.',
    formatShort: 'È troppo corta per essere una chiave Resend. Si è persa la parte finale?',
    formatChars: 'Contiene caratteri che le chiavi Resend non usano. Prova a copiarla di nuovo.',
  },

  sender: {
    legend: 'Invia le notifiche da',
    nameLabel: 'Nome del mittente',
    localLabel: 'Nome prima della @',
    domainLabel: 'Dominio verificato',
    freeLabel: 'Indirizzo del mittente',
    you: 'Tu',
    restricted: 'È una chiave di solo invio, quindi non possiamo elencare i tuoi domini. Scrivi un indirizzo su un dominio che hai verificato in Resend.',
    domainsError: (v: { error: string }) => `${v.error} Scrivi direttamente l’indirizzo.`,
    onlyVerified: 'Qui compaiono solo i domini che hai verificato in Resend.',
    noDomains: 'Ancora nessun dominio verificato in Resend. Scrivi un indirizzo su un dominio che hai verificato.',
    inboxesSay: (v: { from: string }) => `Nelle caselle di posta comparirà ${v.from}.`,
    checking: 'Verifica con Resend…',
    save: 'Salva mittente',
    savedToast: (v: { from: string }) => `Mittente salvato: ${v.from}`,
    fromEmpty: 'Da quale indirizzo devono arrivare le notifiche? Deve essere su un dominio che hai verificato in Resend.',
    fromBad: 'Usa un indirizzo come hello@yourdomain.com, oppure Your Name <hello@yourdomain.com>.',
    localBad: 'Prima della @ usa lettere, numeri, punti, trattini o segni più.',
  },
};
