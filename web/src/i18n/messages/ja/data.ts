import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ja');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `AIによる再チェック：${v.pct}%の確率でスパム`,
    ai: 'AIによる再チェックでスパムの疑いあり',
    links: (v: { n: number }) => pl(v.n, { other: `1通のメッセージにリンクが${v.n}個` }),
    linksMany: '1通のメッセージにリンクが大量',
    phrases: (v: { n: number }) => pl(v.n, { other: `既知のスパム表現が${v.n}個` }),
    phrasesMany: '既知のスパム表現が複数',
    markupLinks: 'HTMLやBBCodeで書かれたリンク（スパムボットの常套手段）',
    urlOnly: 'メッセージがリンクだけ',
    disposable: '使い捨てメールのサービスから送信',
    disposableFrom: (v: { domain: string }) => `使い捨てメールのサービスから送信（${v.domain}）`,
    gibberish: 'メッセージがキーボードを適当に叩いたような文字列',
    noBrowser: 'スクリプトによる送信（ブラウザも送信元ページもなし）',
    honeypot: '隠しハニーポット欄が入力されていた',
    sensitive: 'パスワードやカード情報を集めているような項目がある',
    sensitiveField: (v: { field: string }) => `パスワードやカード情報を集めているような項目がある（「${v.field}」）`,
    phishingLure: 'フィッシングのような内容（アカウントの問題と確認用リンク）',
    walletAddress: '暗号資産のウォレットアドレスが含まれています',
    botSender: '別のフォームでボットとして検出されたアドレスからの送信',
    sameText: '同じ文面で数分のうちに複数の新しいフォームが作られた',
    formFlagged: 'フォームが審査対象になっています',
    marketplacePhish: 'フリマ詐欺のような内容（「商品が売れました」と受け取り用リンク）',
    leadgenSender: '営業メールの大量送信に使われるドメインからの送信',
    placeholderPhone: '既知のスパムボットが入力する偽の電話番号がある',
    generatedCompany: '会社名がボットの作った架空の名前に見える',
    botLead: '既知のフォームボットが使う架空の情報で入力されている',
    botCompany: '会社名が有名ブランド（既知のフォームボットの特徴）',
    botName: '姓名がつながっている（既知のフォームボットの特徴）',
    other: '自動チェックのひとつで検出',
  },
  deliveryError: {
    recipient_removed: 'アドレスがアカウントから削除されました',
    channel_disabled: 'ダイジェストの送信前にチャンネルがオフになりました',
    recipient_unverified: 'アドレスがまだ確認されていません',
    byok_key_rejected: 'ResendがAPIキーを拒否したため、ダイジェストでお届けします',
    instant_limit_reached: '今日の即時メールの上限に達したため、ダイジェストでお届けします',
    channel_type_unsupported: 'この種類のチャンネルはこのフォームでは使えません',
  },
  removedChannel: '削除されたチャンネル',
  request: {
    serverError: 'こちら側で問題が発生しました。少し待ってからもう一度お試しください。',
    failed: 'うまくいきませんでした。もう一度お試しください。',
    network: 'sendm8に接続できませんでした。インターネット接続や、広告ブロッカーがリクエストを止めていないかを確認して、もう一度お試しください。',
    networkShort: 'sendm8に接続できませんでした。接続を確認して、もう一度お試しください。',
    badResponse: 'サーバーから想定外の応答がありました。もう一度お試しください。',
  },
};
