import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ja');

export const lists: AppMessages['lists'] = {
  newList: '新しいリスト',

  rack: {
    title: 'リスト',
    sub: 'ウェイティングリストやニュースレターの登録です。sendm8が保管しますが、登録者にメールを送ることはありません。',
    label: 'あなたのリスト',
    colList: 'リスト',
    colPeople: '登録者',
    count: (v: { n: number; people: number; count: string }) => pl(v.n, { other: `リスト${v.n}件 · 登録者${v.count}人` }),
    loadFailed: 'リストを読み込めませんでした',
    emptyTitle: 'リストはまだありません',
    howItWorks: 'リストの仕組み',
  },

  create: {
    title: '新しいリスト',
    sub: 'ウェイティングリストやニュースレターの登録欄です。サイトで登録してもらい、sendm8がリストを保管します。登録者への連絡は、リストをエクスポートしてお使いのメール配信ツールから行ってください。',
    nameLabel: '名前',
    namePlaceholder: 'リリースのウェイティングリスト',
    create: 'リストを作成',
    creating: '作成中…',
  },

  page: {
    title: 'リスト',
    pageTitle: (v: { name: string }) => `${v.name} · リスト`,
    count: (v: { n: number; count: string }) => pl(v.n, { other: `登録者${v.count}人` }),
    exportCsv: 'CSVをエクスポート',
  },

  noEmail: {
    title: 'sendm8がこのリストの登録者にメールを送ることはありません',
    body: 'リストをエクスポートして、お使いのメール配信ツールから連絡してください。配信停止の希望もそのツールで反映してください。削除を求められたら、ここからも削除してください。',
  },

  state: {
    pendingBody: (v: { address: string }) => `${v.address}にリンクをお送りしました。クリックされるまで、登録は保存されますが、受け付けられるのはわずかな件数だけです。`,
    pausedTitle: '登録を一時停止中です',
    pausedBody: '登録しようとした人はお断りします。リストの登録者は削除されません。',
    openSettings: '設定で再開する',
    disabledTitle: 'このリストは停止されています',
    disabledBody: (v: { flag: string | null }) => `登録を受け付けていません${v.flag ? `（${v.flag}）` : ''}。`,
  },

  setup: {
    title: 'サイトに追加する',
    intro: 'フォームの <code>action</code> にこのエンドポイントを指定してください。<code>email</code> 項目が必要です。<code>name</code> やほかの項目も保存されます。',
    endpoint: 'エンドポイント',
    snippetButton: 'ウェイティングリストに登録',
    snippetCopied: 'HTMLをコピーしました',
    countNote: (v: { url: string }) => `登録者数を表示するには、<code>${v.url}</code> を取得してください。`,
  },

  people: {
    title: '登録者',
    search: 'アドレスで検索',
    colEmail: 'メールアドレス',
    colName: '名前',
    colSignedUp: '登録日時',
    colSource: '登録元',
    colActions: '操作',
    consent: (v: { text: string }) => `同意した内容：「${v.text}」`,
    loading: 'このリストの登録者を読み込んでいます',
    empty: 'まだ誰も登録していません。',
    noMatches: (v: { q: string }) => `「${v.q}」を含むアドレスはリストにありません。`,
    loadFailed: 'このリストの登録者を読み込めませんでした',
    loadMore: 'さらに読み込む',
    removeLabel: (v: { email: string }) => `${v.email}を削除`,
    confirmRemove: (v: { email: string }) => `${v.email}をリストから削除しますか？元に戻せません。`,
    removed: (v: { email: string }) => `${v.email}を削除しました`,
    removeFailed: (v: { error: string }) => `削除できませんでした：${v.error}`,
  },

  removeAddress: {
    title: 'アドレスを削除',
    desc: '配信停止やデータ削除の依頼に使います。どのような表記で登録していても、そのアドレスで登録した人を削除します。',
    label: 'メールアドレス',
    submit: '削除',
    working: '削除中…',
    invalid: 'メールアドレスを入力してください。',
    removed: (v: { n: number; email: string }) => pl(v.n, { other: `${v.email}で登録された${v.n}件をリストから削除しました。` }),
    none: (v: { email: string }) => `${v.email}で登録した人はリストにいません。`,
  },

  summary: {
    sub: 'このリストについてsendm8からお送りするメールです。',
    title: '毎日のまとめメール',
    desc: (v: { time: string }) => `登録があった日の${v.time}ごろに、何人登録したかをお知らせします。届くのはあなただけで、リストの登録者に送られることはありません。`,
  },

  spamSub: 'ハニーポット項目とご自身のTurnstileウィジェットで、ボットの登録を防ぎます。',

  danger: {
    resume: '登録を再開',
    pause: '登録を一時停止',
    tagActive: '登録受付中',
    locked: '現在、ここからこのリストの状態は変更できません。',
    pausedDesc: '再開するまで、新しい登録はお断りします。',
    activeDesc: '登録の受け付けを停止します。リストの登録者は削除されません。',
    resumed: '登録を再開しました。',
    paused: '登録を一時停止しました。新しい登録はお断りします。',
    exportTitle: 'リストをエクスポート',
    exportDesc: (v: { n: number; count: string }) => pl(v.n, { other: `リストの登録者${v.count}人をCSVで。` }),
    deleteTitle: 'このリストを削除',
    deleteDesc: (v: { n: number; count: string }) => pl(v.n, { other: `リストと、その登録者${v.count}人を削除します。元に戻せません。` }),
    deleteForm: 'リストを削除',
  },

  loader: {
    loading: 'リストを読み込み中',
    notFoundTitle: 'リストが見つかりません',
    notFoundBody: '存在しないか、別のアカウントのリストです。リンクを確認するか、ご自身のリストから選んでください。',
    allLists: 'すべてのリスト',
    errorTitle: 'このリストを開けませんでした',
  },

  settings: {
    tabsLabel: 'リストの設定',
    nameLabel: 'リスト名',
    endpointDesc: '登録フォームの <code>action</code> に指定してください。',
    redirectLabel: '登録後のリダイレクト先',
    redirectDesc: '登録後に移動するページです。空欄ならsendm8のお礼ページを表示します。',
    domainsEmpty: 'ドメインを追加するまでは、どのウェブサイトからでもこのリストに送信できます。',
    nameError: 'リストには名前が必要です。ふざけた名前でも構いません。',
    domainMax: 'すでに10個あります。1つのリストに登録できるのは10個までです。',
    deleted: '削除しました。リスト一覧に戻ります…',
  },
};
