import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');
const submissions = (n: number) => pl(n, { one: '1 envío', many: `${n} de envíos`, other: `${n} envíos` });
const noMatch = (what: string, query: string) =>
  `Ningún envío ${what}coincide con «${query}». Prueba con un nombre, un correo o una palabra del mensaje.`;

export const inbox: AppMessages['inbox'] = {
  title: 'Recibidos',
  pageTitle: (v: { name: string }) => `Recibidos · ${v.name}`,
  crumbForms: 'Formularios',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'Copiar endpoint',
    endpointCopied: 'Endpoint copiado',
    settings: 'Ajustes',
    export: 'Exportar',
  },

  exportMenu: {
    label: 'Exportar envíos',
    scopeDefault: 'Exporta todo lo de la carpeta actual',
    csvHint: 'Para hojas de cálculo',
    jsonHint: 'Todo, incluido el historial de entregas',
    scopeSearch: (v: { folder: string; query: string }) => `Exporta lo de ${v.folder} que coincida con «${v.query}»`,
    scopeAll: (v: { folder: string }) => `Exporta todo lo de ${v.folder}`,
    scopeAllUnread: (v: { folder: string }) => `Exporta todo lo de ${v.folder} (leídos y sin leer)`,
    packing: (v: { folder: string; format: string }) => `Empaquetando ${v.folder} en ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `Empaquetando ${v.folder} (resultados de la búsqueda) en ${v.format}…`,
    nothing: 'No hay nada que exportar en esta vista',
    exported: (v: { format: string }) => `Exportado en ${v.format}`,
    exportedN: (v: { n: number; format: string }) => `${pl(v.n, { one: 'Exportado', other: 'Exportados' })} ${submissions(v.n)} en ${v.format}`,
    failed: (v: { reason: string }) => `La exportación falló: ${v.reason}`,
  },

  loader: {
    loading: 'Cargando formulario',
    notFoundCrumb: 'No encontrado',
    notFoundTitle: 'Formulario no encontrado',
    notFoundBody: 'No existe o pertenece a otra cuenta. Revisa el enlace o elige uno de tus formularios.',
    allForms: 'Todos los formularios',
    errorTitle: 'No se pudo abrir este formulario',
  },

  folders: { inbox: 'Recibidos', unread: 'Sin leer', starred: 'Destacados', spam: 'Spam', held: 'Retenidos', all: 'Todos' },
  foldersInline: {
    inbox: 'la bandeja de entrada',
    unread: 'los no leídos',
    starred: 'los destacados',
    spam: 'el spam',
    held: 'los retenidos',
    all: 'todo',
  },
  filterLabel: 'Filtrar envíos',

  list: {
    label: 'Envíos',
    search: 'Buscar envíos',
    clearSearch: 'Borrar búsqueda',
    count: (v: { n: number; more: boolean }) =>
      v.more ? `Más de ${v.n} elementos` : pl(v.n, { one: '1 elemento', many: `${v.n} de elementos`, other: `${v.n} elementos` }),
    countFound: (v: { n: number; more: boolean }) =>
      v.more
        ? `Más de ${v.n} resultados`
        : pl(v.n, { one: '1 resultado', many: `${v.n} de resultados`, other: `${v.n} resultados` }),
    loading: 'Cargando envíos',
    loadFailed: 'No se pudieron cargar los envíos',
    loadOlder: 'Cargar anteriores',
    loadOlderSubmissions: 'Cargar envíos anteriores',
    backToInbox: 'Volver a la bandeja de entrada',
    refreshFailed: (v: { reason: string }) => `No se pudo actualizar: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `No se pudieron cargar más: ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `No se pudo abrir el envío enlazado: ${v.reason}`,
  },

  keys: { move: 'moverse', open: 'abrir', star: 'destacar', select: 'seleccionar', search: 'buscar' },

  empty: {
    noMatches: 'Sin resultados',
    noMatchesBody: {
      inbox: (v: { query: string }) => noMatch('de la bandeja de entrada ', v.query),
      unread: (v: { query: string }) => noMatch('sin leer ', v.query),
      starred: (v: { query: string }) => noMatch('destacado ', v.query),
      spam: (v: { query: string }) => noMatch('de spam ', v.query),
      held: (v: { query: string }) => noMatch('retenido ', v.query),
      all: (v: { query: string }) => noMatch('', v.query),
    },
    unreadTitle: 'Todo al día',
    unreadBody: 'No hay nada sin leer.',
    starredTitle: 'Nada destacado',
    starredBody: 'Destaca un envío (o pulsa s) para tenerlo aquí.',
    spamTitle: 'Sin spam',
    spamBody: 'Aquí aparece todo lo que detecte el filtro de spam.',
    heldTitle: 'Nada retenido',
    heldBody: 'Aquí aparecen, para revisarlos, los envíos que retiene el filtro de phishing.',
    inboxTitle: 'Aún no hay envíos',
    inboxBody: (v: { endpoint: string }) => `Cuando alguien envíe un formulario que apunte a ${v.endpoint}, aparecerá aquí.`,
    detailTitle: 'Ningún envío seleccionado',
    detailBody: 'Elige uno de la lista para ver su contenido, dónde se entregó y su revisión de spam.',
  },

  bulk: {
    deselectAll: 'Deseleccionar todo',
    selectAll: (v: { n: number }) => `Seleccionar los ${v.n} visibles`,
    selected: (v: { n: number }) => pl(v.n, { one: '1 seleccionado', other: `${v.n} seleccionados` }),
    read: 'Leído',
    star: 'Destacar',
    unstar: 'Quitar destacado',
    spam: 'Spam',
    notSpam: 'No es spam',
  },

  row: {
    select: (v: { name: string }) => `Seleccionar el envío de ${v.name}`,
    star: (v: { name: string }) => `Destacar el envío de ${v.name}`,
    unread: 'Sin leer.',
    noMessage: '(sin mensaje)',
    hasAttachment: 'Tiene archivo adjunto',
    chipSpam: (v: { score: string }) => `Spam ${v.score}`,
    chipHeld: 'Retenido',
    chipCaptcha: 'Captcha',
    chipFailed: 'Entrega fallida',
    chipRetrying: 'Reintentando',
  },

  undo: {
    deletedOne: (v: { name: string }) => `Eliminado: ${v.name}.`,
    deletedN: (v: { n: number }) => pl(v.n, { one: '1 eliminado.', other: `${v.n} eliminados.` }),
    dismiss: 'Descartar',
    failed: (v: { reason: string }) => `No se pudo eliminar: ${v.reason}`,
    restored: 'Restaurado',
    restoredN: (v: { n: number }) => pl(v.n, { one: '1 restaurado', other: `${v.n} restaurados` }),
  },

  goLive: {
    title: 'Pon el formulario en tu sitio web',
    body: 'Todavía no hemos recibido ningún mensaje desde tu sitio web. Dale el prompt a tu herramienta de IA o a quien haga tu sitio, o añade el HTML directamente. Este aviso desaparece cuando llega un mensaje desde tu sitio.',
    copyPrompt: 'Copiar prompt para IA',
    promptCopied: 'Prompt copiado',
    copyHtml: 'Copiar HTML',
    htmlCopied: 'HTML copiado',
  },

  banners: {
    spamWeek: (v: { n: number }) =>
      pl(v.n, { one: '1 mensaje ha ido a spam esta semana.', other: `${v.n} mensajes han ido a spam esta semana.` }),
    reviewSpam: 'Revisar spam',
    dismiss: 'Descartar',
    underReview: 'Este formulario está en revisión',
    someHeld: 'Hay envíos retenidos',
    flagged: (v: { flag: string }) =>
      `Se marcó (${v.flag}), así que los envíos nuevos quedan retenidos y no se entregan hasta que termine la revisión.`,
    heldBody: 'Parece que piden contraseñas o datos de tarjeta, así que no se entregaron.',
    reviewHeld: 'Revisar retenidos',
    awaiting: (v: { email: string }) => `Esperando a que ${v.email} confirme`,
    awaitingNoEmail: 'Esperando a que la dirección confirme',
    awaitingBody: (v: { ago: string }) =>
      `Enviamos un correo de confirmación ${v.ago}. Hasta que se haga clic en él, los envíos se guardan aquí pero no se entregan.`,
    disabledTitle: 'Este formulario se ha desactivado',
    disabledBody: 'No acepta envíos nuevos. Los que ya tenías siguen aquí.',
    disabledBodyFlag: (v: { flag: string }) => `No acepta envíos nuevos (${v.flag}). Los que ya tenías siguen aquí.`,
    resumedTitle: 'Formulario reanudado',
    pausedTitle: 'Este formulario está en pausa',
    resumedBody: 'Vuelven a llegar envíos. Lo que se envió mientras estaba en pausa se rechazó.',
    pausedBody: 'Los envíos nuevos se rechazan (HTTP 423) y no se guardan.',
    accepting: 'Acepta envíos',
    resume: 'Reanudar el formulario',
    resumedToast: 'Reanudado. El formulario vuelve a recibir correo.',
    pausedToast: 'En pausa. Los envíos nuevos se devuelven al remitente.',
    resumeFailed: (v: { reason: string }) => `No se pudo reanudar el formulario: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `No se pudo pausar el formulario: ${v.reason}`,
  },

  detail: {
    label: 'Detalle del envío',
    newer: 'Envío más reciente',
    older: 'Envío anterior',
    message: 'Mensaje',
    delivery: 'Entrega',
    spamCheck: 'Revisión de spam',
    details: 'Detalles',
    reply: 'Responder',
    star: 'Destacar',
    starred: 'Destacado',
    notSpam: 'No es spam',
    markAsSpam: 'Marcar como spam',
    spamShort: 'Spam',
    copyJson: 'Copiar JSON',
    copyAsJson: 'Copiar como JSON',
    copiedAsJson: 'Copiado como JSON',
    noReplyHeld: 'Su contenido está oculto mientras esté retenido, así que no hay nadie a quien responder.',
    noReplyNoEmail: 'Este envío no tiene campo de correo, así que no hay nadie a quien responder.',
    leftBlank: 'En blanco',
    filesLabel: 'Archivos adjuntos',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · campo «${v.field}»`,
    fileTypeUnknown: 'ARCHIVO',
    filesDropped: (v: { names: string }) => `Archivos no guardados: ${v.names}`,
  },

  notice: {
    heldTitle: 'Retenido para revisión',
    heldBody: 'Parece que pide contraseñas o datos de tarjeta, así que no se entregó y su contenido está oculto. Los envíos retenidos no se pueden liberar.',
    spamTitle: 'Marcado como spam',
    spamBody: (v: { days: number }) =>
      pl(v.days, { one: 'No se entregó y se eliminará al cabo de 1 día.', other: `No se entregó y se eliminará al cabo de ${v.days} días.` }),
    notSpamMove: 'No es spam, mover a recibidos',
    notSpamDeliver: 'No es spam, entregarlo',
    captchaTitle: 'Esperando un captcha',
    captchaBody: 'Se pidió al visitante que resolviera un captcha. Se entregará cuando lo haga.',
  },

  meta: {
    country: 'País',
    browser: 'Navegador',
    referrer: 'Página de origen',
    unknown: 'Desconocido',
    direct: 'Ninguna (directo)',
    ip: 'Dirección IP',
    ipNotStored: 'No guardada (con hash)',
    reference: 'Referencia',
    id: 'ID',
  },

  gauge: {
    axisHuman: '0 · humano',
    axisSpam: (v: { line: string }) => `spam desde ${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `Puntuación de spam: ${v.score} sobre 1. A partir de ${v.line} cuenta como spam. Veredicto: ${v.verdict}.`,
  },

  verdict: {
    held: 'Retenido para revisión',
    captcha: 'Esperando un captcha',
    spam: 'Spam',
    markedByYou: 'Lo marcaste como spam',
    letThrough: 'Huele a spam, pero lo dejaste pasar',
    suspicious: 'Algo sospechoso',
    probablyFine: 'Probablemente bien',
    human: 'Parece humano',
  },

  sender: {
    held: 'Retenido para revisión',
    anonymous: 'Anónimo',
  },
  previewHeld: (v: { fields: string }) => `Campos: ${v.fields}`,

  channels: { channel: 'Canal', email: 'Correo', webhook: 'Webhook' },

  status: {
    spam: 'Spam',
    held: 'Retenido',
    captcha: 'Esperando captcha',
    inboxOnly: 'Solo en recibidos',
    partlyDelivered: 'Entregado en parte',
    notDelivered: 'No entregado',
    retrying: 'Reintentando',
    queuedDigest: 'En cola para el resumen',
    delivered: 'Entregado',
  },

  journey: {
    stoppedSpam: 'No entregado: marcado como spam.',
    stoppedHeld: 'No se entrega mientras esté retenido.',
    stoppedCaptcha: 'Se entregará cuando el visitante resuelva el captcha.',
    setUpChannel: 'Configura un canal',
    trying: 'Intentando…',
    retryAll: (v: { n: number }) => `Reintentar los ${v.n}`,
    retryNow: 'Reintentar ahora',
    retryFailed: (v: { reason: string }) => `No se pudo reintentar: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      pl(v.n, { one: 'Reintentado. 1 entrega sigue fallando.', other: `Reintentado. ${v.n} entregas siguen fallando.` }),
    retryAllWent: 'Reintentado. Todo se entregó.',

    received: 'Recibido',
    saved: 'Guardado',
    onHold: 'Retenido',
    notSent: 'No se envió a ningún sitio',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `${v.country ? `Desde ${v.country}` : 'Desde un lugar desconocido'}, ${v.referrer ? `a través de ${v.referrer}` : 'sin página de origen'}.`,
    confirmFirst: 'No sale nada hasta que se confirme la dirección.',
    noChannels: 'No hay canales configurados, así que solo se guardó aquí.',

    tagHeld: 'Retenido',
    tagCaptcha: 'Captcha',
    tagSpam: 'Spam',
    tagLetThrough: 'Aceptado',
    tagPassed: 'Superada',
    checkHeld: (v: { score: string }) => `Puntuación ${v.score}. Retenido para revisión, así que se detuvo aquí.`,
    checkCaptcha: (v: { score: string }) =>
      `Puntuación ${v.score}. Parecía algo sospechoso, así que primero se pidió al visitante que resolviera un captcha rápido.`,
    checkSpamOver: (v: { score: string; line: string }) => `Puntuación ${v.score}, por encima del límite de ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `Puntuación ${v.score}. Lo marcaste como spam.`,
    checkLetThrough: (v: { score: string }) => `Puntuación ${v.score}, por encima del límite, pero dijiste que no es spam.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) =>
      `Puntuación ${v.score}. ${v.verdict}, pero por debajo del límite de spam de ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `Puntuación ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `En la carpeta de spam. Se eliminará para siempre hacia el ${v.date}, salvo que lo rescates.`,
    storedHeld: 'En la carpeta de retenidos, sin enviarse a ningún sitio.',
    storedCaptcha: 'Esperando a que el visitante resuelva el captcha. Se entregará en cuanto lo haga.',
    storedOk: 'Guardado en esta bandeja de entrada.',

    tagInDigest: 'En el resumen',
    tagDelivered: 'Entregado',
    tagDigest: 'Resumen',
    tagRetrying: 'Reintentando',
    tagFailed: 'Fallido',
    wentInDigest: (v: { date: string }) => `Salió en el resumen del ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => `Llegó en el intento ${v.n}.`,
    took: (v: { seconds: string }) => `Tardó ${v.seconds} s.`,
    delivered: 'Entregado.',
    due: (v: { time: string }) => `previsto ${v.time} UTC`,
    nextDigest: 'próximo resumen',
    next: (v: { time: string }) => `próximo ${v.time} UTC`,
    digestAt: (v: { time: string }) => `Llegará en el resumen de las ${v.time} UTC, junto con el resto del correo del día.`,
    queuedNextDigest: 'En cola para el próximo correo de resumen.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `El intento ${v.n} de ${v.max} falló: ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `Se reintentará automáticamente a las ${v.time} UTC, dentro de ${v.in}.`,
    retryDueNow: 'El próximo reintento automático toca ya.',
    keepTrying: 'Seguiremos intentándolo automáticamente.',
    notDelivered: (v: { reason: string }) => `No entregado: ${v.reason}`,
    gaveUp: (v: { n: number }) => pl(v.n, { one: 'Nos rendimos tras 1 intento.', other: `Nos rendimos tras ${v.n} intentos.` }),
    noAutoRetry: 'No se reintentará automáticamente.',
    noResponse: 'sin respuesta',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: tu mensaje a través de ${v.form}`,
    quoteIntro: (v: { date: string; who: string }) => `El ${v.date}, ${v.who} escribió:`,
  },

  actions: {
    starred: (v: { name: string }) => `Destacado: ${v.name}`,
    starRemoved: 'Destacado quitado',
    starFailed: (v: { reason: string }) => `No se pudo destacar: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `No se pudo quitar el destacado: ${v.reason}`,
    heldNoSpam: 'Los envíos retenidos no se pueden mover a spam. Elimínalo si no es tuyo.',
    movedToSpam: (v: { days: number }) =>
      pl(v.days, { one: 'Movido a spam. Irá a la papelera en 1 día.', other: `Movido a spam. Irá a la papelera en ${v.days} días.` }),
    spamFailed: (v: { reason: string }) => `No se pudo mover a spam: ${v.reason}`,
    heldNoRelease: 'Los envíos retenidos se quedan donde están hasta que se revisen. Puedes destacarlo o eliminarlo.',
    rescued: 'Rescatado. De vuelta en tu bandeja de entrada y en cola para entregarse en tus canales.',
    notSpam: 'No es spam. Está de vuelta en tu bandeja de entrada.',
    moveFailed: (v: { reason: string }) => `No se pudo mover: ${v.reason}`,
    markedRead: (v: { n: number }) => `${submissions(v.n)} ${pl(v.n, { one: 'marcado como leído', other: 'marcados como leídos' })}`,
    bulkFailed: (v: { reason: string }) => `No funcionó: ${v.reason}`,
    starredN: (v: { n: number }) => `${submissions(v.n)} ${pl(v.n, { one: 'destacado', other: 'destacados' })}`,
    unstarredN: (v: { n: number }) => `Se quitó el destacado a ${submissions(v.n)}`,
    heldStay: 'Los envíos retenidos se quedan donde están hasta que se revisen.',
    heldOnesStay: 'Los retenidos se quedan donde están.',
    movedNToSpam: (v: { n: number }) => `${submissions(v.n)} ${pl(v.n, { one: 'movido', other: 'movidos' })} a spam.`,
    rescuedN: (v: { n: number }) => `${submissions(v.n)} ${pl(v.n, { one: 'devuelto', other: 'devueltos' })} a la bandeja de entrada.`,
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `${submissions(v.n)} ${pl(v.n, { one: 'devuelto', other: 'devueltos' })} a la bandeja de entrada y ${v.queued} en cola para entregarse.`,
    rescueCapped: (v: { max: number }) => `Solo se entregan ${v.max} cada vez, así que el resto se queda sin entregar.`,
  },

  formStatus: {
    active: 'Activo',
    paused: 'En pausa',
    awaiting: 'Pendiente de confirmación',
    disabled: 'Desactivado',
  },

  time: {
    months: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'],
    dayMonth: (v: { day: number; month: string }) => `${v.day} ${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} min`,
    inHours: (v: { n: number }) => `${v.n} h`,
    justNow: 'ahora mismo',
    minutesAgo: (v: { n: number }) => `hace ${v.n} min`,
    hoursAgo: (v: { n: number }) => `hace ${v.n} h`,
    yesterday: 'ayer',
    daysAgo: (v: { n: number }) => pl(v.n, { one: 'hace 1 día', other: `hace ${v.n} días` }),
  },
};
