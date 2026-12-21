import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');
const forms = (n: number) => pl(n, { one: `${n} formulaire`, other: `${n} formulaires` });
/** `unread` is a number, maybe followed by "+". */
const unread = (s: string) => (s.endsWith('+') ? `${s} non lus` : pl(parseInt(s, 10) || 0, { one: `${s} non lu`, other: `${s} non lus` }));

export const rack: AppMessages['rack'] = {
  title: 'Formulaires',
  newForm: 'Nouveau formulaire',
  formCount: (v: { n: number }) => forms(v.n),
  formCountUnread: (v: { n: number; unread: string }) => `${forms(v.n)} · ${unread(v.unread)}`,
  loadFailed: 'Impossible de charger vos formulaires',

  table: {
    label: 'Vos formulaires',
    colForm: 'Formulaire',
    colUnread: 'Non lus',
    colMonth: 'Ce mois-ci',
    colLast: 'Dernier message',
    colEndpoint: 'URL d’envoi',
    emptyTitle: 'Aucun formulaire pour l’instant',
    emptyBody: 'Créez un formulaire pour obtenir une URL d’envoi, puis faites-y pointer le formulaire de votre site.',
    monthlyLimit: (v: { limit: string }) => `Chaque formulaire accepte ${v.limit} messages par mois.`,
    listsElsewhere: 'Vos listes se trouvent dans Listes',
  },

  row: {
    pending: (v: { address: string }) => `Confirmez l’e-mail envoyé à ${v.address} pour lancer les envois.`,
    pendingNoAddress: 'Confirmez l’e-mail envoyé à l’adresse pour lancer les envois.',
    paused: 'Les nouveaux messages sont refusés jusqu’à ce que vous le réactiviez.',
    disabled: 'N’accepte pas de messages.',
    disabledFlag: (v: { flag: string }) => `N’accepte pas de messages (${v.flag}).`,
    unreadSuffix: ' à lire',
    monthSuffix: ' ce mois-ci',
    noneYet: 'Aucun pour l’instant',
    copyEndpoint: 'Copier l’URL d’envoi',
    copyEndpointFor: (v: { name: string }) => `Copier l’URL d’envoi de ${v.name}`,
    endpointCopied: 'URL d’envoi copiée',
  },

  otherAddress: {
    title: 'Vous attendiez un formulaire ici ?',
    sent: (v: { email: string }) =>
      `Nous avons envoyé un lien à ${v.email}. Cliquez dessus et tous les formulaires qui envoient à cette adresse arriveront ici.`,
    body: (v: { email: string }) =>
      `Les formulaires créés avec une adresse dans l’URL (comme <code>/f/hello@yourbusiness.com</code>) appartiennent à cette adresse. Votre session est ouverte avec ${v.email}. Ajoutez l’autre adresse pour rapatrier ses formulaires ici.`,
    inputLabel: 'L’adresse à laquelle votre formulaire envoie',
    send: 'Envoyer le lien',
    sending: 'Envoi…',
    invalid: 'Saisissez l’adresse e-mail à laquelle votre formulaire envoie.',
  },

  heardFrom: {
    title: 'Comment avez-vous connu sendm8 ?',
    sub: 'Une seule question, posée une seule fois. Elle nous aide à savoir ce qui marche.',
    thanks: 'Merci, ça nous aide.',
    choices: {
      search: 'Moteur de recherche',
      ai_tool: 'Un outil d’IA (ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: 'Réseaux sociaux',
      friend: 'Un ami ou un collègue',
      article: 'Un billet de blog ou un article',
      other: 'Autre chose',
      skipped: 'Question ignorée',
    },
    whichOne: 'Lequel ?',
    optional: '(facultatif)',
    orTypeAnother: 'Ou saisissez-en un autre',
    anythingToAdd: 'Quelque chose à ajouter ?',
    placeholderFriend: 'Qui devons-nous remercier ?',
    placeholderAi: 'Lequel ?',
    placeholderOther: 'Quel site, quel article ou quelle personne ?',
    skip: 'Passer',
  },
};
