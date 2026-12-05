import { describe, expect, it } from "vitest";
import { mountIsland } from "../src/Mount.ts";
import { recordingRenderer } from "./support/recordingRenderer.ts";

describe("mountIsland (ADR-QD-242, DVISL-02)", () => {
  it("mounts one host whose open shadow root and model reach the renderer, and unmount removes the host and closes the scope", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();

    const handle = mountIsland(element, {}, renderer);

    expect(element.children.length).toBe(1);
    const host = element.children[0];
    expect(host?.shadowRoot).not.toBeNull();
    expect(renderer.inputs.length).toBe(1);
    expect(renderer.inputs[0]?.root).toBe(host?.shadowRoot);
    expect(typeof renderer.inputs[0]?.model.timeline.getSnapshot).toBe("function");
    expect(renderer.finalized.count).toBe(0);

    handle.unmount();

    expect(element.children.length).toBe(0);
    expect(renderer.finalized.count).toBe(1);
  });
});
