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
const signUps = (n: number) => pl(n, { one: "1 inscripción", other: `${n} inscripciones` });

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
      newMessage: (v: { site: string | null }) => (v.site ? `Nuevo mensaje del formulario de ${v.site}` : "Nuevo mensaje de tu formulario"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when} desde ${v.site}` : v.when),
      message: "Mensaje",
      leftBlank: "En blanco",
      noFields: "No se envió ningún campo.",
      attachments: "Archivos adjuntos",
      attachmentsNote: "Los enlaces de descarga caducan al cabo de una semana. Los archivos se quedan en tu panel.",
      claim: (v: { email: string }) =>
        `Este formulario todavía no está en ninguna cuenta. Inicia sesión con ${v.email} y pasará a una, con todos los mensajes guardados, una carpeta de spam y avisos en Discord o Slack si los quieres. Es gratis.`,
      signIn: "Inicia sesión en sendm8",
      reply: (v: { email: string }) => `Responde a este correo para contestar a ${v.email}.`,
      open: "Abrir en sendm8",
      settings: "Ajustes de notificaciones",
      report: "Denunciar abuso",
      markSpam: "Marcar como spam",
      stopForm: "Dejar de recibir correos de este formulario",
      inviteHeading: "Parece que los visitantes han encontrado tu formulario.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `Inicia sesión gratis con ${v.email} (en un minuto, con Google, GitHub o un código por correo) y el formulario pasa a una cuenta: ${v.accountLimit} mensajes al mes en lugar de ${v.limit}, una bandeja de entrada con búsqueda y exportación a CSV, una carpeta de spam que puedes revisar, y webhooks o avisos en Discord, Slack o Telegram.`,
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
      stop: "Dejar de recibir estos resúmenes",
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
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Siguen esperando: ${signUps(v.waiting)}${onSite(v.site)}`,
      preheader: (v: { waiting: number }) => `Hasta ahora ${signedUp(v.waiting)}. Confirma que la lista es tuya. Este es el único recordatorio.`,
      tag: "Recordatorio",
      heading: "Tu lista sigue esperándote.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `El ${v.date} te preguntamos si una lista de inscripción${onSite(v.site)} era de ${v.email}. No hemos tenido respuesta, y hasta ahora ${signedUp(v.waiting)}.`,
      cap: (v: { limit: string }) =>
        `Hasta que la confirmes, la lista guarda como máximo ${v.limit} personas. A partir de ahí, a quien intente inscribirse se le pedirá que vuelva a intentarlo más tarde.`,
      notYours: (v: { notMe: string }) => `¿No es tuya? Abre el enlace y elige «${v.notMe}». Detendremos la lista y borraremos sus inscripciones.`,
      footer: "Es el único recordatorio que enviaremos sobre esta lista. El enlace caduca en 24 horas.",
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
        `Iniciar sesión con ${v.email} es gratis, se hace en un minuto (con Google, GitHub o un código por correo) y sube el límite a ${v.accountLimit} al mes. Tu formulario pasa a un panel con todos sus envíos, búsqueda y exportación a CSV, y además puede publicar en Discord, Slack, Telegram o un webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        pl(v.perDay, {
          one: `Sin cuenta, solo se envía 1 correo instantáneo al día. El resto llega en un resumen a las ${v.hour}.`,
          other: `Sin cuenta, solo se envían ${v.perDay} correos instantáneos al día. El resto llega en un resumen a las ${v.hour}.`,
        }),
      button: "Iniciar sesión y quitar el límite",
      otherAddress:
        "¿No puedes iniciar sesión con esa dirección? Entra con cualquier cuenta y añádela en Ajustes → Direcciones de correo. En cuanto esté verificada, el formulario pasará a tu cuenta.",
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
      notSpam: "No es spam",
      notSpamHint: "Abajo están los casos más dudosos. ¿Hay algo real entre ellos? Su enlace «No es spam» lo pasa a tu bandeja de entrada y te lo envía.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} está cerca de su límite mensual`,
      preheader: "Al llegar al límite, los envíos nuevos se rechazan hasta el día 1.",
      tag: "Cerca del límite",
      heading: "Un formulario está cerca de su límite mensual.",
      lead: (v: { limit: string }) => `Cada formulario guarda ${v.limit} envíos por mes natural (UTC). En lo que va de mes:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} de ${v.limit}`,
      atCap: "Al llegar al límite, los envíos nuevos se rechazan, no se ponen en cola: los visitantes ven un error que dice que el formulario ha alcanzado su límite mensual. El contador vuelve a empezar el día 1.",
      fix: "El spam también cuenta. Si un bot está rellenando un formulario, su carpeta de spam lo mostrará, y un campo trampa (honeypot), un captcha o una lista de sitios permitidos en los ajustes del formulario lo frenarán. Si los mensajes son reales y necesitas más, puedes alojar sendm8 tú mismo sin el límite.",
      button: "Revisar su carpeta de spam",
      footer: "Te enviamos esto como mucho una vez al mes.",
    },
    needMore: {
      ask: "¿Necesitas más?",
      tell: "Dinos qué extras querrías y si pagarías unos 12 $ al mes",
      subject: "Necesito más de sendm8",
      need: "¿Cuáles querrías: respuestas automáticas a tus visitantes, quitar la marca de sendm8 o límites más altos? Todavía no existe ninguno, y todo lo que hoy es gratis seguirá siendo gratis.",
      pay: "¿Pagarías unos 12 $ al mes por ello?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `Tu almacenamiento de archivos en sendm8: ${v.used} de ${v.limit} usados`,
      tag: "Almacenamiento",
      heading: "Tu almacenamiento de archivos se está llenando.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `Los archivos subidos con tus formularios ocupan ${v.used} de los ${v.limit} que tiene tu cuenta.`
          : `Los archivos subidos con tu formulario ocupan ${v.used} de los ${v.limit} que tiene un formulario sin cuenta.`,
      atCap: "Cuando se llene, los mensajes seguirán llegando, pero sus archivos no se guardarán.",
      fixAccount: "Al borrar los mensajes que ya no necesitas, se borran también sus archivos y se libera el espacio.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Inicia sesión gratis con ${v.email} y los archivos nuevos contarán para los ${v.accountLimit} de una cuenta. Allí también puedes borrar mensajes antiguos, lo que libera el espacio de sus archivos.`,
      buttonAccount: "Abrir tus formularios",
      buttonUnclaimed: "Iniciar sesión",
      footer: "Te enviamos esto como mucho una vez al mes, mientras el almacenamiento esté lleno en más de un 80 %.",
    },
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `La lista ${v.list} está completa` : `La lista ${v.list} está casi completa`),
      preheader: (v: { full: boolean }): string =>
        v.full ? "Las inscripciones nuevas se están rechazando." : "Cuando esté completa, las inscripciones nuevas se rechazarán.",
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Completa" : `${v.count} de ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "Tu lista está completa." : "Tu lista está casi completa."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `La lista ${v.list} tiene ${v.limit} personas, el máximo que puede guardar. Las inscripciones nuevas se están rechazando: a quien intenta inscribirse se le dice que la lista está completa.`
          : `La lista ${v.list} tiene ${v.count} personas y puede guardar ${v.limit}. A partir de ahí, las inscripciones nuevas se rechazarán: a quien intente inscribirse se le dirá que la lista está completa.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Inicia sesión gratis con ${v.email} y la lista pasará a una cuenta, donde puede guardar ${v.accountLimit} personas. Allí puedes ver quién se ha inscrito y exportar la lista.`,
      fixAccount:
        "Exporta la lista y quita a quien ya no necesite estar en ella, o pásala a tu propia herramienta de correo. Si necesitas una lista más grande, puedes alojar sendm8 tú mismo sin el límite.",
      buttonUnclaimed: "Iniciar sesión y quitar el límite",
      buttonAccount: "Abrir tu lista",
      footer: "Te escribimos como máximo dos veces al mes por lista: una cuando está casi completa y otra cuando se completa.",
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
      instantCap: (v: { perDay: number }) =>
        `¿Por qué un resumen? Llegaste a ${v.perDay} correos instantáneos en un día, el límite diario del remitente compartido de sendm8, así que el resto esperó a este correo.`,
      instantCapFix: "Tu propia clave de Resend quita el límite (en «Email & BYOK» del panel). Discord, Slack, Telegram y los webhooks nunca tienen límite.",
      instantCapFixUnclaimed: "Inicia sesión gratis para añadir tu propia clave de Resend, que quita el límite, o para recibir cada mensaje en Discord, Slack, Telegram o un webhook, que nunca tienen límite.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} es tu código para entrar en sendm8`,
      preheader: (v: { minutes: number }) => `Escríbelo en la página de inicio de sesión. Sirve una vez, durante ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minutos` })}.`,
      heading: "Tu código para entrar",
      lead: (v: { email: string }) => `Escribe este código en la página de inicio de sesión de sendm8 para entrar como ${v.email}.`,
      codeLabel: "Código de acceso",
      expires: (v: { minutes: number }) => `Sirve una vez, durante ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minutos` })}.`,
      notYou: "¿No lo pediste? Puedes ignorar este correo. Nadie puede entrar sin el código, y caduca solo.",
      footer: "Recibes este correo porque alguien pidió entrar en sendm8 con esta dirección.",
    },
    signInAttached: {
      subject: "Iniciar sesión en sendm8",
      preheader: "Esta dirección forma parte de una cuenta de sendm8, así que no recibe códigos de acceso.",
      heading: "Entra como lo haces siempre.",
      lead: (v: { email: string }) => `Alguien pidió un código de acceso de sendm8 para ${v.email}. Esa dirección está vinculada a una cuenta de sendm8, así que no le enviamos códigos.`,
      fix: "Entra en esa cuenta como lo haces siempre. Sus formularios están ahí.",
      button: "Ir a iniciar sesión",
      notYou: "¿No lo pediste? Puedes ignorar este correo. No ha cambiado nada.",
      footer: "Recibes este correo porque alguien pidió entrar en sendm8 con esta dirección.",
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
      body: "Los enlaces de confirmación duran 24 horas y solo funcionan una vez. Si ya te hemos enviado uno más reciente, usa ese. Con el próximo envío te llegará uno nuevo.",
      resendBody: "Los enlaces de confirmación duran 24 horas. Podemos enviar uno nuevo a la misma dirección.",
      resend: "Envíame un enlace nuevo",
      listBody: "Los enlaces de confirmación duran 24 horas y solo funcionan una vez. Si ya te hemos enviado uno más reciente, usa ese. Con la próxima inscripción te llegará uno nuevo.",
    },
    resend: {
      title: "Enlace nuevo enviado",
      heading: "Revisa tu bandeja de entrada.",
      body: "Hemos enviado un nuevo enlace de confirmación a la misma dirección. Dura 24 horas. Si no lo ves en unos minutos, mira en la carpeta de spam.",
      failedTitle: "Enlace no enviado",
      failedHeading: "No hemos podido enviar un enlace nuevo.",
      failedBody: "Vuelve a intentarlo mañana. O inicia sesión en sendm8 con esta dirección: el formulario pasará a tu cuenta y te llegarán los mensajes que esperan.",
      failedBodyList: "Vuelve a intentarlo mañana. O inicia sesión en sendm8 con esta dirección: la lista pasará a tu cuenta, con todas las personas inscritas.",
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
        "Inicia sesión con este correo para ver quién se ha inscrito, quitar a quien lo pida y exportar la lista en CSV para tu propia herramienta de correo. Es gratis: entra con Google, GitHub o un código que enviamos a esta dirección.",
      signIn: "Inicia sesión para ver tu lista",
    },
    declined: {
      title: "Detenido",
      heading: "Hecho. Está detenido.",
      body: (v: { email: string }) =>
        `Ese formulario ya no puede enviar nada a ${v.email} y no volveremos a escribirte sobre él. Los mensajes que esperaban se han eliminado.`,
    },
    declinedList: {
      body: (v: { email: string }) =>
        `Esa lista de inscripción está detenida: no acepta más inscripciones y no volveremos a escribir a ${v.email} sobre ella. Las inscripciones que había reunido se han eliminado.`,
      mixedBody: (v: { email: string }) =>
        `Esos formularios y listas de inscripción están detenidos y no volveremos a escribir a ${v.email} sobre ellos. Los mensajes que esperaban y las inscripciones que habían reunido las listas se han eliminado.`,
    },
    unsubscribe: {
      title: "Darse de baja",
      heading: "¿Dejar de enviar aquí los mensajes de los formularios?",
      lead: (v: { email: string }) =>
        `sendm8 dejará de enviar a ${v.email} los mensajes que reciben tus formularios. Se siguen guardando, y puedes volver a activar los correos en los ajustes del formulario cuando inicies sesión.`,
      stop: "Dejar de enviar correos",
      done: "Hecho. No más correos de mensajes.",
      doneBody: (v: { email: string }) =>
        `sendm8 ya no enviará los mensajes de los formularios a ${v.email}. Se siguen guardando: inicia sesión con esta dirección para leerlos o volver a activar los correos.`,
      stopForm: "¿Detener este formulario?",
      stopList: "¿Detener esta lista?",
    },
    unsubscribeList: {
      heading: "¿Dejar de recibir los resúmenes diarios?",
      lead: (v: { email: string }) =>
        `sendm8 dejará de enviar a ${v.email} el recuento diario de personas que se han inscrito en tu lista. Las personas pueden seguir inscribiéndose y la lista las guarda. Inicia sesión con esta dirección para volver a activar los resúmenes.`,
      done: "Hecho. No más resúmenes diarios.",
      doneBody: (v: { email: string }) =>
        `sendm8 ya no enviará resúmenes diarios a ${v.email}. Las personas pueden seguir inscribiéndose: inicia sesión con esta dirección para ver la lista o volver a activar los resúmenes.`,
    },
    verdict: {
      title: "Spam o no",
      spamHeading: "¿Marcar este mensaje como spam?",
      spamLead: (v: { form: string }) => `Pasa a la carpeta de spam de ${v.form}, y el próximo mensaje del mismo remitente a este formulario tendrá más probabilidades de acabar ahí también.`,
      spam: "Marcar como spam",
      notSpamHeading: "¿Mover este mensaje a tu bandeja de entrada?",
      notSpamLead: (v: { form: string }) => `Sale de la carpeta de spam de ${v.form}, y el próximo mensaje del mismo remitente tendrá menos probabilidades de quedar atrapado.`,
      notSpam: "No es spam",
      spamDone: "Marcado como spam.",
      spamDoneBody: (v: { form: string }) => `Ahora está en la carpeta de spam de ${v.form}.`,
      notSpamDone: "Movido a tu bandeja de entrada.",
      notSpamDoneBody: (v: { form: string }) => `Ahora está en la bandeja de entrada de ${v.form}.`,
      delivering: "Te lo estamos entregando ahora, como debería haber llegado.",
      undo: "Deshacer",
      stuckHeading: "Este mensaje no se puede mover desde aquí.",
      stuckBody: "Está retenido para revisión, o ya no está ni en la bandeja de entrada ni en spam. Inicia sesión para verlo.",
      expired: "Los enlaces para marcar un mensaje duran un mes. Inicia sesión para moverlo desde tu panel.",
      signIn: "Iniciar sesión",
    },
    formEmails: {
      title: "Correos de este formulario",
      stopHeading: (v: { form: string }) => `¿Dejar de recibir correos de ${v.form}?`,
      stopLead: (v: { form: string; email: string }) => `sendm8 dejará de enviar a ${v.email} los mensajes que recibe ${v.form}. Los mensajes se siguen guardando, tus otros formularios te siguen escribiendo y este mismo enlace vuelve a activar los correos.`,
      stop: "Dejar de recibir correos de este formulario",
      offHeading: (v: { form: string }) => `Los correos de ${v.form} están desactivados.`,
      offBody: (v: { email: string }) => `Los mensajes nuevos se siguen guardando, solo que no se envían por correo. Inicia sesión con ${v.email} para leerlos. ¿Cambiaste de idea? Vuelve a activarlos aquí cuando quieras, con este mismo enlace.`,
      resume: "Volver a activar los correos",
      onHeading: (v: { form: string }) => `Los correos de ${v.form} vuelven a estar activados.`,
      onBody: (v: { email: string }) => `Los mensajes nuevos se volverán a enviar a ${v.email}. Los que llegaron mientras estaban desactivados no se enviaron: inicia sesión con esta dirección para leerlos.`,
      signIn: "Inicia sesión para leer los mensajes",
      claimedHeading: "Este formulario ya está en una cuenta.",
      claimedBody: "Activa o desactiva sus correos en los ajustes de notificaciones del formulario cuando inicies sesión.",
      settings: "Abrir ajustes de notificaciones",
    },
    listSummaries: {
      title: "Resúmenes diarios de esta lista",
      stopHeading: (v: { list: string }) => `¿Dejar de recibir los resúmenes diarios de ${v.list}?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 dejará de enviar a ${v.email} el recuento diario de personas que se han inscrito en ${v.list}. Las personas pueden seguir inscribiéndose y la lista las guarda, y este mismo enlace vuelve a activar los resúmenes.`,
      stop: "Dejar de recibir estos resúmenes",
      offHeading: (v: { list: string }) => `Los resúmenes diarios de ${v.list} están desactivados.`,
      offBody: (v: { email: string }) =>
        `Las personas pueden seguir inscribiéndose y la lista las guarda. Inicia sesión con ${v.email} para ver quién se ha inscrito. ¿Cambiaste de idea? Vuelve a activar los resúmenes aquí cuando quieras, con este mismo enlace.`,
      resume: "Volver a activar los resúmenes",
      onHeading: (v: { list: string }) => `Los resúmenes diarios de ${v.list} vuelven a estar activados.`,
      onBody: (v: { email: string }) => `${v.email} volverá a recibir un resumen los días en que alguien se inscriba.`,
      claimedHeading: "Esta lista ya está en una cuenta.",
      claimedBody: "Activa o desactiva su resumen diario en los ajustes de la lista cuando inicies sesión.",
      dashboard: "Abrir tu panel",
    },
    confirmed: {
      title: "Confirmado",
      heading: "Listo. El correo va en camino.",
      body: (v: { email: string }) => `A partir de ahora los envíos llegarán a ${v.email}, empezando por los que estaban esperando.`,
      pitch:
        "Inicia sesión con este correo y el formulario pasará a una cuenta: todos los mensajes en un solo sitio, una carpeta de spam que puedes revisar y avisos en Discord, Slack o Telegram si los quieres. Es gratis: entra con Google, GitHub o un código que enviamos a esta dirección.",
      signIn: "Inicia sesión para ver tus mensajes",
    },
    goLive: {
      heading: "Solo falta una cosa: tu sitio web",
      body: "Todavía no hemos recibido ningún mensaje desde tu sitio web. Si el formulario ya está en él, envíate un mensaje desde el sitio publicado para comprobarlo. Si no, dale este texto a tu herramienta de IA o a quien haga tu sitio:",
      html: "O añade el formulario tú mismo con HTML",
    },
    openDashboard: {
      button: "Abrir tu panel",
      note: (v: { email: string; minutes: number }) => `Te inicia sesión como ${v.email}, sin contraseña. El botón funciona durante ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minutos` })}.`,
      pitch: "Tu formulario también incluye un panel gratuito: todos los mensajes en un solo sitio, una carpeta de spam que puedes revisar y, si quieres, avisos en Discord, Slack o Telegram.",
      listPitch: "Tu lista también incluye un panel gratuito: mira quién se ha apuntado, quita a quien lo pida y exporta la lista como CSV para tu propia herramienta de correo.",
      signedInOther: (v: { email: string; current: string }) =>
        `Has iniciado sesión como ${v.current}. Para traer los formularios y listas de ${v.email} a esa cuenta, añádela en Ajustes → Direcciones de correo.`,
      attached: (v: { email: string }) => `${v.email} forma parte de una cuenta de sendm8. Entra en esa cuenta como lo haces siempre.`,
      title: "Iniciar sesión",
      expiredHeading: "Ese botón ha caducado.",
      expiredBody: "Funciona una vez, durante unos minutos después de confirmar. Inicia sesión de otra forma: con GitHub, Google o un código que te enviamos por correo.",
      attachedHeading: "Entra como lo haces siempre.",
      signedInHeading: "Has iniciado sesión en otra cuenta.",
      signIn: "Iniciar sesión",
    },
    heardFrom: {
      title: "¿Cómo conociste sendm8?",
      oneTap: "Opcional, con un toque.",
      choices: {
        search: "Buscador",
        ai_tool: "Una herramienta de IA (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Redes sociales",
        friend: "Un amigo o colega",
        article: "Un artículo o entrada de blog",
        other: "Otra cosa",
      },
      thanks: "Gracias, nos ayuda mucho.",
      whichOne: "¿Cuál?",
      optional: "(opcional)",
      orTypeAnother: "O escribe otro",
      anythingToAdd: "¿Algo que añadir?",
      placeholderFriend: "¿A quién le damos las gracias?",
      placeholderAi: "¿Cuál?",
      placeholderOther: "¿Qué sitio, artículo o persona?",
      save: "Guardar",
      saved: "Guardado",
      expiredHeading: "Esta pregunta ya se cerró.",
      expiredBody: "Está abierta unos minutos después de confirmar y admite una sola respuesta. Lo que confirmaste funciona de todos modos.",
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
      listTitle: "Inscripción no enviada",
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
    domain_bouncing: "Nuestros correos al dominio de esta dirección están rebotando hoy, así que los nuevos endpoints de correo en él están en pausa hasta la medianoche UTC y este mensaje no se ha enviado. Comprueba que la dirección sea correcta o inténtalo de nuevo mañana.",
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

  visitorList: {
    rate_limited: "Más despacio. Demasiadas inscripciones; inténtalo de nuevo en un minuto.",
    origin_not_allowed: "Esta lista no acepta inscripciones desde este sitio web.",
    blocked: "Esta inscripción se ha bloqueado.",
    site_blocked: "Se han bloqueado las inscripciones desde este sitio web.",
    tor_not_allowed: "Esta lista no acepta inscripciones hechas a través de Tor. Vuelve a intentarlo sin Tor.",
    new_endpoints_paused: "Las listas nuevas están en pausa por ahora, así que tu inscripción no se ha guardado. Inténtalo de nuevo más tarde.",
    domain_bouncing: "Nuestros correos al dominio del dueño de esta lista están rebotando hoy, así que las listas nuevas en él están en pausa hasta la medianoche UTC y tu inscripción no se ha guardado. Inténtalo de nuevo mañana.",
    too_many_new_forms:
      "Hay demasiados formularios y listas nuevos ahora mismo, así que esta lista nueva todavía no puede empezar y tu inscripción no se ha guardado. Inténtalo de nuevo mañana.",
    new_forms_paused:
      "En la última hora se crearon demasiados formularios y listas nuevos en sendm8, así que la creación está en pausa y tu inscripción no se ha guardado. Vuelve a intentarlo dentro de una hora o inicia sesión en sendm8 para crear una lista ahora.",
    unconfirmed_forms_waiting:
      "Esta dirección de correo ya tiene formularios o listas nuevos pendientes de confirmar. Confírmalos con los enlaces de los correos que le enviamos (revisa el spam) o inicia sesión en sendm8 con esta dirección, y vuelve a intentarlo.",
    inbox_declined:
      "El titular de esta dirección de correo nos ha pedido que no guardemos listas de inscripción para ella. Si eres tú, inicia sesión en sendm8 con esta dirección para configurar una lista.",
    payload_too_large: (v: { size: string }) => `Las inscripciones no pueden superar ${v.size}.`,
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
    pendingHeading: "Tu mensaje está guardado.",
    pending:
      "Este formulario es nuevo, así que tu mensaje se entregará en cuanto quien gestiona el sitio confirme su dirección de correo.",
    ownerSent: "¿Es tuyo este formulario? Te hemos enviado un enlace por correo para confirmarlo. Mira en tu bandeja de entrada y en la carpeta de spam.",
    ownerSending: "¿Es tuyo este formulario? Te estamos enviando un enlace por correo para confirmarlo. Mira en tu bandeja de entrada y en la carpeta de spam.",
    listSent: "Inscripción hecha",
    listHeading: "Ya estás en la lista.",
    listBody: "Gracias por inscribirte.",
    listBodyNamed: "Gracias por inscribirte en la lista de {name}.",
    listPosition: "Tienes el número {n}.",
    listOwnerSent: "¿Es tuya esta lista? Te hemos enviado un enlace por correo para confirmarla. Mira en tu bandeja de entrada y en la carpeta de spam.",
    listOwnerSending: "¿Es tuya esta lista? Te estamos enviando un enlace por correo para confirmarla. Mira en tu bandeja de entrada y en la carpeta de spam.",
    back: "Volver",
    backTo: "Volver a {host}",
    received: "Recibido: {time}",
    justNow: "ahora mismo",
    ref: "Ref.",
    poweredBy: "Funciona con {sendm8}",
    report: "Denunciar abuso",
  },
};
