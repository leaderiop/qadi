/**
 * The questions panel says when a group of guards cannot be stood behind (DVMOD-05, ADR-QD-239):
 * a guard with no key joins no question, and guards a hash collision put together may ask
 * different ones. A plain group carries no marker.
 */
import { assert, describe, it } from "@effect/vitest";
import { render, screen } from "@testing-library/react";
import { hasPermission, permission } from "@qadi/core";
import { QuestionsPanel } from "../../src/react/QuestionsPanel.tsx";
import { guard, liveNotice, readPolicy } from "../helpers.ts";
import { panelInput } from "./questionsPanelInput.ts";

const asked = [{ policy: readPolicy }];

// Two policies sharing one hash, pinned by a search; see `GatesKey.test.ts`.
const collidingA = hasPermission(permission("doc", "p-59829"));
const collidingB = hasPermission(permission("doc", "p-1204976"));

const panel = (gates: Parameters<typeof panelInput>[0]["gates"]) =>
  render(<QuestionsPanel diagnostics={liveNotice} {...panelInput({ questions: asked, gates })} />);

describe("the questions panel flags the groups the join cannot stand behind (DVMOD-05)", () => {
  it("a plain group has no marker and no flagged block", () => {
    panel([guard("a", readPolicy), guard("b", readPolicy)]);

    assert.isNull(screen.queryByTestId("qadi-flagged-groups"));
    assert.isNull(screen.queryByTestId("qadi-group-unkeyable"));
    assert.isNull(screen.queryByTestId("qadi-group-collided"));
  });

  it("an unkeyable guard is listed alone under its marker, and its question is not claimed", () => {
    panel([guard("a", readPolicy, { resource: { id: "x", cleanup: () => undefined } })]);

    const marker = screen.getByTestId("qadi-group-unkeyable");
    assert.strictEqual(marker.textContent, "not keyable");
    assert.strictEqual(marker.getAttribute("aria-label"), "not keyable: joins no question");
    assert.isNull(screen.queryByTestId("qadi-group-collided"));
    assert.strictEqual(screen.getAllByTestId("qadi-instance").length, 1);
  });

  it("a collided group is listed under its marker, with both guards", () => {
    panel([guard("a", collidingA), guard("b", collidingB)]);

    const marker = screen.getByTestId("qadi-group-collided");
    assert.strictEqual(marker.textContent, "hash collision");
    assert.strictEqual(marker.getAttribute("aria-label"), "hash collision: these guards may ask different questions");
    assert.isNull(screen.queryByTestId("qadi-group-unkeyable"));
    assert.strictEqual(screen.getAllByTestId("qadi-flagged-group").length, 1);
    assert.strictEqual(screen.getAllByTestId("qadi-instance").length, 2);
  });
});
