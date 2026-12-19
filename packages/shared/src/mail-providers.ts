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
