/**
 * What AI assistants and agents fetch from the site, from Cloudflare's own analytics. llms.txt and the
 * docs are static assets, so the Worker never sees those requests; this asks the edge instead.
 *
 *   node scripts/agent-traffic.mjs [--days 7] [--zone sendm8.com]
 *
 * Prints three tables:
 *   1. Requests to /mcp, split into bots (registries, liveness checks) and everything else.
 *   2. Fetches of llms.txt and the docs by assistants' own fetchers (ChatGPT-User, Claude-User…).
 *   3. Human page views from Web Analytics, by referrer, so the site's own traffic sits beside the rest.
 *
 * Auth: CLOUDFLARE_API_TOKEN (Zone Analytics: Read and Account Analytics: Read), or the token from
 * `wrangler login`. Free plans keep about 8 days of this data, so --days above 7 returns less than asked.
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : fallback;
};
const DAYS = Number(arg("days", 7));
const ZONE_NAME = arg("zone", "sendm8.com");
const since = new Date(Date.now() - DAYS * 86_400_000).toISOString().replace(/\.\d+Z$/, "Z");

/** Same idea as worker/src/mcp/usage.ts: crawlers and checkers say so in their user agent. */
const BOT_UA =
  /bot\b|bot\/|probe|prober|crawl|spider|monitor|liveness|index|scan|observ|registry|verif|catalog|inventory|audit|research|survey|health|check|collector|directory|measure|transparency|^\s*$/i;

/** Fetchers that act for a person in a chat, and the crawlers that feed assistants' search. */
const AGENTS = [
  ["ChatGPT (user fetch)", /ChatGPT-User/i],
  ["ChatGPT (search)", /OAI-SearchBot/i],
  ["OpenAI (training)", /GPTBot/i],
  ["Claude (user fetch)", /Claude-User/i],
  ["Claude (search)", /Claude-SearchBot/i],
  ["Claude (agent browser)", /Claude-Agent/i],
  ["Anthropic (training)", /ClaudeBot/i],
  ["Perplexity (user fetch)", /Perplexity-User/i],
  ["Perplexity (search)", /PerplexityBot/i],
  ["Gemini / Google", /Google-Extended|GoogleOther|Gemini/i],
  ["Bing / Copilot", /bingbot|BingPreview/i],
  ["curl / scripts", /^curl\/|python-requests|httpx|node-fetch|undici|^node$/i],
];

function token() {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN;
  const places = [
    join(homedir(), "Library/Preferences/.wrangler/config/default.toml"),
    join(homedir(), ".config/.wrangler/config/default.toml"),
    join(homedir(), ".wrangler/config/default.toml"),
  ];
  for (const file of places) {
    try {
      const match = readFileSync(file, "utf8").match(/^oauth_token\s*=\s*"([^"]+)"/m);
      if (match) return match[1];
    } catch {
      // not here; try the next place
    }
  }
  throw new Error("No Cloudflare token. Set CLOUDFLARE_API_TOKEN, or run `npx wrangler login`.");
}

const TOKEN = token();

async function cf(path, init = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json", ...init.headers },
  });
  const body = await res.json();
  if (!res.ok || body.errors?.length) {
    const message = body.errors?.map((e) => e.message).join("; ") || res.statusText;
    throw new Error(`Cloudflare API: ${message}. An expired wrangler login fixes itself with any wrangler command, such as \`npx wrangler whoami\`.`);
  }
  return body;
}

const graphql = async (query) => (await cf("/graphql", { method: "POST", body: JSON.stringify({ query }) })).data.viewer;

const zone = (await cf(`/zones?name=${encodeURIComponent(ZONE_NAME)}`)).result[0];
if (!zone) throw new Error(`No zone named ${ZONE_NAME} on this account.`);

/** Request counts grouped by the given dimensions, for requests matching `filter`. */
async function edge(filter, dims, limit = 1000) {
  const viewer = await graphql(`{ viewer { zones(filter: { zoneTag: "${zone.id}" }) {
    httpRequestsAdaptiveGroups(limit: ${limit}, filter: { datetime_geq: "${since}", requestSource: "eyeball", ${filter} }, orderBy: [count_DESC]) {
      count dimensions { ${dims} } } } } }`);
  return viewer.zones[0].httpRequestsAdaptiveGroups;
}

const pad = (text, width) => String(text).slice(0, width).padEnd(width);
const num = (n) => n.toLocaleString("en-GB").padStart(8);
function table(title, rows, width = 60) {
  console.log(`\n${title}`);
  if (!rows.length) return console.log("  (none)");
  for (const [label, count] of rows) console.log(`  ${pad(label, width)}${num(count)}`);
}

console.log(`${ZONE_NAME}, last ${DAYS} days (since ${since})`);

// 1. The MCP server.
const mcp = await edge(`clientRequestPath: "/mcp"`, "userAgent");
const bots = mcp.filter((g) => BOT_UA.test(g.dimensions.userAgent));
const others = mcp.filter((g) => !BOT_UA.test(g.dimensions.userAgent));
const total = (list) => list.reduce((sum, g) => sum + g.count, 0);
console.log(`\n/mcp: ${total(mcp).toLocaleString("en-GB")} requests, ${total(bots).toLocaleString("en-GB")} from bots and registries`);
table("  Not bots, by user agent (worker usage counts have the client names)", others.slice(0, 15).map((g) => [g.dimensions.userAgent || "(empty)", g.count]));

// 2. Assistants reading the docs.
const docs = await edge(`OR: [{ clientRequestPath_in: ["/llms.txt", "/llms-full.txt", "/robots.txt"] }, { clientRequestPath_like: "/docs/%" }]`, "userAgent clientRequestPath", 5000);
const byAgent = new Map();
for (const g of docs) {
  const agent = AGENTS.find(([, pattern]) => pattern.test(g.dimensions.userAgent))?.[0];
  if (!agent) continue;
  const path = g.dimensions.clientRequestPath.startsWith("/docs") ? "/docs/…" : g.dimensions.clientRequestPath;
  const key = `${agent}  ${path}`;
  byAgent.set(key, (byAgent.get(key) ?? 0) + g.count);
}
table("Assistant and agent fetches of llms.txt, robots.txt and /docs", [...byAgent].sort((a, b) => b[1] - a[1]));
const llms = docs.filter((g) => g.dimensions.clientRequestPath.startsWith("/llms"));
console.log(`  (llms.txt and llms-full.txt: ${total(llms)} fetches by anyone, bots included)`);

// 3. People, from Web Analytics (sampled; counts are estimates).
try {
  const viewer = await graphql(`{ viewer { accounts(filter: { accountTag: "${zone.account.id}" }) {
    rumPageloadEventsAdaptiveGroups(limit: 25, filter: { datetime_geq: "${since}", requestHost: "${ZONE_NAME}", bot: 0 }, orderBy: [sum_visits_DESC]) {
      sum { visits } dimensions { refererHost } } } } }`);
  const rows = viewer.accounts[0].rumPageloadEventsAdaptiveGroups
    .filter((g) => g.sum.visits > 0)
    .map((g) => [g.dimensions.refererHost || "(direct or stripped)", g.sum.visits]);
  table("Human visits by referrer (Web Analytics, sampled)", rows);
} catch (error) {
  console.log(`\nHuman visits: unavailable (${error.message})`);
}
