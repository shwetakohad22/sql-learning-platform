// Answer checker — pure TypeScript, React nahi. SQL chalane ke liye sirf `Executor` chahiye.
import type { CheckResult, Executor, ExerciseInstance, QueryResult, TablePreview } from "../types";
import { compareResults, type Comparison } from "./compare";
import { explainError } from "./errors";

export const MAX_ROWS = 1000; // user ko ek baar mein itni hi rows dikhate hain
const TIMEOUT = "3s";

type Ok = Extract<QueryResult, { ok: true }>;
type Fail = Extract<QueryResult, { ok: false }>;

const preview = (r: Ok): TablePreview => ({ columns: r.columns, rows: r.rows.slice(0, MAX_ROWS) });
const isBlank = (sql: string) => sql.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim() === "";

// ---------- Sandbox: har attempt ek fresh schema mein ----------
let sandboxCounter = 0;
let queue: Promise<unknown> = Promise.resolve(); // ek waqt mein ek hi check (search_path share hota hai)

async function withSandbox<T>(ex: Executor, setupSql: string, fn: () => Promise<T>): Promise<T> {
  const name = `attempt_${sandboxCounter++}`;
  try {
    const setup = await ex.exec(
      `ROLLBACK; DROP SCHEMA IF EXISTS ${name} CASCADE; CREATE SCHEMA ${name}; ` +
        `SET search_path TO ${name}; SET statement_timeout = '${TIMEOUT}'; ${setupSql}`,
    );
    if (!setup.ok) throw new Error(`Exercise setup fail hua: ${setup.error}`);
    return await fn();
  } finally {
    // Kuch bhi ho jaye (error, BEGIN adhoora), schema hamesha saaf
    await ex.exec(
      `ROLLBACK; RESET search_path; RESET statement_timeout; RESET enable_seqscan; DROP SCHEMA IF EXISTS ${name} CASCADE;`,
    );
  }
}

// ---------- Result builders ----------
const correct = (note: string): CheckResult => ({ correct: true, verdict: "correct", feedback: [note] });
const wrong = (feedback: string[], extra: Partial<CheckResult> = {}): CheckResult => ({
  correct: false, verdict: "wrong", feedback, ...extra,
});
const sqlError = (f: Fail): CheckResult => ({
  correct: false, verdict: "error", feedback: ["❌ Tumhari query chalte waqt error aaya.", explainError(f.code, f.error)],
});

function mismatch(c: Comparison, hidden: boolean, exp: Ok, act: Ok): CheckResult {
  const lines: string[] = [];
  if (hidden) {
    lines.push(
      "🕵️ Tumhara answer dikhne wale data pe chala, par doosre hidden data pe galat nikla. " +
        "Shayad answer hardcode kiya hai, ya condition adhoori hai. Poora logic likho, values nahi.",
    );
  }
  if (c.reason === "columns") {
    lines.push(`Columns ki ginti alag hai: tumhare ${act.columns.length}, expected ${exp.columns.length}.`);
  } else if (c.reason === "order") {
    lines.push("Rows sahi hain, par order galat hai — ORDER BY (aur DESC/ASC) check karo.");
  } else {
    lines.push(`Rows match nahi hui: ${c.missing} expected row(s) nahi mili, ${c.extra} extra row(s) aayi.`);
  }
  return {
    correct: false,
    verdict: hidden ? "hardcoded" : "wrong",
    feedback: lines,
    expected: preview(exp),
    actual: preview(act),
  };
}

// ---------- QUERY ----------
async function checkQuery(ex: Executor, inst: ExerciseInstance, sql: string): Promise<CheckResult> {
  for (let i = 0; i < inst.setupSqls.length; i++) {
    const { ref, mine } = await withSandbox(ex, inst.setupSqls[i], async () => {
      const ref = await ex.exec(inst.referenceSql); // pehle reference, taaki learner ka DML usse na bigaade
      const mine = await ex.exec(sql);
      return { ref, mine };
    });
    if (!mine.ok) return sqlError(mine);
    if (!ref.ok) throw new Error(`Reference SQL fail hui: ${ref.error}`);
    const cmp = compareResults(ref, mine, inst.ordered);
    if (!cmp.equal) return mismatch(cmp, i > 0, ref, mine);
  }
  return correct(`Bilkul sahi! ✅ Tumhara answer ${inst.setupSqls.length} alag datasets pe match hua.`);
}

// ---------- DML: final table state compare ----------
async function runAndSnapshot(ex: Executor, setup: string, sql: string, tables: string[]) {
  return withSandbox(ex, setup, async () => {
    const r = await ex.exec(sql);
    if (!r.ok) return { fail: r };
    const snaps: Ok[] = [];
    for (const t of tables) {
      const s = await ex.exec(`SELECT * FROM ${t}`);
      if (!s.ok) return { fail: s };
      snaps.push(s);
    }
    return { snaps };
  });
}

async function checkDml(ex: Executor, inst: ExerciseInstance, sql: string): Promise<CheckResult> {
  for (let i = 0; i < inst.setupSqls.length; i++) {
    const ref = await runAndSnapshot(ex, inst.setupSqls[i], inst.referenceSql, inst.compareTables);
    if (ref.fail) throw new Error(`Reference SQL fail hui: ${ref.fail.error}`);
    const mine = await runAndSnapshot(ex, inst.setupSqls[i], sql, inst.compareTables);
    if (mine.fail) return sqlError(mine.fail as Fail);
    for (let t = 0; t < inst.compareTables.length; t++) {
      const cmp = compareResults(ref.snaps![t], mine.snaps![t], false);
      if (!cmp.equal) {
        const res = mismatch(cmp, i > 0, ref.snaps![t], mine.snaps![t]);
        res.feedback.unshift(`Table \`${inst.compareTables[t]}\` ki final state expected se alag hai.`);
        return res;
      }
    }
  }
  return correct("Bilkul sahi! ✅ Table ki final state expected jaisi hai (3 datasets pe).");
}

// ---------- DDL: schema + hidden test inserts ----------
async function checkDdl(ex: Executor, inst: ExerciseInstance, sql: string): Promise<CheckResult> {
  const spec = inst.ddl;
  if (!spec) throw new Error("DDL exercise mein ddl spec nahi hai");
  return withSandbox(ex, inst.setupSqls[0], async () => {
    const run = await ex.exec(sql);
    if (!run.ok) return sqlError(run);

    const cols = await ex.exec(
      `SELECT column_name, data_type, is_nullable FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = '${spec.table}'`,
    );
    if (!cols.ok) throw new Error(cols.error);
    if (cols.rows.length === 0) return wrong([`Table \`${spec.table}\` nahi bani. Naam sahi likha hai?`]);

    const problems: string[] = [];
    const have = new Map(cols.rows.map((r) => [String(r.column_name), r]));
    for (const c of spec.columns) {
      const h = have.get(c.name);
      if (!h) problems.push(`Column \`${c.name}\` missing hai.`);
      else {
        if (h.data_type !== c.type) problems.push(`Column \`${c.name}\` ka type ${h.data_type} hai, expected ${c.type}.`);
        if (c.nullable !== undefined && (h.is_nullable === "YES") !== c.nullable) {
          problems.push(`Column \`${c.name}\` ${c.nullable ? "NULL allow karna chahiye" : "NOT NULL hona chahiye"}.`);
        }
      }
    }
    for (const name of have.keys()) {
      if (!spec.columns.some((c) => c.name === name)) problems.push(`Extra column \`${name}\` hai jo maanga nahi tha.`);
    }

    if (spec.primaryKey) {
      const pk = await ex.exec(
        `SELECT string_agg(k.column_name, ',' ORDER BY k.ordinal_position) AS cols
         FROM information_schema.table_constraints c
         JOIN information_schema.key_column_usage k
           ON k.constraint_name = c.constraint_name AND k.table_schema = c.table_schema AND k.table_name = c.table_name
         WHERE c.constraint_type = 'PRIMARY KEY' AND c.table_schema = current_schema() AND c.table_name = '${spec.table}'`,
      );
      if (!pk.ok) throw new Error(pk.error);
      if ((pk.rows[0]?.cols ?? null) !== spec.primaryKey.join(",")) {
        problems.push(`PRIMARY KEY (${spec.primaryKey.join(", ")}) nahi lagi.`);
      }
    }
    if (problems.length) return wrong(problems);

    // Hidden inserts: constraints sach mein kaam karte hain ya nahi
    for (const t of spec.tests ?? []) {
      const r = await ex.exec(t.sql);
      if (t.shouldFail && r.ok) return wrong([`Ye insert fail hona chahiye tha, par ho gaya: ${t.sql}`, "Constraint (NOT NULL / PRIMARY KEY / UNIQUE) check karo."]);
      if (!t.shouldFail && !r.ok) return wrong([`Ye insert chalna chahiye tha: ${t.sql}`, explainError(r.code, r.error)]);
    }
    return correct("Bilkul sahi! ✅ Schema aur constraints dono theek hain.");
  });
}

// ---------- INDEX: index hai + plan use karta hai ----------
const LIST_INDEXES = (table: string) =>
  `SELECT i.relname AS name, string_agg(a.attname::text, ',' ORDER BY k.ord) AS cols
   FROM pg_index x
   JOIN pg_class i ON i.oid = x.indexrelid
   JOIN pg_class t ON t.oid = x.indrelid
   JOIN pg_namespace n ON n.oid = t.relnamespace
   CROSS JOIN LATERAL unnest(x.indkey) WITH ORDINALITY AS k(attnum, ord)
   JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
   WHERE n.nspname = current_schema() AND t.relname = '${table}'
   GROUP BY i.relname`;

async function checkIndex(ex: Executor, inst: ExerciseInstance, sql: string): Promise<CheckResult> {
  const spec = inst.index;
  if (!spec) throw new Error("INDEX exercise mein index spec nahi hai");
  return withSandbox(ex, inst.setupSqls[0], async () => {
    const before = await ex.exec(LIST_INDEXES(spec.table));
    if (!before.ok) throw new Error(before.error);
    const old = new Set(before.rows.map((r) => String(r.name)));

    const run = await ex.exec(sql);
    if (!run.ok) return sqlError(run);

    const after = await ex.exec(LIST_INDEXES(spec.table));
    if (!after.ok) throw new Error(after.error);
    const want = spec.columns.join(",");
    const fresh = after.rows.filter((r) => !old.has(String(r.name)));
    if (fresh.length === 0) return wrong([`\`${spec.table}\` par koi naya index nahi bana. CREATE INDEX likhna hai.`]);
    const match = fresh.find((r) => r.cols === want || String(r.cols).startsWith(want + ","));
    if (!match) {
      return wrong([`Index bana, par sahi column(s) par nahi. Expected: (${spec.columns.join(", ")}).`]);
    }

    // seqscan band karke dekhte hain ki planner naya index use kar sakta hai ya nahi
    const plan = await ex.exec(`SET enable_seqscan = off; EXPLAIN ${spec.explainSql}`);
    if (!plan.ok) throw new Error(plan.error);
    const text = plan.rows.map((r) => Object.values(r).join(" ")).join("\n");
    if (!text.includes(String(match.name))) {
      return wrong(["Index maujood hai, par query ka plan usse use nahi kar raha.", `Plan:\n${text}`]);
    }
    return correct(`Bilkul sahi! ✅ Index \`${match.name}\` bana hai aur query plan usse use karta hai.`);
  });
}

// ---------- Entry point ----------
export async function checkAnswer(ex: Executor, inst: ExerciseInstance, learnerSql: string): Promise<CheckResult> {
  if (isBlank(learnerSql)) return wrong(["Pehle apna SQL likho, phir check karo. ✍️"]);
  const job = queue.then(async (): Promise<CheckResult> => {
    try {
      switch (inst.kind) {
        case "query": return await checkQuery(ex, inst, learnerSql);
        case "dml": return await checkDml(ex, inst, learnerSql);
        case "ddl": return await checkDdl(ex, inst, learnerSql);
        case "index": return await checkIndex(ex, inst, learnerSql);
      }
    } catch (e) {
      return { correct: false, verdict: "internal", feedback: [`Checker mein gadbad: ${e instanceof Error ? e.message : String(e)}`] };
    }
  });
  queue = job.catch(() => undefined);
  return job;
}
