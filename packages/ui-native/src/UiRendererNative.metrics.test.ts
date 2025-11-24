import { describe, expect, it } from "vitest";
import { renderSchemaNative } from "./UiRendererNative";

describe("UiRendererNative metrics", () => {
  it("reports unsupported components", () => {
    let unsupported = 0;
    renderSchemaNative(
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
