import katex from "katex";
import { describe, expect, it } from "vitest";
import { validateAll } from "../engine/validate";
import { PUZZLES } from "./puzzles";

describe("puzzles content", () => {
  it("passes validateAll with zero errors", () => {
    expect(validateAll(PUZZLES)).toEqual([]);
  });

  it("contains 39 puzzles: P1-01..P1-10, P2-01..P2-13, and M1-01..M4-04", () => {
    expect(PUZZLES).toHaveLength(39);

    const expectedIds = [
      ...Array.from({ length: 10 }, (_, i) => `P1-${String(i + 1).padStart(2, "0")}`),
      ...Array.from({ length: 13 }, (_, i) => `P2-${String(i + 1).padStart(2, "0")}`),
      "M1-01",
      "M1-02",
      "M1-03",
      "M1-04",
      "M2-01",
      "M2-02",
      "M2-03",
      "M2-04",
      "M3-01",
      "M3-02",
      "M3-03",
      "M3-04",
      "M4-01",
      "M4-02",
      "M4-03",
      "M4-04",
    ];
    expect(PUZZLES.map((p) => p.id).sort()).toEqual([...expectedIds].sort());
  });

  it("contains no fake cards in any hand, no fake moves, and no trap nodes", () => {
    for (const puzzle of PUZZLES) {
      expect(
        puzzle.hand.filter((id) => id.startsWith("F")),
        `${puzzle.id} hand must not contain fake cards`,
      ).toEqual([]);
      expect(
        puzzle.moves.filter((m) => m.card.startsWith("F")),
        `${puzzle.id} moves must not use fake cards`,
      ).toEqual([]);
      expect(
        puzzle.nodes.filter((n) => n.trap === true),
        `${puzzle.id} must not contain trap nodes`,
      ).toEqual([]);
    }
  });

  it("has a non-empty KaTeX-valid say field on every move", () => {
    for (const puzzle of PUZZLES) {
      for (const [idx, move] of puzzle.moves.entries()) {
        const say = move.say ?? "";
        expect(
          say.trim().length,
          `${puzzle.id}.moves[${idx}] (${move.from}->${move.to} ${move.card}) must have non-empty say`,
        ).toBeGreaterThan(0);
        const dollarCount = (say.match(/\$/g) ?? []).length;
        expect(dollarCount % 2, `${puzzle.id}.moves[${idx}].say must have even "$"`).toBe(0);
        const segments = say.split("$");
        for (let i = 1; i < segments.length; i += 2) {
          expect(
            () => katex.renderToString(segments[i], { throwOnError: true, displayMode: false }),
            `${puzzle.id}.moves[${idx}].say segment ${i} failed KaTeX render`,
          ).not.toThrow();
        }
      }
    }
  });
});
