import { createRouter } from "../app";
import { hashIp } from "../lib/crypto";
import { clientIp } from "../lib/http";
import { readStatusToken } from "../lib/status-link";
import { confirmationStatus } from "../pipeline/zero-signup";

/**
 * GET /f/status/<token>, or /l/status/<token> for a list: whether a no-account form's owner has confirmed it,
 * for the AI assistant that set it up (lib/status-link.ts). The only key is a signed token naming one form, never an email address, and
 * the answer says nothing about the form or its owner beyond where the confirmation stands.
 */
export const statusRoutes = createRouter();

const NO_STORE = { "cache-control": "no-store" };

statusRoutes.get("/:token", async (c) => {
  const env = c.env;
  const ipHash = await hashIp(env.IP_HASH_SECRET, clientIp(c.req.raw));
  const limited = await env.RL_PUBLIC_ACTIONS?.limit({ key: `status:${ipHash ?? "unknown"}` });
  if (limited?.success === false) {
    return c.json({ error: { code: "rate_limited", message: "Too many status checks. Try again in a minute." } }, 429, { ...NO_STORE, "retry-after": "60" });
  }

  const formId = await readStatusToken(env, c.req.param("token"));
  if (formId === "expired") {
    // The token still names its form or list (it's genuine, only old), so the message can say which.
    const id = c.req.param("token").split(".")[0]!;
    const row = await env.DB.prepare("SELECT kind FROM forms WHERE id = ?1").bind(id).first<{ kind: string }>();
    const message =
      row?.kind === "list"
        ? "This status link has expired. While the list waits for confirmation, each JSON response to a sign-up carries a new one."
        : "This status link has expired. While the form waits for confirmation, each JSON response from it carries a new one.";
    return c.json({ error: { code: "status_link_expired", message } }, 410, NO_STORE);
  }
  if (!formId) return c.json({ error: { code: "not_found", message: "No such status link." } }, 404, NO_STORE);
  return c.json(await confirmationStatus(env, formId), 200, NO_STORE);
});
