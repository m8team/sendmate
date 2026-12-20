import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');

export const settings: AppMessages['settings'] = {
  title: 'Ajustes',
  titleTemplate: 'Ajustes · {name}',
  crumbForms: 'Formularios',
  inbox: 'Recibidos',

  status: {
    active: 'Activo',
    paused: 'En pausa',
    pending: 'Pendiente de confirmación',
    disabled: 'Desactivado',
  },

  banner: {
    pendingTitle: 'Pendiente de confirmación',
    pendingBody: (v: { address: string }) =>
      `Enviamos un enlace a ${v.address}. Hasta que se haga clic en él, los envíos se guardan pero no se entregan.`,
    theAddress: 'la dirección',
    disabledTitle: 'Este formulario se ha desactivado',
    disabledBody: (v: { flag: string | null }) => `No acepta envíos${v.flag ? ` (${v.flag})` : ''}.`,
  },

  tabs: {
    label: 'Ajustes del formulario',
    general: 'General',
    notifications: 'Notificaciones',
    channels: 'Canales',
    spam: 'Spam',
    danger: 'Zona de peligro',
    channelCount: (v: { n: number }) => pl(v.n, { one: '1 canal', many: `${v.n} de canales`, other: `${v.n} canales` }),
    hasError: '(tiene un error)',
  },

  saveBar: {
    unsaved: 'Cambios sin guardar',
    notSaved: 'Sin guardar',
    discard: 'Descartar',
    fixFirst: 'No se guardó. Corrige primero el campo marcado.',
    failed: (v: { error: string }) => `No se guardó: ${v.error}`,
    saved: 'Guardado. Los cambios ya están activos.',
    discarded: 'Cambios descartados.',
    leave: 'Tienes cambios sin guardar. ¿Salir sin guardar?',
  },

  general: {
    title: 'General',
    nameLabel: 'Nombre del formulario',
    nameDesc: 'Solo lo ves tú.',
    endpoint: 'Endpoint',
    endpointDesc: 'Úsalo como <code>action</code> de tu formulario.',
    endpointCopied: 'Endpoint copiado',
    emailEndpoint: 'Endpoint con dirección de correo',
    emailEndpointCopied: 'Endpoint de correo copiado',
    redirectLabel: 'Redirigir tras el envío',
    redirectDesc: 'Adónde va la gente después de enviar. Déjalo vacío para usar nuestra página de agradecimiento.',
    redirectHint: 'Un campo oculto <code>_next</code> tiene prioridad sobre esto.',
  },

  domains: {
    title: 'Dominios permitidos',
    desc: 'Solo estos sitios (y sus subdominios) pueden enviar aquí. <code>localhost</code> siempre funciona.',
    remove: (v: { domain: string }) => `Quitar ${v.domain}`,
    empty: 'Cualquier sitio web puede enviar a este formulario hasta que añadas un dominio.',
    addLabel: 'Añadir un dominio',
    add: 'Añadir',
  },

  notifications: {
    title: 'Notificaciones',
    sub: 'Solo correo. Los demás canales son siempre instantáneos.',
    emailMe: 'Avisarme por correo',
    emailTo: (v: { names: string }) => `A ${v.names}`,
    change: 'Cambiar',
    noEmail: 'Este formulario no tiene ninguna dirección de correo configurada.',
    addEmail: 'Añadir una dirección de correo',
    instantTitle: 'Cada envío',
    instantDesc: 'Un correo por envío. Cuenta para tu límite diario.',
    digestTitle: 'Resumen diario',
    digestDesc: (v: { time: string }) => `Un correo de resumen al día, a las ${v.time}.`,
    offTitle: 'Sin correos',
    offDesc: 'Los envíos siguen llegando a tu bandeja de entrada y a los demás canales.',
    limitTitle: 'Límite diario de correos',
    limitDesc: (v: { time: string }) =>
      `Compartido por todos tus formularios. Si se supera, los correos esperan al resumen de las ${v.time}.`,
    replyTitle: 'Reply-To',
    replyDesc: 'Al responder a una notificación, le escribes a quien hizo el envío.',
    replyAdd: 'Añade un campo llamado <code>email</code> o <code>_replyto</code>.',
    ready: 'Listo',
    replyUsing: 'Se usa tu campo <code>email</code>.',
    noEmailField: 'Sin campo de correo',
    subjectTitle: 'Asunto',
    subjectDesc: (v: { name: string }) =>
      `Por defecto: «Nuevo envío: ${v.name}». Pon el tuyo con un campo oculto <code>_subject</code>.`,
    snippetCopied: 'Fragmento copiado',
  },

  budget: {
    byok: 'Sin límite: envías con tu propia clave de Resend.',
    used: (v: { used: number; limit: number }) => `${v.used} de ${v.limit} usados hoy`,
    limitReached: 'Límite alcanzado',
    meterLabel: 'Correos instantáneos usados hoy',
    meterValue: (v: { used: number; limit: number }) => `${v.used} de ${v.limit}`,
    overTitle: 'Se envía el resumen durante el resto del día',
    overBody: (v: { time: string }) => `Los correos nuevos llegan en el resumen de las ${v.time}.`,
    removeLimit: 'Quita el límite con tu propia clave de Resend',
    showReal: 'Ver uso real',
    preview: 'Simular el límite',
    keyRejected: 'Resend rechazó tu clave, así que los correos esperan al resumen. <a href="/app/account/email">Arreglarlo</a>',
  },

  channels: {
    title: 'Canales',
    sub: (v: { n: number }) =>
      pl(v.n, {
        one: 'Adónde se entregan los envíos. Las entregas fallidas se reintentan hasta 1 vez.',
        other: `Adónde se entregan los envíos. Las entregas fallidas se reintentan hasta ${v.n} veces.`,
      }),
    empty: 'Aún no hay canales. Los envíos solo se guardan en tu bandeja de entrada.',
    checkInboxTitle: 'Revisa tu bandeja de entrada',
    checkInboxBody: (v: { address: string }) =>
      `Enviamos un enlace de verificación a ${v.address}. Los correos a esa dirección empezarán cuando se haga clic en él.`,
    addChannel: 'Añadir canal',
    addEmail: 'Añadir dirección de correo',
    email: 'Correo',
    webhook: 'Webhook',
    verified: 'Verificada',
    notVerified: 'Aún sin verificar',
  },

  slip: {
    labelField: 'Etiqueta del canal',
    renameNamed: (v: { label: string }) => `Cambiar el nombre de ${v.label}`,
    rename: 'Renombrar',
    on: 'Activado',
    off: 'Desactivado',
    waitingVerify: 'Esperando a que esta dirección haga clic en el enlace de verificación. <a href="/app/account/email">Reenviarlo</a>',
    sending: 'Enviando…',
    sendTest: 'Enviar prueba',
    removeNamed: (v: { label: string }) => `Quitar ${v.label}`,
    confirmLabel: (v: { label: string }) => `¿Quitar ${v.label}?`,
    confirm: (v: { label: string }) => `¿Quitar ${v.label}?`,
    keep: 'Conservarlo',
    yesRemove: 'Sí, quitar',
  },

  test: {
    sending: 'Enviando…',
    inTransit: 'Prueba en camino',
    ok: 'Prueba correcta',
    failed: 'Prueba fallida',
    notTested: 'Aún sin probar',
    emailSent: 'Correo de prueba enviado',
    delivered: 'Entregada',
  },

  channelToasts: {
    sendingTest: (v: { label: string }) => `Enviando una prueba a ${v.label}…`,
    testWorked: (v: { label: string }) => `La prueba a ${v.label} funcionó.`,
    testFailed: (v: { label: string; error: string }) => `La prueba a ${v.label} falló: ${v.error}`,
    renamed: (v: { label: string }) => `Ahora se llama ${v.label}.`,
    on: (v: { label: string }) => `${v.label} está activado. Recibirá el próximo envío.`,
    off: (v: { label: string }) => `${v.label} está desactivado. No se enviará nada ahí.`,
    switchOnFailed: (v: { label: string; error: string }) => `No se pudo activar ${v.label}: ${v.error}`,
    switchOffFailed: (v: { label: string; error: string }) => `No se pudo desactivar ${v.label}: ${v.error}`,
    removed: (v: { label: string }) => `${v.label} quitado.`,
    removeFailed: (v: { error: string }) => `No se pudo quitar: ${v.error}`,
    rotated: 'Nuevo secreto de firma creado. El anterior acaba de dejar de funcionar.',
    rotateFailed: (v: { error: string }) => `No se pudo rotar el secreto: ${v.error}`,
    emailAdded: (v: { address: string }) => `Canal de correo añadido. Busca el enlace de verificación en ${v.address}.`,
    added: (v: { name: string }) => `Canal de ${v.name} añadido. Envíale una prueba.`,
  },

  secret: {
    label: 'Secreto de firma',
    hide: 'Ocultar',
    reveal: 'Mostrar',
    copied: 'Secreto de firma copiado',
    rotate: 'Rotar',
    copyNow: 'Cópialo ahora: solo se muestra esta vez.',
    onlyOnce: 'Solo se muestra al crearlo. ¿Lo perdiste? Rótalo para obtener uno nuevo (el anterior deja de funcionar al instante).',
    howTo: (v: { seconds: number }) =>
      `Cada solicitud lleva <code>X-Sendm8-Signature: t=…,v1=…</code>. Comprueba que <code>v1</code> es el HMAC-SHA256 de <code>t.body</code> con este secreto y rechaza todo lo que tenga más de 5 minutos. Esperamos como máximo ${v.seconds} s, así que responde rápido y deja el trabajo pesado para después.`,
  },

  add: {
    title: 'Añadir un canal',
    type: 'Tipo',
    label: 'Etiqueta',
    optional: '(opcional)',
    labelHint: 'Cómo aparece aquí y en el recorrido de entrega. Si lo dejas vacío, le pondremos nombre nosotros.',
    labelPlaceholders: {
      email: 'La dirección',
      discord: 'El nombre de tu webhook de Discord',
      slack: 'Webhook de Slack',
      telegram: 'El nombre del chat',
      webhook: 'El host de la URL',
    },
    checking: 'Comprobando…',
    submit: (v: { name: string }) => `Añadir ${v.name}`,
    sendTo: 'Enviar a',
    differentAddress: 'Otra dirección',
    newAddress: 'Nueva dirección',
    newAddressHint: 'Le enviaremos un enlace de verificación. No se envía nada ahí hasta que se haga clic en él.',
    botToken: 'Token del bot',
    chatId: 'ID del chat',
    endpointUrl: 'URL del endpoint',
    webhookUrl: (v: { name: string }) => `URL del webhook de ${v.name}`,
    secretNote: 'Generaremos un secreto de firma al añadirlo.',
  },

  channelHints: {
    discord: 'En Discord: Ajustes del servidor → Integraciones → Webhooks → Nuevo webhook → Copiar URL.',
    slack: 'En Slack: añade la app «Incoming Webhooks», elige un canal y copia la URL.',
    telegram: 'Escribe a @BotFather, envía /newbot y luego añade tu bot al chat donde quieras los avisos.',
    webhook: 'Hacemos POST de JSON a esta URL, firmado con tu secreto. Solo https público.',
  },

  telegramMasked: (v: { bot: string; chat: string }) => `Bot ${v.bot} → chat ${v.chat}`,

  errors: {
    name: 'Un formulario necesita un nombre, aunque sea uno tonto.',
    nameLong: 'Que no pase de 100 caracteres.',
    honeypot: 'Empieza por una letra y sigue con letras, números, guiones o guiones bajos. Por ejemplo, website_url.',
    turnstileMissing: 'Pega tu clave secreta de Turnstile o elige otro modo.',
    turnstileInvalid: 'Las claves secretas de Turnstile empiezan por 0x y tienen unos 35 caracteres. Comprueba que copiaste la clave secreta y no la clave del sitio.',
    domainEmpty: 'Escribe primero un dominio, como example.com.',
    domainInvalid: (v: { domain: string }) => `«${v.domain}» no parece un dominio. Solo el nombre de host, p. ej. example.com.`,
    domainDuplicate: (v: { domain: string }) => `${v.domain} ya está en la lista.`,
    domainMax: 'Ya hay diez, el máximo que puede tener un formulario.',
    redirectInvalid: 'No parece una URL completa. Empiézala por https://',
    redirectHttp: 'Usa https:// para que al volver los visitantes no vean un aviso del navegador.',
    redirectDomain: (v: { host: string; first: string }) =>
      `${v.host} no está en tu lista de dominios permitidos. Añádelo abajo o redirige a ${v.first}.`,
    renameEmpty: 'Ponle un nombre o cancela para conservar el anterior.',
    renameLong: 'Que no pase de 60 caracteres.',
    labelLong: 'Que la etiqueta no pase de 60 caracteres.',
    emailEmpty: '¿A qué dirección lo enviamos?',
    emailInvalid: 'Ese correo no parece correcto. Revisa si hay erratas.',
    discordEmpty: 'Pega la URL del webhook de Discord.',
    discordInvalid: 'Eso no es un webhook de Discord. Debería empezar por https://discord.com/api/webhooks/',
    slackEmpty: 'Pega la URL del webhook entrante de Slack.',
    slackInvalid: 'Eso no es un webhook entrante de Slack. Debería empezar por https://hooks.slack.com/services/',
    botTokenEmpty: 'Pega el token que te dio @BotFather.',
    botTokenInvalid: 'Los tokens de bot tienen esta forma: 123456789:AAH…, un número, dos puntos y una cadena larga.',
    chatIdEmpty: '¿En qué chat publicamos?',
    chatIdInvalid: 'Usa un ID de chat numérico (p. ej. -1001234567890) o un @nombredelcanal público.',
    webhookEmpty: '¿A dónde hacemos POST de cada envío?',
    webhookInvalid: 'No parece una URL. Incluye la parte https://.',
    webhookHttp: 'Los webhooks tienen que usar https://, para que los envíos no viajen sin cifrar.',
    webhookIp: 'Usa un nombre de host, no una dirección IP. Bloqueamos las IP directas para que las redes privadas sigan siendo privadas.',
    webhookPrivate: 'No podemos llegar a localhost ni a nombres de host internos desde internet. Usa una URL pública.',
  },

  spam: {
    title: 'Spam',
    sub: (v: { days: number }) =>
      pl(v.days, {
        one: 'El spam se guarda 1 día en tu carpeta de spam, pero nunca se entrega.',
        other: `El spam se guarda ${v.days} días en tu carpeta de spam, pero nunca se entrega.`,
      }),
    honeypot: 'Campo trampa (honeypot)',
    honeypotDesc: 'Un campo oculto que solo rellenan los bots. <code>_gotcha</code> siempre funciona.',
    honeypotPlaceholder: '_gotcha (integrado)',
    clear: 'Borrar',
    clearHoneypot: 'Borrar el campo trampa personalizado',
    removesCustom: (v: { field: string }) =>
      `Al guardar se quita «${v.field}». Los integrados _gotcha y _honeypot siguen funcionando.`,
    honeypotOptional: 'Opcional. Añade un nombre de campo personalizado.',
    honeypotCopied: 'Campo trampa copiado',
    ai: 'Filtro de spam con IA',
    aiDesc: 'Lee los envíos que pasan los demás filtros y detecta el spam por cómo está redactado.',
    serverPosts: 'Envíos desde mi servidor o app',
    serverPostsDesc: 'Actívalo si tu propio servidor, script o app envía a este formulario. Así, un envío que no llega desde un navegador no cuenta como señal de spam.',
    on: 'Activado',
    off: 'Desactivado',
    phishing: 'Filtro de phishing',
    alwaysOn: 'Siempre activo',
    phishingDesc: 'Los envíos con campos como <code>password</code> o <code>card_number</code> se retienen y no se entregan.',
    checkedLater: 'Se comprueba cuando llega el primer envío.',
    allClear: 'Todo en orden',
    noRisky: 'No hay campos de riesgo en los envíos recientes.',
    held: 'Retenido',
    riskyFields: 'Campos de riesgo:',
    rateLimit: (v: { perVisitor: number; perForm: number }) =>
      `Límite de frecuencia: ${v.perVisitor}/min por visitante, ${v.perForm}/min por formulario`,
    otherChecks: 'Detección de enlaces, frases típicas de spam y direcciones de correo desechables',
  },

  turnstile: {
    desc: 'Una comprobación rápida de «¿eres humano?».',
    off: 'Desactivado',
    offDesc: 'Suficiente para la mayoría de los sitios pequeños.',
    challenge: 'Solo envíos sospechosos',
    challengeDesc: 'Sin configuración. Funciona con formularios HTML normales.',
    always: 'Cada envío',
    alwaysDesc: 'Sin configuración. No sirve para formularios AJAX.',
    byo: 'Tu propio widget',
    byoDesc: 'Añade Turnstile a tu sitio y pega su clave secreta. Funciona con AJAX.',
    secretLabel: 'Clave secreta de Turnstile',
    savedPlaceholder: '0x4AAA•••••••••••••• (guardada)',
    showSecret: 'Mostrar clave secreta',
    hideSecret: 'Ocultar clave secreta',
    savedHint: 'Guardada. Pega una nueva para sustituirla.',
    storedHint: 'Se guarda cifrada. No se volverá a mostrar.',
  },

  danger: {
    title: 'Zona de peligro',
    resume: 'Reanudar formulario',
    pause: 'Pausar formulario',
    working: 'Un momento…',
    tagPaused: 'En pausa',
    tagActive: 'Recibe correo',
    tagDisabled: 'Desactivado',
    tagPending: 'Pendiente de confirmación',
    locked: 'Ahora mismo no se puede cambiar el estado de este formulario desde aquí.',
    pausedDesc: 'Los envíos nuevos se rechazan hasta que lo reanudes.',
    activeDesc: 'Deja de aceptar envíos. No se elimina nada.',
    resumed: 'Formulario reanudado. Vuelve a recibir correo.',
    paused: 'Formulario en pausa. Los envíos nuevos se devuelven al remitente y no se guarda nada.',
    resumeFailed: (v: { error: string }) => `No se pudo reanudar: ${v.error}`,
    pauseFailed: (v: { error: string }) => `No se pudo pausar: ${v.error}`,
    exportTitle: 'Exportar todo',
    exportAll: (v: { n: number; count: string }) =>
      pl(v.n, {
        one: 'El único envío, incluidos spam y retenidos.',
        many: `Los ${v.count} de envíos, incluidos spam y retenidos.`,
        other: `Los ${v.count} envíos, incluidos spam y retenidos.`,
      }),
    exportEvery: 'Todos los envíos, incluidos spam y retenidos.',
    packing: (v: { format: string }) => `Empaquetando todos los envíos en ${v.format}. La descarga empezará cuando esté lista.`,
    exported: (v: { format: string }) => `Exportado en ${v.format}`,
    exportedRows: (v: { n: number; count: string; format: string }) =>
      pl(v.n, {
        one: `1 envío exportado en ${v.format}`,
        many: `${v.count} de envíos exportados en ${v.format}`,
        other: `${v.count} envíos exportados en ${v.format}`,
      }),
    exportFailed: (v: { error: string }) => `La exportación falló: ${v.error}`,
    deleteTitle: 'Eliminar este formulario',
    deleteDesc: (v: { n: number | null; count: string; channels: number }) => {
      const subs =
        v.n === null
          ? 'todos sus envíos'
          : pl(v.n, { one: 'su único envío', many: `sus ${v.count} de envíos`, other: `sus ${v.count} envíos` });
      const chans = pl(v.channels, { one: '1 canal', many: `${v.channels} de canales`, other: `${v.channels} canales` });
      return `Elimina el formulario, ${subs} y ${chans}. No se puede deshacer.`;
    },
    deleted: 'Eliminado. Volviendo a tus formularios…',
    confirmLabel: (v: { name: string }) => `Escribe ${v.name} para confirmar`,
    nameMatches: 'El nombre coincide.',
    mustMatch: 'Debe coincidir exactamente.',
    deleting: 'Eliminando…',
    deleteForm: 'Eliminar formulario',
  },

  submissions: (v: { n: number; count: string }) =>
    pl(v.n, { one: '1 envío', many: `${v.count} de envíos`, other: `${v.count} envíos` }),
};
