import katex from "katex";
import { describe, expect, it } from "vitest";
import { approxEqual, evalJs } from "../engine/evaluate";
import { TOOLS } from "./cards";
import { HOW_TO_PLAY } from "./howtoplay";

const TOOL_IDS = new Set(TOOLS.map((t) => t.id));
const TEST_XS = [-2.7, 0.6, 1.9, 4.3];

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

describe("howtoplay content", () => {
  it("renders every text field and every tex field with KaTeX", () => {
    assertValidMixedField("intro", HOW_TO_PLAY.intro);

    for (const [idx, item] of HOW_TO_PLAY.flow.entries()) {
      assertValidMixedField(`flow[${idx}].title`, item.title);
      assertValidMixedField(`flow[${idx}].text`, item.text);
    }

    for (const ex of HOW_TO_PLAY.examples) {
      assertValidMixedField(`${ex.id}.title`, ex.title);
      assertValidMixedField(`${ex.id}.goal`, ex.goal);

      for (const [idx, step] of ex.steps.entries()) {
        expect(
          () => katex.renderToString(step.tex, { throwOnError: true, displayMode: true }),
          `${ex.id}.steps[${idx}].tex failed KaTeX render`,
        ).not.toThrow();
        assertValidMixedField(`${ex.id}.steps[${idx}].note`, step.note);
      }
    }

    for (const w of HOW_TO_PLAY.warmupExamples) {
      expect(
        () => katex.renderToString(w.tex, { throwOnError: true, displayMode: true }),
        `warmupExamples[${w.id}].tex failed KaTeX render`,
      ).not.toThrow();
      assertValidMixedField(`warmupExamples[${w.id}].why`, w.why);
    }

    for (const [idx, line] of HOW_TO_PLAY.scoring.entries()) {
      assertValidMixedField(`scoring[${idx}]`, line);
    }
  });

  it("has 9 unique warmupExamples with valid tool options and answers", () => {
    expect(HOW_TO_PLAY.warmupExamples).toHaveLength(9);

    const ids = new Set<string>();
    for (const w of HOW_TO_PLAY.warmupExamples) {
      expect(ids.has(w.id), `duplicate warmupExample id ${w.id}`).toBe(false);
      ids.add(w.id);

      expect(w.options.includes(w.answer), `${w.id} answer ${w.answer} must be in options`).toBe(
        true,
      );
      for (const opt of w.options) {
        expect(TOOL_IDS.has(opt), `${w.id} option ${opt} must be a valid tool id`).toBe(true);
      }
    }
  });

  it("validates cards, step rules, effects, and algebraic equivalence across all steps", () => {
    for (const ex of HOW_TO_PLAY.examples) {
      expect(ex.steps.length, `${ex.id} must have steps`).toBeGreaterThan(1);
      expect(ex.steps[0].card, `${ex.id} first step must have no card`).toBeUndefined();

      for (let i = 0; i < ex.steps.length; i++) {
        const step = ex.steps[i];
        if (step.card !== undefined) {
          expect(
            step.card === "CALC" || TOOL_IDS.has(step.card),
            `${ex.id}.steps[${i}] unknown card ${step.card}`,
          ).toBe(true);
        }

        if (step.effect !== undefined) {
          expect(i, `${ex.id} step 0 cannot have an effect`).toBeGreaterThan(0);
          expect(
            step.tex,
            `${ex.id}.steps[${i}] with effect "${step.effect}" must keep previous tex`,
          ).toBe(ex.steps[i - 1].tex);
        }

        if (i > 0) {
          const prev = ex.steps[i - 1];
          for (const x of TEST_XS) {
            const currVal = evalJs(step.js, x, 0);
            const prevVal = evalJs(prev.js, x, 0);
            expect(
              approxEqual(currVal, prevVal),
              `${ex.id}.steps[${i}] (${step.js}) != prev (${prev.js}) at x=${x}`,
            ).toBe(true);
          }
        }
      }
    }
  });
});
