import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('fr');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Nouveau formulaire',
  crumbForms: 'Formulaires',
  heading: 'Nouveau formulaire',
  sub: 'Nommez-le, choisissez où vont les messages, puis ajoutez l’extrait de code à votre site.',

  step: {
    open: 'Ouvrir',
    editName: 'Modifier le nom',
    editDestinations: 'Modifier les destinations',
    openSnippet: 'Ouvrir l’extrait de code',
    continue: 'Continuer',
  },

  name: {
    heading: 'Nommez-le',
    label: 'Nom du formulaire',
    placeholder: 'Contact portfolio',
    hint: 'Visible par vous uniquement.',
    creating: 'Création…',
    required: 'Donnez-lui un nom. N’importe lequel, du moment que vous le reconnaissez dans une liste.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Moins de ${v.max} caractère, s’il vous plaît. Il doit tenir sur l’étiquette.`,
        other: `Moins de ${v.max} caractères, s’il vous plaît. Il doit tenir sur l’étiquette.`,
      }),
  },

  destinations: {
    heading: 'Où vont les messages',
    intro: 'Les messages arrivent toujours dans votre boîte de réception. Ajoutez d’autres destinations si vous le souhaitez. Vous pourrez changer cela plus tard.',
    otherChannels: 'Autres canaux',
    optional: '(facultatif)',
    notVerified: '{email} n’est pas encore vérifiée. Les e-mails partiront dès qu’elle le sera.',
    errorTitle: 'Tout n’est pas encore prêt',
    emailFailed: (v: { error: string }) => `E-mail : ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel} : ${v.error}`,
  },

  email: {
    name: 'E-mail',
    sub: 'Un e-mail par message',
    sendTo: 'Envoyer à',
    notVerified: 'Non vérifiée',
    pendingLabel: (v: { email: string }) => `${v.email}, en attente de vérification`,
    different: 'Une autre adresse',
    newLabel: 'Nouvelle adresse',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Nous lui enverrons un lien de vérification.',
    required: 'À quelle adresse devons-nous envoyer ?',
    invalid: 'Cette adresse e-mail semble incorrecte. Vérifiez qu’il n’y a pas de faute de frappe.',
    alreadyVerified: 'Bonne nouvelle : celle-ci est déjà vérifiée. Choisissez-la dans la liste ci-dessus.',
  },

  channel: {
    webhookSub: 'POST JSON signé',
    telegramSub: 'Message du bot',
    chatSub: 'Message par webhook',
    label: 'Libellé',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Mon téléphone',
    chatPlaceholder: '#messages-formulaire',
    botToken: 'Jeton du bot',
    chatId: 'ID du chat',
    endpointUrl: 'URL de destination',
    webhookUrl: (v: { channel: string }) => `URL du webhook ${v.channel}`,
  },

  snippet: {
    heading: 'Ajoutez-le à votre site',
    intro: 'Votre URL d’envoi est active. Utilisez-la comme <code>action</code> de votre formulaire.',
    endpointCopied: 'URL d’envoi copiée',
    secretCopied: 'Secret de signature copié',
    snippetCopied: 'Extrait de code copié',
    secretTitle: 'Copiez maintenant le secret de signature de votre webhook',
    secretBody: 'Il ne s’affiche qu’une fois. Vous pourrez le renouveler dans les paramètres du formulaire.',
    framework: 'Framework',
    testTitle: 'Envoyer un test',
    testBody: 'Envoie un vrai message à chaque destination choisie.',
    sendTest: 'Envoyer un test',
    sending: 'Envoi…',
    goToInbox: 'Voir la boîte de réception',
    testInTransit: 'Message de test en cours d’acheminement…',
    testFailed: (v: { error: string }) => `Le test n’est pas passé : ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `${v.tracking} posté. Acheminement vers : ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'votre boîte de réception',
    emailHeld: 'E-mail (en attente de la vérification de l’adresse)',
    testName: 'Test Mate',
    testMessage: 'Salut ! Ceci est un message de test envoyé depuis la page de configuration de sendm8.',
  },

  dest: {
    inbox: 'Boîte de réception du tableau de bord',
    alwaysOn: 'Toujours activée',
    email: 'E-mail',
    addressToCome: 'adresse à venir',
    awaitingVerification: 'En attente de vérification',
    detailsToCome: 'informations à venir',
  },
};
