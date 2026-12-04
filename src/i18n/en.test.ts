import { describe, expect, it } from "vitest";
import { en } from "./en";

describe("en i18n", () => {
  it("keeps the exact credit line with middle dot", () => {
    expect(en.credit).toBe("Technical help: Hafiz Zakaria · JSM, FKC, UniMAP");
  });
});
