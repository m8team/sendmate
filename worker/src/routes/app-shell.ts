import { createRouter } from "../app";
import { FORM_ID_PATTERN } from "../lib/ids";

/**
 * The dashboard is a static Astro build, so pages with a form id in the URL can't be pre-rendered
 * per form. web/ builds one shell per page under the placeholder id `_`, and these routes serve it
 * for any real id. The page reads the id from `location.pathname` and loads data from /api.
 */
export const appShellRoutes = createRouter();
/** The same for a list's pages, under /app/lists, plus the Lists page itself at /app/lists. */
export const listShellRoutes = createRouter();

export const SHELL_ID = "_";

type ShellContext = { env: Env; req: { url: string; param: (name: string) => string } };

async function serveAsset(c: ShellContext, path: string) {
  if (!c.env.ASSETS) return null;
  const asset = await c.env.ASSETS.fetch(new URL(path, c.req.url));
  if (!asset.ok) return null;
  const res = new Response(asset.body, asset);
  res.headers.set("cache-control", "no-cache");
  return res;
}

async function serveShell(c: ShellContext, path: string) {
  if (!FORM_ID_PATTERN.test(c.req.param("formId"))) return null;
  return serveAsset(c, path);
}

appShellRoutes.get("/:formId", async (c) => (await serveShell(c, `/app/forms/${SHELL_ID}/`)) ?? c.notFound());
appShellRoutes.get("/:formId/settings", async (c) => (await serveShell(c, `/app/forms/${SHELL_ID}/settings/`)) ?? c.notFound());
/**
 * The Lists page. /app/lists/* reaches the Worker first (wrangler.jsonc), so it's served from here, for
 * /app/lists here and /app/lists/ in index.ts (a sub-router's "/" doesn't match the trailing slash).
 * A list id is ten characters (FORM_ID_PATTERN), so it never meets either path.
 */
export const listsPage = async (c: ShellContext & { notFound: () => Response | Promise<Response> }) => (await serveAsset(c, "/app/lists/")) ?? c.notFound();
listShellRoutes.get("/", listsPage);
listShellRoutes.get("/:formId", async (c) => (await serveShell(c, `/app/lists/${SHELL_ID}/`)) ?? c.notFound());
listShellRoutes.get("/:formId/settings", async (c) => (await serveShell(c, `/app/lists/${SHELL_ID}/settings/`)) ?? c.notFound());
