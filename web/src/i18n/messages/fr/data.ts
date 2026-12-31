import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `Double vérification par IA : spam à ${v.pct} %`,
    ai: 'La double vérification par IA y a vu du spam',
    links: (v: { n: number }) => pl(v.n, { one: `${v.n} lien dans un seul message`, other: `${v.n} liens dans un seul message` }),
    linksMany: 'Beaucoup de liens dans un seul message',
    phrases: (v: { n: number }) =>
      pl(v.n, { one: v.n === 1 ? 'Une formule de spam connue' : `${v.n} formule de spam connue`, other: `${v.n} formules de spam connues` }),
    phrasesMany: 'Plusieurs formules de spam connues',
    markupLinks: 'Des liens écrits en HTML ou en BBCode, un classique des robots spammeurs',
    urlOnly: 'Le message n’est qu’un lien',
    disposable: 'Envoyé depuis une adresse e-mail jetable',
    disposableFrom: (v: { domain: string }) => `Envoyé depuis une adresse e-mail jetable (${v.domain})`,
    gibberish: 'Le message ressemble à des touches tapées au hasard',
    noBrowser: 'Envoyé par un script : ni navigateur, ni page d’origine',
    honeypot: 'Le champ piège caché a été rempli',
    sensitive: 'Contient un champ qui semble demander des mots de passe ou des numéros de carte',
    sensitiveField: (v: { field: string }) =>
      `Contient un champ qui semble demander des mots de passe ou des numéros de carte (« ${v.field} »)`,
    phishingLure: 'Ressemble à du phishing : un problème de compte et un lien pour le vérifier',
    walletAddress: 'Contient une adresse de portefeuille crypto',
    botSender: 'Envoyé depuis une adresse repérée par notre détection de bots sur un autre formulaire',
    sameText: 'Le même texte a ouvert plusieurs nouveaux formulaires en quelques minutes',
    formFlagged: 'Le formulaire est signalé pour vérification',
    marketplacePhish: 'Ressemble à une arnaque de vente en ligne : « votre article est vendu », avec un lien pour être payé',
    leadgenSender: 'Envoyé depuis un domaine utilisé pour du démarchage commercial',
    placeholderPhone: 'Contient un faux numéro de téléphone que saisit un robot spammeur connu',
    generatedCompany: 'Le nom de l’entreprise semble inventé par un robot',
    botLead: 'Rempli avec les informations inventées qu’utilise un robot à formulaires connu',
    botCompany: 'Indique une grande marque comme entreprise, comme le fait un robot à formulaires connu',
    botName: 'Prénom et nom collés, comme les écrit un robot à formulaires connu',
    other: 'Signalé par l’un de nos contrôles automatiques',
  },
  deliveryError: {
    recipient_removed: 'l’adresse a été retirée de votre compte',
    channel_disabled: 'le canal a été désactivé avant l’envoi du récapitulatif',
    recipient_unverified: 'l’adresse n’est pas encore vérifiée',
    byok_key_rejected: 'Resend a refusé votre clé API, il attend donc le récapitulatif',
    instant_limit_reached: 'les e-mails instantanés du jour sont épuisés, il attend donc le récapitulatif',
    channel_type_unsupported: 'ce type de canal n’est pas pris en charge pour ce formulaire',
  },
  removedChannel: 'Canal supprimé',
  request: {
    serverError: 'Un problème est survenu de notre côté. Réessayez dans un instant.',
    failed: 'Ça n’a pas marché. Réessayez.',
    network:
      'Impossible de joindre sendm8. Vérifiez votre connexion, ou qu’un bloqueur de publicités n’arrête pas la requête, puis réessayez.',
    networkShort: 'Impossible de joindre sendm8. Vérifiez votre connexion et réessayez.',
    badResponse: 'Le serveur a renvoyé une réponse incompréhensible. Réessayez.',
  },
};
