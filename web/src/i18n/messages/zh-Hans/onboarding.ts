import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hans');

export const onboarding: AppMessages['onboarding'] = {
  title: '新建表单',
  crumbForms: '表单',
  heading: '新建表单',
  sub: '起个名字，选好提交的去向，再把代码片段加到您的网站上。',

  step: {
    open: '打开',
    editName: '编辑名称',
    editDestinations: '编辑去向',
    openSnippet: '打开代码片段',
    continue: '继续',
  },

  name: {
    heading: '起个名字',
    label: '表单名称',
    placeholder: '作品集联系表单',
    hint: '只有您能看到。',
    creating: '正在创建…',
    required: '给它起个名字吧，在列表里认得出来就行。',
    tooLong: (v: { max: number }) => pl(v.max, { other: `请控制在 ${v.max} 个字符以内，标签上要放得下。` }),
  },

  destinations: {
    heading: '提交发往何处',
    intro: '提交总会进入您的收件箱。还想发到别处，可以在这里添加，之后也能随时更改。',
    otherChannels: '其他渠道',
    optional: '（可选）',
    notVerified: '{email} 尚未验证。验证后才会开始发送邮件。',
    errorTitle: '还没有全部设置好',
    emailFailed: (v: { error: string }) => `邮件：${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}：${v.error}`,
  },

  email: {
    name: '邮件',
    sub: '每条提交一封邮件',
    sendTo: '发送到',
    notVerified: '未验证',
    pendingLabel: (v: { email: string }) => `${v.email}，等待验证`,
    different: '其他地址',
    newLabel: '新地址',
    placeholder: 'hello@yourdomain.com',
    newHint: '我们会给它发一个验证链接。',
    required: '要发送到哪个地址？',
    invalid: '这个邮箱地址好像不太对，请检查是否有拼写错误。',
    alreadyVerified: '好消息：这个地址已经验证过了，从上面的列表里选择即可。',
  },

  channel: {
    webhookSub: '带签名的 JSON POST',
    telegramSub: '机器人消息',
    chatSub: 'Webhook 消息',
    label: '标签',
    webhookPlaceholder: 'Zapier、CRM…',
    telegramPlaceholder: '我的手机',
    chatPlaceholder: '#form-submissions',
    botToken: '机器人令牌',
    chatId: '聊天 ID',
    endpointUrl: '端点 URL',
    webhookUrl: (v: { channel: string }) => `${v.channel} Webhook URL`,
  },

  snippet: {
    heading: '添加到您的网站',
    intro: '您的端点已上线，把它用作表单的 <code>action</code> 即可。',
    endpointCopied: '端点已复制',
    secretCopied: '签名密钥已复制',
    snippetCopied: '代码片段已复制',
    secretTitle: '请立即复制您的 Webhook 签名密钥',
    secretBody: '它只显示这一次。您可以在表单设置中轮换密钥。',
    framework: '框架',
    testTitle: '发送测试',
    testBody: '向您选择的每个去向发送一条真实的提交。',
    sendTest: '发送测试',
    sending: '正在发送…',
    goToInbox: '前往收件箱',
    testInTransit: '测试提交正在路上…',
    testFailed: (v: { error: string }) => `测试没有成功：${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `已寄出 ${v.tracking}，正在发往${v.list}。`,
    listSeparator: '、',
    yourInbox: '您的收件箱',
    emailHeld: '邮件（验证地址后发送）',
    testName: '测试搭子',
    testMessage: '你好呀！这是从 sendm8 设置页面发出的一条测试提交。',
  },

  dest: {
    inbox: '控制台收件箱',
    alwaysOn: '始终开启',
    email: '邮件',
    addressToCome: '地址待填写',
    awaitingVerification: '等待验证',
    detailsToCome: '详情待填写',
  },
};
