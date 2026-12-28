import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');
const submissions = (n: number) => pl(n, { one: `${n} message`, other: `${n} messages` });
const tryHint = 'Essayez un nom, une adresse e-mail ou un mot du message.';

export const inbox: AppMessages['inbox'] = {
  title: 'Boîte de réception',
  pageTitle: (v: { name: string }) => `${v.name} · boîte de réception`,
  crumbForms: 'Formulaires',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'Copier l’URL d’envoi',
    endpointCopied: 'URL d’envoi copiée',
    settings: 'Paramètres',
    export: 'Exporter',
  },

  exportMenu: {
    label: 'Exporter les messages',
    scopeDefault: 'Exporte tout le dossier en cours',
    csvHint: 'Pour les tableurs',
    jsonHint: 'Tout, historique des envois compris',
    scopeSearch: (v: { folder: string; query: string }) => `Exporte les messages de « ${v.folder} » correspondant à « ${v.query} »`,
    scopeAll: (v: { folder: string }) => `Exporte tout le dossier « ${v.folder} »`,
    scopeAllUnread: (v: { folder: string }) => `Exporte tout le dossier « ${v.folder} » (lus et non lus)`,
    packing: (v: { folder: string; format: string }) => `Emballage du dossier « ${v.folder} » en ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) =>
      `Emballage du dossier « ${v.folder} » (résultats de recherche) en ${v.format}…`,
    nothing: 'Rien à exporter dans cette vue',
    exported: (v: { format: string }) => `Exporté en ${v.format}`,
    exportedN: (v: { n: number; format: string }) => `${submissions(v.n)} exporté${v.n > 1 ? 's' : ''} en ${v.format}`,
    failed: (v: { reason: string }) => `L’export a échoué : ${v.reason}`,
  },

  loader: {
    loading: 'Chargement du formulaire',
    notFoundCrumb: 'Introuvable',
    notFoundTitle: 'Formulaire introuvable',
    notFoundBody: 'Il n’existe pas, ou il appartient à un autre compte. Vérifiez le lien, ou choisissez l’un de vos formulaires.',
    allForms: 'Tous les formulaires',
    errorTitle: 'Impossible d’ouvrir ce formulaire',
  },

  folders: { inbox: 'Réception', unread: 'Non lus', starred: 'Favoris', spam: 'Spam', held: 'Retenus', all: 'Tous' },
  foldersInline: { inbox: 'réception', unread: 'non lus', starred: 'favoris', spam: 'spam', held: 'retenus', all: 'tous' },
  filterLabel: 'Filtrer les messages',

  list: {
    label: 'Messages',
    search: 'Rechercher dans les messages',
    clearSearch: 'Effacer la recherche',
    count: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n}+ éléments` : pl(v.n, { one: `${v.n} élément`, other: `${v.n} éléments` }),
    countFound: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n}+ éléments trouvés` : pl(v.n, { one: `${v.n} élément trouvé`, other: `${v.n} éléments trouvés` }),
    loading: 'Chargement des messages',
    loadFailed: 'Impossible de charger les messages',
    loadOlder: 'Plus anciens',
    loadOlderSubmissions: 'Charger les messages plus anciens',
    backToInbox: 'Retour à la boîte de réception',
    refreshFailed: (v: { reason: string }) => `Impossible d’actualiser : ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `Impossible d’en charger plus : ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `Impossible d’ouvrir le message lié : ${v.reason}`,
  },

  keys: { move: 'naviguer', open: 'ouvrir', star: 'favori', select: 'sélectionner', search: 'rechercher' },

  empty: {
    noMatches: 'Aucun résultat',
    noMatchesBody: {
      inbox: (v: { query: string }) => `Aucun message de la boîte de réception ne correspond à « ${v.query} ». ${tryHint}`,
      unread: (v: { query: string }) => `Aucun message non lu ne correspond à « ${v.query} ». ${tryHint}`,
      starred: (v: { query: string }) => `Aucun message favori ne correspond à « ${v.query} ». ${tryHint}`,
      spam: (v: { query: string }) => `Aucun spam ne correspond à « ${v.query} ». ${tryHint}`,
      held: (v: { query: string }) => `Aucun message retenu ne correspond à « ${v.query} ». ${tryHint}`,
      all: (v: { query: string }) => `Aucun message ne correspond à « ${v.query} ». ${tryHint}`,
    },
    unreadTitle: 'Vous êtes à jour',
    unreadBody: 'Rien de non lu.',
    starredTitle: 'Aucun favori',
    starredBody: 'Mettez un message en favori (ou appuyez sur s) pour le garder ici.',
    spamTitle: 'Aucun spam',
    spamBody: 'Tout ce que le filtre antispam intercepte apparaît ici.',
    heldTitle: 'Aucun message retenu',
    heldBody: 'Les messages retenus par le contrôle anti-hameçonnage apparaissent ici pour vérification.',
    inboxTitle: 'Aucun message pour l’instant',
    inboxBody: (v: { endpoint: string }) => `Quand quelqu’un enverra un formulaire pointé vers ${v.endpoint}, le message apparaîtra ici.`,
    detailTitle: 'Aucun message sélectionné',
    detailBody: 'Choisissez-en un dans la liste pour voir son contenu, où il a été transmis et son contrôle antispam.',
  },

  bulk: {
    deselectAll: 'Tout désélectionner',
    selectAll: (v: { n: number }) => pl(v.n, { one: `Tout sélectionner (${v.n} affiché)`, other: `Tout sélectionner (${v.n} affichés)` }),
    selected: (v: { n: number }) => pl(v.n, { one: `${v.n} sélectionné`, other: `${v.n} sélectionnés` }),
    read: 'Lu',
    star: 'Favori',
    unstar: 'Retirer',
    spam: 'Spam',
    notSpam: 'Pas un spam',
  },

  row: {
    select: (v: { name: string }) => `Sélectionner le message de ${v.name}`,
    star: (v: { name: string }) => `Mettre en favori le message de ${v.name}`,
    unread: 'Non lu.',
    noMessage: '(aucun texte)',
    hasAttachment: 'Pièce jointe',
    chipSpam: (v: { score: string }) => `Spam ${v.score}`,
    chipHeld: 'Retenu',
    chipCaptcha: 'Captcha',
    chipFailed: 'Échec de l’envoi',
    chipRetrying: 'Nouvel essai',
  },

  undo: {
    deletedOne: (v: { name: string }) => `Message de ${v.name} supprimé.`,
    deletedN: (v: { n: number }) => pl(v.n, { one: `${v.n} supprimé.`, other: `${v.n} supprimés.` }),
    dismiss: 'Fermer',
    failed: (v: { reason: string }) => `Impossible de supprimer : ${v.reason}`,
    restored: 'Restauré',
    restoredN: (v: { n: number }) => pl(v.n, { one: `${v.n} restauré`, other: `${v.n} restaurés` }),
  },

  goLive: {
    title: 'Mettez le formulaire sur votre site',
    body: 'Nous n’avons pas encore reçu de message depuis votre site. Donnez le prompt à votre outil d’IA ou à la personne qui crée votre site, ou ajoutez le HTML vous-même. Cet avis disparaît dès qu’un message arrive depuis votre site.',
    copyPrompt: 'Copier le prompt IA',
    promptCopied: 'Prompt copié',
    copyHtml: 'Copier le HTML',
    htmlCopied: 'HTML copié',
  },

  banners: {
    spamWeek: (v: { n: number }) =>
      pl(v.n, { one: `${v.n} message est parti en spam cette semaine.`, other: `${v.n} messages sont partis en spam cette semaine.` }),
    reviewSpam: 'Voir les spams',
    dismiss: 'Fermer',
    underReview: 'Ce formulaire est en cours de vérification',
    someHeld: 'Certains messages sont retenus',
    flagged: (v: { flag: string }) =>
      `Il a été signalé (${v.flag}) : les nouveaux messages sont donc retenus et ne seront pas transmis avant la fin de la vérification.`,
    heldBody: 'Ils semblent demander des mots de passe ou des numéros de carte, ils n’ont donc pas été transmis.',
    reviewHeld: 'Voir les messages retenus',
    awaiting: (v: { email: string }) => `En attente de la confirmation de ${v.email}`,
    awaitingNoEmail: 'En attente de la confirmation de l’adresse',
    awaitingBody: (v: { ago: string }) =>
      `Nous avons envoyé un e-mail de confirmation ${v.ago}. Tant que personne n’a cliqué dessus, les messages sont conservés ici mais pas transmis.`,
    disabledTitle: 'Ce formulaire a été désactivé',
    disabledBody: 'Il n’accepte plus de nouveaux messages. Ceux déjà reçus sont toujours là.',
    disabledBodyFlag: (v: { flag: string }) => `Il n’accepte plus de nouveaux messages (${v.flag}). Ceux déjà reçus sont toujours là.`,
    resumedTitle: 'Formulaire réactivé',
    pausedTitle: 'Ce formulaire est en pause',
    resumedBody: 'Les nouveaux messages arrivent de nouveau. Tout ce qui a été envoyé pendant la pause a été refusé.',
    pausedBody: 'Les nouveaux messages sont refusés (HTTP 423) et ne sont pas conservés.',
    accepting: 'Accepter les messages',
    resume: 'Réactiver le formulaire',
    resumedToast: 'Réactivé. Le formulaire reçoit de nouveau du courrier.',
    pausedToast: 'En pause. Les nouveaux messages sont renvoyés à l’expéditeur.',
    resumeFailed: (v: { reason: string }) => `Impossible de réactiver le formulaire : ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `Impossible de mettre le formulaire en pause : ${v.reason}`,
  },

  detail: {
    label: 'Détail du message',
    newer: 'Message plus récent',
    older: 'Message plus ancien',
    message: 'Message',
    delivery: 'Acheminement',
    spamCheck: 'Contrôle antispam',
    details: 'Détails',
    reply: 'Répondre',
    star: 'Favori',
    starred: 'En favori',
    notSpam: 'Pas un spam',
    markAsSpam: 'Marquer comme spam',
    spamShort: 'Spam',
    copyJson: 'Copier le JSON',
    copyAsJson: 'Copier en JSON',
    copiedAsJson: 'Copié en JSON',
    noReplyHeld: 'Son contenu est masqué tant qu’il est retenu : il n’y a donc personne à qui répondre.',
    noReplyNoEmail: 'Ce message n’a pas de champ e-mail : il n’y a donc personne à qui répondre.',
    leftBlank: 'Non renseigné',
    filesLabel: 'Pièces jointes',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · champ « ${v.field} »`,
    fileTypeUnknown: 'FICHIER',
    filesDropped: (v: { names: string }) => `Fichiers non conservés : ${v.names}`,
  },

  notice: {
    heldTitle: 'Retenu pour vérification',
    heldBody:
      'Il semble demander des mots de passe ou des numéros de carte : il n’a donc pas été transmis et son contenu est masqué. Les messages retenus ne peuvent pas être libérés.',
    spamTitle: 'Marqué comme spam',
    spamBody: (v: { days: number }) =>
      pl(v.days, {
        one: `Il n’a pas été transmis et sera supprimé au bout de ${v.days} jour.`,
        other: `Il n’a pas été transmis et sera supprimé au bout de ${v.days} jours.`,
      }),
    notSpamMove: 'Pas un spam, remettre en réception',
    notSpamDeliver: 'Pas un spam, le transmettre',
    captchaTitle: 'En attente d’un captcha',
    captchaBody: 'Le visiteur doit réussir un captcha. Le message sera transmis dès que ce sera fait.',
  },

  meta: {
    country: 'Pays',
    browser: 'Navigateur',
    referrer: 'Page d’origine',
    unknown: 'Inconnu',
    direct: 'Aucune (accès direct)',
    ip: 'Adresse IP',
    ipNotStored: 'Non conservée (hachée)',
    reference: 'Référence',
    id: 'ID',
  },

  gauge: {
    axisHuman: '0 · humain',
    axisSpam: (v: { line: string }) => `spam dès ${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `Score de spam : ${v.score} sur 1. Tout ce qui atteint ${v.line} ou plus compte comme spam. Verdict : ${v.verdict}.`,
  },

  verdict: {
    held: 'Retenu pour vérification',
    captcha: 'En attente d’un captcha',
    spam: 'Spam',
    markedByYou: 'Marqué comme spam par vous',
    letThrough: 'Douteux, mais vous l’avez laissé passer',
    suspicious: 'Un peu suspect',
    probablyFine: 'Sans doute légitime',
    human: 'Semble humain',
  },

  sender: {
    held: 'Retenu pour vérification',
    anonymous: 'Anonyme',
  },
  previewHeld: (v: { fields: string }) => `Champs : ${v.fields}`,

  channels: { channel: 'Canal', email: 'E-mail', webhook: 'Webhook' },

  status: {
    spam: 'Spam',
    held: 'Retenu',
    captcha: 'En attente du captcha',
    inboxOnly: 'Boîte de réception seule',
    partlyDelivered: 'Transmis en partie',
    notDelivered: 'Non transmis',
    retrying: 'Nouvel essai',
    queuedDigest: 'Prévu pour le récapitulatif',
    delivered: 'Transmis',
  },

  journey: {
    stoppedSpam: 'Non transmis : marqué comme spam.',
    stoppedHeld: 'Non transmis tant qu’il est retenu.',
    stoppedCaptcha: 'Transmis dès que le visiteur aura réussi le captcha.',
    setUpChannel: 'Configurer un canal',
    trying: 'Essai…',
    retryAll: (v: { n: number }) => `Tout relancer (${v.n})`,
    retryNow: 'Relancer maintenant',
    retryFailed: (v: { reason: string }) => `Impossible de relancer : ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, {
        one: `Nouvel essai effectué. ${v.n} envoi a encore échoué.`,
        other: `Nouvel essai effectué. ${v.n} envois ont encore échoué.`,
      }),
    retryAllWent: 'Nouvel essai effectué. Tout est passé.',

    received: 'Reçu',
    saved: 'Enregistré',
    onHold: 'Retenu',
    notSent: 'Envoyé nulle part',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `Provenance : ${v.country ?? 'inconnue'}, ${v.referrer ? `via ${v.referrer}` : 'sans page d’origine'}.`,
    confirmFirst: 'Rien ne part tant que l’adresse n’est pas confirmée.',
    noChannels: 'Aucun canal n’est configuré : le message a seulement été enregistré ici.',

    tagHeld: 'Retenu',
    tagCaptcha: 'Captcha',
    tagSpam: 'Spam',
    tagLetThrough: 'Laissé passer',
    tagPassed: 'Réussi',
    checkHeld: (v: { score: string }) => `Score ${v.score}. Retenu pour vérification : il s’est donc arrêté ici.`,
    checkCaptcha: (v: { score: string }) =>
      `Score ${v.score}. Un peu suspect : le visiteur a donc dû d’abord réussir un petit captcha.`,
    checkSpamOver: (v: { score: string; line: string }) => `Score ${v.score}, au-dessus du seuil de ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `Score ${v.score}. Vous l’avez marqué comme spam.`,
    checkLetThrough: (v: { score: string }) => `Score ${v.score}, au-dessus du seuil, mais vous avez indiqué que ce n’est pas un spam.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) =>
      `Score ${v.score}. ${v.verdict}, mais sous le seuil de spam de ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `Score ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `Dans le dossier spam. Supprimé définitivement vers le ${v.date}, sauf si vous le repêchez.`,
    storedHeld: 'Dans le dossier des messages retenus, envoyé nulle part.',
    storedCaptcha: 'En attente du captcha du visiteur. Il sera transmis dès que ce sera fait.',
    storedOk: 'Enregistré dans cette boîte de réception.',

    tagInDigest: 'Dans le récapitulatif',
    tagDelivered: 'Transmis',
    tagDigest: 'Récapitulatif',
    tagRetrying: 'Nouvel essai',
    tagFailed: 'Échec',
    wentInDigest: (v: { date: string }) => `Parti dans le récapitulatif du ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => (v.n === 1 ? 'Arrivé du premier coup.' : `Arrivé à la tentative n° ${v.n}.`),
    took: (v: { seconds: string }) => `En ${v.seconds} s.`,
    delivered: 'Transmis.',
    due: (v: { time: string }) => `prévu à ${v.time} UTC`,
    nextDigest: 'prochain récapitulatif',
    next: (v: { time: string }) => `prochain à ${v.time} UTC`,
    digestAt: (v: { time: string }) => `Arrivera dans le récapitulatif de ${v.time} UTC, avec le reste du courrier du jour.`,
    queuedNextDigest: 'Prévu pour le prochain e-mail récapitulatif.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `Échec de la tentative ${v.n} sur ${v.max} : ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `Nouvel essai automatique à ${v.time} UTC, dans ${v.in}.`,
    retryDueNow: 'Le prochain essai automatique est imminent.',
    keepTrying: 'Nous continuerons d’essayer automatiquement.',
    notDelivered: (v: { reason: string }) => `Non transmis : ${v.reason}`,
    gaveUp: (v: { n: number }) => `Abandon après ${v.n} tentatives.`,
    noAutoRetry: 'Il n’y aura pas de nouvel essai automatique.',
    noResponse: 'aucune réponse',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: votre message via ${v.form}`,
    quoteIntro: (v: { date: string; who: string }) => `Le ${v.date}, ${v.who} a écrit :`,
  },

  actions: {
    starred: (v: { name: string }) => `Message de ${v.name} ajouté aux favoris`,
    starRemoved: 'Retiré des favoris',
    starFailed: (v: { reason: string }) => `Impossible de l’ajouter aux favoris : ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `Impossible de le retirer des favoris : ${v.reason}`,
    heldNoSpam: 'Un message retenu ne peut pas être déplacé vers les spams. Supprimez-le s’il n’est pas à vous.',
    movedToSpam: (v: { days: number }) =>
      pl(v.days, {
        one: `Déplacé vers les spams. Il partira à la corbeille dans ${v.days} jour.`,
        other: `Déplacé vers les spams. Il partira à la corbeille dans ${v.days} jours.`,
      }),
    spamFailed: (v: { reason: string }) => `Impossible de le déplacer vers les spams : ${v.reason}`,
    heldNoRelease: 'Les messages retenus restent en place jusqu’à leur vérification. Vous pouvez le mettre en favori ou le supprimer.',
    rescued: 'Repêché. Il est de retour dans votre boîte de réception et en route vers vos canaux.',
    notSpam: 'Pas un spam. Il est de retour dans votre boîte de réception.',
    moveFailed: (v: { reason: string }) => `Impossible de le déplacer : ${v.reason}`,
    markedRead: (v: { n: number }) => `${submissions(v.n)} marqué${v.n > 1 ? 's' : ''} comme lu${v.n > 1 ? 's' : ''}`,
    bulkFailed: (v: { reason: string }) => `Ça n’a pas marché : ${v.reason}`,
    starredN: (v: { n: number }) => `${submissions(v.n)} ajouté${v.n > 1 ? 's' : ''} aux favoris`,
    unstarredN: (v: { n: number }) => `${submissions(v.n)} retiré${v.n > 1 ? 's' : ''} des favoris`,
    heldStay: 'Les messages retenus restent en place jusqu’à leur vérification.',
    heldOnesStay: 'Les messages retenus restent en place.',
    movedNToSpam: (v: { n: number }) => `${submissions(v.n)} déplacé${v.n > 1 ? 's' : ''} vers les spams.`,
    rescuedN: (v: { n: number }) => `${submissions(v.n)} remis dans la boîte de réception.`,
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `${submissions(v.n)} remis dans la boîte de réception, dont ${v.queued} en attente d’envoi.`,
    rescueCapped: (v: { max: number }) => `Seuls ${v.max} sont transmis à la fois : les autres restent non transmis.`,
  },

  formStatus: {
    active: 'Actif',
    paused: 'En pause',
    awaiting: 'En attente de confirmation',
    disabled: 'Désactivé',
  },

  time: {
    months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    dayMonth: (v: { day: number; month: string }) => `${v.day === 1 ? '1er' : v.day} ${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} min`,
    inHours: (v: { n: number }) => `${v.n} h`,
    justNow: 'à l’instant',
    minutesAgo: (v: { n: number }) => `il y a ${v.n} min`,
    hoursAgo: (v: { n: number }) => `il y a ${v.n} h`,
    yesterday: 'hier',
    daysAgo: (v: { n: number }) => pl(v.n, { one: `il y a ${v.n} jour`, other: `il y a ${v.n} jours` }),
  },
};
