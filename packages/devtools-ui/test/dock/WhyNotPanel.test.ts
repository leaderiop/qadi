/**
 * The Why not sub-view through the mounted dock (BEH-QD-972, BEH-QD-973, DVEXP-01, DVEXP-02, ADR-QD-246).
 *
 * The denials are recorded from a real `evaluate`, so the session's calibration compares the simulator with the
 * evaluator. The panel's layout is pinned in `test/state/WhyNotView.test.ts`; these tests pin what the mounted
 * panel paints from it, where focus goes and what is announced.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EvaluateAllOutcome, RemedyReport, RemedyResult, WhyNotState, entryKey, makeExternalStore, whyNot, whyNotText } from "@qadi/devtools";
import type { CalibrationRefusal, WhyNotSession } from "@qadi/devtools";
import { anyOf, hasRole, not } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";
import { mountOpen, openDock, sourceOf } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { deniedRecord, evaluatedRecord } from "../support/denials.ts";

beforeEach(() => localStorage.clear());

/** Mounts the dock over `records` and selects the first row, which opens the Inspector. */
const selectedDock = async (records: ReadonlyArray<StoredRecord>): Promise<MountedDock> => {
  const dock = await mountOpen(records, {}, records.length);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  return dock;
};

const byId = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);

const textOf = (dock: MountedDock, id: string): string | undefined => byId(dock, id)?.textContent ?? undefined;

/** Waits for the session's run to end. */
const settled = (dock: MountedDock): Promise<void> =>
  inAct(() =>
    vi.waitFor(() => {
      const state = dock.model.whyNot.getSnapshot();
      expect(state._tag === "Ready" && (state.evaluated !== undefined || state.report !== undefined || state.stopped !== undefined)).toBe(true);
    }),
  );

const branchLines = (dock: MountedDock, list: string): ReadonlyArray<string> =>
  Array.from(byId(dock, list)?.querySelectorAll("[data-testid=qadi-whynot-branch] .qd-whynot-branch-line") ?? []).map(
    (line) => line.querySelector(".qd-strong")?.textContent ?? "",
  );

describe("a selected denial opens on Why not (ADR-QD-246, DVEXP-01)", () => {
  it("selects the Why not tab, paints the summary and two ranked branches, and Evaluate all branches re-ranks them", async () => {
    const dock = await selectedDock([await deniedRecord()]);
    const tabs = dock.within.getByRole("tablist", "Decision views");
    const [first] = Array.from(tabs.querySelectorAll<HTMLElement>("[role=tab]"));
    expect(first?.textContent).toBe("Why not");
    expect(first?.getAttribute("aria-selected")).toBe("true");
    expect(dock.within.getByRole("tabpanel", "Why not")).toBeTruthy();

    const state = dock.model.whyNot.getSnapshot();
    if (state._tag !== "Ready" || state.whyNot._tag !== "Denied") throw new Error("expected a ready denial");
    expect(textOf(dock, "qadi-whynot-summary")).toBe(whyNotText.summary(state.whyNot));
    const [closest] = state.whyNot.branches;
    expect(branchLines(dock, "qadi-whynot-measured")).toEqual([closest === undefined ? "" : whyNotText.branchLine(closest)]);
    expect(branchLines(dock, "qadi-whynot-unmeasured").length).toBe(1);
    expect(byId(dock, "qadi-whynot-evaluated-tag")).toBeNull();

    await inAct(() => dock.within.getByRole("button", "Evaluate all branches").click());
    await settled(dock);

    expect(branchLines(dock, "qadi-whynot-unmeasured").length).toBe(1);
    expect(branchLines(dock, "qadi-whynot-measured").length).toBe(1);
    expect(byId(dock, "qadi-whynot-evaluated-tag")?.textContent).toBe(whyNotText.evaluatedOnRequest());
    expect(byId(dock, "qadi-whynot-evaluated-tag")?.classList.contains("qd-tag--muted")).toBe(true);
    expect(dock.root.activeElement?.id).toBe(byId(dock, "qadi-whynot-measured")?.querySelector(".qd-insp-heading")?.id);
  });
});

// ---------------------------------------------------------------------------
// The states a real run passes through too quickly to hold: the dock is handed a session whose state a test sets.
// ---------------------------------------------------------------------------

type Ready = Extract<WhyNotState, { readonly _tag: "Ready" }>;

const REFUSAL: CalibrationRefusal = { simulated: "Allow", recorded: "Deny", unseeded: ["roles"] };

interface Scripted {
  readonly dock: MountedDock;
  readonly calls: { evaluateAll: number; verifyRemedies: number; stop: number };
  /** The state the real session would hold for the selected denial, with `over` changed. */
  readonly ready: (over?: Partial<Ready>) => WhyNotState;
  readonly running: (run: "evaluateAll" | "remedies", done: number, total: number) => WhyNotState;
  readonly set: (state: WhyNotState) => Promise<void>;
}

/** Mounts the dock over one real denial with a why-not session whose state the test sets, and selects the denial. */
const scripted = async (): Promise<Scripted> => {
  const store = makeExternalStore<WhyNotState>(WhyNotState.NoDenial());
  const calls = { evaluateAll: 0, verifyRemedies: 0, stop: 0 };
  const session: WhyNotSession = {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    evaluateAll: () => void (calls.evaluateAll += 1),
    verifyRemedies: () => void (calls.verifyRemedies += 1),
    stop: () => void (calls.stop += 1),
  };
  const dock = await inAct(async () =>
    mountDock({ source: sourceOf([await deniedRecord()]) }, false, (model) => ({ ...model, whyNot: session })),
  );
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
  await openDock(dock);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  const reading = whyNot(row.entry);
  if (reading._tag !== "Denied") throw new Error("expected a recorded denial");
  const key = entryKey(row.entry);
  const set = (state: WhyNotState) => inAct(() => store.set(state));
  const ready = (over: Partial<Ready> = {}): WhyNotState =>
    WhyNotState.Ready({
      entryKey: key,
      whyNot: reading,
      evaluateAll: { runs: 2, causesIO: false },
      remedies: undefined,
      evaluated: undefined,
      report: undefined,
      stopped: undefined,
      ...over,
    });
  const running = (run: "evaluateAll" | "remedies", done: number, total: number): WhyNotState =>
    WhyNotState.Running({ entryKey: key, whyNot: reading, evaluateAll: { runs: 2, causesIO: false }, evaluated: undefined, run, done, total });
  await set(ready());
  await inAct(() => dock.model.dock.select(key));
  return { dock, calls, ready, running, set };
};

const politeOf = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

const button = (dock: MountedDock, name: string): HTMLElement => dock.within.getByRole("button", name);

describe("a run in flight (ADR-QD-246, DVEXP-01)", () => {
  it("says Evaluating i of n beside Stop evaluating, keeps the disabled run button focused, and announces no step", async () => {
    const { dock, ready, running, set, calls } = await scripted();
    const run = button(dock, "Evaluate all branches");
    await inAct(() => run.focus());

    await set(running("evaluateAll", 0, 3));
    expect(textOf(dock, "qadi-whynot-evaluate-all-progress")).toBe("Evaluating 0 of 3.");
    expect(button(dock, "Evaluate all branches").getAttribute("aria-disabled")).toBe("true");
    expect(dock.root.activeElement).toBe(run);
    expect(byId(dock, "qadi-whynot-evaluate-all-plan")).toBeNull();

    const before = politeOf(dock);
    await set(running("evaluateAll", 2, 3));
    expect(textOf(dock, "qadi-whynot-evaluate-all-progress")).toBe("Evaluating 2 of 3.");
    expect(politeOf(dock)).toBe(before);

    await inAct(() => button(dock, "Stop evaluating").click());
    expect(calls.stop).toBe(1);
    await set(ready({ stopped: "evaluateAll" }));
    expect(textOf(dock, "qadi-whynot-evaluate-all")).toContain("Stopped. No branch was changed.");
  });

  it("moves focus back to the run button when a stopped run removed the Stop button, and announces nothing", async () => {
    const { dock, ready, running, set } = await scripted();
    await set(running("evaluateAll", 1, 3));
    await inAct(() => button(dock, "Stop evaluating").focus());
    const before = politeOf(dock);

    await set(ready({ stopped: "evaluateAll" }));

    expect(dock.root.activeElement).toBe(button(dock, "Evaluate all branches"));
    expect(politeOf(dock)).toBe(before);
  });
});

describe("what a finished or refused evaluate-all shows and announces (ADR-QD-246, DVEXP-01)", () => {
  it("a calibration refusal is one region named by its title, announced, and Open in Simulator opens the Simulator and focuses its tabpanel", async () => {
    const { dock, ready, running, set } = await scripted();
    await set(running("evaluateAll", 1, 2));
    await set(ready({ evaluated: EvaluateAllOutcome.NotCalibrated({ refusal: REFUSAL }) }));

    const card = dock.within.getByRole("region", "The simulation does not reproduce this decision.");
    expect(card.textContent).toContain(whyNotText.calibrationRefusal(REFUSAL).fix);
    expect(card.querySelector(".qd-stop-lead")?.classList.contains("qd-card-title")).toBe(true);
    expect(politeOf(dock)).toBe("The simulation does not reproduce this decision.");

    await inAct(() => button(dock, "Open in Simulator").click());
    expect(dock.model.dock.getSnapshot().tab).toBe("simulator");
    expect(dock.root.activeElement).toBe(dock.root.querySelector("[data-focus=panel]"));
  });

  it("a failed run says so and announces it, and the button stays to run again", async () => {
    const { dock, ready, running, set } = await scripted();
    await set(running("evaluateAll", 1, 2));
    await set(ready({ evaluated: EvaluateAllOutcome.Failed({ error: "AttributeResolveError" }) }));

    const sentence = "Evaluate all branches could not finish: AttributeResolveError. Nothing above was changed.";
    expect(textOf(dock, "qadi-whynot-evaluate-all")).toContain(sentence);
    expect(politeOf(dock)).toBe(sentence);
    expect(button(dock, "Evaluate all branches").getAttribute("aria-disabled")).toBe("false");
  });

  it("a source that refuses the run disables the button, described by the sentence that says why", async () => {
    const { dock, ready, set } = await scripted();
    await set(ready({ evaluateAll: { refused: "the live source has no resolvers" } }));

    const run = button(dock, "Evaluate all branches");
    expect(run.getAttribute("aria-disabled")).toBe("true");
    const described = dock.root.getElementById(run.getAttribute("aria-describedby") ?? "");
    expect(described?.textContent).toBe("A run would be refused: the live source has no resolvers");
  });

  it("a truncated trace says so and offers no branch and no run", async () => {
    const { dock, set } = await scripted();
    await set(WhyNotState.Ready({ entryKey: "k", whyNot: { _tag: "Undisclosed" }, evaluateAll: { refused: "x" }, remedies: undefined, evaluated: undefined, report: undefined, stopped: undefined }));

    expect(textOf(dock, "qadi-whynot-undisclosed")).toBe(whyNotText.undisclosed());
    expect(byId(dock, "qadi-whynot-measured")).toBeNull();
    expect(dock.within.queryByRole("button", "Evaluate all branches")).toBeNull();
  });
});

describe("remedies in the panel of a granted viewer (ADR-QD-246, DVEXP-02)", () => {
  const PLAN = { runs: 3, causesIO: false } as const;

  it("states the plan before the run, says Verifying i of n beside Stop verifying, and announces the finished counts", async () => {
    const { dock, ready, running, set, calls } = await scripted();
    await set(ready({ remedies: PLAN }));
    expect(textOf(dock, "qadi-whynot-remedies-run-plan")).toBe(whyNotText.remediesPlan(PLAN));
    await inAct(() => button(dock, "Verify remedies").click());
    expect(calls.verifyRemedies).toBe(1);

    await set(running("remedies", 1, 3));
    expect(textOf(dock, "qadi-whynot-remedies-run-progress")).toBe("Verifying 1 of 3.");
    expect(button(dock, "Verify remedies").getAttribute("aria-disabled")).toBe("true");

    const report = RemedyReport.Verified({
      remedies: [
        { kind: "single", branchRank: undefined, label: "with role admin", edits: [], result: RemedyResult.VerifiedAllow() },
        { kind: "single", branchRank: undefined, label: "with attribute dept", edits: [], result: RemedyResult.CouldNotVerify({ error: "AttributeResolveError" }) },
      ],
      skipped: [{ requirement: "attribute clearance", reason: "an empty `in` accepts nothing" }],
    });
    await set(ready({ remedies: PLAN, report }));

    const rows = Array.from(dock.root.querySelectorAll("[data-testid=qadi-whynot-remedy]")).map((row) => row.textContent);
    expect(rows).toEqual([
      "with role admin ✓ verified: this would allow",
      "with attribute dept ! could not verify: AttributeResolveError. A failure is not a denial.",
    ]);
    expect(textOf(dock, "qadi-whynot-skipped")).toContain("no remedy could be built for");
    expect(politeOf(dock)).toBe("1 verified, 1 could not be verified.");
    expect(dock.root.activeElement?.id).toBe(byId(dock, "qadi-whynot-remedies")?.querySelector(".qd-insp-heading")?.id);
    expect(dock.within.queryByRole("button", "Verify remedies")).toBeNull();
  });

  it("says none was found, in its own sentence", async () => {
    const { dock, ready, set } = await scripted();
    await set(ready({ remedies: PLAN, report: RemedyReport.Verified({ remedies: [], skipped: [] }) }));

    expect(textOf(dock, "qadi-whynot-remedies")).toContain("No remedy was found: no edit built from this policy makes it allow.");
  });
});

describe("the panel's rules (ADR-QD-246)", () => {
  const rule = (selector: string): ReadonlyMap<string, string> => declarationsOf(ISLAND_CSS, selector);

  it("wraps a long label anywhere and keeps its stack within the dock's width, with 16px between sections", () => {
    for (const selector of [".qd-whynot-branch-line", ".qd-whynot-leaves li", ".qd-whynot-line", ".qd-whynot-remedy"]) {
      expect(rule(selector).get("overflow-wrap"), selector).toBe("anywhere");
    }
    expect(rule(".qd-whynot").get("gap")).toBe("var(--qd-space-lg)");
    expect(rule(".qd-whynot").get("min-width")).toBe("0");
    expect(rule(".qd-whynot-leaves").get("padding")).toBe("0 0 0 var(--qd-space-md)");
  });
});

describe("a requirement a policy repeats is two lines, not one key twice (ADR-QD-246, DVEXP-01)", () => {
  it("draws both blockers of a policy that holds the same negation twice, with no duplicate-key error", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const policy = anyOf([not(hasRole("banned")), not(hasRole("banned"))]);
      const dock = await selectedDock([await evaluatedRecord(policy, ["banned"], 100)]);

      const blockers = Array.from(dock.root.querySelectorAll("[data-testid=qadi-whynot-blockers] li"));
      expect(blockers).toHaveLength(2);
      expect(error.mock.calls.filter((call) => /same key/.test(String(call[0])))).toEqual([]);
    } finally {
      error.mockRestore();
    }
  });
});
