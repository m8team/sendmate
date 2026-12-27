import { createRouter } from "./app";
import { ensureAppUrl } from "./lib/app-url";
import { handleScheduled } from "./cron";
import { getAuth } from "./auth";
import { ApiError } from "./lib/api-error";
import { securityHeaders, withSecurityHeaders } from "./lib/security-headers";
import { captureError, scrubPath } from "./ops/errors";
import { inD1Invocation, withD1Retry } from "./db/retry";
import { renderPage, stamp } from "./pages/layout";
import { apiRoutes } from "./routes/api";
import { appShellRoutes, listShellRoutes, listsPage } from "./routes/app-shell";
import { challengeRoutes } from "./routes/challenge";
import { clientErrorRoutes } from "./routes/client-errors";
import { confirmRoutes } from "./routes/confirm";
import { languageRoutes } from "./routes/language";
import { devRoutes } from "./routes/dev";
import { fileRoutes } from "./routes/files";
import { mcpRoutes } from "./routes/mcp";
import { pageRoutes } from "./routes/pages";
import { reportRoutes } from "./routes/report";
import { statusRoutes } from "./routes/status";
import { listRoutes } from "./routes/lists";
import { submitRoutes } from "./routes/submit";
import { unsubscribeRoutes } from "./routes/unsubscribe";
import { verdictRoutes } from "./routes/verdict";
import { webhookRoutes } from "./routes/webhooks";
import { signInPage } from "./routes/sign-in";
import { signInCodeRoutes } from "./routes/sign-in-code";
import { markdownOrPage } from "./routes/markdown";
import { hintChange } from "./lib/signed-in-hint";

const app = createRouter();

app.use("*", securityHeaders);
// Keeps the readable "signed in" marker in step with the session (sign-in, sign-out, expiry).
app.use("/api/*", async (c, next) => {
  await next();
  const change = hintChange(c.req.raw, c.res, c.req.path === "/api/me" ? c.get("sessionExpiresAt") : undefined);
  if (!change) return;
  // Append in place: assigning a new c.res makes Hono copy the old response's cookies over the new one.
  try {
    c.res.headers.append("set-cookie", change);
  } catch {
    const res = new Response(c.res.body, c.res);
    res.headers.append("set-cookie", change);
    c.res = undefined;
    c.res = res;
  }
});
app.on(["GET", "POST"], "/api/auth/*", (c) => getAuth(c.env).handler(c.req.raw));
app.route("/api/dev", devRoutes);
// Public, so it's mounted before /api, whose middleware requires a signed-in user.
app.route("/api/errors", clientErrorRoutes);
// Signed by the sender, not a signed-in user, so also before /api.
app.route("/api/webhooks", webhookRoutes);
// Signing in with an emailed code: for signed-out visitors, so before /api too.
app.route("/api/sign-in-code", signInCodeRoutes);
app.route("/api", apiRoutes);
// Public MCP server for coding agents: no auth, no cookies, open CORS (routes/mcp.ts).
app.route("/mcp", mcpRoutes);
// A form's or list's private status link (routes/status.ts). Two path segments, so it never meets an endpoint.
app.route("/f/status", statusRoutes);
app.route("/l/status", statusRoutes);
app.route("/f", submitRoutes);
// Sign-up lists (routes/lists.ts): sendm8 stores who signed up and never emails them.
app.route("/l", listRoutes);
app.route("/c", challengeRoutes);
app.route("/confirm", confirmRoutes);
app.route("/language", languageRoutes);
app.route("/unsubscribe", unsubscribeRoutes);
app.route("/verdict", verdictRoutes);
app.route("/files", fileRoutes);
app.route("/report", reportRoutes);
app.route("/app/forms", appShellRoutes);
app.get("/app/lists/", listsPage);
app.route("/app/lists", listShellRoutes);
app.get("/app/sign-in", signInPage);
app.get("/app/sign-in/", signInPage);
// Home and docs answer Accept: text/markdown with the Markdown docs (routes/markdown.ts).
for (const path of ["/", "/docs", "/docs/", "/docs/:section", "/docs/:section/"]) app.get(path, markdownOrPage);
app.route("/", pageRoutes);

app.notFound((c) => {
  if (c.req.path.startsWith("/api/")) {
    return c.json({ error: { code: "not_found", message: "No such endpoint." } }, 404);
  }
  return renderPage({
    status: 404,
    title: "Not found",
    heading: "Return to sender.",
    body: `${stamp("404")}<p>There's nothing at this address.</p>`,
  });
});

app.onError((error, c) => {
  if (error instanceof ApiError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status);
  }
  c.executionCtx.waitUntil(captureError(c.env, error, { where: "request", method: c.req.method, route: c.req.routePath, path: scrubPath(c.req.path) }));
  return c.json({ error: { code: "internal_error", message: "Something went wrong." } }, 500);
});

// Every query a request or scheduled run makes, through Drizzle or not, goes through a DB that retries D1's
// transient failures (db/retry.ts), with a small allowance of retries for the whole invocation.
export default {
  fetch: (request, platformEnv, ctx) =>
    inD1Invocation(async () => {
      const env = withD1Retry(platformEnv);
      try {
        await ensureAppUrl(env, request, ctx);
        return await app.fetch(request, env, ctx);
      } catch (error) {
        // Hono's onError covers routes; this catches anything outside them.
        ctx.waitUntil(captureError(env, error, { where: "fetch", method: request.method, path: scrubPath(request.url) }));
        return withSecurityHeaders(new Response("Something went wrong.", { status: 500 }));
      }
    }),
  scheduled: (controller, platformEnv) =>
    inD1Invocation(async () => {
      const env = withD1Retry(platformEnv);
      let failures: unknown[];
      try {
        await ensureAppUrl(env);
        failures = await handleScheduled(controller, env);
      } catch (error) {
        await captureError(env, error, { where: "scheduled job", cron: controller.cron });
        // Rethrow so Cloudflare still marks the run as failed.
        throw error;
      }
      // The same for a step that failed, now that the steps after it have run. It's recorded already.
      if (failures.length) throw failures[0];
    }),
} satisfies ExportedHandler<Env>;
