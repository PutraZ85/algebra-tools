import katex from "katex";
import { describe, expect, it } from "vitest";
import { FAKES } from "./cards";
import { BALANCING } from "./balancing";

const FAKE_IDS = new Set(FAKES.map((f) => f.id));

function assertValidMixedField(label: string, value: string): void {
  expect(value.trim().length, `${label} must be non-empty`).toBeGreaterThan(0);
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

function assertValidTex(label: string, tex: string): void {
  expect(tex.trim().length, `${label} tex must be non-empty`).toBeGreaterThan(0);
  expect(
    () => katex.renderToString(tex, { throwOnError: true, displayMode: true }),
    `${label} failed KaTeX render`,
  ).not.toThrow();
}

describe("balancing content", () => {
  it("renders every text and tex field with KaTeX and validates mistake ids", () => {
    assertValidMixedField("title", BALANCING.title);
    assertValidMixedField("intro", BALANCING.intro);
    assertValidMixedField("example.goal", BALANCING.example.goal);
    assertValidMixedField("example.equality.title", BALANCING.example.equality.title);
    assertValidMixedField("example.moving.title", BALANCING.example.moving.title);
    assertValidMixedField("example.same", BALANCING.example.same);

    for (const [idx, step] of BALANCING.example.equality.steps.entries()) {
      assertValidTex(`example.equality.steps[${idx}]`, step.tex);
      assertValidMixedField(`example.equality.steps[${idx}].note`, step.note);
    }

    for (const [idx, step] of BALANCING.example.moving.steps.entries()) {
      assertValidTex(`example.moving.steps[${idx}]`, step.tex);
      assertValidMixedField(`example.moving.steps[${idx}].note`, step.note);
    }

    expect(BALANCING.works.length).toBeGreaterThan(0);
    for (const [idx, line] of BALANCING.works.entries()) {
      assertValidMixedField(`works[${idx}]`, line);
    }

    expect(BALANCING.breaks.length).toBeGreaterThan(0);
    const seenIds = new Set<string>();
    for (const br of BALANCING.breaks) {
      expect(seenIds.has(br.id), `duplicate break id ${br.id}`).toBe(false);
      seenIds.add(br.id);

      assertValidMixedField(`breaks[${br.id}].title`, br.title);
      assertValidTex(`breaks[${br.id}].wrong`, br.wrong.tex);
      assertValidMixedField(`breaks[${br.id}].wrong.note`, br.wrong.note);

      expect(br.right.length, `breaks[${br.id}].right must be non-empty`).toBeGreaterThan(0);
      for (const [idx, step] of br.right.entries()) {
        assertValidTex(`breaks[${br.id}].right[${idx}]`, step.tex);
        assertValidMixedField(`breaks[${br.id}].right[${idx}].note`, step.note);
      }

      if (br.mistake !== undefined) {
        expect(
          FAKE_IDS.has(br.mistake),
          `breaks[${br.id}] references unknown mistake ${br.mistake}`,
        ).toBe(true);
      }
    }

    assertValidMixedField("closing", BALANCING.closing);
  });
});
