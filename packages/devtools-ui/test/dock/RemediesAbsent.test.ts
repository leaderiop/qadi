/**
 * A viewer the server did not grant remedies finds none in the dock, and one it did finds them (ADR-QD-246,
 * `inv-remedies-absent`, DVEXP-02, T-124-36).
 *
 * The dock is mounted twice over the same real denial: with a `url` whose remedies route answers 403 (the viewer
 * is `NotGranted`), and in process (granted as its read side is). The refused dock's root is scanned, in Why not
 * and again in the Simulator's what-if, for every remedy string the UI-SPEC defines, and for any element of the
 * remedies section. The scan reads the dock's own markup, not its stylesheet, so a class name cannot trip it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StoredRecord } from "@qadi/core";
import { entryKey } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { deniedRecord } from "../support/denials.ts";
import { mountOpen } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { eventStream } from "../support/streams.ts";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

/** The strings a remedy puts on screen; a remedy string added later joins this list. */
const REMEDY_STRINGS: ReadonlyArray<string> = [
  "remedies",
  "Verify remedies",
  "verified: this would allow",
  "does not suffice",
  "could not verify",
  "no remedy could be built for",
  "No remedy was found",
];

const DIAGNOSTICS_BODY = JSON.stringify({
  wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
  activity: [],
  environment: "Server",
  epoch: 7,
});

/**
 * Stubs `fetch` for the routes the dock probes: the stream serves `records`, diagnostics answers 200 and remedies 403;
 * the who-can route answers 204 when `whoCanGranted` and is not served otherwise.
 */
const stubRefusedFetch = (
  records: ReadonlyArray<StoredRecord>,
  whoCanGranted = false,
): { readonly probed: () => number; readonly polled: () => number } => {
  let probes = 0;
  let polls = 0;
  vi.stubGlobal("fetch", (input: URL | string): Promise<Response> => {
    const { pathname } = new URL(String(input), "http://localhost");
    if (pathname === "/api/__decisions") return Promise.resolve(eventStream(records));
    if (pathname === "/api/__diagnostics") {
      polls += 1;
      return Promise.resolve(new Response(DIAGNOSTICS_BODY, { status: 200 }));
    }
    if (pathname === "/api/__remedies") {
      probes += 1;
      return Promise.resolve(new Response(null, { status: 403 }));
    }
    if (pathname === "/api/__who-can" && whoCanGranted) return Promise.resolve(new Response(null, { status: 204 }));
    return Promise.reject(new TypeError(`unexpected request ${pathname}`));
  });
  return { probed: () => probes, polled: () => polls };
};

const select = async (dock: MountedDock): Promise<void> => {
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
};

/** A dock whose viewer the server refused remedies, with the denial selected. */
const refusedDock = async (record: StoredRecord, whoCanGranted = false): Promise<MountedDock> => {
  const script = stubRefusedFetch([record], whoCanGranted);
  const dock = await inAct(() => mountDock({ url: "/api", diagnostics: { intervalMillis: 20 } }));
  await inAct(() => vi.waitFor(() => expect(script.probed()).toBe(1)));
  // Several polls past the probe, counted rather than timed, so "probed once" has had its repeats to fail on.
  await inAct(() => vi.waitFor(() => expect(script.polled()).toBeGreaterThanOrEqual(4)));
  expect(script.probed()).toBe(1);
  expect(dock.model.grants.getSnapshot().remedies._tag).toBe("NotGranted");
  // The who-can probe is made in the same fiber, so by now its answer is held too: wait for it to be read.
  if (whoCanGranted) await inAct(() => vi.waitFor(() => expect(dock.model.grants.getSnapshot().whoCan._tag).toBe("Granted")));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await select(dock);
  return dock;
};

/** The dock's own markup as text, without the stylesheet the root may hold. */
const painted = (dock: MountedDock): string => dock.root.querySelector(".qd-root")?.textContent ?? "";

/** Replays the selected denial into the Simulator and runs its what-if sweep. */
const sweepWhatIf = async (dock: MountedDock): Promise<void> => {
  await inAct(() => dock.within.getByRole("button", "Replay in simulator").click());
  await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-simulator-sweep]")?.click());
  await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-whatif]")).not.toBeNull()));
};

const directions = (dock: MountedDock): ReadonlyArray<string | null> =>
  Array.from(dock.root.querySelectorAll("[data-testid=qadi-whatif-row] .qd-direction")).map((mark) => mark.textContent);

const remedyElements = (dock: MountedDock): ReadonlyArray<Element> =>
  Array.from(dock.root.querySelectorAll('[data-testid^="qadi-whynot-remedies"], [data-testid="qadi-whynot-remedy"], [data-testid="qadi-whynot-skipped"]'));

const expectNoRemedy = (dock: MountedDock): void => {
  const text = painted(dock);
  expect(text.length).toBeGreaterThan(0);
  for (const remedy of REMEDY_STRINGS) expect(text, remedy).not.toContain(remedy);
  expect(remedyElements(dock)).toEqual([]);
};

describe("a viewer without the remedies grant finds no remedy in the dock (ADR-QD-246, DVEXP-02, inv-remedies-absent)", () => {
  it("Why not has the branches and Evaluate all branches, and no remedy heading, button, row or sentence", async () => {
    const dock = await refusedDock(await deniedRecord());

    expect(dock.within.getByRole("tab", "Why not").getAttribute("aria-selected")).toBe("true");
    expect(dock.root.querySelector("[data-testid=qadi-whynot-measured]")).not.toBeNull();
    expect(dock.within.getByRole("button", "Evaluate all branches")).toBeTruthy();
    expectNoRemedy(dock);

    // Even after a run the refused viewer's dock holds none.
    await inAct(() => dock.within.getByRole("button", "Evaluate all branches").click());
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-whynot-evaluated-tag]")).not.toBeNull()));
    expectNoRemedy(dock);
  });

  it("the Simulator's what-if on the same denial holds no remedy row and no skipped footnote", async () => {
    const dock = await refusedDock(await deniedRecord());
    await sweepWhatIf(dock);

    expect(dock.root.querySelector("[data-testid=qadi-whatif]")).not.toBeNull();
    expectNoRemedy(dock);
    // A remedy is a strengthening: with none, no row supplies what the policy asks for.
    expect(directions(dock)).not.toContain("+");
  });
});

describe("a viewer granted only who-can still finds no remedy in the dock (ADR-QD-248, DVEXR-02)", () => {
  it("one grant does not stand for the other: the remedies section and strings stay absent", async () => {
    const dock = await refusedDock(await deniedRecord(), true);

    expect(dock.model.grants.getSnapshot().whoCan._tag).toBe("Granted");
    expectNoRemedy(dock);
    await sweepWhatIf(dock);
    expectNoRemedy(dock);
    expect(directions(dock)).not.toContain("+");
  });
});

describe("a viewer with the grant has the remedies section (ADR-QD-246, DVEXP-02)", () => {
  it("shows the section, and after Verify remedies a verified row", async () => {
    const dock = await mountOpen([await deniedRecord()], {});
    await select(dock);

    expect(dock.root.querySelector("[data-testid=qadi-whynot-remedies]")).not.toBeNull();
    await inAct(() => dock.within.getByRole("button", "Verify remedies").click());
    await inAct(() => vi.waitFor(() => expect(painted(dock)).toContain("✓ verified: this would allow")));
    expect(dock.root.querySelector("[data-testid=qadi-whynot-remedy]")).not.toBeNull();
    // The plan sentence is said before a run and not after it, and the button went with it.
    expect(dock.within.queryByRole("button", "Verify remedies")).toBeNull();
  });

  it("its Simulator what-if sweeps the strengthenings a refused viewer's does not", async () => {
    const dock = await mountOpen([await deniedRecord()], {});
    await select(dock);
    await sweepWhatIf(dock);

    expect(directions(dock)).toContain("+");
  });
});

