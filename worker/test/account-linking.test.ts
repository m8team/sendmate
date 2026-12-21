import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createUser, githubSignIn, sessionCookieFrom } from "./helpers";

const accountsOf = async (userId: string) =>
  (await env.DB.prepare("SELECT provider_id AS provider, account_id AS accountId FROM account WHERE user_id = ?1").bind(userId).all<{ provider: string; accountId: string }>()).results;
const userByEmail = (email: string) => env.DB.prepare("SELECT id, email_verified AS verified FROM user WHERE email = ?1").bind(email).first<{ id: string; verified: number }>();

afterEach(() => vi.restoreAllMocks());

/**
 * Linking a GitHub or Google sign-in to an existing user by email. Users can exist for any address (a
 * sign-in code makes them), so a provider that hasn't verified the email must never be let into them.
 */
describe("account linking", () => {
  it("doesn't let a GitHub sign-in with an unverified email into an existing account", async () => {
    const owner = await createUser({ email: "kim@linking-1.io", emailVerified: true });
    const res = await githubSignIn({ id: 9001, emails: [{ email: "kim@linking-1.io", primary: true, verified: false }] });
    expect(res.status).toBe(302);
    expect(sessionCookieFrom(res)).toBeNull();
    expect(res.headers.get("location")).toContain("error=account_not_linked");
    expect(await accountsOf(owner.id)).toEqual([]);
  });

  it("still links a GitHub sign-in whose email GitHub has verified", async () => {
    const owner = await createUser({ email: "kim@linking-2.io", emailVerified: true });
    const res = await githubSignIn({ id: 9002, emails: [{ email: "kim@linking-2.io", primary: true, verified: true }] });
    expect(res.headers.get("location")).toBe("/app");
    expect(sessionCookieFrom(res)).not.toBeNull();
    expect(await accountsOf(owner.id)).toEqual([{ provider: "github", accountId: "9002" }]);
  });

  it("still signs in a GitHub account that's already linked, whatever GitHub says about its email now", async () => {
    const first = await githubSignIn({ id: 9003, emails: [{ email: "kim@linking-3.io", primary: true, verified: true }] });
    expect(sessionCookieFrom(first)).not.toBeNull();
    const again = await githubSignIn({ id: 9003, emails: [{ email: "kim@linking-3.io", primary: true, verified: false }] });
    expect(again.headers.get("location")).toBe("/app");
    expect(sessionCookieFrom(again)).not.toBeNull();
  });

  it("still makes a new account for a GitHub sign-in with an unverified email, left unverified", async () => {
    const res = await githubSignIn({ id: 9004, emails: [{ email: "kim@linking-4.io", primary: true, verified: false }] });
    expect(res.headers.get("location")).toBe("/app");
    expect(sessionCookieFrom(res)).not.toBeNull();
    expect((await userByEmail("kim@linking-4.io"))?.verified).toBe(0);
  });

  it("doesn't link anything into an existing account whose own email isn't verified", async () => {
    const owner = await createUser({ email: "kim@linking-5.io", emailVerified: false });
    const res = await githubSignIn({ id: 9005, emails: [{ email: "kim@linking-5.io", primary: true, verified: true }] });
    expect(sessionCookieFrom(res)).toBeNull();
    expect(await accountsOf(owner.id)).toEqual([]);
  });
});
