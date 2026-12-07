/**
 * The on-demand mount and a subject that changes or a mount that ends while a probe or a load is in flight
 * (ADR-QD-245, DVPRE-03): an answer that settles late mounts nothing, and no answer is ever reused.
 *
 * `fetch` is stubbed, and each request waits for the test to release it, so a test decides what has settled
 * when the subject changes.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DevtoolsHandle, DevtoolsLoad, MountDevtoolsOptions } from "../src/Options.ts";
import { makeOnDemandMount } from "../src/mount/OnDemand.ts";
import type { EagerModule } from "../src/mount/OnDemand.ts";
import { inAct } from "./dock/act.ts";

const handles: Array<DevtoolsHandle> = [];
const hosts: Array<HTMLElement> = [];

afterEach(() => {
  for (const handle of handles.splice(0)) handle.unmount();
  for (const host of hosts.splice(0)) host.remove();
  vi.unstubAllGlobals();
});

const DIAGNOSTICS = "/api/__diagnostics";
const BODY = JSON.stringify({ wiring: { _tag: "NotHanded" }, activity: [] });

/** A request the stub holds until the test answers it. */
interface Held {
  readonly answer: (response: Response) => void;
}

/** Stubs `fetch`: each probe of the diagnostics route is held, and the dock's own poll answers 200 at once. */
const stubHeld = () => {
  const probes: Array<Held> = [];
  vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
    const url = new URL(String(input));
    if (url.pathname !== DIAGNOSTICS) return Promise.resolve(new Response("", { status: 200 }));
    return new Promise((resolve) => probes.push({ answer: resolve }));
  });
  return probes;
};

const makeMount = () => {
  let loads = 0;
  const mount = makeOnDemandMount((): Promise<EagerModule> => {
    loads += 1;
    return import("../src/mount/Eager.ts");
  });
  return { mount, loads: () => loads };
};

const host = (): HTMLElement => {
  const element = document.createElement("div");
  document.body.appendChild(element);
  hosts.push(element);
  return element;
};

const mountInto = (
  mount: ReturnType<typeof makeMount>["mount"],
  element: HTMLElement,
  options: MountDevtoolsOptions,
) => {
  const handle = mount(element, options);
  handles.push(handle);
  return handle;
};

const CHORD = { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true } as const;
const press = (): Promise<void> => inAct(() => void window.dispatchEvent(new KeyboardEvent("keydown", CHORD)));
const ok = () => new Response(BODY, { status: 200 });
const settle = (): Promise<void> => inAct(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

describe("the on-demand mount ignores an answer that is not for the current subject (ADR-QD-245, DVPRE-03)", () => {
  it("DVPRE-03: a probe answered 200 after the subject changed loads nothing, and a fresh probe for the new subject loads once", async () => {
    const probes = stubHeld();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const element = host();
    const handle = mountInto(mount, element, {
      url: "/api",
      subjectKey: "alice",
      onLoad: (outcome) => outcomes.push(outcome),
    });

    await press();
    expect(probes.length).toBe(1);

    handle.configure({
      url: "/api",
      subjectKey: "bob",
      onLoad: (outcome) => outcomes.push(outcome),
    });
    expect(probes.length).toBe(2);

    probes[0]?.answer(ok());
    await settle();
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
    expect(outcomes).toEqual([]);

    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    expect(loads()).toBe(1);
    expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Loaded"]);
    expect(element.children[0]?.shadowRoot?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();
  });
});
