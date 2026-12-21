import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hant');

export const rack: AppMessages['rack'] = {
  title: '表單',
  newForm: '新增表單',
  formCount: (v: { n: number }) => pl(v.n, { other: `${v.n} 個表單` }),
  formCountUnread: (v: { n: number; unread: string }) => pl(v.n, { other: `${v.n} 個表單 · ${v.unread} 則未讀` }),
  loadFailed: '無法載入您的表單',

  table: {
    label: '您的表單',
    colForm: '表單',
    colUnread: '未讀',
    colMonth: '本月',
    colLast: '最新回覆',
    colEndpoint: '端點',
    emptyTitle: '還沒有表單',
    emptyBody: '建立表單以取得端點，再把網站上的表單指向它。',
    monthlyLimit: (v: { limit: string }) => `每個表單每月最多接收 ${v.limit} 則回覆。`,
    listsElsewhere: '您的名單在「名單」區塊',
  },

  row: {
    pending: (v: { address: string }) => `請確認我們寄到 ${v.address} 的信，就會開始投遞。`,
    pendingNoAddress: '請確認我們寄到該地址的信，就會開始投遞。',
    paused: '在您恢復之前，新的回覆都會被拒收。',
    disabled: '目前不接受回覆。',
    disabledFlag: (v: { flag: string }) => `目前不接受回覆（${v.flag}）。`,
    unreadSuffix: ' 則未讀',
    monthSuffix: '（本月）',
    noneYet: '尚無',
    copyEndpoint: '複製端點',
    copyEndpointFor: (v: { name: string }) => `複製 ${v.name} 的端點`,
    endpointCopied: '已複製端點',
  },

  otherAddress: {
    title: '以為表單會在這裡？',
    sent: (v: { email: string }) => `我們已寄送連結到 ${v.email}。點擊後，寄往該地址的表單都會移到這裡。`,
    body: (v: { email: string }) =>
      `網址中帶有電子郵件地址的表單（例如 <code>/f/hello@yourbusiness.com</code>）屬於該地址。您目前以 ${v.email} 登入。加入另一個地址，就能把它的表單移過來。`,
    inputLabel: '表單寄送到的地址',
    send: '寄送連結',
    sending: '寄送中…',
    invalid: '請輸入表單寄送到的電子郵件地址。',
  },

  heardFrom: {
    title: '您是從哪裡得知 sendm8 的？',
    sub: '只問一題，也只問這一次。這能幫助我們瞭解哪些管道有效。',
    thanks: '謝謝，很有幫助。',
    choices: {
      search: '搜尋引擎',
      ai_tool: 'AI 工具（ChatGPT、Claude、Lovable…）',
      github: 'GitHub',
      social: '社群媒體',
      friend: '朋友或同事',
      article: '部落格文章或報導',
      other: '其他',
      skipped: '略過此問題',
    },
    whichOne: '哪一個？',
    optional: '（選填）',
    orTypeAnother: '或輸入其他',
    anythingToAdd: '還有想補充的嗎？',
    placeholderFriend: '我們該感謝誰？',
    placeholderAi: '哪一個？',
    placeholderOther: '哪個網站、文章或人？',
    skip: '略過',
  },
};
