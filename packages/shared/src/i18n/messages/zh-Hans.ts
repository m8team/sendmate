import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("zh-Hans");
const messages = (n: number) => pl(n, { other: `${n} 条留言` });
const submissions = (n: number) => pl(n, { other: `${n} 条新提交` });
/** "the message" / "these messages": Chinese has no plural, but the pronoun choice still follows the count. */
const these = (n: number) => (n === 1 ? "这条留言" : "这些留言");
const on = (site: string | null) => (site ? ` ${site} 上` : "");
const people = (n: number) => pl(n, { other: `${n} 人` });
const newSignUps = (n: number) => pl(n, { other: `${n} 条新登记` });
const signUps = (n: number) => pl(n, { other: `${n} 条登记` });

export const zhHans: Messages = {
  languageName: "简体中文",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "更改",
    notification: {
      subject: (v: { form: string }) => `新提交：${v.form}`,
      testPrefix: "[测试]",
      testTag: "测试",
      preheader: (v: { form: string }) => `${v.form} 收到一条新提交。`,
      heading: (v: { form: string }) => `${v.form} 有新留言了。`,
      newMessage: (v: { site: string | null }) => (v.site ? `${v.site} 的表单收到新留言` : "您的表单收到新留言"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}，来自 ${v.site}` : v.when),
      message: "留言",
      leftBlank: "未填写",
      noFields: "没有提交任何字段。",
      attachments: "附件",
      attachmentsNote: "下载链接一周后失效，文件会一直保存在您的控制台里。",
      claim: (v: { email: string }) =>
        `这个表单还没有归入任何账户。用 ${v.email} 登录，它就会移入您的账户：每条留言都会保留，还有垃圾信息文件夹，需要的话也能在 Discord 或 Slack 里收到提醒。完全免费。`,
      signIn: "登录 sendm8",
      reply: (v: { email: string }) => `直接回复这封邮件，即可回复 ${v.email}。`,
      open: "在 sendm8 中打开",
      settings: "通知设置",
      report: "举报滥用",
      markSpam: "标记为垃圾信息",
      stopForm: "停止这个表单的邮件",
      inviteHeading: "看起来已经有访客找到您的表单了。",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `用 ${v.email} 免费登录（用 Google、GitHub 或邮件验证码，一分钟搞定），表单就会移入账户：每月上限从 ${v.limit} 条提高到 ${v.accountLimit} 条，有可搜索、可导出 CSV 的收件箱，有可以查看的垃圾信息文件夹，还能用 webhook 或在 Discord、Slack、Telegram 里收到提醒。`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `确认接收 ${v.site} 上的表单提交` : "确认接收表单提交"),
      preheader: (v: { waiting: number }) => `有 ${messages(v.waiting)}在等您。确认后即可收到。`,
      tag: "等您查收",
      heading: "您有留言待查收。",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site} 上` : ""}有一个表单设置为通过 sendm8 将提交内容发送到 ${v.email}。目前有 ${messages(v.waiting)}在等待。`,
      scriptedHeading: "有人为您设置了一个表单。",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `一个 AI 助手或设置脚本刚刚为您${v.site ? `在 ${v.site} 上` : ""}设置了一个表单，并发送了一条测试留言。该表单使用 sendm8：访客通过表单发来的内容会以邮件形式转给您。确认后，来自您网站的留言将发送到 ${v.email}。`,
      claimedSite: (v: { site: string }) => `设置者称这个表单用于 ${v.site}。我们没有核实过这一点。`,
      button: "确认并接收",
      notMe: "不是我",
      notExpecting: (v: { notMe: string }) => `没想到会收到这封邮件？打开链接，选择“${v.notMe}”即可。我们会停用该表单，以后不会再为此给您发邮件。`,
      tip: (v: { endpoint: string }) => `提示：如果不想让您的邮箱地址出现在网页源代码里，可以改用 ${v.endpoint} 作为表单的 action。`,
      footer: "因为有人提交表单时填写了这个地址，您才会收到这封邮件，仅此一次。链接 24 小时后失效。",
      linkLabel: "确认（或说明不是您）",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `确认 ${v.site} 上的登记名单` : "确认您的登记名单"),
      preheader: (v: { waiting: number }) => `目前已有 ${people(v.waiting)}登记。请确认这份名单是您的。`,
      tag: "等您确认",
      heading: "有人在登记加入您的名单。",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site} 上` : ""}有一个登记表单通过 sendm8 为 ${v.email} 保存名单。目前已有 ${people(v.waiting)}登记。`,
      scriptedHeading: "有人为您设置了一份登记名单。",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `一个 AI 助手或设置脚本为您${v.site ? `在 ${v.site} 上` : ""}设置了一份登记名单（比如候补名单或订阅简报的输入框），并登记了一个测试地址。sendm8 为 ${v.email} 保存这份名单，供您导出。`,
      claimedSite: (v: { site: string }) => `设置者称这份名单用于 ${v.site}。我们没有核实过这一点。`,
      button: "确认名单",
      notExpecting: (v: { notMe: string }) =>
        `没想到会收到这封邮件？打开链接，选择“${v.notMe}”即可。我们会停用这份名单、删除其中的登记，以后不会再为此给您发邮件。`,
      noEmail: "sendm8 从不给名单上的人发邮件。用这个地址登录，即可查看谁登记了，并把名单导出到您自己的邮件工具。",
      footer: "因为有登记表单把这个地址填为名单所有者，您才会收到这封邮件，仅此一次。链接 24 小时后失效。",
    },
    listSummary: {
      subject: (v: { total: number }) => `您的 sendm8 名单：${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `过去 24 小时有 ${newSignUps(v.total)}。`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}。`,
      intro: "以下是您的名单在过去 24 小时的增长情况。",
      growth: (v: { added: string; total: string }) => `新增 ${v.added}，共 ${v.total}`,
      open: "打开您的名单",
      unclaimed: (v: { email: string }) => `用 ${v.email} 登录，即可查看谁登记了并导出名单。完全免费。`,
      signIn: "登录查看名单",
      noEmail: "sendm8 从不给名单上的人发邮件：请导出名单，用您自己的邮件工具联系他们。",
      footer: "每天最多一封，只在有人登记的日子发送。",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "停止这些摘要",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `仍在等待：${v.site ? `${v.site} 上的 ` : ""}${messages(v.waiting)}`,
      preheader: (v: { waiting: number }) => `有 ${messages(v.waiting)}在等待。确认后即可收到。这是唯一一次提醒。`,
      tag: "提醒",
      heading: "您表单的信快堆成山了。",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date}，我们询问过 ${v.email} 是否要接收${on(v.site)}一个表单的提交内容。至今没有收到回复，目前已有 ${messages(v.waiting)}在等待。`,
      notYours: (v: { notMe: string }) => `不是您的？打开链接选择“${v.notMe}”，该表单就会永久停用。`,
      footer: "关于这个表单，我们只会发这一次提醒。链接 24 小时后失效。",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `仍在等待：${v.site ? `${v.site} 上的 ` : ""}${signUps(v.waiting)}`,
      preheader: (v: { waiting: number }) => `目前已有 ${people(v.waiting)}登记。请确认这份名单是您的。这是唯一一次提醒。`,
      tag: "提醒",
      heading: "您的名单还在等您确认。",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date}，我们询问过${on(v.site)}一份登记名单是否属于 ${v.email}。至今没有收到回复，目前已有 ${people(v.waiting)}登记。`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) => `在您确认之前，这份名单最多保留 ${v.limit} 人。超过之后，再来登记的人会被告知稍后再试。`,
      notYours: (v: { notMe: string }) => `不是您的？打开链接选择“${v.notMe}”，我们会停用这份名单并删除其中的登记。`,
      footer: "关于这份名单，我们只会发这一次提醒。链接 24 小时后失效。",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full ? `您${on(v.site)}的表单已达到本月上限` : `您${on(v.site)}的表单已用掉 ${v.limit} 次免费提交中的 ${v.used} 次`,
      preheader: (v: { full: boolean }) => (v.full ? "新的提交正在被拒收。登录即可解除上限。" : "趁额度还没用完，登录解除上限吧。"),
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "已达上限" : `已用 ${v.used}/${v.limit}`),
      heading: (v: { full: boolean }) => (v.full ? "您的表单已达到本月上限。" : "您的表单越来越受欢迎了。"),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `您${on(v.site)}的 sendm8 表单本月 ${v.limit} 次免费提交已全部用完，在下月 1 日或您登录之前，新的提交都会被拒收。`
          : `没有账户的表单每月可免费接收 ${v.limit} 次提交，您${on(v.site)}的 sendm8 表单已用掉 ${v.used} 次。达到 ${v.limit} 次后，新的提交将被拒收。`,
      fix: (v: { email: string; accountLimit: string }) =>
        `用 ${v.email} 登录完全免费，一分钟就能搞定（支持 Google、GitHub 或邮件验证码），上限会提高到每月 ${v.accountLimit} 次。您的表单会移入控制台，所有提交一目了然，支持搜索和 CSV 导出，还能推送到 Discord、Slack、Telegram 或 webhook。`,
      instant: (v: { perDay: number; hour: string }) => `没有账户时，每天只发送 ${v.perDay} 封即时邮件，其余的会在 ${v.hour} 合并成一封摘要发出。`,
      button: "登录并解除上限",
      otherAddress: "无法用这个地址登录？先用任意账户登录，再在“设置”→“邮箱地址”中添加这个地址。验证通过后，表单就会移入您的账户。",
      footer: "每个表单每月最多发送两次此类邮件：一次在接近上限时，一次在达到上限时。",
    },
    spam: {
      subject: (v: { total: number }) => `有 ${messages(v.total)}进了您的垃圾信息文件夹`,
      headline: (v: { total: number }) => `本周有 ${messages(v.total)}被归为垃圾信息。`,
      keptOut: (v: { total: number }) => `我们已将${these(v.total)}挡在您的收件箱之外。`,
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${v.total === 1 ? "它看起来" : "它们看起来都"}明显是垃圾信息，不过过滤器也有出错的时候。`
          : v.borderline === 1
            ? `${v.total === 1 ? "不过这条" : "其中有一条"}不太好判断，值得花点时间看一眼。`
            : `其中 ${v.borderline} 条不太好判断，值得花点时间看一眼。`,
      inSpam: (v: { n: number }) => pl(v.n, { other: `${v.n} 条垃圾信息` }),
      closeCalls: (v: { n: number }) => pl(v.n, { other: `${v.n} 条存疑` }),
      reviewFolder: "查看该表单的垃圾信息文件夹",
      reviewButton: "查看垃圾信息",
      unclaimed: (v: { total: number }) => `用这个邮箱地址登录，即可查看${these(v.total)}，并把正常的留言移回收件箱。`,
      signInButton: "登录查看",
      footer: (v: { days: number }) => `这封邮件每周最多一封，且只在有内容进入垃圾信息文件夹时发送。垃圾信息保留 ${v.days} 天后删除。`,
      notSpam: "不是垃圾信息",
      notSpamHint: "下面列出了最拿不准的几条。其中有真实留言吗？点它的“不是垃圾信息”链接，它就会移回收件箱并发送给您。",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} 即将达到每月上限`,
      preheader: "达到上限后，新提交会被拒绝，直到下月 1 日。",
      tag: "接近上限",
      heading: "有表单即将达到每月上限。",
      lead: (v: { limit: string }) => `每个表单每个自然月（UTC）最多接收 ${v.limit} 条提交。本月到目前为止：`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}：${v.used} / ${v.limit}`,
      atCap: "达到上限后，新提交会被直接拒绝，不会排队：访客会看到表单已达到每月上限的错误提示。计数在每月 1 日重新开始。",
      fix: "垃圾信息也会计入。如果有机器人在填写表单，它的垃圾信息文件夹会显示出来；在表单设置中添加蜜罐字段、验证码或允许的网站列表可以拦住它。如果留言都是真实的并且您需要更多，可以自行部署 sendm8，没有这个上限。",
      button: "查看它的垃圾信息",
      footer: "这封邮件每月最多发送一次。",
    },
    needMore: {
      ask: "需要更多？",
      tell: "告诉我们您想要哪些额外功能，以及是否愿意每月支付约 12 美元",
      subject: "需要更多 sendm8 额度",
      need: "您想要哪些：自动回复您的访客、去除 sendm8 品牌标识，还是更高的额度？这些功能目前都还没有，现在免费的一切仍将免费。",
      pay: "您愿意为此每月支付约 12 美元吗？",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `您的 sendm8 文件存储：已用 ${v.used}，共 ${v.limit}`,
      tag: "存储",
      heading: "您的文件存储快满了。",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `通过您的表单上传的文件占用了账户 ${v.limit} 空间中的 ${v.used}。`
          : `通过您的表单上传的文件占用了无账户表单 ${v.limit} 空间中的 ${v.used}。`,
      atCap: "存满后，留言仍会照常送达，但随附的文件不会保存。",
      fixAccount: "删除不再需要的留言，其文件也会一并删除，从而释放空间。",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `用 ${v.email} 免费登录后，新文件将计入账户的 ${v.accountLimit} 空间。您还可以在那里删除旧留言，释放其文件占用的空间。`,
      buttonAccount: "打开您的表单",
      buttonUnclaimed: "登录",
      footer: "存储占用超过 80% 期间，这封邮件每月最多发送一次。",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list} 已满` : `${v.list} 快满了`),
      preheader: (v: { full: boolean }): string => (v.full ? "新的登记正在被拒收。" : "名单满了之后，新的登记会被拒收。"),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "已满" : `${v.count}/${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "您的名单已满。" : "您的名单快满了。"),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `${v.list} 已有 ${v.limit} 人，达到了它能容纳的上限。新的登记正在被拒收：想要登记的人会看到名单已满的提示。`
          : `${v.list} 已有 ${v.count} 人，最多可容纳 ${v.limit} 人。达到上限后，新的登记会被拒收：想要登记的人会看到名单已满的提示。`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `用 ${v.email} 免费登录，名单就会移入账户，最多可容纳 ${v.accountLimit} 人。您可以在那里查看谁登记了，并导出名单。`,
      fixAccount: "导出名单，移除不再需要留在名单上的人，或者把名单转到您自己的邮件工具。如果需要更大的名单，可以自行部署 sendm8，没有这个上限。",
      buttonUnclaimed: "登录并解除上限",
      buttonAccount: "打开您的名单",
      footer: "每份名单每月最多发送两次此类邮件：一次在快满时，一次在已满时。",
    },
    digest: {
      subject: (v: { total: number }) => `您的 sendm8 摘要：${submissions(v.total)}`,
      preheader: (v: { total: number }) => `今天有 ${submissions(v.total)}。`,
      heading: (v: { total: number }) => `${submissions(v.total)}。`,
      intro: "以下是自上次摘要以来收到的内容。",
      more: (v: { n: number }) => `……另有 ${v.n} 条，请在控制台中查看。`,
      noFields: "（无字段）",
      footer: "想即时收到？添加您自己的 Resend 密钥，即时邮件不限量。",
      settings: "邮件设置",
      instantCap: (v: { perDay: number }) =>
        `为什么是摘要？您一天内的即时邮件达到了 ${v.perDay} 封，这是 sendm8 共享发件服务的每日上限，所以其余留言都汇总到了这封邮件里。`,
      instantCapFix: "使用您自己的 Resend 密钥即可解除上限（控制台中的“Email & BYOK”）。Discord、Slack、Telegram 和 Webhook 从不受限。",
      instantCapFixUnclaimed: "免费登录后，您可以添加自己的 Resend 密钥来解除上限，或者通过从不受限的 Discord、Slack、Telegram 或 Webhook 接收每一条留言。",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} 是您的 sendm8 登录验证码`,
      preheader: (v: { minutes: number }) => `请在登录页面输入。只能用一次，${`${v.minutes} 分钟`}内有效。`,
      heading: "您的登录验证码",
      lead: (v: { email: string }) => `在 sendm8 登录页面输入这个验证码，即可以 ${v.email} 的身份登录。`,
      codeLabel: "登录验证码",
      expires: (v: { minutes: number }) => `只能用一次，${`${v.minutes} 分钟`}内有效。`,
      notYou: "不是您申请的？忽略这封邮件即可。没有验证码谁也无法登录，验证码也会自动失效。",
      footer: "有人申请用这个地址登录 sendm8，所以您收到了这封邮件。",
    },
    signInAttached: {
      subject: "登录 sendm8",
      preheader: "这个地址属于一个 sendm8 账户，所以不会收到登录验证码。",
      heading: "请用您平时的方式登录。",
      lead: (v: { email: string }) => `有人为 ${v.email} 申请了 sendm8 登录验证码。这个地址已关联到一个 sendm8 账户，所以我们不会向它发送验证码。`,
      fix: "请用您平时的方式登录那个账户，表单都在那里。",
      button: "前往登录",
      notYou: "不是您申请的？忽略这封邮件即可，什么都没有改变。",
      footer: "有人申请用这个地址登录 sendm8，所以您收到了这封邮件。",
    },
  },

  page: {
    languagePage: {
      title: "邮件语言",
      heading: "我们用哪种语言给您写信？",
      lead: (v: { email: string }) => `选择 sendm8 发往 ${v.email} 的邮件所用的语言（适用于尚未加入账户的表单）。`,
      saved: "已保存。以后我们会用这种语言给您写信。",
      none: "这里没有需要更改的：此地址的表单已加入账户，账户邮件目前只有英文版。",
    },
    poweredBy: (v: { sendm8: string }) => `由 ${v.sendm8} 提供支持`,
    language: "语言",
    back: (v: { host: string }) => `返回 ${v.host}`,
    goBack: "返回",
    expired: {
      title: "链接已失效",
      heading: "这个链接已经过期了。",
      body: "确认链接的有效期为 24 小时，且只能使用一次。如果您已收到更新的链接，请使用那一个。下次有人提交表单时，会再发送一个新链接。",
      resendBody: "确认链接的有效期为 24 小时。我们可以向同一地址发送一个新链接。",
      resend: "给我发送新链接",
      /** Instead of body, for a list's link. */
      listBody: "确认链接的有效期为 24 小时，且只能使用一次。如果您已收到更新的链接，请使用那一个。下次有人登记时，会再发送一个新链接。",
    },
    resend: {
      title: "新链接已发送",
      heading: "请查看收件箱。",
      body: "我们已向同一地址发送了新的确认链接，有效期 24 小时。如果几分钟后还没收到，请查看垃圾邮件文件夹。",
      failedTitle: "链接未发送",
      failedHeading: "我们无法发送新链接。",
      failedBody: "请明天再试。或者用这个地址登录 sendm8：表单会移入您的账户，等待中的留言也会送达。",
      /** Instead of failedBody, for a list. */
      failedBodyList: "请明天再试。或者用这个地址登录 sendm8：名单会连同所有登记的人一起移入您的账户。",
    },
    confirm: {
      title: "确认接收表单提交",
      heading: "要把这些留言发给您吗？",
      lead: (v: { email: string }) => `有一个网站表单想把提交内容发送到 ${v.email}。`,
      yes: "是的，发给我",
      no: "不是我，停止发送",
    },
    confirmList: {
      title: "确认登记名单",
      heading: "这份名单是您的吗？",
      lead: (v: { email: string }) => `有一个网站的登记表单在为 ${v.email} 保存登记名单。`,
      yes: "是的，是我的",
    },
    confirmedList: {
      heading: "搞定，您的名单已启用。",
      body: (v: { email: string }) => `这份名单现在归 ${v.email} 所有。有人登记的日子，您会收到一封简短的摘要。sendm8 从不给名单上的人发邮件。`,
      pitch:
        "用这个邮箱登录，即可查看谁登记了、按要求移除任何人，并把名单导出为 CSV，用于您自己的邮件工具。完全免费：用 Google、GitHub 或发到这个地址的验证码登录。",
      signIn: "登录查看名单",
    },
    declined: {
      title: "已停止",
      heading: "好了，已经停掉了。",
      body: (v: { email: string }) => `该表单无法再向 ${v.email} 发送任何内容，我们也不会再为此给您发邮件。等待中的留言已删除。`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) => `那份登记名单已停用：不再接受登记，我们也不会再为此给 ${v.email} 发邮件。它收集到的登记已删除。`,
      mixedBody: (v: { email: string }) => `那些表单和登记名单已停用，我们不会再为此给 ${v.email} 发邮件。等待中的留言和名单收集到的登记已删除。`,
    },
    unsubscribe: {
      title: "退订",
      heading: "不再把表单留言发到这个邮箱？",
      lead: (v: { email: string }) =>
        `sendm8 将不再把您的表单收到的留言发送到 ${v.email}。留言仍会保留，登录后可在表单设置中重新开启邮件。`,
      stop: "停止发送邮件",
      done: "好了，不会再发送留言邮件。",
      doneBody: (v: { email: string }) =>
        `sendm8 不会再把表单留言发送到 ${v.email}。留言仍会保留：用这个邮箱登录即可查看，或重新开启邮件。`,
      stopForm: "停止这个表单？",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "停止这份名单？",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "不再接收每日摘要？",
      lead: (v: { email: string }) =>
        `sendm8 将不再每天向 ${v.email} 发送您名单的登记人数。大家仍然可以登记，名单会继续保留他们。用这个地址登录即可重新开启摘要。`,
      done: "好了，不会再发送每日摘要。",
      doneBody: (v: { email: string }) =>
        `sendm8 不会再向 ${v.email} 发送每日摘要。大家仍然可以登记：用这个地址登录即可查看名单，或重新开启摘要。`,
    },
    verdict: {
      title: "是否为垃圾信息",
      spamHeading: "把这条留言标记为垃圾信息？",
      spamLead: (v: { form: string }) => `它会移到 ${v.form} 的垃圾信息文件夹，同一发件人之后发到这个表单的留言也更可能被归为垃圾信息。`,
      spam: "标记为垃圾信息",
      notSpamHeading: "把这条留言移回收件箱？",
      notSpamLead: (v: { form: string }) => `它会移出 ${v.form} 的垃圾信息文件夹，同一发件人之后的留言也更不容易被拦下。`,
      notSpam: "不是垃圾信息",
      spamDone: "已标记为垃圾信息。",
      spamDoneBody: (v: { form: string }) => `它现在在 ${v.form} 的垃圾信息文件夹里。`,
      notSpamDone: "已移回收件箱。",
      notSpamDoneBody: (v: { form: string }) => `它现在在 ${v.form} 的收件箱里。`,
      delivering: "我们正在把它发送给您，就像它本该送达的那样。",
      undo: "撤销",
      stuckHeading: "这条留言无法在这里移动。",
      stuckBody: "它正在等待审核，或者已经不在收件箱或垃圾信息里了。请登录查看。",
      expired: "标记留言的链接有效期为一个月。请登录后在控制台中移动它。",
      signIn: "登录",
    },
    formEmails: {
      title: "这个表单的邮件",
      stopHeading: (v: { form: string }) => `停止 ${v.form} 的邮件？`,
      stopLead: (v: { form: string; email: string }) => `sendm8 将不再把 ${v.form} 收到的留言发送到 ${v.email}。留言仍会保留，您其他表单的邮件照常发送，用这个链接也可以随时重新开启邮件。`,
      stop: "停止这个表单的邮件",
      offHeading: (v: { form: string }) => `${v.form} 的邮件已关闭。`,
      offBody: (v: { email: string }) => `新留言仍会保留，只是不再发邮件。用 ${v.email} 登录即可查看。改主意了？随时可以在这里用同一个链接重新开启。`,
      resume: "重新开启邮件",
      onHeading: (v: { form: string }) => `${v.form} 的邮件已重新开启。`,
      onBody: (v: { email: string }) => `新留言会重新发送到 ${v.email}。邮件关闭期间收到的留言没有发送：用这个邮箱登录即可查看。`,
      signIn: "登录查看留言",
      claimedHeading: "这个表单现在已属于一个账户。",
      claimedBody: "登录后，可在表单的通知设置中开启或关闭它的邮件。",
      settings: "打开通知设置",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "这份名单的每日摘要",
      stopHeading: (v: { list: string }) => `停止 ${v.list} 的每日摘要？`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8 将不再每天向 ${v.email} 发送 ${v.list} 的登记人数。大家仍然可以登记，名单会继续保留他们，用这个链接也可以随时重新开启摘要。`,
      stop: "停止这些摘要",
      offHeading: (v: { list: string }) => `${v.list} 的每日摘要已关闭。`,
      offBody: (v: { email: string }) => `大家仍然可以登记，名单会继续保留他们。用 ${v.email} 登录即可查看谁登记了。改主意了？随时可以在这里用同一个链接重新开启摘要。`,
      resume: "重新开启摘要",
      onHeading: (v: { list: string }) => `${v.list} 的每日摘要已重新开启。`,
      onBody: (v: { email: string }) => `有人登记的日子，${v.email} 会再次收到摘要。`,
      claimedHeading: "这份名单现在已属于一个账户。",
      claimedBody: "登录后，可在名单设置中开启或关闭它的每日摘要。",
      dashboard: "打开控制台",
    },
    confirmed: {
      title: "已确认",
      heading: "搞定，邮件已在路上。",
      body: (v: { email: string }) => `今后的提交内容会发送到 ${v.email}，等待中的会最先送达。`,
      pitch:
        "用这个邮箱登录，表单就会移入账户：所有留言集中保存，垃圾信息文件夹随时可查，需要的话还能在 Discord、Slack 或 Telegram 里收到提醒。完全免费：用 Google、GitHub 或发到这个地址的验证码登录。",
      signIn: "登录查看留言",
    },
    goLive: {
      heading: "只差一步：您的网站",
      body: "我们还没有收到来自您网站的消息。如果表单已经放在网站上，请从已发布的网站给自己发一条消息确认一下。如果还没有，请把下面这段文字交给您使用的 AI 工具，或帮您做网站的人：",
      html: "或者用 HTML 自己添加表单",
    },
    openDashboard: {
      button: "打开控制面板",
      note: (v: { email: string; minutes: number }) => `无需密码，以 ${v.email} 的身份登录。按钮在 ${`${v.minutes} 分钟`}内有效。`,
      pitch: "您的表单还附带一个免费的控制面板：所有消息集中在一处，可以查看的垃圾邮件文件夹，还能按需在 Discord、Slack 或 Telegram 收到提醒。",
      listPitch: "您的名单还附带一个免费的控制面板：查看谁登记了，按要求移除任何人，并把名单导出为 CSV 用于您自己的邮件工具。",
      signedInOther: (v: { email: string; current: string }) =>
        `您已以 ${v.current} 的身份登录。要把 ${v.email} 的表单和名单移到这个账户，请在“设置”→“邮箱地址”中添加这个地址。`,
      attached: (v: { email: string }) => `${v.email} 属于一个 sendm8 账户。请用您平时的方式登录那个账户。`,
      title: "登录",
      expiredHeading: "这个按钮已失效。",
      expiredBody: "它只能在确认后的几分钟内使用一次。请改用 GitHub、Google 或我们发到您邮箱的验证码登录。",
      attachedHeading: "请用您平时的方式登录。",
      signedInHeading: "您已登录另一个账户。",
      signIn: "登录",
    },
    heardFrom: {
      title: "您是怎么知道 sendm8 的？",
      oneTap: "可选，点一下即可。",
      choices: {
        search: "搜索引擎",
        ai_tool: "AI 工具（ChatGPT、Claude、Lovable…）",
        github: "GitHub",
        social: "社交媒体",
        friend: "朋友或同事",
        article: "博客或文章",
        other: "其他",
      },
      thanks: "谢谢，这很有帮助。",
      whichOne: "哪一个？",
      optional: "（可选）",
      orTypeAnother: "或者输入其他",
      anythingToAdd: "还有什么要补充的吗？",
      placeholderFriend: "我们该感谢谁？",
      placeholderAi: "哪一个？",
      placeholderOther: "哪个网站、哪篇文章或哪位朋友？",
      save: "保存",
      saved: "已保存",
      expiredHeading: "这个问题已关闭。",
      expiredBody: "确认后几分钟内可以回答一次。您确认的内容照常生效，不受影响。",
    },
    challenge: {
      title: "快速验证一下",
      heading: "快速验证一下。",
      lead: (v: { form: string }) => `你给 ${v.form} 的留言已准备好发送，我们只需确认你是真人。`,
      noScript: "此验证需要 JavaScript。请启用后重新加载页面。",
      send: "发送留言",
      tooMany: "尝试次数过多，请等一分钟再试。",
      unavailable: "暂时无法进行验证，请重试。",
      failed: "验证未通过，请再试一次。",
      expiredTitle: "链接已失效",
      expiredHeading: "此验证已过期。",
      expiredBody: "请返回表单，重新发送你的留言。",
    },
    ownForm: {
      title: "表单收到垃圾信息？",
      heading: "您的表单收到垃圾信息了？",
      lead: "这个链接来自 sendm8 的一封邮件，邮件内容是通过您的表单发来的留言。举报滥用举报的是表单本身，而不是填写表单的人，所以并不能阻止垃圾信息。",
      fix: "请用接收这些邮件的地址登录。登录免费，您的表单和垃圾信息文件夹都在那里：把垃圾信息移进去，下次我们会更快识别这个发件人。您也可以把这些邮件改为每日摘要，或者关闭。",
      signIn: "登录处理",
      misused: "表单本身被用于钓鱼、诈骗或其他滥用？",
      report: "举报这个表单",
    },
    error: {
      title: "提交失败",
      heading: "没能发送成功。",
      slowDown: "请稍等一下。",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "登记失败",
    },
  },

  visitor: {
    rate_limited: "慢一点！提交太频繁了，请一分钟后再试。",
    form_not_found: "此表单不存在。请检查表单的 action 地址。",
    form_disabled: "此表单已被停用。",
    form_paused: "此表单暂不接受提交。",
    origin_not_allowed: "此表单不接受来自这个网站的提交。",
    blocked: "此次提交已被拦截。",
    site_blocked: "来自此网站的提交已被拦截。",
    new_endpoints_paused: "新的邮箱端点暂时停用，此消息未发送。请稍后再试。",
    domain_bouncing: "今天发往此地址所在域名的邮件多次被退回，该域名的新邮箱端点暂停到 UTC 午夜，此消息未发送。请检查地址是否正确，或明天再试。",
    quota_exceeded: "此表单已达到本月提交上限。",
    captcha_unavailable: "暂时无法校验验证码，请重试。",
    captcha_failed: "请完成验证码后重试。",
    too_many_new_forms: "当前新建的表单端点过多，请明天再试。",
    tor_not_allowed: "此表单不接受通过 Tor 发送的提交。请不使用 Tor 重新发送。",
    unconfirmed_forms_waiting: "这个邮箱地址已有等待确认的新表单。请先通过我们发给它的邮件中的链接确认（也请查看垃圾邮件），或用这个地址登录 sendm8，然后再试一次。",
    new_forms_paused: "过去一小时内 sendm8 上新开的邮箱端点过多，新端点已暂停创建。请一小时后再试，或登录 sendm8 立即创建表单。",
    inbox_declined: "这个邮箱地址的所有者已要求我们不要向其发送表单提交。如果是你本人，请用这个地址登录 sendm8 来设置表单。",
    internal_error: "我们这边出了点问题，请重试。",
    invalid_email: "请输入有效的邮箱地址。",
    list_not_found: "此登记名单不存在。请检查表单的 action 地址。",
    list_paused: "此名单暂不接受登记。",
    list_full: "此名单已满，不再接受新的登记。",
    list_waiting: "此名单是新建的，在所有者确认之前无法接受更多登记。请稍后再试。",
    email_required: "请输入邮箱地址。",
    disposable_email: (v: { domain: string }) => `请使用长期使用的邮箱：${v.domain} 的地址是临时邮箱。`,
    payload_too_large: (v: { size: string }) => `提交内容不能超过 ${v.size}。`,
    field_too_large: (v: { field: string; size: string }) => `字段“${v.field}”过长（最多 ${v.size}）。`,
    file_too_large: (v: { file: string; size: string }) => `“${v.file}”太大了，单个文件不能超过 ${v.size}。`,
    too_many_files: (v: { n: number }) => pl(v.n, { other: `每次提交最多 ${v.n} 个文件。` }),
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "慢一点！登记太频繁了，请一分钟后再试。",
    origin_not_allowed: "此名单不接受来自这个网站的登记。",
    blocked: "此次登记已被拦截。",
    site_blocked: "来自此网站的登记已被拦截。",
    tor_not_allowed: "此名单不接受通过 Tor 发送的登记。请不使用 Tor 再试一次。",
    new_endpoints_paused: "新名单暂时停止创建，所以你没有登记成功。请稍后再试。",
    domain_bouncing: "今天发往此名单所有者域名的邮件多次被退回，该域名的新名单暂停到 UTC 午夜，你没有登记成功。请明天再试。",
    too_many_new_forms: "当前新的表单和名单过多，这份新名单暂时无法启用，你没有登记成功。请明天再试。",
    new_forms_paused: "过去一小时内 sendm8 上新开的表单和名单过多，新建已暂停，你没有登记成功。请一小时后再试，或登录 sendm8 立即创建名单。",
    unconfirmed_forms_waiting: "这个邮箱地址已有等待确认的新表单或名单。请先通过我们发给它的邮件中的链接确认（也请查看垃圾邮件），或用这个地址登录 sendm8，然后再试一次。",
    inbox_declined: "这个邮箱地址的所有者已要求我们不要为其保存登记名单。如果是你本人，请用这个地址登录 sendm8 来设置名单。",
    payload_too_large: (v: { size: string }) => `登记内容不能超过 ${v.size}。`,
  },

  thanks: {
    language: "语言",
    title: "谢谢",
    titleNamed: "谢谢 · {name}",
    sent: "留言已发送",
    headingStrong: "谢谢。",
    heading: "你的留言已在路上。",
    body: "留言已转交给网站的负责人。如果对方需要联系你，会使用你留下的联系方式。",
    bodyNamed: "留言已转交给 {name}。如果对方需要联系你，会使用你留下的联系方式。",
    pendingHeading: "你的留言已保存。",
    pending: "这个表单是新建的，网站负责人确认邮箱地址后，留言就会立即转交。",
    ownerSent: "这是你的表单吗？我们已把确认链接发到你的邮箱，请查看收件箱和垃圾邮件文件夹。",
    ownerSending: "这是你的表单吗？我们正在把确认链接发到你的邮箱，请查看收件箱和垃圾邮件文件夹。",
    listSent: "登记成功",
    listHeading: "你已加入名单。",
    listBody: "感谢你的登记。",
    listBodyNamed: "感谢你在 {name} 登记。",
    listPosition: "你是第 {n} 位。",
    listOwnerSent: "这是你的名单吗？我们已把确认链接发到你的邮箱，请查看收件箱和垃圾邮件文件夹。",
    listOwnerSending: "这是你的名单吗？我们正在把确认链接发到你的邮箱，请查看收件箱和垃圾邮件文件夹。",
    back: "返回",
    backTo: "返回 {host}",
    received: "{time}收到",
    justNow: "刚刚",
    ref: "编号",
    poweredBy: "由 {sendm8} 提供支持",
    report: "举报滥用",
  },
};
