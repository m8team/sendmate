import { NEED_MORE_PAY, NEED_MORE_WANTS } from "@sendm8/shared";
import { z } from "zod";
import { createRouter } from "../../app";
import { ApiError, readJson } from "../../lib/api-error";
import { countNeedMoreOpen, saveNeedMoreAnswer } from "../../lib/need-more";

/** What the dashboard's "Need more?" records: that an account opened it, and what it picked. */
export const needMoreRoutes = createRouter();

needMoreRoutes.use("*", async (c, next) => {
  // A key of its own, so tapping choices never uses up the account's channel tests.
  const outcome = await c.env.RL_CHANNEL_ACTIONS?.limit({ key: `need-more:${c.get("user").id}` });
  if (outcome?.success === false) throw new ApiError(429, "rate_limited", "Slow down a little. Try again in a minute.");
  await next();
});

needMoreRoutes.post("/open", async (c) => {
  await countNeedMoreOpen(c.env.DB, c.get("user").id);
  return c.body(null, 204);
});

const answerSchema = z.strictObject({ wants: z.array(z.enum(NEED_MORE_WANTS)).max(NEED_MORE_WANTS.length), pay: z.enum(NEED_MORE_PAY).nullable() });

needMoreRoutes.put("/answer", async (c) => {
  const answer = await readJson(c.req.raw, answerSchema);
  await saveNeedMoreAnswer(c.env.DB, c.get("user").id, answer);
  return c.body(null, 204);
});
