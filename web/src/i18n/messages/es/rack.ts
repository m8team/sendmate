import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');

export const rack: AppMessages['rack'] = {
  title: 'Formularios',
  newForm: 'Nuevo formulario',
  formCount: (v: { n: number }) => pl(v.n, { one: '1 formulario', many: `${v.n} de formularios`, other: `${v.n} formularios` }),
  formCountUnread: (v: { n: number; unread: string }) =>
    pl(v.n, {
      one: `1 formulario · ${v.unread} sin leer`,
      many: `${v.n} de formularios · ${v.unread} sin leer`,
      other: `${v.n} formularios · ${v.unread} sin leer`,
    }),
  loadFailed: 'No se pudieron cargar tus formularios',

  table: {
    label: 'Tus formularios',
    colForm: 'Formulario',
    colUnread: 'Sin leer',
    colMonth: 'Este mes',
    colLast: 'Último envío',
    colEndpoint: 'Endpoint',
    emptyTitle: 'Aún no hay formularios',
    emptyBody: 'Crea un formulario para obtener un endpoint y apunta a él el formulario de tu sitio.',
    monthlyLimit: (v: { limit: string }) => `Cada formulario acepta ${v.limit} envíos al mes.`,
    listsElsewhere: 'Tus listas están en Listas',
  },

  row: {
    pending: (v: { address: string }) => `Confirma el correo que enviamos a ${v.address} para empezar a entregar.`,
    pendingNoAddress: 'Confirma el correo que enviamos a la dirección para empezar a entregar.',
    paused: 'Los envíos nuevos se rechazan hasta que lo reanudes.',
    disabled: 'No acepta envíos.',
    disabledFlag: (v: { flag: string }) => `No acepta envíos (${v.flag}).`,
    unreadSuffix: ' sin leer',
    monthSuffix: ' este mes',
    noneYet: 'Ninguno aún',
    copyEndpoint: 'Copiar endpoint',
    copyEndpointFor: (v: { name: string }) => `Copiar el endpoint de ${v.name}`,
    endpointCopied: 'Endpoint copiado',
  },

  otherAddress: {
    title: '¿Esperabas ver un formulario aquí?',
    sent: (v: { email: string }) => `Enviamos un enlace a ${v.email}. Haz clic en él y los formularios que envían a esa dirección pasarán aquí.`,
    body: (v: { email: string }) =>
      `Los formularios creados con una dirección en la URL (como <code>/f/hello@yourbusiness.com</code>) pertenecen a esa dirección. Has iniciado sesión como ${v.email}. Añade la otra dirección para traer aquí sus formularios.`,
    inputLabel: 'La dirección a la que envía tu formulario',
    send: 'Enviar enlace',
    sending: 'Enviando…',
    invalid: 'Escribe la dirección de correo a la que envía tu formulario.',
  },

  heardFrom: {
    title: '¿Cómo conociste sendm8?',
    sub: 'Una sola pregunta, y solo una vez. Nos ayuda a saber qué funciona.',
    thanks: 'Gracias, nos ayuda mucho.',
    choices: {
      search: 'Buscador',
      ai_tool: 'Una herramienta de IA (ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: 'Redes sociales',
      friend: 'Un amigo o colega',
      article: 'Un artículo o entrada de blog',
      other: 'Otra cosa',
      skipped: 'Se saltó la pregunta',
    },
    whichOne: '¿Cuál?',
    optional: '(opcional)',
    orTypeAnother: 'O escribe otro',
    anythingToAdd: '¿Algo que añadir?',
    placeholderFriend: '¿A quién le damos las gracias?',
    placeholderAi: '¿Cuál?',
    placeholderOther: '¿Qué sitio, artículo o persona?',
    skip: 'Omitir',
  },
};
