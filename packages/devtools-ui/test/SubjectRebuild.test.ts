/**
 * The subject-keyed rebuild: a new `subjectKey` closes the dock's run and builds it again over a fresh stream
 * and reading, while the host element, its root, the shell and the chord stay (ADR-QD-245, DVPRE-02).
 *
 * `fetch` is stubbed with `vi.stubGlobal`, as the preset's own tests do, so the request a new subject makes is
 * the one a browser makes. The dock is mounted through the real renderer; the model a test reads is the last
 * one the renderer was handed, because a rebuild hands it a new one.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { entryKey } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import type { IslandOptions } from "../src/Mount.ts";
import { inAct } from "./dock/act.ts";
import { bodyRows, decisionRecord, goTo, openDock } from "./support/fixtures.ts";
import { pinOne } from "./support/pinFixtures.ts";
import { mountDock } from "./support/mountDock.ts";
import type { MountedDock } from "./support/mountDock.ts";
import { eventStream, held, stubFetch } from "./support/streams.ts";

afterEach(() => vi.unstubAllGlobals());

/** A mounted dock and the model the renderer was handed last. */
interface Rebuilt extends MountedDock {
  readonly latest: () => DockModel;
}

const mounted = async (options: IslandOptions, open = true): Promise<Rebuilt> => {
  let latest: DockModel | undefined;
  const dock = await inAct(() =>
    mountDock(options, false, (model) => {
      latest = model;
      return model;
    }),
  );
  if (open) await openDock(dock);
  return {
    ...dock,
    latest: () => {
      if (latest === undefined) throw new Error("the renderer was not handed a model");
      return latest;
    },
  };
};

const until = (check: () => void): Promise<void> => inAct(() => vi.waitFor(check));

const evaluationIds = (model: DockModel): ReadonlyArray<string> =>
  model.timeline.getSnapshot().entries.flatMap((entry) => (entry._tag === "TimelineDecision" ? [entry.decision.evaluationId] : []));

const CONNECTING = "Connecting to the decision stream.";

const strip = (dock: MountedDock): string => dock.root.querySelector(".qd-strip")?.textContent ?? "";

const selectedTab = (dock: MountedDock): Element | null => dock.root.querySelector('[role="tab"][aria-selected="true"]');

/** The pill's three counts as it draws them. */
const pillCounts = (dock: MountedDock): ReadonlyArray<string | null | undefined> =>
  [".qd-pill-allow", ".qd-pill-deny", ".qd-pill-failed"].map((part) => dock.root.querySelector(part)?.getAttribute("data-text"));

/** A stream request that never answers, so a dock waits as a page whose server is slow does. */
const pending = (): Promise<Response> => new Promise<Response>(() => {});

describe("a new subjectKey rebuilds the dock over a fresh stream (ADR-QD-245, DVPRE-02)", () => {
  it("the previous subject's row is gone and the Connecting card shows before the next subject's first record, which then shows alone", async () => {
    const bob = held();
    stubFetch([() => Promise.resolve(eventStream([decisionRecord({ evaluationId: "alice-row" })])), bob.answer]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options);
    await until(() => expect(evaluationIds(dock.latest())).toEqual(["alice-row"]));
    expect(bodyRows(dock).length).toBe(1);

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(dock.root.querySelector(".qd-card--empty")?.textContent).toContain(CONNECTING));
    expect(bodyRows(dock).length).toBe(0);
    expect(evaluationIds(dock.latest())).toEqual([]);

    await inAct(() => bob.send([decisionRecord({ evaluationId: "bob-row" })]));

    await until(() => expect(bodyRows(dock).length).toBe(1));
    expect(evaluationIds(dock.latest())).toEqual(["bob-row"]);
    expect(dock.root.querySelector(".qd-card--empty")).toBeNull();
  });

  it("the next subject's stream is a new request whose headers come from a fresh run of the headers effect", async () => {
    let subject = "alice";
    const script = stubFetch([() => Promise.resolve(eventStream([]))]);
    const options: IslandOptions = { url: "/api", headers: Effect.sync(() => ({ "x-subject": subject })), subjectKey: "alice" };
    const dock = await mounted(options);
    await until(() => expect(script.streams().length).toBe(1));

    subject = "bob";
    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(script.streams().length).toBe(2));
    expect(script.streams().map((request) => request.headers.get("x-subject"))).toEqual(["alice", "bob"]);
  });
});

describe("what a rebuild keeps and what it clears (ADR-QD-245, DVPRE-02)", () => {
  it("an open dock stays open on its tab, its placement, size and theme, with no filter, no selection and an empty log", async () => {
    stubFetch([() => Promise.resolve(eventStream([decisionRecord({ evaluationId: "alice-row" })])), pending]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice", shell: { placement: "right", theme: "dark" } };
    const dock = await mounted(options);
    await until(() => expect(bodyRows(dock).length).toBe(1));
    const [row] = dock.latest().dock.getSnapshot().rows;
    await inAct(() => {
      dock.latest().dock.setFilters({ ...dock.latest().dock.getSnapshot().filters, text: "alice" });
      if (row !== undefined) dock.latest().dock.select(entryKey(row.entry));
    });
    expect(dock.latest().dock.getSnapshot().selectedKey).toBeDefined();
    await goTo(dock, /^Roles/);
    const shell = dock.sessions.shell.state.getSnapshot();
    const theme = dock.sessions.shell.theme.getSnapshot();
    const host = dock.container.firstElementChild;

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(strip(dock)).toContain("stream · connecting"));
    expect(selectedTab(dock)?.textContent).toContain("Roles");
    expect(dock.latest().dock.getSnapshot().filters.text).toBe("");
    expect(dock.latest().dock.getSnapshot().selectedKey).toBeUndefined();
    expect(dock.within.getByRole("tab", /^Log/).querySelector(".qd-tab-count")?.textContent).toBe("0");
    expect(dock.sessions.shell.state.getSnapshot()).toEqual(shell);
    expect(dock.sessions.shell.theme.getSnapshot()).toEqual(theme);
    expect(dock.container.firstElementChild).toBe(host);
    expect(dock.container.children.length).toBe(1);
    await goTo(dock, /^Log/);
    expect(dock.root.querySelector(".qd-card--empty")?.textContent).toContain(CONNECTING);
  });

  it("a collapsed dock keeps its pill, and the pill's counts start again at zero", async () => {
    stubFetch([
      () => Promise.resolve(eventStream([decisionRecord({ evaluationId: "one" }), decisionRecord({ evaluationId: "two" })])),
      pending,
    ]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options, false);
    await until(() => expect(pillCounts(dock)).toEqual(["✓ 2", "✕ 0", "! 0"]));

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(pillCounts(dock)).toEqual(["✓ 0", "✕ 0", "! 0"]));
    expect(dock.within.queryAllByRole("button", /^Qadi devtools/).length).toBe(1);
  });
});

describe("focus across a rebuild (ADR-QD-245, DVPRE-02)", () => {
  it("focus inside the dock lands on the rebuilt dock's selected tab", async () => {
    stubFetch([pending]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options);
    await goTo(dock, /^Roles/);
    const panel = dock.root.querySelector<HTMLElement>('[data-focus="panel"]');
    panel?.focus();
    expect(dock.root.activeElement).toBe(panel);

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(dock.root.activeElement).toBe(selectedTab(dock)));
    expect(dock.root.activeElement?.textContent).toContain("Roles");
  });

  it("focus on the host page stays where it is", async () => {
    stubFetch([pending]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options);
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));
    await until(() => expect(strip(dock)).toContain("stream · connecting"));
    await inAct(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

    expect(document.activeElement).toBe(input);
    expect(dock.root.activeElement).toBeNull();
    input.remove();
  });
});

describe("what does not rebuild (ADR-QD-245, DVPRE-02)", () => {
  it("a configure that keeps the subjectKey opens no second stream and keeps the model", async () => {
    const script = stubFetch([() => Promise.resolve(eventStream([]))]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options);
    await until(() => expect(script.streams().length).toBe(1));
    const model = dock.latest();
    const invalidate = () => {};

    await inAct(() => dock.handle.configure({ ...options }));
    await inAct(() => dock.handle.configure({ ...options, onInvalidate: invalidate }));
    await inAct(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

    expect(dock.sessions.onInvalidate.getSnapshot()).toBe(invalidate);
    expect(dock.latest()).toBe(model);
    expect(script.streams().length).toBe(1);
  });

  it("an unmount while a rebuild is pending leaves no dock behind", async () => {
    stubFetch([pending]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options);

    await inAct(() => {
      dock.handle.configure({ ...options, subjectKey: "bob" });
      dock.handle.unmount();
    });
    await inAct(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

    expect(dock.container.children.length).toBe(0);
    expect(dock.root.childElementCount).toBe(0);
  });
});

describe("the pins a rebuild keeps (ADR-QD-247, INV-QD-490)", () => {
  afterEach(() => sessionStorage.removeItem("qadi:devtools-ui:pins"));

  const pinned = async (): Promise<Rebuilt> => {
    const options: IslandOptions = { subjectKey: "alice" };
    const dock = await mounted(options, false);
    expect(pinOne(dock.latest())?._tag).toBe("Pinned");
    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));
    return dock;
  };

  it("a pin made before the subject changes is in the rebuilt run's pins, read back from the tab's storage", async () => {
    const dock = await pinned();

    const snapshot = dock.latest().pins.getSnapshot();

    expect(dock.latest()).not.toBe(dock.model);
    expect(snapshot.rows.length).toBe(1);
    expect(snapshot.storage._tag).toBe("Stored");
  });

  it("with the storage unavailable the pin is still in the rebuilt run's pins, held by the mount", async () => {
    const own = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      get: () => {
        throw new Error("SecurityError");
      },
    });
    try {
      const dock = await pinned();

      const snapshot = dock.latest().pins.getSnapshot();

      expect(dock.latest()).not.toBe(dock.model);
      expect(snapshot.storage._tag).toBe("Unavailable");
      expect(snapshot.rows.length).toBe(1);
    } finally {
      if (own === undefined) Reflect.deleteProperty(globalThis, "sessionStorage");
      else Object.defineProperty(globalThis, "sessionStorage", own);
    }
  });
});
