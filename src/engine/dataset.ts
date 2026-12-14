import type { Theme } from "../types";
import { makeRng } from "./rng";

export interface MainRow {
  ID: number;
  NAME: string;
  CITY: string;
  NUM: number;
  CAT: string;
  NULLCOL: string | null;
}

export interface Dataset {
  setupSql: string;
  rows: MainRow[];
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`; // SQL string literal

/** Seed + theme se poora data. Har city/category kam se kam ek baar aati hai. */
export function generateDataset(theme: Theme, seed: number): Dataset {
  const rng = makeRng(seed);
  const n = rng.int(12, 16);
  const names = rng.shuffle(theme.names).slice(0, n);
  const spread = (list: string[]) =>
    rng.shuffle([...list, ...Array.from({ length: n - list.length }, () => rng.pick(list))]);
  const cities = spread(theme.cities);
  const cats = spread(theme.cats);

  const rows: MainRow[] = names.map((name, i) => ({
    ID: i + 1,
    NAME: name,
    CITY: cities[i],
    NUM: rng.int(theme.numRange[0], theme.numRange[1]),
    CAT: cats[i],
    NULLCOL: rng.next() < theme.nullRate ? null : `${name.toLowerCase().replace(/\s+/g, "_")}_${i + 1}`,
  }));
  // NULL waali exercises ke liye kam se kam ek NULL aur ek non-NULL zaroori
  if (rows.every((r) => r.NULLCOL !== null)) rows[rng.int(0, n - 1)].NULLCOL = null;
  if (rows.every((r) => r.NULLCOL === null)) rows[0].NULLCOL = "present_1";

  const { main: m, child: c } = theme;
  const lit = (v: string | number | null) => (v === null ? "NULL" : typeof v === "number" ? String(v) : q(v));
  const mainValues = rows.map((r) => `(${[r.ID, q(r.NAME), q(r.CITY), r.NUM, q(r.CAT), lit(r.NULLCOL)].join(",")})`);

  const childValues: string[] = [];
  let childId = 1;
  for (const r of rows) {
    for (let k = rng.int(0, 3); k > 0; k--) {
      childValues.push(`(${childId++},${r.ID},${q(rng.pick(c.items))},${rng.int(1, 9)})`);
    }
  }

  const setupSql = [
    `DROP TABLE IF EXISTS ${c.table};`,
    `DROP TABLE IF EXISTS ${m.table};`,
    `CREATE TABLE ${m.table} (${m.id} int PRIMARY KEY, ${m.name} text, ${m.city} text, ${m.num} int, ${m.cat} text, ${m.nullable} text);`,
    `INSERT INTO ${m.table} VALUES ${mainValues.join(",")};`,
    `CREATE TABLE ${c.table} (id int PRIMARY KEY, ${c.fk} int, ${c.item} text, ${c.qty} int);`,
    childValues.length ? `INSERT INTO ${c.table} VALUES ${childValues.join(",")};` : "",
  ].join("\n");

  return { setupSql, rows };
}
