import { describe, expect, it } from "vitest";
import { stripControlChars } from "../sanitizeLabel.js";

describe("stripControlChars", () => {
  it("strips null bytes and C0/DEL/C1 control characters while trimming whitespace", () => {
    expect(stripControlChars("  Arch\u0000itect\u0007  ")).toBe("Architect");
    expect(stripControlChars("\u001B[31mGuntur\u007F Region\u009F\n\t")).toBe("[31mGuntur Region");
    expect(stripControlChars("  Real\r\nEstate  ")).toBe("RealEstate");
  });

  it("returns empty string for nullish or control-only input", () => {
    expect(stripControlChars(null)).toBe("");
    expect(stripControlChars(undefined)).toBe("");
    expect(stripControlChars("\u0000\u0001\u007F   \n")).toBe("");
  });

  it("preserves normal unicode and punctuation", () => {
    expect(stripControlChars("  Café & Co. — Hyderabad  ")).toBe("Café & Co. — Hyderabad");
  });
});
