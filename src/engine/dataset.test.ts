import { describe, expect, it } from "vitest";
import { THEME_LIST } from "../content/themes";
import { ALL_TEMPLATES } from "../content/templates/level1";
import { generateDataset } from "./dataset";
import { instantiate } from "./exercise";
import { makeRng } from "./rng";

describe("rng + dataset", () => {
  it("same seed => same numbers", () => {
    const a = makeRng(42), b = makeRng(42);
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
  });
  it("same seed => same dataset, alag seed => alag", () => {
    const th = THEME_LIST[0];
    expect(generateDataset(th, 1).setupSql).toBe(generateDataset(th, 1).setupSql);
    expect(generateDataset(th, 1).setupSql).not.toBe(generateDataset(th, 2).setupSql);
  });
  it("har theme: saari cities/cats aati hain aur NULL + non-NULL dono hain", () => {
    for (const th of THEME_LIST) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const { rows } = generateDataset(th, seed);
        expect(new Set(rows.map((r) => r.CITY))).toEqual(new Set(th.cities));
        expect(new Set(rows.map((r) => r.CAT))).toEqual(new Set(th.cats));
        expect(rows.some((r) => r.NULLCOL === null)).toBe(true);
        expect(rows.some((r) => r.NULLCOL !== null)).toBe(true);
      }
    }
  });
  it("saare templates har theme ke saath bina placeholder error ke instantiate hote hain", () => {
    for (const t of ALL_TEMPLATES) for (const th of THEME_LIST) {
      expect(() => instantiate(t, 7, th.id)).not.toThrow();
    }
  });
  it("same seed => same exercise", () => {
    const t = ALL_TEMPLATES[1];
    expect(instantiate(t, 99)).toEqual(instantiate(t, 99));
  });
});
