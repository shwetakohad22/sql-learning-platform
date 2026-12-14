import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execToResult } from "../db/exec";
import { THEME_LIST } from "../content/themes";
import { ALL_TEMPLATES } from "../content/templates/level1";
import type { Executor, ExerciseInstance, ExerciseTemplate } from "../types";
import { checkAnswer } from "./checker";
import { instantiate } from "./exercise";

let db: PGlite;
let ex: Executor;
beforeAll(async () => {
  db = new PGlite();
  ex = { exec: (sql) => execToResult(db, sql) };
});
afterAll(async () => db.close());

const tpl = (id: string): ExerciseTemplate => ALL_TEMPLATES.find((t) => t.id === id)!;
const make = (id: string, seed = 11, theme = "school" as const) => instantiate(tpl(id), seed, theme);

describe("reference aur alternative hamesha sahi maane jaate hain", () => {
  for (const t of ALL_TEMPLATES) {
    it(t.id, async () => {
      for (const [i, th] of THEME_LIST.entries()) {
        const inst = instantiate(t, 100 + i, th.id);
        expect((await checkAnswer(ex, inst, inst.referenceSql)).verdict, `${th.id} reference`).toBe("correct");
        if (inst.alternativeSql) {
          expect((await checkAnswer(ex, inst, inst.alternativeSql)).verdict, `${th.id} alternative`).toBe("correct");
        }
      }
    });
  }
});

describe("QUERY tasks", () => {
  it("galat rows => wrong + diff", async () => {
    const inst = make("where-num-gt");
    const bad = inst.referenceSql.replace(">", "<");
    const r = await checkAnswer(ex, inst, bad);
    expect(r.verdict).toBe("wrong");
    expect(r.expected && r.actual).toBeTruthy();
  });
  it("galat columns ki ginti", async () => {
    const inst = make("select-two-cols");
    const r = await checkAnswer(ex, inst, "SELECT name FROM students");
    expect(r.verdict).toBe("wrong");
    expect(r.feedback.join(" ")).toMatch(/Columns ki ginti/);
  });
  it("alias alag ho to chalta hai", async () => {
    const inst = make("select-two-cols");
    expect((await checkAnswer(ex, inst, "SELECT name AS a, city AS b FROM students")).correct).toBe(true);
  });
  it("order matter karta hai jab task ordered ho", async () => {
    const inst = make("order-top-k");
    const r = await checkAnswer(ex, inst, inst.referenceSql.replace("DESC", "ASC"));
    expect(r.correct).toBe(false);
    const noOrder = await checkAnswer(ex, inst, inst.referenceSql.replace(/ORDER BY.*LIMIT/, "LIMIT"));
    expect(noOrder.correct).toBe(false);
  });
  it("NULL: '= NULL' galat, IS NULL sahi", async () => {
    const inst = make("null-is-null");
    expect((await checkAnswer(ex, inst, "SELECT name FROM students WHERE email = NULL")).correct).toBe(false);
    expect((await checkAnswer(ex, inst, "SELECT name FROM students WHERE email IS NULL")).correct).toBe(true);
  });
  it("hardcoded answer hidden dataset pe pakda jata hai", async () => {
    const inst = make("where-num-gt", 5);
    // visible data pe reference chalake uske rows ko VALUES mein hardcode karte hain
    await db.exec(inst.setupSqls[0]);
    const names = (await db.query<{ name: string }>(inst.referenceSql)).rows.map((r) => `('${r.name}')`);
    await db.exec("DROP TABLE exam_results; DROP TABLE students");
    expect(names.length).toBeGreaterThan(0);
    const r = await checkAnswer(ex, inst, `SELECT * FROM (VALUES ${names.join(",")}) AS v(name)`);
    expect(r.verdict).toBe("hardcoded");
  });
  it("syntax error => friendly Hinglish message", async () => {
    const r = await checkAnswer(ex, make("select-two-cols"), "SELEC name FROM students");
    expect(r.verdict).toBe("error");
    expect(r.feedback.join(" ")).toMatch(/Syntax error/);
  });
  it("undefined table => friendly message", async () => {
    const r = await checkAnswer(ex, make("select-two-cols"), "SELECT * FROM nope");
    expect(r.feedback.join(" ")).toMatch(/table nahi mili/);
  });
  it("khaali answer", async () => {
    const r = await checkAnswer(ex, make("select-two-cols"), "  -- kuch nahi\n");
    expect(r.verdict).toBe("wrong");
  });
  it("timeout (57014) => friendly message", async () => {
    // Asli 3s timeout browser mein db.ts enforce karta hai (PGlite mein statement_timeout nahi chalta).
    // Yahan hum bas wo executor simulate karte hain jo timeout error lautata hai.
    const slow: Executor = {
      exec: async (sql) =>
        sql.includes("pg_sleep")
          ? { ok: false, code: "57014", error: "canceling statement due to statement timeout" }
          : ex.exec(sql),
    };
    const r = await checkAnswer(slow, make("select-two-cols"), "SELECT pg_sleep(10)");
    expect(r.verdict).toBe("error");
    expect(r.feedback.join(" ")).toMatch(/3 second/);
  });
  it("preview 1000 rows se zyada nahi", async () => {
    const r = await checkAnswer(ex, make("select-two-cols"), "SELECT generate_series(1,5000), 'x'");
    expect(r.verdict).toBe("wrong");
    expect(r.actual!.rows.length).toBe(1000);
  });
});

describe("DML tasks", () => {
  it("WHERE bhool gaye => wrong", async () => {
    const inst = make("dml-update-bump");
    const r = await checkAnswer(ex, inst, `UPDATE students SET marks = marks + 5`);
    expect(r.correct).toBe(false);
  });
  it("sahi UPDATE (alag tarike se) => correct", async () => {
    const inst = make("dml-update-bump", 21);
    const sql = inst.referenceSql.replace("+ ", "+ 0 + ");
    expect((await checkAnswer(ex, inst, sql)).correct).toBe(true);
  });
});

describe("DDL tasks", () => {
  const inst: ExerciseInstance = instantiate(tpl("ddl-create-table"), 3);
  const t = inst.ddl!.table;
  it("PRIMARY KEY bhoole => wrong", async () => {
    const r = await checkAnswer(ex, inst, `CREATE TABLE ${t} (id integer, title text NOT NULL, price integer)`);
    expect(r.correct).toBe(false);
    expect(r.feedback.join(" ")).toMatch(/PRIMARY KEY/);
  });
  it("NOT NULL bhoole => wrong", async () => {
    const r = await checkAnswer(ex, inst, `CREATE TABLE ${t} (id integer PRIMARY KEY, title text, price integer)`);
    expect(r.correct).toBe(false);
  });
  it("galat type => wrong", async () => {
    const r = await checkAnswer(ex, inst, `CREATE TABLE ${t} (id integer PRIMARY KEY, title text NOT NULL, price text)`);
    expect(r.feedback.join(" ")).toMatch(/type/);
  });
  it("table nahi bani => wrong", async () => {
    expect((await checkAnswer(ex, inst, "SELECT 1")).correct).toBe(false);
  });
  it("sahi (UNIQUE NOT NULL + PK alag tarike se) => correct", async () => {
    const r = await checkAnswer(ex, inst, `CREATE TABLE ${t} (id int, title text NOT NULL, price int, CONSTRAINT pk PRIMARY KEY (id))`);
    expect(r.correct).toBe(true);
  });
});

describe("INDEX tasks", () => {
  const inst = make("index-on-column", 8);
  it("index nahi banaya => wrong", async () => {
    expect((await checkAnswer(ex, inst, "SELECT 1")).correct).toBe(false);
  });
  it("galat column pe index => wrong", async () => {
    expect((await checkAnswer(ex, inst, "CREATE INDEX i ON students (name)")).correct).toBe(false);
  });
  it("sahi index => correct", async () => {
    expect((await checkAnswer(ex, inst, "CREATE INDEX my_idx ON students (city)")).correct).toBe(true);
  });
});

describe("Safety", () => {
  it("attempt ke baad koi schema/table leak nahi hoti", async () => {
    await checkAnswer(ex, make("dml-update-bump"), "UPDATE students SET marks = 0; CREATE TABLE leak(a int)");
    const r = await db.query<{ n: string }>("SELECT count(*)::text AS n FROM pg_namespace WHERE nspname LIKE 'attempt_%'");
    expect(r.rows[0].n).toBe("0");
    const s = await db.query<{ search_path: string }>("SHOW search_path");
    expect(s.rows[0].search_path).toMatch(/public/);
  });
  it("adhoora BEGIN ho to bhi agla check chalta hai", async () => {
    await checkAnswer(ex, make("select-two-cols"), "BEGIN; SELECT 1");
    expect((await checkAnswer(ex, make("select-two-cols"), make("select-two-cols").referenceSql)).correct).toBe(true);
  });
});
