/**
 * Daily counts of calls to the public MCP server, so real use can be told apart from the registry and
 * liveness bots that make up most of its traffic. Nothing about the caller is kept beyond the name its
 * client reports (`clientInfo.name`) and whether its user agent looks like a bot.
 *
 * Rows live in usage_daily: scope "mcp" or "mcp_bot", scope_id "<event>|<client>", the count in
 * `submissions`. Old rows go with the rest of usage_daily in the daily cleanup.
 */
import { dayKey } from "../lib/time";

export const MCP_SCOPE = "mcp";
export const MCP_BOT_SCOPE = "mcp_bot";

/**
 * Crawlers, registries, uptime checkers and research scanners, which name themselves in their user agent.
 * An empty user agent counts too: real MCP clients send one.
 */
const BOT_UA =
  /bot\b|bot\/|probe|prober|crawl|spider|monitor|liveness|index|scan|observ|registry|verif|catalog|inventory|audit|research|survey|health|check|collector|directory|measure|transparency|^\s*$/i;

export const isBotAgent = (userAgent: string | null) => BOT_UA.test(userAgent ?? "");

/** A client's self-reported name, cut down to something safe to store and show: lowercase, short, plain. */
export function clientLabel(name: unknown): string {
  if (typeof name !== "string") return "(unnamed)";
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9._ -]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40);
  return clean || "(unnamed)";
}

/** The method, plus the tool or resource for calls that name one: "tools/call:get_form_snippet". */
export function eventLabel(method: string, params: Record<string, unknown>): string {
  const base = method.slice(0, 40);
  const named = method === "tools/call" ? params.name : method === "resources/read" ? params.uri : undefined;
  if (typeof named !== "string") return base;
  // Resource URIs are our own docs links; keep the last path segment so the label stays short.
  const short = method === "resources/read" ? (named.split("/").filter(Boolean).pop() ?? named) : named;
  return `${base}:${short.replace(/[^a-zA-Z0-9._-]+/g, "").slice(0, 40)}`;
}

/** The client name from `initialize` (legacy) or from the request's `_meta` (2026-07-28). */
export function reportedClient(method: string, params: Record<string, unknown>): unknown {
  const meta = params._meta;
  if (typeof meta === "object" && meta !== null) {
    const info = (meta as Record<string, unknown>)["io.modelcontextprotocol/clientInfo"];
    if (typeof info === "object" && info !== null) return (info as Record<string, unknown>).name;
  }
  if (method === "initialize" && typeof params.clientInfo === "object" && params.clientInfo !== null) {
    return (params.clientInfo as Record<string, unknown>).name;
  }
  return undefined;
}

export async function recordMcpCall(
  db: D1Database,
  call: { method: string; params: Record<string, unknown>; userAgent: string | null },
  now = Date.now(),
): Promise<void> {
  const scope = isBotAgent(call.userAgent) ? MCP_BOT_SCOPE : MCP_SCOPE;
  // Legacy clients only name themselves in `initialize`; later requests stand alone and count as unnamed.
  const client = clientLabel(reportedClient(call.method, call.params));
  await db
    .prepare(
      `INSERT INTO usage_daily (scope, scope_id, day, submissions, emails) VALUES (?1, ?2, ?3, 1, 0)
       ON CONFLICT (scope, scope_id, day) DO UPDATE SET submissions = submissions + 1`,
    )
    .bind(scope, `${eventLabel(call.method, call.params)}|${client}`, dayKey(now))
    .run();
}
