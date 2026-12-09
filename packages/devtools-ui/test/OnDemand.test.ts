/**
 * The on-demand mount: nothing on the page, and nothing of the dock fetched, until the host's diagnostics route
 * answers an exact decodable 200 (ADR-QD-245, DVPRE-03).
 *
 * `fetch` is stubbed, so the probe is the request a browser would make, and `load` is a counting import of the
 * eager module, so a test reads how many times the dock's code was asked for.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
// Loads the dock's modules while this file is imported, before any test runs. A load made inside a test is
// credited to that test by the mutation run, which then counts every constant in the dock's modules as covered
// by it alone instead of as module-scope code the whole suite pins (stryker.devtools-ui.mjs, `ignoreStatic`).
import { mountOpened } from "../src/mount/Eager.ts";
import { sourceFromRecords } from "@qadi/devtools";
import type { IslandOptions } from "../src/IslandOptions.ts";
import type { DevtoolsHandle, DevtoolsLoad, MountDevtoolsOptions } from "../src/Options.ts";
import { makeOnDemandMount } from "../src/mount/OnDemand.ts";
import type { EagerModule } from "../src/mount/OnDemand.ts";
import { inAct } from "./dock/act.ts";
import { decisionRecord } from "./support/records.ts";
import { PINS_KEY } from "../src/PinStorage.ts";
import { pinOne, watchModels } from "./support/pinFixtures.ts";
import { within } from "./support/within.ts";

const handles: Array<DevtoolsHandle> = [];
const hosts: Array<HTMLElement> = [];

afterEach(() => {
  for (const handle of handles.splice(0)) handle.unmount();
  for (const host of hosts.splice(0)) host.remove();
  vi.unstubAllGlobals();
});

const DIAGNOSTICS = "/api/__diagnostics";

/** A body the diagnostics decoder accepts. */
const BODY = JSON.stringify({ wiring: { _tag: "NotHanded" }, activity: [] });

/** Stubs `fetch`: the diagnostics route answers `answer`, and the number of requests it saw is read back. */
const stubDiagnostics = (answer: () => Response | Promise<Response>) => {
  let requests = 0;
  vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
    const url = new URL(String(input));
    if (url.pathname !== DIAGNOSTICS) return Promise.resolve(new Response("", { status: 200 }));
    requests += 1;
    return Promise.resolve(answer());
  });
  return { requests: () => requests };
};

/** A counting `load` of the eager module, and the mount built over it. */
const makeMount = (loadModule: () => Promise<EagerModule> = () => import("../src/mount/Eager.ts")) => {
  let loads = 0;
  const mount = makeOnDemandMount(() => {
    loads += 1;
    return loadModule();
  });
  return { mount, loads: () => loads };
};

const host = (): HTMLElement => {
  const element = document.createElement("div");
  document.body.appendChild(element);
  hosts.push(element);
  return element;
};

const mountInto = (mount: ReturnType<typeof makeMount>["mount"], element: HTMLElement, options: MountDevtoolsOptions) => {
  const handle = mount(element, options);
  handles.push(handle);
  return handle;
};

/**
 * The errors the mount reports on a fresh microtask, where the page's own handler would see them: the test takes those
 * `wanted` ones instead of letting the runner count them as its own, and any other error still reaches the runner.
 */
const takeReported = (wanted: (error: unknown) => boolean): Array<unknown> => {
  const reported: Array<unknown> = [];
  const queue = globalThis.queueMicrotask;
  vi.stubGlobal("queueMicrotask", (task: () => void) =>
    queue(() => {
      try {
        task();
      } catch (error) {
        if (!wanted(error)) throw error;
        reported.push(error);
      }
    }),
  );
  return reported;
};

const CHORD = { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true } as const;

const press = (): Promise<void> => inAct(() => void window.dispatchEvent(new KeyboardEvent("keydown", CHORD)));

describe("the on-demand mount loads the dock only after a 200 (ADR-QD-245, DVPRE-03)", () => {
  it("DVPRE-03: draws nothing before the chord, then a 200 loads the chunk once and opens the dock Expanded", async () => {
    const route = stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const outcomes: Array<DevtoolsLoad> = [];
    let requestsAtLoad = -1;
    const { mount, loads } = makeMount(() => {
      requestsAtLoad = route.requests();
      return import("../src/mount/Eager.ts");
    });
    const element = host();

    mountInto(mount, element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });

    expect(element.children.length).toBe(0);
    expect(loads()).toBe(0);
    expect(route.requests()).toBe(0);

    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    // The probe came first; the dock's own poll is the requests after it.
    expect(requestsAtLoad).toBe(1);
    expect(loads()).toBe(1);
    expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Loaded"]);
    const root = element.children[0]?.shadowRoot;
    expect(root?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();
    expect(root?.querySelector('[data-focus="pill"]')).toBeNull();
  });

  it("DVPRE-03: a 403 loads nothing, leaves the host empty and tells onLoad Refused with the status", async () => {
    const route = stubDiagnostics(() => new Response("", { status: 403 }));
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const element = host();

    mountInto(mount, element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(route.requests()).toBe(1);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
    expect(outcomes).toEqual([{ _tag: "Refused", status: 403 }]);
  });

  it("DVPRE-03: an unreachable route is Failed at the probe and loads nothing", async () => {
    const outcomes: Array<DevtoolsLoad> = [];
    stubDiagnostics(() => Promise.reject(new TypeError("network down")));
    const { mount, loads } = makeMount();
    const element = host();

    mountInto(mount, element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(outcomes).toEqual([{ _tag: "Failed", stage: "probe" }]);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
  });

  it("DVPRE-03: a rejected import is Failed at the chunk, leaves the host empty, and the next chord probes again", async () => {
    const outcomes: Array<DevtoolsLoad> = [];
    const route = stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const { mount, loads } = makeMount(() => Promise.reject(new Error("chunk gone")));
    const element = host();

    mountInto(mount, element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));

    expect(outcomes).toEqual([
      { _tag: "Failed", stage: "chunk" },
      { _tag: "Failed", stage: "chunk" },
    ]);
    expect(route.requests()).toBe(2);
    expect(loads()).toBe(2);
    expect(element.children.length).toBe(0);
  });

  it("DVPRE-03: a headers effect that dies is Failed at the probe, makes no request, and the next chord probes again and loads", async () => {
    const outcomes: Array<DevtoolsLoad> = [];
    const route = stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const { mount, loads } = makeMount();
    const element = host();
    let dying = true;
    const headers = Effect.suspend(() => (dying ? Effect.die("token store gone") : Effect.succeed({})));

    mountInto(mount, element, { url: "/api", headers, onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(outcomes).toEqual([{ _tag: "Failed", stage: "probe" }]);
    expect(route.requests()).toBe(0);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);

    dying = false;
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));
    expect(outcomes.map((outcome) => outcome._tag)).toEqual(["Failed", "Loaded"]);
    expect(loads()).toBe(1);
  });

  it("DVPRE-03: without a url the chord and open() tell onLoad Failed at the probe, and still no request is made and nothing loads", async () => {
    const route = stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const element = host();

    const handle = mountInto(mount, element, { onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    handle.open();

    expect(outcomes).toEqual([
      { _tag: "Failed", stage: "probe" },
      { _tag: "Failed", stage: "probe" },
    ]);
    expect(route.requests()).toBe(0);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
  });

  it("DVPRE-03: without a url the chord and open() do nothing and no request is made", async () => {
    const route = stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const { mount, loads } = makeMount();
    const element = host();

    const handle = mountInto(mount, element, {});
    await press();
    handle.open();

    expect(route.requests()).toBe(0);
    expect(loads()).toBe(0);
    expect(element.children.length).toBe(0);
  });
});

/** Counts the `keydown` listeners on `window` that are live now, through a spy over add and remove. */
const spyKeydownListeners = () => {
  const live = new Set<EventListenerOrEventListenerObject>();
  const realAdd = window.addEventListener.bind(window);
  const realRemove = window.removeEventListener.bind(window);
  const add = vi.spyOn(window, "addEventListener").mockImplementation((type, listener, options) => {
    if (type === "keydown" && listener !== null) live.add(listener);
    return realAdd(type, listener, options);
  });
  const remove = vi.spyOn(window, "removeEventListener").mockImplementation((type, listener, options) => {
    if (type === "keydown" && listener !== null) live.delete(listener);
    return realRemove(type, listener, options);
  });
  return {
    count: () => live.size,
    restore: () => {
      add.mockRestore();
      remove.mockRestore();
    },
  };
};

const loaded = async (options: MountDevtoolsOptions = {}) => {
  const route = stubDiagnostics(() => new Response(BODY, { status: 200 }));
  const outcomes: Array<DevtoolsLoad> = [];
  const { mount, loads } = makeMount();
  const element = host();
  const handle = mountInto(mount, element, { url: "/api", onLoad: (outcome) => outcomes.push(outcome), ...options });
  return { route, outcomes, loads, element, handle };
};

describe("the on-demand mount after a load (ADR-QD-245, DVPRE-03)", () => {
  it("DVPRE-03: one dock keydown listener remains after the load, and the chord collapses and reopens it with no new probe", async () => {
    const spy = spyKeydownListeners();
    try {
      const { outcomes, loads, element } = await loaded();
      expect(spy.count()).toBe(1);

      await press();
      await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
      expect(spy.count()).toBe(1);

      const root = element.children[0]?.shadowRoot;
      await press();
      expect(root?.querySelector('[data-focus="pill"]')).not.toBeNull();
      await press();
      expect(root?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();

      expect(loads()).toBe(1);
      expect(outcomes.length).toBe(1);
      expect(spy.count()).toBe(1);
    } finally {
      spy.restore();
    }
  });

  it("DVPRE-03: open() on a Dormant mount probes like the chord, and on the open dock changes nothing", async () => {
    const { outcomes, loads, element, handle } = await loaded();

    handle.open();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    const root = element.children[0]?.shadowRoot;
    handle.open();
    await inAct(async () => {});

    expect(loads()).toBe(1);
    expect(outcomes.length).toBe(1);
    expect(root?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();
    expect(root?.querySelector('[data-focus="pill"]')).toBeNull();
  });

  it("DVPRE-03: a 403 is not retried by itself, and the next chord probes again", async () => {
    const route = stubDiagnostics(() => new Response("", { status: 403 }));
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount } = makeMount();
    mountInto(mount, host(), { url: "/api", onLoad: (outcome) => outcomes.push(outcome) });

    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    expect(route.requests()).toBe(1);

    // A request the 403 started on its own would have come before the chord's, so the count after it is exactly two.
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(2)));
    expect(route.requests()).toBe(2);
  });

  it("DVPRE-03: a host onLoad that throws leaves the mount in the state its outcome names", async () => {
    let status = 403;
    const route = stubDiagnostics(() => new Response(status === 200 ? BODY : "", { status }));
    let heard = 0;
    const { mount, loads } = makeMount();
    const element = host();
    const hostError = new Error("host callback");
    const reported = takeReported((error) => error === hostError);
    mountInto(mount, element, {
      url: "/api",
      onLoad: () => {
        heard += 1;
        throw hostError;
      },
    });

    await press();
    await inAct(() => vi.waitFor(() => expect(heard).toBe(1)));
    status = 200;
    await press();
    await inAct(() => vi.waitFor(() => expect(heard).toBe(2)));

    expect(route.requests()).toBeGreaterThanOrEqual(2);
    expect(loads()).toBe(1);
    expect(element.children[0]?.shadowRoot?.querySelector('[role="tab"][aria-selected="true"]')).not.toBeNull();
    await vi.waitFor(() => expect(reported).toEqual([hostError, hostError]));
  });

  it("DVPRE-03: a model that refuses the options at load is Failed at the options stage, leaves the host empty, and its error reaches the page's handler", async () => {
    stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const reported = takeReported((error) => error instanceof Error && /capacity/.test(error.message));
    const outcomes: Array<DevtoolsLoad> = [];
    const { mount, loads } = makeMount();
    const element = host();

    mountInto(mount, element, { url: "/api", capacity: -1, onLoad: (outcome) => outcomes.push(outcome) });
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(outcomes).toEqual([{ _tag: "Failed", stage: "options" }]);
    expect(loads()).toBe(1);
    expect(element.children.length).toBe(0);
    await vi.waitFor(() => expect(reported.length).toBe(1));
  });

  it("DVPRE-03: configure before the load is kept and the loaded dock shows that source's records", async () => {
    const { outcomes, element, handle } = await loaded();
    handle.configure({
      url: "/api",
      onLoad: (outcome) => outcomes.push(outcome),
      source: sourceFromRecords([decisionRecord({ evaluationId: "early-row" })]),
    });
    expect(element.children.length).toBe(0);

    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    const root = element.children[0]?.shadowRoot;
    if (root === null || root === undefined) throw new Error("the dock did not mount");
    await inAct(() => vi.waitFor(() => expect(rowsOf(root)).toBe(1)));
  });

  it("DVPRE-03: the page pause handed at the first mount reaches the dock that opens after a configure which names none", async () => {
    stubDiagnostics(() => new Response(BODY, { status: 200 }));
    const outcomes: Array<DevtoolsLoad> = [];
    let handed: IslandOptions | undefined;
    const { mount } = makeMount(async () => {
      const eager = await import("../src/mount/Eager.ts");
      return {
        ...eager,
        mountOpened: (element, options, focusIf) => {
          handed = options;
          return eager.mountOpened(element, options, focusIf);
        },
      };
    });
    const page = { latest: () => new Map(), pauseAt: () => Effect.succeed({ unshown: 0, topLayer: false }), resume: Effect.void };
    const handle = mount(host(), { url: "/api", page, onLoad: (outcome) => outcomes.push(outcome) });
    handles.push(handle);
    handle.configure({ url: "/api", onLoad: (outcome) => outcomes.push(outcome) });

    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));

    expect(handed?.page).toBe(page);
  });

  it("DVPRE-03: configure after the load reaches the loaded dock", async () => {
    const { outcomes, element, handle } = await loaded();
    await press();
    await inAct(() => vi.waitFor(() => expect(outcomes.length).toBe(1)));
    const root = element.children[0]?.shadowRoot;
    if (root === null || root === undefined) throw new Error("the dock did not mount");
    expect(rowsOf(root)).toBe(0);

    await inAct(() =>
      handle.configure({
        url: "/api",
        onLoad: (outcome) => outcomes.push(outcome),
        source: sourceFromRecords([decisionRecord({ evaluationId: "late-row" })]),
      }),
    );
    await inAct(() => vi.waitFor(() => expect(rowsOf(root)).toBe(1)));
  });
});

/** The body rows of the log grid in `root`: every `row` but the header. */
const rowsOf = (root: ShadowRoot): number =>
  within(root)
    .queryAllByRole("row")
    .filter((row) => row.getAttribute("aria-rowindex") !== "1").length;

describe("the on-demand mount's pins (ADR-QD-247, T-125-35)", () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("a pin made in the dock the route opened is written to sessionStorage, and localStorage holds no pins key", () => {
    const models = watchModels();
    const element = host();
    const handle = mountOpened(element, {}, () => true);
    handles.push(handle);

    const made = pinOne(models.latest());

    expect(made?._tag).toBe("Pinned");
    expect(sessionStorage.getItem(PINS_KEY)).not.toBeNull();
    expect(localStorage.getItem(PINS_KEY)).toBeNull();
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it("a pin survives the dock being mounted again in the same tab", () => {
    const models = watchModels();
    const element = host();
    const first = mountOpened(element, {}, () => true);
    pinOne(models.latest());
    first.unmount();

    handles.push(mountOpened(element, {}, () => true));

    expect(models.latest().pins.getSnapshot().rows.length).toBe(1);
  });
});
