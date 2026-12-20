/** The request says outright that it wants JSON: an `Accept` or body of JSON, or an XMLHttpRequest. */
export function asksForJson(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  const contentType = request.headers.get("content-type") ?? "";
  return (
    accept.includes("application/json") ||
    contentType.includes("application/json") ||
    request.headers.get("x-requested-with")?.toLowerCase() === "xmlhttprequest"
  );
}

/**
 * Answer in JSON rather than with a redirect or a page: when the request asks for JSON, and whenever it
 * doesn't ask for HTML. A browser submitting a form always sends `Accept: text/html,…`; curl, a server's
 * HTTP client or a script sends `*\/*` or nothing, and would otherwise get a 303 to a thank-you page it
 * reads as success, never seeing that the form waits for its owner to confirm.
 */
export function wantsJson(request: Request): boolean {
  return asksForJson(request) || !(request.headers.get("accept") ?? "").toLowerCase().includes("text/html");
}

export function clientIp(request: Request): string | null {
  return request.headers.get("cf-connecting-ip");
}

/**
 * The network a client address stands for when counting per person: IPv4 as it is, IPv6 as its /64
 * (`2001:db8:1:2::/64`). One machine or home usually gets a whole /64, so counting single IPv6 addresses
 * would give it billions of "IPs". Anything that doesn't parse comes back unchanged.
 */
export function ipNetwork(ip: string): string {
  if (!ip.includes(":") || /^::ffff:\d+\.\d+\.\d+\.\d+$/i.test(ip)) return ip;
  const [head = "", tail, ...rest] = ip.toLowerCase().split("%")[0]!.split("::");
  if (rest.length) return ip;
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return ip;
  return `${groups
    .slice(0, 4)
    .map((g) => parseInt(g, 16).toString(16))
    .join(":")}::/64`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Parses an absolute http(s) URL, or returns null. Rejects javascript:, data:, etc. */
export function parseHttpUrl(value: string | null | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** Hostname the request came from, via Origin then Referer. */
export function requestHost(request: Request): string | null {
  const origin = request.headers.get("origin");
  if (origin && origin !== "null") {
    const url = parseHttpUrl(origin);
    if (url) return url.hostname.toLowerCase();
  }
  return parseHttpUrl(request.headers.get("referer"))?.hostname.toLowerCase() ?? null;
}

/**
 * A developer's own machine (`localhost`, `127.x.x.x`, `::1`). Forms always accept posts from these,
 * so testing on a dev server works with an allowlist set. It costs nothing: a script can claim any
 * Origin anyway, so an allowlist only ever guards against other websites in a real browser.
 */
export function isLocalHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  return h === "localhost" || h.endsWith(".localhost") || h === "::1" || /^127(\.\d{1,3}){3}$/.test(h);
}

/**
 * True when `host` matches an allowed entry exactly or is a subdomain of it.
 * `example.com` allows `example.com` and `www.example.com`, but not `badexample.com`.
 */
export function hostAllowed(host: string, allowed: readonly string[]): boolean {
  const h = host.toLowerCase();
  return allowed.some((entry) => {
    if (entry === "*") return true;
    const e = entry.toLowerCase().replace(/^\*\./, "");
    return h === e || h.endsWith(`.${e}`);
  });
}
