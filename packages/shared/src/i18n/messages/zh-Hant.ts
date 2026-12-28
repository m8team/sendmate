import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("zh-Hant");
const messages = (n: number) => pl(n, { other: `${n} 則訊息` });
const responses = (n: number) => pl(n, { other: `${n} 則新回覆` });
/** "the message" / "these messages": Chinese has no plural, but the pronoun choice still follows the count. */
const these = (n: number) => (n === 1 ? "這則訊息" : "這些訊息");
const on = (site: string | null) => (site ? ` ${site} 上` : "");
const people = (n: number) => pl(n, { other: `${n} 人` });
const newSignUps = (n: number) => pl(n, { other: `${n} 筆新登記` });
const signUps = (n: number) => pl(n, { other: `${n} 筆登記` });

export const zhHant: Messages = {
  languageName: "繁體中文",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "變更",
    notification: {
      subject: (v: { form: string }) => `新的表單回覆：${v.form}`,
      testPrefix: "[測試]",
      testTag: "測試",
      preheader: (v: { form: string }) => `${v.form} 收到一則新回覆。`,
      heading: (v: { form: string }) => `${v.form} 有新訊息囉。`,
      newMessage: (v: { site: string | null }) => (v.site ? `${v.site} 的表單收到新訊息` : "您的表單收到新訊息"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}，來自 ${v.site}` : v.when),
      message: "訊息",
      leftBlank: "未填寫",
      noFields: "沒有送出任何欄位。",
      attachments: "附件",
      attachmentsNote: "下載連結一週後失效，檔案會保留在您的儀表板中。",
      claim: (v: { email: string }) =>
        `這個表單還沒歸到任何帳號底下。使用 ${v.email} 登入，它就會移進您的帳號：每則訊息都會保留，還有垃圾訊息匣，想要的話也能在 Discord 或 Slack 收到通知。完全免費。`,
      signIn: "登入 sendm8",
      reply: (v: { email: string }) => `直接回覆這封郵件，就能回覆 ${v.email}。`,
      open: "在 sendm8 開啟",
      settings: "通知設定",
      report: "檢舉濫用",
      markSpam: "標記為垃圾訊息",
      stopForm: "停止這個表單的郵件",
      inviteHeading: "看來已經有訪客找到您的表單了。",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `使用 ${v.email} 免費登入（用 Google、GitHub 或電子郵件驗證碼，一分鐘搞定），表單就會移進帳號：每月上限從 ${v.limit} 筆提高到 ${v.accountLimit} 筆，有可搜尋、可匯出 CSV 的收件匣，有可以查看的垃圾訊息匣，還能用 webhook 或在 Discord、Slack、Telegram 收到通知。`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `確認接收 ${v.site} 的表單回覆` : "確認接收表單回覆"),
      preheader: (v: { waiting: number }) => `有 ${messages(v.waiting)}正在等您。確認後就會寄給您。`,
      tag: "等您收件",
      heading: "有信在等您。",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site} 上` : ""}有個表單設定透過 sendm8 將回覆寄到 ${v.email}。目前有 ${messages(v.waiting)}在等待。`,
      scriptedHeading: "有人幫您設定了一個表單。",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `有個 AI 助理或設定腳本剛剛幫您${v.site ? `在 ${v.site} 上` : ""}設定了一個表單，並送出了一則測試訊息。這個表單使用 sendm8：訪客透過表單送出的內容會以電子郵件轉寄給您。確認後，來自您網站的訊息就會寄到 ${v.email}。`,
      claimedSite: (v: { site: string }) => `設定者表示這個表單是給 ${v.site} 用的。我們沒有核實過這點。`,
      button: "確認並接收",
      notMe: "不是我",
      notExpecting: (v: { notMe: string }) => `沒料到會收到這封信？請開啟連結並選擇「${v.notMe}」。我們會停用該表單，之後不會再為此寄信給您。`,
      tip: (v: { endpoint: string }) => `小提醒：若不想讓您的電子郵件地址出現在網頁原始碼中，可以改用 ${v.endpoint} 作為表單的 action。`,
      footer: "因為有人送出表單時填了這個地址，您才會收到這封信，而且只會收到這一次。連結將於 24 小時後失效。",
      linkLabel: "確認（或表明不是您）",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `確認 ${v.site} 的登記名單` : "確認您的登記名單"),
      preheader: (v: { waiting: number }) => `目前已有 ${people(v.waiting)}登記。請確認這份名單是您的。`,
      tag: "等您確認",
      heading: "有人正在登記加入您的名單。",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site} 上` : ""}有個登記表單透過 sendm8 為 ${v.email} 保存名單。目前已有 ${people(v.waiting)}登記。`,
      scriptedHeading: "有人幫您設定了一份登記名單。",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `有個 AI 助理或設定腳本幫您${v.site ? `在 ${v.site} 上` : ""}設定了一份登記名單（例如候補名單或電子報訂閱欄），並登記了一個測試地址。sendm8 會為 ${v.email} 保存這份名單，方便您匯出。`,
      claimedSite: (v: { site: string }) => `設定者表示這份名單是給 ${v.site} 用的。我們沒有核實過這點。`,
      button: "確認名單",
      notExpecting: (v: { notMe: string }) =>
        `沒料到會收到這封信？請開啟連結並選擇「${v.notMe}」。我們會停用這份名單、刪除其中的登記，之後不會再為此寄信給您。`,
      noEmail: "sendm8 絕不會寄信給名單上的人。使用這個地址登入，就能查看誰登記了，並把名單匯出到您自己的電子郵件工具。",
      footer: "因為有登記表單把這個地址填為名單擁有者，您才會收到這封信，而且只會收到這一次。連結將於 24 小時後失效。",
    },
    listSummary: {
      subject: (v: { total: number }) => `您的 sendm8 名單：${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `過去 24 小時有 ${newSignUps(v.total)}。`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}。`,
      intro: "以下是您的名單在過去 24 小時的成長情形。",
      growth: (v: { added: string; total: string }) => `新增 ${v.added}，共 ${v.total}`,
      open: "開啟您的名單",
      unclaimed: (v: { email: string }) => `使用 ${v.email} 登入，就能查看誰登記了並匯出名單。完全免費。`,
      signIn: "登入查看名單",
      noEmail: "sendm8 絕不會寄信給名單上的人：請匯出名單，再用您自己的電子郵件工具聯絡他們。",
      footer: "每天最多一封，只在有人登記的日子寄出。",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "停止這些摘要",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `仍在等待：${v.site ? `${v.site} 上的 ` : ""}${messages(v.waiting)}`,
      preheader: (v: { waiting: number }) => `有 ${messages(v.waiting)}在等待。確認後就會寄給您。這是唯一一次提醒。`,
      tag: "提醒",
      heading: "您表單的信件快堆積如山了。",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `我們在 ${v.date} 詢問過 ${v.email} 是否要接收${on(v.site)}某個表單的回覆，但一直沒收到答覆，目前已有 ${messages(v.waiting)}在等待。`,
      notYours: (v: { notMe: string }) => `不是您的？開啟連結並選擇「${v.notMe}」，該表單就會永久停用。`,
      footer: "這個表單我們只會提醒這一次。連結將於 24 小時後失效。",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `仍在等待：${v.site ? `${v.site} 上的 ` : ""}${signUps(v.waiting)}`,
      preheader: (v: { waiting: number }) => `目前已有 ${people(v.waiting)}登記。請確認這份名單是您的。這是唯一一次提醒。`,
      tag: "提醒",
      heading: "您的名單還在等您確認。",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `我們在 ${v.date} 詢問過${on(v.site)}某份登記名單是否屬於 ${v.email}，但一直沒收到答覆，目前已有 ${people(v.waiting)}登記。`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) => `在您確認之前，這份名單最多保留 ${v.limit} 人。超過之後，再來登記的人會被告知稍後再試。`,
      notYours: (v: { notMe: string }) => `不是您的？開啟連結並選擇「${v.notMe}」，我們會停用這份名單並刪除其中的登記。`,
      footer: "這份名單我們只會提醒這一次。連結將於 24 小時後失效。",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full ? `您${on(v.site)}的表單已達本月上限` : `您${on(v.site)}的表單已用掉 ${v.limit} 筆免費回覆中的 ${v.used} 筆`,
      preheader: (v: { full: boolean }) => (v.full ? "新的回覆目前會被拒收。登入即可解除上限。" : "趁額度用完前，登入解除上限吧。"),
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "已達上限" : `已用 ${v.used}/${v.limit}`),
      heading: (v: { full: boolean }) => (v.full ? "您的表單已達本月上限。" : "您的表單越來越受歡迎了。"),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `您${on(v.site)}的 sendm8 表單本月 ${v.limit} 筆免費回覆已全數用完，因此在下個月 1 日或您登入之前，新的回覆都會被拒收。`
          : `沒有帳號的表單每月可免費接收 ${v.limit} 筆回覆，您${on(v.site)}的 sendm8 表單已用了 ${v.used} 筆。達到 ${v.limit} 筆後，新的回覆將被拒收。`,
      fix: (v: { email: string; accountLimit: string }) =>
        `使用 ${v.email} 登入完全免費，一分鐘就能搞定（可用 Google、GitHub 或電子郵件驗證碼），上限會提高到每月 ${v.accountLimit} 筆。您的表單會移進儀表板，所有回覆一覽無遺，還能搜尋、匯出 CSV，也能傳送到 Discord、Slack、Telegram 或 webhook。`,
      instant: (v: { perDay: number; hour: string }) => `沒有帳號時，每天只會寄出 ${v.perDay} 封即時通知信，其餘的會在 ${v.hour} 彙整成一封摘要寄出。`,
      button: "登入並解除上限",
      otherAddress: "無法用這個地址登入嗎？先用任何帳號登入，再到「設定」→「電子郵件地址」新增這個地址。驗證完成後，表單就會移進您的帳號。",
      footer: "每個表單每月最多寄送兩次這類通知：一次在接近上限時，一次在達到上限時。",
    },
    spam: {
      subject: (v: { total: number }) => `有 ${messages(v.total)}進了您的垃圾訊息匣`,
      headline: (v: { total: number }) => `本週有 ${messages(v.total)}被歸為垃圾訊息。`,
      keptOut: (v: { total: number }) => `我們已將${these(v.total)}擋在您的收件匣之外。`,
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${v.total === 1 ? "它看起來" : "它們看起來都"}明顯是垃圾訊息，不過過濾器也可能誤判。`
          : v.borderline === 1
            ? `${v.total === 1 ? "不過這則" : "其中一則"}不太好判斷，值得快速看一下。`
            : `其中 ${v.borderline} 則不太好判斷，值得快速看一下。`,
      inSpam: (v: { n: number }) => pl(v.n, { other: `${v.n} 則垃圾訊息` }),
      closeCalls: (v: { n: number }) => pl(v.n, { other: `${v.n} 則難以判定` }),
      reviewFolder: "查看此表單的垃圾訊息匣",
      reviewButton: "查看垃圾訊息",
      unclaimed: (v: { total: number }) => `使用這個電子郵件地址登入，即可查看${these(v.total)}，並將正常的訊息移回收件匣。`,
      signInButton: "登入查看",
      footer: (v: { days: number }) => `這封信每週最多寄一次，而且只在有訊息進入垃圾訊息匣時才會寄出。垃圾訊息會保留 ${v.days} 天，之後刪除。`,
      notSpam: "不是垃圾訊息",
      notSpamHint: "下面列出了最難判斷的幾則。其中有真正的訊息嗎？點它的「不是垃圾訊息」連結，它就會移回收件匣並寄給您。",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} 即將達到每月上限`,
      preheader: "達到上限後，新的提交會被拒絕，直到下個月 1 日。",
      tag: "接近上限",
      heading: "有表單即將達到每月上限。",
      lead: (v: { limit: string }) => `每個表單每個日曆月（UTC）最多接收 ${v.limit} 則提交。本月到目前為止：`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}：${v.used} / ${v.limit}`,
      atCap: "達到上限後，新的提交會直接被拒絕，不會排隊：訪客會看到表單已達每月上限的錯誤訊息。計數在每月 1 日重新開始。",
      fix: "垃圾訊息也會計入。如果有機器人在填寫表單，它的垃圾訊息匣會顯示出來；在表單設定中加入蜜罐欄位、驗證碼或允許的網站清單就能擋下它。如果訊息都是真的而您需要更多，可以自行架設 sendm8，沒有這個上限。",
      button: "查看它的垃圾訊息匣",
      footer: "這封郵件每月最多寄送一次。",
    },
    needMore: {
      ask: "需要更多？",
      tell: "告訴我們您想要哪些額外功能，以及是否願意每月支付約 12 美元",
      subject: "需要更多 sendm8 額度",
      need: "您想要哪些：自動回覆您的訪客、移除 sendm8 品牌標示，還是更高的額度？這些功能目前都還沒有，現在免費的一切仍會維持免費。",
      pay: "您願意為此每月支付約 12 美元嗎？",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `您的 sendm8 檔案儲存空間：已用 ${v.used}，共 ${v.limit}`,
      tag: "儲存空間",
      heading: "您的檔案儲存空間快滿了。",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `透過您的表單上傳的檔案占用了帳號 ${v.limit} 空間中的 ${v.used}。`
          : `透過您的表單上傳的檔案占用了無帳號表單 ${v.limit} 空間中的 ${v.used}。`,
      atCap: "存滿後，訊息仍會照常送達，但隨附的檔案不會保存。",
      fixAccount: "刪除不再需要的訊息，其檔案也會一併刪除，進而釋出空間。",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `用 ${v.email} 免費登入後，新檔案將計入帳號的 ${v.accountLimit} 空間。您也可以在那裡刪除舊訊息，釋出其檔案占用的空間。`,
      buttonAccount: "開啟您的表單",
      buttonUnclaimed: "登入",
      footer: "儲存空間使用超過 80% 期間，這封郵件每月最多寄送一次。",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list} 已額滿` : `${v.list} 快額滿了`),
      preheader: (v: { full: boolean }): string => (v.full ? "新的登記目前會被拒收。" : "額滿之後，新的登記會被拒收。"),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "已額滿" : `${v.count}/${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "您的名單已額滿。" : "您的名單快額滿了。"),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `${v.list} 已有 ${v.limit} 人，達到它能容納的上限。新的登記目前會被拒收：想登記的人會看到名單已額滿的訊息。`
          : `${v.list} 已有 ${v.count} 人，最多可容納 ${v.limit} 人。達到上限後，新的登記會被拒收：想登記的人會看到名單已額滿的訊息。`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `使用 ${v.email} 免費登入，名單就會移進帳號，最多可容納 ${v.accountLimit} 人。您可以在那裡查看誰登記了，並匯出名單。`,
      fixAccount: "匯出名單，移除不再需要留在名單上的人，或把名單移到您自己的電子郵件工具。如果需要更大的名單，可以自行架設 sendm8，沒有這個上限。",
      buttonUnclaimed: "登入並解除上限",
      buttonAccount: "開啟您的名單",
      footer: "每份名單每月最多寄送兩次這類通知：一次在快額滿時，一次在額滿時。",
    },
    digest: {
      subject: (v: { total: number }) => `您的 sendm8 摘要：${responses(v.total)}`,
      preheader: (v: { total: number }) => `今天有 ${responses(v.total)}。`,
      heading: (v: { total: number }) => `${responses(v.total)}。`,
      intro: "以下是上次摘要之後收到的內容。",
      more: (v: { n: number }) => `……另有 ${v.n} 則，請到儀表板查看。`,
      noFields: "（沒有欄位）",
      footer: "想即時收到通知？加入您自己的 Resend 金鑰，即時通知信就不限數量。",
      settings: "電子郵件設定",
      instantCap: (v: { perDay: number }) =>
        `為什麼是摘要？您一天內的即時郵件達到了 ${v.perDay} 封，這是 sendm8 共用寄件服務的每日上限，所以其餘訊息都彙整到這封郵件裡。`,
      instantCapFix: "使用您自己的 Resend 金鑰即可解除上限（儀表板中的「Email & BYOK」）。Discord、Slack、Telegram 和 Webhook 從不受限。",
      instantCapFixUnclaimed: "免費登入後，您可以加入自己的 Resend 金鑰來解除上限，或透過從不受限的 Discord、Slack、Telegram 或 Webhook 接收每一則訊息。",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} 是您的 sendm8 登入驗證碼`,
      preheader: (v: { minutes: number }) => `請在登入頁面輸入。只能使用一次，${`${v.minutes} 分鐘`}內有效。`,
      heading: "您的登入驗證碼",
      lead: (v: { email: string }) => `在 sendm8 登入頁面輸入這組驗證碼，即可以 ${v.email} 的身分登入。`,
      codeLabel: "登入驗證碼",
      expires: (v: { minutes: number }) => `只能使用一次，${`${v.minutes} 分鐘`}內有效。`,
      notYou: "不是您申請的嗎？忽略這封郵件即可。沒有驗證碼誰都無法登入，驗證碼也會自動失效。",
      footer: "有人申請用這個地址登入 sendm8，所以您收到了這封郵件。",
    },
    signInAttached: {
      subject: "登入 sendm8",
      preheader: "這個地址屬於一個 sendm8 帳號，所以不會收到登入驗證碼。",
      heading: "請用您平常的方式登入。",
      lead: (v: { email: string }) => `有人為 ${v.email} 申請了 sendm8 登入驗證碼。這個地址已連結到一個 sendm8 帳號，所以我們不會寄驗證碼給它。`,
      fix: "請用您平常的方式登入那個帳號，表單都在那裡。",
      button: "前往登入",
      notYou: "不是您申請的嗎？忽略這封郵件即可，什麼都沒有改變。",
      footer: "有人申請用這個地址登入 sendm8，所以您收到了這封郵件。",
    },
  },

  page: {
    languagePage: {
      title: "郵件語言",
      heading: "我們該用哪種語言寫信給您？",
      lead: (v: { email: string }) => `選擇 sendm8 寄到 ${v.email} 的郵件所使用的語言（適用於尚未加入帳號的表單）。`,
      saved: "已儲存。之後我們會用這個語言寫信給您。",
      none: "這裡沒有可變更的項目：這個地址的表單已加入帳號，帳號郵件目前只有英文版。",
    },
    poweredBy: (v: { sendm8: string }) => `由 ${v.sendm8} 提供技術支援`,
    language: "語言",
    back: (v: { host: string }) => `返回 ${v.host}`,
    goBack: "返回上一頁",
    expired: {
      title: "連結已失效",
      heading: "這個連結已經過期了。",
      body: "確認連結的有效期限為 24 小時，且只能使用一次。如果您已收到較新的連結，請使用那一個。下次有人送出表單時，會再寄一個新連結。",
      resendBody: "確認連結的有效期限為 24 小時。我們可以寄一個新連結到同一個地址。",
      resend: "寄給我新連結",
      /** Instead of body, for a list's link. */
      listBody: "確認連結的有效期限為 24 小時，且只能使用一次。如果您已收到較新的連結，請使用那一個。下次有人登記時，會再寄一個新連結。",
    },
    resend: {
      title: "已寄出新連結",
      heading: "請查看收件匣。",
      body: "我們已將新的確認連結寄到同一個地址，有效期限為 24 小時。如果幾分鐘後還沒收到，請查看垃圾郵件。",
      failedTitle: "未寄出連結",
      failedHeading: "我們無法寄出新連結。",
      failedBody: "請明天再試一次。或是用這個地址登入 sendm8：表單會移到您的帳號中，等待中的訊息也會送達。",
      /** Instead of failedBody, for a list. */
      failedBodyList: "請明天再試一次。或是用這個地址登入 sendm8：名單會連同所有登記的人一起移到您的帳號中。",
    },
    confirm: {
      title: "確認接收表單回覆",
      heading: "要把這些寄給您嗎？",
      lead: (v: { email: string }) => `有個網站表單想把回覆寄到 ${v.email}。`,
      yes: "是，請寄給我",
      no: "不是我，停止寄送",
    },
    confirmList: {
      title: "確認登記名單",
      heading: "這份名單是您的嗎？",
      lead: (v: { email: string }) => `有個網站的登記表單正在為 ${v.email} 保存登記名單。`,
      yes: "是，是我的",
    },
    confirmedList: {
      heading: "搞定，您的名單已啟用。",
      body: (v: { email: string }) => `這份名單現在屬於 ${v.email}。有人登記的日子，您會收到一封簡短的摘要。sendm8 絕不會寄信給名單上的人。`,
      pitch:
        "使用這個電子郵件地址登入，就能查看誰登記了、依要求移除任何人，並把名單匯出為 CSV，用於您自己的電子郵件工具。完全免費：用 Google、GitHub 或寄到這個地址的驗證碼登入。",
      signIn: "登入查看名單",
    },
    declined: {
      title: "已停止",
      heading: "好了，已經停用。",
      body: (v: { email: string }) => `該表單無法再寄任何內容到 ${v.email}，我們也不會再為此寄信給您。等待中的訊息已刪除。`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) => `那份登記名單已停用：不再接受登記，我們也不會再為此寄信到 ${v.email}。它收集到的登記已刪除。`,
      mixedBody: (v: { email: string }) => `那些表單和登記名單已停用，我們不會再為此寄信到 ${v.email}。等待中的訊息和名單收集到的登記已刪除。`,
    },
    unsubscribe: {
      title: "取消訂閱",
      heading: "不再把表單訊息寄到這個信箱？",
      lead: (v: { email: string }) =>
        `sendm8 將不再把您的表單收到的訊息寄到 ${v.email}。訊息仍會保留，登入後可在表單設定中重新開啟郵件。`,
      stop: "停止寄送郵件",
      done: "好了，不會再寄送訊息郵件。",
      doneBody: (v: { email: string }) =>
        `sendm8 不會再把表單訊息寄到 ${v.email}。訊息仍會保留：用這個信箱登入即可查看，或重新開啟郵件。`,
      stopForm: "停止這個表單？",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "停止這份名單？",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "不再接收每日摘要？",
      lead: (v: { email: string }) =>
        `sendm8 將不再每天寄信到 ${v.email} 告知您名單的登記人數。大家仍然可以登記，名單會繼續保留他們。用這個地址登入即可重新開啟摘要。`,
      done: "好了，不會再寄送每日摘要。",
      doneBody: (v: { email: string }) =>
        `sendm8 不會再寄每日摘要到 ${v.email}。大家仍然可以登記：用這個地址登入即可查看名單，或重新開啟摘要。`,
    },
    verdict: {
      title: "是否為垃圾訊息",
      spamHeading: "把這則訊息標記為垃圾訊息？",
      spamLead: (v: { form: string }) => `它會移到 ${v.form} 的垃圾訊息匣，同一寄件者之後寄到這個表單的訊息也更可能被歸為垃圾訊息。`,
      spam: "標記為垃圾訊息",
      notSpamHeading: "把這則訊息移回收件匣？",
      notSpamLead: (v: { form: string }) => `它會移出 ${v.form} 的垃圾訊息匣，同一寄件者之後的訊息也比較不會被攔下。`,
      notSpam: "不是垃圾訊息",
      spamDone: "已標記為垃圾訊息。",
      spamDoneBody: (v: { form: string }) => `它現在在 ${v.form} 的垃圾訊息匣裡。`,
      notSpamDone: "已移回收件匣。",
      notSpamDoneBody: (v: { form: string }) => `它現在在 ${v.form} 的收件匣裡。`,
      delivering: "我們正在把它寄給您，就像它本該送達的那樣。",
      undo: "復原",
      stuckHeading: "這則訊息無法在這裡移動。",
      stuckBody: "它正在等待審核，或已經不在收件匣或垃圾訊息匣裡。請登入查看。",
      expired: "標記訊息的連結有效期為一個月。請登入後在儀表板中移動它。",
      signIn: "登入",
    },
    formEmails: {
      title: "這個表單的郵件",
      stopHeading: (v: { form: string }) => `停止 ${v.form} 的郵件？`,
      stopLead: (v: { form: string; email: string }) => `sendm8 將不再把 ${v.form} 收到的訊息寄到 ${v.email}。訊息仍會保留，您其他表單的郵件照常寄送，用這個連結也可以隨時重新開啟郵件。`,
      stop: "停止這個表單的郵件",
      offHeading: (v: { form: string }) => `${v.form} 的郵件已關閉。`,
      offBody: (v: { email: string }) => `新訊息仍會保留，只是不再寄送郵件。用 ${v.email} 登入即可查看。改變主意了？隨時可以在這裡用同一個連結重新開啟。`,
      resume: "重新開啟郵件",
      onHeading: (v: { form: string }) => `${v.form} 的郵件已重新開啟。`,
      onBody: (v: { email: string }) => `新訊息會重新寄到 ${v.email}。郵件關閉期間收到的訊息沒有寄出：用這個信箱登入即可查看。`,
      signIn: "登入查看訊息",
      claimedHeading: "這個表單現在已屬於一個帳號。",
      claimedBody: "登入後，可在表單的通知設定中開啟或關閉它的郵件。",
      settings: "開啟通知設定",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "這份名單的每日摘要",
      stopHeading: (v: { list: string }) => `停止 ${v.list} 的每日摘要？`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 將不再每天寄信到 ${v.email} 告知 ${v.list} 的登記人數。大家仍然可以登記，名單會繼續保留他們，用這個連結也可以隨時重新開啟摘要。`,
      stop: "停止這些摘要",
      offHeading: (v: { list: string }) => `${v.list} 的每日摘要已關閉。`,
      offBody: (v: { email: string }) => `大家仍然可以登記，名單會繼續保留他們。用 ${v.email} 登入即可查看誰登記了。改變主意了？隨時可以在這裡用同一個連結重新開啟摘要。`,
      resume: "重新開啟摘要",
      onHeading: (v: { list: string }) => `${v.list} 的每日摘要已重新開啟。`,
      onBody: (v: { email: string }) => `有人登記的日子，${v.email} 會再次收到摘要。`,
      claimedHeading: "這份名單現在已屬於一個帳號。",
      claimedBody: "登入後，可在名單設定中開啟或關閉它的每日摘要。",
      dashboard: "開啟儀表板",
    },
    confirmed: {
      title: "已確認",
      heading: "搞定，信件正在路上。",
      body: (v: { email: string }) => `之後的回覆會寄到 ${v.email}，等待中的會最先寄出。`,
      pitch:
        "使用這個電子郵件地址登入，表單就會移進帳號：每則訊息集中保存，垃圾訊息匣隨時可查，想要的話也能在 Discord、Slack 或 Telegram 收到通知。完全免費：用 Google、GitHub 或寄到這個地址的驗證碼登入。",
      signIn: "登入查看訊息",
    },
    goLive: {
      heading: "只差一步：您的網站",
      body: "我們還沒有收到來自您網站的訊息。如果表單已經放在網站上，請從已發布的網站傳一則訊息給自己確認。如果還沒有，請把下面這段文字交給您使用的 AI 工具，或協助您製作網站的人：",
      html: "或用 HTML 自行加入表單",
    },
    openDashboard: {
      button: "開啟控制台",
      note: (v: { email: string; minutes: number }) => `不需要密碼，以 ${v.email} 的身分登入。按鈕在 ${`${v.minutes} 分鐘`}內有效。`,
      pitch: "您的表單還附帶免費的控制台：所有訊息集中在一處，可以檢查的垃圾郵件資料夾，還能視需要在 Discord、Slack 或 Telegram 收到通知。",
      listPitch: "您的名單還附帶免費的控制台：查看誰登記了，依要求移除任何人，並把名單匯出成 CSV 給您自己的郵件工具使用。",
      signedInOther: (v: { email: string; current: string }) =>
        `您目前以 ${v.current} 的身分登入。若要把 ${v.email} 的表單和名單移到這個帳號，請到「設定」→「電子郵件地址」新增這個地址。`,
      attached: (v: { email: string }) => `${v.email} 屬於一個 sendm8 帳號。請用您平常的方式登入那個帳號。`,
      title: "登入",
      expiredHeading: "這個按鈕已失效。",
      expiredBody: "它只能在確認後的幾分鐘內使用一次。請改用 GitHub、Google 或我們寄到您信箱的驗證碼登入。",
      attachedHeading: "請用您平常的方式登入。",
      signedInHeading: "您已登入另一個帳號。",
      signIn: "登入",
    },
    heardFrom: {
      title: "您是從哪裡得知 sendm8 的？",
      oneTap: "選填，點一下即可。",
      choices: {
        search: "搜尋引擎",
        ai_tool: "AI 工具（ChatGPT、Claude、Lovable…）",
        github: "GitHub",
        social: "社群媒體",
        friend: "朋友或同事",
        article: "部落格文章或報導",
        other: "其他",
      },
      thanks: "謝謝，很有幫助。",
      whichOne: "哪一個？",
      optional: "（選填）",
      orTypeAnother: "或輸入其他",
      anythingToAdd: "還有想補充的嗎？",
      placeholderFriend: "我們該感謝誰？",
      placeholderAi: "哪一個？",
      placeholderOther: "哪個網站、文章或人？",
      save: "儲存",
      saved: "已儲存",
      expiredHeading: "這個問題已關閉。",
      expiredBody: "確認後幾分鐘內可以回答一次。您確認的內容照常生效，不受影響。",
    },
    challenge: {
      title: "快速確認一下",
      heading: "快速確認一下。",
      lead: (v: { form: string }) => `你要給 ${v.form} 的訊息已準備好送出，我們只需要確認你是真人。`,
      noScript: "此驗證需要 JavaScript，請啟用後重新整理頁面。",
      send: "送出訊息",
      tooMany: "嘗試次數過多，請稍候一分鐘再試。",
      unavailable: "目前無法進行驗證，請再試一次。",
      failed: "驗證未通過，請再試一次。",
      expiredTitle: "連結已失效",
      expiredHeading: "這次驗證已過期。",
      expiredBody: "請回到表單，重新送出你的訊息。",
    },
    ownForm: {
      title: "表單收到垃圾訊息？",
      heading: "您的表單收到垃圾訊息了嗎？",
      lead: "這個連結來自 sendm8 的一封電子郵件，內容是透過您的表單送來的訊息。檢舉濫用檢舉的是表單本身，而不是填寫表單的人，所以無法阻止垃圾訊息。",
      fix: "請使用接收這些郵件的地址登入。登入免費，您的表單和垃圾訊息匣都在那裡：把垃圾訊息移進去，下次我們會更快辨識這個寄件者。您也可以把這些郵件改成每日摘要，或是關閉。",
      signIn: "登入處理",
      misused: "表單本身被用於網路釣魚、詐騙或其他濫用？",
      report: "檢舉這個表單",
    },
    error: {
      title: "未能送出",
      heading: "沒有送出成功。",
      slowDown: "請稍等一下。",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "未能登記",
    },
  },

  visitor: {
    rate_limited: "慢一點！送出太頻繁了，請一分鐘後再試。",
    form_not_found: "這個表單不存在，請檢查表單的 action 網址。",
    form_disabled: "這個表單已停用。",
    form_paused: "這個表單目前暫停收件。",
    origin_not_allowed: "這個表單不接受從這個網站送出的資料。",
    blocked: "這次送出已被封鎖。",
    site_blocked: "來自此網站的送出已被封鎖。",
    new_endpoints_paused: "新的電子郵件端點暫時停用，這則訊息未送出。請稍後再試。",
    domain_bouncing: "今天寄往這個地址所在網域的郵件多次被退回，該網域的新電子郵件端點暫停到 UTC 午夜，這則訊息未送出。請確認地址是否正確，或明天再試。",
    quota_exceeded: "這個表單已達本月的收件上限。",
    captcha_unavailable: "目前無法檢查驗證碼，請再試一次。",
    captcha_failed: "請完成驗證碼後再試一次。",
    too_many_new_forms: "目前新建立的表單端點過多，請明天再試。",
    tor_not_allowed: "這個表單不接受透過 Tor 傳送的提交。請不使用 Tor 重新傳送。",
    unconfirmed_forms_waiting: "這個電子郵件地址已有等待確認的新表單。請先透過我們寄給它的郵件中的連結確認（也請查看垃圾郵件），或用這個地址登入 sendm8，然後再試一次。",
    new_forms_paused: "過去一小時內 sendm8 上新開的電子郵件端點過多，新端點已暫停建立。請一小時後再試，或登入 sendm8 立即建立表單。",
    inbox_declined: "這個電子郵件地址的擁有者已要求我們不要寄送表單提交內容給他。如果是你本人，請用這個地址登入 sendm8 來設定表單。",
    internal_error: "我們這邊出了點問題，請再試一次。",
    invalid_email: "請輸入有效的電子郵件地址。",
    list_not_found: "這份登記名單不存在，請檢查表單的 action 網址。",
    list_paused: "這份名單目前暫停登記。",
    list_full: "這份名單已額滿，不再接受新的登記。",
    list_waiting: "這份名單是新建立的，擁有者確認之前無法再接受登記。請稍後再試。",
    email_required: "請輸入電子郵件地址。",
    disposable_email: (v: { domain: string }) => `請使用會長期使用的電子郵件地址：${v.domain} 的地址是臨時信箱。`,
    payload_too_large: (v: { size: string }) => `送出的內容不得超過 ${v.size}。`,
    field_too_large: (v: { field: string; size: string }) => `「${v.field}」欄位過長（上限 ${v.size}）。`,
    file_too_large: (v: { file: string; size: string }) => `「${v.file}」太大了，每個檔案上限為 ${v.size}。`,
    too_many_files: (v: { n: number }) => pl(v.n, { other: `每次最多只能送出 ${v.n} 個檔案。` }),
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "慢一點！登記太頻繁了，請一分鐘後再試。",
    origin_not_allowed: "這份名單不接受從這個網站送出的登記。",
    blocked: "這次登記已被封鎖。",
    site_blocked: "來自此網站的登記已被封鎖。",
    tor_not_allowed: "這份名單不接受透過 Tor 傳送的登記。請不使用 Tor 再試一次。",
    new_endpoints_paused: "目前暫停建立新名單，所以你沒有登記成功。請稍後再試。",
    domain_bouncing: "今天寄往這份名單擁有者網域的郵件多次被退回，該網域的新名單暫停到 UTC 午夜，你沒有登記成功。請明天再試。",
    too_many_new_forms: "目前新的表單和名單過多，這份新名單還無法啟用，你沒有登記成功。請明天再試。",
    new_forms_paused: "過去一小時內 sendm8 上新開的表單和名單過多，新建已暫停，你沒有登記成功。請一小時後再試，或登入 sendm8 立即建立名單。",
    unconfirmed_forms_waiting: "這個電子郵件地址已有等待確認的新表單或名單。請先透過我們寄給它的郵件中的連結確認（也請查看垃圾郵件），或用這個地址登入 sendm8，然後再試一次。",
    inbox_declined: "這個電子郵件地址的擁有者已要求我們不要為他保存登記名單。如果是你本人，請用這個地址登入 sendm8 來設定名單。",
    payload_too_large: (v: { size: string }) => `登記內容不得超過 ${v.size}。`,
  },

  thanks: {
    language: "語言",
    title: "謝謝",
    titleNamed: "謝謝 · {name}",
    sent: "訊息已送出",
    headingStrong: "謝謝。",
    heading: "你的訊息已在路上。",
    body: "訊息已轉交給網站負責人。如果對方需要聯絡你，會使用你留下的聯絡資料。",
    bodyNamed: "訊息已轉交給 {name}。如果對方需要聯絡你，會使用你留下的聯絡資料。",
    pendingHeading: "你的訊息已保存。",
    pending: "這個表單是新建立的，網站負責人確認電子郵件地址後，訊息就會立刻轉交。",
    ownerSent: "這是你的表單嗎？我們已把確認連結寄到你的信箱，請查看收件匣和垃圾郵件匣。",
    ownerSending: "這是你的表單嗎？我們正在把確認連結寄到你的信箱，請查看收件匣和垃圾郵件匣。",
    listSent: "登記成功",
    listHeading: "你已加入名單。",
    listBody: "感謝你的登記。",
    listBodyNamed: "感謝你在 {name} 登記。",
    listPosition: "你是第 {n} 位。",
    listOwnerSent: "這是你的名單嗎？我們已把確認連結寄到你的信箱，請查看收件匣和垃圾郵件匣。",
    listOwnerSending: "這是你的名單嗎？我們正在把確認連結寄到你的信箱，請查看收件匣和垃圾郵件匣。",
    back: "返回",
    backTo: "返回 {host}",
    received: "{time}收到",
    justNow: "剛剛",
    ref: "編號",
    poweredBy: "由 {sendm8} 提供技術支援",
    report: "檢舉濫用",
  },
};
