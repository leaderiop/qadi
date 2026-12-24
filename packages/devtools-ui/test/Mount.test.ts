import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Stream from "effect/Stream";
import { afterEach, describe, expect, it, vi } from "vitest";
import { role } from "@qadi/core";
import { decodeStoredPins, entryKey } from "@qadi/devtools";
import type { PinStorageMode } from "@qadi/devtools";
import { mountDevtools } from "../src/mount/Eager.ts";
import { mountIsland as mountOnce, nextFrame } from "../src/Mount.ts";
import type { DevtoolsHandle } from "../src/Options.ts";
import { PINS_KEY } from "../src/PinStorage.ts";
import { PREFERENCES_KEY } from "../src/Preferences.ts";
import { ResizeOutcome, ShellState, sizeBounds } from "../src/state/Shell.ts";
import { inAct } from "./dock/act.ts";
import { deniedRecord } from "./support/denials.ts";
import { mountDock } from "./support/mountDock.ts";
import { pinOne, watchModels } from "./support/pinFixtures.ts";
import { recordingRenderer } from "./support/recordingRenderer.ts";
import { eventStream } from "./support/streams.ts";
import { stubSeam } from "./support/stubSeam.ts";

// Every mount a test makes is released after it, with its mocks and its elements, so one failing case leaves no
// dock, key listener or element for the cases that follow. `unmount` is idempotent, so a test may unmount itself.
const handles: Array<DevtoolsHandle> = [];
const mountIsland = (
  element: Parameters<typeof mountOnce>[0],
  options: Parameters<typeof mountOnce>[1],
  renderer: Parameters<typeof mountOnce>[2],
  pins: PinStorageMode = "Browser",
) => {
  const handle = mountOnce(element, options, renderer, pins);
  handles.push(handle);
  return handle;
};

afterEach(() => {
  for (const handle of handles.splice(0)) handle.unmount();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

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

  it("names an element with no id by its tag alone in that refusal", () => {
    const element = document.createElement("section");
    document.body.appendChild(element);
    mountIsland(element, {}, recordingRenderer());

    expect(() => mountIsland(element, {}, recordingRenderer())).toThrow("mountIsland: SECTION already holds");
  });

  it.each([
    ["circular", [role({ name: "a", inherits: [role({ name: "b" })] }), role({ name: "b", inherits: [role({ name: "a" })] })]],
    ["duplicate", [role({ name: "a" }), role({ name: "a", inherits: [role({ name: "b" })] })]],
  ] as const)("mounts over a catalogue whose roles are %s, naming no dropped parent", (_kind, roles) => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();

    mountIsland(element, { catalogue: { roles } }, renderer);

    expect(renderer.inputs[0]?.sessions.unknownParents.getSnapshot()).toEqual([]);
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

  it("an old handle's second unmount leaves a newer mount of the same element recorded", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const first = mountIsland(element, {}, renderer);
    first.unmount();
    const second = mountIsland(element, {}, renderer);

    first.unmount();

    expect(() => mountIsland(element, {}, recordingRenderer())).toThrow(/already holds a mounted dock/);
    expect(element.children.length).toBe(1);
    second.unmount();
  });

  it("a configure after unmount validates nothing and moves nothing", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { capacity: 5 }, renderer);
    const model = renderer.inputs[0]?.model;
    handle.unmount();

    expect(() => Reflect.apply(handle.configure, undefined, [{ capacity: 9, shell: { placement: "left" } }])).not.toThrow();

    expect(model?.timeline.getSnapshot().capacity).toBe(5);
  });

  it("applies a host's changed shell theme and placement on configure, and leaves an unchanged one to the user", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { shell: { theme: "light" } }, renderer);
    const shell = renderer.inputs[0]?.sessions.shell;
    if (shell === undefined) throw new Error("the renderer was not handed its sessions");

    handle.configure({ shell: { theme: "dark", placement: "right" } });

    expect(shell.theme.getSnapshot()).toBe("dark");
    shell.toggle();
    expect(shell.state.getSnapshot()).toMatchObject({ _tag: "Open", placement: "right" });

    shell.cycleTheme();
    handle.configure({ shell: { theme: "dark", placement: "right" } });

    expect(shell.theme.getSnapshot()).toBe("system");
    handle.configure({ shell: { theme: "light", placement: "bottom" } });
    expect(shell.theme.getSnapshot()).toBe("light");
    expect(shell.state.getSnapshot()).toMatchObject({ _tag: "Open", placement: "bottom" });
    handle.unmount();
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

  it("hands a subject directory to the model and never calls it at mount, on a configure or by the page (ADR-QD-248, BEH-QD-1021, T-126-62)", async () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const list = vi.fn(() => Effect.succeed([]));
    const subjects = { list };
    const handle = mountIsland(element, { subjects }, renderer);
    handle.configure({ subjects });
    handle.configure({ subjects: { list }, capacity: 9 });
    await inAct(async () => {});
    expect(list).not.toHaveBeenCalled();

    // The model holds the very directory, so the viewer's own press reads it, once, and nothing else does.
    renderer.inputs[0]?.model.matrix.loadDirectory();
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(1));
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

  it("a new subject whose inputs the model refuses throws the model's own error, and the drawn dock stays", () => {
    const refusalOf = (act: () => void): unknown => {
      try {
        act();
      } catch (error) {
        return error;
      }
      throw new Error("expected a refusal");
    };
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const atMount = refusalOf(() => mountIsland(element, { capacity: -1 }, renderer));
    const handle = mountIsland(element, { subjectKey: "first", capacity: 5 }, renderer);

    expect(refusalOf(() => handle.configure({ subjectKey: "second", capacity: -1 }))).toEqual(atMount);

    expect(renderer.inputs.length).toBe(1);
    expect(renderer.finalized.count).toBe(0);
    handle.configure({ subjectKey: "first", capacity: 7 });
    expect(renderer.inputs[0]?.model.timeline.getSnapshot().capacity).toBe(7);
  });

  it("surfaces a defect the renderer raises while mounting, leaves no host and does not record the element", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const broken = { render: () => Effect.die(new Error("the renderer blew up")) };

    expect(() => mountIsland(element, {}, broken)).toThrow("the renderer blew up");

    expect(element.children.length).toBe(0);
    mountIsland(element, {}, recordingRenderer()).unmount();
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

describe("the mount's sessions: preferences and the toggle (DVISL-02, ADR-QD-242)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const mountedWith = (options: Parameters<typeof mountIsland>[1] = {}) => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, options, renderer);
    const sessions = renderer.inputs[0]?.sessions;
    if (sessions === undefined) throw new Error("the renderer was not handed its sessions");
    return { handle, sessions, element };
  };

  const countToggles = (stream: Stream.Stream<void>) => {
    const seen = { count: 0 };
    const fiber = Effect.runFork(Stream.runForEach(stream, () => Effect.sync(() => void (seen.count += 1))));
    return { seen, stop: () => Effect.runFork(Fiber.interrupt(fiber)) };
  };

  it("hands the renderer the toggle chord it listens for: the host's, or the default", () => {
    const named = mountedWith({ shell: { toggleKey: { code: "KeyD", ctrl: true } } });
    expect(named.sessions.toggleKey).toEqual({ code: "KeyD", ctrl: true });
    named.handle.unmount();

    const defaulted = mountedWith();
    expect(defaulted.sessions.toggleKey).toEqual({ code: "KeyQ", alt: true, shift: true });
    defaulted.handle.unmount();
  });

  it("hands the renderer the preferences the storage held at mount", () => {
    localStorage.setItem(PREFERENCES_KEY, '{"v":1,"placement":"right","size":400,"theme":"light"}');

    const { handle, sessions } = mountedWith();

    expect(sessions.preferences).toEqual({ placement: "right", size: 400, theme: "light" });
    handle.unmount();
  });

  it("mounts with no preferences when nothing, or something unusable, is stored", () => {
    const empty = mountedWith();
    expect(empty.sessions.preferences).toBeUndefined();
    empty.handle.unmount();
    localStorage.setItem(PREFERENCES_KEY, '{"v":9}');

    const { handle, sessions } = mountedWith();

    expect(sessions.preferences).toBeUndefined();
    handle.unmount();
  });

  it("still mounts when reading or writing the storage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });

    const { handle, sessions, element } = mountedWith();

    expect(element.children.length).toBe(1);
    expect(sessions.preferences).toBeUndefined();
    expect(() => Effect.runSync(sessions.writePreferences({ placement: "bottom", size: 320, theme: "dark" }))).not.toThrow();
    handle.unmount();
  });

  it("writes the three preferences to the preferences key", () => {
    const { handle, sessions } = mountedWith();

    Effect.runSync(sessions.writePreferences({ placement: "right", size: 512, theme: "dark" }));

    expect(JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? "null")).toEqual({
      v: 1,
      placement: "right",
      size: 512,
      theme: "dark",
    });
    handle.unmount();
  });

  it("publishes one toggle per press of the default chord, and none for another key", async () => {
    const { handle, sessions } = mountedWith();
    const { seen, stop } = countToggles(sessions.toggles);

    document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", altKey: true, shiftKey: true, bubbles: true }));

    await vi.waitFor(() => expect(seen.count).toBe(1));
    stop();
    handle.unmount();
  });

  it("uses the host's toggle key instead of the default", async () => {
    const { handle, sessions } = mountedWith({ shell: { toggleKey: { code: "KeyD", ctrl: true } } });
    const { seen, stop } = countToggles(sessions.toggles);

    document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyD", ctrlKey: true, bubbles: true }));

    await vi.waitFor(() => expect(seen.count).toBe(1));
    stop();
    handle.unmount();
  });

  it("releases the key listener on unmount", async () => {
    const { handle, sessions } = mountedWith();
    const { seen, stop } = countToggles(sessions.toggles);
    handle.unmount();

    const event = new KeyboardEvent("keydown", { code: "KeyQ", altKey: true, shiftKey: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    await Promise.resolve();

    expect(seen.count).toBe(0);
    expect(event.defaultPrevented).toBe(false);
    stop();
  });
});

describe("the mount's shell cell (DVISL-02, ADR-QD-242)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const press = (init: KeyboardEventInit = { code: "KeyQ", altKey: true, shiftKey: true }) =>
    document.body.dispatchEvent(new KeyboardEvent("keydown", { ...init, bubbles: true }));

  const mounted = (options: Parameters<typeof mountIsland>[1] = {}) => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, options, renderer);
    const input = renderer.inputs[0];
    if (input === undefined) throw new Error("the renderer was not handed its input");
    return { handle, sessions: input.sessions, host: element.children[0] };
  };

  it("starts collapsed, opens on the toggle key with the stored placement and size, and collapses on the second press", () => {
    localStorage.setItem(PREFERENCES_KEY, '{"v":1,"placement":"right","size":400,"theme":"system"}');
    const { handle, sessions } = mounted();

    expect(ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())).toBe(true);
    press();
    expect(sessions.shell.state.getSnapshot()).toEqual(ShellState.Open({ placement: "right", size: 400 }));
    press();
    expect(ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())).toBe(true);
    handle.unmount();
  });

  it("never restores the open state: a stored page reopened starts collapsed", () => {
    const first = mounted();
    press();
    Effect.runSync(first.sessions.writePreferences({ placement: "bottom", size: 320, theme: "system" }));
    first.handle.unmount();

    const second = mounted();

    expect(ShellState.$is("Collapsed")(second.sessions.shell.state.getSnapshot())).toBe(true);
    second.handle.unmount();
  });

  it("opens with the host's placement when nothing is stored, and with the stored one when both exist", () => {
    const hosted = mounted({ shell: { placement: "right" } });
    press();
    expect(hosted.sessions.shell.state.getSnapshot()).toEqual(ShellState.Open({ placement: "right", size: 420 }));
    hosted.handle.unmount();
    localStorage.setItem(PREFERENCES_KEY, '{"v":1,"placement":"bottom","size":200,"theme":"system"}');

    const both = mounted({ shell: { placement: "right" } });
    press();

    expect(both.sessions.shell.state.getSnapshot()).toEqual(ShellState.Open({ placement: "bottom", size: 200 }));
    both.handle.unmount();
  });

  it("clamps a stored size into the viewport's bounds when it opens", () => {
    localStorage.setItem(PREFERENCES_KEY, '{"v":1,"placement":"bottom","size":100000,"theme":"system"}');
    const { handle, sessions } = mounted();

    press();

    const { max } = sizeBounds("bottom", { width: window.innerWidth, height: window.innerHeight });
    expect(sessions.shell.state.getSnapshot()).toEqual(ShellState.Open({ placement: "bottom", size: max }));
    handle.unmount();
  });

  it("writes placement, size and theme on place, resize and cycleTheme, and nothing for a refused resize", () => {
    const { handle, sessions } = mounted();
    const stored = () => JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? "null");
    press();

    sessions.shell.place("right");
    expect(stored()).toEqual({ v: 1, placement: "right", size: 420, theme: "system" });
    expect(ResizeOutcome.$is("Resized")(sessions.shell.resize(500))).toBe(true);
    expect(stored()).toEqual({ v: 1, placement: "right", size: 500, theme: "system" });
    sessions.shell.cycleTheme();
    expect(stored()).toEqual({ v: 1, placement: "right", size: 500, theme: "light" });
    expect(ResizeOutcome.$is("OutOfBounds")(sessions.shell.resize(119))).toBe(true);
    expect(stored()).toEqual({ v: 1, placement: "right", size: 500, theme: "light" });
    expect(sessions.shell.state.getSnapshot()).toEqual(ShellState.Open({ placement: "right", size: 500 }));
    handle.unmount();
  });

  it("collapses on the collapse command", () => {
    const { handle, sessions } = mounted();
    press();

    sessions.shell.collapse();

    expect(ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())).toBe(true);
    handle.unmount();
  });

  it("sets data-theme on the host for light and dark and removes it for system", () => {
    localStorage.setItem(PREFERENCES_KEY, '{"v":1,"placement":"bottom","size":320,"theme":"dark"}');
    const { handle, sessions, host } = mounted();
    expect(host?.getAttribute("data-theme")).toBe("dark");

    sessions.shell.cycleTheme();
    expect(host?.hasAttribute("data-theme")).toBe(false);
    sessions.shell.cycleTheme();
    expect(host?.getAttribute("data-theme")).toBe("light");
    handle.unmount();
  });

  it("stops the shell listening once unmounted", () => {
    const { handle, sessions } = mounted();
    handle.unmount();

    press();

    expect(ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())).toBe(true);
  });

  it.each([
    ["MacIntel", undefined, true],
    ["Win32", undefined, false],
    ["Linux x86_64", { platform: "macOS" }, true],
    ["MacIntel", { platform: "Windows" }, false],
    ["iPhone", { platform: 7 }, true],
  ])("reads isMac from platform %s and userAgentData %j", (platform, userAgentData, expected) => {
    vi.stubGlobal("navigator", { platform, userAgentData });
    const { handle, sessions } = mounted();

    expect(sessions.isMac).toBe(expected);
    handle.unmount();
  });
});

describe("the handle's open (ADR-QD-245, DVPRE-02)", () => {
  const selectedTab = (root: ShadowRoot) => root.querySelector("[role=tab][aria-selected=true]");

  it("opens a collapsed dock Expanded and focuses the selected tab", async () => {
    const dock = await inAct(() => mountDock());
    expect(ShellState.$is("Collapsed")(dock.sessions.shell.state.getSnapshot())).toBe(true);

    await inAct(() => dock.handle.open());

    expect(ShellState.$is("Open")(dock.sessions.shell.state.getSnapshot())).toBe(true);
    expect(dock.root.activeElement).toBe(selectedTab(dock.root));
    expect(dock.root.activeElement?.getAttribute("role")).toBe("tab");
  });

  it("changes nothing on an open dock: the same tab stays selected and focus does not move", async () => {
    const dock = await inAct(() => mountDock());
    await inAct(() => dock.handle.open());
    await inAct(() => dock.within.getByRole("tab", "Services").click());
    const before = dock.sessions.shell.state.getSnapshot();
    const focused = dock.root.activeElement;

    await inAct(() => dock.handle.open());

    expect(dock.sessions.shell.state.getSnapshot()).toBe(before);
    expect(dock.root.activeElement).toBe(focused);
    expect(selectedTab(dock.root)?.textContent).toBe("Services");
  });

  it("does nothing, and throws nothing, after unmount", async () => {
    const dock = await inAct(() => mountDock());
    const { handle, sessions } = dock;
    await inAct(() => handle.unmount());

    expect(() => handle.open()).not.toThrow();
    expect(ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())).toBe(true);
  });
});

describe("the mount's pins (ADR-QD-247, INV-QD-490)", () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("a pin made in a mounted dock is stored under the pins key and is there after the dock is mounted again", () => {
    const models = watchModels();
    const element = document.createElement("div");
    document.body.appendChild(element);
    const first = mountDevtools(element, {});
    handles.push(first);

    const made = pinOne(models.latest());
    first.unmount();

    expect(made?._tag).toBe("Pinned");
    const stored = decodeStoredPins(localStorage.getItem(PINS_KEY));
    if (stored._tag !== "Stored") throw new Error(`the pins key held ${stored._tag}`);
    expect(stored.pins.length).toBe(1);
    const second = mountDevtools(element, {});
    handles.push(second);
    expect(models.latest().pins.getSnapshot().rows.map(({ pin }) => pin)).toEqual(stored.pins);
    expect(models.latest().pins.getSnapshot().storage._tag).toBe("Stored");
  });
});

describe("the mount probes every capability once per poll (ADR-QD-246, ADR-QD-248, DVEXR-02)", () => {
  afterEach(() => vi.unstubAllGlobals());

  const DIAGNOSTICS_BODY = JSON.stringify({
    wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
    activity: [],
    environment: "Server",
    epoch: 7,
  });
  const until = (check: () => void): Promise<void> => inAct(() => vi.waitFor(check));
  const grantTags = (grants: { readonly [capability: string]: { readonly _tag: string } }) =>
    Object.fromEntries(Object.entries(grants).map(([capability, grant]) => [capability, grant._tag]));

  /** Stubs `fetch`: each server answers diagnostics 200 and each capability's route by `answer(path)`. */
  const stubServers = (answer: (path: string) => Promise<Response>) => {
    const paths: Array<string> = [];
    vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
      const url = new URL(String(input));
      paths.push(url.pathname);
      if (url.pathname.endsWith("/__decisions")) return Promise.resolve(eventStream([]));
      if (url.pathname.endsWith("/__diagnostics")) return Promise.resolve(new Response(DIAGNOSTICS_BODY, { status: 200 }));
      return answer(url.pathname);
    });
    return paths;
  };
  const noContent = () => Promise.resolve(new Response(null, { status: 204 }));
  const refused = () => Promise.resolve(new Response(null, { status: 403 }));

  const mountPolling = (url: string, diagnostics = { intervalMillis: 20 }) => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { url, diagnostics }, renderer);
    const model = renderer.inputs[0]?.model;
    if (model === undefined) throw new Error("the renderer was not handed a model");
    return { handle, model };
  };

  /** Longer than any test, so a poll asks once. */
  const ONE_POLL = { intervalMillis: 600_000 };

  it("a grant reaches the model on its own, with no second poll to carry it", async () => {
    const asked = stubServers(() => noContent());
    const { model } = mountPolling("/api", ONE_POLL);

    await until(() => expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "Granted", whoCan: "Granted", whyNot: "Granted" }));
    expect(asked.filter((path) => path === "/api/__diagnostics").length).toBe(1);
  });

  it("a configure that names the same server asks it nothing again", async () => {
    const asked = stubServers(() => noContent());
    const { handle, model } = mountPolling("/api", ONE_POLL);
    const granted = { remedies: "Granted", whoCan: "Granted", whyNot: "Granted" };
    await until(() => expect(grantTags(model.grants.getSnapshot())).toEqual(granted));
    const before = asked.length;

    handle.configure({ url: "/api", diagnostics: ONE_POLL });
    await inAct(() => new Promise<void>((done) => setTimeout(done, 60)));

    expect(asked.slice(before)).toEqual([]);
    expect(grantTags(model.grants.getSnapshot())).toEqual(granted);
  });

  it("a reading is shown while the probes still wait, and withdrawn when the server stops answering", async () => {
    stubServers(() => new Promise<Response>(() => {}));
    const stubbed = globalThis.fetch;
    let up = true;
    vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> =>
      !up && String(input).endsWith("/__diagnostics") ? refused() : stubbed(input, init),
    );
    const { model } = mountPolling("/api");
    const wiring = () => model.diagnostics.getSnapshot().reading.wiring;
    const before = wiring();
    const served = JSON.parse(DIAGNOSTICS_BODY).wiring;
    expect(before).not.toEqual(served);

    await until(() => expect(wiring()).toEqual(served));
    up = false;
    await until(() => expect(wiring()).toEqual(before));
  });

  it("a 204 at the who-can route and a 403 at the remedies route grant who-can only", async () => {
    stubServers((path) => (path.endsWith("/__who-can") ? noContent() : refused()));

    const { model } = mountPolling("/api");

    await until(() => expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "NotGranted", whoCan: "Granted", whyNot: "NotGranted" }));
  });

  it("a probe's answer for a replaced poll is dropped: the new server is not granted by the old one", async () => {
    const release: Array<() => void> = [];
    stubServers((path) =>
      path.startsWith("/old/")
        ? new Promise<Response>((resolve) => release.push(() => resolve(new Response(null, { status: 204 }))))
        : new Promise<Response>(() => {}),
    );
    const { handle, model } = mountPolling("/old");
    await until(() => expect(release.length).toBeGreaterThan(0));

    handle.configure({ url: "/new", diagnostics: { intervalMillis: 20 } });
    for (const resolve of release) resolve();
    await inAct(() => new Promise<void>((done) => setTimeout(done, 120)));

    expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "NotGranted", whoCan: "NotGranted", whyNot: "NotGranted" });
  });

  it("a probe still waiting when the poll is replaced is aborted, so no request to the old server is left open", async () => {
    stubServers(() => new Promise<Response>(() => {}));
    const stubbed = globalThis.fetch;
    const probes: Array<AbortSignal | null | undefined> = [];
    vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> => {
      if (new URL(String(input)).pathname === "/old/__remedies") probes.push(init?.signal);
      return stubbed(input, init);
    });
    const { handle } = mountPolling("/old");
    await until(() => expect(probes.length).toBe(1));
    expect(probes[0]?.aborted).toBe(false);

    handle.configure({ url: "/new", diagnostics: { intervalMillis: 20 } });

    await until(() => expect(probes[0]?.aborted).toBe(true));
  });

  it("a new poll target forgets both grants at once", async () => {
    const asked = stubServers((path) => (path.startsWith("/other/") ? new Promise<Response>(() => {}) : noContent()));
    const { handle, model } = mountPolling("/api");
    await until(() => expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "Granted", whoCan: "Granted", whyNot: "Granted" }));

    handle.configure({ url: "/other", diagnostics: { intervalMillis: 20 } });

    expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "NotGranted", whoCan: "NotGranted", whyNot: "NotGranted" });
    await until(() => expect(asked).toContain("/other/__remedies"));
    expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "NotGranted", whoCan: "NotGranted", whyNot: "NotGranted" });
  });

  it("with no url every capability is granted and no request is made", async () => {
    const fetched = vi.fn(() => Promise.reject(new TypeError("no request expected")));
    vi.stubGlobal("fetch", fetched);
    const renderer = recordingRenderer();
    const element = document.createElement("div");
    document.body.appendChild(element);
    mountIsland(element, {}, renderer);

    await inAct(() => new Promise<void>((done) => setTimeout(done, 60)));

    expect(grantTags(renderer.inputs[0]?.model.grants.getSnapshot() ?? {})).toEqual({ remedies: "Granted", whoCan: "Granted", whyNot: "Granted" });
    expect(fetched).not.toHaveBeenCalled();
  });

  it("one mount probes the why-not route once, beside the remedies and who-can probes (DVMCP-02)", async () => {
    const asked = stubServers(() => noContent());
    const { model } = mountPolling("/api");
    await until(() => expect(grantTags(model.grants.getSnapshot())).toEqual({ remedies: "Granted", whoCan: "Granted", whyNot: "Granted" }));
    // Several polls past the probes, so "once" has had its repeats to fail on.
    await until(() => expect(asked.filter((path) => path.endsWith("/__diagnostics")).length).toBeGreaterThanOrEqual(4));

    const count = (route: string) => asked.filter((path) => path === `/api/${route}`).length;
    expect({ remedies: count("__remedies"), whoCan: count("__who-can"), whyNot: count("__why-not") }).toEqual({
      remedies: 1,
      whoCan: 1,
      whyNot: 1,
    });
  });
});

describe("a dock under the read permission alone still shows a denial's why-not view (DVMCP-02, ADR-QD-246)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("with the why-not route answering 403 and the stream readable, a selected denial renders its why-not view", async () => {
    const record = await deniedRecord();
    let probes = 0;
    vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
      const { pathname } = new URL(String(input), "http://localhost");
      if (pathname === "/api/__decisions") return Promise.resolve(eventStream([record]));
      if (pathname === "/api/__diagnostics") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
              activity: [],
              environment: "Server",
              epoch: 7,
            }),
            { status: 200 },
          ),
        );
      }
      if (pathname === "/api/__why-not") probes += 1;
      if (pathname.startsWith("/api/__")) return Promise.resolve(new Response(null, { status: 403 }));
      return Promise.reject(new TypeError(`unexpected request ${pathname}`));
    });
    const dock = await inAct(() => mountDock({ url: "/api", diagnostics: { intervalMillis: 20 } }));
    await inAct(() => vi.waitFor(() => expect(probes).toBe(1)));
    expect(dock.model.grants.getSnapshot().whyNot._tag).toBe("NotGranted");

    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
    const [row] = dock.model.dock.getSnapshot().rows;
    if (row === undefined) throw new Error("expected a timeline entry");
    await inAct(() => dock.model.dock.select(entryKey(row.entry)));

    expect(dock.within.getByRole("tab", "Why not").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.querySelector("[data-testid=qadi-whynot-measured]")).not.toBeNull();
  });
});

describe("an end the page made, handed to the run that replaces this one (ADR-QD-248, BEH-QD-1039)", () => {
  afterEach(() => vi.useRealTimers());

  it("a sandbox still on when the subject changes is said to have ended by the next run", async () => {
    vi.useFakeTimers();
    const stub = stubSeam();
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { subjectKey: "first", sandboxSeam: stub.seam }, renderer);
    const sandbox = renderer.inputs[0]?.sessions.sandbox;
    if (sandbox === undefined) throw new Error("the renderer was not handed a sandbox");
    Effect.runFork(sandbox.start());
    await vi.advanceTimersByTimeAsync(0);
    expect(stub.seam.active()).toBe(true);

    handle.configure({ subjectKey: "second", sandboxSeam: stub.seam });
    await vi.advanceTimersByTimeAsync(100);

    expect(renderer.inputs[1]?.sessions.sandboxEnded).toBe("Ended");
  });

  it("a second end inside the first one's interval keeps its own whole interval, so the next run still says it", async () => {
    vi.useFakeTimers();
    const stub = stubSeam();
    const element = document.createElement("div");
    document.body.appendChild(element);
    const renderer = recordingRenderer();
    const handle = mountIsland(element, { subjectKey: "first", sandboxSeam: stub.seam }, renderer);
    const sandbox = renderer.inputs[0]?.sessions.sandbox;
    if (sandbox === undefined) throw new Error("the renderer was not handed a sandbox");
    const startThenEnd = async (): Promise<void> => {
      Effect.runFork(sandbox.start());
      await vi.advanceTimersByTimeAsync(0);
      expect(stub.seam.active()).toBe(true);
      stub.endByPage();
      await vi.advanceTimersByTimeAsync(2000);
    };

    await startThenEnd();
    // The first end's three seconds pass one second before the subject changes; the second's have not.
    await startThenEnd();
    handle.configure({ subjectKey: "second", sandboxSeam: stub.seam });
    await vi.advanceTimersByTimeAsync(100);

    expect(renderer.inputs.length).toBe(2);
    expect(renderer.inputs[1]?.sessions.sandboxEnded).toBe("Ended");
  });
});

describe("a mount handed two upstream labels (DVCLI-03, ADR-QD-249)", () => {
  it("draws the upstreams item directly after source, with its description as hidden text and as its title", async () => {
    const dock = await inAct(() => mountDock({ upstreams: ["https://a.example.test", "https://b.example.test/qadi"] }));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());

    const items = Array.from(dock.root.querySelectorAll(".qd-strip-item"));
    const at = items.findIndex((item) => item.classList.contains("qd-strip-item--source"));
    const upstreams = items[at + 1];
    const description = "upstream 1: https://a.example.test · upstream 2: https://b.example.test/qadi";

    expect(upstreams?.classList.contains("qd-strip-item--upstreams")).toBe(true);
    expect(upstreams?.textContent).toBe(`2 upstreams · grants from upstream 1 of 2${description}`);
    expect(upstreams?.querySelector(".qd-visually-hidden")?.textContent).toBe(description);
    expect(upstreams?.getAttribute("title")).toBe(description);
  });

  it("draws the item for a later configure and takes it away again", async () => {
    const dock = await inAct(() => mountDock({ upstreams: ["https://a.example.test"] }));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    const upstreamItems = () => dock.root.querySelectorAll(".qd-strip-item--upstreams").length;
    expect(upstreamItems()).toBe(0);

    await inAct(() => dock.handle.configure({ upstreams: ["https://a.example.test", "https://b.example.test"] }));
    expect(upstreamItems()).toBe(1);

    await inAct(() => dock.handle.configure({}));
    expect(upstreamItems()).toBe(0);
  });
});
