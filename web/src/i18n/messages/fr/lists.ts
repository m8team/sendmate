import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');

export const lists: AppMessages['lists'] = {
  newList: 'Nouvelle liste',

  rack: {
    title: 'Listes',
    sub: 'Inscriptions à une liste d’attente ou à une newsletter. sendm8 les conserve et n’envoie jamais d’e-mail aux personnes inscrites.',
    label: 'Vos listes',
    colList: 'Liste',
    colPeople: 'Inscrits',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: `${v.n} liste`, other: `${v.n} listes` })} · ${pl(v.people, { one: `${v.count} personne`, other: `${v.count} personnes` })}`,
    loadFailed: 'Impossible de charger vos listes',
    emptyTitle: 'Aucune liste pour l’instant',
    howItWorks: 'Comment fonctionnent les listes',
  },

  create: {
    title: 'Nouvelle liste',
    sub: 'Une liste d’attente ou un champ d’inscription à une newsletter. Les gens s’inscrivent sur votre site, sendm8 conserve la liste, et vous l’exportez pour leur écrire depuis votre propre outil d’e-mailing.',
    nameLabel: 'Nom',
    namePlaceholder: 'Liste d’attente du lancement',
    create: 'Créer la liste',
    creating: 'Création…',
  },

  page: {
    title: 'Liste',
    pageTitle: (v: { name: string }) => `${v.name} · Liste`,
    count: (v: { n: number; count: string }) =>
      pl(v.n, { one: `${v.count} personne sur la liste`, other: `${v.count} personnes sur la liste` }),
    exportCsv: 'Exporter en CSV',
  },

  noEmail: {
    title: 'sendm8 n’envoie jamais d’e-mail aux personnes inscrites sur cette liste',
    body: 'Exportez-la pour leur écrire depuis votre propre outil d’e-mailing, et respectez-y les désinscriptions. Quand quelqu’un demande à être retiré, retirez-le ici.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `Nous avons envoyé un lien à ${v.address}. Tant que personne n’a cliqué dessus, les inscriptions sont conservées, mais la liste ne peut en accepter que quelques-unes.`,
    pausedTitle: 'Les inscriptions sont en pause',
    pausedBody: 'Les personnes qui essaient de s’inscrire sont refusées. Personne n’est retiré de la liste.',
    openSettings: 'Réactiver dans les paramètres',
    disabledTitle: 'Cette liste a été désactivée',
    disabledBody: (v: { flag: string | null }) => `Elle n’accepte pas d’inscriptions${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'L’ajouter à votre site',
    intro:
      'Faites pointer l’attribut <code>action</code> d’un formulaire vers cette URL d’envoi. Il lui faut un champ <code>email</code> ; un champ <code>name</code> et tous les autres champs sont aussi conservés.',
    endpoint: 'URL d’envoi',
    snippetButton: 'Rejoindre la liste d’attente',
    snippetCopied: 'HTML copié',
    countNote: (v: { url: string }) => `Pour afficher le nombre d’inscrits, récupérez <code>${v.url}</code>.`,
  },

  people: {
    title: 'Inscrits',
    search: 'Rechercher par adresse',
    colEmail: 'E-mail',
    colName: 'Nom',
    colSignedUp: 'Inscription',
    colSource: 'Inscrit sur',
    colActions: 'Actions',
    consent: (v: { text: string }) => `A accepté : « ${v.text} »`,
    loading: 'Chargement des personnes inscrites sur cette liste',
    empty: 'Personne ne s’est encore inscrit.',
    noMatches: (v: { q: string }) => `Aucune adresse de la liste ne contient « ${v.q} ».`,
    loadFailed: 'Impossible de charger les personnes inscrites sur cette liste',
    loadMore: 'Charger plus',
    removeLabel: (v: { email: string }) => `Retirer ${v.email}`,
    confirmRemove: (v: { email: string }) => `Retirer ${v.email} de la liste ? Action irréversible.`,
    removed: (v: { email: string }) => `${v.email} retiré`,
    removeFailed: (v: { error: string }) => `Impossible de le retirer : ${v.error}`,
  },

  removeAddress: {
    title: 'Retirer une adresse',
    desc: 'Pour les demandes de désinscription et d’effacement. Retire toute personne inscrite avec cette adresse, quelle que soit la façon dont elle l’a écrite.',
    label: 'Adresse e-mail',
    submit: 'Retirer',
    working: 'Retrait…',
    invalid: 'Saisissez une adresse e-mail.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, { one: `${v.email} a été retiré de la liste.`, other: `${v.n} inscriptions avec ${v.email} ont été retirées.` }),
    none: (v: { email: string }) => `Personne sur la liste ne s’est inscrit avec ${v.email}.`,
  },

  summary: {
    sub: 'Ce que sendm8 vous envoie au sujet de cette liste.',
    title: 'E-mail récapitulatif quotidien',
    desc: (v: { time: string }) =>
      `Vers ${v.time}, les jours où des personnes s’inscrivent : combien ont rejoint la liste. Il vous est envoyé à vous, jamais aux personnes inscrites.`,
  },

  spamSub: 'Un champ piège et votre propre widget Turnstile tiennent les bots à l’écart de la liste.',

  danger: {
    resume: 'Réactiver les inscriptions',
    pause: 'Mettre les inscriptions en pause',
    tagActive: 'Accepte les inscriptions',
    locked: 'Le statut de cette liste ne peut pas être modifié d’ici pour le moment.',
    pausedDesc: 'Les nouvelles inscriptions sont refusées jusqu’à ce que vous les réactiviez.',
    activeDesc: 'Ne plus accepter d’inscriptions. Personne n’est retiré de la liste.',
    resumed: 'Inscriptions réactivées.',
    paused: 'Inscriptions en pause. Les nouvelles sont refusées.',
    exportTitle: 'Exporter la liste',
    exportDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: v.n === 1 ? 'L’unique personne inscrite, en CSV.' : `${v.count} personne inscrite, en CSV.`,
        other: `Les ${v.count} personnes inscrites, en CSV.`,
      }),
    deleteTitle: 'Supprimer cette liste',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one:
          v.n === 1
            ? 'Supprime la liste et l’unique personne qui y figure. Action irréversible.'
            : `Supprime la liste (${v.count} personne inscrite). Action irréversible.`,
        other: `Supprime la liste et les ${v.count} personnes qui y figurent. Action irréversible.`,
      }),
    deleteForm: 'Supprimer la liste',
  },

  loader: {
    loading: 'Chargement de la liste',
    notFoundTitle: 'Liste introuvable',
    notFoundBody: 'Elle n’existe pas, ou elle appartient à un autre compte. Vérifiez le lien, ou choisissez l’une de vos listes.',
    allLists: 'Toutes les listes',
    errorTitle: 'Impossible d’ouvrir cette liste',
  },

  settings: {
    tabsLabel: 'Paramètres de la liste',
    nameLabel: 'Nom de la liste',
    endpointDesc: 'Utilisez-la comme <code>action</code> de votre formulaire d’inscription.',
    redirectLabel: 'Redirection après inscription',
    redirectDesc: 'La page où arrivent les visiteurs après leur inscription. Laissez vide pour notre page de remerciement.',
    domainsEmpty: 'N’importe quel site peut envoyer à cette liste tant que vous n’avez pas ajouté de domaine.',
    nameError: 'Une liste a besoin d’un nom, même farfelu.',
    domainMax: 'Il y en a déjà dix, le maximum pour une liste.',
    deleted: 'Supprimée. Retour à vos listes…',
  },
};
