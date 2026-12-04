import { describe, expect, it } from "vitest";
import { validateAll } from "../engine/validate";
import { PUZZLES } from "./puzzles";

describe("puzzles content", () => {
  it("passes validateAll with zero errors", () => {
    expect(validateAll(PUZZLES)).toEqual([]);
  });

  it("contains 12 puzzles: P1-01..P1-06 in tier 1 and P2-01..P2-06 in tier 2", () => {
    expect(PUZZLES).toHaveLength(12);

    const expectedIds = [
      "P1-01",
      "P1-02",
      "P1-03",
      "P1-04",
      "P1-05",
      "P1-06",
      "P2-01",
      "P2-02",
      "P2-03",
      "P2-04",
      "P2-05",
      "P2-06",
    ];
    expect(PUZZLES.map((p) => p.id)).toEqual(expectedIds);

    expect(PUZZLES.filter((p) => p.tier === 1)).toHaveLength(6);
    expect(PUZZLES.filter((p) => p.tier === 2)).toHaveLength(6);
  });
});
