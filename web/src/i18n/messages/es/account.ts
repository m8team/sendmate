import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');

export const account: AppMessages['account'] = {
  title: 'Ajustes',
  sub: 'Tus direcciones de correo y cómo se envían las notificaciones. Los ajustes de cada formulario están en el propio formulario.',
  loadFailed: 'No se pudieron cargar tus ajustes de correo',

  addresses: {
    title: 'Direcciones de correo',
    help: 'Direcciones que pueden recibir notificaciones. Cada una se confirma primero por correo.',
    bounced: 'Rebotada',
    bouncedHint: 'El correo a esta dirección rebotó o se denunció como spam, así que hemos dejado de enviarle.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `Verificada el ${v.date}` : 'Verificada'}${v.login ? ' · la de inicio de sesión' : ''}`,
    notVerified: 'Sin verificar',
    sent: 'Enviado',
    sentStop: 'Enviado.',
    resendIn: (v: { time: string }) => `Reenviar en ${v.time}`,
    resendLink: 'Reenviar enlace',
    resendLinkTo: (v: { email: string }) => `Reenviar el enlace a ${v.email}`,
    sending: 'Enviando…',
    removeAddress: (v: { email: string }) => `Quitar ${v.email}`,
    addLabel: 'Añadir una dirección',
    add: 'Añadir y verificar',
    linkSent: (v: { email: string }) => `Enlace de verificación enviado a ${v.email}.`,
    added: (v: { email: string }) => `${v.email} añadida.`,
    checkInbox: (v: { email: string }) => `Busca el enlace de verificación en ${v.email}.`,
    removed: (v: { email: string }) => `${v.email} quitada. Los canales de correo que enviaban ahí se han detenido.`,
    newEmpty: 'Escribe la dirección a la que quieres recibir las notificaciones.',
    newBad: 'Ese correo no parece correcto. Revisa si hay erratas.',
  },

  usage: {
    title: 'Límite diario de correos',
    help: 'Compartido por todos tus formularios. Se reinicia a las 00:00 UTC.',
    noLimit: (v: { from: string }) => `Sin límite. Los correos salen por tu propia cuenta de Resend desde ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `${v.used} de ${v.limit} enviados hoy`,
    meterLabel: 'Correos enviados hoy con nuestro remitente',
    meterValue: (v: { used: number; limit: number }) => `${v.used} de ${v.limit} correos enviados hoy`,
    note: (v: { limit: number; digestAt: string }) =>
      `Pasados ${v.limit}, los correos esperan al resumen de las ${v.digestAt}. Discord, Slack, Telegram y los webhooks no cuentan.`,
  },

  key: {
    title: 'Tu propia clave de Resend',
    help: 'Quita el límite diario y envía desde tu propio dominio.',
    security: 'Se guarda cifrada. Solo se muestran los cuatro últimos caracteres.',

    keyLabel: 'Clave de API de Resend',
    show: 'Mostrar',
    hide: 'Ocultar',
    showKey: 'Mostrar clave',
    hideKey: 'Ocultar clave',
    keyHint: 'En Resend: API Keys → Create API key (acceso completo).',
    fromLabel: 'Enviar notificaciones desde',
    fromHint: 'Debe ser de un dominio que hayas verificado en Resend.',
    checking: 'Comprobando…',
    replace: 'Cambiar clave',
    connect: 'Conectar',

    checkingWithResend: 'Comprobando con Resend…',
    checkFormat: 'La clave parece de Resend',
    checkWho: 'Preguntando a Resend quién eres',
    checkDomain: 'Comprobando tu dominio de envío',
    stepDone: '(hecho)',
    stepNow: '(en curso)',

    rejectedTitle: 'Resend no la aceptó',
    checkFailedTitle: 'No se pudo comprobar la clave',
    nothingSaved: (v: { message: string }) => `${v.message} No se guardó nada.`,
    verifiedToast: 'Clave verificada. Ya tienes correo ilimitado.',

    connected: 'Conectada',
    rejected: 'Resend rechazó tu clave',
    rejectedHelp: 'Los correos esperan al resumen hasta que la cambies.',
    whatResendSaid: 'Lo que dijo Resend',
    savedKey: 'Clave guardada:',
    canSend: 'Puede enviar',
    rejectedTag: 'Rechazada',
    remove: 'Quitar clave',
    removeTitle: '¿Quitar tu clave?',
    removeBody: (v: { limit: number }) => `Los correos vuelven a salir por nuestro remitente, con un límite de ${v.limit} al día.`,
    keep: 'Conservarla',
    removing: 'Quitando…',
    confirmRemove: 'Sí, quitar clave',
    removedToast: (v: { n: number }) =>
      `Clave quitada. Vuelves a nuestro remitente, con ${pl(v.n, { one: '1 correo instantáneo al día', other: `${v.n} correos instantáneos al día` })}.`,
    removeFailed: (v: { error: string }) => `No se pudo quitar la clave: ${v.error}`,

    formatEmpty: 'Pega primero tu clave. Empieza por re_.',
    formatSpace: 'Hay un espacio. Las claves no llevan espacios, así que se copió algo de más.',
    formatPrefix: 'Las claves de API de Resend empiezan por re_. Comprueba que copiaste la clave en sí, no su nombre ni su ID.',
    formatShort: 'Es demasiado corta para ser una clave de Resend. ¿Se cortó el final?',
    formatChars: 'Tiene caracteres que las claves de Resend no usan. Prueba a copiarla otra vez.',
  },

  sender: {
    legend: 'Enviar notificaciones desde',
    nameLabel: 'Nombre del remitente',
    localLabel: 'Nombre antes de la @',
    domainLabel: 'Dominio verificado',
    freeLabel: 'Dirección del remitente',
    you: 'Tú',
    restricted: 'Es una clave solo de envío, así que no podemos ver tus dominios. Escribe una dirección de un dominio que hayas verificado en Resend.',
    domainsError: (v: { error: string }) => `${v.error} Escribe la dirección a mano.`,
    onlyVerified: 'Aquí solo aparecen los dominios que hayas verificado en Resend.',
    noDomains: 'Aún no hay dominios verificados en Resend. Escribe una dirección de un dominio que hayas verificado.',
    inboxesSay: (v: { from: string }) => `En las bandejas de entrada aparecerá ${v.from}.`,
    checking: 'Comprobando con Resend…',
    save: 'Guardar remitente',
    savedToast: (v: { from: string }) => `Remitente guardado: ${v.from}`,
    fromEmpty: '¿Desde qué dirección deben llegar las notificaciones? Tiene que ser de un dominio que hayas verificado en Resend.',
    fromBad: 'Usa una dirección como hello@yourdomain.com, o Tu Nombre <hello@yourdomain.com>.',
    localBad: 'Usa letras, números, puntos, guiones o signos más antes de la @.',
  },
};
