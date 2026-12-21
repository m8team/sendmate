import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('de');

export const rack: AppMessages['rack'] = {
  title: 'Formulare',
  newForm: 'Neues Formular',
  formCount: (v: { n: number }) => pl(v.n, { one: '1 Formular', other: `${v.n} Formulare` }),
  formCountUnread: (v: { n: number; unread: string }) =>
    pl(v.n, { one: `1 Formular · ${v.unread} ungelesen`, other: `${v.n} Formulare · ${v.unread} ungelesen` }),
  loadFailed: 'Ihre Formulare konnten nicht geladen werden',

  table: {
    label: 'Ihre Formulare',
    colForm: 'Formular',
    colUnread: 'Ungelesen',
    colMonth: 'Diesen Monat',
    colLast: 'Letzte Einsendung',
    colEndpoint: 'Endpunkt',
    emptyTitle: 'Noch keine Formulare',
    emptyBody: 'Legen Sie ein Formular an, um einen Endpunkt zu erhalten, und richten Sie dann das Formular Ihrer Website darauf aus.',
    monthlyLimit: (v: { limit: string }) => `Jedes Formular nimmt ${v.limit} Einsendungen pro Monat an.`,
    listsElsewhere: 'Ihre Listen finden Sie unter Listen',
  },

  row: {
    pending: (v: { address: string }) => `Bestätigen Sie die E-Mail, die wir an ${v.address} geschickt haben, damit die Zustellung beginnt.`,
    pendingNoAddress: 'Bestätigen Sie die E-Mail, die wir an die Adresse geschickt haben, damit die Zustellung beginnt.',
    paused: 'Neue Einsendungen werden abgewiesen, bis Sie es fortsetzen.',
    disabled: 'Nimmt keine Einsendungen an.',
    disabledFlag: (v: { flag: string }) => `Nimmt keine Einsendungen an (${v.flag}).`,
    unreadSuffix: ' ungelesen',
    monthSuffix: ' diesen Monat',
    noneYet: 'Noch keine',
    copyEndpoint: 'Endpunkt kopieren',
    copyEndpointFor: (v: { name: string }) => `Endpunkt von ${v.name} kopieren`,
    endpointCopied: 'Endpunkt kopiert',
  },

  otherAddress: {
    title: 'Sie haben hier ein Formular erwartet?',
    sent: (v: { email: string }) => `Wir haben ${v.email} einen Link geschickt. Klicken Sie darauf, und alle Formulare, die an diese Adresse senden, ziehen hierher um.`,
    body: (v: { email: string }) =>
      `Formulare mit einer Adresse in der URL (etwa <code>/f/hello@yourbusiness.com</code>) gehören zu dieser Adresse. Sie sind als ${v.email} angemeldet. Fügen Sie die andere Adresse hinzu, um deren Formulare hierherzuholen.`,
    inputLabel: 'Die Adresse, an die Ihr Formular sendet',
    send: 'Link senden',
    sending: 'Wird gesendet…',
    invalid: 'Geben Sie die E-Mail-Adresse ein, an die Ihr Formular sendet.',
  },

  heardFrom: {
    title: 'Wie haben Sie von sendm8 erfahren?',
    sub: 'Eine Frage, nur einmal gestellt. So sehen wir, was funktioniert.',
    thanks: 'Danke, das hilft uns.',
    choices: {
      search: 'Suchmaschine',
      ai_tool: 'Ein KI-Tool (ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: 'Soziale Medien',
      friend: 'Freunde oder Kollegen',
      article: 'Ein Blogbeitrag oder Artikel',
      other: 'Etwas anderes',
      skipped: 'Frage übersprungen',
    },
    whichOne: 'Welcher?',
    optional: '(optional)',
    orTypeAnother: 'Oder einen anderen eingeben',
    anythingToAdd: 'Noch etwas hinzuzufügen?',
    placeholderFriend: 'Wem dürfen wir danken?',
    placeholderAi: 'Welcher?',
    placeholderOther: 'Welche Website, welcher Beitrag, welche Person?',
    skip: 'Überspringen',
  },
};
