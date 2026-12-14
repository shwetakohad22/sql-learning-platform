import { describe, expect, it } from "vitest";
import { compareResults, valuesEqual } from "./compare";

const t = (columns: string[], rows: unknown[][]) => ({
  columns,
  rows: rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]]))),
});

describe("valuesEqual", () => {
  it("NULL barabar NULL, par NULL != 0", () => {
    expect(valuesEqual(null, null)).toBe(true);
    expect(valuesEqual(null, 0)).toBe(false);
    expect(valuesEqual(null, "")).toBe(false);
  });
  it("0.01 tolerance, numeric string bhi", () => {
    expect(valuesEqual(86.5, "86.50")).toBe(true);
    expect(valuesEqual(1.004, 1.0)).toBe(true);
    expect(valuesEqual(1.0, 1.05)).toBe(false);
    expect(valuesEqual(5n, 5)).toBe(true);
  });
  it("text exact match", () => {
    expect(valuesEqual("a", "a")).toBe(true);
    expect(valuesEqual("a", "A")).toBe(false);
  });
});

describe("compareResults", () => {
  const exp = t(["n", "v"], [["a", 1], ["b", 2], ["b", 2]]);
  it("order ignore hota hai by default", () => {
    const act = t(["x", "y"], [["b", 2], ["a", 1], ["b", 2]]);
    expect(compareResults(exp, act, false).equal).toBe(true);
  });
  it("duplicates ginte hain (multiset)", () => {
    const act = t(["n", "v"], [["a", 1], ["b", 2]]);
    const c = compareResults(exp, act, false);
    expect(c.equal).toBe(false);
    expect(c.missing).toBe(1);
  });
  it("column count alag => columns", () => {
    expect(compareResults(exp, t(["n"], [["a"]]), false).reason).toBe("columns");
  });
  it("extra rows pakadta hai", () => {
    const act = t(["n", "v"], [["a", 1], ["b", 2], ["b", 2], ["c", 3]]);
    const c = compareResults(exp, act, false);
    expect(c).toMatchObject({ equal: false, reason: "rows", extra: 1 });
  });
  it("ordered=true mein order galat => order", () => {
    const act = t(["n", "v"], [["b", 2], ["a", 1], ["b", 2]]);
    expect(compareResults(exp, act, true).reason).toBe("order");
  });
});
