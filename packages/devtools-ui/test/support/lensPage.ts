/**
 * A page for the lens tests: a registry of guards, a mounted island over it, and the stubs
 * happy-dom needs because it performs no layout and no hit testing.
 *
 * Every rect and every hit is recorded by the test that stubs it; nothing here measures.
 */
import { GatePolicy, gateWriterFor, hasPermission, makeGateRegistry, permission } from "@qadi/core";
import type { GateHandle, GateInstance, GateRegistry, GateState } from "@qadi/core";
import { mountIsland } from "../../src/Mount.ts";
import type { IslandInput } from "../../src/Mount.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "../../src/Options.ts";
import { recordingRenderer } from "./recordingRenderer.ts";

const read = permission("doc", "read");

/** One registered guard: the registry's handle and the instance it holds. */
export interface RegisteredGate {
  readonly handle: GateHandle;
  readonly instance: GateInstance;
}

/** A registry whose guards the test registers, and updates, itself. */
export const gatePage = (): {
  readonly registry: GateRegistry;
  readonly register: (id: string, element: object | undefined, state?: GateState, decisionId?: string) => RegisteredGate;
} => {
  const registry = makeGateRegistry();
  const writer = gateWriterFor(registry);
  if (writer === undefined) throw new Error("the registry has no writer");
  return {
    registry,
    register: (id, element, state = "Allowed", decisionId = undefined) => {
      const instance: GateInstance = {
        id,
        binding: "react",
        kind: "Can",
        policy: GatePolicy.Body({ policy: hasPermission(read) }),
        state,
        decisionId,
        resource: undefined,
        element,
      };
      return { handle: writer.register(instance), instance };
    },
  };
};

/** The island mounted over `options`, with a renderer that only records what it was handed. */
export const mountedPage = (
  options: MountDevtoolsOptions = {},
): { readonly handle: DevtoolsHandle; readonly input: IslandInput; readonly element: HTMLElement } => {
  const element = document.createElement("div");
  document.body.appendChild(element);
  const renderer = recordingRenderer();
  const handle = mountIsland(element, options, renderer);
  const input = renderer.inputs[0];
  if (input === undefined) throw new Error("the renderer was not handed an input");
  return { handle, input, element };
};

/** A marker that a test's page puts inside an open shadow root of its own. */
export const markerInShadow = (): { readonly host: HTMLElement; readonly root: ShadowRoot; readonly marker: HTMLElement } => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  const marker = document.createElement("span");
  root.appendChild(marker);
  return { host, root, marker };
};

/** What a `DOMRect` carries that the lens reads. */
export interface Rect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Makes every `Range` measure to `rect`, and answers the restore.
 *
 * The `Range` is what production measures and happy-dom's returns zeros, so the rect is stubbed
 * on the prototype for the arithmetic tests only.
 */
export const measuring = (rect: Rect): (() => void) => {
  const original = Range.prototype.getBoundingClientRect;
  Range.prototype.getBoundingClientRect = (): DOMRect => ({
    ...rect,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    x: rect.left,
    y: rect.top,
    toJSON: () => ({}),
  });
  return () => {
    Range.prototype.getBoundingClientRect = original;
  };
};

/**
 * Makes a scope's `elementsFromPoint` answer these elements, topmost first, and answers the restore.
 *
 * happy-dom has no hit testing, and its `Document` has no `elementsFromPoint` at all, so the
 * method is assigned as an own property.
 */
export const hitting = (scope: Document | ShadowRoot, elements: ReadonlyArray<Element>): (() => void) => {
  Object.defineProperty(scope, "elementsFromPoint", { value: () => [...elements], configurable: true, writable: true });
  return () => {
    Reflect.deleteProperty(scope, "elementsFromPoint");
  };
};
