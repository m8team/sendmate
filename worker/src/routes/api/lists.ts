import { and, desc, eq, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { Page, SubscriberDto } from "@sendm8/shared";
import { createRouter } from "../../app";
import { getDb, type Db, type FormRow } from "../../db/client";
import { forms, subscribers } from "../../db/schema";
import { ApiError, notFound, readJson } from "../../lib/api-error";
import { subscribersToCsv } from "../../lib/csv";
import { toSubscriberDto } from "../../lib/dto";
import { inboxKey } from "../../lib/email-address";
import { dayKey } from "../../lib/time";
import { isEmail } from "../../pipeline/deliver";
import { loadOwnedForm } from "./forms";

/**
 * A signed-in owner's tools for their lists: who signed up, removing someone (an erasure or unsubscribe
 * request), and the whole list as CSV to take to their own email tool. The list itself (name, status,
 * allowed sites, deleting it with everyone on it) goes through /api/forms like a form.
 *
 * There's deliberately no public way to remove an address: it would let anyone remove anyone, and say
 * whether they were on the list. Removal requests reach the owner, who removes people here.
 */
export const subscriberRoutes = createRouter();

async function loadOwnedList(db: Db, userId: string, listId: string): Promise<FormRow> {
  const list = await loadOwnedForm(db, userId, listId).catch(() => null);
  if (!list || list.kind !== "list") throw notFound("List");
  return list;
}

const pageQuery = z.object({
  /** The position to continue below: pages run newest first. */
  cursor: z.coerce.number().int().positive().optional(),
  q: z.string().trim().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

/** People on the list, newest first, optionally only those whose address contains `q`. */
subscriberRoutes.get("/:listId/subscribers", async (c) => {
  const query = pageQuery.safeParse(c.req.query());
  if (!query.success) throw new ApiError(422, "validation_failed", query.error.issues[0]?.message ?? "Invalid query.");
  const { cursor, q, limit } = query.data;
  const db = getDb(c.env);
  const list = await loadOwnedList(db, c.get("user").id, c.req.param("listId"));

  const rows = await db
    .select()
    .from(subscribers)
    .where(
      and(
        eq(subscribers.listId, list.id),
        cursor ? lt(subscribers.position, cursor) : undefined,
        // Whatever its case, so "Ana" finds ana@… too. Not LIKE: D1 refuses a pattern over 50 bytes.
        q ? sql`instr(lower(${subscribers.email}), lower(${q})) > 0` : undefined,
      ),
    )
    .orderBy(desc(subscribers.position))
    .limit(limit + 1)
    .all();
  const more = rows.length > limit;
  const page = more ? rows.slice(0, limit) : rows;
  const body: Page<SubscriberDto> & { total: number } = {
    data: page.map(toSubscriberDto),
    nextCursor: more ? String(page.at(-1)!.position) : null,
    total: list.subscriberCount,
  };
  return c.json(body);
});

/** Removes one person and keeps the list's count in step, in one batch. */
async function removeWhere(db: Db, listId: string, match: ReturnType<typeof eq>): Promise<number> {
  const where = and(eq(subscribers.listId, listId), match);
  const [, deleted] = await db.batch([
    db
      .update(forms)
      .set({ subscriberCount: sql`max(${forms.subscriberCount} - (SELECT count(*) FROM ${subscribers} WHERE ${where}), 0)` })
      .where(eq(forms.id, listId)),
    db.delete(subscribers).where(where).returning({ id: subscribers.id }),
  ]);
  return deleted.length;
}

subscriberRoutes.delete("/:listId/subscribers/:subscriberId", async (c) => {
  const db = getDb(c.env);
  const list = await loadOwnedList(db, c.get("user").id, c.req.param("listId"));
  if (!(await removeWhere(db, list.id, eq(subscribers.id, c.req.param("subscriberId"))))) throw notFound("Subscriber");
  return c.body(null, 204);
});

/**
 * Removes whoever signed up with this address, however they spelled it (a +tag, Gmail's dots): the same
 * inbox the list counts as one person. Answers `{ removed: 0 }` when nobody was on the list with it.
 */
subscriberRoutes.post("/:listId/remove", async (c) => {
  const { email } = await readJson(c.req.raw, z.object({ email: z.string().trim().max(254) }));
  if (!isEmail(email)) throw new ApiError(422, "validation_failed", "email: Enter a valid email address.");
  const db = getDb(c.env);
  const list = await loadOwnedList(db, c.get("user").id, c.req.param("listId"));
  const removed = await removeWhere(db, list.id, eq(subscribers.inbox, inboxKey(email)));
  return c.json({ data: { removed } });
});

/** The whole list as CSV, oldest first. A list is capped at limits.subscribersPerList, so one response holds it. */
subscriberRoutes.get("/:listId/export", async (c) => {
  const db = getDb(c.env);
  const list = await loadOwnedList(db, c.get("user").id, c.req.param("listId"));
  const rows = await db.select().from(subscribers).where(eq(subscribers.listId, list.id)).orderBy(subscribers.position).all();
  const filename = `${list.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "list"}-${dayKey(Date.now())}.csv`;
  return c.body(subscribersToCsv(rows.map(toSubscriberDto)), 200, {
    "content-type": "text/csv; charset=utf-8",
    "content-disposition": `attachment; filename="${filename}"`,
  });
});
