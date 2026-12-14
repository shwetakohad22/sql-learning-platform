// Seeded random number generator (mulberry32). Same seed = hamesha same numbers,
// isliye exercise "reproducible" hota hai.
export interface Rng {
  next(): number; // 0 <= x < 1
  int(min: number, max: number): number; // min..max (dono shamil)
  pick<T>(arr: readonly T[]): T;
  shuffle<T>(arr: readonly T[]): T[];
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(next() * arr.length)];
  const shuffle = <T>(arr: readonly T[]) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, pick, shuffle };
}

/** Ek seed se doosra (alag) seed banata hai — hidden datasets ke liye. */
export function deriveSeed(seed: number, k: number): number {
  return (Math.imul(seed ^ 0x9e3779b9, 31 + k * 7919) + k * 104729) >>> 0;
}
