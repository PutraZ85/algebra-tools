import katex from "katex";
import { describe, expect, it } from "vitest";
import { validatePuzzle } from "../engine/validate";
import { TUTORIAL_COACH, TUTORIAL_PUZZLE } from "./tutorial";

describe("tutorial content", () => {
  it("passes validatePuzzle with zero errors", () => {
    expect(validatePuzzle(TUTORIAL_PUZZLE)).toEqual([]);
  });

  it("maps every coach key to a puzzle node and renders all coach maths with KaTeX", () => {
    const nodeIds = new Set(TUTORIAL_PUZZLE.nodes.map((n) => n.id));
    const entries = Object.entries(TUTORIAL_COACH);
    expect(entries.length).toBeGreaterThan(0);

    for (const [nodeId, text] of entries) {
      expect(nodeIds.has(nodeId), `coach key "${nodeId}" must be a node id`).toBe(true);

      const dollarCount = (text.match(/\$/g) ?? []).length;
      expect(dollarCount % 2, `coach["${nodeId}"] must have an even number of "$"`).toBe(0);

      const segments = text.split("$");
      for (let i = 1; i < segments.length; i += 2) {
        expect(
          () => katex.renderToString(segments[i], { throwOnError: true, displayMode: false }),
          `coach["${nodeId}"] segment ${i} failed KaTeX render`,
        ).not.toThrow();
      }
    }
  });

  it("contains no fake cards in hand, no fake moves, and no trap nodes", () => {
    expect(TUTORIAL_PUZZLE.hand.filter((id) => id.startsWith("F"))).toEqual([]);
    expect(TUTORIAL_PUZZLE.moves.filter((m) => m.card.startsWith("F"))).toEqual([]);
    expect(TUTORIAL_PUZZLE.nodes.filter((n) => n.trap === true)).toEqual([]);
  });
});
