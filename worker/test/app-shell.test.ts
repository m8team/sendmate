import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../src/index";

/** The static pages the dashboard shell routes hand out, as the ASSETS binding would serve them. */
const files: Record<string, string> = {
  "/app/lists/": "<!doctype html><h1>Lists</h1>",
  "/app/lists/_/": "<!doctype html><h1>List</h1>",
  "/app/lists/_/settings/": "<!doctype html><h1>List settings</h1>",
  "/app/forms/_/": "<!doctype html><h1>Inbox</h1>",
};
const asked: string[] = [];
const assets = {
  fetch: async (input: Request | URL | string) => {
    const path = new URL(input instanceof Request ? input.url : input).pathname;
    asked.push(path);
    const body = files[path];
    return body ? new Response(body, { headers: { "content-type": "text/html" } }) : new Response("Not found", { status: 404 });
  },
};

async function get(path: string) {
  return worker.fetch(
    new Request(`https://sendm8.test${path}`),
    { ...env, ASSETS: assets } as unknown as Env,
    { waitUntil: () => {}, passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext,
  );
}

describe("dashboard shell routes", () => {
  it("serves the Lists page at /app/lists, with or without the slash", async () => {
    for (const path of ["/app/lists", "/app/lists/"]) {
      const res = await get(path);
      expect(res.status, path).toBe(200);
      expect(await res.text(), path).toContain("<h1>Lists</h1>");
      expect(res.headers.get("cache-control"), path).toBe("no-cache");
    }
  });

  it("serves a list's shell for a list id, and nothing for anything else", async () => {
    expect(await (await get("/app/lists/abc1234567")).text()).toContain("<h1>List</h1>");
    expect(await (await get("/app/lists/abc1234567/settings")).text()).toContain("<h1>List settings</h1>");
    asked.length = 0;
    expect((await get("/app/lists/NOT-VALID")).status).toBe(404);
    expect((await get("/app/lists/_")).status).toBe(404);
    // An invalid id never reaches the assets, so it can't be handed the Lists page or a shell.
    expect(asked).toEqual([]);
  });

  it("still serves a form's shell", async () => {
    expect(await (await get("/app/forms/abc1234567")).text()).toContain("<h1>Inbox</h1>");
  });
});
