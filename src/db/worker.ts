// Ye file Web Worker mein chalti hai — React ya DOM yahan nahi hai.
// PGlite yahan rehta hai, isliye heavy query se UI freeze nahi hoti.
import { PGlite } from "@electric-sql/pglite";
import type { DbSchema, WorkerRequest, WorkerResponse } from "../types";
import { execToResult } from "./exec";

let db: PGlite | null = null;
const getDb = () => (db ??= new PGlite());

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
    await getDb().waitReady; // boot ka time timeout mein nahi ginte
    reply({ id: req.id, type: "started" });
    reply({ id: req.id, type: "exec", result: await execToResult(getDb(), req.sql) });
  } else if (req.type === "schema") {
    reply({ id: req.id, type: "schema", schema: await readSchema() });
  } else {
    await db?.close();
    db = null;
    reply({ id: req.id, type: "reset" });
  }
};
