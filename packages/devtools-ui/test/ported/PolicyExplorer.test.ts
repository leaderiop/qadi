/**
 * JOB 2 ledger, E2.1 to E2.12, rendered.
 *
 * Ported from `@qadi/devtools`'s `PolicyExplorer.test.tsx`. The load-bearing case is E2.1, and it is why the tree has a
 * `showStatus` switch at all: `inspect(policy, undefined)` marks every node `NeverResolved`, which the Inspector
 * correctly reads as "this branch was short-circuited" and which here would say a policy was skipped when it was simply
 * never run. A screen describing a rule must state no verdict (INV-QD-041).
 *
 * Owner row 2 mounts the island in place of rendering the panel over a session it owned: the rail is built from what the
 * mounted log has seen (a policy decided so many times is that many decision records, the newest first) and from the
 * catalogue (a declared policy that never ran), and the Policies tab is a `tab` (row 4). The old row that read the rail
 * item's inline `style` reads its `qd-rail-item--selected` class, which the stylesheet's rule draws. Every expected text
 * and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, anyOf, hasPermission, hasRole, not, permission, toJson } from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { inAct } from "../dock/act.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { decisionRecord, goTo, mountOpen, read } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

const write = permission("doc", "write");

let serial = 0;

/** `count` decisions of `policy`, the first at `at`, one millisecond apart: a rail holds a policy as often as the log saw it. */
const decided = (policy: Policy, count: number, at: number): ReadonlyArray<StoredRecord> =>
  Array.from({ length: count }, (_, index) => {
    serial += 1;
    return decisionRecord({ evaluationId: `p${String(serial)}`, at: at + index, policy });
  });

/** A dock over `records`, open on the Policies tab. */
const policiesDock = async (
  records: ReadonlyArray<StoredRecord>,
  options: NonNullable<Parameters<typeof mountOpen>[1]> = {},
): Promise<MountedDock> => {
  const dock = await mountOpen(records, options);
  await goTo(dock, /^Policies/);
  return dock;
};

const click = (element: HTMLElement | null | undefined): Promise<void> =>
  inAct(() => {
    if (element === null || element === undefined) throw new Error("expected an element");
    element.click();
  });

const all = (dock: MountedDock, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid=${id}]`));

const one = (dock: MountedDock, id: string): HTMLElement | null => all(dock, id)[0] ?? null;

const nodes = (dock: MountedDock) => all(dock, "qadi-node");

const paste = (dock: MountedDock, text: string): Promise<boolean> =>
  inAct(() => {
    const box = one(dock, "qadi-policy-json");
    if (!(box instanceof HTMLTextAreaElement)) throw new Error("expected the JSON box");
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(box, text);
    return box.dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("the rail", () => {
  // E2.12
  it("with nothing to show, explains that the rail fills as decisions arrive", async () => {
    const dock = await policiesDock([]);
    const empty = one(dock, "qadi-policies-empty")?.textContent ?? "";
    assert.include(empty, "log has seen");
    assert.include(empty, "catalogue");
  });

  it("lists each policy with how often it decided", async () => {
    const dock = await policiesDock([...decided(hasPermission(write), 1, 1), ...decided(hasPermission(read), 3, 10)]);

    const items = all(dock, "qadi-policy-rail-item");
    assert.strictEqual(items.length, 2);
    assert.include(items[0]?.textContent ?? "", "3 decisions");
    assert.include(items[1]?.textContent ?? "", "1 decision");
  });

  it("marks a policy that has never been evaluated", async () => {
    const dock = await policiesDock([], { catalogue: { policies: { read: hasPermission(read) } } });
    assert.include(all(dock, "qadi-policy-rail-item")[0]?.textContent ?? "", "never evaluated");
  });

  it("a rail click chooses that policy", async () => {
    const dock = await policiesDock([...decided(hasPermission(write), 1, 1), ...decided(hasPermission(read), 1, 10)]);
    assert.include(nodes(dock)[0]?.textContent ?? "", "doc:read");

    await click(all(dock, "qadi-policy-rail-item")[1]);
    assert.include(nodes(dock)[0]?.textContent ?? "", "doc:write");
  });

  it("says so when the chosen policy has left the log", async () => {
    const dock = await policiesDock([...decided(hasPermission(write), 1, 1), ...decided(hasPermission(read), 1, 10)], { capacity: 2 });
    await click(all(dock, "qadi-policy-rail-item")[1]);

    await inAct(() => dock.model.timeline.acceptMany(decided(hasPermission(read), 2, 100)));

    assert.include(nodes(dock)[0]?.textContent ?? "", "doc:write");
    assert.include(one(dock, "qadi-policies-evicted")?.textContent ?? "", "no longer in the log");
  });

  it("highlights the chosen policy only while no draft covers it", async () => {
    const dock = await policiesDock(decided(hasPermission(read), 1, 1));
    const item = (): Element | undefined => all(dock, "qadi-policy-rail-item")[0];
    const highlighted = (): boolean => item()?.classList.contains("qd-rail-item--selected") ?? false;
    assert.isTrue(highlighted());
    // The class is what draws it: the stylesheet gives the selected item its own fill and ink.
    const rule = declarationsOf(ISLAND_CSS, ".qd-rail-item--selected");
    assert.strictEqual(rule.get("background"), "var(--qd-raised)");
    assert.strictEqual(rule.get("color"), "var(--qd-text)");

    await click(dock.within.getByRole("button", "JSON"));
    await paste(dock, Effect.runSync(toJson(hasRole("editor"))));
    await click(one(dock, "qadi-policy-load"));
    assert.isFalse(highlighted());
  });
});

describe("the structure view", () => {
  // E2.1: the rule this screen exists to keep.
  it("shows a policy with no verdict on any node", async () => {
    const dock = await policiesDock(decided(allOf([hasPermission(read), hasRole("editor")]), 1, 1));

    assert.strictEqual(nodes(dock).length, 3);
    // No status attribute, no marks, no "never resolved": the policy was not skipped, it was never run.
    assert.isTrue(nodes(dock).every((node) => node.getAttribute("data-status") === null));
    assert.deepStrictEqual(all(dock, "qadi-never-resolved"), []);
    for (const mark of ["✓", "✗", "·"]) {
      assert.notInclude(one(dock, "qadi-policies")?.textContent ?? "", mark);
    }
  });

  it("still names each requirement and its combining algorithm", async () => {
    const dock = await policiesDock(decided(anyOf([hasPermission(read)]), 1, 1));
    const text = one(dock, "qadi-policies")?.textContent ?? "";
    assert.include(text, "any of");
    assert.include(text, "doc:read");
  });

  it("states a field restriction, which understating would overstate the grant", async () => {
    const dock = await policiesDock(decided(hasPermission(read, { fields: ["id", "title"] }), 1, 1));
    assert.include(one(dock, "qadi-policies")?.textContent ?? "", "exposing only id, title");
  });

  it("a path-aware field spec renders as the literal string it is", async () => {
    const dock = await policiesDock(decided(hasPermission(read, { fields: ["id", "contact.*"] }), 1, 1));
    assert.include(one(dock, "qadi-policies")?.textContent ?? "", "exposing only id, contact.*");
  });
});

describe("depth", () => {
  // E2.11
  it("shows the policy's depth beside the bound it would be evaluated under", async () => {
    const dock = await policiesDock(decided(allOf([hasPermission(read)]), 1, 1));
    assert.include(one(dock, "qadi-policy-depth")?.textContent ?? "", "depth 1 of 64");
    assert.isNull(one(dock, "qadi-depth-over"));
  });

  it("flags a policy deeper than the default bound", async () => {
    let policy: Policy = hasPermission(read);
    for (let i = 0; i < 65; i += 1) policy = allOf([policy]);

    const dock = await policiesDock(decided(policy, 1, 1));
    assert.include(one(dock, "qadi-depth-over")?.textContent ?? "", "PolicyTooDeep");
  });
});

describe("simplify", () => {
  // E2.8: the correction the design document had to make about itself: the screen offers no double-negation
  // elimination the library refuses.
  it("says a policy with nothing to rewrite is already simple", async () => {
    const dock = await policiesDock(decided(not(not(hasPermission(read))), 1, 1));
    assert.include(one(dock, "qadi-simplify-effect")?.textContent ?? "", "already as simple");
  });

  it("says a rewritable policy would collapse or flatten", async () => {
    const dock = await policiesDock(decided(allOf([hasPermission(read)]), 1, 1));
    assert.include(one(dock, "qadi-simplify-effect")?.textContent ?? "", "would collapse");
  });

  // E2.10: previewing is not applying.
  it("simplify, cancel and apply are three controls on three commands", async () => {
    const dock = await policiesDock(decided(allOf([hasPermission(read)]), 1, 1));
    assert.strictEqual(nodes(dock).length, 2);
    assert.isNull(dock.within.queryByRole("button", "Apply"));

    await click(one(dock, "qadi-simplify"));
    assert.strictEqual(one(dock, "qadi-simplify")?.textContent, "Cancel");
    assert.strictEqual(nodes(dock).length, 1);

    await click(one(dock, "qadi-simplify"));
    assert.strictEqual(nodes(dock).length, 2);

    await click(one(dock, "qadi-simplify"));
    await click(dock.within.getByRole("button", "Apply"));
    assert.strictEqual(nodes(dock).length, 1);
    assert.strictEqual(one(dock, "qadi-simplify")?.textContent, "Simplify");
    assert.include(one(dock, "qadi-simplify-effect")?.textContent ?? "", "already as simple");
  });
});

describe("the JSON view", () => {
  // E2.3: the real codec, not an approximation.
  it("the Tree/JSON button switches the view and shows what `toJson` produces", async () => {
    const policy = allOf([hasPermission(read)]);
    const dock = await policiesDock(decided(policy, 1, 1));
    await click(dock.within.getByRole("button", "JSON"));

    const box = one(dock, "qadi-policy-json");
    assert.strictEqual(box instanceof HTMLTextAreaElement ? box.value : undefined, Effect.runSync(toJson(policy)));
    await click(dock.within.getByRole("button", "Tree"));
    assert.isNull(one(dock, "qadi-policy-json"));
  });

  // E2.5
  it("typing and load redraw the tree from a pasted policy", async () => {
    const dock = await policiesDock(decided(hasPermission(read), 1, 1));
    await click(dock.within.getByRole("button", "JSON"));
    await paste(dock, Effect.runSync(toJson(anyOf([hasRole("editor"), hasRole("admin")]))));
    await click(one(dock, "qadi-policy-load"));
    await click(dock.within.getByRole("button", "Tree"));

    assert.strictEqual(nodes(dock).length, 3);
    assert.include(nodes(dock)[0]?.textContent ?? "", "any of");
  });

  // E2.4: the ordinary way to learn a payload is malformed.
  it("a paste that does not decode shows the issue beside the box", async () => {
    const dock = await policiesDock(decided(hasPermission(read), 1, 1));
    await click(dock.within.getByRole("button", "JSON"));
    await paste(dock, '{"_tag":"NotAPolicy"}');
    await click(one(dock, "qadi-policy-load"));

    assert.isNotNull(one(dock, "qadi-policy-json-error"));
    assert.isNotNull(one(dock, "qadi-policy-json"));
  });
});
