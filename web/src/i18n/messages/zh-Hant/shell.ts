import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: '儀表板',
    sections: '儀表板區塊',
    openMenu: '開啟選單',
    closeMenu: '關閉選單',
    forms: '表單',
    newForm: '新增表單',
    settings: '設定',
    admin: '管理',
    emailsToday: '今日郵件',
    ownKey: '您的金鑰 · ∞',
    signOut: '登出',
    noForms: '還沒有表單。',
    noLists: '還沒有名單。',
    loadFailed: '無法載入表單。',
    listsLoadFailed: '無法載入名單。',
    inbox: '收件匣',
    formSettings: '設定',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? ' 則以上' : ' 則'}未讀`,
  },
  breadcrumb: '導覽路徑',
  language: '語言',
  languageSaveFailed: '無法儲存您的語言設定，目前只在這個瀏覽器中生效。',
};
