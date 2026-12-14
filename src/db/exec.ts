// PGlite ko QueryResult mein badalne wala helper — worker aur tests dono yahi use karte hain.
import type { PGlite } from "@electric-sql/pglite";
import type { QueryResult } from "../types";

export const STATEMENT_TIMEOUT = "3s";

export async function execToResult(db: PGlite, sql: string): Promise<QueryResult> {
  try {
    await db.exec(`SET statement_timeout = '${STATEMENT_TIMEOUT}'`); // safety: lambi query 3s mein kat jaati hai
    const start = performance.now();
    const results = await db.exec(sql); // multi-statement; aakhri ka result
    const last = results.at(-1);
    return {
      ok: true,
      columns: last?.fields.map((f) => f.name) ?? [],
      rows: (last?.rows ?? []) as Record<string, unknown>[],
      ms: performance.now() - start,
    };
  } catch (e) {
    const code = (e as { code?: unknown } | null)?.code;
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
      code: typeof code === "string" ? code : undefined,
    };
  }
}
