/**
 * Big mail providers. Blocking one of these as a domain would refuse every endpoint on it and every
 * visitor who gives an address there, so the admin console never offers it in one tap, and the API
 * refuses it unless the request repeats the domain as confirmation.
 */
export const BIG_MAIL_PROVIDERS: readonly string[] = [
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "gmx.com",
  "gmx.de",
  "gmx.net",
  "web.de",
  "mail.ru",
  "yandex.ru",
  "qq.com",
  "163.com",
];

const BIG = new Set(BIG_MAIL_PROVIDERS);

/** True for a big provider's domain, in any case, with or without a leading "@" or trailing dots. */
export const bigMailProvider = (domain: string) => BIG.has(domain.trim().toLowerCase().replace(/^@/, "").replace(/\.+$/, ""));

/**
 * Other domains where many unrelated people have an address: regional and smaller providers, internet
 * providers, and the inboxes AI assistants give their users. A rule about "one company's domain" doesn't fit
 * them (worker/src/pipeline/domain-forms.ts). Kept apart from BIG_MAIL_PROVIDERS, which also decides what
 * the admin console lets you block. Subdomains count too: vip.qq.com is qq.com.
 */
const SHARED_MAIL_DOMAINS: readonly string[] = [
  // Personal mail
  "pm.me", "fastmail.com", "fastmail.fm", "hey.com", "zoho.com", "zohomail.com", "zohomail.eu", "zohomail.in", "mail.com", "email.com", "tutanota.com",
  "tutamail.com", "tuta.io", "tuta.com", "rocketmail.com", "aim.com", "hushmail.com", "runbox.com", "posteo.de", "posteo.net", "mailbox.org", "duck.com", "simplelogin.com",
  "privaterelay.appleid.com", "mozmail.com", "rediffmail.com", "inbox.com", "gmx.at", "gmx.ch",
  // China, Korea, Japan, Taiwan, Vietnam
  "foxmail.com", "126.com", "yeah.net", "139.com", "189.cn", "sina.com", "sina.cn", "sohu.com", "aliyun.com", "88.com", "wo.cn", "tom.com", "21cn.com", "naver.com", "daum.net",
  "hanmail.net", "kakao.com", "nate.com", "docomo.ne.jp", "ezweb.ne.jp", "softbank.ne.jp", "au.com", "nifty.com", "hinet.net", "pchome.com.tw",
  // Russia and Eastern Europe
  "yandex.com", "ya.ru", "bk.ru", "inbox.ru", "list.ru", "internet.ru", "rambler.ru", "ukr.net", "i.ua", "seznam.cz", "email.cz", "centrum.cz", "wp.pl", "o2.pl", "onet.pl",
  "interia.pl", "abv.bg", "mail.bg", "inbox.lv", "azet.sk", "freemail.hu", "citromail.hu",
  // Western Europe
  "t-online.de", "freenet.de", "arcor.de", "vodafone.de", "orange.fr", "wanadoo.fr", "free.fr", "laposte.net", "sfr.fr", "bbox.fr", "neuf.fr", "libero.it", "virgilio.it", "tiscali.it",
  "alice.it", "tin.it", "telefonica.net", "sapo.pt", "ziggo.nl", "kpnmail.nl", "planet.nl", "home.nl", "telenet.be", "skynet.be", "proximus.be", "bluewin.ch", "eircom.net", "btinternet.com",
  "sky.com", "virginmedia.com", "talktalk.net", "ntlworld.com", "blueyonder.co.uk", "telia.com", "online.no",
  // The Americas, Africa, Asia-Pacific
  "comcast.net", "verizon.net", "att.net", "sbcglobal.net", "bellsouth.net", "cox.net", "charter.net", "earthlink.net", "optonline.net", "frontier.com", "windstream.net", "juno.com",
  "shaw.ca", "rogers.com", "bell.net", "telus.net", "sympatico.ca", "videotron.ca", "uol.com.br", "bol.com.br", "terra.com.br", "ig.com.br", "globo.com", "telkomsa.net", "mweb.co.za",
  "bigpond.com", "bigpond.net.au", "optusnet.com.au", "xtra.co.nz", "walla.co.il", "walla.com",
  // Inboxes of AI assistants
  "muse.ai", "grokbot.com", "agentmail.to", "agentplane.net", "mail.instinct.com",
];

/** Providers with a domain per country: yahoo.co.uk, hotmail.fr, live.nl, outlook.com.br. */
const PER_COUNTRY = /(?:^|\.)(?:yahoo|ymail|hotmail|live|outlook|gmx|yandex|aol)\.(?:[a-z]{2}|com?\.[a-z]{2})$/;

const SHARED = new Set([...BIG_MAIL_PROVIDERS, ...SHARED_MAIL_DOMAINS]);

/** True for a domain whose addresses belong to many unrelated people, or a subdomain of one. Takes what bigMailProvider takes. */
export function sharedMailDomain(domain: string): boolean {
  const labels = domain.trim().toLowerCase().replace(/^@/, "").replace(/\.+$/, "").split(".");
  if (PER_COUNTRY.test(labels.join("."))) return true;
  return labels.some((_, i) => i < labels.length - 1 && SHARED.has(labels.slice(i).join(".")));
}
