/**
 * JOB 7's table.
 *
 * Ported from `@qadi/devtools`'s `WhatIfTable.test.tsx`, which rendered the presentational table directly: fed reports
 * rather than driven through the form, so every row shape a sweep can produce renders, and reaching four of them through
 * the UI would mean four contrived policies where a report says it in one line. The reports still come from a real sweep
 * wherever a real sweep produces the shape, and hand-built comparisons appear only for the arms a fixture-backed sweep
 * cannot reach.
 *
 * Owner row 2 mounts the island in place of rendering the table: the island's table is drawn by the Simulator, so a real
 * sweep is the session's own (`{ clock, source, pairs }`, with the form's chips as the subject) and a hand-built report is
 * handed to the landed run (`mountSimulator`'s `held`). The session sweeps with the defaults the form leaves, where
 * `whatIf` took `remedies: false` for some cases and a `maxPairs` of 2 for one: the first holds because the baseline of
 * each of those cases already allows (a remedy supplies a requirement a denial lacks), and the pair cap, which no control
 * sets, is a hand-built report that says what the cap excluded. The table is drawn from public names only, so the
 * comparison a fixture cannot produce is built with `diffTraces`, the function `compareOutcomes` calls. A hand-built
 * `AttributeResolveError` is the one port-error construction the file keeps, and `PORT_DOUBLE_BUDGET` counts it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Equal from "effect/Equal";
import {
  AttributeResolveError,
  Decided,
  Failed,
  MissingResource,
  PortReply,
  allOf,
  anyOf,
  attributeResolverPort,
  diffTraces,
  gte,
  hasAttribute,
  hasPermission,
  hasRole,
  labeled,
  permitWhen,
  portsLayer,
  rules,
  scriptedPort,
} from "@qadi/core";
import type { EvaluationOutcome, Policy, VerdictChanged } from "@qadi/core";
import type { Comparison, WhatIfReport, WhatIfRow } from "@qadi/devtools";
import { allow, deny, denyTrace, read } from "../support/fixtures.ts";
import { all, chip, click, mountSimulator, one, run, sighting } from "../support/simulation.ts";
import type { MountedSimulator } from "../support/simulation.ts";
import type { MountedDock } from "../support/mountDock.ts";

const brokenPorts = portsLayer({
  AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("down"), "broken").layer,
});

const text = (elements: ReadonlyArray<Element>): ReadonlyArray<string> => elements.map((element) => element.textContent ?? "");

/** What `compareOutcomes` answers, written from the one function it calls: the same rule for two outcomes that decided or failed. */
const compare = (baseline: EvaluationOutcome, edited: EvaluationOutcome): Comparison => {
  if (baseline._tag === "Failed") {
    return edited._tag === "Failed"
      ? { _tag: "StillFailed", before: baseline.error, after: edited.error, same: Equal.equals(baseline.error, edited.error) }
      : { _tag: "Recovered", decision: edited.decision };
  }
  if (edited._tag === "Failed") return { _tag: "BecameError", error: edited.error };
  const differences = diffTraces(baseline.decision.trace, edited.decision.trace);
  return { _tag: "Compared", differences, flipped: differences.find((d): d is VerdictChanged => d._tag === "VerdictChanged") };
};

/** A dock whose form holds `roles` (and `permissions`), the policy chosen, and a sweep run. */
const swept = async (
  policy: Policy,
  fixtures: { readonly roles?: ReadonlyArray<string>; readonly permissions?: ReadonlyArray<string>; readonly pairs?: boolean; readonly live?: boolean },
): Promise<MountedDock> => {
  const { dock } = await mountSimulator({
    sightings: [sighting(policy)],
    ...(fixtures.live === true ? { ports: brokenPorts } : {}),
  });
  for (const role of fixtures.roles ?? []) await chip(dock, "roles", role);
  for (const permission of fixtures.permissions ?? []) await chip(dock, "permissions", permission);
  if (fixtures.live === true) await click(one(dock, "qadi-source-Live"));
  if (fixtures.pairs === true) await click(one(dock, "qadi-simulator-pairs"));
  await run(dock, "qadi-simulator-sweep");
  return dock;
};

/** One synthetic row, for a comparison a fixture-backed sweep cannot produce. */
const rowWith = (label: string, comparison: Comparison, outcome: EvaluationOutcome): WhatIfRow => ({
  edit: { kind: "DropRole", direction: "Weaken", label, apply: (self) => self },
  input: { subject: { id: "alice" } },
  outcome,
  comparison,
});

const reportOf = (rows: ReadonlyArray<WhatIfRow>): WhatIfReport => ({
  baseline: new Decided({ decision: allow() }),
  rows,
  edits: rows.map((row) => row.edit),
  skipped: [],
  omittedPairs: 0,
  evaluations: rows.length + 1,
  causesIO: false,
});

/** A dock over a landed run whose report is `report`. */
const reported = async (report: WhatIfReport): Promise<MountedDock> => {
  const mounted: MountedSimulator = await mountSimulator({ sightings: [sighting(hasRole("a"))] }, { report });
  await run(mounted.dock);
  return mounted.dock;
};

const cells = (dock: MountedDock) => text(all(dock, "qadi-whatif-row"));

describe("the rows a real sweep produces", () => {
  it("marks a row that changed nothing, rather than dropping it", async () => {
    // Neither grant is load-bearing, so the single edits change nothing, and that is the answer to "was it this?", not a
    // row to hide.
    const dock = await swept(anyOf([hasRole("a"), hasRole("b")]), { roles: ["a", "b"] });

    assert.isNotEmpty(all(dock, "qadi-whatif-nochange"));
  });

  it("names the node a flip turned at, and its label when it has one", async () => {
    const dock = await swept(labeled("the gate", allOf([hasRole("a"), hasRole("b")])), { roles: ["a", "b"] });

    const flipped = all(dock, "qadi-whatif-flipped")[0]?.textContent ?? "";
    assert.include(flipped, "the root");
    assert.include(flipped, "allowed → denied");
    assert.include(flipped, "(the gate)");
  });

  // A flip below the root, with the root's own verdict unchanged.
  //
  // `DenyOverrides` has to look at every row before it can conclude there is no deny, so both rows are evaluated and the
  // child count holds steady, which is what lets `diffTraces` descend and report the inner node. Under a short-circuiting
  // combinator the same edit changes the tree's shape, and the walk stops at the root by design.
  it("names a path below the root when that is where the flip was", async () => {
    const dock = await swept(rules([permitWhen(hasRole("a")), permitWhen(hasRole("b"))], { combining: "DenyOverrides" }), {
      roles: ["a", "b"],
    });

    const paths = text(all(dock, "qadi-whatif-flipped"));
    assert.isTrue(paths.some((one) => one.includes("$.1")), paths.join(" | "));
  });

  it("names a difference that is not a flip", async () => {
    // The verdict holds and the field set narrows, which is a real change to what the caller may do (INV-QD-004).
    const dock = await swept(anyOf([hasRole("a"), hasPermission(read, { fields: ["title"] })]), {
      roles: ["a"],
      permissions: ["doc:read"],
    });

    assert.include(text(all(dock, "qadi-whatif-kinds")).join(" "), "visible fields");
  });

  it("marks a strengthening apart from a weakening, and a pair of both as mixed", async () => {
    const dock = await swept(allOf([hasRole("a"), hasRole("b")]), { roles: ["a"], pairs: true });

    // The marker and the label are separate elements, so `textContent` runs them together, which is what a reader sees
    // anyway.
    const joined = cells(dock).join("\n");
    assert.include(joined, "−without role a");
    assert.include(joined, "+with role b");
    assert.include(joined, "±without role a + with role b");
  });

  it("reports an edit that broke the evaluation as an error, never a denial", async () => {
    const dock = await swept(anyOf([hasRole("a"), hasAttribute("clearance", gte(5))]), { roles: ["a"], live: true });

    const broke = one(dock, "qadi-whatif-error").textContent ?? "";
    assert.include(broke, "AttributeResolveError");
    assert.include(broke, "nothing was decided");
  });

  it("says what the pair cap excluded", async () => {
    // The cap is a `whatIf` option no control sets, so the report says what a cap of 2 over four roles left out.
    const dock = await reported({ ...reportOf([]), omittedPairs: 4 });

    assert.include(one(dock, "qadi-whatif-omitted").textContent ?? "", "4 further pairs");
  });

  it("names a requirement no remedy could be built for", async () => {
    const dock = await swept(hasAttribute("dept", { _tag: "In", values: [] }), {});

    assert.include(one(dock, "qadi-whatif-skipped").textContent ?? "", "an empty `in` accepts nothing");
  });
});

describe("the rows a fixture-backed sweep cannot produce", () => {
  it("reports an edit that decided where the unedited input could not", async () => {
    const dock = await reported(
      reportOf([rowWith("with role editor", { _tag: "Recovered", decision: allow() }, new Decided({ decision: allow() }))]),
    );

    assert.include(cells(dock).join(""), "decided, where the unedited input could not");
  });

  it("words a change of the undetermined mark alone, with the verdict and reason held", async () => {
    const established = new Decided({ decision: deny() });
    const unanswered = new Decided({ decision: deny({ trace: { ...denyTrace, undetermined: true } }) });

    const dock = await reported(reportOf([rowWith("mark only", compare(established, unanswered), unanswered)]));

    assert.include(text(all(dock, "qadi-whatif-kinds")).join(" "), "whether the answer could be established");
  });

  it("tells the same failure from a different one", async () => {
    const before = new MissingResource({ attribute: "a" });
    const after = new AttributeResolveError({ attribute: "b", cause: "down" });

    const dock = await reported(
      reportOf([
        rowWith("same", { _tag: "StillFailed", before, after: before, same: true }, new Failed({ error: before })),
        rowWith("different", { _tag: "StillFailed", before, after, same: false }, new Failed({ error: after })),
      ]),
    );

    const joined = cells(dock).join("\n");
    assert.include(joined, "still MissingResource");
    assert.include(joined, "MissingResource then, AttributeResolveError now");
  });

  it("says nothing to vary in words, rather than showing an empty table", async () => {
    const dock = await reported(reportOf([]));

    assert.include(one(dock, "qadi-whatif-empty").textContent ?? "", "no grant to drop");
    assert.strictEqual(one(dock, "qadi-whatif-count").textContent, "0 variations of 1 evaluation");
  });

  it("agrees with itself about singulars", async () => {
    const dock = await reported({
      ...reportOf([
        rowWith("one", { _tag: "Compared", differences: [], flipped: undefined }, new Decided({ decision: deny() })),
      ]),
      omittedPairs: 1,
    });

    assert.strictEqual(one(dock, "qadi-whatif-count").textContent, "1 variation of 2 evaluations");
    assert.include(one(dock, "qadi-whatif-omitted").textContent ?? "", "1 further pair was");
    // The verdict differs from the baseline's, so the row says what it was.
    assert.include(cells(dock).join(""), "was Allow");
  });
});

describe("filtering", () => {
  it("keeps only the rows that changed, and restores them", async () => {
    const dock = await swept(anyOf([hasRole("a"), hasRole("b")]), { roles: ["a", "b"], pairs: true });

    const everything = all(dock, "qadi-whatif-row").length;
    await click(one(dock, "qadi-whatif-only-changed"));
    const changed = all(dock, "qadi-whatif-row").length;
    assert.isBelow(changed, everything);

    await click(one(dock, "qadi-whatif-only-changed"));
    assert.strictEqual(all(dock, "qadi-whatif-row").length, everything);
  });
});
