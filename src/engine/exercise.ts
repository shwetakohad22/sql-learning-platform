import type { Difficulty, ExerciseInstance, ExerciseTemplate, ParamSpec, Theme, ThemeId } from "../types";
import { THEMES, THEME_LIST } from "../content/themes";
import { generateDataset, type MainRow } from "./dataset";
import { deriveSeed, makeRng, type Rng } from "./rng";

type Vars = Record<string, string>;

/** "{T}" jaise placeholders ko vars se bharta hai. Anjaan placeholder = error (typo pakadne ke liye). */
export function render(text: string, vars: Vars): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!(key in vars)) throw new Error(`Unknown placeholder {${key}} in: ${text}`);
    return vars[key];
  });
}

function themeVars(t: Theme): Vars {
  return {
    T: t.main.table, ID: t.main.id, NAME: t.main.name, CITY: t.main.city, NUM: t.main.num,
    CAT: t.main.cat, NULLCOL: t.main.nullable,
    T2: t.child.table, FK: t.child.fk, ITEM: t.child.item, QTY: t.child.qty,
  };
}

const esc = (s: string) => s.replace(/'/g, "''");

function resolveParam(spec: ParamSpec, rows: MainRow[], rng: Rng, vars: Vars): string {
  switch (spec.type) {
    case "int":
      return String(rng.int(spec.min, spec.max));
    case "choice":
      return rng.pick(spec.options);
    case "value": {
      const all = rows.map((r) => r[spec.column]);
      const avoid = spec.different ? vars[spec.different] : undefined;
      const pool = all.filter((v) => v !== avoid);
      return esc(String(rng.pick(pool.length ? pool : all)));
    }
    case "percentile": {
      const sorted = rows.map((r) => r.NUM).sort((a, b) => a - b);
      const p = spec.min + rng.next() * (spec.max - spec.min);
      return String(sorted[Math.floor(p * (sorted.length - 1))]);
    }
    case "firstLetter":
      return rng.pick(rows).NAME[0];
  }
}

function renderDeep<T>(value: T, vars: Vars): T {
  if (typeof value === "string") return render(value, vars) as T;
  if (Array.isArray(value)) return value.map((v) => renderDeep(v, vars)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, renderDeep(v, vars)])) as T;
  }
  return value;
}

/** Template + seed → ek poora exercise (same seed = same exercise). */
export function instantiate(t: ExerciseTemplate, seed: number, themeId?: ThemeId): ExerciseInstance {
  const rng = makeRng(seed);
  const theme = themeId ? THEMES[themeId] : rng.pick(THEME_LIST);
  const datasets = [0, 1, 2].map((k) => generateDataset(theme, k === 0 ? seed : deriveSeed(seed, k)));

  const vars = themeVars(theme);
  for (const [name, spec] of Object.entries(t.params ?? {})) {
    vars[name] = resolveParam(spec, datasets[0].rows, rng, vars);
  }
  const r = <V>(v: V) => renderDeep(v, vars);

  return {
    templateId: t.id,
    topic: t.topic,
    difficulty: t.difficulty,
    kind: t.kind,
    themeId: theme.id,
    seed,
    prompt: r(t.prompt),
    referenceSql: r(t.reference),
    alternativeSql: t.alternative ? r(t.alternative) : undefined,
    hints: r(t.hints),
    ordered: t.ordered ?? false,
    compareTables: r(t.compareTables ?? []),
    ddl: t.ddl ? r(t.ddl) : undefined,
    index: t.index ? r(t.index) : undefined,
    setupSqls: t.noData ? ["", "", ""] : datasets.map((d) => d.setupSql),
  };
}

export function pickTemplate(
  templates: ExerciseTemplate[],
  filter: { topic?: string; difficulty?: Difficulty },
  rng: Rng,
): ExerciseTemplate {
  const pool = templates.filter(
    (t) => (!filter.topic || t.topic === filter.topic) && (!filter.difficulty || t.difficulty === filter.difficulty),
  );
  if (pool.length === 0) throw new Error("Is filter ke liye koi template nahi mila");
  return rng.pick(pool);
}
