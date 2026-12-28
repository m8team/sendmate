import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";
import { getLimits } from "./config";
import { getDb } from "./db/client";
import { account, session, user, verification } from "./db/schema";
import { hmacHex } from "./lib/crypto";
import { alertSignup } from "./ops/events";
import { codeAccount } from "./pipeline/code-account";

export const SESSION_COOKIE_PREFIX = "sendm8";

/** The email OTP plugin's sign-in endpoint: the one route of it sendm8 uses, and only from the Worker itself. */
export const CODE_SIGN_IN_PATH = "/sign-in/email-otp";

/**
 * Every route the email OTP plugin adds that a browser could reach. All of them are closed: a code is asked
 * for at /api/sign-in-code/send and used at /api/sign-in-code/verify (routes/sign-in-code.ts), which call the
 * plugin's sign-in on the server. The rest send mail or change accounts (email verification, password reset,
 * changing the email), none of which sendm8 offers. The plugin's two server-only endpoints (creating and
 * reading a code) have no route at all.
 */
export const CLOSED_PLUGIN_PATHS = [
  "/email-otp/send-verification-otp",
  "/email-otp/check-verification-otp",
  "/email-otp/verify-email",
  CODE_SIGN_IN_PATH,
  "/email-otp/request-password-reset",
  "/forget-password/email-otp",
  "/email-otp/reset-password",
  "/email-otp/request-email-change",
  "/email-otp/change-email",
];

function createAuth(env: Env) {
  const socialProviders: Parameters<typeof betterAuth>[0]["socialProviders"] = {};
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET };
  }
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };
  }

  return betterAuth({
    appName: "sendm8",
    baseURL: env.APP_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.APP_URL],
    database: drizzleAdapter(getDb(env), { provider: "sqlite", schema: { user, session, account, verification } }),
    // OAuth, and a one-time code by email for addresses sendm8 already knows. Also, right after a no-account
    // form or list is confirmed, a button on that page that makes the account for its address (never one
    // that signs in to an existing account: routes/confirm.ts). No passwords (hashing one doesn't fit the
    // 10ms CPU budget) and no sign-in links (a mail scanner opening one would sign in).
    socialProviders,
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: getLimits(env).signInCodeMinutes * 60,
        allowedAttempts: getLimits(env).signInCodeAttempts,
        // Stored as a keyed hash: a six-digit code's plain SHA-256 is undone by trying all million of them.
        storeOTP: { hash: (otp) => hmacHex(env.BETTER_AUTH_SECRET, `sign-in-code:${otp}`) },
        // Codes only reach addresses sendm8 knows (pipeline/code-account.ts), which is checked again before a
        // user is made (databaseHooks below), so sign-up through a code stays on.
        disableSignUp: false,
        // Never called: the plugin's own sending routes are closed (CLOSED_PLUGIN_PATHS) and sendm8 sends
        // its codes itself, inside its email limits.
        sendVerificationOTP: async () => {
          throw new Error("sign-in codes are sent by routes/sign-in-code.ts, not the plugin");
        },
      }),
    ],
    disabledPaths: CLOSED_PLUGIN_PATHS,
    account: {
      // A GitHub or Google sign-in joins an existing account with the same email only when that provider
      // says it has verified the email (Better Auth's default). Listing a provider as trusted would skip
      // that check, and an email the provider hasn't verified says nothing about who owns the mailbox.
      accountLinking: { enabled: true, trustedProviders: [] },
    },
    session: {
      // Signed cookie cache avoids a D1 read on most dashboard requests.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    databaseHooks: {
      user: {
        create: {
          // A code makes a user only for an address that's known, confirmed and on nobody's account. The
          // code's request already checked; this checks again as the user is made, in case that changed.
          before: async (created, ctx) => {
            if (ctx?.path !== CODE_SIGN_IN_PATH) return;
            if ((await codeAccount(env, created.email)).kind !== "new") throw APIError.from("BAD_REQUEST", { code: "INVALID_OTP", message: "Invalid OTP" });
          },
          after: async (created) => alertSignup(env, created),
        },
      },
      // Zero-signup forms are claimed by the button and code sign-ins themselves (pipeline/claim-at-sign-in.ts),
      // and by GET /api/me, which the dashboard calls straight after any sign-in. Both can deliver the
      // waiting messages in the background, which a hook here can't.
    },
    advanced: {
      cookiePrefix: SESSION_COOKIE_PREFIX,
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

// Env is stable per isolate, so build the auth instance once and reuse it.
const instances = new WeakMap<Env, Auth>();

export function getAuth(env: Env): Auth {
  let auth = instances.get(env);
  if (!auth) {
    auth = createAuth(env);
    instances.set(env, auth);
  }
  return auth;
}
