import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ja');

export const onboarding: AppMessages['onboarding'] = {
  title: '新しいフォーム',
  crumbForms: 'フォーム',
  heading: '新しいフォーム',
  sub: '名前を付けて、送信の届け先を選び、スニペットをサイトに追加しましょう。',

  step: {
    open: '開く',
    editName: '名前を編集',
    editDestinations: '届け先を編集',
    openSnippet: 'スニペットを開く',
    continue: '次へ',
  },

  name: {
    heading: '名前を付ける',
    label: 'フォーム名',
    placeholder: 'ポートフォリオのお問い合わせ',
    hint: 'あなただけに表示されます。',
    creating: '作成中…',
    required: '名前を付けてください。一覧で見分けがつけば何でも構いません。',
    tooLong: (v: { max: number }) => pl(v.max, { other: `${v.max}文字未満にしてください。ラベルに収まる長さでお願いします。` }),
  },

  destinations: {
    heading: '送信の届け先',
    intro: '送信は必ず受信トレイに届きます。ほかに届けたい場所があれば追加してください。後から変更できます。',
    otherChannels: 'その他のチャンネル',
    optional: '（任意）',
    notVerified: '{email} はまだ確認されていません。確認が済むとメールが届き始めます。',
    errorTitle: 'まだ設定が完了していません',
    emailFailed: (v: { error: string }) => `メール：${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}：${v.error}`,
  },

  email: {
    name: 'メール',
    sub: '送信1件につきメール1通',
    sendTo: '送信先',
    notVerified: '未確認',
    pendingLabel: (v: { email: string }) => `${v.email}、確認待ち`,
    different: '別のアドレス',
    newLabel: '新しいアドレス',
    placeholder: 'hello@yourdomain.com',
    newHint: '確認用のリンクをお送りします。',
    required: 'どのアドレスに送りますか？',
    invalid: 'メールアドレスの形式が正しくないようです。入力ミスがないか確認してください。',
    alreadyVerified: 'そのアドレスはすでに確認済みです。上の一覧から選んでください。',
  },

  channel: {
    webhookSub: '署名付きJSON POST',
    telegramSub: 'ボットからのメッセージ',
    chatSub: 'Webhookでメッセージ',
    label: 'ラベル',
    webhookPlaceholder: 'Zapier、CRM…',
    telegramPlaceholder: '自分のスマホ',
    chatPlaceholder: '#form-submissions',
    botToken: 'ボットトークン',
    chatId: 'チャットID',
    endpointUrl: 'エンドポイントURL',
    webhookUrl: (v: { channel: string }) => `${v.channel}のWebhook URL`,
  },

  snippet: {
    heading: 'サイトに追加する',
    intro: 'エンドポイントが使えるようになりました。フォームの <code>action</code> に指定してください。',
    endpointCopied: 'エンドポイントをコピーしました',
    secretCopied: '署名シークレットをコピーしました',
    snippetCopied: 'スニペットをコピーしました',
    secretTitle: 'Webhookの署名シークレットを今すぐコピーしてください',
    secretBody: '表示されるのはこの1回だけです。フォームの設定で再生成できます。',
    framework: 'フレームワーク',
    testTitle: 'テストを送信',
    testBody: '選んだすべての届け先に、本物の送信を1件届けます。',
    sendTest: 'テストを送信',
    sending: '送信中…',
    goToInbox: '受信トレイへ',
    testInTransit: 'テスト送信を配達中…',
    testFailed: (v: { error: string }) => `テストを送れませんでした：${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `${v.tracking}を受け付けました。${v.list}にお届けします。`,
    listSeparator: '、',
    yourInbox: '受信トレイ',
    emailHeld: 'メール（アドレスの確認まで保留）',
    testName: 'テスト・メイト',
    testMessage: 'どうも！sendm8の設定ページから送ったテスト送信です。',
  },

  dest: {
    inbox: 'ダッシュボードの受信トレイ',
    alwaysOn: '常にオン',
    email: 'メール',
    addressToCome: 'アドレス未入力',
    awaitingVerification: '確認待ち',
    detailsToCome: '詳細未入力',
  },
};
