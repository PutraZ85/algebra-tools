import katex from "katex";
import { describe, expect, it } from "vitest";
import { validatePuzzle } from "../engine/validate";
import { TUTORIALS } from "./tutorial";

describe("tutorial content", () => {
  it("contains exactly 4 tutorials TUT-1..TUT-4 in order, each passing validatePuzzle", () => {
    expect(TUTORIALS).toHaveLength(4);
    expect(TUTORIALS.map((t) => t.id)).toEqual(["TUT-1", "TUT-2", "TUT-3", "TUT-4"]);

    for (const tut of TUTORIALS) {
      expect(tut.title.trim().length, `${tut.id} title must be non-empty`).toBeGreaterThan(0);
      expect(tut.puzzle.id, `${tut.id} puzzle id mismatch`).toBe(tut.id);
      expect(validatePuzzle(tut.puzzle)).toEqual([]);
    }
  });

  it("maps every coach key to a puzzle node, covers every target, and renders all coach maths with KaTeX", () => {
    for (const tut of TUTORIALS) {
      const nodeIds = new Set(tut.puzzle.nodes.map((n) => n.id));
      const entries = Object.entries(tut.coach);
      expect(entries.length, `${tut.id} should have coach entries`).toBeGreaterThan(0);

      for (const targetId of tut.puzzle.targets) {
        expect(
          typeof tut.coach[targetId] === "string" && tut.coach[targetId].trim().length > 0,
          `${tut.id} must have a coach entry for target "${targetId}"`,
        ).toBe(true);
      }

      for (const [nodeId, text] of entries) {
        expect(nodeIds.has(nodeId), `${tut.id} coach key "${nodeId}" must be a node id`).toBe(true);

        const dollarCount = (text.match(/\$/g) ?? []).length;
        expect(dollarCount % 2, `${tut.id} coach["${nodeId}"] must have an even number of "$"`).toBe(0);

        const segments = text.split("$");
        for (let i = 1; i < segments.length; i += 2) {
          expect(
            () => katex.renderToString(segments[i], { throwOnError: true, displayMode: false }),
            `${tut.id} coach["${nodeId}"] segment ${i} failed KaTeX render`,
          ).not.toThrow();
        }
      }
    }
  });

  it("contains no fake cards in any hand, no fake moves, and no trap nodes", () => {
    for (const tut of TUTORIALS) {
      expect(tut.puzzle.hand.filter((id) => id.startsWith("F"))).toEqual([]);
      expect(tut.puzzle.moves.filter((m) => m.card.startsWith("F"))).toEqual([]);
      expect(tut.puzzle.nodes.filter((n) => n.trap === true)).toEqual([]);
    }
  });

  it("has a non-empty KaTeX-valid say field on every move", () => {
    for (const tut of TUTORIALS) {
      for (const [idx, move] of tut.puzzle.moves.entries()) {
        const say = move.say ?? "";
        expect(
          say.trim().length,
          `${tut.id}.moves[${idx}] (${move.from}->${move.to} ${move.card}) must have non-empty say`,
        ).toBeGreaterThan(0);
        const dollarCount = (say.match(/\$/g) ?? []).length;
        expect(dollarCount % 2, `${tut.id}.moves[${idx}].say must have even "$"`).toBe(0);
        const segments = say.split("$");
        for (let i = 1; i < segments.length; i += 2) {
          expect(
            () => katex.renderToString(segments[i], { throwOnError: true, displayMode: false }),
            `${tut.id}.moves[${idx}].say segment ${i} failed KaTeX render`,
          ).not.toThrow();
        }
      }
    }
  });
});
