import { describe, expect, it } from "vitest";
import { gteVersion } from "./version";

describe("gteVersion", () => {
  it("handles equal versions", () => {
    expect(gteVersion("1.0.0", "1.0.0")).toBe(true);
  });

  it("handles greater versions", () => {
    expect(gteVersion("1.2.0", "1.1.9")).toBe(true);
  });

  it("handles lesser versions", () => {
    expect(gteVersion("1.0.0", "1.1.0")).toBe(false);
  });
});
