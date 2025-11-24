import { describe, expect, it } from "vitest";
import { validateUISchema } from "./validate";

describe("validateUISchema", () => {
  it("passes for a valid schema", () => {
    const result = validateUISchema({
      version: "1.0.0",
      screenId: "home",
      layout: { type: "screen", children: [] }
    });
    expect(result.valid).toBe(true);
  });

  it("fails for missing layout", () => {
    const result = validateUISchema({
      version: "1.0.0",
      screenId: "home"
    } as unknown as any);
    expect(result.valid).toBe(false);
  });
});
