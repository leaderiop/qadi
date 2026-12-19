/**
 * The on-demand mount and a subject that changes or a mount that ends while a probe or a load is in flight
 * (ADR-QD-245, DVPRE-03): an answer that settles late mounts nothing, and no answer is ever reused.
 *
 * `fetch` is stubbed, and each request waits for the test to release it, so a test decides what has settled
 * when the subject changes.
 */
import * as Effect from "effect/Effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Loads the dock's modules while this file is imported, before any test runs. A load made inside a test is
// credited to that test by the mutation run, which then counts every constant in the dock's modules as covered
// by it alone instead of as module-scope code the whole suite pins (stryker.devtools-ui.mjs, `ignoreStatic`).
import "../src/mount/Eager.ts";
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

/** Stubs `fetch`: the diagnostics route answers `status()` at once, and the requests it saw are counted. */
const stubAnswering = (status: () => number = () => 200) => {
  let requests = 0;
  vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
    const url = new URL(String(input));
    if (url.pathname !== DIAGNOSTICS) return Promise.resolve(new Response("", { status: 200 }));
    requests += 1;
    const code = status();
    return Promise.resolve(code === 200 ? ok() : new Response("", { status: code }));
  });
  return { requests: () => requests };
};

/** The mount over a counting `load`; `gate` holds the import until the test releases it. */
const makeMount = (gate?: Promise<void>) => {
  let loads = 0;
  const mount = makeOnDemandMount(async (): Promise<EagerModule> => {
    loads += 1;
    if (gate !== undefined) await gate;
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

const ok = () => new Response(BODY, { status: 200 });
const CHORD = { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true } as const;
const press = (): Promise<void> => inAct(() => void window.dispatchEvent(new KeyboardEvent("keydown", CHORD)));
/** One turn of the event loop and the microtasks behind it, with no clock: what a test reads after it has no wait to fail by. */
const flush = (): Promise<void> => inAct(async () => {});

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
    await flush();
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
    expect(outcomes).toEqual([]);

    // The late answer was given first, so a load it started would be counted before the new subject's own: exactly one
    // load, and one outcome, once the new subject's 200 has been heard.
    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    expect(loads()).toBe(1);
    expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Loaded"]);
    expect(element.children[0]?.shadowRoot?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();
  });

  it("DVPRE-03: a chord and open() during a held probe add no second probe, and the 200 loads once", async () => {
    const probes = stubHeld();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const handle = mountInto(mount, host(), { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });

    await press();
    await press();
    handle.open();
    expect(probes.length).toBe(1);

    probes[0]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    expect(loads()).toBe(1);
  });

  it("DVPRE-03: unmount during a held probe, then a 200, loads nothing", async () => {
    const probes = stubHeld();
    const { mount, loads } = makeMount();
    const element = host();
    const handle = mountInto(mount, element, { url: "/api" });

    await press();
    handle.unmount();
    probes[0]?.answer(ok());
    await flush();
    expect(loads()).toBe(0);

    // A second mount's own probe, answered after the late one, is the event that must follow it: the one load is its own.
    const outcomes: Array<DevtoolsLoad> = [];
    const next = host();
    mountInto(mount, next, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(loads()).toBe(1);
    expect(element.children.length).toBe(0);
    expect(next.children.length).toBe(1);
  });

  it("DVPRE-03: unmount during a held load, then the import resolving, mounts nothing and leaves the host empty", async () => {
    stubAnswering();
    let release = () => {};
    const { mount, loads } = makeMount(new Promise<void>((resolve) => (release = resolve)));
    const element = host();
    const handle = mountInto(mount, element, { url: "/api" });

    await press();
    await inAct(() => vi.waitFor(() => expect(loads()).toBe(1)));
    handle.unmount();
    release();
    await flush();
    expect(element.children.length).toBe(0);

    // The import has resolved, so a second mount loads at once: its Loaded outcome follows the late import's, and the
    // first element is still empty when it has.
    const outcomes: Array<DevtoolsLoad> = [];
    const next = host();
    mountInto(mount, next, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(loads()).toBe(2);
    expect(element.children.length).toBe(0);
    expect(next.children.length).toBe(1);
  });

  it("DVPRE-03: a subject change during a held load probes again and mounts only the new subject's dock", async () => {
    const requests = stubAnswering();
    let release = () => {};
    const { mount, loads } = makeMount(new Promise<void>((resolve) => (release = resolve)));
    const element = host();
    const outcomes: Array<DevtoolsLoad> = [];
    const options: MountDevtoolsOptions = { url: "/api", onLoad: (outcome) => outcomes.push(outcome) };
    const handle = mountInto(mount, element, { ...options, subjectKey: "alice" });

    await press();
    await inAct(() => vi.waitFor(() => expect(loads()).toBe(1)));
    handle.configure({ ...options, subjectKey: "bob" });
    expect(requests.requests()).toBe(2);
    await inAct(() => vi.waitFor(() => expect(loads()).toBe(2)));
    release();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(element.children.length).toBe(1);
  });
});

/** A probe held by the stub, with the address and headers it was made with. */
interface HeldAt extends Held {
  readonly path: string;
  readonly authorization: string | null;
  readonly credentials: RequestCredentials | undefined;
}

/** Stubs `fetch`: a probe of any base's diagnostics route is held, and every request's path is kept. */
const stubHeldAt = () => {
  const probes: Array<HeldAt> = [];
  const paths: Array<string> = [];
  vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    paths.push(url.pathname);
    if (!url.pathname.endsWith("/__diagnostics")) return Promise.resolve(new Response("", { status: 200 }));
    const authorization = new Headers(init?.headers).get("authorization");
    return new Promise((resolve) => probes.push({ answer: resolve, path: url.pathname, authorization, credentials: init?.credentials }));
  });
  return { probes, paths };
};

describe("the on-demand mount asks again when the probe's target changes during a probe (ADR-QD-245, DVPRE-03)", () => {
  it("DVPRE-03: a url changed during a probe probes the new url, ignores the old answer, and loads the dock over the new url only", async () => {
    const { probes, paths } = stubHeldAt();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const element = host();
    const onLoad = (outcome: DevtoolsLoad) => outcomes.push(outcome);
    const handle = mountInto(mount, element, { url: "/a", onLoad });

    await press();
    handle.configure({ url: "/b", onLoad });
    expect(probes.map((probe) => probe.path)).toEqual(["/a/__diagnostics", "/b/__diagnostics"]);

    probes[0]?.answer(ok());
    await inAct(async () => {});
    expect(loads()).toBe(0);
    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Loaded"]);
    expect(loads()).toBe(1);
    expect(element.children.length).toBe(1);
    expect(paths.filter((path) => path.startsWith("/a/")).length).toBe(1);
    expect(paths.some((path) => path === "/b/__decisions")).toBe(true);
  });

  it("DVPRE-03: a url removed during a probe cancels it, loads nothing, and a url given again probes on the next chord", async () => {
    const { probes } = stubHeldAt();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const element = host();
    const onLoad = (outcome: DevtoolsLoad) => outcomes.push(outcome);
    const handle = mountInto(mount, element, { url: "/a", onLoad });

    await press();
    handle.configure({ onLoad });
    probes[0]?.answer(ok());
    await inAct(async () => {});
    // The cancelled probe reports nothing; a chord with no url to ask is told as a probe that could not be made.
    expect(outcomes).toEqual([]);
    await press();
    expect(probes.length).toBe(1);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
    expect(outcomes).toEqual([{ _tag: "Failed", stage: "probe" }]);

    handle.configure({ url: "/b", onLoad });
    await press();
    expect(probes.map((probe) => probe.path)).toEqual(["/a/__diagnostics", "/b/__diagnostics"]);
    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));
    expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Failed", "Loaded"]);
    expect(loads()).toBe(1);
  });

  it("DVPRE-03: headers changed during a probe probe again with the new headers, and only that answer loads the dock", async () => {
    const { probes } = stubHeldAt();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const onLoad = (outcome: DevtoolsLoad) => outcomes.push(outcome);
    const handle = mountInto(mount, host(), { url: "/api", headers: Effect.succeed({ authorization: "old" }), onLoad });

    await press();
    handle.configure({ url: "/api", headers: Effect.succeed({ authorization: "new" }), onLoad });
    expect(probes.map((probe) => probe.authorization)).toEqual(["old", "new"]);

    probes[0]?.answer(ok());
    await inAct(async () => {});
    expect(loads()).toBe(0);
    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    expect(loads()).toBe(1);
  });

  it("DVPRE-03: credentials are the probe's, and credentials changed during a probe probe again with the new ones", async () => {
    const { probes } = stubHeldAt();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const onLoad = (outcome: DevtoolsLoad) => outcomes.push(outcome);
    const handle = mountInto(mount, host(), { url: "/api", onLoad });

    await press();
    handle.configure({ url: "/api", credentials: "include", onLoad });
    expect(probes.map((probe) => probe.credentials)).toEqual([undefined, "include"]);

    probes[0]?.answer(ok());
    await inAct(async () => {});
    expect(loads()).toBe(0);
    probes[1]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    expect(loads()).toBe(1);
  });

  it("DVPRE-03: a configure that changes neither the url nor the headers keeps the probe in flight", async () => {
    const { probes } = stubHeldAt();
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount } = makeMount();
    const onLoad = (outcome: DevtoolsLoad) => outcomes.push(outcome);
    const headers = Effect.succeed({ authorization: "same" });
    const handle = mountInto(mount, host(), { url: "/api", headers, onLoad });

    await press();
    handle.configure({ url: "/api/", headers, onLoad, shell: { theme: "dark" } });
    expect(probes.length).toBe(1);
    probes[0]?.answer(ok());
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
  });
});

/** A loaded dock whose mount the test can read and change the subject of. */
const loadedDock = async (status: () => number = () => 200) => {
  const route = stubAnswering(status);
  const outcomes: Array<DevtoolsLoad> = [];
  const { mount, loads } = makeMount();
  const element = host();
  const options: MountDevtoolsOptions = { url: "/api", subjectKey: "alice", onLoad: (outcome) => outcomes.push(outcome) };
  const handle = mountInto(mount, element, options);
  await press();
  await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
  const root = (): ShadowRoot | null => element.children[0]?.shadowRoot ?? null;
  return { route, outcomes, loads, element, handle, options, root };
};

describe("the production subject-change rows (ADR-QD-245, DVPRE-03)", () => {
  it("DVPRE-03: an open dock is torn down and probed again at once, and a 200 reopens it empty and Expanded", async () => {
    const { route, outcomes, loads, element, handle, options, root } = await loadedDock();
    const before = route.requests();

    handle.configure({ ...options, subjectKey: "bob" });
    expect(route.requests()).toBe(before + 1);
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));

    expect(loads()).toBe(2);
    expect(element.children.length).toBe(1);
    expect(root()?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();
  });

  it("DVPRE-03: an open dock whose new subject is refused leaves the page empty and Dormant, and the next chord probes again", async () => {
    let status = 200;
    const { route, outcomes, loads, element, handle, options } = await loadedDock(() => status);

    status = 403;
    await inAct(() => handle.configure({ ...options, subjectKey: "bob" }));
    await inAct(() => vi.waitFor(() => expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Loaded", "Refused"])));
    expect(element.children.length).toBe(0);
    const refused = route.requests();

    status = 200;
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(3)));
    expect(route.requests()).toBeGreaterThan(refused);
    expect(loads()).toBe(2);
    expect(element.children.length).toBe(1);
  });

  it("DVPRE-03: a collapsed pill is removed at once on a subject change and nothing is asked until the next chord", async () => {
    const { route, outcomes, element, handle, options } = await loadedDock();
    await press();
    expect(element.children[0]?.shadowRoot?.querySelector('[data-focus="pill"]')).not.toBeNull();
    const before = route.requests();

    await inAct(() => handle.configure({ ...options, subjectKey: "bob" }));
    expect(element.children.length).toBe(0);
    await flush();
    expect(route.requests()).toBe(before);
    expect(outcomes.length).toBe(1);

    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));
    expect(route.requests()).toBeGreaterThan(before);
  });

  it("DVPRE-03: a Dormant page and a subject change make no request and mount nothing", async () => {
    const route = stubAnswering();
    const { mount, loads } = makeMount();
    const element = host();
    const handle = mountInto(mount, element, { url: "/api", subjectKey: "alice" });

    handle.configure({ url: "/api", subjectKey: "bob" });
    await flush();

    expect(route.requests()).toBe(0);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);

    // The next chord is the event that must follow: the one request and the one load are its own.
    await press();
    await inAct(() => vi.waitFor(() => expect(loads()).toBe(1)));
    expect(route.requests()).toBeGreaterThanOrEqual(1);
  });

  it("DVPRE-03: an open dock that held focus returns it to the selected tab after a subject change, and one that did not leaves focus where it was", async () => {
    const { handle, options, root, outcomes } = await loadedDock();
    await inAct(() => vi.waitFor(() => expect(root()?.activeElement).toBe(root()?.querySelector(SELECTED))));

    await inAct(() => handle.configure({ ...options, subjectKey: "bob" }));
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));
    await inAct(() => vi.waitFor(() => expect(root()?.activeElement).toBe(root()?.querySelector(SELECTED))));

    const button = hostButton(document);
    button.focus();
    await inAct(() => handle.configure({ ...options, subjectKey: "carol" }));
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(3)));
    await firstCommit(root);

    expect(document.activeElement).toBe(button);
  });
});

const SELECTED = '[role="tab"][aria-selected="true"]';

/**
 * The dock's first commit has run, and so has any focus it hands on: the selected tab is drawn, and one task has passed
 * for the fiber the commit resumed. Focus waits on that commit and counts no frame (BEH-QD-1079).
 */
const firstCommit = async (root: () => ShadowRoot | null | undefined): Promise<void> => {
  await vi.waitFor(() => expect(root()?.querySelector(SELECTED)).not.toBeNull());
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
};

/** Mounts over a held probe with `focus` the element the page has focused at the chord. */
const focusCase = async (focused: (document: Document) => HTMLElement) => {
  const probes = stubHeld();
  const outcomes: Array<DevtoolsLoad> = [];
  const { mount } = makeMount();
  const element = host();
  mountInto(mount, element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
  focused(document).focus();
  window.dispatchEvent(new KeyboardEvent("keydown", CHORD));
  const finish = async () => {
    probes[0]?.answer(ok());
    await vi.waitFor(() => expect(outcomes.length).toBe(1));
  };
  return { element, finish };
};

const hostButton = (document: Document): HTMLElement => {
  const button = document.createElement("button");
  document.body.appendChild(button);
  hosts.push(button);
  return button;
};

describe("the focus rule after a lazy open (ADR-QD-245, DVPRE-03)", () => {
  // These cases wait on real frames, which `act` would hold back along with the dock's first draw.
  beforeEach(() => void Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false));
  afterEach(() => void Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true));

  it("DVPRE-03: focus still on the host button at the 200 goes to the selected tab", async () => {
    const { element, finish } = await focusCase(hostButton);
    await finish();
    const root = element.children[0]?.shadowRoot;
    await vi.waitFor(() => expect(root?.activeElement).toBe(root?.querySelector(SELECTED)));
    expect(root?.activeElement).not.toBeNull();
  });

  it("DVPRE-03: focus moved to a host input during the probe stays on the input", async () => {
    const { element, finish } = await focusCase(hostButton);
    const input = document.createElement("input");
    document.body.appendChild(input);
    hosts.push(input);
    input.focus();
    await finish();
    await firstCommit(() => element.children[0]?.shadowRoot);
    expect(element.children.length).toBe(1);
    expect(document.activeElement).toBe(input);
  });

  it("DVPRE-03: focus moved between two inputs of one host shadow root during the probe stays where it moved", async () => {
    const shadowHost = document.createElement("div");
    document.body.appendChild(shadowHost);
    hosts.push(shadowHost);
    const inner = shadowHost.attachShadow({ mode: "open" });
    const first = document.createElement("button");
    const second = document.createElement("input");
    inner.append(first, second);

    const { element, finish } = await focusCase(() => first);
    second.focus();
    await finish();
    await firstCommit(() => element.children[0]?.shadowRoot);

    expect(element.children.length).toBe(1);
    expect(inner.activeElement).toBe(second);
    expect(document.activeElement).toBe(shadowHost);
  });
});
