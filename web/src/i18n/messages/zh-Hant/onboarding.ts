import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hant');

export const onboarding: AppMessages['onboarding'] = {
  title: '新增表單',
  crumbForms: '表單',
  heading: '新增表單',
  sub: '取個名字、選擇回覆要送到哪裡，再把程式碼片段加到您的網站。',

  step: {
    open: '開啟',
    editName: '編輯名稱',
    editDestinations: '編輯傳送目的地',
    openSnippet: '開啟程式碼片段',
    continue: '繼續',
  },

  name: {
    heading: '取個名字',
    label: '表單名稱',
    placeholder: '作品集聯絡表單',
    hint: '只有您看得到。',
    creating: '建立中…',
    required: '請取個名字，只要在清單中認得出來就行。',
    tooLong: (v: { max: number }) => pl(v.max, { other: `請控制在 ${v.max} 個字元以內，標籤才貼得下。` }),
  },

  destinations: {
    heading: '回覆要送到哪裡',
    intro: '回覆一律會送到您的收件匣。您也可以加上其他想接收的地方，之後隨時能更改。',
    otherChannels: '其他管道',
    optional: '（選填）',
    notVerified: '{email} 尚未驗證，驗證後就會開始寄送電子郵件。',
    errorTitle: '還沒全部設定好',
    emailFailed: (v: { error: string }) => `電子郵件：${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}：${v.error}`,
  },

  email: {
    name: '電子郵件',
    sub: '每則回覆寄一封信',
    sendTo: '寄送至',
    notVerified: '未驗證',
    pendingLabel: (v: { email: string }) => `${v.email}，等待驗證中`,
    different: '其他地址',
    newLabel: '新地址',
    placeholder: 'hello@yourdomain.com',
    newHint: '我們會寄送驗證連結到這個地址。',
    required: '要寄到哪個地址呢？',
    invalid: '這個電子郵件地址好像不太對，請檢查是否有錯字。',
    alreadyVerified: '好消息：這個地址已經驗證過了，請從上方清單中選擇。',
  },

  channel: {
    webhookSub: '已簽章的 JSON POST',
    telegramSub: 'Bot 訊息',
    chatSub: 'Webhook 訊息',
    label: '標籤',
    webhookPlaceholder: 'Zapier、CRM…',
    telegramPlaceholder: '我的手機',
    chatPlaceholder: '#form-submissions',
    botToken: 'Bot 權杖',
    chatId: '聊天 ID',
    endpointUrl: '端點網址',
    webhookUrl: (v: { channel: string }) => `${v.channel} Webhook 網址`,
  },

  snippet: {
    heading: '加到您的網站',
    intro: '您的端點已上線。請將它設為表單的 <code>action</code>。',
    endpointCopied: '已複製端點',
    secretCopied: '已複製簽章密鑰',
    snippetCopied: '已複製程式碼片段',
    secretTitle: '請立即複製您的 Webhook 簽章密鑰',
    secretBody: '它只會顯示這一次。您可以在表單設定中更換新的密鑰。',
    framework: '框架',
    testTitle: '傳送測試',
    testBody: '送出一則真實的回覆到您選擇的每個目的地。',
    sendTest: '傳送測試',
    sending: '傳送中…',
    goToInbox: '前往收件匣',
    testInTransit: '測試回覆運送中…',
    testFailed: (v: { error: string }) => `測試沒有成功：${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `已寄出 ${v.tracking}，正送往${v.list}。`,
    listSeparator: '、',
    yourInbox: '您的收件匣',
    emailHeld: '電子郵件（驗證地址前先暫留）',
    testName: '測試麻吉',
    testMessage: '哈囉！這是從 sendm8 設定頁面送出的測試回覆。',
  },

  dest: {
    inbox: '儀表板收件匣',
    alwaysOn: '永遠開啟',
    email: '電子郵件',
    addressToCome: '地址待填',
    awaitingVerification: '等待驗證',
    detailsToCome: '資料待填',
  },
};
