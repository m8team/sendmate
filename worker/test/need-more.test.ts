import type { AdminGrowthDto, AdminNeedMoreDto } from "@sendm8/shared";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { usageDaily } from "../src/db/schema";
import { countNeedMoreOpen, NEED_MORE_SCOPE, needMoreRows, needMoreTotals, saveNeedMoreAnswer } from "../src/lib/need-more";
import { api, createUser, db, signIn } from "./helpers";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 27, 12);
const rows = () => db().select().from(usageDaily).where(eq(usageDaily.scope, NEED_MORE_SCOPE)).all();
const totals = async (): Promise<AdminNeedMoreDto> => needMoreTotals((await needMoreRows(env.DB).all<{ key: string }>()).results);
const open = (headers: Record<string, string>) => api("/need-more/open", { method: "POST", headers });
const answer = (headers: Record<string, string>, body: unknown) => api<{ error?: { code: string } }>("/need-more/answer", { method: "PUT", body, headers });

beforeEach(async () => {
  await db().delete(usageDaily).where(eq(usageDaily.scope, NEED_MORE_SCOPE));
});

describe('"Need more?"', () => {
  it("counts an account once a day, however often it opens the question", async () => {
    const { headers } = await signIn();
    for (let i = 0; i < 3; i++) expect((await open(headers)).status).toBe(204);
    expect((await rows()).map((r) => r.emails)).toEqual([1]);

    await countNeedMoreOpen(env.DB, "someone", NOW);
    await countNeedMoreOpen(env.DB, "someone", NOW + 60_000);
    await countNeedMoreOpen(env.DB, "someone", NOW + DAY);
    expect(await rows()).toHaveLength(3);
    // Two accounts, though one came back another day.
    expect((await totals()).opened).toBe(2);
  });

  it("keeps an account's latest answer only, also from another day", async () => {
    const { headers } = await signIn();
    expect((await answer(headers, { wants: ["auto_reply"], pay: null })).status).toBe(204);
    expect((await answer(headers, { wants: ["auto_reply", "auto_reply", "higher_limits"], pay: "yes" })).status).toBe(204);
    expect((await rows()).map((r) => r.scopeId.split("|")[0]).sort()).toEqual(["pay:yes", "want:auto_reply", "want:higher_limits"]);

    await saveNeedMoreAnswer(env.DB, "someone", { wants: ["no_branding"], pay: "yes" }, NOW - 3 * DAY);
    await saveNeedMoreAnswer(env.DB, "someone", { wants: ["auto_reply"], pay: "no" }, NOW);
    expect(await totals()).toEqual({
      opened: 0,
      answered: 2,
      pay: { yes: 1, maybe: 0, no: 1 },
      wants: [
        { want: "auto_reply", accounts: 2, yes: 1, maybe: 0, no: 1 },
        { want: "no_branding", accounts: 0, yes: 0, maybe: 0, no: 0 },
        { want: "higher_limits", accounts: 1, yes: 1, maybe: 0, no: 0 },
      ],
    });

    // Untapping everything takes the answer back.
    await saveNeedMoreAnswer(env.DB, "someone", { wants: [], pay: null }, NOW);
    expect((await totals()).answered).toBe(1);
  });

  it("refuses anything but the choices offered", async () => {
    const { headers } = await signIn();
    for (const body of [{ wants: ["a_pony"], pay: null }, { wants: [], pay: "$50" }, { wants: "auto_reply", pay: null }, { wants: [] }, { wants: [], pay: "yes", note: "free text" }, { wants: Array(4).fill("auto_reply"), pay: null }])
      expect((await answer(headers, body)).status, JSON.stringify(body)).toBe(422);
    expect(await rows()).toEqual([]);
  });

  it("refuses someone signed out, and another site", async () => {
    const origin = "https://sendm8.test";
    expect((await open({ origin })).status).toBe(401);
    expect((await answer({ origin }, { wants: ["auto_reply"], pay: "yes" })).status).toBe(401);
    const { headers } = await signIn();
    expect((await open({ ...headers, origin: "https://evil.example" })).status).toBe(403);
    expect(await rows()).toEqual([]);
  });

  it("is rate limited per account", async () => {
    const { headers } = await signIn();
    const statuses: number[] = [];
    for (let i = 0; i < 25; i++) statuses.push((await open(headers)).status);
    expect(statuses[0]).toBe(204);
    expect(statuses.at(-1)).toBe(429);
    // Someone else isn't held up by it.
    expect((await open((await signIn()).headers)).status).toBe(204);
  });

  it("shows admins the totals", async () => {
    const boss = await createUser({ email: "boss@sendm8.test" });
    await saveNeedMoreAnswer(env.DB, "someone", { wants: ["auto_reply"], pay: "maybe" });
    const { body } = await api<{ data: AdminGrowthDto }>("/admin/growth", { headers: (await signIn(boss.id)).headers });
    expect(body.data.needMore).toMatchObject({ answered: 1, pay: { yes: 0, maybe: 1, no: 0 } });
  });
});
