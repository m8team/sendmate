import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach } from "vitest";

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

// Tests in a file share one database, so the instance-wide hourly count of new no-account forms would
// run out partway through a file. Each test starts with it unused; tests of the limit fill it.
beforeEach(async () => {
  await env.DB.prepare("DELETE FROM usage_daily WHERE scope = 'zero_signup_hour'").run();
});
