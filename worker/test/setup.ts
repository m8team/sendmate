import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach } from "vitest";

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

// Tests in a file share one database, so the instance-wide hourly count of new no-account forms would
// run out partway through a file, and forms opened with the same words would soon be held (same-text.ts).
// Each test starts with both unused; tests of the limits fill them.
beforeEach(async () => {
  await env.DB.prepare("DELETE FROM usage_daily WHERE scope IN ('zero_signup_hour', 'same_text')").run();
});
