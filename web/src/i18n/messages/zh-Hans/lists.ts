import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hans');

export const lists: AppMessages['lists'] = {
  newList: '新建名单',

  rack: {
    title: '名单',
    sub: '候补名单和简报订阅登记。sendm8 负责保存，从不给名单上的人发邮件。',
    label: '您的名单',
    colList: '名单',
    colPeople: '人数',
    count: (v: { n: number; people: number; count: string }) => pl(v.n, { other: `${v.n} 份名单 · ${v.count} 人` }),
    loadFailed: '无法加载您的名单',
    emptyTitle: '还没有名单',
    howItWorks: '名单如何运作',
  },

  create: {
    title: '新建名单',
    sub: '一个候补名单或简报订阅的登记框。访客在您的网站上登记，sendm8 保存名单，您导出后用自己的邮件工具给他们发邮件。',
    nameLabel: '名称',
    namePlaceholder: '新品发布候补名单',
    create: '创建名单',
    creating: '正在创建…',
  },

  page: {
    title: '名单',
    pageTitle: (v: { name: string }) => `${v.name} · 名单`,
    count: (v: { n: number; count: string }) => pl(v.n, { other: `名单上有 ${v.count} 人` }),
    exportCsv: '导出 CSV',
  },

  noEmail: {
    title: 'sendm8 从不给这份名单上的人发邮件',
    body: '请导出名单，用您自己的邮件工具联系他们，并在那里处理退订。有人要求移除时，也请在这里把他移除。',
  },

  state: {
    pendingBody: (v: { address: string }) => `我们已向 ${v.address} 发送链接。在链接被点击之前，登记会保存下来，但名单只能接受少量登记。`,
    pausedTitle: '登记已暂停',
    pausedBody: '想加入的人会被拒绝，名单上已有的人不会被移除。',
    openSettings: '前往设置恢复',
    disabledTitle: '此名单已被停用',
    disabledBody: (v: { flag: string | null }) => `它不再接受登记${v.flag ? `（${v.flag}）` : ''}。`,
  },

  setup: {
    title: '添加到您的网站',
    intro: '把表单的 <code>action</code> 指向这个端点。表单需要一个 <code>email</code> 字段；<code>name</code> 和其他字段也会一并保存。',
    endpoint: '端点',
    snippetButton: '加入候补名单',
    snippetCopied: 'HTML 已复制',
    countNote: (v: { url: string }) => `如需显示已有多少人登记，请获取 <code>${v.url}</code>。`,
  },

  people: {
    title: '名单上的人',
    search: '按邮箱地址搜索',
    colEmail: '邮箱',
    colName: '姓名',
    colSignedUp: '登记时间',
    colSource: '登记来源',
    colActions: '操作',
    consent: (v: { text: string }) => `已同意：“${v.text}”`,
    loading: '正在加载名单上的人',
    empty: '还没有人登记。',
    noMatches: (v: { q: string }) => `名单上没有包含“${v.q}”的地址。`,
    loadFailed: '无法加载名单上的人',
    loadMore: '加载更多',
    removeLabel: (v: { email: string }) => `移除 ${v.email}`,
    confirmRemove: (v: { email: string }) => `要从名单中移除 ${v.email} 吗？此操作无法撤销。`,
    removed: (v: { email: string }) => `已移除 ${v.email}`,
    removeFailed: (v: { error: string }) => `无法移除：${v.error}`,
  },

  removeAddress: {
    title: '移除地址',
    desc: '用于处理退订和删除个人数据的请求。无论对方登记时这个地址是怎么写的，用它登记的人都会被移除。',
    label: '邮箱地址',
    submit: '移除',
    working: '正在移除…',
    invalid: '请输入邮箱地址。',
    removed: (v: { n: number; email: string }) => pl(v.n, { other: `已从名单中移除用 ${v.email} 登记的 ${v.n} 条记录。` }),
    none: (v: { email: string }) => `名单上没有人用 ${v.email} 登记。`,
  },

  summary: {
    sub: 'sendm8 会就这份名单给您发送哪些邮件。',
    title: '每日摘要邮件',
    desc: (v: { time: string }) => `在有人登记的日子，约 ${v.time} 告诉您新加入了多少人。只发给您，绝不会发给名单上的人。`,
  },

  spamSub: '用蜜罐字段和您自己的 Turnstile 组件，把机器人挡在名单之外。',

  danger: {
    resume: '恢复登记',
    pause: '暂停登记',
    tagActive: '正在接受登记',
    locked: '此名单的状态目前无法在这里更改。',
    pausedDesc: '恢复之前，新的登记都会被拒绝。',
    activeDesc: '停止接受登记，名单上的人不会被移除。',
    resumed: '已恢复登记。',
    paused: '登记已暂停，新的登记会被拒绝。',
    exportTitle: '导出名单',
    exportDesc: (v: { n: number; count: string }) => pl(v.n, { other: `名单上全部 ${v.count} 人，导出为 CSV。` }),
    deleteTitle: '删除此名单',
    deleteDesc: (v: { n: number; count: string }) => pl(v.n, { other: `将删除此名单及其中的 ${v.count} 人。此操作无法撤销。` }),
    deleteForm: '删除名单',
  },

  loader: {
    loading: '正在加载名单',
    notFoundTitle: '未找到名单',
    notFoundBody: '它不存在，或者属于其他账户。请检查链接，或从您的名单中选择一个。',
    allLists: '全部名单',
    errorTitle: '无法打开此名单',
  },

  settings: {
    tabsLabel: '名单设置',
    nameLabel: '名单名称',
    endpointDesc: '把它用作登记表单的 <code>action</code>。',
    redirectLabel: '登记后跳转',
    redirectDesc: '访客登记后前往的页面。留空则使用我们的感谢页面。',
    domainsEmpty: '在您添加域名之前，任何网站都可以向此名单提交。',
    nameError: '名单需要一个名字，随便起一个也行。',
    domainMax: '已经有十个了，这是一份名单的上限。',
    deleted: '已删除，正在带您返回名单列表…',
  },
};
