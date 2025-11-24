import React from "react";
import { act } from "react";
import ReactDOM from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";

const stubSchema = {
  version: "1.0.0",
  screenId: "smoke",
  layout: { type: "screen" }
};

describe("App inspector smoke test", () => {
  it("renders preview and schema JSON", async () => {
    (global as any).fetch = vi.fn(async () => ({
      ok: true,
      json: async () => stubSchema
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);

    await act(async () => {
      ReactDOM.createRoot(container).render(<App />);
    });

    await act(async () => {
      // allow effects to run
      await Promise.resolve();
    });

    expect(container.innerHTML).toContain("Rendered preview");
    expect(container.innerHTML).toContain('"type": "screen"');
  });
});
