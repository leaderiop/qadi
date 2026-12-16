/**
 * The dock's frame, its decision log, its inspector and the life of its gate registry, through `mountDock`.
 *
 * Ported from `@qadi/devtools`'s old dock test file (the cases outside its Guards and lens cases, which the
 * guards map holds). These tests are about the rendering and nothing else: ordering, pairing, verdict
 * classification and the policy and trace zip are the model's and are proved without a DOM. Owner row 2 changes
 * the mount and the queries, row 4 the tab queries, row 5 the `Guards` label and row 6 the log rows (grid rows
 * and cells in place of table rows and cells, and the explanation's words in place of `No decisions to show.`).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { vi } from "vitest";
import {
  EvaluationServicesNone,
  Decided,
  Failed,
  MissingResource,
  allOf,
  currentSubjectLayer,
  evaluate,
  fromRoles,
  hasPermission,
  obligation,
  obliged,
  permission,
  role,
} from "@qadi/core";
import type { Decision, Policy } from "@qadi/core";
import { entryKey, explanationText } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "../dock/act.ts";
import {
  bodyRows,
  cellsOf,
  click,
  column,
  decisionRecord,
  goTo,
  guard,
  makeGateRegistryDouble,
  mountOpen,
  obligationRecord,
  openDock,
  read,
  settle,
  sourceOf,
  stopCards,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const PAIR_HINT = "Press p to move to the other row of this pair.";

const write = permission("doc", "write");
const reader = role({ name: "reader", permissions: [read] });
const alice = fromRoles({ id: "alice", roles: [reader] });

const decide = (policy: Policy): Promise<Decision> =>
  Effect.runPromise(evaluate(policy).pipe(Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), EvaluationServicesNone))));

const failing = (evaluationId: string, at: number) =>
  decisionRecord({ evaluationId, at, outcome: new Failed({ error: new MissingResource({ attribute: "doc.owner" }) }) });

/** Types into a controlled input the way a browser does: through the native setter, then an `input` event. */
const type = (input: HTMLInputElement, value: string): Promise<boolean> =>
  inAct(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    return input.dispatchEvent(new Event("input", { bubbles: true }));
  });

const filterInput = (dock: MountedDock): HTMLInputElement => {
  const input = dock.root.querySelector<HTMLInputElement>('input[aria-label="Filter decisions"]');
  if (input === null) throw new Error("no filter input");
  return input;
};

const firstRow = (dock: MountedDock): HTMLElement => {
  const [row] = bodyRows(dock);
  if (row === undefined) throw new Error("no row");
  return row;
};

const text = (dock: MountedDock, id: string): string => dock.root.querySelector(`[data-testid=${id}]`)?.textContent ?? "";

const present = (dock: MountedDock, id: string): boolean => dock.root.querySelector(`[data-testid=${id}]`) !== null;

/** Selects the first row, which opens the inspector. */
const inspectFirst = async (dock: MountedDock): Promise<void> => {
  await click(firstRow(dock));
};

describe("the dock", () => {
  it("mounted with no source renders an empty dock rather than throwing", async () => {
    const dock = await inAct(() => mountDock());
    await settle();
    await openDock(dock);

    assert.isNotNull(dock.within.getByRole("region", "Qadi devtools"));
    assert.strictEqual(bodyRows(dock).length, 0);
    const title = explanationText(dock.model.explanation.getSnapshot())?.title;
    assert.isDefined(title);
    assert.strictEqual(dock.root.querySelector(".qd-card-title")?.textContent, title);
  });

  it("reports counts of the whole timeline", async () => {
    const dock = await mountOpen(
      [
        decisionRecord({ evaluationId: "a", at: 100 }),
        decisionRecord({
          evaluationId: "e",
          at: 200,
          outcome: new Failed({ error: new MissingResource({ attribute: "doc.owner" }) }),
        }),
        obligationRecord({ evaluationId: "ghost", at: 300 }),
      ],
      {},
      3,
    );

    const counts = dock.root.querySelector("[data-testid=qadi-counts]")?.textContent ?? "";
    assert.include(counts, "2 decisions");
    assert.include(counts, "1 errors");
    assert.include(counts, "1 unattached");
  });

  it("the counts of the whole timeline do not narrow with the filter", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, subjectId: "alice" }),
      decisionRecord({ evaluationId: "b", at: 200, subjectId: "bob" }),
    ]);
    const before = dock.root.querySelector("[data-testid=qadi-counts]")?.textContent;

    await inAct(() => dock.model.dock.setFilters({ ...dock.model.dock.getSnapshot().filters, text: "bob" }));

    assert.strictEqual(bodyRows(dock).length, 1);
    assert.strictEqual(dock.root.querySelector("[data-testid=qadi-counts]")?.textContent, before);
    assert.strictEqual(before, "2 decisions · 0 denied · 0 errors");
  });

  it("pauses and resumes", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);

    const toggle = dock.within.getByRole("button", "Pause");
    assert.strictEqual(toggle.getAttribute("aria-pressed"), "false");
    await click(toggle);
    assert.strictEqual(dock.within.getByRole("button", "Pause").getAttribute("aria-pressed"), "true");

    await click(dock.within.getByRole("button", "Pause"));
    assert.strictEqual(dock.within.getByRole("button", "Pause").getAttribute("aria-pressed"), "false");
  });

  it("clearing empties the view", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);
    assert.strictEqual(bodyRows(dock).length, 1);

    await click(dock.within.getByRole("button", "Clear view"));

    assert.strictEqual(bodyRows(dock).length, 0);
    const cleared = explanationText(dock.model.explanation.getSnapshot());
    assert.strictEqual(dock.root.querySelector(".qd-card-title")?.textContent ?? undefined, cleared?.title);
  });

  it("renders only where the host puts it, and nothing on import", async () => {
    assert.strictEqual(document.body.innerHTML, "");
    const dock = await inAct(() => mountDock());
    assert.deepStrictEqual(Array.from(document.body.children), [dock.container]);
    assert.strictEqual(dock.container.children.length, 1);
  });

  it("two docks mounted at once each render their own timeline", async () => {
    const first = await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);
    const second = await mountOpen([
      decisionRecord({ evaluationId: "b", at: 100 }),
      decisionRecord({ evaluationId: "c", at: 200 }),
    ]);

    assert.notStrictEqual(first.root, second.root);
    assert.deepStrictEqual(column(first, "id"), ["a"]);
    assert.deepStrictEqual(column(second, "id"), ["b", "c"]);
  });

  it("carries its own typography and colours rather than inheriting the host's", async () => {
    await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);
    // The island has no inline style: its own stylesheet, adopted into the root, sets each one on the host and the dock.
    const host = declarationsOf(ISLAND_CSS, ":host");
    for (const property of ["font-family", "font-size", "color"]) assert.isTrue(host.has(property), `the dock sets ${property} itself`);
    assert.isTrue(declarationsOf(ISLAND_CSS, ".qd-dock").has("background"), "the dock sets background itself");
  });
});

describe("screen 1 — the decision log", () => {
  it("shows one row per record, with the environment as a badge", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "b", at: 200, environment: "Client" }),
    ]);

    assert.deepStrictEqual(column(dock, "id"), ["a", "b"]);
    assert.deepStrictEqual(column(dock, "env"), ["Server", "Client"]);
    assert.strictEqual(dock.within.queryAllByRole("grid").length, 1);
  });

  it("renders three distinct verdict classes", async () => {
    const allowed = await decide(hasPermission(read));
    const denied = await decide(hasPermission(write));
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, outcome: new Decided({ decision: allowed }) }),
      decisionRecord({ evaluationId: "d", at: 200, outcome: new Decided({ decision: denied }) }),
      failing("e", 300),
    ]);

    const tags = bodyRows(dock).map((row) => row.querySelector(".qd-verdict"));
    assert.deepStrictEqual(
      tags.map((tag) => tag?.textContent),
      ["ALLOW", "DENY", "ERROR"],
    );
    // The class carries the verdict where the old row carried `data-verdict`.
    assert.deepStrictEqual(
      tags.map((tag) => Array.from(tag?.classList ?? []).filter((name) => name.startsWith("qd-verdict--"))),
      [["qd-verdict--allow"], ["qd-verdict--deny"], ["qd-verdict--error"]],
    );
  });

  it("a failed row invents no duration", async () => {
    const dock = await mountOpen([failing("e", 100)]);

    // A zero would read as "instantaneous" rather than as "never finished".
    assert.strictEqual(cellsOf(firstRow(dock))[5]?.textContent, "");
  });

  it("an absent action or resource renders blank, never 'undefined'", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);

    const row = firstRow(dock);
    assert.notInclude(row.textContent ?? "", "undefined");
    assert.strictEqual(cellsOf(row)[2]?.textContent, "");
    assert.strictEqual(cellsOf(row)[3]?.textContent, "");
  });

  it("shows the action and the resource when there are any", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, action: "publish", resource: { id: "invoice-42" } }),
    ]);

    const cells = cellsOf(firstRow(dock));
    assert.strictEqual(cells[2]?.textContent, "publish");
    assert.strictEqual(cells[3]?.textContent, "invoice-42");
  });

  it("an unfamiliar environment renders as itself", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100, environment: "lambda-eu-3" })]);

    assert.deepStrictEqual(column(dock, "env"), ["lambda-eu-3"]);
  });

  it("the pair badge moves to the partner, from either end", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-7", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "ev-7", at: 200, environment: "Client" }),
    ]);
    const [origin, continuation] = dock.model.timeline.getSnapshot().entries.map(entryKey);
    const rowAt = (index: number): HTMLElement => {
      const found = bodyRows(dock)[index];
      if (found === undefined) throw new Error(`no row ${String(index)}`);
      return found;
    };
    const pressP = async (index: number): Promise<void> => {
      await inAct(() => rowAt(index).focus());
      await inAct(() => rowAt(index).dispatchEvent(new KeyboardEvent("keydown", { key: "p", bubbles: true, cancelable: true })));
    };

    // The cue names the key, in the pair cell's description and in the row's own accessible text.
    assert.strictEqual(rowAt(0).querySelector(".qd-col-pair")?.getAttribute("title"), PAIR_HINT);
    assert.include(rowAt(0).querySelector(".qd-col-env")?.textContent ?? "", PAIR_HINT);

    // From the origin, to the continuation: selected, and read in the inspector.
    await pressP(0);
    assert.strictEqual(dock.model.dock.getSnapshot().selectedKey, continuation);
    assert.include(text(dock, "qadi-inspector"), "Client");

    // Back to the log, and from the continuation to the origin.
    await goTo(dock, "Log");
    await pressP(1);
    assert.strictEqual(dock.model.dock.getSnapshot().selectedKey, origin);
    assert.include(text(dock, "qadi-inspector"), "Server");
  });

  it("the partner key does nothing on a row alone, or when the partner is no longer held", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "solo", at: 100 })]);
    const [only] = bodyRows(dock);
    assert.isNull(only?.querySelector(".qd-col-pair")?.getAttribute("title"));

    await inAct(() => only?.focus());
    await inAct(() => only?.dispatchEvent(new KeyboardEvent("keydown", { key: "p", bubbles: true, cancelable: true })));

    assert.isUndefined(dock.model.dock.getSnapshot().selectedKey);
    assert.strictEqual(dock.model.dock.getSnapshot().tab, "log");
  });

  it("a disagreeing pair is marked on both rows", async () => {
    const allowed = await decide(hasPermission(read));
    const denied = await decide(hasPermission(write));
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-7", at: 100, environment: "Server", outcome: new Decided({ decision: allowed }) }),
      decisionRecord({ evaluationId: "ev-7", at: 200, environment: "Client", outcome: new Decided({ decision: denied }) }),
    ]);

    assert.deepStrictEqual(column(dock, "pair"), ["⇅ differs", "⇅ differs"]);
  });

  it("an agreeing pair reads as one story with a direction", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-7", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "ev-7", at: 200, environment: "Client" }),
    ]);

    assert.deepStrictEqual(column(dock, "pair"), ["⇅ continued", "⇅ continues"]);
  });

  it("a resource with no id falls back to naming its keys", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, resource: { tenantId: "acme", stage: "draft" } }),
    ]);

    // Better than blank: it at least says what the resource *was*.
    assert.strictEqual(cellsOf(firstRow(dock))[3]?.textContent, "tenantId, stage");
  });

  it("an orphan row has no subject, resource or duration to show", async () => {
    const dock = await mountOpen([obligationRecord({ evaluationId: "ghost", at: 100 })]);

    const cells = cellsOf(firstRow(dock));
    assert.strictEqual(cells[1]?.textContent, "");
    assert.strictEqual(cells[3]?.textContent, "");
    assert.strictEqual(cells[5]?.textContent, "");
  });

  it("free text narrows the table", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "alpha", at: 100 }),
      decisionRecord({ evaluationId: "beta", at: 200 }),
    ]);

    await type(filterInput(dock), "alpha");

    assert.deepStrictEqual(column(dock, "id"), ["alpha"]);
  });

  it("an environment chip narrows, and the reset chip widens again", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "s", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "c", at: 200, environment: "Client" }),
    ]);

    await click(dock.within.getByRole("button", "Client"));
    assert.deepStrictEqual(column(dock, "id"), ["c"]);

    await click(dock.within.getByRole("button", "All"));
    assert.strictEqual(bodyRows(dock).length, 2);
  });

  it("an unpaired row shows no badge at all", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "solo", at: 100 })]);

    assert.deepStrictEqual(column(dock, "pair"), [""]);
    assert.strictEqual(dock.root.querySelectorAll(".qd-pair--differs").length, 0);
  });

  it("contains a long value instead of letting it widen the table", async () => {
    const dock = await mountOpen([
      decisionRecord({
        evaluationId: "a",
        at: 100,
        resource: { id: "urn:acme:tenant:0123456789:invoice:9876543210:revision:42" },
      }),
    ]);

    assert.strictEqual(cellsOf(firstRow(dock))[3]?.textContent, "urn:acme:tenant:0123456789:invoice:9876543210:revision:42");
    // The cell is a grid track: it clips and ellipsises where the table cell set an inline max-width.
    const cell = declarationsOf(ISLAND_CSS, ".qd-cell");
    assert.strictEqual(cell.get("text-overflow"), "ellipsis");
    assert.strictEqual(cell.get("overflow"), "hidden");
    assert.strictEqual(cell.get("min-width"), "0");
  });
});

describe("screen 2 — the inspector", () => {
  it("with nothing selected it invites a selection", async () => {
    const dock = await mountOpen([decisionRecord({ evaluationId: "a", at: 100 })]);
    await goTo(dock, "Inspector");

    assert.isTrue(present(dock, "qadi-inspector-empty"));
  });

  it("renders the explanation tree, marked node by node", async () => {
    const policy = allOf([hasPermission(write), hasPermission(read)]);
    const decision = await decide(policy);
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, policy, outcome: new Decided({ decision }) }),
    ]);
    await inspectFirst(dock);
    // A denial opens on Why not (ADR-QD-246); these tests read the explanation tree.
    await goTo(dock, "Explanation");

    const nodes = Array.from(dock.root.querySelectorAll("[data-testid=qadi-node]"));
    assert.deepStrictEqual(
      nodes.map((node) => node.getAttribute("data-status")),
      // The root, the child that denied, and the child never reached.
      ["Denied", "Denied", "NeverResolved"],
    );
  });

  it("a short-circuited node says 'never resolved' rather than showing a cross", async () => {
    const policy = allOf([hasPermission(write), hasPermission(read)]);
    const decision = await decide(policy);
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, policy, outcome: new Decided({ decision }) }),
    ]);
    await inspectFirst(dock);
    // A denial opens on Why not (ADR-QD-246); these tests read the explanation tree.
    await goTo(dock, "Explanation");

    const skipped = Array.from(dock.root.querySelectorAll("[data-testid=qadi-node]")).filter(
      (node) => node.getAttribute("data-status") === "NeverResolved",
    );
    assert.strictEqual(skipped.length, 1);
    assert.isTrue(present(dock, "qadi-never-resolved"));
  });

  it("a failed row gets an error panel and no explanation tree", async () => {
    const dock = await mountOpen([failing("e", 100)]);
    await inspectFirst(dock);

    assert.strictEqual(text(dock, "qadi-failure-tag"), "MissingResource");
    assert.include(text(dock, "qadi-failure"), "not a denial");
    // An empty requirement tree reads as "no requirements", which reads as "allowed".
    assert.isFalse(present(dock, "qadi-explanation"));
  });

  it("undefined visible fields render as 'every field', not as none", async () => {
    const decision = await decide(hasPermission(read));
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, policy: hasPermission(read), outcome: new Decided({ decision }) }),
    ]);
    await inspectFirst(dock);

    assert.isTrue(present(dock, "qadi-fields-all"));
    assert.isFalse(present(dock, "qadi-fields-none"));
  });

  it("a narrowed grant lists what stayed visible", async () => {
    const policy = hasPermission(read, { fields: ["id", "title"] });
    const decision = await decide(policy);
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, policy, outcome: new Decided({ decision }) }),
    ]);
    await inspectFirst(dock);

    assert.strictEqual(text(dock, "qadi-fields-some"), "id, title");
  });

  it("a denial has no field panel: it grants nothing to narrow", async () => {
    const decision = await decide(hasPermission(write));
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "d", at: 100, policy: hasPermission(write), outcome: new Decided({ decision }) }),
    ]);
    await inspectFirst(dock);

    assert.isFalse(present(dock, "qadi-fields"));
  });

  it("lists duties, marks advisory from binding, and names the state as unobservable", async () => {
    const policy = obliged(obligation("audit"), obliged(obligation("notify", {}, { advisory: true }), hasPermission(read)));
    const decision = await decide(policy);
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, policy, outcome: new Decided({ decision }) }),
    ]);
    await inspectFirst(dock);

    const duties = text(dock, "qadi-obligations");
    assert.include(duties, "audit");
    assert.include(duties, "binding");
    assert.include(duties, "notify");
    assert.include(duties, "advisory");
    // Per-duty state would be an invention: a handler receives the whole set and reports once.
    assert.include(text(dock, "qadi-obligation-state"), "not yet");
  });

  it("shows the gate outcome once it has arrived", async () => {
    const policy = obliged(obligation("audit"), hasPermission(read));
    const decision = await decide(policy);
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "ev-7", at: 100, policy, outcome: new Decided({ decision }) }),
      obligationRecord({ evaluationId: "ev-7", at: 101, outcome: "Refused" }),
    ], {}, 1);
    await inspectFirst(dock);

    const state = text(dock, "qadi-obligation-state");
    assert.include(state, "Refused");
    assert.include(state, "not observable");
  });

  it("no cache consulted is worded differently from a miss", async () => {
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "none", at: 100 }),
      decisionRecord({ evaluationId: "missed", at: 200, cache: "miss" }),
      decisionRecord({ evaluationId: "hit", at: 300, cache: "hit" }),
    ]);

    const cacheTextFor = async (index: number) => {
      await goTo(dock, "Log");
      const row = bodyRows(dock)[index];
      if (row === undefined) throw new Error("no row");
      await click(row);
      return text(dock, "qadi-cache-state");
    };

    // Absent means no cache was consulted at all; "miss" means one was asked and did not have it.
    assert.strictEqual(await cacheTextFor(0), "no cache was consulted");
    assert.include(await cacheTextFor(1), "miss");
    assert.include(await cacheTextFor(2), "hit");
  });

  it("a decision whose trace stops at the root says it was not disclosed", async () => {
    const dock = await mountOpen([
      decisionRecord({
        evaluationId: "a",
        at: 100,
        policy: allOf([hasPermission(read), hasPermission(write)]),
        outcome: new Decided({ decision: await decide(hasPermission(read)) }),
      }),
    ]);
    await inspectFirst(dock);

    assert.include(text(dock, "qadi-trace-undisclosed"), "not disclosed");
  });

  it("a short-circuited tree is not reported as undisclosed", async () => {
    // The first child *was* evaluated, so the trace reached the reader: this is the evaluator saving work.
    const policy = allOf([hasPermission(write), hasPermission(read)]);
    const dock = await mountOpen([
      decisionRecord({ evaluationId: "a", at: 100, policy, outcome: new Decided({ decision: await decide(policy) }) }),
    ]);
    await inspectFirst(dock);
    // A denial opens on Why not (ADR-QD-246); these tests read the explanation tree.
    await goTo(dock, "Explanation");

    assert.isFalse(present(dock, "qadi-trace-undisclosed"));
    assert.isTrue(present(dock, "qadi-never-resolved"));
  });

  it("an orphaned outcome explains why there is nothing to explain", async () => {
    const dock = await mountOpen([obligationRecord({ evaluationId: "ghost", at: 100, outcome: "Refused" })]);
    await inspectFirst(dock);

    assert.include(text(dock, "qadi-orphan"), "never did");
  });

  it("an orphaned outcome that names its question shows who, what and which resource", async () => {
    const dock = await mountOpen([
      obligationRecord({
        evaluationId: "ghost",
        at: 100,
        outcome: "Refused",
        subjectId: "rania",
        action: "approve",
        resourceId: "doc-9",
      }),
    ]);
    await inspectFirst(dock);

    assert.strictEqual(text(dock, "qadi-orphan-question"), "for subject rania, action approve, resource doc-9");
  });

  it("an orphaned outcome from before the record named its question shows no question line", async () => {
    const dock = await mountOpen([obligationRecord({ evaluationId: "ghost", at: 100, outcome: "Refused" })]);
    await inspectFirst(dock);

    assert.isFalse(present(dock, "qadi-orphan-question"));
  });

  it("a selection dropped by capacity says the buffer moved on", async () => {
    const first = decisionRecord({ evaluationId: "old", at: 100 });
    const dock = await mountOpen([first], { capacity: 1 });
    await inspectFirst(dock);
    assert.strictEqual(text(dock, "qadi-inspector-id"), "old");

    await inAct(() =>
      dock.handle.configure({ source: sourceOf([first, decisionRecord({ evaluationId: "new", at: 900 })]), capacity: 1 }),
    );
    await inAct(() => vi.waitFor(() => assert.isTrue(present(dock, "qadi-inspector-evicted"))));

    // Not a silent return to the placeholder.
    assert.include(text(dock, "qadi-inspector-evicted"), "scrolled out of the log");
  });
});

describe("the gate registry lives as long as the dock", () => {
  const asked = [{ policy: hasPermission(read) }];
  const guardIds = (dock: MountedDock) => dock.root.querySelectorAll("[data-testid=qadi-instance]").length;

  it("holds exactly one subscription under StrictMode", async () => {
    const double = makeGateRegistryDouble([guard("a")]);
    await inAct(() => mountDock({ gates: double.registry }, true));
    await settle();

    assert.strictEqual(double.listeners(), 1);
  });

  it("moves its one subscription to a swapped registry and lists the new guards at once", async () => {
    const first = makeGateRegistryDouble([guard("a")]);
    const second = makeGateRegistryDouble([guard("b"), guard("c")]);
    const dock = await inAct(() => mountDock({ gates: first.registry, questions: () => asked }));
    await settle();
    assert.strictEqual(first.listeners(), 1);
    await openDock(dock);
    await goTo(dock, "Guards");
    assert.strictEqual(guardIds(dock), 1);

    await inAct(() => dock.handle.configure({ gates: second.registry, questions: () => asked }));
    await settle();

    assert.strictEqual(first.listeners(), 0);
    assert.strictEqual(second.listeners(), 1);
    assert.strictEqual(guardIds(dock), 2);
  });

  it("leaves no subscription behind when it unmounts", async () => {
    const double = makeGateRegistryDouble([guard("a")]);
    const dock = await inAct(() => mountDock({ gates: double.registry }));
    await settle();
    assert.strictEqual(double.listeners(), 1);

    await inAct(() => dock.handle.unmount());

    assert.strictEqual(double.listeners(), 0);
  });

  it("subscribes to nothing and says where guards come from when handed no registry", async () => {
    const double = makeGateRegistryDouble([guard("a")]);
    const dock = await inAct(() => mountDock({ questions: () => asked }));
    await settle();
    assert.strictEqual(double.subscriptions(), 0);
    await openDock(dock);
    await goTo(dock, "Guards");

    assert.include(text(dock, "qadi-gates-absent"), "atoms.gates, from @qadi/react");
    // The pick button the Guards tab carried is the toolbar's `Lens` toggle, which says it has nothing to point at.
    assert.strictEqual(dock.within.getByRole("button", /Lens/).getAttribute("aria-disabled"), "true");
  });

  it("states a registry that throws, claims nothing about who is asking, and mounts without throwing", async () => {
    const double = makeGateRegistryDouble([guard("a")]);
    double.failReads(new Error("registry exploded"));
    const dock = await inAct(() => mountDock({ gates: double.registry, questions: () => asked }));
    await settle();
    await openDock(dock);
    await goTo(dock, "Guards");

    assert.include(text(dock, "qadi-gates-failed"), "registry exploded");
    assert.strictEqual(dock.root.querySelectorAll("[data-testid=qadi-question]").length, 1);
    assert.isFalse(present(dock, "qadi-question-unmounted"));
    assert.isFalse(present(dock, "qadi-highlight"));
    assert.strictEqual(guardIds(dock), 0);
    assert.strictEqual(stopCards(dock).length, 0);
  });
});
