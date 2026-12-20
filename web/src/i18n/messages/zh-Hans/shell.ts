import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: '控制台',
    sections: '控制台栏目',
    openMenu: '打开菜单',
    closeMenu: '关闭菜单',
    forms: '表单',
    newForm: '新建表单',
    settings: '设置',
    admin: '管理',
    emailsToday: '今日邮件',
    ownKey: '您的密钥 · ∞',
    signOut: '退出登录',
    noForms: '还没有表单。',
    noLists: '还没有名单。',
    loadFailed: '无法加载表单。',
    listsLoadFailed: '无法加载名单。',
    inbox: '收件箱',
    formSettings: '设置',
    unread: (v: { n: number; more: boolean }) => `${v.n}${v.more ? '+' : ''} 条未读`,
  },
  breadcrumb: '导航路径',
  language: '语言',
  languageSaveFailed: '无法保存您的语言设置，仅在此浏览器中生效。',
};
