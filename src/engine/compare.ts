import type { TablePreview } from "../types";

export const FLOAT_TOLERANCE = 0.01;

const NUMERIC_RE = /^-?\d+(\.\d+)?$/;

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return v;
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "string" && NUMERIC_RE.test(v)) return Number(v); // PGlite numeric ko string deta hai
  return null;
}

/** Do cell values barabar hain? NULL = NULL, numbers mein 0.01 tolerance. */
export function valuesEqual(a: unknown, b: unknown): boolean {
  if (a == null || b == null) return a == null && b == null;
  const na = toNumber(a);
  const nb = toNumber(b);
  if (na !== null && nb !== null) return Math.abs(na - nb) <= FLOAT_TOLERANCE + 1e-9;
  if (a instanceof Date || b instanceof Date) return String(a instanceof Date ? a.toISOString() : a) === String(b instanceof Date ? b.toISOString() : b);
  if (typeof a === "object" || typeof b === "object") return JSON.stringify(a) === JSON.stringify(b);
  return String(a) === String(b);
}

type Cells = unknown[];

const toCells = (t: TablePreview): Cells[] => t.rows.map((r) => t.columns.map((c) => r[c]));
const rowsEqual = (a: Cells, b: Cells) => a.length === b.length && a.every((v, i) => valuesEqual(v, b[i]));

export interface Comparison {
  equal: boolean;
  reason?: "columns" | "rows" | "order";
  missing: number; // expected mein thi, actual mein nahi
  extra: number; // actual mein hai, expected mein nahi
}

/**
 * Expected vs actual. Columns ki ginti; phir rows multiset ki tarah (order nahi dekhte);
 * ordered=true ho to order bhi. Column ke naam nahi dekhte (alias chalega).
 */
export function compareResults(expected: TablePreview, actual: TablePreview, ordered: boolean): Comparison {
  if (expected.columns.length !== actual.columns.length) {
    return { equal: false, reason: "columns", missing: 0, extra: 0 };
  }
  const exp = toCells(expected);
  const act = toCells(actual);
  const used = new Array<boolean>(act.length).fill(false);
  let missing = 0;
  for (const e of exp) {
    const j = act.findIndex((a, idx) => !used[idx] && rowsEqual(e, a));
    if (j === -1) missing++;
    else used[j] = true;
  }
  const extra = used.filter((u) => !u).length;
  if (missing > 0 || extra > 0) return { equal: false, reason: "rows", missing, extra };
  if (ordered && !exp.every((e, i) => rowsEqual(e, act[i]))) {
    return { equal: false, reason: "order", missing: 0, extra: 0 };
  }
  return { equal: true, missing: 0, extra: 0 };
}
