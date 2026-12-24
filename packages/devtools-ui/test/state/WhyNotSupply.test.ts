/**
 * The Why not layout of a leaf the record cannot answer (BEH-QD-974, ADR-QD-246): the model's own sentence, muted,
 * under the branches that were not fully measured.
 */
import { describe, expect, it } from "vitest";
import { allOf, anyOf, hasRole, not } from "@qadi/core";
import { EvaluateAllOutcome, RemedyReport, RemedyResult, WhyNot, WhyNotBlocker, WhyNotState, emptyTimeline, ingestAll, whyNot, whyNotText } from "@qadi/devtools";
import { closestLineOf } from "../../src/state/GuardsView.ts";
import { focusAfter, whyNotLayout } from "../../src/state/WhyNotView.ts";
import { deniedRecord, evaluatedRecord } from "../support/denials.ts";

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

const [author, editor, reader, suspended] = [hasRole("author"), hasRole("editor"), hasRole("reader"), hasRole("suspended")];

/** The recorded denial's reading for a subject who is a suspended author. */
const readingOf = async (policy: Parameters<typeof evaluatedRecord>[0], roles = ["author", "suspended"]): Promise<Denied> => {
  const [entry] = ingestAll(emptyTimeline(), [await evaluatedRecord(policy, roles, 1)]).entries;
  const reading = entry === undefined ? undefined : whyNot(entry);
  if (reading?._tag !== "Denied") throw new Error("expected a recorded denial");
  return reading;
};

/** A measured branch a negation holds, listed first, beside an open one the decision never finished asking. */
const heldThenOpen = anyOf([allOf([author, not(suspended)]), allOf([editor, reader])]);

const blockedLine = "blocked by: A negated requirement held: not suspended";

describe("the guard's closest line beside a blocker", () => {
  it("names the first open branch, which is the one the summary and the text module lead with", async () => {
    const reading = await readingOf(heldThenOpen);

    expect(reading.branches.map((branch) => branch.path)).toEqual(["$.0", "$.1"]);
    expect(whyNotText.closest(reading)?.path).toBe("$.1");
    expect(closestLineOf(reading)).toMatch(/^Closest: /);
    expect(closestLineOf(reading)).toContain(reading.branches[1]?.label);
    expect(whyNotText.summary(reading)).toBe(
      "Denied. 1 branch could have allowed; none was fully measured by this decision. 1 more is blocked.",
    );
  });

  it("leads with the blocker only when every branch is held", async () => {
    const reading = await readingOf(allOf([author, not(suspended)]));

    expect(closestLineOf(reading)).toBe("Blocked by: ✕ A negated requirement held: not suspended");
  });

  it("never says none where a blocker stands and no branch is listed", async () => {
    const reading = await readingOf(allOf([author, not(suspended)]));
    const blocker = WhyNotBlocker.DenyRowMatched({ path: "0", label: "banned" });

    expect(closestLineOf(WhyNot.Denied({ ...reading, branches: [], blockers: [blocker] }))).toBe(
      "Closest: none. ✕ A deny row matched: banned",
    );
  });
});

describe("a branch card says what holds it", () => {
  const cardsOf = (reading: Denied) => {
    const layout = whyNotLayout(stateOf(reading, EvaluateAllOutcome.Evaluated({ whyNot: reading, unsupplied: [] })));
    return [...(layout?.measured?.branches ?? []), ...(layout?.unmeasured?.branches ?? [])];
  };

  it("leads the blocked card with its blocker and leaves the open one alone", async () => {
    const [blocked, open] = cardsOf(await readingOf(heldThenOpen));

    expect(blocked?.leaves[0]).toEqual({ text: blockedLine, tone: "deny" });
    expect(open?.leaves.map((one) => one.text)).not.toContain(blockedLine);
  });

  it("repeats nothing when one blocker holds every branch, which the blocked-by section says", async () => {
    const [card] = cardsOf(await readingOf(allOf([author, not(suspended)])));

    expect(card?.leaves.map((one) => one.text).filter((text) => text.startsWith("blocked by"))).toEqual([]);
  });

  it("warns for a blocker nobody could establish, as the blocked-by section does", async () => {
    const reading = await readingOf(heldThenOpen);
    const unsure = WhyNotBlocker.DenyRowUndetermined({ path: "$.9", label: "unsure" });
    const [card] = cardsOf(
      WhyNot.Denied({ ...reading, branches: reading.branches.slice(0, 1).map((branch) => ({ ...branch, blockedBy: [unsure] })) }),
    );

    expect(card?.leaves[0]).toEqual({ text: "blocked by: A deny row could not be established: unsure", tone: "warn" });
  });
});

describe("an uncertain remedy in the list", () => {
  it("is a warning with its own mark, in the order the model lists the results", async () => {
    const reading = await readingOf(allOf([author, reader]), []);
    const results = [
      RemedyResult.VerifiedAllow(),
      RemedyResult.RestsOnUnsupplied({ verdict: "Allow", fields: ["roles"], beyond: [] }),
      RemedyResult.DoesNotSuffice({ verdict: "Deny" }),
    ];
    const report = RemedyReport.Verified({
      remedies: results.map((result) => ({ kind: "single" as const, branchRank: undefined, label: "x", edits: [], result })),
      skipped: [],
    });
    const layout = whyNotLayout(
      WhyNotState.Ready({
        entryKey: "k",
        whyNot: reading,
        evaluateAll: { runs: 2, causesIO: false },
        remedies: { runs: 2, causesIO: false },
        evaluated: undefined,
        report,
        stopped: undefined,
      }),
    );

    expect(layout?.remedies?.results?.rows.map((row) => row.result)).toEqual([
      { text: "✓ verified: this would allow", tone: "allow" },
      { text: "○ not certain: would allow if nothing in roles refuses. The record does not carry roles.", tone: "warn" },
      { text: "does not suffice: still Deny", tone: "muted" },
    ]);
  });
});
