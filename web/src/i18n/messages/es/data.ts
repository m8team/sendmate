import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('es');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `Revisión con IA: ${v.pct} % de certeza de que es spam`,
    ai: 'La revisión con IA lo consideró spam',
    links: (v: { n: number }) => pl(v.n, { one: '1 enlace en un solo mensaje', many: `${v.n} de enlaces en un solo mensaje`, other: `${v.n} enlaces en un solo mensaje` }),
    linksMany: 'Demasiados enlaces en un solo mensaje',
    phrases: (v: { n: number }) => pl(v.n, { one: 'Una frase típica de spam', many: `${v.n} de frases típicas de spam`, other: `${v.n} frases típicas de spam` }),
    phrasesMany: 'Varias frases típicas de spam',
    markupLinks: 'Enlaces escritos en HTML o BBCode, algo que encanta a los bots de spam',
    urlOnly: 'El mensaje es solo un enlace',
    disposable: 'Enviado desde un proveedor de correo desechable',
    disposableFrom: (v: { domain: string }) => `Enviado desde un proveedor de correo desechable (${v.domain})`,
    gibberish: 'El mensaje parece escrito aporreando el teclado',
    noBrowser: 'Enviado por un script: sin navegador y sin página de origen',
    honeypot: 'Se rellenó el campo trampa oculto',
    sensitive: 'Tiene un campo que parece pedir contraseñas o datos de tarjeta',
    sensitiveField: (v: { field: string }) => `Tiene un campo que parece pedir contraseñas o datos de tarjeta («${v.field}»)`,
    phishingLure: 'Parece phishing: un problema con una cuenta y un enlace para verificarla',
    walletAddress: 'Contiene una dirección de monedero de criptomonedas',
    botSender: 'Enviado desde una dirección que nuestra detección de bots pilló en otro formulario',
    sameText: 'El mismo texto abrió varios formularios nuevos en pocos minutos',
    formFlagged: 'El formulario está marcado para revisión',
    marketplacePhish: 'Parece una estafa de compraventa: «tu artículo se ha vendido» y un enlace para cobrar',
    leadgenSender: 'Enviado desde un dominio que se usa para captar clientes en masa',
    placeholderPhone: 'Tiene un teléfono falso que rellena un bot de spam conocido',
    generatedCompany: 'El nombre de la empresa parece inventado por un bot',
    botLead: 'Rellenado con los datos inventados que usa un bot de formularios conocido',
    botCompany: 'Pone una gran marca como empresa, igual que un bot de formularios conocido',
    botName: 'Nombre y apellido pegados, como los escribe un bot de formularios conocido',
    other: 'Marcado por una de nuestras comprobaciones automáticas',
  },
  deliveryError: {
    recipient_removed: 'la dirección se quitó de tu cuenta',
    channel_disabled: 'el canal se desactivó antes de enviar el resumen',
    recipient_unverified: 'la dirección aún no está verificada',
    byok_key_rejected: 'Resend rechazó tu clave de API, así que espera al resumen',
    instant_limit_reached: 'se agotaron los correos instantáneos de hoy, así que espera al resumen',
    channel_type_unsupported: 'este tipo de canal no es compatible con este formulario',
  },
  removedChannel: 'Canal eliminado',
  request: {
    serverError: 'Algo falló por nuestra parte. Inténtalo de nuevo en un momento.',
    failed: 'No funcionó. Inténtalo de nuevo.',
    network: 'No se pudo conectar con sendm8. Revisa tu conexión o si un bloqueador de anuncios está frenando la solicitud, y vuelve a intentarlo.',
    networkShort: 'No se pudo conectar con sendm8. Revisa tu conexión y vuelve a intentarlo.',
    badResponse: 'El servidor respondió algo que no entendimos. Inténtalo de nuevo.',
  },
};
