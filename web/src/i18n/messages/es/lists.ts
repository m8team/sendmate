import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');

export const lists: AppMessages['lists'] = {
  newList: 'Nueva lista',

  rack: {
    title: 'Listas',
    sub: 'Inscripciones a listas de espera y boletines. sendm8 las guarda y nunca escribe a las personas inscritas.',
    label: 'Tus listas',
    colList: 'Lista',
    colPeople: 'Personas',
    count: (v: { n: number; people: number; count: string }) => `${pl(v.n, { one: '1 lista', many: `${v.n} de listas`, other: `${v.n} listas` })} · ${pl(v.people, { one: '1 persona', many: `${v.count} de personas`, other: `${v.count} personas` })}`,
    loadFailed: 'No se pudieron cargar tus listas',
    emptyTitle: 'Aún no hay listas',
    howItWorks: 'Cómo funcionan las listas',
  },

  create: {
    title: 'Nueva lista',
    sub: 'Una lista de espera o una casilla para suscribirse a un boletín. La gente se inscribe en tu sitio, sendm8 guarda la lista y tú la exportas para escribirles desde tu propia herramienta de correo.',
    nameLabel: 'Nombre',
    namePlaceholder: 'Lista de espera del lanzamiento',
    create: 'Crear lista',
    creating: 'Creando…',
  },

  page: {
    title: 'Lista',
    pageTitle: (v: { name: string }) => `${v.name} · Lista`,
    count: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: '1 persona en la lista',
        many: `${v.count} de personas en la lista`,
        other: `${v.count} personas en la lista`,
      }),
    exportCsv: 'Exportar CSV',
  },

  noEmail: {
    title: 'sendm8 nunca escribe a las personas de esta lista',
    body: 'Expórtala para escribirles desde tu propia herramienta de correo y respeta allí las bajas. Cuando alguien pida que lo quites, quítalo aquí.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `Enviamos un enlace a ${v.address}. Hasta que se haga clic en él, las inscripciones se guardan, pero la lista solo puede aceptar unas pocas.`,
    pausedTitle: 'Las inscripciones están en pausa',
    pausedBody: 'Quien intenta inscribirse es rechazado. No se quita a nadie de la lista.',
    openSettings: 'Reanudar en los ajustes',
    disabledTitle: 'Esta lista se ha desactivado',
    disabledBody: (v: { flag: string | null }) => `No acepta inscripciones${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'Añádela a tu sitio',
    intro:
      'Apunta el <code>action</code> de un formulario a este endpoint. Necesita un campo <code>email</code>; un <code>name</code> y cualquier otro campo también se guardan.',
    endpoint: 'Endpoint',
    snippetButton: 'Unirme a la lista de espera',
    snippetCopied: 'HTML copiado',
    countNote: (v: { url: string }) => `Para mostrar cuántas personas se han inscrito, consulta <code>${v.url}</code>.`,
  },

  people: {
    title: 'Personas',
    search: 'Buscar por dirección',
    colEmail: 'Correo',
    colName: 'Nombre',
    colSignedUp: 'Inscripción',
    colSource: 'Inscrito en',
    colActions: 'Acciones',
    consent: (v: { text: string }) => `Aceptó: «${v.text}»`,
    loading: 'Cargando las personas de esta lista',
    empty: 'Aún no se ha inscrito nadie.',
    noMatches: (v: { q: string }) => `Ninguna dirección de la lista contiene «${v.q}».`,
    loadFailed: 'No se pudieron cargar las personas de esta lista',
    loadMore: 'Cargar más',
    removeLabel: (v: { email: string }) => `Quitar ${v.email}`,
    confirmRemove: (v: { email: string }) => `¿Quitar ${v.email} de la lista? No se puede deshacer.`,
    removed: (v: { email: string }) => `Se quitó ${v.email}`,
    removeFailed: (v: { error: string }) => `No se pudo quitar: ${v.error}`,
  },

  removeAddress: {
    title: 'Quitar una dirección',
    desc: 'Para solicitudes de baja y de supresión de datos. Quita a quien se haya inscrito con esa dirección, la escribiera como la escribiera.',
    label: 'Dirección de correo',
    submit: 'Quitar',
    working: 'Quitando…',
    invalid: 'Escribe una dirección de correo.',
    removed: (v: { n: number; email: string }) =>
      pl(v.n, {
        one: `Se quitó ${v.email} de la lista.`,
        many: `Se quitaron ${v.n} de inscripciones con ${v.email}.`,
        other: `Se quitaron ${v.n} inscripciones con ${v.email}.`,
      }),
    none: (v: { email: string }) => `Nadie en la lista se inscribió con ${v.email}.`,
  },

  summary: {
    sub: 'Lo que sendm8 te envía sobre esta lista.',
    title: 'Correo de resumen diario',
    desc: (v: { time: string }) =>
      `Hacia las ${v.time}, los días en que alguien se inscribe: cuántas personas se unieron. Te llega a ti, nunca a las personas de la lista.`,
  },

  spamSub: 'Un campo trampa y tu propio widget de Turnstile mantienen a los bots fuera de la lista.',

  danger: {
    resume: 'Reanudar inscripciones',
    pause: 'Pausar inscripciones',
    tagActive: 'Acepta inscripciones',
    locked: 'Ahora mismo no se puede cambiar el estado de esta lista desde aquí.',
    pausedDesc: 'Las inscripciones nuevas se rechazan hasta que las reanudes.',
    activeDesc: 'Deja de aceptar inscripciones. No se quita a nadie de la lista.',
    resumed: 'Inscripciones reanudadas.',
    paused: 'Inscripciones en pausa. Las nuevas se rechazan.',
    exportTitle: 'Exportar la lista',
    exportDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'La única persona de la lista, en CSV.',
        many: `Las ${v.count} de personas de la lista, en CSV.`,
        other: `Las ${v.count} personas de la lista, en CSV.`,
      }),
    deleteTitle: 'Eliminar esta lista',
    deleteDesc: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'Elimina la lista y a la única persona que hay en ella. No se puede deshacer.',
        many: `Elimina la lista y a los ${v.count} de personas que hay en ella. No se puede deshacer.`,
        other: `Elimina la lista y a las ${v.count} personas que hay en ella. No se puede deshacer.`,
      }),
    deleteForm: 'Eliminar lista',
  },

  loader: {
    loading: 'Cargando lista',
    notFoundTitle: 'Lista no encontrada',
    notFoundBody: 'No existe o pertenece a otra cuenta. Revisa el enlace o elige una de tus listas.',
    allLists: 'Todas las listas',
    errorTitle: 'No se pudo abrir esta lista',
  },

  settings: {
    tabsLabel: 'Ajustes de la lista',
    nameLabel: 'Nombre de la lista',
    endpointDesc: 'Úsalo como <code>action</code> de tu formulario de inscripción.',
    redirectLabel: 'Redirigir tras la inscripción',
    redirectDesc: 'Adónde va la gente después de inscribirse. Déjalo vacío para usar nuestra página de agradecimiento.',
    domainsEmpty: 'Cualquier sitio web puede enviar a esta lista hasta que añadas un dominio.',
    nameError: 'Una lista necesita un nombre, aunque sea uno tonto.',
    domainMax: 'Ya hay diez, el máximo que puede tener una lista.',
    deleted: 'Eliminada. Volviendo a tus listas…',
  },
};
