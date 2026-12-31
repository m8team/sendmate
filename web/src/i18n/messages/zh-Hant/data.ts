import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hant');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `AI 複查：有 ${v.pct}% 把握是垃圾訊息`,
    ai: 'AI 複查認為它像是垃圾訊息',
    links: (v: { n: number }) => pl(v.n, { other: `一則訊息中有 ${v.n} 個連結` }),
    linksMany: '一則訊息中有大量連結',
    phrases: (v: { n: number }) => pl(v.n, { other: `含有 ${v.n} 個已知的垃圾訊息用語` }),
    phrasesMany: '含有多個已知的垃圾訊息用語',
    markupLinks: '連結以 HTML 或 BBCode 寫成，這是垃圾訊息機器人的最愛',
    urlOnly: '訊息只有一個連結',
    disposable: '來自拋棄式電子郵件服務',
    disposableFrom: (v: { domain: string }) => `來自拋棄式電子郵件服務（${v.domain}）`,
    gibberish: '訊息看起來像是亂敲鍵盤',
    noBrowser: '由程式送出：沒有瀏覽器，也沒有來源頁面',
    honeypot: '隱藏的蜜罐欄位被填寫了',
    sensitive: '有欄位看起來在收集密碼或信用卡資料',
    sensitiveField: (v: { field: string }) => `有欄位看起來在收集密碼或信用卡資料（「${v.field}」）`,
    phishingLure: '內容像釣魚訊息：聲稱帳戶有問題並附上驗證連結',
    walletAddress: '包含加密貨幣錢包地址',
    botSender: '寄件地址曾在其他表單中被我們的機器人偵測識別',
    sameText: '同樣的內容在幾分鐘內開啟了多個新表單',
    formFlagged: '這個表單已被標記待審查',
    marketplacePhish: '內容像二手交易詐騙：聲稱「您的商品已售出」並附上收款連結',
    leadgenSender: '來自用於大量發送推銷訊息的網域',
    placeholderPhone: '含有已知垃圾訊息機器人填寫的假電話號碼',
    generatedCompany: '公司名稱像是機器人編造的',
    botLead: '填寫的是已知表單機器人慣用的虛構資料',
    botCompany: '公司填的是知名品牌，這是已知表單機器人的做法',
    botName: '名和姓連寫在一起，這是已知表單機器人的寫法',
    other: '被我們的一項自動檢查標記',
  },
  deliveryError: {
    recipient_removed: '該地址已從您的帳號中移除',
    channel_disabled: '摘要寄出前，該管道已關閉',
    recipient_unverified: '該地址尚未驗證',
    byok_key_rejected: 'Resend 拒絕了您的 API 金鑰，因此會改在摘要中寄出',
    instant_limit_reached: '今天的即時通知信已用完，因此會改在摘要中寄出',
    channel_type_unsupported: '這個表單不支援此類通知管道',
  },
  removedChannel: '已移除的管道',
  request: {
    serverError: '我們這邊出了點問題，請稍後再試。',
    failed: '操作沒有成功，請再試一次。',
    network: '無法連線到 sendm8。請檢查網路連線，或確認是否有廣告攔截器擋住了請求，然後再試一次。',
    networkShort: '無法連線到 sendm8。請檢查網路連線後再試一次。',
    badResponse: '伺服器傳回了我們看不懂的內容，請再試一次。',
  },
};
