import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("ja");
const messages = (n: number) => pl(n, { other: `${n}件のメッセージ` });
const people = (n: number) => pl(n, { other: `${n}人` });
const signUps = (n: number) => pl(n, { other: `登録${n}件` });
const on = (site: string | null) => (site ? `${site}の` : "");

export const ja: Messages = {
  languageName: "日本語",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "変更",
    notification: {
      subject: (v: { form: string }) => `新しいフォーム送信：${v.form}`,
      testPrefix: "[テスト]",
      testTag: "テスト",
      preheader: (v: { form: string }) => `${v.form}に新しい送信が届きました。`,
      heading: (v: { form: string }) => `${v.form}にメッセージが届きました。`,
      newMessage: (v: { site: string | null }) => (v.site ? `${v.site}のフォームに新しいメッセージが届きました` : "フォームに新しいメッセージが届きました"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}・${v.site}から` : v.when),
      message: "メッセージ",
      leftBlank: "未入力",
      noFields: "送信された項目はありません。",
      attachments: "添付ファイル",
      attachmentsNote: "ダウンロードリンクの有効期限は1週間です。ファイルはダッシュボードに残ります。",
      claim: (v: { email: string }) =>
        `このフォームはまだアカウントに登録されていません。${v.email}でサインインするとアカウントに移り、すべてのメッセージが保存されるほか、スパムフォルダや、必要ならDiscordやSlackへの通知も使えます。無料です。`,
      signIn: "sendm8にサインイン",
      reply: (v: { email: string }) => `このメールに返信すると、${v.email}に届きます。`,
      open: "sendm8で開く",
      settings: "通知設定",
      report: "不正利用を報告",
      markSpam: "スパムにする",
      stopForm: "このフォームのメールを停止",
      inviteHeading: "訪問者がフォームを見つけたようです。",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `${v.email}で無料でサインインすると（Google、GitHub、またはメールで届くコードで1分）、フォームがアカウントに移ります。受け付けは月${v.limit}件から${v.accountLimit}件に増え、検索とCSVエクスポートができる受信箱、確認できるスパムフォルダ、webhookやDiscord・Slack・Telegramへの通知が使えます。`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `${v.site}のフォーム送信を確認してください` : "フォーム送信を確認してください"),
      preheader: (v: { waiting: number }) => `${messages(v.waiting)}が届いています。確認すると受け取れます。`,
      tag: "受け取り待ち",
      heading: "お預かりしているメールがあります。",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site}の` : "ある"}フォームが、sendm8を使って送信内容を${v.email}宛てに送るよう設定されています。${messages(v.waiting)}が受け取りを待っています。`,
      scriptedHeading: "あなたのためのフォームが設定されました。",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `AIアシスタントまたはセットアップ用のスクリプトが、${on(v.site)}フォームをあなたのために設定し、テストメッセージを送信しました。このフォームはsendm8を使っており、訪問者がフォームから送った内容をメールでお届けします。確認すると、サイトからのメッセージが${v.email}に届くようになります。`,
      claimedSite: (v: { site: string }) => `設定した人によると、このフォームは${v.site}用です。この点は確認していません。`,
      button: "確認して受け取る",
      notMe: "私ではありません",
      notExpecting: (v: { notMe: string }) =>
        `お心当たりがない場合は、リンクを開いて「${v.notMe}」を選んでください。フォームを停止し、この件で今後メールをお送りすることはありません。`,
      tip: (v: { endpoint: string }) => `ヒント：ページのソースにメールアドレスを載せたくない場合は、代わりに${v.endpoint}をフォームのactionに指定してください。`,
      footer: "フォーム送信でこのアドレスが指定されたため、このメールを一度だけお送りしています。リンクの有効期限は24時間です。",
      linkLabel: "確認する（ご本人でない場合もこちら）",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `${v.site}の登録リストを確認してください` : "登録リストを確認してください"),
      preheader: (v: { waiting: number }) => `これまでに${people(v.waiting)}が登録しています。あなたのリストであることを確認してください。`,
      tag: "確認待ち",
      heading: "あなたのリストに登録が集まっています。",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site}の` : "ある"}登録フォームが、${v.email}のためにsendm8でリストを管理しています。これまでに${people(v.waiting)}が登録しています。`,
      scriptedHeading: "あなたのための登録リストが設定されました。",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `AIアシスタントまたはセットアップ用のスクリプトが、${on(v.site)}登録リスト（ウェイティングリストやニュースレターの登録欄など）をあなたのために設定し、テスト用のアドレスを登録しました。sendm8はこのリストを${v.email}のために保管し、エクスポートできるようにしています。`,
      claimedSite: (v: { site: string }) => `設定した人によると、このリストは${v.site}用です。この点は確認していません。`,
      button: "リストを確認する",
      notExpecting: (v: { notMe: string }) =>
        `お心当たりがない場合は、リンクを開いて「${v.notMe}」を選んでください。リストを停止して登録内容を削除し、この件で今後メールをお送りすることはありません。`,
      noEmail:
        "sendm8がリストの登録者にメールを送ることはありません。このアドレスでサインインすると、誰が登録したかを確認し、お使いのメール配信ツール用にリストをエクスポートできます。",
      footer: "登録フォームでこのアドレスがリストの所有者として指定されたため、このメールを一度だけお送りしています。リンクの有効期限は24時間です。",
    },
    listSummary: {
      subject: (v: { total: number }) => `sendm8のリスト：新しい登録${pl(v.total, { other: `${v.total}件` })}`,
      preheader: (v: { total: number }) => `過去24時間に新しい登録が${pl(v.total, { other: `${v.total}件` })}ありました。`,
      heading: (v: { total: number }) => `新しい登録が${pl(v.total, { other: `${v.total}件` })}あります。`,
      intro: "過去24時間のリストの増え方です。",
      growth: (v: { added: string; total: string }) => `新規${v.added}件・合計${v.total}件`,
      open: "リストを開く",
      unclaimed: (v: { email: string }) => `${v.email}でサインインすると、誰が登録したかを確認し、リストをエクスポートできます。無料です。`,
      signIn: "サインインしてリストを見る",
      noEmail: "sendm8がリストの登録者にメールを送ることはありません。リストをエクスポートして、お使いのメール配信ツールから連絡してください。",
      footer: "このメールは1日1通まで、登録があった日にだけお送りします。",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "このまとめの配信を停止",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `まだ受け取り待ちです：${on(v.site)}${messages(v.waiting)}`,
      preheader: (v: { waiting: number }) => `${messages(v.waiting)}が受け取りを待っています。確認すると受け取れます。リマインダーはこの1回だけです。`,
      tag: "リマインダー",
      heading: "フォームの郵便受けがあふれそうです。",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date}に、${v.email}で${on(v.site)}フォームの送信内容を受け取るかどうかをお尋ねしました。まだお返事がなく、${messages(v.waiting)}が受け取りを待っています。`,
      notYours: (v: { notMe: string }) => `お心当たりがなければ、リンクを開いて「${v.notMe}」を選んでください。フォームは完全に停止します。`,
      footer: "このフォームについてお送りするリマインダーはこれが最後です。リンクの有効期限は24時間です。",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `まだ確認待ちです：${on(v.site)}${signUps(v.waiting)}`,
      preheader: (v: { waiting: number }) => `これまでに${people(v.waiting)}が登録しています。あなたのリストであることを確認してください。リマインダーはこの1回だけです。`,
      tag: "リマインダー",
      heading: "リストがまだあなたの確認を待っています。",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date}に、${v.site ? `${v.site}の` : "ある"}登録リストが${v.email}のものかどうかをお尋ねしました。まだお返事がなく、これまでに${people(v.waiting)}が登録しています。`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) => `確認されるまで、このリストに登録できるのは最大${v.limit}人です。それを超えると、新たに登録しようとした人には、時間をおいてもう一度試すよう案内します。`,
      notYours: (v: { notMe: string }) => `お心当たりがなければ、リンクを開いて「${v.notMe}」を選んでください。リストを停止し、登録内容を削除します。`,
      footer: "このリストについてお送りするリマインダーはこれが最後です。リンクの有効期限は24時間です。",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full ? `${on(v.site)}フォームが今月の上限に達しました` : `${on(v.site)}フォームが無料枠${v.limit}件のうち${v.used}件を使いました`,
      preheader: (v: { full: boolean }) =>
        v.full ? "新しい送信は受け付けられていません。サインインすると上限が引き上げられます。" : "上限に達する前に、サインインして上限を引き上げましょう。",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "上限に到達" : `${v.used}／${v.limit}件使用`),
      heading: (v: { full: boolean }) => (v.full ? "フォームが今月の上限に達しました。" : "フォームが人気になってきました。"),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `${on(v.site)}sendm8フォームは、今月の無料枠${v.limit}件をすべて使い切りました。来月1日になるか、サインインするまで、新しい送信は受け付けられません。`
          : `${on(v.site)}sendm8フォームは、アカウントのないフォームに毎月与えられる無料枠${v.limit}件のうち、${v.used}件を使いました。${v.limit}件に達すると、新しい送信は受け付けられなくなります。`,
      fix: (v: { email: string; accountLimit: string }) =>
        `${v.email}でのサインインは無料で、1分で済みます（Google、GitHub、またはメールで届くコード）。上限は月${v.accountLimit}件に引き上げられます。フォームはダッシュボードに移り、すべての送信内容の閲覧、検索、CSVエクスポートができるほか、Discord、Slack、Telegram、webhookへの転送も使えます。`,
      instant: (v: { perDay: number; hour: string }) =>
        `アカウントがない場合、即時メールは1日${v.perDay}通までです。残りは${v.hour}に1通のダイジェストにまとめてお届けします。`,
      button: "サインインして上限を引き上げる",
      otherAddress: "そのアドレスでサインインできない場合は、どのアカウントでもサインインしてから「設定」→「メールアドレス」でこのアドレスを追加してください。確認が済むと、フォームが移ります。",
      footer: "このお知らせは1つのフォームにつき月2回まで、上限が近づいたときと上限に達したときにお送りします。",
    },
    spam: {
      subject: (v: { total: number }) => `${messages(v.total)}がスパムフォルダに振り分けられました`,
      headline: (v: { total: number }) => `今週、${messages(v.total)}がスパムと判定されました。`,
      keptOut: (_v: { total: number }) => "受信トレイには入れていません。",
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${v.total === 1 ? "" : "どれも"}明らかなスパムに見えましたが、フィルタが間違うこともあります。`
          : v.borderline === 1
            ? `${v.total === 1 ? "" : "そのうち1件は"}判定が微妙だったので、念のため確認してみてください。`
            : `${v.borderline}件は判定が微妙だったので、念のため確認してみてください。`,
      inSpam: (v: { n: number }) => `スパム${v.n}件`,
      closeCalls: (v: { n: number }) => pl(v.n, { other: `判定が微妙なもの${v.n}件` }),
      reviewFolder: "このフォームのスパムフォルダを確認",
      reviewButton: "スパムを確認",
      unclaimed: (_v: { total: number }) => "このメールアドレスでサインインすると、内容を確認して、本物のメッセージを受信トレイに戻せます。",
      signInButton: "サインインして確認",
      footer: (v: { days: number }) => `このメールは、スパムが届いたときだけ、週に1回までお送りします。スパムは${v.days}日間保存された後、削除されます。`,
      notSpam: "スパムではない",
      notSpamHint: "判定がきわどかったものを下に載せています。本物のメッセージが混ざっていたら、「スパムではない」リンクで受信箱に戻り、あなたに届きます。",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form}が月間上限に近づいています`,
      preheader: "上限に達すると、翌月1日まで新しい送信は受け付けられません。",
      tag: "上限間近",
      heading: "フォームが月間上限に近づいています。",
      lead: (v: { limit: string }) => `各フォームが受け付けられる送信は、暦月（UTC）あたり${v.limit}件です。今月のこれまでの件数：`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}：${v.used} / ${v.limit}件`,
      atCap: "上限に達すると、新しい送信は保留されずに拒否されます。訪問者には、フォームが月間上限に達したというエラーが表示されます。件数は毎月1日にリセットされます。",
      fix: "スパムも件数に含まれます。ボットがフォームに送信している場合はスパムフォルダで分かります。フォーム設定のハニーポット項目、CAPTCHA、許可するサイトの一覧で止められます。本物のメッセージでさらに必要なら、sendm8は上限なしでセルフホストできます。",
      button: "スパムフォルダを確認",
      footer: "このメールは月に1回までお送りします。",
    },
    needMore: {
      ask: "もっと必要ですか？",
      tell: "欲しい追加機能と、月額約12ドルを払うかどうかを教えてください",
      subject: "sendm8の上限について",
      need: "どれが欲しいですか？訪問者への自動返信、sendm8のブランド表示の削除、上限の引き上げ。どれもまだ存在せず、現在無料のものはこれからも無料です。",
      pay: "そのために月額約12ドルを払いますか？",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `sendm8のファイル保存容量：${v.limit}中${v.used}を使用`,
      tag: "保存容量",
      heading: "ファイルの保存容量が残り少なくなっています。",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `フォームからアップロードされたファイルが、アカウントの容量${v.limit}のうち${v.used}を使っています。`
          : `フォームからアップロードされたファイルが、アカウントのないフォームの容量${v.limit}のうち${v.used}を使っています。`,
      atCap: "容量がいっぱいになっても、メッセージは引き続き届きますが、添付ファイルは保存されません。",
      fixAccount: "不要になったメッセージを削除すると、そのファイルも削除され、容量が空きます。",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `${v.email}で無料でログインすると、新しいファイルはアカウントの容量${v.accountLimit}に数えられます。古いメッセージを削除して、そのファイルの容量を空けることもできます。`,
      buttonAccount: "フォームを開く",
      buttonUnclaimed: "ログイン",
      footer: "このメールは、保存容量が80%を超えている間、月に1回までお送りします。",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list}が定員に達しました` : `${v.list}が定員に近づいています`),
      preheader: (v: { full: boolean }): string => (v.full ? "新しい登録は受け付けられていません。" : "定員に達すると、新しい登録は受け付けられなくなります。"),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "定員到達" : `${v.count}／${v.limit}人`),
      heading: (v: { full: boolean }): string => (v.full ? "リストが定員に達しました。" : "リストが定員に近づいています。"),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `${v.list}には${v.limit}人が登録しており、これが登録できる上限です。新しい登録は受け付けられていません。登録しようとした人には、リストが定員に達したと表示されます。`
          : `${v.list}には${v.count}人が登録しており、上限は${v.limit}人です。上限に達すると新しい登録は受け付けられなくなり、登録しようとした人には、リストが定員に達したと表示されます。`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `${v.email}で無料でサインインすると、リストがアカウントに移り、${v.accountLimit}人まで登録できるようになります。アカウントでは、誰が登録したかを確認し、リストをエクスポートできます。`,
      fixAccount: "リストをエクスポートして、もう載せておく必要のない人を削除するか、リストをお使いのメール配信ツールに移してください。もっと大きなリストが必要な場合、sendm8は上限なしでセルフホストできます。",
      buttonUnclaimed: "サインインして上限を引き上げる",
      buttonAccount: "リストを開く",
      footer: "このお知らせは1つのリストにつき月2回まで、定員が近づいたときと定員に達したときにお送りします。",
    },
    digest: {
      subject: (v: { total: number }) => `sendm8ダイジェスト：新しい送信${pl(v.total, { other: `${v.total}件` })}`,
      preheader: (v: { total: number }) => `今日は新しい送信が${pl(v.total, { other: `${v.total}件` })}ありました。`,
      heading: (v: { total: number }) => `新しい送信が${pl(v.total, { other: `${v.total}件` })}あります。`,
      intro: "前回のダイジェスト以降に届いたものです。",
      more: (v: { n: number }) => `…ほか${v.n}件はダッシュボードでご覧ください。`,
      noFields: "（項目なし）",
      footer: "すぐに受け取りたい場合は、ご自身のResendキーを追加すると、即時メールが無制限になります。",
      settings: "メール設定",
      instantCap: (v: { perDay: number }) =>
        `ダイジェストで届いた理由：1日の即時メールが${v.perDay}件に達し、sendm8の共有送信元の1日の上限に届いたため、残りはこのメールにまとめました。`,
      instantCapFix: "ご自身のResendキーを設定すると上限がなくなります（ダッシュボードの「Email & BYOK」）。Discord、Slack、Telegram、Webhookには上限がありません。",
      instantCapFixUnclaimed: "無料でログインすると、上限をなくすご自身のResendキーを追加したり、上限のないDiscord、Slack、Telegram、Webhookで毎回メッセージを受け取ったりできます。",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code}：sendm8のサインインコード`,
      preheader: (v: { minutes: number }) => `サインインページで入力してください。1回限り、${`${v.minutes}分`}有効です。`,
      heading: "サインインコード",
      lead: (v: { email: string }) => `${v.email}としてサインインするには、sendm8のサインインページでこのコードを入力してください。`,
      codeLabel: "サインインコード",
      expires: (v: { minutes: number }) => `1回限り、${`${v.minutes}分`}有効です。`,
      notYou: "心当たりがない場合は、このメールは無視してください。コードがなければ誰もサインインできず、コードは自動で無効になります。",
      footer: "このアドレスでsendm8へのサインインが求められたため、このメールをお送りしています。",
    },
    signInAttached: {
      subject: "sendm8へのサインイン",
      preheader: "このアドレスはsendm8のアカウントに含まれているため、サインインコードはお送りしていません。",
      heading: "いつもの方法でサインインしてください。",
      lead: (v: { email: string }) => `${v.email}宛てにsendm8のサインインコードが求められました。このアドレスはsendm8のアカウントに追加されているため、コードはお送りしていません。`,
      fix: "そのアカウントにいつもの方法でサインインしてください。フォームはそちらにあります。",
      button: "サインインページへ",
      notYou: "心当たりがない場合は、このメールは無視してください。何も変わっていません。",
      footer: "このアドレスでsendm8へのサインインが求められたため、このメールをお送りしています。",
    },
  },

  page: {
    languagePage: {
      title: "メールの言語",
      heading: "どの言語でお送りしましょうか？",
      lead: (v: { email: string }) => `アカウントに未登録のフォームについて、sendm8が${v.email}宛てに送るメールの言語を選んでください。`,
      saved: "保存しました。今後はこの言語でお送りします。",
      none: "変更できる項目はありません。このアドレスのフォームはすでにアカウントに登録されており、アカウントのメールは現在英語のみです。",
    },
    poweredBy: (v: { sendm8: string }) => `提供：${v.sendm8}`,
    language: "言語",
    back: (v: { host: string }) => `${v.host}に戻る`,
    goBack: "戻る",
    expired: {
      title: "リンクの有効期限切れ",
      heading: "このリンクは賞味期限切れです。",
      body: "確認リンクの有効期限は24時間で、使えるのは1回だけです。新しいリンクがすでに届いている場合は、そちらをお使いください。次の送信があったときに、新しいリンクをお送りします。",
      resendBody: "確認リンクの有効期限は24時間です。同じアドレスに新しいリンクをお送りできます。",
      resend: "新しいリンクを送る",
      /** Instead of body, for a list's link. */
      listBody: "確認リンクの有効期限は24時間で、使えるのは1回だけです。新しいリンクがすでに届いている場合は、そちらをお使いください。次の登録があったときに、新しいリンクをお送りします。",
    },
    resend: {
      title: "新しいリンクを送信しました",
      heading: "受信トレイをご確認ください。",
      body: "同じアドレスに新しい確認リンクをお送りしました。有効期限は24時間です。数分たっても届かない場合は、迷惑メールフォルダもご確認ください。",
      failedTitle: "リンクを送信できませんでした",
      failedHeading: "新しいリンクを送信できませんでした。",
      failedBody: "明日もう一度お試しください。または、このアドレスでsendm8にサインインしてください。フォームがあなたのアカウントに移り、届いていたメッセージが配信されます。",
      /** Instead of failedBody, for a list. */
      failedBodyList: "明日もう一度お試しください。または、このアドレスでsendm8にサインインしてください。リストが、これまでに登録した人とともにあなたのアカウントに移ります。",
    },
    confirm: {
      title: "フォーム送信の確認",
      heading: "送信内容をお届けしますか？",
      lead: (v: { email: string }) => `ウェブサイトのフォームが、送信内容を${v.email}宛てに送ろうとしています。`,
      yes: "はい、届けてください",
      no: "私ではありません（停止する）",
    },
    confirmList: {
      title: "登録リストの確認",
      heading: "このリストはあなたのものですか？",
      lead: (v: { email: string }) => `ウェブサイトの登録フォームが、${v.email}のために登録者のリストを保管しています。`,
      yes: "はい、私のリストです",
    },
    confirmedList: {
      heading: "完了です。リストが有効になりました。",
      body: (v: { email: string }) =>
        `このリストは${v.email}のものになりました。登録があった日には、短いまとめをお送りします。sendm8がリストの登録者にメールを送ることはありません。`,
      pitch:
        "このメールアドレスでサインインすると、誰が登録したかを確認したり、希望した人を削除したり、お使いのメール配信ツール用にリストをCSVでエクスポートしたりできます。無料です。Google、GitHub、またはこのアドレスに届くコードでサインインできます。",
      signIn: "サインインしてリストを見る",
    },
    declined: {
      title: "停止しました",
      heading: "完了。停止しました。",
      body: (v: { email: string }) =>
        `このフォームから${v.email}には何も届かなくなり、この件で今後メールをお送りすることもありません。受け取り待ちのメッセージは削除しました。`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) => `その登録リストは停止しました。新しい登録は受け付けず、この件で${v.email}宛てにメールをお送りすることもありません。集まった登録内容は削除しました。`,
      mixedBody: (v: { email: string }) =>
        `それらのフォームと登録リストは停止しました。この件で${v.email}宛てにメールをお送りすることはありません。受け取り待ちのメッセージと、リストに集まった登録内容は削除しました。`,
    },
    unsubscribe: {
      title: "配信停止",
      heading: "このアドレスへのフォーム送信メールを停止しますか？",
      lead: (v: { email: string }) =>
        `sendm8は、フォームに届いたメッセージを${v.email}宛てに送らなくなります。メッセージは引き続き保存され、ログイン後にフォームの設定からメールを再開できます。`,
      stop: "メールを停止する",
      done: "完了。送信内容のメールは届かなくなります。",
      doneBody: (v: { email: string }) =>
        `sendm8は今後、フォームの送信内容を${v.email}宛てに送りません。送信内容は引き続き保存されます。このアドレスでログインすると、確認やメールの再開ができます。`,
      stopForm: "このフォームを停止しますか？",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "このリストを停止しますか？",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "毎日のまとめを停止しますか？",
      lead: (v: { email: string }) =>
        `sendm8は、リストに登録した人数を毎日${v.email}宛てにお知らせするのをやめます。登録は引き続き受け付け、リストに保存されます。このアドレスでサインインすると、まとめを再開できます。`,
      done: "完了。毎日のまとめは届かなくなります。",
      doneBody: (v: { email: string }) =>
        `sendm8は今後、毎日のまとめを${v.email}宛てに送りません。登録は引き続き受け付けます。このアドレスでサインインすると、リストの確認やまとめの再開ができます。`,
    },
    verdict: {
      title: "スパムかどうか",
      spamHeading: "このメッセージをスパムにしますか？",
      spamLead: (v: { form: string }) => `${v.form}のスパムフォルダに移動します。同じ送信者からこのフォームに届く次のメッセージも、スパムに振り分けられやすくなります。`,
      spam: "スパムにする",
      notSpamHeading: "このメッセージを受信箱に戻しますか？",
      notSpamLead: (v: { form: string }) => `${v.form}のスパムフォルダから出します。同じ送信者からの次のメッセージは、スパムと判定されにくくなります。`,
      notSpam: "スパムではない",
      spamDone: "スパムにしました。",
      spamDoneBody: (v: { form: string }) => `${v.form}のスパムフォルダに移動しました。`,
      notSpamDone: "受信箱に戻しました。",
      notSpamDoneBody: (v: { form: string }) => `${v.form}の受信箱に戻りました。`,
      delivering: "本来届くはずだったとおり、今からお届けします。",
      undo: "元に戻す",
      stuckHeading: "このメッセージはここからは移動できません。",
      stuckBody: "確認のため保留中か、受信箱にもスパムにももうありません。ログインして確認してください。",
      expired: "メッセージを振り分けるリンクの有効期間は1か月です。ログインしてダッシュボードから移動してください。",
      signIn: "ログイン",
    },
    formEmails: {
      title: "このフォームのメール",
      stopHeading: (v: { form: string }) => `${v.form}のメールを停止しますか？`,
      stopLead: (v: { form: string; email: string }) => `sendm8は、${v.form}に届いたメッセージを${v.email}宛てに送らなくなります。メッセージは引き続き保存され、ほかのフォームのメールはこれまでどおり届きます。このリンクからいつでもメールを再開できます。`,
      stop: "このフォームのメールを停止",
      offHeading: (v: { form: string }) => `${v.form}のメールは停止中です。`,
      offBody: (v: { email: string }) => `新しいメッセージは引き続き保存されますが、メールでは届きません。${v.email}でログインすると読めます。気が変わったら、このリンクからいつでもメールを再開できます。`,
      resume: "メールを再開する",
      onHeading: (v: { form: string }) => `${v.form}のメールを再開しました。`,
      onBody: (v: { email: string }) => `新しいメッセージは再び${v.email}宛てに届きます。停止中に届いたメッセージはメールで送られていません。このアドレスでログインすると読めます。`,
      signIn: "ログインしてメッセージを読む",
      claimedHeading: "このフォームはアカウントに移りました。",
      claimedBody: "ログイン後、フォームの通知設定からメールのオン・オフを切り替えてください。",
      settings: "通知設定を開く",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "このリストの毎日のまとめ",
      stopHeading: (v: { list: string }) => `${v.list}の毎日のまとめを停止しますか？`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8は、${v.list}に登録した人数を毎日${v.email}宛てにお知らせするのをやめます。登録は引き続き受け付け、リストに保存されます。このリンクからいつでもまとめを再開できます。`,
      stop: "このまとめの配信を停止",
      offHeading: (v: { list: string }) => `${v.list}の毎日のまとめは停止中です。`,
      offBody: (v: { email: string }) =>
        `登録は引き続き受け付け、リストに保存されます。${v.email}でサインインすると、誰が登録したかを確認できます。気が変わったら、このリンクからいつでもまとめを再開できます。`,
      resume: "まとめを再開する",
      onHeading: (v: { list: string }) => `${v.list}の毎日のまとめを再開しました。`,
      onBody: (v: { email: string }) => `登録があった日には、再び${v.email}宛てにまとめが届きます。`,
      claimedHeading: "このリストはアカウントに移りました。",
      claimedBody: "サインイン後、リストの設定から毎日のまとめのオン・オフを切り替えてください。",
      dashboard: "ダッシュボードを開く",
    },
    confirmed: {
      title: "確認しました",
      heading: "完了です。メールをお届けします。",
      body: (v: { email: string }) => `今後、送信内容は${v.email}に届きます。まずは受け取り待ちのものからお届けします。`,
      pitch:
        "このメールアドレスでサインインすると、フォームがアカウントに移ります。すべてのメッセージを1か所に保存でき、スパムフォルダも確認でき、必要ならDiscord、Slack、Telegramへの通知も使えます。無料です。Google、GitHub、またはこのアドレスに届くコードでサインインできます。",
      signIn: "サインインしてメッセージを見る",
    },
    goLive: {
      heading: "残りはあと1つ、サイトへの設置です",
      body: "あなたのサイトからのメッセージはまだ届いていません。フォームを設置済みの場合は、公開中のサイトからご自身宛てに1件送って確認してください。まだの場合は、次の文章をお使いのAIツールか、サイトの制作担当者に渡してください。",
      html: "HTMLで自分でフォームを追加する",
    },
    openDashboard: {
      button: "ダッシュボードを開く",
      note: (v: { email: string; minutes: number }) => `パスワードなしで${v.email}としてサインインします。ボタンは${`${v.minutes}分間`}有効です。`,
      pitch: "フォームには無料のダッシュボードも付いています。すべてのメッセージを1か所に保存でき、スパムフォルダも確認でき、必要ならDiscord、Slack、Telegramへの通知も使えます。",
      listPitch: "リストには無料のダッシュボードも付いています。登録した人を確認したり、希望した人を削除したり、リストをCSVで書き出してお使いのメール配信ツールに取り込んだりできます。",
      signedInOther: (v: { email: string; current: string }) =>
        `${v.current}でサインインしています。${v.email}のフォームとリストをこのアカウントに移すには、「設定」→「メールアドレス」でこのアドレスを追加してください。`,
      attached: (v: { email: string }) => `${v.email}はsendm8のアカウントに含まれています。そのアカウントにいつもの方法でサインインしてください。`,
      title: "サインイン",
      expiredHeading: "このボタンは期限切れです。",
      expiredBody: "ボタンは確認後の数分間、1回だけ使えます。GitHub、Google、またはメールでお送りするコードでサインインしてください。",
      attachedHeading: "いつもの方法でサインインしてください。",
      signedInHeading: "別のアカウントでサインインしています。",
      signIn: "サインイン",
    },
    heardFrom: {
      title: "sendm8をどこで知りましたか？",
      oneTap: "任意です。タップ1回で終わります。",
      choices: {
        search: "検索エンジン",
        ai_tool: "AIツール（ChatGPT、Claude、Lovable…）",
        github: "GitHub",
        social: "SNS",
        friend: "友人や同僚",
        article: "ブログや記事",
        other: "その他",
      },
      thanks: "ありがとうございます。参考になります。",
      whichOne: "どれですか？",
      optional: "（任意）",
      orTypeAnother: "またはほかの名前を入力",
      anythingToAdd: "補足があればどうぞ",
      placeholderFriend: "どなたにお礼を言えばいいですか？",
      placeholderAi: "どれですか？",
      placeholderOther: "どのサイト、記事、人ですか？",
      save: "保存",
      saved: "保存しました",
      expiredHeading: "この質問の受付は終了しました。",
      expiredBody: "確認後の数分間だけ、1回答えられます。確認した内容はどちらにしても有効です。",
    },
    challenge: {
      title: "簡単な確認",
      heading: "簡単な確認です。",
      lead: (v: { form: string }) => `${v.form}へのメッセージは送信の準備ができています。人間による操作かどうかだけ確認させてください。`,
      noScript: "この確認にはJavaScriptが必要です。有効にしてから再読み込みしてください。",
      send: "メッセージを送信",
      tooMany: "試行回数が多すぎます。1分ほど待ってから、もう一度お試しください。",
      unavailable: "現在、確認を実行できませんでした。もう一度お試しください。",
      failed: "確認に通りませんでした。もう一度お試しください。",
      expiredTitle: "リンクの有効期限切れ",
      expiredHeading: "この確認は期限切れです。",
      expiredBody: "フォームに戻って、もう一度メッセージを送信してください。",
    },
    ownForm: {
      title: "フォームにスパムが届いていますか？",
      heading: "フォームにスパムが届いていますか？",
      lead: "このリンクは、フォームから届いたメッセージについての sendm8 のメールに載っていたものです。不正利用の報告はフォームそのものを報告するもので、入力した人を報告するものではありません。そのため、スパムは止まりません。",
      fix: "これらのメールが届くアドレスでサインインしてください。無料で、フォームとスパムフォルダが使えます。スパムをそこへ移すと、次からその送信者をより早く見分けます。メールを1日1回のまとめにしたり、オフにしたりもできます。",
      signIn: "サインインして対処する",
      misused: "フォームそのものがフィッシングや詐欺などの不正に使われていますか？",
      report: "フォームを報告",
    },
    error: {
      title: "送信できませんでした",
      heading: "うまく届きませんでした。",
      slowDown: "少しお待ちください。",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "登録できませんでした",
    },
  },

  visitor: {
    rate_limited: "送信回数が多すぎます。1分ほどおいて、もう一度お試しください。",
    form_not_found: "このフォームは存在しません。フォームのaction URLを確認してください。",
    form_disabled: "このフォームは無効になっています。",
    form_paused: "このフォームは現在、送信を受け付けていません。",
    origin_not_allowed: "このフォームは、このウェブサイトからの送信を受け付けていません。",
    blocked: "この送信はブロックされました。",
    site_blocked: "このウェブサイトからの送信はブロックされています。",
    new_endpoints_paused: "新しいメールエンドポイントの作成は一時停止中のため、このメッセージは送信されませんでした。しばらくしてからもう一度お試しください。",
    domain_bouncing: "このアドレスのドメイン宛てのメールが本日バウンスしているため、このドメインでの新しいメールエンドポイントの作成はUTCの午前0時まで一時停止中で、このメッセージは送信されませんでした。アドレスが正しいか確認するか、明日もう一度お試しください。",
    quota_exceeded: "このフォームは今月の送信上限に達しました。",
    captcha_unavailable: "現在、CAPTCHAを確認できませんでした。もう一度お試しください。",
    captcha_failed: "CAPTCHAを完了してから、もう一度お試しください。",
    too_many_new_forms: "現在、新しいフォームのエンドポイントが多すぎます。明日もう一度お試しください。",
    tor_not_allowed: "このフォームはTor経由の送信を受け付けていません。Torを使わずにもう一度送信してください。",
    unconfirmed_forms_waiting: "このメールアドレスには、確認待ちの新しいフォームがすでにあります。お送りしたメールのリンクから確認する（迷惑メールフォルダもご確認ください）か、このアドレスでsendm8にログインしてから、もう一度お試しください。",
    new_forms_paused: "この1時間にsendm8で新しいメールエンドポイントが多数作成されたため、新規作成を一時停止しています。1時間後にもう一度お試しいただくか、sendm8にログインして今すぐフォームを作成してください。",
    inbox_declined: "このメールアドレスの所有者から、フォームの送信内容を送らないよう依頼されています。ご本人の場合は、このアドレスでsendm8にログインしてフォームを設定してください。",
    internal_error: "こちら側で問題が発生しました。もう一度お試しください。",
    invalid_email: "有効なメールアドレスを入力してください。",
    list_not_found: "この登録リストは存在しません。フォームのaction URLを確認してください。",
    list_paused: "このリストは現在、登録を受け付けていません。",
    list_full: "このリストは定員に達したため、新しい登録を受け付けていません。",
    list_waiting: "このリストは新しいため、所有者が確認するまで登録を受け付けられません。しばらくしてからもう一度お試しください。",
    email_required: "メールアドレスを入力してください。",
    disposable_email: (v: { domain: string }) => `${v.domain}のアドレスは一時的なものです。今後も使うアドレスを入力してください。`,
    payload_too_large: (v: { size: string }) => `送信できるサイズは${v.size}までです。`,
    field_too_large: (v: { field: string; size: string }) => `「${v.field}」欄が長すぎます（上限${v.size}）。`,
    file_too_large: (v: { file: string; size: string }) => `「${v.file}」は大きすぎます。ファイルは${v.size}までです。`,
    too_many_files: (v: { n: number }) => `送信できるファイルは${v.n}個までです。`,
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "登録回数が多すぎます。1分ほどおいて、もう一度お試しください。",
    origin_not_allowed: "このリストは、このウェブサイトからの登録を受け付けていません。",
    blocked: "この登録はブロックされました。",
    site_blocked: "このウェブサイトからの登録はブロックされています。",
    tor_not_allowed: "このリストはTor経由の登録を受け付けていません。Torを使わずにもう一度お試しください。",
    new_endpoints_paused: "新しいリストの作成は一時停止中のため、登録されませんでした。しばらくしてからもう一度お試しください。",
    domain_bouncing: "このリストの所有者のドメイン宛てのメールが本日バウンスしているため、このドメインでの新しいリストの作成はUTCの午前0時まで一時停止中で、登録されませんでした。明日もう一度お試しください。",
    too_many_new_forms: "現在、新しいフォームとリストが多すぎるため、この新しいリストはまだ開始できず、登録されませんでした。明日もう一度お試しください。",
    new_forms_paused: "この1時間にsendm8で新しいフォームとリストが多数作成されたため、新規作成を一時停止しており、登録されませんでした。1時間後にもう一度お試しいただくか、sendm8にログインして今すぐリストを作成してください。",
    unconfirmed_forms_waiting: "このメールアドレスには、確認待ちの新しいフォームまたはリストがすでにあります。お送りしたメールのリンクから確認する（迷惑メールフォルダもご確認ください）か、このアドレスでsendm8にログインしてから、もう一度お試しください。",
    inbox_declined: "このメールアドレスの所有者から、登録リストを保管しないよう依頼されています。ご本人の場合は、このアドレスでsendm8にログインしてリストを設定してください。",
    payload_too_large: (v: { size: string }) => `登録できるサイズは${v.size}までです。`,
  },

  thanks: {
    language: "言語",
    title: "ありがとうございます",
    titleNamed: "ありがとうございます · {name}",
    sent: "送信しました",
    headingStrong: "ありがとうございます。",
    heading: "メッセージをお届けしています。",
    body: "サイトの運営者にお渡ししました。返信が必要な場合は、ご入力いただいた連絡先に連絡があります。",
    bodyNamed: "{name}にお渡ししました。返信が必要な場合は、ご入力いただいた連絡先に連絡があります。",
    pendingHeading: "メッセージは保存されました。",
    pending: "このフォームは新しいため、サイトの運営者がメールアドレスを確認しだい、お届けします。",
    ownerSent: "このフォームの運営者の方へ：確認用リンクをメールでお送りしました。受信トレイと迷惑メールフォルダをご確認ください。",
    ownerSending: "このフォームの運営者の方へ：確認用リンクをメールでお送りしています。受信トレイと迷惑メールフォルダをご確認ください。",
    listSent: "登録しました",
    listHeading: "リストに登録されました。",
    listBody: "ご登録ありがとうございます。",
    listBodyNamed: "{name}へのご登録ありがとうございます。",
    listPosition: "あなたは{n}番目です。",
    listOwnerSent: "このリストの運営者の方へ：確認用リンクをメールでお送りしました。受信トレイと迷惑メールフォルダをご確認ください。",
    listOwnerSending: "このリストの運営者の方へ：確認用リンクをメールでお送りしています。受信トレイと迷惑メールフォルダをご確認ください。",
    back: "戻る",
    backTo: "{host}に戻る",
    received: "受信：{time}",
    justNow: "たった今",
    ref: "参照番号",
    poweredBy: "提供：{sendm8}",
    report: "不正利用を報告",
  },
};
