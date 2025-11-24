import { describe, expect, it } from "vitest";
import { renderSchema } from "./UiRendererWeb";

describe("UiRendererWeb metrics", () => {
  it("reports unsupported components", () => {
    let unsupported = 0;
    renderSchema(
      {
        version: "1.0.0",
        screenId: "x",
        layout: { type: "unknown", children: [{ type: "hero" }] }
      },
      {
        metrics: {
          onUnsupported: () => unsupported++,
          onRenderComplete: (data) => {
            unsupported += data.unsupportedCount;
          }
        }
      }
    );
    expect(unsupported).toBe(2);
  });
});
