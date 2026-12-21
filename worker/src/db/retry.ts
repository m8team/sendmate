import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Sends a D1 query again when D1 fails it with a transient error, so a brief stall on D1's side doesn't
 * answer a visitor with a 500 and lose their message (as it did at 03:00 UTC on 20 Dec 2026, for two posts).
 *
 * Only the errors Cloudflare lists as transient are retried, and a statement that may write only when the
 * error means D1 turned the request away before running any SQL: a write that did run and is sent again
 * could count a usage counter twice. Cloudflare's pages this follows:
 * - Debug D1, https://developers.cloudflare.com/d1/observability/debug-d1/ (the error list, and 7429 "DB
 *   overloaded": "Retry with exponential backoff and jitter")
 * - Retry queries, https://developers.cloudflare.com/d1/best-practices/retry-queries/ (a write may have committed
 *   when its call failed, so only retry one that's safe to repeat)
 * - Metrics and analytics, https://developers.cloudflare.com/d1/observability/metrics-analytics/ ("Requests that
 *   fail before SQL begins — for example, during a storage restart or an overload event")
 * D1 already retries a read-only query up to twice by itself, at once; these retries come after a short wait.
 */

/** D1 turned the request away before running any of it, so sending it again can't apply it twice. */
const NOT_RUN = [
  "D1 DB is overloaded. Requests queued for too long.",
  "D1 DB is overloaded. Too many requests queued.",
  "Cannot resolve D1 DB due to transient issue on remote node.",
  "Internal error while starting up D1 DB storage caused object to be reset.",
];
/** Transient too, but the statement may have run before the failure, so only a read is sent again. */
const MAYBE_RUN = [
  "Network connection lost.",
  "D1 DB reset because its code was updated.",
  "Internal error in D1 DB storage caused object to be reset.",
  "Replica disconnected from primary.",
];
// Not retried, though D1 calls some of them "overloaded": "Too many resources consumed within a 10 second
// window" is our own queries being too heavy, and the memory, CPU and storage-timeout resets come from a query
// that would only do the same again.

export const D1_RETRY = {
  /** Tries per query, the first included. */
  attempts: 3,
  /** The wait before the first retry, from this to twice it; the second waits three times as long. */
  baseWaitMs: 150,
  /** No retry starts later than this after the query's first try began: a visitor is waiting. */
  windowMs: 5_000,
  /** Retries one request or scheduled run may make across all its queries, so a flapping D1 can't triple its load. */
  perInvocation: 4,
};

export interface TransientD1Error {
  /** "not_run": turned away before any SQL ran. "maybe_run": it may have run. */
  kind: "not_run" | "maybe_run";
  reason: string;
}

/** The transient D1 failure behind an error, looking through Drizzle's "Failed query" wrapper to its causes. */
export function transientD1Error(error: unknown): TransientD1Error | null {
  let current: unknown = error;
  for (let depth = 0; current instanceof Error && depth < 4; depth++) {
    const message = current.message;
    const notRun = NOT_RUN.find((reason) => message.includes(reason));
    if (notRun) return { kind: "not_run", reason: notRun };
    const maybeRun = MAYBE_RUN.find((reason) => message.includes(reason));
    if (maybeRun) return { kind: "maybe_run", reason: maybeRun };
    current = current.cause;
  }
  return null;
}

const READ_START = /^[\s(]*(select|with|explain)\b/i;
const WRITE_WORD = /\b(insert|update|delete|replace|create|drop|alter|pragma|vacuum|reindex|analyze|attach|detach|begin|commit|rollback|savepoint|release)\b/i;

/**
 * Whether a statement only reads, by the same rule as D1's own retries: it starts as a SELECT, WITH or EXPLAIN
 * and names nothing that writes. A false "no" (a column called "release") only costs a retry.
 */
export function isReadOnly(sql: string): boolean {
  return READ_START.test(sql) && !WRITE_WORD.test(sql);
}

export interface RetryOptions {
  /** Whether `queries` more queries may be sent; a query budget (lib/query-budget.ts) says no near its cap. */
  canRetry?: (queries: number) => boolean;
  wait?: (ms: number) => Promise<void>;
}

/** Retries left in this request or scheduled run (inD1Invocation). */
const invocation = new AsyncLocalStorage<{ retriesLeft: number }>();

/** Runs a request or a scheduled run with its own allowance of D1 retries; work it hands to waitUntil shares it. */
export function inD1Invocation<T>(run: () => T): T {
  return invocation.run({ retriesLeft: D1_RETRY.perInvocation }, run);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The wait before retry `n` (1, 2…), with jitter so requests that failed together don't come back together. */
export function retryWait(n: number, random = Math.random()): number {
  return Math.round(D1_RETRY.baseWaitMs * 3 ** (n - 1) * (1 + random));
}

/** A query for a log line, as its verb and tables ("select forms"): enough to find it, and never a value. */
function describe(sqls: (string | null)[]): string {
  const one = (sql: string | null) => {
    if (!sql) return "(statement)";
    const verb = sql.trim().split(/\s/)[0]!.toLowerCase();
    // "update" only as the statement itself, not an upsert's "do update set".
    const tables = [...sql.matchAll(/\b(?:from|into|join)\s+"?(\w+)|^\s*update\s+"?(\w+)/gi)].map((m) => (m[1] ?? m[2])!);
    return [verb, ...new Set(tables)].join(" ");
  };
  return sqls.length > 1 ? `batch: ${sqls.map(one).join("; ")}` : one(sqls[0] ?? null);
}

async function withRetries<T>(send: () => Promise<T>, sqls: (string | null)[], options: RetryOptions): Promise<T> {
  // A statement we didn't prepare (null) might write.
  const read = sqls.every((sql) => sql !== null && isReadOnly(sql));
  const started = Date.now();
  let first: TransientD1Error | null = null;
  for (let attempt = 1; ; attempt++) {
    try {
      const result = await send();
      if (first) {
        // Workers Logs shows these, so whoever runs the instance can tell D1 stalled and a retry covered it.
        console.warn("D1 query succeeded on a retry", { attempts: attempt, reason: first.reason, statement: read ? "read" : "write", ms: Date.now() - started, query: describe(sqls) });
      }
      return result;
    } catch (error) {
      const transient = transientD1Error(error);
      if (!transient) throw error;
      first ??= transient;
      const wait = retryWait(attempt);
      const store = invocation.getStore();
      const refused =
        !read && transient.kind === "maybe_run"
          ? "a write that may have run"
          : attempt >= D1_RETRY.attempts
            ? "no tries left"
            : Date.now() + wait - started > D1_RETRY.windowMs
              ? "out of time"
              : store && store.retriesLeft <= 0
                ? "no retries left in this invocation"
                : options.canRetry && !options.canRetry(sqls.length)
                  ? "query budget spent"
                  : null;
      if (refused) {
        console.warn("D1 query failed and wasn't retried", { why: refused, attempts: attempt, reason: transient.reason, statement: read ? "read" : "write", ms: Date.now() - started, query: describe(sqls) });
        throw error;
      }
      if (store) store.retriesLeft--;
      await (options.wait ?? sleep)(wait);
    }
  }
}

/** The binding under a retrying one, and how it retries, so a query budget can count each try. */
const layers = new WeakMap<D1Database, { db: D1Database; options: RetryOptions }>();

/** A D1 binding that retries transient failures of its statements and batches. */
export function retryingD1(db: D1Database, options: RetryOptions = {}): D1Database {
  const statements = new WeakMap<object, { statement: D1PreparedStatement; sql: string }>();
  const wrap = (statement: D1PreparedStatement, sql: string): D1PreparedStatement => {
    const wrapped = {
      bind: (...values: unknown[]) => wrap(statement.bind(...values), sql),
      first: (column?: string) => withRetries(() => (column === undefined ? statement.first() : statement.first(column)), [sql], options),
      run: () => withRetries(() => statement.run(), [sql], options),
      all: () => withRetries(() => statement.all(), [sql], options),
      raw: (rawOptions?: { columnNames?: boolean }) => withRetries(() => statement.raw(rawOptions as { columnNames: true }), [sql], options),
    } as unknown as D1PreparedStatement;
    statements.set(wrapped, { statement, sql });
    return wrapped;
  };

  const retrying = {
    prepare: (query: string) => wrap(db.prepare(query), query),
    // A batch is one transaction: it all ran or none of it did, so it's retried as a whole.
    batch: (list: D1PreparedStatement[]) => {
      const known = list.map((s) => statements.get(s));
      return withRetries(() => db.batch(list.map((s, i) => known[i]?.statement ?? s)), known.map((k) => k?.sql ?? null), options);
    },
    // Several statements, not in one transaction: some may have run, so never retried.
    exec: (query: string) => db.exec(query),
    dump: () => db.dump(),
    withSession: (...args: Parameters<D1Database["withSession"]>) => db.withSession(...args),
  } as unknown as D1Database;
  layers.set(retrying, { db, options });
  return retrying;
}

/** The binding below a retrying one and its options, or undefined if `db` doesn't retry. */
export function retryLayer(db: D1Database): { db: D1Database; options: RetryOptions } | undefined {
  return layers.get(db);
}

const retryingEnvs = new WeakMap<object, object>();

/**
 * The env with a retrying DB. The same object each time for the same env, which lives as long as the isolate,
 * so whatever is cached per env (Better Auth) stays cached, and a value written to it (APP_URL, lib/app-url.ts)
 * lands on the env itself.
 */
export function withD1Retry<E extends Pick<Env, "DB">>(env: E): E {
  if (layers.has(env.DB)) return env;
  let wrapped = retryingEnvs.get(env) as E | undefined;
  if (!wrapped) {
    const DB = retryingD1(env.DB);
    wrapped = new Proxy(env, { get: (target, prop) => (prop === "DB" ? DB : Reflect.get(target, prop)) });
    retryingEnvs.set(env, wrapped);
  }
  return wrapped;
}

/** The env with a DB that doesn't retry. */
export function withoutD1Retry<E extends Pick<Env, "DB">>(env: E): E {
  const layer = layers.get(env.DB);
  return layer ? { ...env, DB: layer.db } : env;
}
