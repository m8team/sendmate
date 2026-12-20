import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("es");
const messages = (n: number) => pl(n, { one: "1 mensaje", other: `${n} mensajes` });
const waitingFor = (n: number) => pl(n, { one: "Tienes 1 mensaje esperando", other: `Tienes ${n} mensajes esperando` });
const isWaiting = (n: number) => pl(n, { one: "hay 1 mensaje esperando", other: `hay ${n} mensajes esperando` });
const newSubmissions = (n: number) => pl(n, { one: "1 envío nuevo", other: `${n} envíos nuevos` });
const onSite = (site: string | null) => (site ? ` en ${site}` : "");
/** After "Hasta ahora": "Hasta ahora se han inscrito 3 personas." */
const signedUp = (n: number) => pl(n, { one: "se ha inscrito 1 persona", other: `se han inscrito ${n} personas` });
const newSignUps = (n: number) => pl(n, { one: "1 inscripción nueva", other: `${n} inscripciones nuevas` });

export const es: Messages = {
  languageName: "Español",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Cambiar",
    notification: {
      subject: (v: { form: string }) => `Nuevo envío: ${v.form}`,
      testPrefix: "[Prueba]",
      testTag: "Prueba",
      preheader: (v: { form: string }) => `${v.form} ha recibido un envío nuevo.`,
      heading: (v: { form: string }) => `${v.form} tiene correo.`,
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when} desde ${v.site}` : v.when),
      message: "Mensaje",
      leftBlank: "En blanco",
      noFields: "No se envió ningún campo.",
      attachments: "Archivos adjuntos",
      attachmentsNote: "Los enlaces de descarga caducan al cabo de una semana. Los archivos se quedan en tu panel.",
      claim: (v: { email: string }) =>
        `Este formulario todavía no está en ninguna cuenta. Inicia sesión con ${v.email} y pasará a una, con todos los mensajes guardados, una carpeta de spam y avisos en Discord o Slack si los quieres. Es gratis.`,
      signIn: "Inicia sesión para verlo",
      open: "Abrir en sendm8",
      settings: "Ajustes de notificaciones",
      report: "Denunciar abuso",
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `Confirma los envíos del formulario de ${v.site}` : "Confirma los envíos del formulario"),
      preheader: (v: { waiting: number }) => `${waitingFor(v.waiting)}. Confirma para recibir${pl(v.waiting, { one: "lo", other: "los" })}.`,
      tag: "Esperándote",
      heading: "Tienes correo esperando.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un formulario${onSite(v.site)} está configurado para enviar sus mensajes a ${v.email} a través de sendm8. Ahora mismo ${isWaiting(v.waiting)}.`,
      scriptedHeading: "Te han configurado un formulario.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un asistente de IA o un script de configuración acaba de configurarte un formulario${onSite(v.site)} y ha enviado un mensaje de prueba. El formulario usa sendm8, que te envía por correo lo que los visitantes mandan con él. Confirma y los mensajes de tu sitio llegarán a ${v.email}.`,
      claimedSite: (v: { site: string }) => `Quien lo configuró dice que el formulario es para ${v.site}. No lo hemos comprobado.`,
      button: "Confirmar y entregar",
      notMe: "No soy yo",
      notExpecting: (v: { notMe: string }) =>
        `¿No te lo esperabas? Abre el enlace y elige «${v.notMe}». Detendremos el formulario y no volveremos a escribirte sobre él.`,
      tip: (v: { endpoint: string }) => `Consejo: para que tu dirección no aparezca en el código de tu página, usa ${v.endpoint} como action del formulario.`,
      footer: "Recibes este correo una sola vez porque alguien envió un formulario dirigido a esta dirección. El enlace caduca en 24 horas.",
      linkLabel: "Confirmar (o decir que no eres tú)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `Confirma tu lista de inscripción de ${v.site}` : "Confirma tu lista de inscripción"),
      preheader: (v: { waiting: number }) => `Hasta ahora ${signedUp(v.waiting)}. Confirma que la lista es tuya.`,
      tag: "Esperándote",
      heading: "Hay gente inscribiéndose en tu lista.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un formulario de inscripción${onSite(v.site)} guarda su lista en sendm8 para ${v.email}. Hasta ahora ${signedUp(v.waiting)}.`,
      scriptedHeading: "Te han configurado una lista de inscripción.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un asistente de IA o un script de configuración te ha configurado una lista de inscripción${onSite(v.site)}, como una lista de espera o una casilla para suscribirse a un boletín, y ha inscrito una dirección de prueba. sendm8 guarda la lista para ${v.email} para que puedas exportarla.`,
      claimedSite: (v: { site: string }) => `Quien la configuró dice que la lista es para ${v.site}. No lo hemos comprobado.`,
      button: "Confirmar la lista",
      notExpecting: (v: { notMe: string }) =>
        `¿No te lo esperabas? Abre el enlace y elige «${v.notMe}». Detendremos la lista, borraremos sus inscripciones y no volveremos a escribirte sobre ella.`,
      noEmail:
        "sendm8 nunca escribe a las personas de tu lista. Inicia sesión con esta dirección para ver quién se ha inscrito y exportar la lista a tu propia herramienta de correo.",
      footer: "Recibes este correo una sola vez porque un formulario de inscripción indicó esta dirección como la de su propietario. El enlace caduca en 24 horas.",
    },
    listSummary: {
      subject: (v: { total: number }) => `Tus listas de sendm8: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} en las últimas 24 horas.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "Así han crecido tus listas en las últimas 24 horas.",
      growth: (v: { added: string; total: string }) => `${v.added} nuevas, ${v.total} en total`,
      open: "Abrir tus listas",
      unclaimed: (v: { email: string }) => `Inicia sesión con ${v.email} para ver quién se ha inscrito y exportar la lista. Es gratis.`,
      signIn: "Inicia sesión para ver tu lista",
      noEmail: "sendm8 nunca escribe a las personas de tu lista: expórtala y escríbeles desde tu propia herramienta de correo.",
      footer: "Un correo al día, y solo los días en que alguien se inscribe.",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Siguen esperando: ${messages(v.waiting)}${onSite(v.site)}`,
      preheader: (v: { waiting: number }) =>
        `${waitingFor(v.waiting)}. Confirma para recibir${pl(v.waiting, { one: "lo", other: "los" })}. Este es el único recordatorio.`,
      tag: "Recordatorio",
      heading: "Se te acumula el correo del formulario.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `El ${v.date} te preguntamos si ${v.email} debía recibir los envíos de un formulario${onSite(v.site)}. No hemos tenido respuesta, y ${isWaiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) => `¿No es tuyo? Abre el enlace y elige «${v.notMe}»: el formulario se detendrá para siempre.`,
      footer: "Es el único recordatorio que enviaremos sobre este formulario. El enlace caduca en 24 horas.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Tu formulario${onSite(v.site)} ha llegado a su límite mensual`
          : `Tu formulario${onSite(v.site)} ha usado ${v.used} de ${v.limit} envíos gratis`,
      preheader: (v: { full: boolean }) =>
        (v.full ? "Los envíos nuevos se están rechazando. Si inicias sesión, el límite desaparece." : "Inicia sesión para quitar el límite antes de que se agote."),
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Límite alcanzado" : `${v.used} de ${v.limit} usados`),
      heading: (v: { full: boolean }) => (v.full ? "Tu formulario ha llegado a su límite mensual." : "Tu formulario se está haciendo popular."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Tu formulario de sendm8${onSite(v.site)} ha usado los ${v.limit} envíos gratis de este mes, así que los nuevos se rechazarán hasta el día 1 o hasta que inicies sesión.`
          : `Tu formulario de sendm8${onSite(v.site)} ha usado ${v.used} de los ${v.limit} envíos gratis que recibe cada mes un formulario sin cuenta. Al llegar a ${v.limit}, los envíos nuevos se rechazan.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `Iniciar sesión con ${v.email} es gratis, se hace en un minuto (con Google o GitHub) y sube el límite a ${v.accountLimit} al mes. Tu formulario pasa a un panel con todos sus envíos, búsqueda y exportación a CSV, y además puede publicar en Discord, Slack, Telegram o un webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        pl(v.perDay, {
          one: `Sin cuenta, solo se envía 1 correo instantáneo al día. El resto llega en un resumen a las ${v.hour}.`,
          other: `Sin cuenta, solo se envían ${v.perDay} correos instantáneos al día. El resto llega en un resumen a las ${v.hour}.`,
        }),
      button: "Iniciar sesión y quitar el límite",
      otherAddress:
        "¿No puedes iniciar sesión con esa dirección? Entra con otra y añádela en Email & BYOK. En cuanto esté verificada, el formulario pasará a tu cuenta.",
      footer: "Te escribimos como máximo dos veces al mes por formulario: una cuando se acerca al límite y otra cuando lo alcanza.",
    },
    spam: {
      subject: (v: { total: number }) =>
        pl(v.total, { one: "1 mensaje ha ido a tu carpeta de spam", other: `${v.total} mensajes han ido a tu carpeta de spam` }),
      headline: (v: { total: number }) =>
        pl(v.total, { one: "1 mensaje ha ido a spam esta semana.", other: `${v.total} mensajes han ido a spam esta semana.` }),
      keptOut: (v: { total: number }) => `${pl(v.total, { one: "Lo", other: "Los" })} hemos mantenido fuera de tu bandeja de entrada.`,
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? v.total === 1
            ? "Parecía un caso claro, pero los filtros pueden equivocarse."
            : "Todos parecían casos claros, pero los filtros pueden equivocarse."
          : v.borderline === 1
            ? v.total === 1
              ? "Fue un caso dudoso, así que vale la pena echarle un vistazo."
              : "Uno fue un caso dudoso, así que vale la pena echarle un vistazo."
            : `${v.borderline} fueron casos dudosos, así que vale la pena echarles un vistazo.`,
      inSpam: (v: { n: number }) => `${v.n} en spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: "1 dudoso", other: `${v.n} dudosos` }),
      reviewFolder: "Revisa la carpeta de spam de este formulario",
      reviewButton: "Revisar spam",
      unclaimed: (v: { total: number }) =>
        `Inicia sesión con esta dirección de correo para ver${pl(v.total, { one: "lo", other: "los" })} y devolver a tu bandeja de entrada lo que sea real.`,
      signInButton: "Iniciar sesión para revisar",
      footer: (v: { days: number }) =>
        `Recibes este correo como máximo una vez por semana, y solo si algo acaba en spam. El spam se guarda ${pl(v.days, { one: "1 día", other: `${v.days} días` })} y luego se elimina.`,
    },
    digest: {
      subject: (v: { total: number }) => `Tu resumen de sendm8: ${newSubmissions(v.total)}`,
      preheader: (v: { total: number }) => `${pl(v.total, { one: "1 envío nuevo", other: `${v.total} envíos nuevos` })} hoy.`,
      heading: (v: { total: number }) => `${pl(v.total, { one: "1 envío nuevo", other: `${v.total} envíos nuevos` })}.`,
      intro: "Esto es lo que ha llegado desde tu último resumen.",
      more: (v: { n: number }) => `…y ${pl(v.n, { one: "1 más", other: `${v.n} más` })} en tu panel.`,
      noFields: "(sin campos)",
      footer: "¿Los quieres al instante? Añade tu propia clave de Resend para tener correos instantáneos ilimitados.",
      settings: "Ajustes de correo",
    },
  },

  page: {
    languagePage: {
      title: "Idioma de los correos",
      heading: "¿En qué idioma te escribimos?",
      lead: (v: { email: string }) => `Elige el idioma de los correos que sendm8 envía a ${v.email} sobre formularios que aún no están en una cuenta.`,
      saved: "Guardado. A partir de ahora te escribiremos en este idioma.",
      none: "Aquí no hay nada que cambiar: los formularios de esta dirección ya están en una cuenta, y por ahora los correos de las cuentas están en inglés.",
    },
    poweredBy: (v: { sendm8: string }) => `Funciona con ${v.sendm8}`,
    language: "Idioma",
    back: (v: { host: string }) => `Volver a ${v.host}`,
    goBack: "Volver",
    expired: {
      title: "Enlace caducado",
      heading: "Ese enlace ya no sirve.",
      body: "Los enlaces de confirmación duran 24 horas y solo funcionan una vez. Con el próximo envío te llegará uno nuevo.",
      resendBody: "Los enlaces de confirmación duran 24 horas. Podemos enviar uno nuevo a la misma dirección.",
      resend: "Envíame un enlace nuevo",
    },
    resend: {
      title: "Enlace nuevo enviado",
      heading: "Revisa tu bandeja de entrada.",
      body: "Hemos enviado un nuevo enlace de confirmación a la misma dirección. Dura 24 horas. Si no lo ves en unos minutos, mira en la carpeta de spam.",
      failedTitle: "Enlace no enviado",
      failedHeading: "No hemos podido enviar un enlace nuevo.",
      failedBody: "Vuelve a intentarlo mañana. O inicia sesión en sendm8 con esta dirección: el formulario pasará a tu cuenta y te llegarán los mensajes que esperan.",
    },
    confirm: {
      title: "Confirmar envíos del formulario",
      heading: "¿Te los entregamos?",
      lead: (v: { email: string }) => `Un formulario de un sitio web quiere enviar sus mensajes a ${v.email}.`,
      yes: "Sí, entrégamelos",
      no: "No soy yo, detenlo",
    },
    confirmList: {
      title: "Confirma tu lista de inscripción",
      heading: "¿Esta lista es tuya?",
      lead: (v: { email: string }) => `El formulario de inscripción de un sitio web guarda su lista de inscritos para ${v.email}.`,
      yes: "Sí, es mía",
    },
    confirmedList: {
      heading: "Listo. Tu lista ya está activa.",
      body: (v: { email: string }) =>
        `La lista ahora es de ${v.email}. Recibirás un breve resumen los días en que alguien se inscriba. sendm8 nunca escribe a las personas de la lista.`,
      pitch:
        "Inicia sesión con este correo para ver quién se ha inscrito, quitar a quien lo pida y exportar la lista en CSV para tu propia herramienta de correo. Es gratis y se hace con un clic con Google o GitHub.",
      signIn: "Inicia sesión para ver tu lista",
    },
    declined: {
      title: "Detenido",
      heading: "Hecho. Está detenido.",
      body: (v: { email: string }) =>
        `Ese formulario ya no puede enviar nada a ${v.email} y no volveremos a escribirte sobre él. Los mensajes que esperaban se han eliminado.`,
    },
    confirmed: {
      title: "Confirmado",
      heading: "Listo. El correo va en camino.",
      body: (v: { email: string }) => `A partir de ahora los envíos llegarán a ${v.email}, empezando por los que estaban esperando.`,
      pitch:
        "Inicia sesión con este correo y el formulario pasará a una cuenta: todos los mensajes en un solo sitio, una carpeta de spam que puedes revisar y avisos en Discord, Slack o Telegram si los quieres. Es gratis y se hace con un clic con Google o GitHub.",
      signIn: "Inicia sesión para ver tus mensajes",
    },
    challenge: {
      title: "Una comprobación rápida",
      heading: "Una comprobación rápida.",
      lead: (v: { form: string }) => `Tu mensaje para ${v.form} está listo para salir. Solo tenemos que comprobar que eres una persona.`,
      noScript: "Esta comprobación necesita JavaScript. Actívalo y vuelve a cargar la página.",
      send: "Enviar mi mensaje",
      tooMany: "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
      unavailable: "No hemos podido hacer la comprobación ahora mismo. Vuelve a intentarlo.",
      failed: "No ha funcionado. Vuelve a hacer la comprobación.",
      expiredTitle: "Enlace caducado",
      expiredHeading: "Esta comprobación ha caducado.",
      expiredBody: "Vuelve al formulario y envía tu mensaje otra vez.",
    },
    ownForm: {
      title: "¿Spam a través de tu formulario?",
      heading: "¿Te llega spam a través de tu formulario?",
      lead: "Este enlace venía en un correo de sendm8 sobre un mensaje enviado con tu formulario. Denunciar abuso denuncia el formulario en sí, no a quien lo rellenó, así que no detendrá el spam.",
      fix: "Inicia sesión con la dirección a la que llegan estos correos. Es gratis, y ahí tienes tu formulario con una carpeta de spam: mueve el spam allí y la próxima vez detectaremos antes a ese remitente. También puedes recibir estos correos en un resumen diario, o desactivarlos.",
      signIn: "Iniciar sesión y solucionarlo",
      misused: "¿Se usa el formulario en sí para phishing, estafas u otros abusos?",
      report: "Denunciar el formulario",
    },
    error: {
      title: "Mensaje no enviado",
      heading: "No se ha podido enviar.",
      slowDown: "Un momento, más despacio.",
    },
  },

  visitor: {
    rate_limited: "Más despacio. Demasiados envíos; inténtalo de nuevo en un minuto.",
    form_not_found: "Este formulario no existe. Revisa la URL de action del formulario.",
    form_disabled: "Este formulario está desactivado.",
    form_paused: "Este formulario no acepta mensajes en este momento.",
    origin_not_allowed: "Este formulario no acepta envíos desde este sitio web.",
    blocked: "Este envío se ha bloqueado.",
    site_blocked: "Se han bloqueado los envíos desde este sitio web.",
    new_endpoints_paused: "Los nuevos endpoints de correo están en pausa por ahora, así que este mensaje no se ha enviado. Inténtalo de nuevo más tarde.",
    quota_exceeded: "Este formulario ha llegado a su límite mensual de envíos.",
    captcha_unavailable: "No hemos podido comprobar el captcha ahora mismo. Inténtalo de nuevo.",
    captcha_failed: "Completa el captcha e inténtalo de nuevo.",
    too_many_new_forms: "Hay demasiados formularios nuevos ahora mismo. Inténtalo de nuevo mañana.",
    tor_not_allowed: "Este formulario no acepta envíos hechos a través de Tor. Vuelve a enviarlo sin Tor.",
    unconfirmed_forms_waiting: "Esta dirección de correo ya tiene formularios nuevos pendientes de confirmar. Confírmalos con los enlaces de los correos que le enviamos (revisa el spam) o inicia sesión en sendm8 con esta dirección, y vuelve a intentarlo.",
    new_forms_paused: "En la última hora se crearon demasiados formularios nuevos en sendm8, así que la creación está en pausa. Vuelve a intentarlo dentro de una hora o inicia sesión en sendm8 para crear un formulario ahora.",
    inbox_declined: "El titular de esta dirección de correo nos ha pedido que no le enviemos mensajes de formularios. Si eres tú, inicia sesión en sendm8 con esta dirección para configurar formularios.",
    internal_error: "Algo ha fallado por nuestra parte. Inténtalo de nuevo.",
    invalid_email: "Introduce una dirección de correo válida.",
    list_not_found: "Esta lista de inscripción no existe. Revisa la URL de action del formulario.",
    list_paused: "Esta lista no acepta inscripciones en este momento.",
    list_full: "Esta lista está completa y no acepta inscripciones nuevas.",
    list_waiting: "Esta lista es nueva y no puede aceptar más inscripciones hasta que su propietario la confirme. Inténtalo de nuevo más tarde.",
    email_required: "Introduce tu dirección de correo.",
    disposable_email: (v: { domain: string }) => `Usa una dirección que vayas a conservar: las direcciones de ${v.domain} son temporales.`,
    payload_too_large: (v: { size: string }) => `Los envíos no pueden superar ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `El campo «${v.field}» es demasiado largo (máximo ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `«${v.file}» es demasiado grande. Los archivos no pueden superar ${v.size}.`,
    too_many_files: (v: { n: number }) => pl(v.n, { one: "Solo se puede adjuntar 1 archivo por envío.", other: `Solo se pueden adjuntar ${v.n} archivos por envío.` }),
  },

  thanks: {
    language: "Idioma",
    title: "Gracias",
    titleNamed: "Gracias · {name}",
    sent: "Mensaje enviado",
    headingStrong: "Gracias.",
    heading: "Tu mensaje va en camino.",
    body: "Se lo hemos hecho llegar a quien gestiona el sitio. Si necesita responderte, usará los datos que has dejado.",
    bodyNamed: "Se lo hemos hecho llegar a {name}. Si necesita responderte, usará los datos que has dejado.",
    pending:
      "Está guardado y a salvo. Este formulario es nuevo, así que se entregará en cuanto quien gestiona el sitio confirme su dirección de correo.",
    listSent: "Inscripción hecha",
    listHeading: "Ya estás en la lista.",
    listBody: "Gracias por inscribirte.",
    listBodyNamed: "Gracias por inscribirte en la lista de {name}.",
    listPosition: "Tienes el número {n}.",
    back: "Volver",
    backTo: "Volver a {host}",
    received: "Recibido: {time}",
    justNow: "ahora mismo",
    ref: "Ref.",
    poweredBy: "Funciona con {sendm8}",
    report: "Denunciar abuso",
  },
};
