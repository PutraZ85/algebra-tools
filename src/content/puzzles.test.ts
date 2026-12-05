import katex from "katex";
import { describe, expect, it } from "vitest";
import { validateAll } from "../engine/validate";
import { PUZZLES } from "./puzzles";

describe("puzzles content", () => {
  it("passes validateAll with zero errors", () => {
    expect(validateAll(PUZZLES)).toEqual([]);
  });

  it("contains 23 puzzles: P1-01..P1-10 in tier 1 and P2-01..P2-13 in tier 2", () => {
    expect(PUZZLES).toHaveLength(23);

    const expectedIds = [
      "P1-01",
      "P1-02",
      "P1-03",
      "P1-04",
      "P1-05",
      "P1-06",
      "P1-07",
      "P1-08",
      "P1-09",
      "P1-10",
      "P2-01",
      "P2-02",
      "P2-03",
      "P2-04",
      "P2-05",
      "P2-06",
      "P2-07",
      "P2-08",
      "P2-09",
      "P2-10",
      "P2-11",
      "P2-12",
      "P2-13",
    ];
    expect(PUZZLES.map((p) => p.id).sort()).toEqual([...expectedIds].sort());

    expect(PUZZLES.filter((p) => p.tier === 1)).toHaveLength(10);
    expect(PUZZLES.filter((p) => p.tier === 2)).toHaveLength(13);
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
