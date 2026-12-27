import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');

export const account: AppMessages['account'] = {
  title: 'Paramètres',
  sub: 'Vos adresses e-mail et la façon dont les notifications sont envoyées. Les paramètres propres à chaque formulaire se trouvent dans le formulaire.',
  loadFailed: 'Impossible de charger vos paramètres e-mail',

  addresses: {
    title: 'Adresses e-mail',
    help: 'Les adresses qui peuvent recevoir des notifications. Chacune doit d’abord être confirmée par e-mail.',
    claimNote: 'Les formulaires configurés pour une adresse, comme <code>/f/hello@yourbusiness.com</code>, peuvent rejoindre ce compte : ajoutez l’adresse, ouvrez le lien que nous lui envoyons et choisissez de les déplacer. Pour un formulaire créé plus tard, ajoutez de nouveau l’adresse.',
    bounced: 'Rejetée',
    bouncedHint: 'Les e-mails envoyés à cette adresse ont été rejetés, ou signalés comme spam : nous avons donc arrêté d’y écrire.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `Vérifiée le ${v.date}` : 'Vérifiée'}${v.login ? ' · votre identifiant' : ''}`,
    notVerified: 'Non vérifiée',
    sent: 'Envoyé',
    sentStop: 'Envoyé.',
    resendIn: (v: { time: string }) => `Renvoyer dans ${v.time}`,
    resendLink: 'Renvoyer le lien',
    resendLinkTo: (v: { email: string }) => `Renvoyer le lien à ${v.email}`,
    sending: 'Envoi…',
    removeAddress: (v: { email: string }) => `Retirer ${v.email}`,
    addLabel: 'Ajouter une adresse',
    add: 'Ajouter et vérifier',
    linkSent: (v: { email: string }) => `Lien de vérification envoyé à ${v.email}.`,
    added: (v: { email: string }) => `${v.email} ajoutée.`,
    checkInbox: (v: { email: string }) => `Un lien de vérification vous attend à ${v.email}.`,
    removed: (v: { email: string }) => `${v.email} retirée. Les canaux e-mail qui y envoyaient sont arrêtés.`,
    newEmpty: 'Saisissez l’adresse à laquelle envoyer les notifications.',
    newBad: 'Cette adresse e-mail semble incorrecte. Vérifiez qu’il n’y a pas de faute de frappe.',
  },

  usage: {
    title: 'Limite quotidienne d’e-mails',
    help: 'Partagée par tous vos formulaires. Remise à zéro à 00:00 UTC.',
    noLimit: (v: { from: string }) => `Aucune limite. Les e-mails passent par votre propre compte Resend, depuis ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `${v.used} sur ${v.limit} envoyés aujourd’hui`,
    meterLabel: 'E-mails envoyés aujourd’hui par notre expéditeur',
    meterValue: (v: { used: number; limit: number }) => `${v.used} e-mails sur ${v.limit} envoyés aujourd’hui`,
    note: (v: { limit: number; digestAt: string }) =>
      `Au-delà de ${v.limit}, les e-mails attendent le récapitulatif de ${v.digestAt}. Discord, Slack, Telegram et les webhooks ne comptent pas.`,
  },

  key: {
    title: 'Votre propre clé Resend',
    help: 'Supprime la limite quotidienne et envoie depuis votre propre domaine.',
    security: 'Stockée chiffrée. Seuls les quatre derniers caractères sont affichés.',

    keyLabel: 'Clé API Resend',
    show: 'Afficher',
    hide: 'Masquer',
    showKey: 'Afficher la clé',
    hideKey: 'Masquer la clé',
    keyHint: 'Dans Resend : API Keys → Create API key (accès complet).',
    fromLabel: 'Envoyer les notifications depuis',
    fromHint: 'Doit appartenir à un domaine vérifié dans Resend.',
    checking: 'Vérification…',
    replace: 'Remplacer la clé',
    connect: 'Connecter',

    checkingWithResend: 'Vérification auprès de Resend…',
    checkFormat: 'La clé ressemble à une clé Resend',
    checkWho: 'Identification auprès de Resend',
    checkDomain: 'Vérification de votre domaine d’envoi',
    stepDone: '(terminé)',
    stepNow: '(en cours)',

    rejectedTitle: 'Resend ne l’a pas acceptée',
    checkFailedTitle: 'Impossible de vérifier la clé',
    nothingSaved: (v: { message: string }) => `${v.message} Rien n’a été enregistré.`,
    verifiedToast: 'Clé vérifiée. Vos e-mails sont désormais illimités.',

    connected: 'Connectée',
    rejected: 'Resend a refusé votre clé',
    rejectedHelp: 'Les e-mails attendent le récapitulatif jusqu’à ce que vous la remplaciez.',
    whatResendSaid: 'Réponse de Resend',
    savedKey: 'Clé enregistrée :',
    canSend: 'Peut envoyer',
    rejectedTag: 'Refusée',
    remove: 'Retirer la clé',
    removeTitle: 'Retirer votre clé ?',
    removeBody: (v: { limit: number }) => `Les e-mails repassent par notre expéditeur, avec une limite de ${v.limit} par jour.`,
    keep: 'La garder',
    removing: 'Retrait…',
    confirmRemove: 'Oui, retirer la clé',
    removedToast: (v: { n: number }) =>
      `Clé retirée. Retour à notre expéditeur : ${pl(v.n, { one: `${v.n} e-mail instantané par jour`, other: `${v.n} e-mails instantanés par jour` })}.`,
    removeFailed: (v: { error: string }) => `Impossible de retirer la clé : ${v.error}`,

    formatEmpty: 'Collez d’abord votre clé. Elle commence par re_.',
    formatSpace: 'Il y a une espace dedans. Les clés n’en contiennent pas : quelque chose de plus a été copié.',
    formatPrefix: 'Les clés API Resend commencent par re_. Vérifiez que vous avez copié la clé elle-même, et non son nom ou son ID.',
    formatShort: 'C’est trop court pour une clé Resend. La fin a-t-elle été coupée ?',
    formatChars: 'Elle contient des caractères que les clés Resend n’utilisent pas. Essayez de la copier à nouveau.',
  },

  sender: {
    legend: 'Envoyer les notifications depuis',
    nameLabel: 'Nom de l’expéditeur',
    localLabel: 'Partie avant le @',
    domainLabel: 'Domaine vérifié',
    freeLabel: 'Adresse d’expédition',
    you: 'Vous',
    restricted:
      'Cette clé ne sert qu’à envoyer : impossible de lister vos domaines. Saisissez une adresse sur un domaine vérifié dans Resend.',
    domainsError: (v: { error: string }) => `${v.error} Saisissez plutôt l’adresse.`,
    onlyVerified: 'Seuls les domaines vérifiés dans Resend apparaissent ici.',
    noDomains: 'Aucun domaine vérifié trouvé dans Resend pour l’instant. Saisissez une adresse sur un domaine que vous avez vérifié.',
    inboxesSay: (v: { from: string }) => `Les boîtes de réception afficheront ${v.from}.`,
    checking: 'Vérification auprès de Resend…',
    save: 'Enregistrer l’adresse',
    savedToast: (v: { from: string }) => `Adresse d’expédition enregistrée : ${v.from}`,
    fromEmpty: 'De quelle adresse doivent partir les notifications ? Elle doit appartenir à un domaine vérifié dans Resend.',
    fromBad: 'Utilisez une adresse comme hello@yourdomain.com, ou Votre nom <hello@yourdomain.com>.',
    localBad: 'Utilisez des lettres, des chiffres, des points, des tirets ou des signes plus avant le @.',
  },
};
