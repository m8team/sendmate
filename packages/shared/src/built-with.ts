/**
 * "Built with": the tool that made the page a form posts from, told by the page's hostname, for the admin
 * console to show next to what the owner said ("said: AI tool / Muse", "built with: Muse"). Worked out
 * when it's read, from the referrer already stored with each submission (and the page each list sign-up
 * came from); nothing new is stored.
 *
 * Conservative on purpose: a host is named only when it ends in a suffix the tool itself serves pages
 * from, matched on whole labels (`x.lovable.app`, never `notlovable.app`), so a custom domain is never
 * taken for a tool. Each entry says what backs it: the referrers sendm8 has seen ("seen") or the tool's
 * own documentation ("docs"). Left out, on purpose:
 *
 * - General hosting (vercel.app, netlify.app, pages.dev, github.io, web.app, surge.sh, …): any site can be
 *   there, hand-written or exported from any builder, so "built with Vercel" would mislead next to an
 *   answer. The Hosts panel on the Overview already counts them.
 * - Suffixes nothing backs yet: bolt.new subdomains (Bolt publishes to bolt.host), v0.dev and v0.app
 *   subdomains (v0 publishes to vercel.app), lovableproject.com, and hosts seen once whose owner we can't
 *   confirm (grok-sandbox.com, doubao.link, ship.place, sharehtml.org, csb.app).
 */
export interface BuiltWithHost {
  /** The hostname suffix, matched as the whole host (`exact`) or as any subdomain of it. */
  suffix: string;
  exact?: boolean;
  tool: string;
  /** Shown as "likely": the host fits, but the tool hasn't said it's theirs. */
  likely?: boolean;
  backedBy: string;
}

export const BUILT_WITH_HOSTS: readonly BuiltWithHost[] = [
  // Random UUID subdomains; owners who answered "Muse" have forms there. Meta hasn't documented the domain.
  { suffix: "metaaivm.com", tool: "Muse", likely: true, backedBy: "seen: 3 forms on UUID subdomains" },
  // Forms posted from Muse's own app at muse.ai, before the page was published anywhere.
  { suffix: "muse.ai", exact: true, tool: "Muse", backedBy: "seen: 2 forms posting from muse.ai itself" },
  { suffix: "freebuff.site", tool: "Freebuff", backedBy: "seen: 14 forms, published and -preview pages" },
  { suffix: "workbuddy.host", tool: "WorkBuddy", backedBy: "seen: 4 forms on *.app.workbuddy.host" },
  { suffix: "lovable.app", tool: "Lovable", backedBy: "seen: 2 forms; docs: published apps live on *.lovable.app" },
  { suffix: "bolt.host", tool: "Bolt", backedBy: "docs: support.bolt.new, Bolt publishes to a bolt.host address" },
  { suffix: "replit.app", tool: "Replit", backedBy: "docs: docs.replit.com, published apps get <name>.replit.app" },
  { suffix: "replit.dev", tool: "Replit", backedBy: "seen: 1 form on a Replit workspace preview" },
  { suffix: "deed.page", tool: "deed.page", backedBy: "seen: 13 forms" },
  { suffix: "grok.me", tool: "Grok", backedBy: "seen: 1 form; x.ai/grok/build-mode: Build Mode pages live at grok.me links" },
  { suffix: "base44.app", tool: "Base44", backedBy: "docs: docs.base44.com, every app gets <name>.base44.app" },
  { suffix: "vusercontent.net", tool: "v0", backedBy: "Vercel's v0 forum: v0's preview sandboxes run on *.vusercontent.net" },
];

/** The tool a page's hostname says built it, or null. Takes a bare hostname, any case, a trailing dot allowed. */
export function builtWith(host: string | null | undefined): { tool: string; likely: boolean } | null {
  const h = (host ?? "").trim().toLowerCase().replace(/\.+$/, "");
  if (!h) return null;
  for (const entry of BUILT_WITH_HOSTS) {
    if (h === entry.suffix || (!entry.exact && h.endsWith(`.${entry.suffix}`))) return { tool: entry.tool, likely: Boolean(entry.likely) };
  }
  return null;
}

/** The same, from a page address (a referrer). Anything that isn't an http(s) URL is null. */
export function builtWithUrl(url: string | null | undefined): { tool: string; likely: boolean } | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? builtWith(parsed.hostname) : null;
  } catch {
    return null;
  }
}
