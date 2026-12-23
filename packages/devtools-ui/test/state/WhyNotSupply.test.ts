/**
 * The Why not layout of a leaf the record cannot answer (BEH-QD-974, ADR-QD-246): the model's own sentence, muted,
 * under the branches that were not fully measured.
 */
import { describe, expect, it } from "vitest";
import { EvaluateAllOutcome, WhyNot, WhyNotBlocker, WhyNotState, emptyTimeline, ingestAll, whyNot, whyNotText } from "@qadi/devtools";
import { closestLineOf } from "../../src/state/GuardsView.ts";
import { focusAfter, whyNotLayout } from "../../src/state/WhyNotView.ts";
import { deniedRecord } from "../support/denials.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

/** The reading after a run that lacked `fields` for the never-asked leaf, as `evaluateAllBranches` answers it. */
const run = async (fields: ReadonlyArray<string>) => {
  const [entry] = ingestAll(emptyTimeline(), [await deniedRecord()]).entries;
  const reading = entry === undefined ? undefined : whyNot(entry);
  if (reading?._tag !== "Denied") throw new Error("expected a recorded denial");
  const branches = reading.branches
    .filter((branch) => !branch.measured)
    .map((branch) => ({ ...branch, evaluatedOnRequest: true }));
  const [leaf] = branches[0]?.neverAsked ?? [];
  if (leaf === undefined) throw new Error("expected a never-asked leaf");
  const after: Denied = WhyNot.Denied({ ...reading, branches });
  const evaluated = EvaluateAllOutcome.Evaluated({ whyNot: after, unsupplied: [{ path: leaf.path, label: leaf.label, fields }] });
  return { reading, leaf, evaluated };
};

const stateOf = (reading: Denied, evaluated: EvaluateAllOutcome): WhyNotState =>
  WhyNotState.Ready({
    entryKey: "k",
    whyNot: reading,
    evaluateAll: { runs: 2, causesIO: false },
    remedies: undefined,
    evaluated,
    report: undefined,
    stopped: undefined,
  });

describe("a leaf whose run lacked a field", () => {
  it("is worded by the model, muted, names the field and is not measured", async () => {
    const { reading, leaf, evaluated } = await run(["permissions"]);
    const layout = whyNotLayout(stateOf(reading, evaluated));

    expect(layout?.measured).toBeUndefined();
    expect(layout?.unmeasured?.branches[0]?.leaves).toContainEqual({ text: whyNotText.notSupplied(leaf, ["permissions"]), tone: "muted" });
    expect(layout?.unmeasured?.branches[0]?.leaves.map((one) => one.text)).not.toContain(whyNotText.neverAsked(leaf));
    expect(whyNotText.notSupplied(leaf, ["permissions"])).toBe(
      `○ not measured: ${leaf.label}. The record does not carry permissions: yours to supply.`,
    );
    expect(whyNotText.notSupplied(leaf, [])).toBe(
      `○ not measured: ${leaf.label}. The record does not carry what a custom predicate reads, and no field can supply it.`,
    );
  });

  it("takes a finished run's focus to the not fully measured heading when nothing was measured", async () => {
    const { reading, evaluated } = await run(["roles"]);
    const running = WhyNotState.Running({
      entryKey: "k",
      whyNot: reading,
      evaluateAll: { runs: 2, causesIO: false },
      evaluated: undefined,
      run: "evaluateAll",
      done: 1,
      total: 2,
    });

    expect(focusAfter(running, stateOf(reading, evaluated))).toBe("unmeasured");
  });
});

describe("the guard's closest line beside a blocker", () => {
  it("leads with the blocker and never says none", async () => {
    const { reading } = await run([]);
    const blocker = WhyNotBlocker.DenyRowMatched({ path: "0", label: "banned" });

    expect(closestLineOf(WhyNot.Denied({ ...reading, blockers: [blocker] }))).toBe("Blocked by: ✕ A deny row matched: banned");
  });
});
