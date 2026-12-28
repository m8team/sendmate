import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("fr");
const messages = (n: number) => pl(n, { one: `${n} message`, other: `${n} messages` });
const waiting = (n: number) => pl(n, { one: `${messages(n)} est en attente`, other: `${messages(n)} sont en attente` });
const receiveThem = (n: number) => pl(n, { one: "Confirmez pour le recevoir.", other: "Confirmez pour les recevoir." });
const newMessages = (n: number) => pl(n, { one: `${n} nouveau message`, other: `${n} nouveaux messages` });
const signedUp = (n: number) => pl(n, { one: `${n} personne s’est inscrite`, other: `${n} personnes se sont inscrites` });
const newSignUps = (n: number) => pl(n, { one: `${n} nouvelle inscription`, other: `${n} nouvelles inscriptions` });
const signUps = (n: number) => pl(n, { one: `${n} inscription`, other: `${n} inscriptions` });

export const fr: Messages = {
  languageName: "Français",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Modifier",
    notification: {
      subject: (v: { form: string }) => `Nouveau message\u{202f}: ${v.form}`,
      testPrefix: "[Test]",
      testTag: "Test",
      preheader: (v: { form: string }) => `${v.form} a reçu un nouveau message.`,
      heading: (v: { form: string }) => `Du courrier pour ${v.form}.`,
      newMessage: (v: { site: string | null }) => (v.site ? `Nouveau message du formulaire de ${v.site}` : "Nouveau message de votre formulaire"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, depuis ${v.site}` : v.when),
      message: "Message",
      leftBlank: "Non renseigné",
      noFields: "Aucun champ n’a été envoyé.",
      attachments: "Pièces jointes",
      attachmentsNote: "Les liens de téléchargement expirent au bout d’une semaine. Les fichiers restent dans votre tableau de bord.",
      claim: (v: { email: string }) =>
        `Ce formulaire n’est encore rattaché à aucun compte. Connectez-vous avec ${v.email} et il y sera transféré, avec tous ses messages conservés, un dossier spam et, si vous le souhaitez, des alertes sur Discord ou Slack. C’est gratuit.`,
      signIn: "Se connecter à sendm8",
      reply: (v: { email: string }) => `Répondez à cet e-mail pour écrire à ${v.email}.`,
      open: "Ouvrir dans sendm8",
      settings: "Paramètres de notification",
      report: "Signaler un abus",
      markSpam: "Marquer comme spam",
      stopForm: "Arrêter les e-mails de ce formulaire",
      inviteHeading: "On dirait que des visiteurs ont trouvé votre formulaire.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `Connectez-vous gratuitement avec ${v.email} (une minute, avec Google, GitHub ou un code par e-mail) et le formulaire rejoint un compte\u{202f}: ${v.accountLimit} messages par mois au lieu de ${v.limit}, une boîte de réception avec recherche et export CSV, un dossier spam que vous pouvez consulter, et des webhooks ou des alertes sur Discord, Slack ou Telegram.`,
    },
    confirm: {
      subject: (v: { site: string | null }) =>
        v.site ? `Confirmez la réception des messages du formulaire sur ${v.site}` : "Confirmez la réception des messages d’un formulaire",
      preheader: (v: { waiting: number }) =>
        pl(v.waiting, {
          one: `${messages(v.waiting)} vous attend. Confirmez pour le recevoir.`,
          other: `${messages(v.waiting)} vous attendent. Confirmez pour les recevoir.`,
        }),
      tag: "En attente",
      heading: "Du courrier vous attend.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un formulaire${v.site ? ` sur ${v.site}` : ""} est configuré pour envoyer ses messages à ${v.email} via sendm8. ${waiting(v.waiting)}.`,
      scriptedHeading: "Un formulaire a été configuré pour vous.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un assistant IA ou un script d’installation vient de configurer pour vous un formulaire${v.site ? ` sur ${v.site}` : ""} et a envoyé un message de test. Ce formulaire utilise sendm8, qui vous transmet par e-mail ce que les visiteurs y envoient. Confirmez, et les messages de votre site arriveront à ${v.email}.`,
      claimedSite: (v: { site: string }) => `La personne qui l’a configuré indique que le formulaire est destiné à ${v.site}. Nous ne l’avons pas vérifié.`,
      button: "Confirmer et recevoir",
      notMe: "Ce n’est pas moi",
      notExpecting: (v: { notMe: string }) =>
        `Vous n’attendiez pas cet e-mail\u{202f}? Ouvrez le lien et choisissez «\u{202f}${v.notMe}\u{202f}». Nous arrêterons le formulaire et ne vous écrirons plus jamais à son sujet.`,
      tip: (v: { endpoint: string }) =>
        `Astuce\u{202f}: pour que votre adresse n’apparaisse pas dans le code source de votre page, utilisez plutôt ${v.endpoint} comme action du formulaire.`,
      footer: "Vous recevez cet e-mail une seule fois, parce qu’un message envoyé via un formulaire désignait cette adresse. Le lien expire dans 24 heures.",
      linkLabel: "Confirmer (ou indiquer que ce n’est pas vous)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `Confirmez votre liste d’inscription sur ${v.site}` : "Confirmez votre liste d’inscription"),
      preheader: (v: { waiting: number }) => `${signedUp(v.waiting)} jusqu’ici. Confirmez que cette liste est bien la vôtre.`,
      tag: "En attente",
      heading: "Des gens s’inscrivent sur votre liste.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un formulaire d’inscription${v.site ? ` sur ${v.site}` : ""} conserve sa liste chez sendm8, pour ${v.email}. ${signedUp(v.waiting)} jusqu’ici.`,
      scriptedHeading: "Une liste d’inscription a été configurée pour vous.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Un assistant IA ou un script d’installation a configuré pour vous une liste d’inscription${v.site ? ` sur ${v.site}` : ""}, comme une liste d’attente ou un champ d’inscription à une newsletter, et y a inscrit une adresse de test. sendm8 conserve la liste pour ${v.email}, afin que vous puissiez l’exporter.`,
      claimedSite: (v: { site: string }) => `La personne qui l’a configurée indique que la liste est destinée à ${v.site}. Nous ne l’avons pas vérifié.`,
      button: "Confirmer la liste",
      notExpecting: (v: { notMe: string }) =>
        `Vous n’attendiez pas cet e-mail ? Ouvrez le lien et choisissez « ${v.notMe} ». Nous arrêterons la liste, supprimerons ses inscriptions et ne vous écrirons plus jamais à son sujet.`,
      noEmail:
        "sendm8 n’envoie jamais d’e-mail aux personnes inscrites sur votre liste. Connectez-vous avec cette adresse pour voir qui s’est inscrit et exporter la liste vers votre propre outil d’e-mailing.",
      footer: "Vous recevez cet e-mail une seule fois, parce qu’un formulaire d’inscription a désigné cette adresse comme propriétaire de la liste. Le lien expire dans 24 heures.",
    },
    listSummary: {
      subject: (v: { total: number }) => `Vos listes sendm8 : ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} au cours des dernières 24 heures.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "Voici comment vos listes ont grandi au cours des dernières 24 heures.",
      growth: (v: { added: string; total: string }) => `nouvelles : ${v.added}, total : ${v.total}`,
      open: "Ouvrir vos listes",
      unclaimed: (v: { email: string }) => `Connectez-vous avec ${v.email} pour voir qui s’est inscrit et exporter la liste. C’est gratuit.`,
      signIn: "Se connecter pour voir votre liste",
      noEmail: "sendm8 n’envoie jamais d’e-mail aux personnes inscrites sur votre liste : exportez-la et écrivez-leur depuis votre propre outil d’e-mailing.",
      footer: "Un e-mail par jour, et seulement les jours où quelqu’un s’inscrit.",
      stop: "Arrêter ces récapitulatifs",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Toujours en attente\u{202f}: ${messages(v.waiting)}${v.site ? ` sur ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. ${receiveThem(v.waiting)} C’est le seul rappel.`,
      tag: "Rappel",
      heading: "Le courrier de votre formulaire s’accumule.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Le ${v.date}, nous avons demandé si ${v.email} devait recevoir les messages d’un formulaire${v.site ? ` sur ${v.site}` : ""}. Nous n’avons pas eu de réponse, et ${waiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) =>
        `Ce formulaire n’est pas à vous\u{202f}? Ouvrez le lien et choisissez «\u{202f}${v.notMe}\u{202f}»\u{202f}: il sera arrêté définitivement.`,
      footer: "C’est le seul rappel que nous enverrons pour ce formulaire. Le lien expire dans 24 heures.",
    },
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Toujours en attente\u{202f}: ${signUps(v.waiting)}${v.site ? ` sur ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${signedUp(v.waiting)} jusqu’ici. Confirmez que cette liste est bien la vôtre. C’est le seul rappel.`,
      tag: "Rappel",
      heading: "Votre liste vous attend toujours.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Le ${v.date}, nous avons demandé si une liste d’inscription${v.site ? ` sur ${v.site}` : ""} appartenait à ${v.email}. Nous n’avons pas eu de réponse, et ${signedUp(v.waiting)} jusqu’ici.`,
      cap: (v: { limit: string }) =>
        `Tant que vous ne l’avez pas confirmée, la liste accueille au plus ${v.limit} personnes. Au-delà, les personnes qui s’inscrivent sont invitées à réessayer plus tard.`,
      notYours: (v: { notMe: string }) =>
        `Cette liste n’est pas à vous\u{202f}? Ouvrez le lien et choisissez «\u{202f}${v.notMe}\u{202f}». Nous arrêterons la liste et supprimerons ses inscriptions.`,
      footer: "C’est le seul rappel que nous enverrons pour cette liste. Le lien expire dans 24 heures.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Votre formulaire${v.site ? ` sur ${v.site}` : ""} a atteint sa limite mensuelle`
          : `Votre formulaire${v.site ? ` sur ${v.site}` : ""} a utilisé ${v.used} messages gratuits sur ${v.limit}`,
      preheader: (v: { full: boolean }) =>
        v.full
          ? "Les nouveaux messages sont refusés. Connectez-vous pour relever la limite."
          : "Connectez-vous pour relever la limite avant qu’elle ne soit atteinte.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Limite atteinte" : `${v.used} sur ${v.limit} utilisés`),
      heading: (v: { full: boolean }) => (v.full ? "Votre formulaire a atteint sa limite mensuelle." : "Votre formulaire a du succès."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Votre formulaire sendm8${v.site ? ` sur ${v.site}` : ""} a utilisé ses ${v.limit} messages gratuits du mois\u{202f}: les nouveaux messages sont donc refusés jusqu’au 1er du mois prochain, ou jusqu’à ce que vous vous connectiez.`
          : `Votre formulaire sendm8${v.site ? ` sur ${v.site}` : ""} a utilisé ${v.used} des ${v.limit} messages gratuits auxquels un formulaire sans compte a droit chaque mois. Une fois ce seuil atteint, les nouveaux messages sont refusés.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `La connexion avec ${v.email} est gratuite, prend une minute (Google, GitHub ou un code par e-mail) et relève la limite à ${v.accountLimit} messages par mois. Votre formulaire rejoint un tableau de bord avec tous ses messages, la recherche et l’export CSV, et peut aussi publier sur Discord, Slack, Telegram ou un webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        `${pl(v.perDay, {
          one: `Sans compte, seul ${v.perDay} e-mail instantané part chaque jour.`,
          other: `Sans compte, seuls ${v.perDay} e-mails instantanés partent chaque jour.`,
        })} Les autres arrivent regroupés dans un récapitulatif à ${v.hour}.`,
      button: "Se connecter et relever la limite",
      otherAddress:
        "Impossible de vous connecter avec cette adresse\u{202f}? Connectez-vous avec n’importe quel compte, puis ajoutez-la dans «\u{202f}Paramètres → Adresses e-mail\u{202f}». Dès qu’elle est vérifiée, le formulaire rejoint votre compte.",
      footer: "Nous envoyons cet e-mail au plus deux fois par formulaire et par mois\u{202f}: une fois à l’approche de la limite, une fois quand elle est atteinte.",
    },
    spam: {
      subject: (v: { total: number }) =>
        pl(v.total, {
          one: `${messages(v.total)} a atterri dans votre dossier spam`,
          other: `${messages(v.total)} ont atterri dans votre dossier spam`,
        }),
      headline: (v: { total: number }) =>
        pl(v.total, {
          one: `${messages(v.total)} est parti en spam cette semaine.`,
          other: `${messages(v.total)} sont partis en spam cette semaine.`,
        }),
      keptOut: (v: { total: number }) =>
        pl(v.total, {
          one: "Nous l’avons tenu à l’écart de votre boîte de réception.",
          other: "Nous les avons tenus à l’écart de votre boîte de réception.",
        }),
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? pl(v.total, {
              one: "Le verdict semblait évident, mais les filtres peuvent se tromper.",
              other: "Le verdict semblait évident à chaque fois, mais les filtres peuvent se tromper.",
            })
          : v.borderline === 1
            ? pl(v.total, {
                one: "C’était un cas limite\u{202f}: mieux vaut y jeter un œil.",
                other: "L’un d’eux était un cas limite\u{202f}: mieux vaut y jeter un œil.",
              })
            : `${v.borderline} étaient des cas limites\u{202f}: mieux vaut y jeter un œil.`,
      inSpam: (v: { n: number }) => `${v.n} en spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: `${v.n} cas limite`, other: `${v.n} cas limites` }),
      reviewFolder: "Voir le dossier spam de ce formulaire",
      reviewButton: "Voir les spams",
      unclaimed: (v: { total: number }) =>
        pl(v.total, {
          one: "Connectez-vous avec cette adresse e-mail pour le voir et, s’il est légitime, le remettre dans votre boîte de réception.",
          other: "Connectez-vous avec cette adresse e-mail pour les voir et remettre les messages légitimes dans votre boîte de réception.",
        }),
      signInButton: "Se connecter pour vérifier",
      footer: (v: { days: number }) =>
        `Vous recevez cet e-mail au plus une fois par semaine, et seulement quand quelque chose atterrit en spam. Les spams sont conservés ${pl(v.days, { one: `${v.days} jour`, other: `${v.days} jours` })}, puis supprimés.`,
      notSpam: "Pas du spam",
      notSpamHint: "Les cas les plus serrés sont listés ci-dessous. Un vrai message parmi eux\u{202f}? Son lien «\u{202f}Pas du spam\u{202f}» le remet dans votre boîte de réception et vous le transmet.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} approche de sa limite mensuelle`,
      preheader: "À la limite, les nouveaux envois sont refusés jusqu’au 1er du mois.",
      tag: "Presque à la limite",
      heading: "Un formulaire approche de sa limite mensuelle.",
      lead: (v: { limit: string }) => `Chaque formulaire accepte ${v.limit} envois par mois civil (UTC). Ce mois-ci, pour l’instant\u{202f}:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}\u{202f}: ${v.used} sur ${v.limit}`,
      atCap: "À la limite, les nouveaux envois sont refusés, pas mis en attente\u{202f}: les visiteurs voient une erreur indiquant que le formulaire a atteint sa limite mensuelle. Le compteur repart à zéro le 1er.",
      fix: "Le spam compte aussi. Si un robot remplit un formulaire, son dossier spam le montrera, et un champ pot de miel, un captcha ou une liste de sites autorisés dans les réglages du formulaire l’arrêteront. Si les messages sont réels et qu’il vous en faut plus, sendm8 peut être auto-hébergé sans limite.",
      button: "Voir son dossier spam",
      footer: "Nous envoyons ce message au plus une fois par mois.",
    },
    needMore: {
      ask: "Besoin de plus\u{202f}?",
      tell: "Dites-nous quelles options vous voudriez, et si vous paieriez environ 12 $ par mois",
      subject: "Besoin de plus avec sendm8",
      need: "Lesquelles voudriez-vous\u{202f}: des réponses automatiques à vos visiteurs, la marque sendm8 retirée ou des limites plus élevées\u{202f}? Aucune n’existe pour l’instant, et tout ce qui est gratuit aujourd’hui le reste.",
      pay: "Paieriez-vous environ 12 $ par mois pour cela\u{202f}?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `Votre stockage de fichiers sendm8\u{202f}: ${v.used} sur ${v.limit} utilisés`,
      tag: "Stockage",
      heading: "Votre stockage de fichiers se remplit.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `Les fichiers envoyés via vos formulaires occupent ${v.used} des ${v.limit} de votre compte.`
          : `Les fichiers envoyés via votre formulaire occupent ${v.used} des ${v.limit} dont dispose un formulaire sans compte.`,
      atCap: "Une fois plein, les messages continuent d’arriver, mais les fichiers joints ne sont pas conservés.",
      fixAccount: "Supprimer les messages dont vous n’avez plus besoin supprime aussi leurs fichiers et libère la place.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Connectez-vous gratuitement avec ${v.email}, et les nouveaux fichiers compteront dans les ${v.accountLimit} d’un compte. Vous pourrez aussi y supprimer d’anciens messages, ce qui libère la place de leurs fichiers.`,
      buttonAccount: "Ouvrir vos formulaires",
      buttonUnclaimed: "Se connecter",
      footer: "Nous envoyons ce message au plus une fois par mois, tant que le stockage est plein à plus de 80\u{202f}%.",
    },
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `La liste ${v.list} est complète` : `La liste ${v.list} est presque complète`),
      preheader: (v: { full: boolean }): string =>
        v.full ? "Les nouvelles inscriptions sont refusées." : "Une fois la liste complète, les nouvelles inscriptions seront refusées.",
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Complète" : `${v.count} sur ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "Votre liste est complète." : "Votre liste est presque complète."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `La liste ${v.list} compte ${v.limit} personnes, le maximum qu’elle peut accueillir. Les nouvelles inscriptions sont refusées\u{202f}: les personnes qui essaient de s’inscrire voient un message indiquant que la liste est complète.`
          : `La liste ${v.list} compte ${v.count} personnes et peut en accueillir ${v.limit}. Au-delà, les nouvelles inscriptions seront refusées\u{202f}: les personnes qui essaieront de s’inscrire verront un message indiquant que la liste est complète.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Connectez-vous gratuitement avec ${v.email}, et la liste rejoint un compte, où elle peut accueillir ${v.accountLimit} personnes. Vous pourrez y voir qui s’est inscrit et exporter la liste.`,
      fixAccount:
        "Exportez la liste et retirez-en les personnes qui n’ont plus besoin d’y figurer, ou transférez-la vers votre propre outil d’e-mailing. S’il vous faut une liste plus grande, sendm8 peut être auto-hébergé sans limite.",
      buttonUnclaimed: "Se connecter et relever la limite",
      buttonAccount: "Ouvrir votre liste",
      footer: "Nous envoyons cet e-mail au plus deux fois par liste et par mois\u{202f}: une fois quand elle est presque complète, une fois quand elle est complète.",
    },
    digest: {
      subject: (v: { total: number }) => `Votre récapitulatif sendm8\u{202f}: ${newMessages(v.total)}`,
      preheader: (v: { total: number }) => `${newMessages(v.total)} aujourd’hui.`,
      heading: (v: { total: number }) => `${newMessages(v.total)}.`,
      intro: "Voici ce qui est arrivé depuis votre dernier récapitulatif.",
      more: (v: { n: number }) =>
        pl(v.n, { one: `…et ${v.n} autre dans votre tableau de bord.`, other: `…et ${v.n} autres dans votre tableau de bord.` }),
      noFields: "(aucun champ)",
      footer: "Vous les voulez en temps réel\u{202f}? Ajoutez votre propre clé Resend pour des e-mails instantanés illimités.",
      settings: "Paramètres e-mail",
      instantCap: (v: { perDay: number }) =>
        `Pourquoi un récapitulatif\u{202f}? Vous avez atteint ${v.perDay} e-mails instantanés en une journée, la limite quotidienne de l’expéditeur partagé de sendm8, alors les autres ont attendu cet e-mail.`,
      instantCapFix: "Votre propre clé Resend lève la limite (dans «\u{202f}Email & BYOK\u{202f}» du tableau de bord). Discord, Slack, Telegram et les webhooks ne sont jamais limités.",
      instantCapFixUnclaimed: "Connectez-vous gratuitement pour ajouter votre propre clé Resend, qui lève la limite, ou pour recevoir chaque message dans Discord, Slack, Telegram ou par webhook, jamais limités.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} est votre code de connexion sendm8`,
      preheader: (v: { minutes: number }) => `Saisissez-le sur la page de connexion. Il sert une fois, pendant ${pl(v.minutes, { one: "1 minute", other: `${v.minutes} minutes` })}.`,
      heading: "Votre code de connexion",
      lead: (v: { email: string }) => `Saisissez ce code sur la page de connexion de sendm8 pour vous connecter en tant que ${v.email}.`,
      codeLabel: "Code de connexion",
      expires: (v: { minutes: number }) => `Il sert une fois, pendant ${pl(v.minutes, { one: "1 minute", other: `${v.minutes} minutes` })}.`,
      notYou: "Vous ne l’avez pas demandé\u{202f}? Ignorez cet e-mail. Personne ne peut se connecter sans le code, et il expire tout seul.",
      footer: "Vous recevez cet e-mail parce que quelqu’un a demandé à se connecter à sendm8 avec cette adresse.",
    },
    signInAttached: {
      subject: "Se connecter à sendm8",
      preheader: "Cette adresse fait partie d’un compte sendm8, elle ne reçoit donc pas de code de connexion.",
      heading: "Connectez-vous comme d’habitude.",
      lead: (v: { email: string }) => `Quelqu’un a demandé un code de connexion sendm8 pour ${v.email}. Cette adresse est rattachée à un compte sendm8, nous ne lui envoyons donc pas de code.`,
      fix: "Connectez-vous à ce compte comme d’habitude. Ses formulaires s’y trouvent.",
      button: "Aller à la connexion",
      notYou: "Vous ne l’avez pas demandé\u{202f}? Ignorez cet e-mail. Rien n’a changé.",
      footer: "Vous recevez cet e-mail parce que quelqu’un a demandé à se connecter à sendm8 avec cette adresse.",
    },
  },

  page: {
    languagePage: {
      title: "Langue des e-mails",
      heading: "Dans quelle langue vous écrire\u{202f}?",
      lead: (v: { email: string }) => `Choisissez la langue des e-mails que sendm8 envoie à ${v.email} pour les formulaires qui ne sont pas encore dans un compte.`,
      saved: "C’est enregistré. Nous vous écrirons désormais dans cette langue.",
      none: "Rien à modifier ici\u{202f}: les formulaires de cette adresse sont désormais dans un compte, et les e-mails des comptes sont pour l’instant en anglais.",
    },
    poweredBy: (v: { sendm8: string }) => `Propulsé par ${v.sendm8}`,
    language: "Langue",
    back: (v: { host: string }) => `Retour à ${v.host}`,
    goBack: "Retour",
    expired: {
      title: "Lien expiré",
      heading: "Ce lien a fait son temps.",
      body: "Les liens de confirmation sont valables 24 heures et ne servent qu’une fois. Si nous vous en avons envoyé un plus récent, utilisez celui-là. Un nouveau lien sera envoyé avec le prochain message.",
      resendBody: "Les liens de confirmation sont valables 24 heures. Nous pouvons en envoyer un nouveau à la même adresse.",
      resend: "M’envoyer un nouveau lien",
      listBody: "Les liens de confirmation sont valables 24 heures et ne servent qu’une fois. Si nous vous en avons envoyé un plus récent, utilisez celui-là. Un nouveau lien sera envoyé avec la prochaine inscription.",
    },
    resend: {
      title: "Nouveau lien envoyé",
      heading: "Consultez votre boîte de réception.",
      body: "Nous avons envoyé un nouveau lien de confirmation à la même adresse. Il est valable 24 heures. S’il n’est pas arrivé d’ici quelques minutes, regardez dans les spams.",
      failedTitle: "Lien non envoyé",
      failedHeading: "Impossible d’envoyer un nouveau lien.",
      failedBody: "Réessayez demain. Ou connectez-vous à sendm8 avec cette adresse : le formulaire passe dans votre compte et les messages en attente vous parviennent.",
      failedBodyList: "Réessayez demain. Ou connectez-vous à sendm8 avec cette adresse\u{202f}: la liste passe dans votre compte, avec toutes les personnes inscrites.",
    },
    confirm: {
      title: "Confirmer la réception des messages",
      heading: "Vous transmettre ces messages\u{202f}?",
      lead: (v: { email: string }) => `Un formulaire de site web souhaite envoyer ses messages à ${v.email}.`,
      yes: "Oui, les recevoir",
      no: "Ce n’est pas moi, tout arrêter",
    },
    confirmList: {
      title: "Confirmez votre liste d’inscription",
      heading: "Cette liste est-elle à vous ?",
      lead: (v: { email: string }) => `Le formulaire d’inscription d’un site web conserve sa liste d’inscrits pour ${v.email}.`,
      yes: "Oui, c’est la mienne",
    },
    confirmedList: {
      heading: "C’est réglé. Votre liste est en ligne.",
      body: (v: { email: string }) =>
        `La liste appartient désormais à ${v.email}. Vous recevrez un court récapitulatif les jours où des personnes s’inscrivent. sendm8 n’envoie jamais d’e-mail aux personnes qui y figurent.`,
      pitch:
        "Connectez-vous avec cette adresse e-mail pour voir qui s’est inscrit, retirer quiconque le demande et exporter la liste en CSV pour votre propre outil d’e-mailing. C’est gratuit\u{202f}: connectez-vous avec Google, GitHub ou un code envoyé à cette adresse.",
      signIn: "Se connecter pour voir votre liste",
    },
    declined: {
      title: "Arrêté",
      heading: "C’est fait. Le formulaire est arrêté.",
      body: (v: { email: string }) =>
        `Ce formulaire ne peut plus rien envoyer à ${v.email} et nous ne vous écrirons plus à son sujet. Les messages en attente ont été supprimés.`,
    },
    declinedList: {
      body: (v: { email: string }) =>
        `Cette liste d’inscription est arrêtée\u{202f}: elle n’accepte plus d’inscriptions et nous n’écrirons plus à ${v.email} à son sujet. Les inscriptions qu’elle avait recueillies ont été supprimées.`,
      mixedBody: (v: { email: string }) =>
        `Ces formulaires et listes d’inscription sont arrêtés et nous n’écrirons plus à ${v.email} à leur sujet. Les messages en attente et les inscriptions recueillies par les listes ont été supprimés.`,
    },
    unsubscribe: {
      title: "Se désabonner",
      heading: "Ne plus envoyer les messages des formulaires à cette adresse\u{202f}?",
      lead: (v: { email: string }) =>
        `sendm8 n’enverra plus à ${v.email} les messages que reçoivent vos formulaires. Ils restent conservés, et vous pourrez réactiver ces e-mails dans les réglages du formulaire une fois connecté.`,
      stop: "Arrêter les e-mails",
      done: "C’est fait. Plus d’e-mails pour les messages.",
      doneBody: (v: { email: string }) =>
        `sendm8 n’enverra plus les messages des formulaires à ${v.email}. Ils restent conservés\u{202f}: connectez-vous avec cette adresse pour les lire ou réactiver les e-mails.`,
      stopForm: "Arrêter ce formulaire\u{202f}?",
      stopList: "Arrêter cette liste\u{202f}?",
    },
    unsubscribeList: {
      heading: "Arrêter les récapitulatifs quotidiens\u{202f}?",
      lead: (v: { email: string }) =>
        `sendm8 n’enverra plus à ${v.email} le nombre quotidien de personnes inscrites sur votre liste. Les gens peuvent toujours s’inscrire et la liste les conserve. Connectez-vous avec cette adresse pour réactiver les récapitulatifs.`,
      done: "C’est fait. Plus de récapitulatifs quotidiens.",
      doneBody: (v: { email: string }) =>
        `sendm8 n’enverra plus de récapitulatifs quotidiens à ${v.email}. Les gens peuvent toujours s’inscrire\u{202f}: connectez-vous avec cette adresse pour voir la liste ou réactiver les récapitulatifs.`,
    },
    verdict: {
      title: "Spam ou pas",
      spamHeading: "Marquer ce message comme spam\u{202f}?",
      spamLead: (v: { form: string }) => `Il passe dans le dossier spam de ${v.form}, et le prochain message du même expéditeur à ce formulaire a plus de chances d’y atterrir aussi.`,
      spam: "Marquer comme spam",
      notSpamHeading: "Déplacer ce message dans votre boîte de réception\u{202f}?",
      notSpamLead: (v: { form: string }) => `Il sort du dossier spam de ${v.form}, et le prochain message du même expéditeur a moins de chances d’être intercepté.`,
      notSpam: "Pas du spam",
      spamDone: "Marqué comme spam.",
      spamDoneBody: (v: { form: string }) => `Il est maintenant dans le dossier spam de ${v.form}.`,
      notSpamDone: "Déplacé dans votre boîte de réception.",
      notSpamDoneBody: (v: { form: string }) => `Il est maintenant dans la boîte de réception de ${v.form}.`,
      delivering: "Il vous est envoyé maintenant, comme il aurait dû l’être.",
      undo: "Annuler",
      stuckHeading: "Ce message ne peut pas être déplacé d’ici.",
      stuckBody: "Il est en attente de vérification, ou il n’est plus ni dans la boîte de réception ni dans les spams. Connectez-vous pour le voir.",
      expired: "Les liens pour marquer un message sont valables un mois. Connectez-vous pour le déplacer depuis votre tableau de bord.",
      signIn: "Se connecter",
    },
    formEmails: {
      title: "E-mails de ce formulaire",
      stopHeading: (v: { form: string }) => `Arrêter les e-mails de ${v.form}\u{202f}?`,
      stopLead: (v: { form: string; email: string }) => `sendm8 n’enverra plus à ${v.email} les messages que reçoit ${v.form}. Les messages restent conservés, vos autres formulaires continuent de vous écrire, et ce même lien réactive les e-mails.`,
      stop: "Arrêter les e-mails de ce formulaire",
      offHeading: (v: { form: string }) => `Les e-mails de ${v.form} sont coupés.`,
      offBody: (v: { email: string }) => `Les nouveaux messages restent conservés, ils ne sont simplement plus envoyés par e-mail. Connectez-vous avec ${v.email} pour les lire. Vous avez changé d’avis\u{202f}? Réactivez-les ici, à tout moment, avec ce même lien.`,
      resume: "Réactiver les e-mails",
      onHeading: (v: { form: string }) => `Les e-mails de ${v.form} sont réactivés.`,
      onBody: (v: { email: string }) => `Les nouveaux messages seront de nouveau envoyés à ${v.email}. Ceux arrivés pendant la coupure n’ont pas été envoyés\u{202f}: connectez-vous avec cette adresse pour les lire.`,
      signIn: "Se connecter pour lire les messages",
      claimedHeading: "Ce formulaire fait maintenant partie d’un compte.",
      claimedBody: "Activez ou coupez ses e-mails dans les paramètres de notification du formulaire, une fois connecté.",
      settings: "Ouvrir les paramètres de notification",
    },
    listSummaries: {
      title: "Récapitulatifs quotidiens de cette liste",
      stopHeading: (v: { list: string }) => `Arrêter les récapitulatifs quotidiens de ${v.list}\u{202f}?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 n’enverra plus à ${v.email} le nombre quotidien de personnes inscrites sur ${v.list}. Les gens peuvent toujours s’inscrire et la liste les conserve, et ce même lien réactive les récapitulatifs.`,
      stop: "Arrêter ces récapitulatifs",
      offHeading: (v: { list: string }) => `Les récapitulatifs quotidiens de ${v.list} sont coupés.`,
      offBody: (v: { email: string }) =>
        `Les gens peuvent toujours s’inscrire et la liste les conserve. Connectez-vous avec ${v.email} pour voir qui s’est inscrit. Vous avez changé d’avis\u{202f}? Réactivez les récapitulatifs ici, à tout moment, avec ce même lien.`,
      resume: "Réactiver les récapitulatifs",
      onHeading: (v: { list: string }) => `Les récapitulatifs quotidiens de ${v.list} sont réactivés.`,
      onBody: (v: { email: string }) => `${v.email} recevra de nouveau un récapitulatif les jours où des personnes s’inscrivent.`,
      claimedHeading: "Cette liste fait maintenant partie d’un compte.",
      claimedBody: "Activez ou coupez son récapitulatif quotidien dans les paramètres de la liste, une fois connecté.",
      dashboard: "Ouvrir votre tableau de bord",
    },
    confirmed: {
      title: "Confirmé",
      heading: "C’est réglé. Le courrier arrive.",
      body: (v: { email: string }) => `Les messages arriveront désormais à ${v.email}, à commencer par ceux qui étaient en attente.`,
      pitch:
        "Connectez-vous avec cette adresse e-mail et le formulaire rejoint un compte\u{202f}: tous les messages réunis au même endroit, un dossier spam à consulter et, si vous le souhaitez, des alertes sur Discord, Slack ou Telegram. C’est gratuit\u{202f}: connectez-vous avec Google, GitHub ou un code envoyé à cette adresse.",
      signIn: "Se connecter pour voir vos messages",
    },
    goLive: {
      heading: "Plus qu’une étape\u{202f}: votre site web",
      body: "Nous n’avons pas encore reçu de message depuis votre site. Si le formulaire y est déjà, envoyez-vous un message depuis le site en ligne pour vérifier. Sinon, donnez ce texte à votre outil d’IA ou à la personne qui crée votre site\u{202f}:",
      html: "Ou ajoutez le formulaire vous-même en HTML",
    },
    openDashboard: {
      button: "Ouvrir votre tableau de bord",
      note: (v: { email: string; minutes: number }) => `Vous connecte en tant que ${v.email}, sans mot de passe. Le bouton fonctionne pendant ${pl(v.minutes, { one: "1 minute", other: `${v.minutes} minutes` })}.`,
      pitch: "Votre formulaire est aussi livré avec un tableau de bord gratuit\u{202f}: tous les messages réunis au même endroit, un dossier spam à consulter et, si vous le souhaitez, des alertes sur Discord, Slack ou Telegram.",
      listPitch: "Votre liste est aussi livrée avec un tableau de bord gratuit\u{202f}: voyez qui s’est inscrit, retirez qui le demande et exportez la liste en CSV pour votre propre outil d’e-mailing.",
      signedInOther: (v: { email: string; current: string }) =>
        `Vous êtes connecté en tant que ${v.current}. Pour rattacher les formulaires et listes de ${v.email} à ce compte, ajoutez l’adresse dans «\u{202f}Paramètres → Adresses e-mail\u{202f}».`,
      attached: (v: { email: string }) => `${v.email} fait partie d’un compte sendm8. Connectez-vous à ce compte comme d’habitude.`,
      title: "Se connecter",
      expiredHeading: "Ce bouton a expiré.",
      expiredBody: "Il fonctionne une fois, quelques minutes après la confirmation. Connectez-vous autrement\u{202f}: avec GitHub, Google ou un code envoyé par e-mail.",
      attachedHeading: "Connectez-vous comme d’habitude.",
      signedInHeading: "Vous êtes connecté à un autre compte.",
      signIn: "Se connecter",
    },
    heardFrom: {
      title: "Comment avez-vous connu sendm8 ?",
      oneTap: "Facultatif, un seul clic.",
      choices: {
        search: "Moteur de recherche",
        ai_tool: "Un outil d’IA (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Réseaux sociaux",
        friend: "Un ami ou un collègue",
        article: "Un billet de blog ou un article",
        other: "Autre chose",
      },
      thanks: "Merci, ça nous aide.",
      whichOne: "Lequel ?",
      optional: "(facultatif)",
      orTypeAnother: "Ou saisissez-en un autre",
      anythingToAdd: "Quelque chose à ajouter ?",
      placeholderFriend: "Qui devons-nous remercier ?",
      placeholderAi: "Lequel ?",
      placeholderOther: "Quel site, quel article ou quelle personne ?",
      save: "Enregistrer",
      saved: "Enregistré",
      expiredHeading: "Cette question est close.",
      expiredBody: "Elle reste ouverte quelques minutes après la confirmation et n’accepte qu’une réponse. Ce que vous avez confirmé fonctionne de toute façon.",
    },
    challenge: {
      title: "Une petite vérification",
      heading: "Une petite vérification.",
      lead: (v: { form: string }) => `Votre message pour ${v.form} est prêt à partir. Nous devons juste vérifier que vous n’êtes pas un robot.`,
      noScript: "Cette vérification nécessite JavaScript. Activez-le, puis rechargez la page.",
      send: "Envoyer mon message",
      tooMany: "Trop de tentatives. Patientez une minute et réessayez.",
      unavailable: "Impossible de lancer la vérification pour le moment. Veuillez réessayer.",
      failed: "La vérification a échoué. Veuillez réessayer.",
      expiredTitle: "Lien expiré",
      expiredHeading: "Cette vérification a expiré.",
      expiredBody: "Retournez sur le formulaire et renvoyez votre message.",
    },
    ownForm: {
      title: "Du spam via votre formulaire\u{202f}?",
      heading: "Vous recevez du spam via votre formulaire\u{202f}?",
      lead: "Ce lien vient d’un e-mail de sendm8 concernant un message envoyé via votre formulaire. Signaler un abus signale le formulaire lui-même, pas la personne qui l’a rempli\u{202f}: cela n’arrêtera donc pas le spam.",
      fix: "Connectez-vous avec l’adresse qui reçoit ces e-mails. C’est gratuit, et vous y trouverez votre formulaire avec un dossier spam\u{202f}: déplacez-y le spam et nous repérerons plus vite cet expéditeur la prochaine fois. Vous pouvez aussi recevoir ces e-mails en résumé quotidien, ou les désactiver.",
      signIn: "Se connecter pour régler ça",
      misused: "Le formulaire lui-même sert-il au phishing, à des arnaques ou à d’autres abus\u{202f}?",
      report: "Signaler le formulaire",
    },
    error: {
      title: "Message non envoyé",
      heading: "L’envoi n’a pas abouti.",
      slowDown: "Doucement, une seconde.",
      listTitle: "Inscription non envoyée",
    },
  },

  visitor: {
    rate_limited: "Doucement\u{202f}! Trop d’envois, réessayez dans une minute.",
    form_not_found: "Ce formulaire n’existe pas. Vérifiez l’URL d’action du formulaire.",
    form_disabled: "Ce formulaire a été désactivé.",
    form_paused: "Ce formulaire n’accepte pas de messages pour le moment.",
    origin_not_allowed: "Ce formulaire n’accepte pas les messages provenant de ce site.",
    blocked: "Cet envoi a été bloqué.",
    site_blocked: "Les envois depuis ce site ont été bloqués.",
    new_endpoints_paused: "Les nouvelles adresses de réception sont suspendues pour le moment : ce message n’a pas été envoyé. Réessayez plus tard.",
    domain_bouncing: "Nos e-mails vers le domaine de cette adresse reviennent en erreur aujourd’hui : les nouvelles adresses de réception sur ce domaine sont suspendues jusqu’à minuit UTC et ce message n’a pas été envoyé. Vérifiez l’adresse ou réessayez demain.",
    quota_exceeded: "Ce formulaire a atteint sa limite mensuelle de messages.",
    captcha_unavailable: "Impossible de vérifier le captcha pour le moment. Veuillez réessayer.",
    captcha_failed: "Veuillez compléter le captcha et réessayer.",
    too_many_new_forms: "Trop de nouveaux formulaires créés en ce moment. Réessayez demain.",
    tor_not_allowed: "Ce formulaire n’accepte pas les envois passant par Tor. Renvoyez-le sans Tor.",
    unconfirmed_forms_waiting: "Cette adresse e-mail a déjà de nouveaux formulaires en attente de confirmation. Confirmez-les avec les liens des e-mails que nous lui avons envoyés (pensez aux spams), ou connectez-vous à sendm8 avec cette adresse, puis réessayez.",
    new_forms_paused: "Trop de nouveaux formulaires ont été créés sur sendm8 au cours de la dernière heure, la création est donc en pause. Réessayez dans une heure, ou connectez-vous à sendm8 pour créer un formulaire dès maintenant.",
    inbox_declined: "Le titulaire de cette adresse e-mail nous a demandé de ne plus lui envoyer de messages de formulaire. Si c’est vous, connectez-vous à sendm8 avec cette adresse pour configurer des formulaires.",
    internal_error: "Un problème est survenu de notre côté. Veuillez réessayer.",
    invalid_email: "Saisissez une adresse e-mail valide.",
    list_not_found: "Cette liste d’inscription n’existe pas. Vérifiez l’URL d’action du formulaire.",
    list_paused: "Cette liste n’accepte pas d’inscriptions pour le moment.",
    list_full: "Cette liste est complète et n’accepte plus de nouvelles inscriptions.",
    list_waiting: "Cette liste est nouvelle et ne peut pas accepter d’autres inscriptions tant que son propriétaire ne l’a pas confirmée. Veuillez réessayer plus tard.",
    email_required: "Saisissez votre adresse e-mail.",
    disposable_email: (v: { domain: string }) => `Utilisez une adresse que vous garderez : les adresses ${v.domain} sont temporaires.`,
    payload_too_large: (v: { size: string }) => `Les envois sont limités à ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `Le champ «\u{202f}${v.field}\u{202f}» est trop long (${v.size} maximum).`,
    file_too_large: (v: { file: string; size: string }) => `«\u{202f}${v.file}\u{202f}» est trop volumineux. Les fichiers sont limités à ${v.size}.`,
    too_many_files: (v: { n: number }) =>
      pl(v.n, { one: `Les envois sont limités à ${v.n} fichier.`, other: `Les envois sont limités à ${v.n} fichiers.` }),
  },

  visitorList: {
    rate_limited: "Doucement\u{202f}! Trop d’inscriptions, réessayez dans une minute.",
    origin_not_allowed: "Cette liste n’accepte pas les inscriptions provenant de ce site.",
    blocked: "Cette inscription a été bloquée.",
    site_blocked: "Les inscriptions depuis ce site ont été bloquées.",
    tor_not_allowed: "Cette liste n’accepte pas les inscriptions passant par Tor. Réessayez sans Tor.",
    new_endpoints_paused: "Les nouvelles listes sont suspendues pour le moment\u{202f}: votre inscription n’a pas été enregistrée. Réessayez plus tard.",
    domain_bouncing: "Nos e-mails vers le domaine du propriétaire de cette liste reviennent en erreur aujourd’hui\u{202f}: les nouvelles listes sur ce domaine sont suspendues jusqu’à minuit UTC et votre inscription n’a pas été enregistrée. Réessayez demain.",
    too_many_new_forms:
      "Trop de nouveaux formulaires et listes créés en ce moment\u{202f}: cette nouvelle liste ne peut pas encore démarrer et votre inscription n’a pas été enregistrée. Réessayez demain.",
    new_forms_paused:
      "Trop de nouveaux formulaires et listes ont été créés sur sendm8 au cours de la dernière heure, la création est donc en pause et votre inscription n’a pas été enregistrée. Réessayez dans une heure, ou connectez-vous à sendm8 pour créer une liste dès maintenant.",
    unconfirmed_forms_waiting:
      "Cette adresse e-mail a déjà de nouveaux formulaires ou listes en attente de confirmation. Confirmez-les avec les liens des e-mails que nous lui avons envoyés (pensez aux spams), ou connectez-vous à sendm8 avec cette adresse, puis réessayez.",
    inbox_declined:
      "Le titulaire de cette adresse e-mail nous a demandé de ne pas tenir de listes d’inscription pour elle. Si c’est vous, connectez-vous à sendm8 avec cette adresse pour configurer une liste.",
    payload_too_large: (v: { size: string }) => `Les inscriptions sont limitées à ${v.size}.`,
  },

  thanks: {
    language: "Langue",
    title: "Merci",
    titleNamed: "Merci · {name}",
    sent: "Message envoyé",
    headingStrong: "Merci.",
    heading: "Votre message est en route.",
    body: "Il a été transmis à la personne qui gère le site. Si elle doit vous répondre, elle utilisera les coordonnées que vous avez indiquées.",
    bodyNamed: "Il a été transmis à {name}. Pour vous répondre, {name} utilisera les coordonnées que vous avez indiquées.",
    pendingHeading: "Votre message est bien enregistré.",
    pending: "Ce formulaire est nouveau\u{202f}: votre message sera transmis dès que la personne qui gère le site aura confirmé son adresse e-mail.",
    ownerSent: "C’est votre formulaire\u{202f}? Nous vous avons envoyé un lien par e-mail pour le confirmer. Regardez dans votre boîte de réception et vos spams.",
    ownerSending: "C’est votre formulaire\u{202f}? Nous vous envoyons un lien par e-mail pour le confirmer. Regardez dans votre boîte de réception et vos spams.",
    listSent: "Inscription enregistrée",
    listHeading: "Vous êtes sur la liste.",
    listBody: "Merci pour votre inscription.",
    listBodyNamed: "Merci pour votre inscription auprès de {name}.",
    listPosition: "Vous êtes le numéro {n}.",
    listOwnerSent: "C’est votre liste\u{202f}? Nous vous avons envoyé un lien par e-mail pour la confirmer. Regardez dans votre boîte de réception et vos spams.",
    listOwnerSending: "C’est votre liste\u{202f}? Nous vous envoyons un lien par e-mail pour la confirmer. Regardez dans votre boîte de réception et vos spams.",
    back: "Retour",
    backTo: "Retour à {host}",
    received: "Reçu\u{202f}: {time}",
    justNow: "à l’instant",
    ref: "Réf.",
    poweredBy: "Propulsé par {sendm8}",
    report: "Signaler un abus",
  },
};
