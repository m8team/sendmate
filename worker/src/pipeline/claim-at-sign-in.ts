import type { SessionUser } from "../app";
import { captureError } from "../ops/errors";
import { claimFormsForUser, deliverBacklog } from "./zero-signup";

/** The user in the email OTP plugin's answer to a sign-in that worked. */
export async function signedInAs(res: Response): Promise<SessionUser | null> {
  const body = (await res.clone().json().catch(() => null)) as { user?: SessionUser } | null;
  return body?.user ?? null;
}

/**
 * Moves the forms sent to this user's address into their account as they sign in, by the button on the
 * confirmed page or a code. GET /api/me does the same when the dashboard loads, and still does for OAuth
 * sign-ins, but a browser that signs in and never loads the dashboard (some apps' built-in ones) would
 * leave an account with nothing in it. Never stops the sign-in: if this fails, /api/me tries again.
 */
export async function claimAtSignIn(env: Env, ctx: Pick<ExecutionContext, "waitUntil">, user: SessionUser | null): Promise<void> {
  if (!user) return;
  try {
    const { reopened } = await claimFormsForUser(env, user);
    if (reopened.length) ctx.waitUntil(deliverBacklog(env, reopened).catch((error) => captureError(env, error, { where: "backlog delivery" })));
  } catch (error) {
    ctx.waitUntil(Promise.resolve(captureError(env, error, { where: "claiming forms at sign-in" })));
  }
}
