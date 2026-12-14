/**
 * The log's subject column, a withheld row, an erased mark and the keyboard on a row, through `mountDock`.
 *
 * Ported from `@qadi/devtools`'s `DecisionLog.test.tsx`. Owner row 2 mounts the island in place of rendering
 * the table component with props, and row 6 makes a row a grid `row` whose cells are `gridcell`s with one
 * roving tab stop; a row's selection is the model's `selectedKey`, which the old component handed to `onSelect`.
 *
 * `selects on Space` holds the old value: the owner approved Space as a second selecting key beside Enter (2026-12-06),
 * and the grid's key table gained it.
 *
 * `DecisionRecord.subjectId` is top-level for both `Decided` and `Failed`, so the subject cell must read it the
 * same way whatever the outcome: a `Failed` row blanking the column is the drift the model fixes correct.
 */
import { assert, describe, it } from "@effect/vitest";
import { Withheld } from "@qadi/core";
import { entryKey } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { bodyRows, cellsOf, click, column, decisionRecord, failedRecord, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

const row = (dock: MountedDock): HTMLElement => {
  const [first] = bodyRows(dock);
  if (first === undefined) throw new Error("no row");
  return first;
};

const key = (name: string): KeyboardEvent => new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });

const press = (target: Element, name: string): Promise<boolean> => inAct(() => target.dispatchEvent(key(name)));

/** The entry key of the one timeline entry. */
const onlyKey = (dock: MountedDock): string => {
  const [entry] = dock.model.timeline.getSnapshot().entries;
  if (entry === undefined) throw new Error("no entry");
  return entryKey(entry);
};

describe("the subject column", () => {
  it("reads the subject id for a decided row", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", subjectId: "alice" })]);

    assert.deepStrictEqual(column(dock, "subject"), ["alice"]);
  });

  // The regression: a Failed outcome carries no `Decision`, but `subjectId` is top-level on `DecisionRecord`
  // regardless, so the column must not blank out.
  it("reads the subject id for a failed row too, not a blank cell", async () => {
    const dock = await mountOpen([failedRecord({ evaluationId: "e", subjectId: "carol" })]);

    assert.deepStrictEqual(column(dock, "subject"), ["carol"]);
  });
});

// A withheld record kept only a verdict, so its row says "withheld" where a duration would be, never a blank
// that reads as an empty decision.
describe("a withheld row", () => {
  it("shows the word withheld, and the verdict it kept", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "w", outcome: new Withheld({ kept: "Deny" }) })]);

    assert.include(row(dock).textContent ?? "", "withheld");
    assert.strictEqual(cellsOf(row(dock))[5]?.textContent, "withheld");
    assert.strictEqual(row(dock).querySelector(".qd-verdict")?.textContent, "DENY");
  });
});

// A reduced resource column is not the whole resource, so its row says so.
describe("a row whose resource was reduced", () => {
  it("is marked erased, and a row nothing was taken out of is not", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "r", at: 1, resource: { title: "Plan" }, erased: { resourceFields: 2 } }),
      decisionRecord({ evaluationId: "o", at: 2, resource: { id: "doc-1" } }),
    ]);

    const [first, second] = bodyRows(dock);
    assert.include(first?.textContent ?? "", "(erased)");
    const mark = first?.querySelector("[data-testid='qadi-erased-mark']");
    assert.isFalse(mark?.hasAttribute("title"));
    assert.strictEqual(
      dock.root.getElementById(mark?.getAttribute("aria-describedby") ?? "")?.textContent,
      "erased by this record's redaction: 2 resource fields",
    );
    assert.notInclude(second?.textContent ?? "", "(erased)");
  });
});

// A keyboard or switch user has no pointer, so the row's only way in must be on the keyboard. This pins that the
// row is a stop on the tab order (the one roving tab stop) and that Enter selects it, as a click does.
describe("keyboard selection", () => {
  it("is in the tab order", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a" })]);

    assert.strictEqual(row(dock).getAttribute("tabindex"), "0");
  });

  it("selects on Enter", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a" })]);
    await inAct(() => row(dock).focus());

    await press(row(dock), "Enter");

    assert.strictEqual(dock.model.dock.getSnapshot().selectedKey, onlyKey(dock));
  });

  it("selects on Space", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a" })]);
    await inAct(() => row(dock).focus());

    await press(row(dock), " ");

    assert.strictEqual(dock.model.dock.getSnapshot().selectedKey, onlyKey(dock));
  });

  it("ignores every other key", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a" })]);
    await inAct(() => row(dock).focus());

    await press(row(dock), "ArrowDown");

    assert.isUndefined(dock.model.dock.getSnapshot().selectedKey);
  });

  it("reports its selection state through aria-selected", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a" })]);
    assert.strictEqual(row(dock).getAttribute("aria-selected"), "false");

    await click(row(dock));
    await inAct(() => dock.within.getByRole("tab", "Log").click());

    assert.strictEqual(row(dock).getAttribute("aria-selected"), "true");
  });
});
