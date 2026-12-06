import katex from "katex";
import { describe, expect, it } from "vitest";
import { FAKES, TOOLS, getTool } from "./cards";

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

describe("cards content", () => {
  it("has exactly 20 unique tools T01..T20 and 14 unique fakes F01..F14", () => {
    expect(TOOLS).toHaveLength(20);
    expect(FAKES).toHaveLength(14);

    const expectedToolIds = Array.from({ length: 20 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`);
    const expectedFakeIds = Array.from({ length: 14 }, (_, i) => `F${String(i + 1).padStart(2, "0")}`);

    const toolIds = TOOLS.map((t) => t.id);
    const fakeIds = FAKES.map((f) => f.id);

    expect(new Set(toolIds).size).toBe(20);
    expect(new Set(fakeIds).size).toBe(14);
    expect(toolIds).toEqual(expectedToolIds);
    expect(fakeIds).toEqual(expectedFakeIds);
  });

  it("gives every tool a non-empty formalShort of at most 24 characters", () => {
    for (const tool of TOOLS) {
      expect(
        tool.formalShort.trim().length,
        `${tool.id}.formalShort must be non-empty`,
      ).toBeGreaterThan(0);
      expect(
        tool.formalShort.length,
        `${tool.id}.formalShort ("${tool.formalShort}") must be at most 24 characters`,
      ).toBeLessThanOrEqual(24);
    }
  });

  it("resolves every fake card's realTools ids to existing tools", () => {
    for (const fake of FAKES) {
      expect(fake.realTools.length, `${fake.id} should reference at least one real tool`).toBeGreaterThan(0);
      for (const toolId of fake.realTools) {
        const tool = getTool(toolId);
        expect(tool, `${fake.id} references missing tool ${toolId}`).toBeDefined();
      }
    }
  });

  it("renders every TeX rule and every mixed-field $...$ segment with KaTeX", () => {
    for (const tool of TOOLS) {
      expect(
        () => katex.renderToString(tool.rule, { throwOnError: true, displayMode: true }),
        `${tool.id}.rule failed KaTeX render`,
      ).not.toThrow();

      assertValidMixedField(`${tool.id}.lets`, tool.lets);
      assertValidMixedField(`${tool.id}.level1`, tool.level1);
      assertValidMixedField(`${tool.id}.level2`, tool.level2);
      assertValidMixedField(`${tool.id}.level3`, tool.level3);
      assertValidMixedField(`${tool.id}.watchOut`, tool.watchOut);
      expect(tool.useWhen.trim().length, `${tool.id}.useWhen must be non-empty`).toBeGreaterThan(0);
      assertValidMixedField(`${tool.id}.useWhen`, tool.useWhen);
      expect(tool.example.trim().length, `${tool.id}.example must be non-empty`).toBeGreaterThan(0);
      expect(
        () => katex.renderToString(tool.example, { throwOnError: true, displayMode: true }),
        `${tool.id}.example failed KaTeX render`,
      ).not.toThrow();
    }

    for (const fake of FAKES) {
      expect(
        () => katex.renderToString(fake.rule, { throwOnError: true, displayMode: true }),
        `${fake.id}.rule failed KaTeX render`,
      ).not.toThrow();

      assertValidMixedField(`${fake.id}.counter`, fake.counter);
      assertValidMixedField(`${fake.id}.realNote`, fake.realNote);
    }
  });
});
