export type QueryResult =
  | { ok: true; columns: string[]; rows: Record<string, unknown>[]; ms: number }
  | { ok: false; error: string; code?: string }; // code = Postgres SQLSTATE, jaise "42601"

// Schema = { tableName: [col1, col2, ...] } — editor autocomplete ke liye
export type DbSchema = Record<string, string[]>;

// Main thread  →  Worker
export type WorkerRequest =
  | { id: number; type: "exec"; sql: string }
  | { id: number; type: "schema" }
  | { id: number; type: "reset" };

// Worker  →  Main thread
export type WorkerResponse =
  | { id: number; type: "exec"; result: QueryResult }
  | { id: number; type: "schema"; schema: DbSchema }
  | { id: number; type: "reset" }
  | { id: number; type: "started" }; // exec ab shuru hua (DB boot ho chuka) — timeout timer yahin se chalta hai

export * from "./exercise";
