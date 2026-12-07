/**
 * The Inspector's outcome and obligation rendering, pinned.
 *
 * Ported from `@qadi/devtools`'s `Inspector.test.tsx`, characterisation tests that state what the Inspector renders for
 * each kind of record. Records come from the shared builders, folded through the real timeline by the mounted dock, so
 * the entry the Inspector shows is the one the dock holds. Owner row 2 mounts the island in place of rendering the
 * component with a selection: the first entry is selected as a click on its row does (`model.dock.select`) and the
 * queries are scoped into the dock's root. Every expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided, MissingResource, Withheld, obligation } from "@qadi/core";
import type { Decision, StoredRecord } from "@qadi/core";
import { entryKey } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { allow, decisionRecord, deny, failedRecord, mountOpen, obligationRecord } from "../support/fixtures.ts";

/** Mounts the dock over the records, selects the first entry they fold into and answers the Inspector's tabpanel. */
const inspectFirst = async (records: ReadonlyArray<StoredRecord>): Promise<HTMLElement> => {
  const dock = await mountOpen(records, {}, 1);
  const [row] = dock.model.dock.getSnapshot().rows;
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  // A denial opens on Why not (ADR-QD-246); these tests read the explanation, so they open it first.
  const [explanation] = dock.within.queryAllByRole("tab", "Explanation");
  if (explanation !== undefined && explanation.getAttribute("aria-selected") !== "true") await inAct(() => explanation.click());
  return dock.within.getByRole("tabpanel", "Inspector");
};

const byId = (panel: HTMLElement, id: string): HTMLElement | null => panel.querySelector(`[data-testid=${id}]`);

const owing = allow({ obligations: [obligation("audit")] });

const decided = (decision: Decision) => decisionRecord({ outcome: new Decided({ decision }) });

const UNREPORTED =
  "Outcome not yet reported. An undischarged binding duty turns this allow into a refusal at the enforcement boundary.";

const reportedText = (outcome: string) =>
  `Gate outcome: ${outcome}. Per-duty state is not observable — a handler receives the whole set and reports once.`;

describe("Inspector — the outcome", () => {
  it("a failed record shows the failure panel with the error's tag, and no tree, fields or duties", async () => {
    const panel = await inspectFirst([failedRecord({ error: new MissingResource({ attribute: "doc.owner" }) })]);

    assert.strictEqual(byId(panel, "qadi-failure-tag")?.textContent, "MissingResource");
    assert.include(byId(panel, "qadi-failure")?.textContent ?? "", "not a denial");
    assert.isNull(byId(panel, "qadi-explanation"));
    assert.isNull(byId(panel, "qadi-fields"));
    assert.isNull(byId(panel, "qadi-obligations"));
  });

  it("a withheld record shows the word withheld, and no tree, failure or empty reason (BEH-QD-909)", async () => {
    const panel = await inspectFirst([decisionRecord({ outcome: new Withheld({ kept: "Deny" }) })]);

    assert.include(byId(panel, "qadi-withheld")?.textContent ?? "", "withheld");
    assert.include(byId(panel, "qadi-withheld")?.textContent ?? "", "Deny");
    assert.isNull(byId(panel, "qadi-explanation"));
    assert.isNull(byId(panel, "qadi-failure"));
    assert.isNull(byId(panel, "qadi-fields"));
  });

  it("a denied record shows the tree and no field or duty list", async () => {
    const panel = await inspectFirst([decided(deny())]);

    assert.isNotNull(byId(panel, "qadi-explanation"));
    assert.strictEqual(panel.querySelectorAll("[data-testid=qadi-node]")[0]?.getAttribute("data-status"), "Denied");
    assert.isNull(byId(panel, "qadi-failure"));
    assert.isNull(byId(panel, "qadi-fields"));
    assert.isNull(byId(panel, "qadi-obligations"));
  });

  it("an allowed record shows the tree, its fields and its duties", async () => {
    const panel = await inspectFirst([
      decided(allow({ visibleFields: ["id", "title"], obligations: [obligation("audit")] })),
    ]);

    assert.isNotNull(byId(panel, "qadi-explanation"));
    assert.strictEqual(panel.querySelectorAll("[data-testid=qadi-node]")[0]?.getAttribute("data-status"), "Allowed");
    assert.isNull(byId(panel, "qadi-failure"));
    assert.strictEqual(byId(panel, "qadi-fields-some")?.textContent, "id, title");
    assert.include(byId(panel, "qadi-obligations")?.textContent ?? "", "audit");
  });

  it("an allow with undefined fields shows every field, not none (INV-QD-004)", async () => {
    const panel = await inspectFirst([decided(allow({ visibleFields: undefined }))]);

    assert.isNotNull(byId(panel, "qadi-fields-all"));
    assert.isNull(byId(panel, "qadi-fields-none"));
  });
});

describe("Inspector — the obligation state", () => {
  it("none owed: no obligations panel and no state line", async () => {
    const panel = await inspectFirst([decided(allow())]);

    assert.isNull(byId(panel, "qadi-obligations"));
    assert.isNull(byId(panel, "qadi-obligation-state"));
  });

  it("owed and not yet reported", async () => {
    const panel = await inspectFirst([decided(owing)]);

    assert.strictEqual(byId(panel, "qadi-obligation-state")?.textContent, UNREPORTED);
  });

  it("reported, with the gate's outcome", async () => {
    const panel = await inspectFirst([decided(owing), obligationRecord({ outcome: "Refused" })]);

    assert.strictEqual(byId(panel, "qadi-obligation-state")?.textContent, reportedText("Refused"));
  });

  it("a report on an allow that listed no duties is still shown", async () => {
    const panel = await inspectFirst([decided(allow()), obligationRecord({ outcome: "NotRequired" })]);

    assert.strictEqual(byId(panel, "qadi-obligation-state")?.textContent, reportedText("NotRequired"));
  });

  it("a report on a denied record is still shown, beside the tree", async () => {
    const panel = await inspectFirst([decided(deny()), obligationRecord({ outcome: "Discharged" })]);

    assert.isNotNull(byId(panel, "qadi-explanation"));
    assert.isNull(byId(panel, "qadi-fields"));
    assert.strictEqual(byId(panel, "qadi-obligation-state")?.textContent, reportedText("Discharged"));
  });

  it("a report on a failed record is still shown, beside the failure", async () => {
    const panel = await inspectFirst([failedRecord(), obligationRecord({ outcome: "HandlerFailed" })]);

    assert.isNotNull(byId(panel, "qadi-failure"));
    assert.strictEqual(byId(panel, "qadi-obligation-state")?.textContent, reportedText("HandlerFailed"));
  });
});
