/**
 * The Guards panel says when a group of guards cannot be stood behind (DVMOD-05, ADR-QD-239): a guard with no key joins
 * no question, and guards a hash collision put together may ask different ones. A plain group carries no marker.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.key.test.tsx`. Owner row 2 mounts the island in place of rendering the
 * panel with props: the guards reach it as the dock's `gates` registry and the question as its `questions` thunk, so the
 * model's join forms the groups, where the old file handed the panel a snapshot written out by hand. The join's own cases
 * are `@qadi/devtools`'s `Gates.test.ts` and `GatesKey.test.ts`. Every expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { hasPermission, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { gate } from "../support/gatesInput.ts";
import { allByTestId, byTestId, mountGuards } from "../support/questionsInput.ts";

const readPolicy = hasPermission(permission("doc", "read"));
const asked = [{ policy: readPolicy }];

// Two policies sharing one hash, pinned by a search; see `GatesKey.test.ts`.
const collidingA = hasPermission(permission("doc", "p-59829"));
const collidingB = hasPermission(permission("doc", "p-1204976"));

const panel = (gates: ReadonlyArray<GateInstance>) => mountGuards({ questions: asked, gates });

describe("the questions panel flags the groups the join cannot stand behind (DVMOD-05)", () => {
  it("a plain group has no marker and no flagged block", async () => {
    const dock = await panel([gate(readPolicy, { id: "a" }), gate(readPolicy, { id: "b" })]);

    assert.isNull(byTestId(dock, "qadi-flagged-groups"));
    assert.isNull(byTestId(dock, "qadi-group-unkeyable"));
    assert.isNull(byTestId(dock, "qadi-group-collided"));
  });

  it("an unkeyable guard is listed alone under its marker, and its question is not claimed", async () => {
    const dock = await panel([gate(readPolicy, { id: "a", resource: { id: "x", cleanup: () => undefined } })]);

    const marker = byTestId(dock, "qadi-group-unkeyable");
    assert.strictEqual(marker?.textContent, "not keyable");
    assert.strictEqual(marker?.getAttribute("aria-label"), "not keyable: joins no question");
    assert.isNull(byTestId(dock, "qadi-group-collided"));
    assert.strictEqual(allByTestId(dock, "qadi-instance").length, 1);
  });

  it("a collided group is listed under its marker, with both guards", async () => {
    const dock = await panel([gate(collidingA, { id: "a" }), gate(collidingB, { id: "b" })]);

    const marker = byTestId(dock, "qadi-group-collided");
    assert.strictEqual(marker?.textContent, "hash collision");
    assert.strictEqual(marker?.getAttribute("aria-label"), "hash collision: these guards may ask different questions");
    assert.isNull(byTestId(dock, "qadi-group-unkeyable"));
    assert.strictEqual(allByTestId(dock, "qadi-flagged-group").length, 1);
    assert.strictEqual(allByTestId(dock, "qadi-instance").length, 2);
  });
});
