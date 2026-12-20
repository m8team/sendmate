import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hant');

export const lists: AppMessages['lists'] = {
  newList: '新增名單',

  rack: {
    title: '名單',
    sub: '候補名單和電子報訂閱登記。sendm8 會保存這些名單，但絕不會寄信給名單上的人。',
    label: '您的名單',
    colList: '名單',
    colPeople: '人數',
    count: (v: { n: number; people: number; count: string }) => pl(v.n, { other: `${v.n} 份名單 · ${v.count} 人` }),
    loadFailed: '無法載入您的名單',
    emptyTitle: '還沒有名單',
    howItWorks: '名單如何運作',
  },

  create: {
    title: '新增名單',
    sub: '候補名單或電子報的訂閱欄。訪客在您的網站上登記，sendm8 保存名單，您再匯出名單，用自己的電子郵件工具寄信給他們。',
    nameLabel: '名稱',
    namePlaceholder: '上市候補名單',
    create: '建立名單',
    creating: '正在建立…',
  },

  page: {
    title: '名單',
    pageTitle: (v: { name: string }) => `${v.name} · 名單`,
    count: (v: { n: number; count: string }) => pl(v.n, { other: `名單上有 ${v.count} 人` }),
    exportCsv: '匯出 CSV',
  },

  noEmail: {
    title: 'sendm8 絕不會寄信給這份名單上的人',
    body: '請匯出名單，再用您自己的電子郵件工具聯絡他們，並在那裡處理取消訂閱。有人要求移除時，也請在這裡移除。',
  },

  state: {
    pendingBody: (v: { address: string }) => `我們已寄送連結到 ${v.address}。在連結被點擊之前，登記會儲存下來，但名單只能接受少量登記。`,
    pausedTitle: '登記已暫停',
    pausedBody: '想加入的人會被拒絕，名單上現有的人不會被移除。',
    openSettings: '前往設定恢復',
    disabledTitle: '這份名單已被停用',
    disabledBody: (v: { flag: string | null }) => `目前不接受登記${v.flag ? `（${v.flag}）` : ''}。`,
  },

  setup: {
    title: '加到您的網站',
    intro: '請將表單的 <code>action</code> 設為這個端點。表單需要一個 <code>email</code> 欄位；<code>name</code> 和其他欄位也會一併儲存。',
    endpoint: '端點',
    snippetButton: '加入候補名單',
    snippetCopied: '已複製 HTML',
    countNote: (v: { url: string }) => `若要顯示已有多少人登記，請擷取 <code>${v.url}</code>。`,
  },

  people: {
    title: '名單上的人',
    search: '依電子郵件地址搜尋',
    colEmail: '電子郵件',
    colName: '姓名',
    colSignedUp: '登記時間',
    colSource: '登記來源',
    colActions: '動作',
    consent: (v: { text: string }) => `已同意：「${v.text}」`,
    loading: '正在載入名單上的人',
    empty: '還沒有人登記。',
    noMatches: (v: { q: string }) => `名單上沒有包含「${v.q}」的地址。`,
    loadFailed: '無法載入名單上的人',
    loadMore: '載入更多',
    removeLabel: (v: { email: string }) => `移除 ${v.email}`,
    confirmRemove: (v: { email: string }) => `要從名單中移除 ${v.email} 嗎？此動作無法復原。`,
    removed: (v: { email: string }) => `已移除 ${v.email}`,
    removeFailed: (v: { error: string }) => `無法移除：${v.error}`,
  },

  removeAddress: {
    title: '移除地址',
    desc: '用於處理取消訂閱和刪除個人資料的要求。不論對方登記時這個地址是怎麼寫的，用它登記的人都會被移除。',
    label: '電子郵件地址',
    submit: '移除',
    working: '正在移除…',
    invalid: '請輸入電子郵件地址。',
    removed: (v: { n: number; email: string }) => pl(v.n, { other: `已從名單中移除以 ${v.email} 登記的 ${v.n} 筆資料。` }),
    none: (v: { email: string }) => `名單上沒有人用 ${v.email} 登記。`,
  },

  summary: {
    sub: 'sendm8 會為這份名單寄給您哪些信。',
    title: '每日摘要信',
    desc: (v: { time: string }) => `在有人登記的日子，約 ${v.time} 告訴您新加入了多少人。只會寄給您，絕不會寄給名單上的人。`,
  },

  spamSub: '用蜜罐欄位和您自己的 Turnstile 小工具，把機器人擋在名單之外。',

  danger: {
    resume: '恢復登記',
    pause: '暫停登記',
    tagActive: '正在接受登記',
    locked: '目前無法在這裡變更這份名單的狀態。',
    pausedDesc: '在您恢復之前，新的登記都會被拒絕。',
    activeDesc: '停止接受登記，名單上的人不會被移除。',
    resumed: '已恢復登記。',
    paused: '登記已暫停，新的登記會被拒絕。',
    exportTitle: '匯出名單',
    exportDesc: (v: { n: number; count: string }) => pl(v.n, { other: `名單上全部 ${v.count} 人，匯出為 CSV。` }),
    deleteTitle: '刪除這份名單',
    deleteDesc: (v: { n: number; count: string }) => pl(v.n, { other: `將刪除這份名單及其中的 ${v.count} 人。此動作無法復原。` }),
    deleteForm: '刪除名單',
  },

  loader: {
    loading: '正在載入名單',
    notFoundTitle: '找不到名單',
    notFoundBody: '這份名單不存在，或屬於其他帳號。請檢查連結，或從您的名單中挑選一份。',
    allLists: '所有名單',
    errorTitle: '無法開啟這份名單',
  },

  settings: {
    tabsLabel: '名單設定',
    nameLabel: '名單名稱',
    endpointDesc: '請將它設為登記表單的 <code>action</code>。',
    redirectLabel: '登記後重新導向',
    redirectDesc: '使用者登記後要前往的網址。留空則顯示我們的感謝頁面。',
    domainsEmpty: '在您新增網域之前，任何網站都能送出到這份名單。',
    nameError: '名單需要一個名字，就算很搞笑也行。',
    domainMax: '已經有十個了，這是每份名單的上限。',
    deleted: '已刪除，正在帶您回到名單清單…',
  },
};
