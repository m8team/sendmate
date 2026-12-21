import { SELF } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import type { AdminGrowthDto } from "@sendm8/shared";
import { emailAddresses, submissions, user, userSettings } from "../src/db/schema";
import { newId } from "../src/lib/ids";
import { dayKey } from "../src/lib/time";
import { clientLabel, eventLabel, isBotAgent, MCP_BOT_SCOPE, MCP_SCOPE, recordMcpCall, reportedClient } from "../src/mcp/usage";
import { pickSpecial, viaLabel } from "../src/routes/submit";
import { api, createForm, createUser, db, listSubmissions, postForm, randomIp, signIn, waitFor } from "./helpers";

async function adminHeaders() {
  const existing = await db().select().from(user).where(eq(user.email, "boss@sendm8.test")).get();
  const boss = existing ?? (await createUser({ email: "boss@sendm8.test" }));
  return (await signIn(boss.id)).headers;
}

function mcpCount(scope: string, key: string) {
  return env.DB.prepare("SELECT submissions FROM usage_daily WHERE scope = ?1 AND scope_id = ?2 AND day = ?3")
    .bind(scope, key, dayKey(Date.now()))
    .first<{ submissions: number }>();
}

function mcpPost(body: unknown, userAgent: string) {
  return SELF.fetch("https://sendm8.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": userAgent, "cf-connecting-ip": randomIp(), "mcp-protocol-version": "2025-06-18" },
    body: JSON.stringify(body),
  });
}

describe("MCP usage: labels", () => {
  it("tidies client names", () => {
    expect(clientLabel("Claude Code")).toBe("claude-code");
    expect(clientLabel("  <script>Cursor</script> ")).toBe("scriptcursorscript");
    expect(clientLabel("x".repeat(80))).toHaveLength(40);
    expect(clientLabel(undefined)).toBe("(unnamed)");
    expect(clientLabel("!!!")).toBe("(unnamed)");
  });

  it("names the tool or resource in the event", () => {
    expect(eventLabel("tools/call", { name: "get_form_snippet" })).toBe("tools/call:get_form_snippet");
    expect(eventLabel("resources/read", { uri: "https://sendm8.com/docs/zero-signup.md" })).toBe("resources/read:zero-signup.md");
    expect(eventLabel("tools/list", {})).toBe("tools/list");
  });

  it("finds the client in initialize and in modern _meta", () => {
    expect(reportedClient("initialize", { clientInfo: { name: "cursor" } })).toBe("cursor");
    expect(reportedClient("tools/call", { _meta: { "io.modelcontextprotocol/clientInfo": { name: "vscode" } } })).toBe("vscode");
    expect(reportedClient("tools/call", {})).toBeUndefined();
  });

  it("tells bots from clients by user agent", () => {
    for (const ua of [
      "SentinelOracle/0.1 (+https://glimind.com/opt-out; liveness-only, never invokes tools)",
      "mcpbeat/0.1 (+https://mcpbeat.com/bot/; liveness check)",
      "mcptry.com indexer (+https://mcptry.com/about)",
      "BrickBlueBot/0.1",
      "",
    ]) {
      expect(isBotAgent(ua), ua).toBe(true);
    }
    for (const ua of ["claude-code/2.1.0", "node", "python-httpx/0.28.1", "Cursor/1.4", "openai-mcp/1.0.0"]) {
      expect(isBotAgent(ua), ua).toBe(false);
    }
  });
});

describe("MCP usage: counting", () => {
  it("counts a client's initialize and tool calls by name", async () => {
    const name = `client-${crypto.randomUUID().slice(0, 6)}`;
    const init = await mcpPost({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name } } }, "claude-code/2.1.0");
    expect(init.status).toBe(200);
    const row = await waitFor(() => mcpCount(MCP_SCOPE, `initialize|${name}`));
    expect(row.submissions).toBe(1);
  });

  it("counts bots apart", async () => {
    const name = `bot-${crypto.randomUUID().slice(0, 6)}`;
    await mcpPost({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name } } }, "mcpbeat/0.1 (liveness check)");
    await waitFor(() => mcpCount(MCP_BOT_SCOPE, `initialize|${name}`));
    expect(await mcpCount(MCP_SCOPE, `initialize|${name}`)).toBeNull();
  });

  it("adds up repeat calls in one row", async () => {
    const name = `repeat-${crypto.randomUUID().slice(0, 6)}`;
    const call = { method: "tools/call", params: { name: "get_limits", _meta: { "io.modelcontextprotocol/clientInfo": { name } } }, userAgent: "node" };
    await recordMcpCall(env.DB, call);
    await recordMcpCall(env.DB, call);
    expect((await mcpCount(MCP_SCOPE, `tools/call:get_limits|${name}`))?.submissions).toBe(2);
  });

  it("puts the _via label in the snippets it hands out", async () => {
    const res = await mcpPost(
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_form_snippet", arguments: { email: "owner@sendm8.dev", framework: "react" } } },
      "node",
    );
    const body = (await res.json()) as { result: { content: { text: string }[] } };
    expect(body.result.content.map((c) => c.text).join("\n")).toContain('name="_via" value="mcp"');
  });
});

describe("_via", () => {
  it("keeps a tidy label and nothing else", () => {
    expect(viaLabel("LLMS")).toBe("llms");
    expect(viaLabel("guide-lovable")).toBe("guide-lovable");
    expect(viaLabel("<b>x</b> y")).toBe("bxby");
    expect(viaLabel("")).toBeNull();
    expect(viaLabel(undefined)).toBeNull();
    expect(pickSpecial({ _via: "mcp", _gotcha: "", _next: "https://x.test" })).toEqual({ _via: "mcp" });
  });

  it("is stored with the submission, apart from the fields", async () => {
    const form = await createForm();
    const res = await postForm(form.id, { email: "visitor@example.com", message: "Hello there, a question about prices.", _via: "Guide-Lovable" });
    expect(res.status).toBeLessThan(400);
    const [row] = await listSubmissions(form.id);
    expect(row!.meta.special._via).toBe("guide-lovable");
    expect(row!.data._via).toBeUndefined();
  });

  it("shows up in admin growth, with MCP calls and named AI tools", async () => {
    const headers = await adminHeaders();
    const form = await createForm();
    const via = `test-${crypto.randomUUID().slice(0, 6)}`;
    await db()
      .insert(submissions)
      .values({
        id: newId(),
        formId: form.id,
        data: { message: "hi" },
        meta: { ipHash: null, country: null, userAgent: null, referrer: null, special: { _via: via }, spamReasons: [] },
        status: "ok",
        createdAt: Date.now(),
      });
    const named = await createUser({ email: `named-${crypto.randomUUID()}@growth.test` });
    // A stored legacy answer and a new one: both are AI answers, so both names count.
    await db().insert(userSettings).values({ userId: named.id, heardFrom: "ai_builder", heardFromDetail: "WorkBuddy", heardFromAt: Date.now() });
    const muse = await createUser({ email: `muse-${crypto.randomUUID()}@growth.test` });
    await db().insert(userSettings).values({ userId: muse.id, heardFrom: "ai_tool", heardFromDetail: "Muse", heardFromAt: Date.now() });
    // And one given on the confirmed page by an owner with no account yet.
    const before = (await api<{ data: AdminGrowthDto }>("/admin/growth", { headers })).body.data.sources.find((x) => x.source === "ai_tool")?.count ?? 0;
    await db().insert(emailAddresses).values({ id: newId(), userId: null, email: `loose-${crypto.randomUUID()}@growth.test`, verifiedAt: Date.now(), createdAt: Date.now(), heardFrom: "ai_tool", heardFromDetail: "Freebuff", heardFromAt: Date.now() });
    await recordMcpCall(env.DB, { method: "tools/call", params: { name: "get_docs", _meta: { "io.modelcontextprotocol/clientInfo": { name: "growth-test" } } }, userAgent: "node" });
    await recordMcpCall(env.DB, { method: "tools/list", params: {}, userAgent: "SentinelOracle/0.1 (liveness-only)" });

    const res = await api<{ data: AdminGrowthDto }>("/admin/growth", { headers });
    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.via).toEqual(expect.arrayContaining([{ via, forms: 1, submissions: 1 }]));
    expect(data.aiNamed).toEqual(expect.arrayContaining([expect.objectContaining({ name: "workbuddy" }), expect.objectContaining({ name: "muse" }), expect.objectContaining({ name: "freebuff" })]));
    expect(data.sources.find((x) => x.source === "ai_tool")?.count).toBe(before + 1);
    expect(data.mcp.calls).toBeGreaterThanOrEqual(1);
    expect(data.mcp.botCalls).toBeGreaterThanOrEqual(1);
    expect(data.mcp.clients).toEqual(expect.arrayContaining([expect.objectContaining({ client: "growth-test", event: "tools/call:get_docs" })]));
  });

  it("accepts the new survey answer", async () => {
    const { headers } = await signIn();
    const res = await api("/settings/heard-from", { method: "PUT", headers, body: { source: "ai_tool", detail: "Lovable" } });
    expect(res.status).toBe(200);
  });
});
