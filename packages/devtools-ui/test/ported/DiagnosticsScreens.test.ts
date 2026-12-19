/**
 * What the dock's screens show of its diagnostics store, rendered.
 *
 * Ported from `@qadi/devtools`'s `DiagnosticsScreens.test.tsx`. The store is the dock model's, so its behaviour is
 * pinned headlessly in `DockModel.test.ts` and `DiagnosticsFeed.test.ts`. These cases prove the dock hands its inputs
 * over at build and on change, and renders what the store holds.
 *
 * Owner row 2 mounts the island in place of the old React dock: a host re-render that hands new inputs is
 * `handle.configure`, and a hidden `Activity` that comes back rebuilt is a dock mounted again. Row 4 and 5: the Services
 * and Guards screens are tabs, and "React" is `Guards`. Rows 12 and 13: the stop's alert is the dock root's one region
 * holding one sentence and announcing a stop once whichever screen is open, so `data-announce` and the box's `role`
 * are gone; the card is plain text (`qadi-stop-card`, `qadi-stop-restart`, `qadi-stop-reason`), the polite diagnostics
 * region is gone with the `Starting` note plain text outside any region, and a quiet screen carries no diagnostics
 * element at all where it carried the one empty region. Restart's focus goes to the tabpanel, the screen the status
 * belongs to.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import { WiringRead } from "@qadi/devtools";
import type { DiagnosticsOptions, DiagnosticsReading, PortActivity, WiringReport } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import {
  alertCount,
  alertText,
  countedLayer,
  diagnosticsCard,
  goTo,
  makeCollectorDouble,
  openDock,
  settle,
  sourceOf,
  stopCards,
  watchAlert,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

/** A layer whose build is synchronous, counted on acquire and release. */
const counted = () => countedLayer();

/**
 * The same, but its build takes 250 ms, so "before it has rebuilt" is a window a test can stand in. The window has to outlast
 * a dock mounted, opened and navigated under a loaded machine, which the 30 ms the old file used did not.
 */
const slowCounted = () => countedLayer(250);

/**
 * Mounts a dock over a source that reads fine and delivers nothing.
 *
 * The old dock was mounted with no source and its diagnostics notice said its own stop. The island's root announces the
 * model's one explanation, and with no source that explanation is the absent source and not the poll's stop, so each
 * case hands a quiet source and the stop is the only thing to announce.
 */
const mounted = (inputs: DockInputs = {}): Promise<MountedDock> => inAct(() => mountDock({ source: sourceOf([]), ...inputs }));

/** Mounts a dock over the inputs, open, and on the Services screen. */
const services = async (inputs: DockInputs = {}): Promise<MountedDock> => {
  const dock = await mounted(inputs);
  await openDock(dock);
  await goTo(dock, "Services");
  return dock;
};

const guardsTab = (dock: MountedDock) => goTo(dock, "Guards");

const byId = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector(`[data-testid=${id}]`);

const need = (dock: MountedDock, id: string): HTMLElement => {
  const found = byId(dock, id);
  if (found === null) throw new Error(`no ${id}`);
  return found;
};

/** A quiet screen carries no diagnostics element at all: the polite region these cases once found is the root's. */
const assertNoDiagnosticsElement = (dock: MountedDock) => {
  assert.deepStrictEqual(
    Array.from(dock.root.querySelectorAll("[data-testid^='qadi-diagnostics-']"), (element) => element.getAttribute("data-testid")),
    [],
  );
};

/** A collector that throws on its first call and answers an empty log after. */
const throwsFirst = () =>
  makeCollectorDouble((call) => {
    if (call === 1) throw new Error("the collector blew up");
    return { calls: [], dropped: 0, capacity: 10 };
  });

const activityOf = (calls: number): ReadonlyArray<PortActivity> => [
  { port: "AttributeResolver", calls, retries: 0, timeouts: 0, translationCalls: 0 },
];

const portActivityText = (dock: MountedDock) =>
  Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-port]"))
    .filter((node) => node.getAttribute("data-port") === "AttributeResolver")
    .map((node) => node.querySelector("[data-testid='qadi-port-activity']")?.textContent ?? "")
    .join("|");

const statusOf = (dock: MountedDock, id: string): string | null => byId(dock, id)?.getAttribute("data-diagnostics-status") ?? null;

const untilStatus = (dock: MountedDock, id: string, status: string) =>
  inAct(() => vi.waitFor(() => assert.strictEqual(statusOf(dock, id), status)));

const suppliedWiring: WiringReport = {
  ports: [
    {
      port: "AttributeResolver",
      name: "record",
      required: true,
      present: true,
      defaulted: undefined,
      consequence: "an unanswered attribute denies",
    },
  ],
  cache: { present: true, size: 9 },
};

describe("the dock's diagnostics screens", () => {
  it("D1 a synchronous layer is built once and its report is on screen in the render that mounts the dock", async () => {
    const { counts, layer } = counted();
    const held: DiagnosticsOptions = { layer };
    const dock = await mounted({ diagnostics: held });
    assert.strictEqual(counts.builds, 1);

    await openDock(dock);
    await goTo(dock, "Services");
    assert.isNotNull(byId(dock, "qadi-cache-card"));
  });

  it("D2 changing only reading updates the screen and builds the layer once, with no release", async () => {
    const { counts, layer } = counted();
    const held: DiagnosticsOptions = { layer };
    const one: DiagnosticsReading = { activity: activityOf(1) };
    const three: DiagnosticsReading = { activity: activityOf(3) };
    const dock = await services({ diagnostics: held, reading: one });
    await inAct(() => vi.waitFor(() => assert.include(portActivityText(dock), "1 call")));
    assert.notInclude(portActivityText(dock), "3 calls");

    await inAct(() => dock.handle.configure({ diagnostics: held, reading: three }));
    await inAct(() => vi.waitFor(() => assert.include(portActivityText(dock), "3 calls")));
    assert.strictEqual(counts.builds, 1);
    assert.strictEqual(counts.releases, 0);
  });

  it("D3 a dock mounted again after being hidden shows the supplied reading in its first frame, while its own sample is pending", async () => {
    const { counts, layer } = slowCounted();
    const held: DiagnosticsOptions = { layer };
    const supplied: DiagnosticsReading = {
      wiring: WiringRead.Read({ report: suppliedWiring }),
      activity: activityOf(7),
    };
    const first = await services({ diagnostics: held, reading: supplied });
    await inAct(() => vi.waitFor(() => assert.strictEqual(counts.builds, 1)));

    // A hidden `Activity` that comes back rebuilt is a dock mounted again.
    await inAct(() => first.handle.unmount());
    const dock = await services({ diagnostics: held, reading: supplied });

    // The rebuilt model has taken nothing yet, so what is on screen is the supplied reading.
    assert.strictEqual(counts.builds, 1);
    assert.include(portActivityText(dock), "7 calls");
    assert.include(need(dock, "qadi-cache-size").textContent ?? "", "9 completed entries");

    await inAct(() => vi.waitFor(() => assert.strictEqual(counts.builds, 2)));
    assert.include(portActivityText(dock), "7 calls");
  });

  it("D4 a stopped poll is stated on Services with its reason, and a restart brings the screen back", async () => {
    const { collector } = throwsFirst();
    const held: DiagnosticsOptions = { collector };
    const dock = await services({ diagnostics: held });

    await untilStatus(dock, "qadi-services", "Stopped");
    const card = await diagnosticsCard(dock);
    // The card carries the unsampled words; its one sentence is the root's single alert, outside the card, and the card is not live.
    assert.include(card.textContent ?? "", "before it took a reading");
    assert.strictEqual(alertCount(dock), 1);
    assert.include(alertText(dock), "Diagnostics stopped.");
    assert.isNull(card.getAttribute("role"));
    assert.include(need(dock, "qadi-stop-reason").textContent ?? "", "the collector blew up");
    assert.isNull(byId(dock, "qadi-wiring-absent"));

    await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
    assert.isNull(byId(dock, "qadi-stop-restart"));
    await untilStatus(dock, "qadi-services", "Live");
    assert.deepStrictEqual(stopCards(dock), []);
    assert.isNull(byId(dock, "qadi-diagnostics-starting"));
    assert.isNotNull(byId(dock, "qadi-wiring-absent"));
    // The screen root of the old dock is the tabpanel, which holds the status attribute.
    assert.strictEqual(dock.root.activeElement, dock.within.getByRole("tabpanel"));
  });

  it("D5 on the Guards tab a poll stopped before any sample states the stop and shows the not-handed copy", async () => {
    const { collector } = throwsFirst();
    const held: DiagnosticsOptions = { collector };
    const dock = await mounted({ diagnostics: held });
    await openDock(dock);
    await guardsTab(dock);

    await untilStatus(dock, "qadi-questions", "Stopped");
    const card = await diagnosticsCard(dock);
    assert.include(card.textContent ?? "", "before it took a reading");
    assert.isNotNull(byId(dock, "qadi-questions-absent"));
    assert.isNull(byId(dock, "qadi-hydration-unwired"));
    assert.strictEqual(need(dock, "qadi-hydration-pending").textContent, "no counts read yet.");
  });

  it("D6 a poll stopped after a sample restores the messages the sample makes true", async () => {
    const { collector } = makeCollectorDouble((call) => {
      if (call > 1) throw new Error("the collector blew up later");
      return { calls: [], dropped: 0, capacity: 10 };
    });
    const held: DiagnosticsOptions = { collector, intervalMillis: 10 };
    const dock = await services({ diagnostics: held, questions: () => [] });

    const card = await diagnosticsCard(dock);
    assert.include(card.textContent ?? "", "The reading below is the last one it took");
    assert.isNotNull(byId(dock, "qadi-wiring-absent"));

    await guardsTab(dock);
    assert.isNotNull(byId(dock, "qadi-questions-empty"));
    assert.isNull(byId(dock, "qadi-hydration-pending"));
  });

  it("D7 a stop is announced once whichever screen is open and silent on every revisit", async () => {
    const { collector } = throwsFirst();
    const held: DiagnosticsOptions = { collector };
    const dock = await mounted({ diagnostics: held });
    const watch = watchAlert(dock);
    await openDock(dock);
    await goTo(dock, "Services");
    await diagnosticsCard(dock);
    const reason = need(dock, "qadi-stop-reason").textContent;
    assert.strictEqual(watch.announced().length, 1);

    await guardsTab(dock);
    await diagnosticsCard(dock);
    assert.strictEqual(need(dock, "qadi-stop-card").getAttribute("role"), null);
    assert.strictEqual(need(dock, "qadi-stop-reason").textContent, reason);
    assert.strictEqual(watch.announced().length, 1);

    await goTo(dock, "Services");
    await settle();
    assert.strictEqual(watch.announced().length, 1);
    watch.stop();
  });

  it("D8 a stop that happened on a screen with no notice is announced when it happens, and the card on the first visit to one is silent", async () => {
    const { state, collector } = throwsFirst();
    const held: DiagnosticsOptions = { collector };
    const dock = await mounted({ diagnostics: held });
    const watch = watchAlert(dock);
    await inAct(() => vi.waitFor(() => assert.strictEqual(state.calls, 1)));
    await inAct(async () => {});
    await openDock(dock);
    assert.strictEqual(watch.announced().length, 1);

    await guardsTab(dock);
    await diagnosticsCard(dock);
    assert.strictEqual(watch.announced().length, 1);
    watch.stop();
  });

  it("D9 the first moment is the Starting notice, never a blank or a false not-handed message", async () => {
    const { layer } = slowCounted();
    const held: DiagnosticsOptions = { layer };
    const dock = await services({ diagnostics: held });

    // Plain text on the screen: it is not inside a polite region, which is the dock root's.
    const note = need(dock, "qadi-diagnostics-starting");
    assert.isNull(note.closest("[role=status]"));
    assert.isNull(byId(dock, "qadi-wiring-absent"));

    await inAct(() => vi.waitFor(() => assert.isNotNull(byId(dock, "qadi-cache-card"))));
    assert.isNull(byId(dock, "qadi-diagnostics-starting"));
  });

  it("D10 with nothing handed over, or a live poll, no diagnostics element renders and the not-handed copy stays", async () => {
    const off = await services();
    assert.strictEqual(statusOf(off, "qadi-services"), "Off");
    assertNoDiagnosticsElement(off);
    assert.isNotNull(byId(off, "qadi-wiring-absent"));
    await guardsTab(off);
    assert.strictEqual(statusOf(off, "qadi-questions"), "Off");
    assertNoDiagnosticsElement(off);
    assert.isNotNull(byId(off, "qadi-questions-absent"));
    off.handle.unmount();

    const { layer } = counted();
    const held: DiagnosticsOptions = { layer };
    const live = await services({ diagnostics: held });
    await untilStatus(live, "qadi-services", "Live");
    assertNoDiagnosticsElement(live);
  });

  it("D11 a dock mounted again shows the Starting notice, not the stop it held before it was hidden", async () => {
    const { layer } = slowCounted();
    const { collector } = throwsFirst();
    const held: DiagnosticsOptions = { layer, collector };
    const first = await services({ diagnostics: held });
    await untilStatus(first, "qadi-services", "Stopped");

    // A hidden `Activity` that comes back rebuilt is a dock mounted again.
    await inAct(() => first.handle.unmount());
    const dock = await services({ diagnostics: held });
    assert.isNotNull(byId(dock, "qadi-diagnostics-starting"));
    assert.deepStrictEqual(stopCards(dock), []);

    await untilStatus(dock, "qadi-services", "Live");
  });
});
