export function evalJs(js: string, x: number, y = 0): number {
  const fn = new Function(
    "x",
    "y",
    '"use strict"; const {sqrt, exp, log, abs} = Math; return (' + js + ");",
  ) as (x: number, y: number) => unknown;

  const result = fn(x, y);
  if (typeof result !== "number" || Number.isNaN(result) || !Number.isFinite(result)) {
    throw new Error(`Expression "${js}" evaluated to non-finite value: ${String(result)}`);
  }
  return result;
}

export function approxEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}
