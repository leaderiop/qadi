import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import { describe, expect, it, vi } from "vitest";
import { mountIsland, nextFrame } from "../src/Mount.ts";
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

  it("refuses a second mount on one element with a message naming the element, and the first stays mounted", () => {
    const element = document.createElement("section");
    element.id = "dock-slot";
    document.body.appendChild(element);
    const first = recordingRenderer();
    const handle = mountIsland(element, {}, first);

    expect(() => mountIsland(element, {}, recordingRenderer())).toThrow(/SECTION#dock-slot/);
    expect(element.children.length).toBe(1);
    expect(first.finalized.count).toBe(0);

    handle.unmount();
  });

  it("allows mount, unmount, mount on one element and leaves exactly one host (a StrictMode remount)", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();

    mountIsland(element, {}, renderer).unmount();
    const second = mountIsland(element, {}, renderer);

    expect(element.children.length).toBe(1);
    expect(renderer.inputs.length).toBe(2);
    expect(renderer.finalized.count).toBe(1);
    second.unmount();
    expect(element.children.length).toBe(0);
    expect(renderer.finalized.count).toBe(2);
  });

  it("is safe to unmount twice, and a configure after unmount does nothing", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, {}, renderer);

    handle.unmount();
    expect(() => handle.unmount()).not.toThrow();
    expect(() => handle.configure({ capacity: 7 })).not.toThrow();

    expect(element.children.length).toBe(0);
    expect(renderer.finalized.count).toBe(1);
  });

  it("forwards a valid configure's model inputs to the model", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { capacity: 5 }, renderer);
    const model = renderer.inputs[0]?.model;
    expect(model?.timeline.getSnapshot().capacity).toBe(5);

    handle.configure({ capacity: 9, shell: { placement: "right" } });

    expect(model?.timeline.getSnapshot().capacity).toBe(9);
    handle.unmount();
  });

  it("refuses an untyped configure with an unknown placement before anything moves", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { capacity: 5 }, renderer);
    const model = renderer.inputs[0]?.model;

    expect(() => Reflect.apply(handle.configure, undefined, [{ capacity: 9, shell: { placement: "left" } }])).toThrow(
      /shell\.placement/,
    );

    expect(model?.timeline.getSnapshot().capacity).toBe(5);
    expect(element.children.length).toBe(1);
    handle.unmount();
  });

  it("refuses an invalid option at mount before it creates a host or records the element", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();

    expect(() => Reflect.apply(mountIsland, undefined, [element, { shell: { theme: "sepia" } }, renderer])).toThrow(
      /shell\.theme/,
    );

    expect(element.children.length).toBe(0);
    expect(renderer.inputs.length).toBe(0);
    mountIsland(element, {}, renderer).unmount();
  });

  it("surfaces a capacity the model refuses at mount, leaves no host and does not record the element", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();

    expect(() => mountIsland(element, { capacity: -1 }, renderer)).toThrow();

    expect(element.children.length).toBe(0);
    mountIsland(element, {}, renderer).unmount();
  });

  it("mints ids that are unique within one mount", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, {}, renderer);
    const ids = renderer.inputs[0]?.sessions.ids;

    expect(ids?.("tab")).toBe("tab-0");
    expect(ids?.("tab")).toBe("tab-1");
    expect(ids?.("row")).toBe("row-2");
    handle.unmount();
  });
});

describe("nextFrame (ADR-QD-242, DVISL-02)", () => {
  it("completes on the next animation frame", async () => {
    const frame = vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((callback) => {
      queueMicrotask(() => callback(0));
      return 7;
    });

    await Effect.runPromise(nextFrame);

    expect(frame).toHaveBeenCalledTimes(1);
    frame.mockRestore();
  });

  it("cancels the frame it asked for when interrupted", async () => {
    const frame = vi.spyOn(globalThis, "requestAnimationFrame").mockReturnValue(42);
    const cancel = vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => undefined);

    const fiber = Effect.runFork(nextFrame);
    await Effect.runPromise(Fiber.interrupt(fiber));

    expect(cancel).toHaveBeenCalledWith(42);
    frame.mockRestore();
    cancel.mockRestore();
  });
});
