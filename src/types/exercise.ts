import type { QueryResult } from "./index";

export type Difficulty = "easy" | "medium" | "hard";
export type TaskKind = "query" | "dml" | "ddl" | "index";
export type ThemeId = "school" | "ecommerce" | "hospital" | "cricket" | "food" | "bank";

/** Template ka parameter: har baar seed se alag value banti hai. */
export type ParamSpec =
  | { type: "int"; min: number; max: number }
  | { type: "choice"; options: string[] }
  /** Data mein se ek asli value (jaise koi city) — taaki result khaali na aaye */
  | { type: "value"; column: "CITY" | "CAT" | "NAME"; different?: string }
  /** Data ki NUM column ka percentile (p, min..max ke beech random) */
  | { type: "percentile"; min: number; max: number }
  /** Data ke kisi NAME ka pehla akshar */
  | { type: "firstLetter" };

export interface DdlSpec {
  table: string;
  columns: { name: string; type: string; nullable?: boolean }[];
  primaryKey?: string[];
  /** Hidden test inserts: shouldFail=true matlab constraint ne roka hona chahiye */
  tests?: { sql: string; shouldFail: boolean }[];
}

export interface IndexSpec {
  table: string;
  columns: string[];
  /** Is query ke plan mein naya index use hona chahiye */
  explainSql: string;
}

/** Content file mein likha template — placeholders {T}, {NAME}, {n} etc. */
export interface ExerciseTemplate {
  id: string;
  topic: string;
  difficulty: Difficulty;
  kind: TaskKind;
  prompt: string;
  params?: Record<string, ParamSpec>;
  reference: string;
  alternative?: string;
  hints: [string, string, string];
  /** true ho to rows ka order bhi check hota hai */
  ordered?: boolean;
  /** dml: kaunsi tables ki final state compare karni hai */
  compareTables?: string[];
  ddl?: DdlSpec;
  index?: IndexSpec;
  /** false ho to koi seeded data nahi (jaise CREATE TABLE tasks) */
  noData?: boolean;
}

export interface Theme {
  id: ThemeId;
  label: string;
  main: { table: string; id: string; name: string; city: string; num: string; cat: string; nullable: string };
  names: string[];
  cities: string[];
  cats: string[];
  numRange: [number, number];
  nullRate: number;
  child: { table: string; fk: string; item: string; qty: string; items: string[] };
}

/** Template + seed = ek poora, ready exercise (saare placeholders bhar chuke). */
export interface ExerciseInstance {
  templateId: string;
  topic: string;
  difficulty: Difficulty;
  kind: TaskKind;
  themeId: ThemeId;
  seed: number;
  prompt: string;
  referenceSql: string;
  alternativeSql?: string;
  hints: [string, string, string];
  ordered: boolean;
  compareTables: string[];
  ddl?: DdlSpec;
  index?: IndexSpec;
  /** [visible dataset, hidden 1, hidden 2] — har ek ka setup SQL */
  setupSqls: string[];
}

/** SQL chalane wala — browser mein worker, tests mein seedha PGlite. */
export interface Executor {
  exec(sql: string): Promise<QueryResult>;
}

export interface TablePreview {
  columns: string[];
  rows: Record<string, unknown>[];
}

export interface CheckResult {
  correct: boolean;
  verdict: "correct" | "wrong" | "error" | "hardcoded" | "internal";
  feedback: string[];
  expected?: TablePreview;
  actual?: TablePreview;
}
