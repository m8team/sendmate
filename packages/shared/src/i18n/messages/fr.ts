import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("fr");
const messages = (n: number) => pl(n, { one: `${n} message`, other: `${n} messages` });
const waiting = (n: number) => pl(n, { one: `${messages(n)} est en attente`, other: `${messages(n)} sont en attente` });
const receiveThem = (n: number) => pl(n, { one: "Confirmez pour le recevoir.", other: "Confirmez pour les recevoir." });
const newMessages = (n: number) => pl(n, { one: `${n} nouveau message`, other: `${n} nouveaux messages` });
const signedUp = (n: number) => pl(n, { one: `${n} personne s’est inscrite`, other: `${n} personnes se sont inscrites` });
const newSignUps = (n: number) => pl(n, { one: `${n} nouvelle inscription`, other: `${n} nouvelles inscriptions` });

export const fr: Messages = {
  languageName: "Français",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Modifier",
    notification: {
      subject: (v: { form: string }) => `Nouveau message : ${v.form}`,
      testPrefix: "[Test]",
      testTag: "Test",
      preheader: (v: { form: string }) => `${v.form} a reçu un nouveau message.`,
      heading: (v: { form: string }) => `Du courrier pour ${v.form}.`,
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, depuis ${v.site}` : v.when),
      message: "Message",
      leftBlank: "Non renseigné",
      noFields: "Aucun champ n’a été envoyé.",
      attachments: "Pièces jointes",
      attachmentsNote: "Les liens de téléchargement expirent au bout d’une semaine. Les fichiers restent dans votre tableau de bord.",
      claim: (v: { email: string }) =>
        `Ce formulaire n’est encore rattaché à aucun compte. Connectez-vous avec ${v.email} et il y sera transféré, avec tous ses messages conservés, un dossier spam et, si vous le souhaitez, des alertes sur Discord ou Slack. C’est gratuit.`,
      signIn: "Se connecter pour le voir",
      open: "Ouvrir dans sendm8",
      settings: "Paramètres de notification",
      report: "Signaler un abus",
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
        `Vous n’attendiez pas cet e-mail ? Ouvrez le lien et choisissez « ${v.notMe} ». Nous arrêterons le formulaire et ne vous écrirons plus jamais à son sujet.`,
      tip: (v: { endpoint: string }) =>
        `Astuce : pour que votre adresse n’apparaisse pas dans le code source de votre page, utilisez plutôt ${v.endpoint} comme action du formulaire.`,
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
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Toujours en attente : ${messages(v.waiting)}${v.site ? ` sur ${v.site}` : ""}`,
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. ${receiveThem(v.waiting)} C’est le seul rappel.`,
      tag: "Rappel",
      heading: "Le courrier de votre formulaire s’accumule.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Le ${v.date}, nous avons demandé si ${v.email} devait recevoir les messages d’un formulaire${v.site ? ` sur ${v.site}` : ""}. Nous n’avons pas eu de réponse, et ${waiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) =>
        `Ce formulaire n’est pas à vous ? Ouvrez le lien et choisissez « ${v.notMe} » : il sera arrêté définitivement.`,
      footer: "C’est le seul rappel que nous enverrons pour ce formulaire. Le lien expire dans 24 heures.",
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
          ? `Votre formulaire sendm8${v.site ? ` sur ${v.site}` : ""} a utilisé ses ${v.limit} messages gratuits du mois : les nouveaux messages sont donc refusés jusqu’au 1er du mois prochain, ou jusqu’à ce que vous vous connectiez.`
          : `Votre formulaire sendm8${v.site ? ` sur ${v.site}` : ""} a utilisé ${v.used} des ${v.limit} messages gratuits auxquels un formulaire sans compte a droit chaque mois. Une fois ce seuil atteint, les nouveaux messages sont refusés.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `La connexion avec ${v.email} est gratuite, prend une minute (Google ou GitHub) et relève la limite à ${v.accountLimit} messages par mois. Votre formulaire rejoint un tableau de bord avec tous ses messages, la recherche et l’export CSV, et peut aussi publier sur Discord, Slack, Telegram ou un webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        `${pl(v.perDay, {
          one: `Sans compte, seul ${v.perDay} e-mail instantané part chaque jour.`,
          other: `Sans compte, seuls ${v.perDay} e-mails instantanés partent chaque jour.`,
        })} Les autres arrivent regroupés dans un récapitulatif à ${v.hour}.`,
      button: "Se connecter et relever la limite",
      otherAddress:
        "Impossible de vous connecter avec cette adresse ? Connectez-vous avec une autre, puis ajoutez la première dans « Email & BYOK ». Dès qu’elle est vérifiée, le formulaire rejoint votre compte.",
      footer: "Nous envoyons cet e-mail au plus deux fois par formulaire et par mois : une fois à l’approche de la limite, une fois quand elle est atteinte.",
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
                one: "C’était un cas limite : mieux vaut y jeter un œil.",
                other: "L’un d’eux était un cas limite : mieux vaut y jeter un œil.",
              })
            : `${v.borderline} étaient des cas limites : mieux vaut y jeter un œil.`,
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
    },
    digest: {
      subject: (v: { total: number }) => `Votre récapitulatif sendm8 : ${newMessages(v.total)}`,
      preheader: (v: { total: number }) => `${newMessages(v.total)} aujourd’hui.`,
      heading: (v: { total: number }) => `${newMessages(v.total)}.`,
      intro: "Voici ce qui est arrivé depuis votre dernier récapitulatif.",
      more: (v: { n: number }) =>
        pl(v.n, { one: `…et ${v.n} autre dans votre tableau de bord.`, other: `…et ${v.n} autres dans votre tableau de bord.` }),
      noFields: "(aucun champ)",
      footer: "Vous les voulez en temps réel ? Ajoutez votre propre clé Resend pour des e-mails instantanés illimités.",
      settings: "Paramètres e-mail",
    },
  },

  page: {
    languagePage: {
      title: "Langue des e-mails",
      heading: "Dans quelle langue vous écrire ?",
      lead: (v: { email: string }) => `Choisissez la langue des e-mails que sendm8 envoie à ${v.email} pour les formulaires qui ne sont pas encore dans un compte.`,
      saved: "C’est enregistré. Nous vous écrirons désormais dans cette langue.",
      none: "Rien à modifier ici : les formulaires de cette adresse sont désormais dans un compte, et les e-mails des comptes sont pour l’instant en anglais.",
    },
    poweredBy: (v: { sendm8: string }) => `Propulsé par ${v.sendm8}`,
    language: "Langue",
    back: (v: { host: string }) => `Retour à ${v.host}`,
    goBack: "Retour",
    expired: {
      title: "Lien expiré",
      heading: "Ce lien a fait son temps.",
      body: "Les liens de confirmation sont valables 24 heures et ne servent qu’une fois. Un nouveau lien sera envoyé avec le prochain message.",
      resendBody: "Les liens de confirmation sont valables 24 heures. Nous pouvons en envoyer un nouveau à la même adresse.",
      resend: "M’envoyer un nouveau lien",
    },
    resend: {
      title: "Nouveau lien envoyé",
      heading: "Consultez votre boîte de réception.",
      body: "Nous avons envoyé un nouveau lien de confirmation à la même adresse. Il est valable 24 heures. S’il n’est pas arrivé d’ici quelques minutes, regardez dans les spams.",
      failedTitle: "Lien non envoyé",
      failedHeading: "Impossible d’envoyer un nouveau lien.",
      failedBody: "Réessayez demain. Ou connectez-vous à sendm8 avec cette adresse : le formulaire passe dans votre compte et les messages en attente vous parviennent.",
    },
    confirm: {
      title: "Confirmer la réception des messages",
      heading: "Vous transmettre ces messages ?",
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
        "Connectez-vous avec cette adresse e-mail pour voir qui s’est inscrit, retirer quiconque le demande et exporter la liste en CSV pour votre propre outil d’e-mailing. C’est gratuit, et un clic suffit avec Google ou GitHub.",
      signIn: "Se connecter pour voir votre liste",
    },
    declined: {
      title: "Arrêté",
      heading: "C’est fait. Le formulaire est arrêté.",
      body: (v: { email: string }) =>
        `Ce formulaire ne peut plus rien envoyer à ${v.email} et nous ne vous écrirons plus à son sujet. Les messages en attente ont été supprimés.`,
    },
    confirmed: {
      title: "Confirmé",
      heading: "C’est réglé. Le courrier arrive.",
      body: (v: { email: string }) => `Les messages arriveront désormais à ${v.email}, à commencer par ceux qui étaient en attente.`,
      pitch:
        "Connectez-vous avec cette adresse e-mail et le formulaire rejoint un compte : tous les messages réunis au même endroit, un dossier spam à consulter et, si vous le souhaitez, des alertes sur Discord, Slack ou Telegram. C’est gratuit, et un clic suffit avec Google ou GitHub.",
      signIn: "Se connecter pour voir vos messages",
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
      title: "Du spam via votre formulaire ?",
      heading: "Vous recevez du spam via votre formulaire ?",
      lead: "Ce lien vient d’un e-mail de sendm8 concernant un message envoyé via votre formulaire. Signaler un abus signale le formulaire lui-même, pas la personne qui l’a rempli : cela n’arrêtera donc pas le spam.",
      fix: "Connectez-vous avec l’adresse qui reçoit ces e-mails. C’est gratuit, et vous y trouverez votre formulaire avec un dossier spam : déplacez-y le spam et nous repérerons plus vite cet expéditeur la prochaine fois. Vous pouvez aussi recevoir ces e-mails en résumé quotidien, ou les désactiver.",
      signIn: "Se connecter pour régler ça",
      misused: "Le formulaire lui-même sert-il au phishing, à des arnaques ou à d’autres abus ?",
      report: "Signaler le formulaire",
    },
    error: {
      title: "Message non envoyé",
      heading: "L’envoi n’a pas abouti.",
      slowDown: "Doucement, une seconde.",
    },
  },

  visitor: {
    rate_limited: "Doucement ! Trop d’envois, réessayez dans une minute.",
    form_not_found: "Ce formulaire n’existe pas. Vérifiez l’URL d’action du formulaire.",
    form_disabled: "Ce formulaire a été désactivé.",
    form_paused: "Ce formulaire n’accepte pas de messages pour le moment.",
    origin_not_allowed: "Ce formulaire n’accepte pas les messages provenant de ce site.",
    blocked: "Cet envoi a été bloqué.",
    site_blocked: "Les envois depuis ce site ont été bloqués.",
    new_endpoints_paused: "Les nouvelles adresses de réception sont suspendues pour le moment : ce message n’a pas été envoyé. Réessayez plus tard.",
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
    field_too_large: (v: { field: string; size: string }) => `Le champ « ${v.field} » est trop long (${v.size} maximum).`,
    file_too_large: (v: { file: string; size: string }) => `« ${v.file} » est trop volumineux. Les fichiers sont limités à ${v.size}.`,
    too_many_files: (v: { n: number }) =>
      pl(v.n, { one: `Les envois sont limités à ${v.n} fichier.`, other: `Les envois sont limités à ${v.n} fichiers.` }),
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
    pending: "Il est bien enregistré. Ce formulaire est nouveau : votre message sera transmis dès que la personne qui gère le site aura confirmé son adresse e-mail.",
    listSent: "Inscription enregistrée",
    listHeading: "Vous êtes sur la liste.",
    listBody: "Merci pour votre inscription.",
    listBodyNamed: "Merci pour votre inscription auprès de {name}.",
    listPosition: "Vous êtes le numéro {n}.",
    back: "Retour",
    backTo: "Retour à {host}",
    received: "Reçu : {time}",
    justNow: "à l’instant",
    ref: "Réf.",
    poweredBy: "Propulsé par {sendm8}",
    report: "Signaler un abus",
  },
};
