// Main-thread client: Worker ko message bhejta hai, Promise wapas deta hai.
import type { DbSchema, QueryResult, WorkerRequest, WorkerResponse } from "../types";

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (res: WorkerResponse) => void>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      pending.get(e.data.id)?.(e.data);
      pending.delete(e.data.id);
    };
  }
  return worker;
}

// Distributive Omit: union ke har variant se "id" hatata hai
type NoId<T> = T extends unknown ? Omit<T, "id"> : never;

function call<T extends WorkerResponse["type"]>(
  req: NoId<WorkerRequest>,
): Promise<Extract<WorkerResponse, { type: T }>> {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve as (res: WorkerResponse) => void);
    getWorker().postMessage({ ...req, id });
  });
}

export async function runSql(sql: string): Promise<QueryResult> {
  return (await call<"exec">({ type: "exec", sql })).result;
}

export async function getSchema(): Promise<DbSchema> {
  return (await call<"schema">({ type: "schema" })).schema;
}

export async function resetDb(): Promise<void> {
  await call<"reset">({ type: "reset" });
}
