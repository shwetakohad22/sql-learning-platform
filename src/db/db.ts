// Main-thread client: Worker ko message bhejta hai, Promise wapas deta hai.
// Safety: PGlite (WASM) mein statement_timeout kaam nahi karta, isliye timeout yahan enforce hota hai —
// query 3s se zyada chale to worker terminate, fresh DB, aur error code 57014.
import type { DbSchema, QueryResult, WorkerRequest, WorkerResponse } from "../types";

export const QUERY_TIMEOUT_MS = 3000;

interface Pending {
  resolve: (res: WorkerResponse) => void;
  onTimeout: () => WorkerResponse; // timeout hone par is request ka jawab
  timer?: ReturnType<typeof setTimeout>;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();
let restartHook: (() => Promise<void>) | null = null;

/** Worker restart ke baad (naya khaali DB) ye function seed data wapas daalta hai. */
export function setRestartHook(fn: () => Promise<void>) {
  restartHook = fn;
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      if (e.data.type === "started") {
        p.timer = setTimeout(() => void killWorker(), QUERY_TIMEOUT_MS);
        return;
      }
      clearTimeout(p.timer);
      pending.delete(e.data.id);
      p.resolve(e.data);
    };
  }
  return worker;
}

async function killWorker() {
  worker?.terminate();
  worker = null;
  const victims = [...pending.entries()];
  pending.clear();
  for (const [, p] of victims) clearTimeout(p.timer);
  await restartHook?.(); // naya worker + seed data
  for (const [, p] of victims) p.resolve(p.onTimeout());
}

const TIMEOUT_RESULT: QueryResult = {
  ok: false,
  code: "57014",
  error: "canceling statement due to statement timeout",
};

type NoId<T> = T extends unknown ? Omit<T, "id"> : never;

function call<T extends Exclude<WorkerResponse["type"], "started">>(
  req: NoId<WorkerRequest>,
  onTimeout: WorkerResponse,
): Promise<Extract<WorkerResponse, { type: T }>> {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, {
      resolve: resolve as (res: WorkerResponse) => void,
      onTimeout: () => ({ ...onTimeout, id }) as WorkerResponse,
    });
    getWorker().postMessage({ ...req, id });
  });
}

export async function runSql(sql: string): Promise<QueryResult> {
  return (await call<"exec">({ type: "exec", sql }, { id: 0, type: "exec", result: TIMEOUT_RESULT })).result;
}

export async function getSchema(): Promise<DbSchema> {
  return (await call<"schema">({ type: "schema" }, { id: 0, type: "schema", schema: {} })).schema;
}

export async function resetDb(): Promise<void> {
  await call<"reset">({ type: "reset" }, { id: 0, type: "reset" });
}
