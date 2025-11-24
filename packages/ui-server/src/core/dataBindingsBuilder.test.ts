import { describe, expect, it } from "vitest";
import { buildDataBindings } from "./dataBindingsBuilder";

describe("buildDataBindings", () => {
  it("prefers variant over fallback", () => {
    const result = buildDataBindings({
      bindings: {
        KEY: {
          fallback: { endpoint: "/a" },
          byVariant: { "exp:var": { endpoint: "/b" } }
        }
      },
      variants: { exp: "var" }
    });
    expect(result.KEY.endpoint).toBe("/b");
  });

  it("prefers country over variant", () => {
    const result = buildDataBindings({
      bindings: {
        KEY: {
          fallback: { endpoint: "/a" },
          byVariant: { "exp:var": { endpoint: "/b" } },
          byCountry: { BR: { endpoint: "/c" } }
        }
      },
      variants: { exp: "var" },
      country: "BR"
    });
    expect(result.KEY.endpoint).toBe("/c");
  });
});
