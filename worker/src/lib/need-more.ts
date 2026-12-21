/** The people who run sendm8.com, and where to write to them. web/src/config/site.ts has the same address (helloEmail). */
const HOSTED = { origin: "https://sendm8.com", email: "hello@sendm8.com" };

/**
 * Where "Need more?" in the monthly-limit emails writes to, or null to leave the line out.
 *
 * Only sendm8.com has an address here. A self-hosted copy runs this same code with its own limits, so its
 * users' answers would mean nothing to sendm8.com, and it has no setting for its operator's address.
 */
export function needMoreAddress(appUrl: string): string | null {
  try {
    return new URL(appUrl).origin === HOSTED.origin ? HOSTED.email : null;
  } catch {
    return null;
  }
}

/** A mailto: link that starts an email with the subject and the two questions filled in, and room to answer each. */
export function needMoreLink(address: string, t: { subject: string; need: string; pay: string }): string {
  const body = `${t.need}\r\n\r\n\r\n${t.pay}\r\n\r\n`;
  return `mailto:${address}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(body)}`;
}
