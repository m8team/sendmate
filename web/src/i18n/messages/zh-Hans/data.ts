import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('zh-Hans');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `AI 复查：${v.pct}% 确定是垃圾信息`,
    ai: 'AI 复查认为它像垃圾信息',
    links: (v: { n: number }) => pl(v.n, { other: `一条留言里有 ${v.n} 个链接` }),
    linksMany: '一条留言里链接过多',
    phrases: (v: { n: number }) => pl(v.n, { other: `含 ${v.n} 个已知的垃圾信息用语` }),
    phrasesMany: '含多个已知的垃圾信息用语',
    markupLinks: '链接用 HTML 或 BBCode 写成，这是垃圾信息机器人的惯用手法',
    urlOnly: '留言只有一个链接',
    disposable: '来自一次性邮箱服务',
    disposableFrom: (v: { domain: string }) => `来自一次性邮箱服务（${v.domain}）`,
    gibberish: '留言像是在键盘上乱敲出来的',
    noBrowser: '由脚本提交：没有浏览器，也没有来源页面',
    honeypot: '隐藏的蜜罐字段被填写了',
    sensitive: '有字段看起来在收集密码或银行卡信息',
    sensitiveField: (v: { field: string }) => `有字段看起来在收集密码或银行卡信息（“${v.field}”）`,
    phishingLure: '内容像钓鱼信息：声称账户有问题并附上验证链接',
    walletAddress: '包含加密货币钱包地址',
    botSender: '发件地址曾在其他表单中被我们的机器人检测识别',
    sameText: '同样的内容在几分钟内开启了多个新表单',
    formFlagged: '该表单已被标记待审核',
    marketplacePhish: '内容像二手交易诈骗：声称“您的商品已售出”并附上收款链接',
    leadgenSender: '来自用于群发推销信息的域名',
    placeholderPhone: '含有已知垃圾信息机器人填写的假电话号码',
    generatedCompany: '公司名称像是机器人编造的',
    botLead: '填写的是已知表单机器人惯用的虚构资料',
    botCompany: '公司填的是知名品牌，这是已知表单机器人的做法',
    botName: '名和姓连写在一起，这是已知表单机器人的写法',
    other: '被我们的一项自动检查标记',
  },
  deliveryError: {
    recipient_removed: '该地址已从您的账户中移除',
    channel_disabled: '摘要发出前，该渠道已关闭',
    recipient_unverified: '该地址尚未验证',
    byok_key_rejected: 'Resend 拒绝了您的 API 密钥，因此改为等待摘要发送',
    instant_limit_reached: '今天的即时邮件额度已用完，因此改为等待摘要发送',
    channel_type_unsupported: '此表单不支持这类渠道',
  },
  removedChannel: '已移除的渠道',
  request: {
    serverError: '我们这边出了点问题，请稍后重试。',
    failed: '操作没有成功，请重试。',
    network: '无法连接 sendm8。请检查网络连接，或者看看是否有广告拦截插件拦下了请求，然后重试。',
    networkShort: '无法连接 sendm8。请检查网络连接后重试。',
    badResponse: '服务器返回了无法识别的内容，请重试。',
  },
};
