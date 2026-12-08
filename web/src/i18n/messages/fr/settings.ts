import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');

export const settings: AppMessages['settings'] = {
  title: 'Paramètres',
  titleTemplate: 'Paramètres · {name}',
  crumbForms: 'Formulaires',
  inbox: 'Boîte de réception',

  status: {
    active: 'Actif',
    paused: 'En pause',
    pending: 'En attente de confirmation',
    disabled: 'Désactivé',
  },

  banner: {
    pendingTitle: 'En attente de confirmation',
    pendingBody: (v: { address: string }) =>
      `Nous avons envoyé un lien à ${v.address}. Tant que personne n’a cliqué dessus, les messages sont conservés mais pas transmis.`,
    theAddress: 'l’adresse',
    disabledTitle: 'Ce formulaire a été désactivé',
    disabledBody: (v: { flag: string | null }) => `Il n’accepte plus de messages${v.flag ? ` (${v.flag})` : ''}.`,
  },

  tabs: {
    label: 'Paramètres du formulaire',
    general: 'Général',
    notifications: 'Notifications',
    channels: 'Canaux',
    spam: 'Spam',
    danger: 'Zone de danger',
    channelCount: (v: { n: number }) => pl(v.n, { one: `${v.n} canal`, other: `${v.n} canaux` }),
    hasError: '(contient une erreur)',
  },

  saveBar: {
    unsaved: 'Modifications non enregistrées',
    notSaved: 'Non enregistré',
    discard: 'Annuler les modifications',
    fixFirst: 'Non enregistré. Corrigez d’abord le champ en surbrillance.',
    failed: (v: { error: string }) => `Non enregistré : ${v.error}`,
    saved: 'Enregistré. Les modifications sont en ligne.',
    discarded: 'Modifications annulées.',
    leave: 'Certaines modifications ne sont pas enregistrées. Quitter sans enregistrer ?',
  },

  general: {
    title: 'Général',
    nameLabel: 'Nom du formulaire',
    nameDesc: 'Visible par vous uniquement.',
    endpoint: 'URL d’envoi',
    endpointDesc: 'Utilisez-la comme <code>action</code> de votre formulaire.',
    endpointCopied: 'URL d’envoi copiée',
    emailEndpoint: 'URL d’envoi par adresse e-mail',
    emailEndpointCopied: 'URL d’envoi par e-mail copiée',
    redirectLabel: 'Redirection après envoi',
    redirectDesc: 'La page où arrivent les visiteurs après l’envoi. Laissez vide pour notre page de remerciement.',
    redirectHint: 'Un champ caché <code>_next</code> a la priorité sur ce réglage.',
  },

  domains: {
    title: 'Domaines autorisés',
    desc: 'Seuls ces sites (et leurs sous-domaines) peuvent envoyer ici. <code>localhost</code> fonctionne toujours.',
    remove: (v: { domain: string }) => `Retirer ${v.domain}`,
    empty: 'N’importe quel site peut envoyer à ce formulaire tant que vous n’avez pas ajouté de domaine.',
    addLabel: 'Ajouter un domaine',
    add: 'Ajouter',
  },

  notifications: {
    title: 'Notifications',
    sub: 'E-mail uniquement. Les autres canaux sont toujours instantanés.',
    emailMe: 'M’envoyer un e-mail',
    emailTo: (v: { names: string }) => `À ${v.names}`,
    change: 'Modifier',
    noEmail: 'Aucune adresse e-mail n’est configurée pour ce formulaire.',
    addEmail: 'Ajouter une adresse e-mail',
    instantTitle: 'À chaque message',
    instantDesc: 'Un e-mail par message. Compte dans votre limite quotidienne.',
    digestTitle: 'Récapitulatif quotidien',
    digestDesc: (v: { time: string }) => `Un e-mail récapitulatif par jour, à ${v.time}.`,
    offTitle: 'Aucun e-mail',
    offDesc: 'Les messages arrivent toujours dans votre boîte de réception et vos autres canaux.',
    limitTitle: 'Limite quotidienne d’e-mails',
    limitDesc: (v: { time: string }) =>
      `Partagée par tous vos formulaires. Au-delà, les e-mails attendent le récapitulatif de ${v.time}.`,
    replyTitle: 'Reply-To',
    replyDesc: 'Répondre à une notification écrit directement à la personne qui a envoyé le message.',
    replyAdd: 'Ajoutez un champ nommé <code>email</code> ou <code>_replyto</code>.',
    ready: 'Prêt',
    replyUsing: 'Utilise votre champ <code>email</code>.',
    noEmailField: 'Aucun champ e-mail',
    subjectTitle: 'Objet',
    subjectDesc: (v: { name: string }) =>
      `Par défaut : « Nouveau message : ${v.name} ». Choisissez le vôtre avec un champ caché <code>_subject</code>.`,
    snippetCopied: 'Extrait de code copié',
  },

  budget: {
    byok: 'Aucune limite : vous envoyez avec votre propre clé Resend.',
    used: (v: { used: number; limit: number }) => `${v.used} sur ${v.limit} utilisés aujourd’hui`,
    limitReached: 'Limite atteinte',
    meterLabel: 'E-mails instantanés utilisés aujourd’hui',
    meterValue: (v: { used: number; limit: number }) => `${v.used} sur ${v.limit}`,
    overTitle: 'Envoi par récapitulatif pour le reste de la journée',
    overBody: (v: { time: string }) => `Les nouveaux e-mails arrivent dans le récapitulatif de ${v.time}.`,
    removeLimit: 'Supprimez la limite avec votre propre clé Resend',
    showReal: 'Voir l’utilisation réelle',
    preview: 'Simuler la limite',
    keyRejected: 'Resend a refusé votre clé : les e-mails attendent donc le récapitulatif. <a href="/app/account/email">Corriger</a>',
  },

  channels: {
    title: 'Canaux',
    sub: (v: { n: number }) =>
      `Là où les messages sont transmis. Un envoi échoué est relancé jusqu’à ${v.n} fois.`,
    empty: 'Aucun canal pour l’instant. Les messages sont seulement conservés dans votre boîte de réception.',
    checkInboxTitle: 'Consultez votre boîte de réception',
    checkInboxBody: (v: { address: string }) =>
      `Nous avons envoyé un lien de vérification à ${v.address}. Les e-mails partiront dès qu’il aura été cliqué.`,
    addChannel: 'Ajouter un canal',
    addEmail: 'Ajouter une adresse e-mail',
    email: 'E-mail',
    webhook: 'Webhook',
    verified: 'Vérifiée',
    notVerified: 'Pas encore vérifiée',
  },

  slip: {
    labelField: 'Libellé du canal',
    renameNamed: (v: { label: string }) => `Renommer ${v.label}`,
    rename: 'Renommer',
    on: 'Activé',
    off: 'Désactivé',
    waitingVerify:
      'En attente d’un clic sur le lien de vérification envoyé à cette adresse. <a href="/app/account/email">Le renvoyer</a>',
    sending: 'Envoi…',
    sendTest: 'Envoyer un test',
    removeNamed: (v: { label: string }) => `Retirer ${v.label}`,
    confirmLabel: (v: { label: string }) => `Retirer ${v.label} ?`,
    confirm: (v: { label: string }) => `Retirer ${v.label} ?`,
    keep: 'Le garder',
    yesRemove: 'Oui, retirer',
  },

  test: {
    sending: 'Envoi…',
    inTransit: 'Test en cours d’acheminement',
    ok: 'Test réussi',
    failed: 'Test échoué',
    notTested: 'Pas encore testé',
    emailSent: 'E-mail de test envoyé',
    delivered: 'Transmis',
  },

  channelToasts: {
    sendingTest: (v: { label: string }) => `Envoi d’un test à ${v.label}…`,
    testWorked: (v: { label: string }) => `Le test vers ${v.label} a réussi.`,
    testFailed: (v: { label: string; error: string }) => `Le test vers ${v.label} a échoué : ${v.error}`,
    renamed: (v: { label: string }) => `Renommé en ${v.label}.`,
    on: (v: { label: string }) => `${v.label} est activé. Il recevra le prochain message.`,
    off: (v: { label: string }) => `${v.label} est désactivé. Plus rien n’y sera envoyé.`,
    switchOnFailed: (v: { label: string; error: string }) => `Impossible d’activer ${v.label} : ${v.error}`,
    switchOffFailed: (v: { label: string; error: string }) => `Impossible de désactiver ${v.label} : ${v.error}`,
    removed: (v: { label: string }) => `${v.label} retiré.`,
    removeFailed: (v: { error: string }) => `Impossible de le retirer : ${v.error}`,
    rotated: 'Nouveau secret de signature créé. L’ancien ne fonctionne plus.',
    rotateFailed: (v: { error: string }) => `Impossible de renouveler le secret : ${v.error}`,
    emailAdded: (v: { address: string }) => `Canal e-mail ajouté. Un lien de vérification vous attend à ${v.address}.`,
    added: (v: { name: string }) => `Canal ${v.name} ajouté. Envoyez-lui un test.`,
  },

  secret: {
    label: 'Secret de signature',
    hide: 'Masquer',
    reveal: 'Afficher',
    copied: 'Secret de signature copié',
    rotate: 'Renouveler',
    copyNow: 'Copiez-le maintenant : il ne s’affiche qu’une fois.',
    onlyOnce:
      'Affiché uniquement à sa création. Vous l’avez perdu ? Renouvelez-le pour en obtenir un nouveau (l’ancien cesse aussitôt de fonctionner).',
    howTo: (v: { seconds: number }) =>
      `Chaque requête comporte <code>X-Sendm8-Signature: t=…,v1=…</code>. Vérifiez que <code>v1</code> est le HMAC-SHA256 de <code>t.body</code> calculé avec ce secret, et rejetez tout ce qui date de plus de 5 minutes. Nous abandonnons au bout de ${v.seconds} s : répondez vite et faites le gros du travail ensuite.`,
  },

  add: {
    title: 'Ajouter un canal',
    type: 'Type',
    label: 'Libellé',
    optional: '(facultatif)',
    labelHint: 'Son nom ici et dans le suivi d’acheminement. Laissez vide et nous le nommerons pour vous.',
    labelPlaceholders: {
      email: 'L’adresse',
      discord: 'Le nom de votre webhook Discord',
      slack: 'Webhook Slack',
      telegram: 'Le nom du chat',
      webhook: 'L’hôte de l’URL',
    },
    checking: 'Vérification…',
    submit: (v: { name: string }) => `Ajouter ${v.name}`,
    sendTo: 'Envoyer à',
    differentAddress: 'Une autre adresse',
    newAddress: 'Nouvelle adresse',
    newAddressHint: 'Nous lui enverrons un lien de vérification. Rien n’y sera envoyé avant qu’il ait été cliqué.',
    botToken: 'Jeton du bot',
    chatId: 'ID du chat',
    endpointUrl: 'URL de destination',
    webhookUrl: (v: { name: string }) => `URL du webhook ${v.name}`,
    secretNote: 'Nous générerons un secret de signature à l’ajout.',
  },

  channelHints: {
    discord: 'Dans Discord : Paramètres du serveur → Intégrations → Webhooks → Nouveau webhook → Copier l’URL.',
    slack: 'Dans Slack : ajoutez l’application « Incoming Webhooks », choisissez un canal, copiez l’URL.',
    telegram: 'Écrivez à @BotFather, envoyez /newbot, puis ajoutez votre bot au chat qui doit recevoir les alertes.',
    webhook: 'Nous envoyons un POST JSON à cette URL, signé avec votre secret. HTTPS public uniquement.',
  },

  telegramMasked: (v: { bot: string; chat: string }) => `Bot ${v.bot} → chat ${v.chat}`,

  errors: {
    name: 'Un formulaire a besoin d’un nom, même farfelu.',
    nameLong: 'Moins de 100 caractères, s’il vous plaît.',
    honeypot: 'Commencez par une lettre, puis des lettres, des chiffres, des tirets ou des tirets bas. Par exemple website_url.',
    turnstileMissing: 'Collez votre clé secrète Turnstile, ou choisissez un autre mode.',
    turnstileInvalid:
      'Les clés secrètes Turnstile commencent par 0x et font environ 35 caractères. Vérifiez que vous avez copié la clé secrète, et non la clé de site.',
    domainEmpty: 'Saisissez d’abord un domaine, comme example.com.',
    domainInvalid: (v: { domain: string }) =>
      `« ${v.domain} » ne ressemble pas à un domaine. Juste le nom d’hôte, par exemple example.com.`,
    domainDuplicate: (v: { domain: string }) => `${v.domain} est déjà dans la liste.`,
    domainMax: 'Il y en a déjà dix, le maximum pour un formulaire.',
    redirectInvalid: 'Cela ne ressemble pas à une URL complète. Commencez par https://',
    redirectHttp: 'Utilisez https:// pour que les visiteurs n’aient pas d’avertissement du navigateur au retour.',
    redirectDomain: (v: { host: string; first: string }) =>
      `${v.host} ne fait pas partie de vos domaines autorisés. Ajoutez-le ci-dessous, ou redirigez vers ${v.first}.`,
    renameEmpty: 'Donnez-lui un nom, ou annulez pour garder l’ancien.',
    renameLong: '60 caractères maximum.',
    labelLong: 'Le libellé est limité à 60 caractères.',
    emailEmpty: 'À quelle adresse devons-nous envoyer ?',
    emailInvalid: 'Cette adresse e-mail semble incorrecte. Vérifiez qu’il n’y a pas de faute de frappe.',
    discordEmpty: 'Collez l’URL du webhook fournie par Discord.',
    discordInvalid: 'Ce n’est pas un webhook Discord. L’URL doit commencer par https://discord.com/api/webhooks/',
    slackEmpty: 'Collez l’URL du webhook entrant fournie par Slack.',
    slackInvalid: 'Ce n’est pas un webhook entrant Slack. L’URL doit commencer par https://hooks.slack.com/services/',
    botTokenEmpty: 'Collez le jeton que @BotFather vous a donné.',
    botTokenInvalid: 'Un jeton de bot ressemble à 123456789:AAH… : un nombre, deux-points, puis une longue chaîne.',
    chatIdEmpty: 'Dans quel chat devons-nous publier ?',
    chatIdInvalid: 'Utilisez un ID de chat numérique (par exemple -1001234567890) ou un @nomdecanal public.',
    webhookEmpty: 'Où devons-nous envoyer chaque message en POST ?',
    webhookInvalid: 'Cela ne ressemble pas à une URL. N’oubliez pas le https://.',
    webhookHttp: 'Les webhooks doivent utiliser https://, pour que les messages ne circulent pas en clair.',
    webhookIp: 'Utilisez un nom d’hôte, pas une adresse IP. Nous bloquons les IP brutes pour que les réseaux privés restent privés.',
    webhookPrivate: 'Nous ne pouvons pas joindre localhost ni les noms d’hôte internes depuis Internet. Utilisez une URL publique.',
  },

  spam: {
    title: 'Spam',
    sub: (v: { days: number }) =>
      pl(v.days, {
        one: `Les spams sont conservés ${v.days} jour dans votre dossier Spam, mais jamais transmis.`,
        other: `Les spams sont conservés ${v.days} jours dans votre dossier Spam, mais jamais transmis.`,
      }),
    honeypot: 'Champ piège',
    honeypotDesc: 'Un champ caché que seuls les robots remplissent. <code>_gotcha</code> fonctionne toujours.',
    honeypotPlaceholder: '_gotcha (intégré)',
    clear: 'Effacer',
    clearHoneypot: 'Effacer le champ piège personnalisé',
    removesCustom: (v: { field: string }) =>
      `L’enregistrement retire « ${v.field} ». Les champs intégrés _gotcha et _honeypot continuent de fonctionner.`,
    honeypotOptional: 'Facultatif. Ajoutez un nom de champ personnalisé.',
    honeypotCopied: 'Champ piège copié',
    ai: 'Contrôle antispam par IA',
    aiDesc: 'Lit les messages qui ont passé les autres contrôles et repère le spam à sa formulation.',
    on: 'Activé',
    off: 'Désactivé',
    phishing: 'Contrôle anti-hameçonnage',
    alwaysOn: 'Toujours actif',
    phishingDesc: 'Les messages avec des champs comme <code>password</code> ou <code>card_number</code> sont retenus, pas transmis.',
    checkedLater: 'Vérifié à l’arrivée du premier message.',
    allClear: 'RAS',
    noRisky: 'Aucun champ à risque dans les messages récents.',
    held: 'Retenu',
    riskyFields: 'Champs à risque :',
    rateLimit: (v: { perVisitor: number; perForm: number }) =>
      `Limite de débit : ${v.perVisitor}/min par visiteur, ${v.perForm}/min par formulaire`,
    otherChecks: 'Détection des liens douteux, des formules de spam et des adresses e-mail jetables',
  },

  turnstile: {
    desc: 'Une rapide vérification « êtes-vous humain ? ».',
    off: 'Désactivé',
    offDesc: 'Suffisant pour la plupart des petits sites.',
    challenge: 'Messages suspects uniquement',
    challengeDesc: 'Aucune configuration. Fonctionne avec les formulaires HTML classiques.',
    always: 'Chaque message',
    alwaysDesc: 'Aucune configuration. Pas pour les formulaires AJAX.',
    byo: 'Votre propre widget',
    byoDesc: 'Ajoutez Turnstile à votre site et collez sa clé secrète. Fonctionne avec AJAX.',
    secretLabel: 'Clé secrète Turnstile',
    savedPlaceholder: '0x4AAA•••••••••••••• (enregistrée)',
    showSecret: 'Afficher la clé secrète',
    hideSecret: 'Masquer la clé secrète',
    savedHint: 'Enregistrée. Collez-en une nouvelle pour la remplacer.',
    storedHint: 'Stockée chiffrée. Elle ne sera plus affichée.',
  },

  danger: {
    title: 'Zone de danger',
    resume: 'Réactiver le formulaire',
    pause: 'Mettre en pause',
    working: 'En cours…',
    tagPaused: 'En pause',
    tagActive: 'Reçoit du courrier',
    tagDisabled: 'Désactivé',
    tagPending: 'En attente de confirmation',
    locked: 'Le statut de ce formulaire ne peut pas être modifié d’ici pour le moment.',
    pausedDesc: 'Les nouveaux messages sont refusés jusqu’à ce que vous le réactiviez.',
    activeDesc: 'Ne plus accepter de messages. Rien n’est supprimé.',
    resumed: 'Formulaire réactivé. Le guichet est ouvert.',
    paused: 'Formulaire en pause. Les nouveaux messages sont refusés et rien n’est conservé.',
    resumeFailed: (v: { error: string }) => `Impossible de le réactiver : ${v.error}`,
    pauseFailed: (v: { error: string }) => `Impossible de le mettre en pause : ${v.error}`,
    exportTitle: 'Tout exporter',
    exportAll: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: v.n === 1 ? 'L’unique message, spams et retenus compris.' : `${v.count} message, spams et retenus compris.`,
        other: `Les ${v.count} messages, spams et retenus compris.`,
      }),
    exportEvery: 'Tous les messages, spams et retenus compris.',
    packing: (v: { format: string }) => `Emballage de tous les messages en ${v.format}. Le téléchargement démarrera dès que ce sera prêt.`,
    exported: (v: { format: string }) => `Exporté en ${v.format}`,
    exportedRows: (v: { n: number; count: string; format: string }) =>
      pl(v.n, { one: `${v.count} message exporté en ${v.format}`, other: `${v.count} messages exportés en ${v.format}` }),
    exportFailed: (v: { error: string }) => `L’export a échoué : ${v.error}`,
    deleteTitle: 'Supprimer ce formulaire',
    deleteDesc: (v: { n: number | null; count: string; channels: number }) => {
      const subs = v.n === null ? 'tous ses messages' : pl(v.n, { one: `${v.count} message`, other: `${v.count} messages` });
      const chans = pl(v.channels, { one: `${v.channels} canal`, other: `${v.channels} canaux` });
      return `Supprime le formulaire, ${subs} et ${chans}. Action irréversible.`;
    },
    deleted: 'Supprimé. Retour à vos formulaires…',
    confirmLabel: (v: { name: string }) => `Saisissez ${v.name} pour confirmer`,
    nameMatches: 'Le nom correspond.',
    mustMatch: 'Doit correspondre exactement.',
    deleting: 'Suppression…',
    deleteForm: 'Supprimer le formulaire',
  },

  submissions: (v: { n: number; count: string }) => pl(v.n, { one: `${v.count} message`, other: `${v.count} messages` }),
};
