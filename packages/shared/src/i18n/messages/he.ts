import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("he");

const messages = (n: number) => pl(n, { one: "הודעה אחת", two: "שתי הודעות", other: `${n} הודעות` });
/** "N messages are waiting", with the verb agreeing. */
const waiting = (n: number) => pl(n, { one: "הודעה אחת ממתינה", two: "שתי הודעות ממתינות", other: `${n} הודעות ממתינות` });
/** "it" / "them" for messages (feminine). */
const them = (n: number) => pl(n, { one: "אותה", other: "אותן" });
const newMessages = (n: number) => pl(n, { one: "הודעה חדשה אחת", two: "שתי הודעות חדשות", other: `${n} הודעות חדשות` });

const on = (site: string | null) => (site ? ` באתר ${site}` : "");
/** "N people have signed up", verb first and agreeing. */
const signedUp = (n: number) => pl(n, { one: "נרשם אדם אחד", two: "נרשמו שני אנשים", other: `נרשמו ${n} אנשים` });
const newSignUps = (n: number) => pl(n, { one: "הרשמה חדשה אחת", two: "שתי הרשמות חדשות", other: `${n} הרשמות חדשות` });
const signUps = (n: number) => pl(n, { one: "הרשמה אחת", two: "שתי הרשמות", other: `${n} הרשמות` });

export const he: Messages = {
  languageName: "עברית",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "לשנות",
    notification: {
      subject: (v: { form: string }) => `הודעה חדשה: ${v.form}`,
      testPrefix: "[בדיקה]",
      testTag: "בדיקה",
      preheader: (v: { form: string }) => `הודעה חדשה הגיעה דרך ${v.form}.`,
      heading: (v: { form: string }) => `יש דואר חדש בטופס ${v.form}.`,
      newMessage: (v: { site: string | null }) => (v.site ? `הודעה חדשה מהטופס באתר ${v.site}` : "הודעה חדשה מהטופס שלך"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when} מהאתר ${v.site}` : v.when),
      message: "הודעה",
      leftBlank: "לא מולא",
      noFields: "לא נשלחו שדות.",
      attachments: "קבצים מצורפים",
      attachmentsNote: "קישורי ההורדה פגים אחרי שבוע. הקבצים נשמרים בלוח הבקרה.",
      claim: (v: { email: string }) =>
        `הטופס הזה עדיין לא משויך לחשבון. אחרי התחברות עם ${v.email} הוא יעבור לחשבון, עם כל ההודעות שמורות, תיקיית ספאם, והתראות ב־Discord או ב־Slack אם רוצים. זה בחינם.`,
      signIn: "להתחבר ל־sendm8",
      reply: (v: { email: string }) => `כדי לענות ל־${v.email}, אפשר פשוט להשיב למייל הזה.`,
      open: "לפתוח ב־sendm8",
      settings: "הגדרות התראות",
      report: "דיווח על שימוש לרעה",
      markSpam: "לסמן כספאם",
      stopForm: "להפסיק את המיילים מהטופס הזה",
      inviteHeading: "נראה שמבקרים מצאו את הטופס שלך.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `אפשר להתחבר בחינם עם ${v.email} (דקה, עם Google, GitHub או קוד במייל), והטופס יעבור לחשבון: ${v.accountLimit} הודעות בחודש במקום ${v.limit}, תיבת דואר נכנס עם חיפוש וייצוא ל־CSV, תיקיית ספאם שאפשר לבדוק, ו־webhooks או התראות ב־Discord, ב־Slack או ב־Telegram.`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `אישור קבלת הודעות מטופס באתר ${v.site}` : "אישור קבלת הודעות מטופס"),
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. צריך רק לאשר כדי לקבל ${them(v.waiting)}.`,
      tag: "מחכה לאישור",
      heading: "יש לך דואר שמחכה.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `טופס${on(v.site)} מוגדר לשלוח את ההודעות שלו אל ${v.email} דרך sendm8. כרגע ${waiting(v.waiting)}.`,
      scriptedHeading: "הוגדר בשבילך טופס.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `עוזר בינה מלאכותית או סקריפט התקנה הגדיר בשבילך טופס${on(v.site)} ושלח הודעת בדיקה. הטופס פועל דרך sendm8, ששולח לך במייל את מה שמבקרים שולחים דרכו. אחרי האישור, הודעות מהאתר שלך יגיעו אל ${v.email}.`,
      claimedSite: (v: { site: string }) => `מי שהגדיר את הטופס ציין שהוא מיועד ל־${v.site}. לא בדקנו את זה.`,
      button: "לאשר ולהעביר",
      notMe: "זה לא אני",
      notExpecting: (v: { notMe: string }) =>
        `לא ציפית לזה? אפשר לפתוח את הקישור ולבחור "${v.notMe}". נעצור את הטופס ולא נשלח לך עליו שום מייל נוסף.`,
      tip: (v: { endpoint: string }) => `טיפ: כדי שהכתובת שלך לא תופיע בקוד המקור של הדף, אפשר להגדיר במקום זאת את ${v.endpoint} כ־action של הטופס.`,
      footer: "המייל הזה נשלח פעם אחת בלבד, כי הכתובת הזו צוינה בשליחה של טופס. הקישור יפוג בעוד 24 שעות.",
      linkLabel: "לאשר (או לציין שזה לא אני)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `אישור רשימת הרשמה באתר ${v.site}` : "אישור רשימת הרשמה"),
      preheader: (v: { waiting: number }) => `עד עכשיו ${signedUp(v.waiting)}. צריך רק לאשר שהרשימה שלך.`,
      tag: "מחכה לאישור",
      heading: "אנשים נרשמים לרשימה שלך.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `טופס הרשמה${on(v.site)} שומר את הרשימה שלו ב־sendm8, עבור ${v.email}. עד עכשיו ${signedUp(v.waiting)}.`,
      scriptedHeading: "הוגדרה בשבילך רשימת הרשמה.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `עוזר בינה מלאכותית או סקריפט התקנה הגדיר בשבילך רשימת הרשמה${on(v.site)}, כמו רשימת המתנה או תיבת הרשמה לניוזלטר, ורשם אליה כתובת בדיקה. sendm8 שומר את הרשימה עבור ${v.email} כדי שאפשר יהיה לייצא אותה.`,
      claimedSite: (v: { site: string }) => `מי שהגדיר את הרשימה ציין שהיא מיועדת ל־${v.site}. לא בדקנו את זה.`,
      button: "לאשר את הרשימה",
      notExpecting: (v: { notMe: string }) =>
        `לא ציפית לזה? אפשר לפתוח את הקישור ולבחור "${v.notMe}". נעצור את הרשימה, נמחק את ההרשמות שבה ולא נשלח לך עליה שום מייל נוסף.`,
      noEmail: "sendm8 אף פעם לא שולח מיילים לאנשים ברשימה שלך. אחרי התחברות עם הכתובת הזו אפשר לראות מי נרשם ולייצא את הרשימה לכלי המייל שלך.",
      footer: "המייל הזה נשלח פעם אחת בלבד, כי טופס הרשמה ציין את הכתובת הזו כבעלים של הרשימה. הקישור יפוג בעוד 24 שעות.",
    },
    listSummary: {
      subject: (v: { total: number }) => `הרשימות שלך ב־sendm8: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} ב־24 השעות האחרונות.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "כך גדלו הרשימות שלך ב־24 השעות האחרונות.",
      growth: (v: { added: string; total: string }) => `חדשות: ${v.added}, סך הכול: ${v.total}`,
      open: "לפתוח את הרשימות",
      unclaimed: (v: { email: string }) => `אחרי התחברות עם ${v.email} אפשר לראות מי נרשם ולייצא את הרשימה. זה בחינם.`,
      signIn: "להתחבר ולראות את הרשימה",
      noEmail: "sendm8 אף פעם לא שולח מיילים לאנשים ברשימה שלך: אפשר לייצא אותה ולכתוב להם מכלי המייל שלך.",
      footer: "מייל אחד ביום, ורק בימים שמישהו נרשם.",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "להפסיק את הסיכומים האלה",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) =>
        `${pl(v.waiting, { one: "עדיין ממתינה", other: "עדיין ממתינות" })}: ${messages(v.waiting)}${on(v.site)}`,
      preheader: (v: { waiting: number }) => `${waiting(v.waiting)}. צריך רק לאשר כדי לקבל ${them(v.waiting)}. זו התזכורת היחידה.`,
      tag: "תזכורת",
      heading: "הדואר של הטופס שלך נערם.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `ב־${v.date} שאלנו אם הכתובת ${v.email} אמורה לקבל הודעות מטופס${on(v.site)}. לא קיבלנו תשובה, ובינתיים ${waiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) => `לא שלך? אפשר לפתוח את הקישור ולבחור "${v.notMe}", והטופס ייעצר לתמיד.`,
      footer: "זו התזכורת היחידה שנשלח לגבי הטופס הזה. הקישור יפוג בעוד 24 שעות.",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) =>
        `${pl(v.waiting, { one: "עדיין ממתינה", other: "עדיין ממתינות" })}: ${signUps(v.waiting)}${on(v.site)}`,
      preheader: (v: { waiting: number }) => `עד עכשיו ${signedUp(v.waiting)}. צריך רק לאשר שהרשימה שלך. זו התזכורת היחידה.`,
      tag: "תזכורת",
      heading: "הרשימה שלך עדיין מחכה לך.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `ב־${v.date} שאלנו אם רשימת הרשמה${on(v.site)} שייכת ל־${v.email}. לא קיבלנו תשובה, ובינתיים ${signedUp(v.waiting)}.`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) => `עד שהרשימה תאושר, היא שומרת לכל היותר ${v.limit} אנשים. אחרי זה, מי שינסה להירשם יתבקש לנסות שוב מאוחר יותר.`,
      notYours: (v: { notMe: string }) => `לא שלך? אפשר לפתוח את הקישור ולבחור "${v.notMe}". נעצור את הרשימה ונמחק את ההרשמות שבה.`,
      footer: "זו התזכורת היחידה שנשלח לגבי הרשימה הזו. הקישור יפוג בעוד 24 שעות.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `הטופס שלך${on(v.site)} הגיע למכסה החודשית`
          : `הטופס שלך${on(v.site)} ניצל ${v.used} מתוך ${v.limit} ההודעות החינמיות`,
      preheader: (v: { full: boolean }) =>
        v.full ? "הודעות חדשות נדחות כרגע. התחברות מגדילה את המכסה." : "כדאי להתחבר ולהגדיל את המכסה לפני שהיא נגמרת.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "המכסה נוצלה" : `נוצלו ${v.used} מתוך ${v.limit}`),
      heading: (v: { full: boolean }) => (v.full ? "הטופס שלך הגיע למכסה החודשית." : "הטופס שלך הפך ללהיט."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `טופס ה־sendm8 שלך${on(v.site)} ניצל החודש את כל ${v.limit} ההודעות החינמיות שלו, ולכן הודעות חדשות נדחות עד ה־1 לחודש, או עד להתחברות לחשבון.`
          : `טופס ה־sendm8 שלך${on(v.site)} ניצל ${v.used} מתוך ${v.limit} ההודעות החינמיות שטופס בלי חשבון מקבל בכל חודש. כשמגיעים ל־${v.limit}, הודעות חדשות נדחות.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `ההתחברות עם ${v.email} היא בחינם, לוקחת דקה (עם Google, GitHub או קוד במייל), ומגדילה את המכסה ל־${v.accountLimit} הודעות בחודש. הטופס יעבור ללוח בקרה עם כל ההודעות שלו, חיפוש וייצוא ל־CSV, ויוכל לשלוח גם ל־Discord, ל־Slack, ל־Telegram או ל־webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        `בלי חשבון, ${pl(v.perDay, {
          one: "נשלח רק מייל מיידי אחד",
          two: "נשלחים רק שני מיילים מיידיים",
          other: `נשלחים רק ${v.perDay} מיילים מיידיים`,
        })} ביום. השאר מגיעים בסיכום אחד בשעה ${v.hour}.`,
      button: "להתחבר ולהגדיל את המכסה",
      otherAddress: "אי אפשר להתחבר עם הכתובת הזו? אפשר להתחבר עם כל חשבון ואז להוסיף אותה בהגדרות, בקטע \"כתובות מייל\". אחרי שהיא מאומתת, הטופס עובר לחשבון.",
      footer: "אנחנו שולחים את המייל הזה לכל היותר פעמיים בחודש לכל טופס: פעם אחת כשמתקרבים למכסה, ופעם כשמגיעים אליה.",
    },
    spam: {
      subject: (v: { total: number }) => `${messages(v.total)} ${pl(v.total, { one: "הועברה", other: "הועברו" })} לתיקיית הספאם`,
      headline: (v: { total: number }) => `${messages(v.total)} ${pl(v.total, { one: "הועברה", other: "הועברו" })} לספאם השבוע.`,
      keptOut: (v: { total: number }) => `שמרנו ${them(v.total)} מחוץ לתיבת הדואר הנכנס שלך.`,
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${pl(v.total, { one: "היא נראתה חד־משמעית", two: "שתיהן נראו חד־משמעיות", other: "כולן נראו חד־משמעיות" })}, אבל מסננים יכולים לטעות.`
          : v.borderline === 1
            ? `${pl(v.total, { one: "היא הייתה גבולית", other: "אחת מהן הייתה גבולית" })}, אז כדאי להציץ בה.`
            : v.borderline === v.total
              ? `${pl(v.total, { two: "שתיהן היו גבוליות", other: "כולן היו גבוליות" })}, אז כדאי להציץ בהן.`
              : `${pl(v.borderline, { two: "שתיים מהן היו גבוליות", other: `${v.borderline} מהן היו גבוליות` })}, אז כדאי להציץ בהן.`,
      inSpam: (v: { n: number }) => `${v.n} בספאם`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: "מקרה גבולי אחד", two: "שני מקרים גבוליים", other: `${v.n} מקרים גבוליים` }),
      reviewFolder: "לבדוק את תיקיית הספאם של הטופס",
      reviewButton: "לבדוק את הספאם",
      unclaimed: (v: { total: number }) =>
        `אפשר להתחבר עם כתובת המייל הזו כדי לראות ${them(v.total)} ולהחזיר לתיבת הדואר הנכנס כל מה שאמיתי.`,
      signInButton: "להתחבר ולבדוק",
      footer: (v: { days: number }) =>
        `המייל הזה נשלח לכל היותר פעם בשבוע, ורק כשמשהו מגיע לספאם. הספאם נשמר למשך ${pl(v.days, {
          one: "יום אחד",
          two: "יומיים",
          other: `${v.days} ימים`,
        })} ואז נמחק.`,
      notSpam: "לא ספאם",
      notSpamHint: "המקרים הגבוליים ביותר מופיעים למטה. יש ביניהם הודעה אמיתית? הקישור „לא ספאם” שלה יעביר אותה לדואר הנכנס וישלח אותה אליך.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `הטופס ${v.form} מתקרב למגבלה החודשית`,
      preheader: "כשמגיעים למגבלה, שליחות חדשות נדחות עד ה־1 בחודש.",
      tag: "קרוב למגבלה",
      heading: "טופס מתקרב למגבלה החודשית.",
      lead: (v: { limit: string }) => `כל טופס מקבל ${v.limit} שליחות בחודש קלנדרי (UTC). עד עכשיו החודש:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} מתוך ${v.limit}`,
      atCap: "כשמגיעים למגבלה, שליחות חדשות נדחות ולא נכנסות לתור: המבקרים רואים שגיאה שאומרת שהטופס הגיע למגבלה החודשית. הספירה מתחילה מחדש ב־1 בחודש.",
      fix: "גם ספאם נספר. אם בוט ממלא טופס, תיקיית הספאם שלו תראה את זה, ושדה מלכודת (honeypot), קאפצ׳ה או רשימת אתרים מורשים בהגדרות הטופס יעצרו אותו. אם ההודעות אמיתיות וצריך יותר, אפשר לארח את sendm8 בעצמך בלי המגבלה.",
      button: "לבדוק את תיקיית הספאם",
      footer: "המייל הזה נשלח לכל היותר פעם בחודש.",
    },
    needMore: {
      ask: "צריך יותר?",
      tell: "נשמח לדעת אילו תוספות מעניינות אותך, ואם שווה לך לשלם בערך 12 דולר לחודש",
      subject: "צריך יותר מ־sendm8",
      need: "מה מעניין אותך: תשובות אוטומטיות למבקרים, הסרת המיתוג של sendm8 או מכסות גבוהות יותר? אף אחת מהן עוד לא קיימת, וכל מה שחינמי היום יישאר חינמי.",
      pay: "שווה לך לשלם על זה בערך 12 דולר לחודש?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `אחסון הקבצים שלך ב־sendm8: ${v.used} מתוך ${v.limit} בשימוש`,
      tag: "אחסון",
      heading: "אחסון הקבצים שלך מתמלא.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `קבצים שהועלו דרך הטפסים שלך תופסים ${v.used} מתוך ${v.limit} שיש לחשבון שלך.`
          : `קבצים שהועלו דרך הטופס שלך תופסים ${v.used} מתוך ${v.limit} שיש לטופס בלי חשבון.`,
      atCap: "כשהאחסון מלא, הודעות ממשיכות להגיע, אבל הקבצים שנשלחו איתן לא נשמרים.",
      fixAccount: "מחיקת הודעות שכבר לא צריך מוחקת גם את הקבצים שלהן ומפנה את המקום.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `אפשר להתחבר בחינם עם ${v.email}, ואז קבצים חדשים ייספרו מתוך ${v.accountLimit} של חשבון. שם אפשר גם למחוק הודעות ישנות ולפנות את המקום של הקבצים שלהן.`,
      buttonAccount: "לפתוח את הטפסים שלך",
      buttonUnclaimed: "להתחבר",
      footer: "המייל הזה נשלח לכל היותר פעם בחודש, כל עוד האחסון מלא ביותר מ־80%.",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `הרשימה ${v.list} מלאה` : `הרשימה ${v.list} כמעט מלאה`),
      preheader: (v: { full: boolean }): string => (v.full ? "הרשמות חדשות נדחות כרגע." : "כשהרשימה תתמלא, הרשמות חדשות יידחו."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "מלאה" : `${v.count} מתוך ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "הרשימה שלך מלאה." : "הרשימה שלך כמעט מלאה."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `ברשימה ${v.list} יש ${v.limit} אנשים, המספר המרבי שהיא יכולה להכיל. הרשמות חדשות נדחות כרגע: מי שמנסה להירשם מקבל הודעה שהרשימה מלאה.`
          : `ברשימה ${v.list} יש ${v.count} אנשים, והיא יכולה להכיל ${v.limit}. אחרי זה הרשמות חדשות יידחו: מי שינסה להירשם יקבל הודעה שהרשימה מלאה.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `אפשר להתחבר בחינם עם ${v.email}, והרשימה תעבור לחשבון, שבו היא יכולה להכיל ${v.accountLimit} אנשים. שם אפשר לראות מי נרשם ולייצא את הרשימה.`,
      fixAccount:
        "אפשר לייצא את הרשימה ולהסיר ממנה את מי שכבר לא צריך להיות בה, או להעביר אותה לכלי המייל שלך. אם צריך רשימה גדולה יותר, אפשר לארח את sendm8 בעצמך בלי המגבלה.",
      buttonUnclaimed: "להתחבר ולהגדיל את המכסה",
      buttonAccount: "לפתוח את הרשימה",
      footer: "המייל הזה נשלח לכל היותר פעמיים בחודש לכל רשימה: פעם אחת כשהיא כמעט מלאה, ופעם כשהיא מלאה.",
    },
    digest: {
      subject: (v: { total: number }) => `הסיכום שלך מ־sendm8: ${newMessages(v.total)}`,
      preheader: (v: { total: number }) => `${newMessages(v.total)} היום.`,
      heading: (v: { total: number }) => `${newMessages(v.total)}.`,
      intro: "זה מה שהגיע מאז הסיכום הקודם.",
      more: (v: { n: number }) => `…ועוד ${v.n} בלוח הבקרה.`,
      noFields: "(אין שדות)",
      footer: "רוצה לקבל אותן מיד? אפשר להוסיף מפתח Resend משלך ולקבל מיילים מיידיים בלי הגבלה.",
      settings: "הגדרות מייל",
      instantCap: (v: { perDay: number }) =>
        `למה סיכום? ביום אחד הגעת ל־${v.perDay} מיילים מיידיים, המגבלה היומית של השולח המשותף של sendm8, ולכן שאר ההודעות חיכו למייל הזה.`,
      instantCapFix: "מפתח Resend משלך מסיר את המגבלה (תחת „Email & BYOK” בלוח הבקרה). ל־Discord, Slack, Telegram ו־webhooks אין אף פעם מגבלה.",
      instantCapFixUnclaimed: "אפשר להתחבר בחינם ולהוסיף מפתח Resend משלך, שמסיר את המגבלה, או לקבל כל הודעה ב־Discord, Slack, Telegram או webhook, שאין להם אף פעם מגבלה.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} הוא קוד ההתחברות שלך ל־sendm8`,
      preheader: (v: { minutes: number }) => `מקלידים אותו בדף ההתחברות. הוא תקף פעם אחת, למשך ${pl(v.minutes, { one: "דקה אחת", two: "שתי דקות", other: `${v.minutes} דקות` })}.`,
      heading: "קוד ההתחברות שלך",
      lead: (v: { email: string }) => `כדי להתחבר בתור ${v.email}, צריך להקליד את הקוד הזה בדף ההתחברות של sendm8.`,
      codeLabel: "קוד התחברות",
      expires: (v: { minutes: number }) => `הוא תקף פעם אחת, למשך ${pl(v.minutes, { one: "דקה אחת", two: "שתי דקות", other: `${v.minutes} דקות` })}.`,
      notYou: "לא ביקשת? אפשר להתעלם מהמייל הזה. אי אפשר להתחבר בלי הקוד, ותוקפו פג מעצמו.",
      footer: "המייל הזה נשלח כי מישהו ביקש להתחבר ל־sendm8 עם הכתובת הזו.",
    },
    signInAttached: {
      subject: "התחברות ל־sendm8",
      preheader: "הכתובת הזו שייכת לחשבון ב־sendm8, ולכן לא נשלחים אליה קודי התחברות.",
      heading: "אפשר להתחבר כמו תמיד.",
      lead: (v: { email: string }) => `מישהו ביקש קוד התחברות ל־sendm8 עבור ${v.email}. הכתובת הזו מקושרת לחשבון ב־sendm8, ולכן אנחנו לא שולחים אליה קודים.`,
      fix: "אפשר להתחבר לחשבון הזה בדרך הרגילה. הטפסים שלו נמצאים שם.",
      button: "למעבר להתחברות",
      notYou: "לא ביקשת? אפשר להתעלם מהמייל הזה. שום דבר לא השתנה.",
      footer: "המייל הזה נשלח כי מישהו ביקש להתחבר ל־sendm8 עם הכתובת הזו.",
    },
  },

  page: {
    languagePage: {
      title: "שפת המיילים",
      heading: "באיזו שפה לכתוב לך?",
      lead: (v: { email: string }) => `אפשר לבחור את השפה של המיילים ש־sendm8 שולח אל ${v.email} על טפסים שעדיין לא משויכים לחשבון.`,
      saved: "נשמר. מעכשיו נכתוב לך בשפה הזו.",
      none: "אין כאן מה לשנות: הטפסים של הכתובת הזו כבר משויכים לחשבון, ומיילים של חשבונות זמינים כרגע רק באנגלית.",
    },
    poweredBy: (v: { sendm8: string }) => `מופעל על ידי ${v.sendm8}`,
    language: "שפה",
    back: (v: { host: string }) => `חזרה אל ${v.host}`,
    goBack: "חזרה",
    expired: {
      title: "תוקף הקישור פג",
      heading: "הקישור הזה כבר עבר זמנו.",
      body: "קישורי אישור תקפים ל־24 שעות ולשימוש אחד. אם כבר שלחנו לך קישור חדש יותר, אפשר להשתמש בו. קישור חדש יישלח עם ההודעה הבאה.",
      resendBody: "קישורי אישור תקפים ל־24 שעות. אפשר לשלוח קישור חדש לאותה כתובת.",
      resend: "לשלוח לי קישור חדש",
      /** Instead of body, for a list's link. */
      listBody: "קישורי אישור תקפים ל־24 שעות ולשימוש אחד. אם כבר שלחנו לך קישור חדש יותר, אפשר להשתמש בו. קישור חדש יישלח עם ההרשמה הבאה.",
    },
    resend: {
      title: "נשלח קישור חדש",
      heading: "כדאי לבדוק את תיבת הדואר.",
      body: "שלחנו קישור אישור חדש לאותה כתובת. הוא תקף ל־24 שעות. אם הוא לא מגיע תוך כמה דקות, כדאי לבדוק בתיקיית הספאם.",
      failedTitle: "הקישור לא נשלח",
      failedHeading: "לא הצלחנו לשלוח קישור חדש.",
      failedBody: "אפשר לנסות שוב מחר. או להתחבר ל־sendm8 עם הכתובת הזו: הטופס יעבור לחשבון שלך וההודעות הממתינות יגיעו.",
      /** Instead of failedBody, for a list. */
      failedBodyList: "אפשר לנסות שוב מחר. או להתחבר ל־sendm8 עם הכתובת הזו: הרשימה תעבור לחשבון שלך, עם כל מי שנרשם.",
    },
    confirm: {
      title: "אישור קבלת הודעות מטופס",
      heading: "להעביר אותן אליך?",
      lead: (v: { email: string }) => `טופס באתר כלשהו רוצה לשלוח את ההודעות שלו אל ${v.email}.`,
      yes: "כן, להעביר",
      no: "זה לא אני, לעצור",
    },
    confirmList: {
      title: "אישור רשימת הרשמה",
      heading: "הרשימה הזו שלך?",
      lead: (v: { email: string }) => `טופס הרשמה באתר כלשהו שומר את רשימת הנרשמים שלו עבור ${v.email}.`,
      yes: "כן, היא שלי",
    },
    confirmedList: {
      heading: "סגרנו. הרשימה שלך פעילה.",
      body: (v: { email: string }) =>
        `הרשימה שייכת עכשיו ל־${v.email}. בימים שאנשים נרשמים יישלח אליך סיכום קצר. sendm8 אף פעם לא שולח מיילים לאנשים ברשימה.`,
      pitch:
        "אחרי התחברות עם המייל הזה אפשר לראות מי נרשם, להסיר את מי שמבקש, ולייצא את הרשימה כקובץ CSV לכלי המייל שלך. זה בחינם: אפשר להתחבר עם Google, GitHub או קוד שנשלח לכתובת הזו.",
      signIn: "להתחבר ולראות את הרשימה",
    },
    declined: {
      title: "נעצר",
      heading: "בוצע. הטופס נעצר.",
      body: (v: { email: string }) =>
        `הטופס הזה כבר לא יכול לשלוח שום דבר אל ${v.email}, ולא נשלח לך עליו מיילים נוספים. ההודעות שהמתינו נמחקו.`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) =>
        `רשימת ההרשמה הזו נעצרה: היא לא מקבלת עוד הרשמות, ולא נשלח אל ${v.email} מיילים נוספים עליה. ההרשמות שנאספו בה נמחקו.`,
      mixedBody: (v: { email: string }) =>
        `הטפסים ורשימות ההרשמה האלה נעצרו, ולא נשלח אל ${v.email} מיילים נוספים עליהם. ההודעות שהמתינו וההרשמות שנאספו ברשימות נמחקו.`,
    },
    unsubscribe: {
      title: "הסרה מרשימת התפוצה",
      heading: "להפסיק לשלוח לכאן את ההודעות מהטפסים?",
      lead: (v: { email: string }) =>
        `sendm8 יפסיק לשלוח אל ${v.email} את ההודעות שהטפסים שלך מקבלים. הן עדיין נשמרות, ואפשר להפעיל שוב את המיילים בהגדרות הטופס אחרי התחברות.`,
      stop: "להפסיק את המיילים",
      done: "בוצע. לא יישלחו עוד מיילים על הודעות.",
      doneBody: (v: { email: string }) =>
        `sendm8 לא ישלח עוד הודעות מהטפסים אל ${v.email}. הן עדיין נשמרות: אפשר להתחבר עם הכתובת הזו כדי לקרוא אותן או להפעיל שוב את המיילים.`,
      stopForm: "לעצור את הטופס הזה?",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "לעצור את הרשימה הזו?",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "להפסיק את הסיכומים היומיים?",
      lead: (v: { email: string }) =>
        `sendm8 יפסיק לשלוח אל ${v.email} את הספירה היומית של מי שנרשם לרשימה שלך. אנשים עדיין יכולים להירשם, והרשימה שומרת אותם. אפשר להתחבר עם הכתובת הזו כדי להפעיל שוב את הסיכומים.`,
      done: "בוצע. לא יישלחו עוד סיכומים יומיים.",
      doneBody: (v: { email: string }) =>
        `sendm8 לא ישלח עוד סיכומים יומיים אל ${v.email}. אנשים עדיין יכולים להירשם: אפשר להתחבר עם הכתובת הזו כדי לראות את הרשימה או להפעיל שוב את הסיכומים.`,
    },
    verdict: {
      title: "ספאם או לא",
      spamHeading: "לסמן את ההודעה הזו כספאם?",
      spamLead: (v: { form: string }) => `היא תעבור לתיקיית הספאם של ${v.form}, וההודעה הבאה מאותו שולח לטופס הזה תגיע לשם בסבירות גבוהה יותר.`,
      spam: "לסמן כספאם",
      notSpamHeading: "להעביר את ההודעה הזו לדואר הנכנס?",
      notSpamLead: (v: { form: string }) => `היא תצא מתיקיית הספאם של ${v.form}, וההודעה הבאה מאותו שולח תיעצר בסבירות נמוכה יותר.`,
      notSpam: "לא ספאם",
      spamDone: "סומנה כספאם.",
      spamDoneBody: (v: { form: string }) => `היא נמצאת עכשיו בתיקיית הספאם של ${v.form}.`,
      notSpamDone: "הועברה לדואר הנכנס.",
      notSpamDoneBody: (v: { form: string }) => `היא נמצאת עכשיו בדואר הנכנס של ${v.form}.`,
      delivering: "אנחנו שולחים לך אותה עכשיו, כמו שהייתה אמורה להגיע.",
      undo: "ביטול",
      stuckHeading: "אי אפשר להעביר את ההודעה הזו מכאן.",
      stuckBody: "היא מעוכבת לבדיקה, או שהיא כבר לא בדואר הנכנס וגם לא בספאם. אפשר להתחבר כדי לראות אותה.",
      expired: "קישורים לסימון הודעה תקפים לחודש. אפשר להתחבר ולהעביר אותה מלוח הבקרה.",
      signIn: "להתחבר",
    },
    formEmails: {
      title: "מיילים מהטופס הזה",
      stopHeading: (v: { form: string }) => `להפסיק את המיילים מהטופס ${v.form}?`,
      stopLead: (v: { form: string; email: string }) => `sendm8 יפסיק לשלוח אל ${v.email} את ההודעות שהטופס ${v.form} מקבל. ההודעות עדיין נשמרות, הטפסים האחרים שלך ממשיכים לשלוח מיילים, ואותו קישור מפעיל את המיילים מחדש.`,
      stop: "להפסיק את המיילים מהטופס הזה",
      offHeading: (v: { form: string }) => `המיילים מהטופס ${v.form} כבויים.`,
      offBody: (v: { email: string }) => `הודעות חדשות עדיין נשמרות, רק לא נשלחות במייל. אפשר להתחבר עם ${v.email} כדי לקרוא אותן. התחרטת? אפשר להפעיל אותם מחדש כאן, בכל זמן, עם אותו קישור.`,
      resume: "להפעיל מחדש את המיילים",
      onHeading: (v: { form: string }) => `המיילים מהטופס ${v.form} פועלים שוב.`,
      onBody: (v: { email: string }) => `הודעות חדשות יישלחו שוב אל ${v.email}. הודעות שהגיעו בזמן שהמיילים היו כבויים לא נשלחו: אפשר להתחבר עם הכתובת הזו כדי לקרוא אותן.`,
      signIn: "להתחבר ולקרוא הודעות",
      claimedHeading: "הטופס הזה שייך עכשיו לחשבון.",
      claimedBody: "אפשר להפעיל או לכבות את המיילים שלו בהגדרות ההתראות של הטופס, אחרי התחברות.",
      settings: "לפתוח את הגדרות ההתראות",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "סיכומים יומיים לרשימה הזו",
      stopHeading: (v: { list: string }) => `להפסיק את הסיכומים היומיים לרשימה ${v.list}?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 יפסיק לשלוח אל ${v.email} את הספירה היומית של מי שנרשם לרשימה ${v.list}. אנשים עדיין יכולים להירשם והרשימה שומרת אותם, ואותו קישור מפעיל את הסיכומים מחדש.`,
      stop: "להפסיק את הסיכומים האלה",
      offHeading: (v: { list: string }) => `הסיכומים היומיים לרשימה ${v.list} כבויים.`,
      offBody: (v: { email: string }) =>
        `אנשים עדיין יכולים להירשם והרשימה שומרת אותם. אפשר להתחבר עם ${v.email} כדי לראות מי נרשם. התחרטת? אפשר להפעיל את הסיכומים מחדש כאן, בכל זמן, עם אותו קישור.`,
      resume: "להפעיל מחדש את הסיכומים",
      onHeading: (v: { list: string }) => `הסיכומים היומיים לרשימה ${v.list} פועלים שוב.`,
      onBody: (v: { email: string }) => `בימים שאנשים נרשמים, יישלח שוב סיכום אל ${v.email}.`,
      claimedHeading: "הרשימה הזו שייכת עכשיו לחשבון.",
      claimedBody: "אפשר להפעיל או לכבות את הסיכום היומי שלה בהגדרות הרשימה, אחרי התחברות.",
      dashboard: "לפתוח את לוח הבקרה",
    },
    confirmed: {
      title: "אושר",
      heading: "סגרנו. הדואר בדרך.",
      body: (v: { email: string }) => `מעכשיו ההודעות יגיעו אל ${v.email}, החל מאלה שהמתינו.`,
      pitch:
        "אחרי התחברות עם המייל הזה, הטופס עובר לחשבון: כל ההודעות שמורות במקום אחד, תיקיית ספאם שאפשר לבדוק, והתראות ב־Discord, ב־Slack או ב־Telegram אם רוצים. זה בחינם: אפשר להתחבר עם Google, GitHub או קוד שנשלח לכתובת הזו.",
      signIn: "להתחבר ולראות את ההודעות",
    },
    goLive: {
      heading: "נשאר רק דבר אחד: האתר שלך",
      body: "עדיין לא קיבלנו הודעה מהאתר שלך. אם הטופס כבר נמצא בו, כדאי לשלוח הודעת בדיקה מהאתר שפורסם. אם לא, אפשר לתת את הטקסט הזה לכלי הבינה המלאכותית שלך או למי שבונה את האתר:",
      html: "או להוסיף את הטופס בעצמך עם HTML",
    },
    openDashboard: {
      button: "לפתוח את לוח הבקרה",
      note: (v: { email: string; minutes: number }) => `מחבר אותך בתור ${v.email}, בלי סיסמה. הכפתור עובד ${pl(v.minutes, { one: "דקה אחת", two: "שתי דקות", other: `${v.minutes} דקות` })}.`,
      pitch: "לטופס שלך מצורף גם לוח בקרה בחינם: כל ההודעות במקום אחד, תיקיית ספאם שאפשר לבדוק, ואם רוצים גם התראות ב־Discord,‏ Slack או Telegram.",
      listPitch: "לרשימה שלך מצורף גם לוח בקרה בחינם: לראות מי נרשם, להסיר את מי שמבקש, ולייצא את הרשימה כ־CSV לכלי המייל שלך.",
      signedInOther: (v: { email: string; current: string }) =>
        `התחברת בתור ${v.current}. כדי להעביר לחשבון הזה את הטפסים והרשימות של ${v.email}, אפשר להוסיף את הכתובת בהגדרות, בקטע "כתובות מייל".`,
      attached: (v: { email: string }) => `${v.email} שייכת לחשבון ב־sendm8. אפשר להתחבר לחשבון הזה בדרך הרגילה.`,
      title: "התחברות",
      expiredHeading: "תוקף הכפתור הזה פג.",
      expiredBody: "הוא עובד פעם אחת, לכמה דקות אחרי האישור. אפשר להתחבר בדרך אחרת: עם GitHub,‏ Google או קוד שנשלח אליך במייל.",
      attachedHeading: "אפשר להתחבר כמו תמיד.",
      signedInHeading: "התחברת לחשבון אחר.",
      signIn: "התחברות",
    },
    heardFrom: {
      title: "איך שמעת על sendm8?",
      oneTap: "לא חובה, נגיעה אחת.",
      choices: {
        search: "מנוע חיפוש",
        ai_tool: "כלי AI (ChatGPT, Claude, Lovable ועוד)",
        github: "GitHub",
        social: "רשתות חברתיות",
        friend: "חברים או עמיתים לעבודה",
        article: "פוסט בבלוג או כתבה",
        other: "משהו אחר",
      },
      thanks: "תודה, זה עוזר.",
      whichOne: "איזה מהם?",
      optional: "(לא חובה)",
      orTypeAnother: "או להקליד אחר",
      anythingToAdd: "משהו להוסיף?",
      placeholderFriend: "למי להגיד תודה?",
      placeholderAi: "איזה?",
      placeholderOther: "איזה אתר, פוסט או אדם?",
      save: "לשמור",
      saved: "נשמר",
      expiredHeading: "השאלה הזו נסגרה.",
      expiredBody: "היא פתוחה לכמה דקות אחרי האישור, ומקבלת תשובה אחת. מה שאישרת פעיל בכל מקרה.",
    },
    challenge: {
      title: "בדיקה קצרה",
      heading: "בדיקה קצרה.",
      lead: (v: { form: string }) => `ההודעה שלך אל ${v.form} מוכנה לשליחה. רק צריך לוודא שמדובר באדם.`,
      noScript: "הבדיקה הזו דורשת JavaScript. יש להפעיל אותו ולטעון את הדף מחדש.",
      send: "לשלוח את ההודעה",
      tooMany: "יותר מדי ניסיונות. כדאי לחכות דקה ולנסות שוב.",
      unavailable: "לא הצלחנו להריץ את הבדיקה כרגע. אפשר לנסות שוב.",
      failed: "הבדיקה לא עברה. אפשר לנסות שוב.",
      expiredTitle: "תוקף הקישור פג",
      expiredHeading: "תוקף הבדיקה פג.",
      expiredBody: "יש לחזור לטופס ולשלוח את ההודעה שוב.",
    },
    ownForm: {
      title: "ספאם דרך הטופס שלך?",
      heading: "מגיע אליך ספאם דרך הטופס?",
      lead: "הקישור הזה הגיע במייל מ-sendm8 על הודעה שנשלחה דרך הטופס שלך. דיווח על שימוש לרעה מדווח על הטופס עצמו, לא על מי שמילא אותו, ולכן הוא לא יעצור את הספאם.",
      fix: "אפשר להתחבר עם הכתובת שאליה מגיעים המיילים האלה. זה בחינם, והטופס שלך נמצא שם עם תיקיית ספאם: מעבירים אליה ספאם, ובפעם הבאה נזהה את השולח הזה מהר יותר. אפשר גם לקבל את המיילים האלה בסיכום יומי, או לכבות אותם.",
      signIn: "להתחבר ולטפל בזה",
      misused: "הטופס עצמו משמש לפישינג, להונאה או לשימוש לרעה אחר?",
      report: "לדווח על הטופס",
    },
    error: {
      title: "ההודעה לא נשלחה",
      heading: "זה לא עבר.",
      slowDown: "רגע, לאט לאט.",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "ההרשמה לא נשלחה",
    },
  },

  visitor: {
    rate_limited: "רגע, לאט יותר. יותר מדי שליחות, אפשר לנסות שוב בעוד דקה.",
    form_not_found: "הטופס הזה לא קיים. כדאי לבדוק את כתובת ה־action של הטופס.",
    form_disabled: "הטופס הזה הושבת.",
    form_paused: "הטופס הזה לא מקבל הודעות כרגע.",
    origin_not_allowed: "הטופס הזה לא מקבל הודעות מהאתר הזה.",
    blocked: "השליחה הזו נחסמה.",
    site_blocked: "שליחות מהאתר הזה נחסמו.",
    new_endpoints_paused: "יצירת כתובות דוא״ל חדשות מושהית כרגע, ולכן ההודעה לא נשלחה. נסו שוב מאוחר יותר.",
    domain_bouncing: "המיילים שלנו לדומיין של הכתובת הזו חוזרים היום, ולכן יצירת כתובות דוא״ל חדשות בו מושהית עד חצות UTC וההודעה לא נשלחה. כדאי לבדוק שהכתובת נכונה, או לנסות שוב מחר.",
    quota_exceeded: "הטופס הזה הגיע למכסת ההודעות החודשית שלו.",
    captcha_unavailable: "לא הצלחנו לבדוק את ה־CAPTCHA כרגע. אפשר לנסות שוב.",
    captcha_failed: "יש להשלים את ה־CAPTCHA ולנסות שוב.",
    too_many_new_forms: "יותר מדי טפסים חדשים כרגע. אפשר לנסות שוב מחר.",
    tor_not_allowed: "הטופס הזה לא מקבל שליחות דרך Tor. אפשר לשלוח שוב בלי Tor.",
    unconfirmed_forms_waiting: "לכתובת המייל הזו כבר יש טפסים חדשים שמחכים לאישור. אפשר לאשר אותם דרך הקישורים במיילים ששלחנו אליה (כדאי לבדוק גם בספאם), או להתחבר ל-sendm8 עם הכתובת הזו, ואז לנסות שוב.",
    new_forms_paused: "בשעה האחרונה נוצרו ב-sendm8 יותר מדי טפסים חדשים, ולכן יצירת טפסים חדשים מושהית. אפשר לנסות שוב בעוד שעה, או להתחבר ל-sendm8 וליצור טופס עכשיו.",
    inbox_declined: "הבעלים של כתובת המייל הזו ביקשו שלא נשלח אליה הודעות מטפסים. אם זה אתם, אפשר להתחבר ל-sendm8 עם הכתובת הזו כדי להגדיר טפסים.",
    internal_error: "משהו השתבש אצלנו. אפשר לנסות שוב.",
    invalid_email: "יש להזין כתובת מייל תקינה.",
    list_not_found: "רשימת ההרשמה הזו לא קיימת. כדאי לבדוק את כתובת ה־action של הטופס.",
    list_paused: "הרשימה הזו לא מקבלת הרשמות כרגע.",
    list_full: "הרשימה הזו מלאה ולא מקבלת הרשמות חדשות.",
    list_waiting: "הרשימה הזו חדשה, והיא לא יכולה לקבל הרשמות נוספות עד שהבעלים שלה יאשרו אותה. כדאי לנסות שוב מאוחר יותר.",
    email_required: "יש להזין כתובת מייל.",
    disposable_email: (v: { domain: string }) => `יש להשתמש בכתובת קבועה: כתובות של ${v.domain} הן זמניות.`,
    payload_too_large: (v: { size: string }) => `גודל ההודעה מוגבל ל־${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `השדה "${v.field}" ארוך מדי (עד ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `הקובץ "${v.file}" גדול מדי. גודל קובץ מוגבל ל־${v.size}.`,
    too_many_files: (v: { n: number }) =>
      `אפשר לצרף עד ${pl(v.n, { one: "קובץ אחד", two: "שני קבצים", other: `${v.n} קבצים` })}.`,
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "רגע, לאט יותר. יותר מדי הרשמות, אפשר לנסות שוב בעוד דקה.",
    origin_not_allowed: "הרשימה הזו לא מקבלת הרשמות מהאתר הזה.",
    blocked: "ההרשמה הזו נחסמה.",
    site_blocked: "הרשמות מהאתר הזה נחסמו.",
    tor_not_allowed: "הרשימה הזו לא מקבלת הרשמות דרך Tor. אפשר לנסות שוב בלי Tor.",
    new_endpoints_paused: "יצירת רשימות חדשות מושהית כרגע, ולכן ההרשמה לא בוצעה. אפשר לנסות שוב מאוחר יותר.",
    domain_bouncing: "המיילים שלנו לדומיין של בעל הרשימה חוזרים היום, ולכן יצירת רשימות חדשות בו מושהית עד חצות UTC וההרשמה לא בוצעה. אפשר לנסות שוב מחר.",
    too_many_new_forms: "יותר מדי טפסים ורשימות חדשים כרגע, ולכן הרשימה החדשה הזו עוד לא יכולה להתחיל וההרשמה לא בוצעה. אפשר לנסות שוב מחר.",
    new_forms_paused:
      "בשעה האחרונה נוצרו ב־sendm8 יותר מדי טפסים ורשימות חדשים, ולכן יצירת חדשים מושהית וההרשמה לא בוצעה. אפשר לנסות שוב בעוד שעה, או להתחבר ל־sendm8 וליצור רשימה עכשיו.",
    unconfirmed_forms_waiting:
      "לכתובת המייל הזו כבר יש טפסים או רשימות חדשים שמחכים לאישור. אפשר לאשר אותם דרך הקישורים במיילים ששלחנו אליה (כדאי לבדוק גם בספאם), או להתחבר ל־sendm8 עם הכתובת הזו, ואז לנסות שוב.",
    inbox_declined: "הבעלים של כתובת המייל הזו ביקשו שלא ננהל עבורה רשימות הרשמה. אם זה אתם, אפשר להתחבר ל־sendm8 עם הכתובת הזו כדי להגדיר רשימה.",
    payload_too_large: (v: { size: string }) => `גודל ההרשמה מוגבל ל־${v.size}.`,
  },

  thanks: {
    language: "שפה",
    title: "תודה",
    titleNamed: "תודה · {name}",
    sent: "ההודעה נשלחה",
    headingStrong: "תודה.",
    heading: "ההודעה שלך בדרך.",
    body: "היא הועברה למי שמנהל את האתר. אם יהיה צורך לחזור אליך, ייעשה שימוש בפרטים שמסרת.",
    bodyNamed: "היא הועברה אל {name}. אם יהיה צורך לחזור אליך, ייעשה שימוש בפרטים שמסרת.",
    pendingHeading: "ההודעה שלך נשמרה.",
    pending: "הטופס הזה חדש, ולכן ההודעה תועבר ברגע שמי שמנהל את האתר יאשר את כתובת המייל שלו.",
    ownerSent: "זה הטופס שלך? שלחנו אליך במייל קישור לאישור. כדאי לבדוק בתיבת הדואר הנכנס ובתיקיית הספאם.",
    ownerSending: "זה הטופס שלך? אנחנו שולחים אליך עכשיו במייל קישור לאישור. כדאי לבדוק בתיבת הדואר הנכנס ובתיקיית הספאם.",
    listSent: "נרשמת",
    listHeading: "הצטרפת לרשימה.",
    listBody: "תודה על ההרשמה.",
    listBodyNamed: "תודה על ההרשמה לרשימה של {name}.",
    listPosition: "המקום שלך ברשימה: {n}.",
    listOwnerSent: "זו הרשימה שלך? שלחנו אליך במייל קישור לאישור. כדאי לבדוק בתיבת הדואר הנכנס ובתיקיית הספאם.",
    listOwnerSending: "זו הרשימה שלך? אנחנו שולחים אליך עכשיו במייל קישור לאישור. כדאי לבדוק בתיבת הדואר הנכנס ובתיקיית הספאם.",
    back: "חזרה",
    backTo: "חזרה אל {host}",
    received: "התקבלה: {time}",
    justNow: "עכשיו",
    ref: "אסמכתה",
    poweredBy: "מופעל על ידי {sendm8}",
    report: "דיווח על שימוש לרעה",
  },
};
