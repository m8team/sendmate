import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hans');

export const rack: AppMessages['rack'] = {
  title: '表单',
  newForm: '新建表单',
  formCount: (v: { n: number }) => pl(v.n, { other: `${v.n} 个表单` }),
  formCountUnread: (v: { n: number; unread: string }) => pl(v.n, { other: `${v.n} 个表单 · ${v.unread} 条未读` }),
  loadFailed: '无法加载您的表单',

  table: {
    label: '您的表单',
    colForm: '表单',
    colUnread: '未读',
    colMonth: '本月',
    colLast: '最近提交',
    colEndpoint: '端点',
    emptyTitle: '还没有表单',
    emptyBody: '新建一个表单获取端点，再把网站上的表单指向它。',
    monthlyLimit: (v: { limit: string }) => `每个表单每月最多接收 ${v.limit} 条提交。`,
    listsElsewhere: '您的名单在“名单”栏目下',
  },

  row: {
    pending: (v: { address: string }) => `请确认我们发到 ${v.address} 的邮件，之后才会开始投递。`,
    pendingNoAddress: '请确认我们发到该地址的邮件，之后才会开始投递。',
    paused: '恢复之前，新的提交都会被拒收。',
    disabled: '不接受提交。',
    disabledFlag: (v: { flag: string }) => `不接受提交（${v.flag}）。`,
    unreadSuffix: ' 未读',
    monthSuffix: '（本月）',
    noneYet: '暂无',
    copyEndpoint: '复制端点',
    copyEndpointFor: (v: { name: string }) => `复制 ${v.name} 的端点`,
    endpointCopied: '端点已复制',
  },

  otherAddress: {
    title: '您的表单不在这里？',
    sent: (v: { email: string }) => `我们已向 ${v.email} 发送链接。点击后，发往该地址的表单都会移到这里。`,
    body: (v: { email: string }) =>
      `用 URL 中的地址创建的表单（如 <code>/f/hello@yourbusiness.com</code>）归属于该地址。您当前以 ${v.email} 登录。添加另一个地址，即可把它的表单移到这里。`,
    inputLabel: '表单发往的地址',
    send: '发送链接',
    sending: '正在发送…',
    invalid: '请输入表单发往的邮箱地址。',
  },

  heardFrom: {
    title: '您是怎么知道 sendm8 的？',
    sub: '只问一个问题，也只问一次。这能帮我们了解哪些渠道有效。',
    thanks: '谢谢，这很有帮助。',
    choices: {
      search: '搜索引擎',
      ai_tool: 'AI 工具（ChatGPT、Claude、Lovable…）',
      github: 'GitHub',
      social: '社交媒体',
      friend: '朋友或同事',
      article: '博客或文章',
      other: '其他',
      skipped: '跳过了此问题',
    },
    whichOne: '哪一个？',
    optional: '（可选）',
    orTypeAnother: '或者输入其他',
    anythingToAdd: '还有什么要补充的吗？',
    placeholderFriend: '我们该感谢谁？',
    placeholderAi: '哪一个？',
    placeholderOther: '哪个网站、哪篇文章或哪位朋友？',
    skip: '跳过',
  },
};
