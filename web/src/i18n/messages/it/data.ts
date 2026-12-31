import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('it');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `Doppio controllo AI: spam al ${v.pct}%`,
    ai: 'Al doppio controllo AI è sembrato spam',
    links: (v: { n: number }) => pl(v.n, { one: '1 link in un solo messaggio', other: `${v.n} link in un solo messaggio` }),
    linksMany: 'Molti link in un solo messaggio',
    phrases: (v: { n: number }) => pl(v.n, { one: 'Una frase tipica dello spam', other: `${v.n} frasi tipiche dello spam` }),
    phrasesMany: 'Diverse frasi tipiche dello spam',
    markupLinks: 'Link scritti in HTML o BBCode, un classico dei bot di spam',
    urlOnly: 'Il messaggio è solo un link',
    disposable: 'Inviato da un servizio di email usa e getta',
    disposableFrom: (v: { domain: string }) => `Inviato da un servizio di email usa e getta (${v.domain})`,
    gibberish: 'Il messaggio sembra scritto pestando a caso sulla tastiera',
    noBrowser: 'Inviato da uno script: nessun browser e nessuna pagina di provenienza',
    honeypot: 'Il campo nascosto honeypot è stato compilato',
    sensitive: 'Ha un campo che sembra raccogliere password o dati di carte',
    sensitiveField: (v: { field: string }) => `Ha un campo che sembra raccogliere password o dati di carte («${v.field}»)`,
    phishingLure: 'Sembra phishing: un problema con un account e un link per verificarlo',
    walletAddress: 'Contiene un indirizzo di wallet crypto',
    botSender: 'Inviato da un indirizzo che il nostro controllo anti-bot ha individuato su un altro modulo',
    sameText: 'Lo stesso testo ha aperto diversi moduli nuovi in pochi minuti',
    formFlagged: 'Il modulo è segnalato per una verifica',
    marketplacePhish: 'Sembra una truffa da marketplace: «il tuo articolo è stato venduto» e un link per incassare',
    leadgenSender: 'Inviato da un dominio usato per proposte commerciali di massa',
    placeholderPhone: 'Contiene un numero di telefono finto che un noto bot di spam inserisce',
    generatedCompany: 'Il nome dell’azienda sembra inventato da un bot',
    botLead: 'Compilato con i dati inventati che usa un noto bot per moduli',
    botCompany: 'Indica un grande marchio come azienda, come fa un noto bot per moduli',
    botName: 'Nome e cognome attaccati, come li scrive un noto bot per moduli',
    other: 'Segnalato da uno dei nostri controlli automatici',
  },
  deliveryError: {
    recipient_removed: 'l’indirizzo è stato rimosso dal tuo account',
    channel_disabled: 'il canale è stato disattivato prima dell’invio del riepilogo',
    recipient_unverified: 'l’indirizzo non è ancora verificato',
    byok_key_rejected: 'Resend ha rifiutato la tua chiave API, quindi aspetta il riepilogo',
    instant_limit_reached: 'le email immediate di oggi sono esaurite, quindi aspetta il riepilogo',
    channel_type_unsupported: 'questo tipo di canale non è supportato per questo modulo',
  },
  removedChannel: 'Canale rimosso',
  request: {
    serverError: 'Qualcosa è andato storto da parte nostra. Riprova tra un momento.',
    failed: 'Non ha funzionato. Riprova.',
    network: 'Impossibile raggiungere sendm8. Controlla la connessione, o se un ad blocker sta bloccando la richiesta, e riprova.',
    networkShort: 'Impossibile raggiungere sendm8. Controlla la connessione e riprova.',
    badResponse: 'Il server ha inviato una risposta che non capiamo. Riprova.',
  },
};
