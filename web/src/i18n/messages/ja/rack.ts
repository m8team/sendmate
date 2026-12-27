import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ja');

export const rack: AppMessages['rack'] = {
  title: 'フォーム',
  newForm: '新しいフォーム',
  formCount: (v: { n: number }) => pl(v.n, { other: `フォーム${v.n}件` }),
  formCountUnread: (v: { n: number; unread: string }) => pl(v.n, { other: `フォーム${v.n}件 · 未読 ${v.unread}` }),
  loadFailed: 'フォームを読み込めませんでした',

  table: {
    label: 'あなたのフォーム',
    colForm: 'フォーム',
    colUnread: '未読',
    colMonth: '今月',
    colLast: '最終送信',
    colEndpoint: 'エンドポイント',
    emptyTitle: 'フォームはまだありません',
    emptyBody: 'フォームを作成してエンドポイントを取得し、サイトのフォームの送信先に指定してください。',
    monthlyLimit: (v: { limit: string }) => `各フォームが受け付ける送信は月${v.limit}件までです。`,
    listsElsewhere: 'リストは「リスト」にあります',
  },

  row: {
    pending: (v: { address: string }) => `${v.address}にお送りしたメールで確認すると、配信が始まります。`,
    pendingNoAddress: 'アドレスにお送りしたメールで確認すると、配信が始まります。',
    paused: '再開するまで、新しい送信は拒否されます。',
    disabled: '送信を受け付けていません。',
    disabledFlag: (v: { flag: string }) => `送信を受け付けていません（${v.flag}）。`,
    unreadSuffix: ' 未読',
    monthSuffix: '（今月）',
    noneYet: 'まだなし',
    copyEndpoint: 'エンドポイントをコピー',
    copyEndpointFor: (v: { name: string }) => `${v.name}のエンドポイントをコピー`,
    endpointCopied: 'エンドポイントをコピーしました',
  },

  otherAddress: {
    title: 'ここにあるはずのフォームが見当たりませんか？',
    sent: (v: { email: string }) => `${v.email}にリンクをお送りしました。開いて、そのアドレス宛てのフォームをここに移すことを選んでください。`,
    body: (v: { email: string }) =>
      `URLにアドレスを入れて作ったフォーム（<code>/f/hello@yourbusiness.com</code> など）は、そのアドレスのものです。現在 ${v.email} でサインインしています。もう一方のアドレスを追加すると、そのフォームをここに移せます。`,
    inputLabel: 'フォームの送信先アドレス',
    send: 'リンクを送る',
    sending: '送信中…',
    invalid: 'フォームの送信先のメールアドレスを入力してください。',
  },

  heardFrom: {
    title: 'sendm8をどこで知りましたか？',
    sub: '質問は1つ、お聞きするのも1回だけです。何が役立っているかを知る参考にします。',
    thanks: 'ありがとうございます。参考になります。',
    choices: {
      search: '検索エンジン',
      ai_tool: 'AIツール（ChatGPT、Claude、Lovable…）',
      github: 'GitHub',
      social: 'SNS',
      friend: '友人や同僚',
      article: 'ブログや記事',
      other: 'その他',
      skipped: '質問をスキップ',
    },
    whichOne: 'どれですか？',
    optional: '（任意）',
    orTypeAnother: 'またはほかの名前を入力',
    anythingToAdd: '補足があればどうぞ',
    placeholderFriend: 'どなたにお礼を言えばいいですか？',
    placeholderAi: 'どれですか？',
    placeholderOther: 'どのサイト、記事、人ですか？',
    skip: 'スキップ',
  },
};
