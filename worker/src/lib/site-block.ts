import { isLocalHost, parseHttpUrl } from "./http";

/**
 * Site blocks: refuse submissions that say they come from a given website.
 *
 * The rules, in full:
 * - A block is a hostname, stored lowercased, without scheme, port, path or a leading `*.`.
 *   `https://Shop.Example.com/contact` and `*.shop.example.com` are both stored as `shop.example.com`.
 * - It covers that host and every subdomain of it: `example.com` blocks `example.com`,
 *   `www.example.com` and `a.b.example.com`, but not `badexample.com` or `example.com.evil.net`.
 *   This is the same rule as a form's own allowed origins (`hostAllowed`).
 * - A `www.` is kept: blocking `www.example.com` doesn't block `example.com`.
 * - A submission is checked against the host of its Origin header and the host of its Referer
 *   header, and refused if either is covered.
 * - Single-label hosts (`localhost`, `com`) and local dev hosts can't be blocked.
 *
 * What it can't do: both headers are set by the sender. A browser on a real page sends them
 * truthfully, but a script can leave them out or claim any site, so a site block stops a form
 * embedded on that site (and lazy scripts that copy its headers), not a determined attacker.
 */

/**
 * Most parent domains we look up for one host. Real hostnames rarely go past 5 labels, but wildcard DNS
 * lets anyone add more, so past this we keep the ones nearest the TLD, where blocks sit, plus the host itself.
 */
const MAX_LABELS = 10;

/** The hostname to store for a site block, or null when the input isn't a blockable website. */
export function normaliseSite(input: string): string | null {
  let value = input.trim().toLowerCase();
  if (!value) return null;
  const url = parseHttpUrl(value.includes("://") ? value : `https://${value.replace(/^\*\./, "")}`);
  if (!url) return null;
  value = url.hostname.replace(/\.$/, "");
  if (!value.includes(".") || value.startsWith(".") || value.includes("..") || isLocalHost(value)) return null;
  if (!/^[a-z0-9.-]+$/.test(value) || value.length > 253) return null;
  return value;
}

/**
 * `a.b.example.com` → `a.b.example.com`, `b.example.com`, `example.com`. Never the bare TLD. For a host
 * deeper than MAX_LABELS, the host itself and its MAX_LABELS parents nearest the TLD.
 */
export function hostAndParents(host: string): string[] {
  const labels = host.toLowerCase().replace(/\.$/, "").split(".").filter(Boolean);
  const all: string[] = [];
  for (let i = 0; i < labels.length - 1; i++) all.push(labels.slice(i).join("."));
  return all.length > MAX_LABELS + 1 ? [all[0]!, ...all.slice(-MAX_LABELS)] : all;
}

/** The hosts a request claims to come from: its Origin (unless "null") and its Referer, deduplicated. */
export function claimedHosts(request: Request): string[] {
  const origin = request.headers.get("origin");
  const hosts = [origin && origin !== "null" ? parseHttpUrl(origin)?.hostname : null, parseHttpUrl(request.headers.get("referer"))?.hostname];
  return [...new Set(hosts.filter((h): h is string => Boolean(h)).map((h) => h.toLowerCase()))];
}

/** Every blocklist value that would cover this request's claimed site. Empty when it names none. */
export function siteBlockKeys(request: Request): string[] {
  return [...new Set(claimedHosts(request).flatMap(hostAndParents))];
}

/** True when `host` is covered by a block on `site` (the host itself or a subdomain of it). */
export function siteCovers(site: string, host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.toLowerCase();
  return h === site || h.endsWith(`.${site}`);
}
