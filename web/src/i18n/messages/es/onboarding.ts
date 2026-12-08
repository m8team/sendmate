import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Nuevo formulario',
  crumbForms: 'Formularios',
  heading: 'Nuevo formulario',
  sub: 'Ponle nombre, elige adónde van los envíos y añade el fragmento de código a tu sitio.',

  step: {
    open: 'Abrir',
    editName: 'Editar nombre',
    editDestinations: 'Editar destinos',
    openSnippet: 'Abrir fragmento de código',
    continue: 'Continuar',
  },

  name: {
    heading: 'Ponle nombre',
    label: 'Nombre del formulario',
    placeholder: 'Contacto del portafolio',
    hint: 'Solo lo ves tú.',
    creating: 'Creando…',
    required: 'Ponle un nombre. Cualquiera que reconozcas en una lista sirve.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Que no pase de ${v.max} carácter. Tiene que caber en la etiqueta.`,
        other: `Que no pase de ${v.max} caracteres. Tiene que caber en la etiqueta.`,
      }),
  },

  destinations: {
    heading: 'Adónde van los envíos',
    intro: 'Los envíos siempre llegan a tu bandeja de entrada. Añade cualquier otro sitio donde los quieras. Puedes cambiarlo más adelante.',
    otherChannels: 'Otros canales',
    optional: '(opcional)',
    notVerified: '{email} aún no está verificada. Los correos empezarán cuando lo esté.',
    errorTitle: 'Aún falta algo por configurar',
    emailFailed: (v: { error: string }) => `Correo: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'Correo',
    sub: 'Un correo por envío',
    sendTo: 'Enviar a',
    notVerified: 'Sin verificar',
    pendingLabel: (v: { email: string }) => `${v.email}, pendiente de verificación`,
    different: 'Otra dirección',
    newLabel: 'Nueva dirección',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Le enviaremos un enlace de verificación.',
    required: '¿A qué dirección lo enviamos?',
    invalid: 'Ese correo no parece correcto. Revisa si hay erratas.',
    alreadyVerified: 'Buenas noticias: esa ya está verificada. Elígela en la lista de arriba.',
  },

  channel: {
    webhookSub: 'POST JSON firmado',
    telegramSub: 'Mensaje de bot',
    chatSub: 'Mensaje por webhook',
    label: 'Etiqueta',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Mi teléfono',
    chatPlaceholder: '#envios-formulario',
    botToken: 'Token del bot',
    chatId: 'ID del chat',
    endpointUrl: 'URL del endpoint',
    webhookUrl: (v: { channel: string }) => `URL del webhook de ${v.channel}`,
  },

  snippet: {
    heading: 'Añádelo a tu sitio',
    intro: 'Tu endpoint ya funciona. Úsalo como <code>action</code> de tu formulario.',
    endpointCopied: 'Endpoint copiado',
    secretCopied: 'Secreto de firma copiado',
    snippetCopied: 'Fragmento copiado',
    secretTitle: 'Copia ahora el secreto de firma de tu webhook',
    secretBody: 'Solo se muestra una vez. Puedes rotarlo en los ajustes del formulario.',
    framework: 'Framework',
    testTitle: 'Envía una prueba',
    testBody: 'Manda un envío real a todos los destinos que elegiste.',
    sendTest: 'Enviar prueba',
    sending: 'Enviando…',
    goToInbox: 'Ir a tu bandeja de entrada',
    testInTransit: 'Envío de prueba en camino…',
    testFailed: (v: { error: string }) => `La prueba no llegó: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `Enviado ${v.tracking}. Lo estamos entregando en: ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'tu bandeja de entrada',
    emailHeld: 'Correo (retenido hasta que verifiques la dirección)',
    testName: 'Test Mate',
    testMessage: '¡Buenas! Este es un envío de prueba desde la página de configuración de sendm8.',
  },

  dest: {
    inbox: 'Bandeja de entrada del panel',
    alwaysOn: 'Siempre activo',
    email: 'Correo',
    addressToCome: 'dirección pendiente',
    awaitingVerification: 'Pendiente de verificación',
    detailsToCome: 'datos pendientes',
  },
};
