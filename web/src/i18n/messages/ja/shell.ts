import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: 'ダッシュボード',
    sections: 'ダッシュボードのセクション',
    openMenu: 'メニューを開く',
    closeMenu: 'メニューを閉じる',
    forms: 'フォーム',
    newForm: '新しいフォーム',
    settings: '設定',
    admin: '管理',
    emailsToday: '今日のメール',
    ownKey: '自分のキー · ∞',
    signOut: 'サインアウト',
    noForms: 'フォームはまだありません。',
    noLists: 'リストはまだありません。',
    loadFailed: 'フォームを読み込めませんでした。',
    listsLoadFailed: 'リストを読み込めませんでした。',
    inbox: '受信トレイ',
    formSettings: '設定',
    unread: (v: { n: number; more: boolean }) => `未読${v.n}件${v.more ? '以上' : ''}`,
  },
  breadcrumb: 'パンくずリスト',
  language: '言語',
  languageSaveFailed: '言語を保存できませんでした。このブラウザでのみ変更されています。',
};
