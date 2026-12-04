import katex from "katex";
import { describe, expect, it } from "vitest";
import { TOOLS } from "./cards";
import { MAP_ENTRIES, WARMUP_QUESTION } from "./chapters";
import { PUZZLES } from "./puzzles";

const TOOL_IDS = new Set(TOOLS.map((t) => t.id));
const PUZZLE_BY_ID = new Map(PUZZLES.map((p) => [p.id, p]));

function assertValidMixedField(label: string, value: string): void {
  const dollarCount = (value.match(/\$/g) ?? []).length;
  expect(dollarCount % 2, `${label} must have an even number of "$"`).toBe(0);

  const segments = value.split("$");
  for (let i = 1; i < segments.length; i += 2) {
    expect(
      () => katex.renderToString(segments[i], { throwOnError: true, displayMode: false }),
      `${label} segment ${i} failed KaTeX render`,
    ).not.toThrow();
  }
}

describe("chapters content", () => {
  it("has non-empty question and unique entry & warm-up ids", () => {
    expect(WARMUP_QUESTION.trim().length).toBeGreaterThan(0);

    const entryIds = new Set<string>();
    const warmupIds = new Set<string>();

    for (const entry of MAP_ENTRIES) {
      expect(entryIds.has(entry.id), `duplicate entry id ${entry.id}`).toBe(false);
      entryIds.add(entry.id);

      if (entry.kind === "chapter") {
        for (const item of entry.warmups) {
          expect(warmupIds.has(item.id), `duplicate warm-up id ${item.id}`).toBe(false);
          warmupIds.add(item.id);
        }
      }
    }
  });

  it("validates tools, puzzles, warm-up options, progressive unlocking, and mixed sources", () => {
    const introducedTools = new Set<string>();
    const seenChapters = new Set<string>();
    const puzzleCounts = new Map<string, number>();

    for (const entry of MAP_ENTRIES) {
      if (entry.kind === "chapter") {
        for (const toolId of entry.tools) {
          expect(TOOL_IDS.has(toolId), `${entry.id} references unknown tool ${toolId}`).toBe(true);
          introducedTools.add(toolId);
        }

        for (const puzzleId of entry.puzzles) {
          const puzzle = PUZZLE_BY_ID.get(puzzleId);
          expect(puzzle, `${entry.id} references unknown puzzle ${puzzleId}`).toBeDefined();
          puzzleCounts.set(puzzleId, (puzzleCounts.get(puzzleId) ?? 0) + 1);

          if (puzzle) {
            for (const handCard of puzzle.hand) {
              expect(
                TOOL_IDS.has(handCard),
                `${entry.id}/${puzzleId} hand card ${handCard} must be a valid tool`,
              ).toBe(true);
              expect(
                introducedTools.has(handCard),
                `${entry.id}/${puzzleId} hand card ${handCard} not yet introduced`,
              ).toBe(true);
            }
          }
        }

        for (const item of entry.warmups) {
          expect(
            item.options.includes(item.answer),
            `${item.id} answer ${item.answer} must be in options`,
          ).toBe(true);

          for (const opt of item.options) {
            expect(TOOL_IDS.has(opt), `${item.id} option ${opt} must be a valid tool`).toBe(true);
            expect(
              introducedTools.has(opt),
              `${item.id} option ${opt} not introduced in ${entry.id} or earlier`,
            ).toBe(true);
          }
        }

        seenChapters.add(entry.id);
      } else {
        expect(entry.count, `${entry.id} count must be >= 1`).toBeGreaterThanOrEqual(1);
        for (const fromId of entry.from) {
          expect(
            seenChapters.has(fromId),
            `${entry.id} "from" chapter ${fromId} must appear earlier`,
          ).toBe(true);
        }
      }
    }

    for (const puzzle of PUZZLES) {
      expect(
        puzzleCounts.get(puzzle.id) ?? 0,
        `puzzle ${puzzle.id} must appear in exactly one chapter`,
      ).toBe(1);
    }
  });

  it("renders every warm-up tex and every why $...$ segment with KaTeX", () => {
    for (const entry of MAP_ENTRIES) {
      if (entry.kind !== "chapter") continue;
      for (const item of entry.warmups) {
        expect(
          () => katex.renderToString(item.tex, { throwOnError: true, displayMode: true }),
          `${item.id}.tex failed KaTeX render`,
        ).not.toThrow();
        assertValidMixedField(`${item.id}.why`, item.why);
      }
    }
  });
});
