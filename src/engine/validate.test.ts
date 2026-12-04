import { describe, expect, it } from "vitest";
import { FIX_1, FIX_2, FIX_3 } from "./fixtures";
import { validateAll, validatePuzzle } from "./validate";

describe("puzzle validator", () => {
  it("validates FIX-1, FIX-2, FIX-3, and validateAll with zero errors", () => {
    expect(validatePuzzle(FIX_1)).toEqual([]);
    expect(validatePuzzle(FIX_2)).toEqual([]);
    expect(validatePuzzle(FIX_3)).toEqual([]);
    expect(validateAll([FIX_1, FIX_2, FIX_3])).toEqual([]);
  });

  it("rejects par set too low (2) on FIX-1", () => {
    const p = structuredClone(FIX_1);
    p.par = 2;
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /par/i.test(e))).toBe(true);
  });

  it("rejects par set too high (4) on FIX-1", () => {
    const p = structuredClone(FIX_1);
    p.par = 4;
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /par/i.test(e))).toBe(true);
  });

  it("rejects unknown card T99", () => {
    const p = structuredClone(FIX_1);
    p.moves[0].card = "T99";
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /T99/.test(e))).toBe(true);
  });

  it("rejects fake move F05 pointed at a non-trap node n2", () => {
    const p = structuredClone(FIX_1);
    const fakeMove = p.moves.find((m) => m.card === "F05")!;
    fakeMove.to = "n2";
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /fake/i.test(e) && /trap/i.test(e))).toBe(true);
  });

  it("rejects tool move pointed at trap node t1", () => {
    const p = structuredClone(FIX_1);
    p.moves.push({ from: "n2", to: "t1", card: "T02" });
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /t1/.test(e) && /trap/i.test(e))).toBe(true);
  });

  it("rejects simplify node n3 whose js value changes", () => {
    const p = structuredClone(FIX_1);
    const n3 = p.nodes.find((n) => n.id === "n3")!;
    n3.js = "3*x+2*x-11";
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /n3/.test(e) && /differs/i.test(e))).toBe(true);
  });

  it("rejects trap node t1 whose js equals start n1 (fake no longer wrong)", () => {
    const p = structuredClone(FIX_1);
    const t1 = p.nodes.find((n) => n.id === "t1")!;
    t1.js = "3*(x-4)+2*x";
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /t1/.test(e) && /trap/i.test(e))).toBe(true);
  });

  it("rejects extra unreachable node n9 with no moves", () => {
    const p = structuredClone(FIX_1);
    p.nodes.push({ id: "n9", tex: "5x - 12", js: "5*x-12" });
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /n9/.test(e) && /unreachable/i.test(e))).toBe(true);
  });

  it("rejects extra reachable node n9 with no way out (dead end)", () => {
    const p = structuredClone(FIX_1);
    p.nodes.push({ id: "n9", tex: "5x - 12", js: "5*x-12" });
    p.moves.push({ from: "n1", to: "n9", card: "T02" });
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /n9/.test(e) && /dead end/i.test(e))).toBe(true);
  });

  it("rejects broken KaTeX syntax without throwing", () => {
    const p = structuredClone(FIX_1);
    p.nodes[0].tex = "\\frac{3x";
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /tex failed/i.test(e))).toBe(true);
  });

  it("rejects card T01 used in moves when removed from hand", () => {
    const p = structuredClone(FIX_1);
    p.hand = p.hand.filter((c) => c !== "T01");
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /T01/.test(e) && /hand/i.test(e))).toBe(true);
  });

  it("rejects FIX-2 node n4 when rhs is changed to 16 (not satisfied at solution)", () => {
    const p = structuredClone(FIX_2);
    const n4 = p.nodes.find((n) => n.id === "n4")!;
    n4.rhs = "16";
    const errors = validatePuzzle(p);
    expect(errors.some((e) => e.startsWith("FIX-2:") && /n4/.test(e) && /lhs = rhs/i.test(e))).toBe(true);
  });

  it("rejects duplicate puzzle ids in validateAll", () => {
    const dup = structuredClone(FIX_1);
    const errors = validateAll([FIX_1, dup]);
    expect(errors.some((e) => e.startsWith("FIX-1:") && /duplicate puzzle id/i.test(e))).toBe(true);
  });

  it("returns an error instead of throwing when n2 js has a syntax error", () => {
    const p = structuredClone(FIX_1);
    const n2 = p.nodes.find((n) => n.id === "n2")!;
    n2.js = "3*(x-";
    let errors: string[] = [];
    expect(() => {
      errors = validatePuzzle(p);
    }).not.toThrow();
    expect(errors.some((e) => e.startsWith("FIX-1: node n2 js failed:"))).toBe(true);
  });

  it("rejects a trap node with no fake move leading to it", () => {
    const p = structuredClone(FIX_1);
    p.nodes.push({ id: "t2", tex: "3x - 8 + 2x", trap: true, js: "3*x-8+2*x" });
    const errors = validatePuzzle(p);
    expect(errors).toContain("FIX-1: trap node t2 has no fake move leading to it");
  });
});
