// Ye file Web Worker mein chalti hai — React ya DOM yahan nahi hai.
// PGlite yahan rehta hai, isliye heavy query se UI freeze nahi hoti.
import { PGlite } from "@electric-sql/pglite";
import type { DbSchema, QueryResult, WorkerRequest, WorkerResponse } from "../types";

let db: PGlite | null = null;
const getDb = () => (db ??= new PGlite());

async function exec(sql: string): Promise<QueryResult> {
  const start = performance.now();
  try {
    const results = await getDb().exec(sql); // multi-statement; aakhri ka result
    const last = results.at(-1);
    return {
      ok: true,
      columns: last?.fields.map((f) => f.name) ?? [],
      rows: (last?.rows ?? []) as Record<string, unknown>[],
      ms: performance.now() - start,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function readSchema(): Promise<DbSchema> {
  const res = await getDb().query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name FROM information_schema.columns
     WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`,
  );
  const schema: DbSchema = {};
  for (const r of res.rows) (schema[r.table_name] ??= []).push(r.column_name);
  return schema;
}

const reply = (msg: WorkerResponse) => self.postMessage(msg);

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  if (req.type === "exec") {
    reply({ id: req.id, type: "exec", result: await exec(req.sql) });
  } else if (req.type === "schema") {
    reply({ id: req.id, type: "schema", schema: await readSchema() });
  } else {
    await db?.close();
    db = null;
    reply({ id: req.id, type: "reset" });
  }
};
