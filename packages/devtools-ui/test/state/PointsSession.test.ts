import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { describe, expect, it } from "vitest";
import {
  NO_POINTS,
  announcements,
  compareButton,
  pointsReason,
  makePointsSession,
  markButton,
  pointTag,
} from "../../src/state/PointsSession.ts";

const open = () => {
  const scope = Scope.makeUnsafe();
  const session = Effect.runSync(makePointsSession().pipe(Scope.provide(scope)));
  return { session, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
};

describe("the two log points (BEH-QD-988)", () => {
  it("starts with neither point, and `m` marks the row as point A and says so", () => {
    const { session } = open();

    expect(session.points.getSnapshot()).toEqual(NO_POINTS);
    expect(session.mark("k1")).toBe("Point A marked.");
    expect(session.points.getSnapshot()).toEqual({ a: "k1", b: undefined });
  });

  it("`m` on point A clears A and B, and says so", () => {
    const { session } = open();
    session.mark("k1");
    session.compare("k2");

    expect(session.mark("k1")).toBe(announcements.cleared);
    expect(session.points.getSnapshot()).toEqual(NO_POINTS);
  });

  it("`m` on another row moves A there and clears B", () => {
    const { session } = open();
    session.mark("k1");
    session.compare("k2");

    expect(session.mark("k3")).toBe(announcements.marked);
    expect(session.points.getSnapshot()).toEqual({ a: "k3", b: undefined });
  });

  it("`c` with no point A answers the refusal and changes nothing", () => {
    const { session } = open();
    const before = session.points.getSnapshot();

    expect(session.compare("k1")).toBe("Mark a row as point A first.");
    expect(session.points.getSnapshot()).toBe(before);
  });

  it("`c` sets point B to the row and announces nothing of its own", () => {
    const { session } = open();
    session.mark("k1");

    expect(session.compare("k2")).toBeUndefined();
    expect(session.points.getSnapshot()).toEqual({ a: "k1", b: "k2" });
  });

  it("`c` on point A refuses with a sentence, and the compare button's shorter reason says the same, and nothing changes", () => {
    const { session } = open();
    session.mark("k1");
    session.compare("k2");
    const before = session.points.getSnapshot();

    expect(session.compare("k1")).toBe(announcements.otherThanA);
    expect(session.points.getSnapshot()).toBe(before);
    expect(compareButton(before, "k1").reason).toBe("Select another row.");
  });

  it("does not notify when `c` names the row that is already point B", () => {
    const { session } = open();
    session.mark("k1");
    session.compare("k2");
    let notified = 0;
    session.points.subscribe(() => (notified += 1));

    session.compare("k2");

    expect(notified).toBe(0);
  });

  it("clears both points, and a closed scope leaves none", () => {
    const { session, close } = open();
    session.mark("k1");
    session.compare("k2");

    session.clear();
    expect(session.points.getSnapshot()).toEqual(NO_POINTS);

    session.mark("k1");
    close();
    expect(session.points.getSnapshot()).toEqual(NO_POINTS);
  });

  it("tags A and B by key, A first when one row is both", () => {
    expect(pointTag({ a: "k1", b: "k2" }, "k1")).toBe("A");
    expect(pointTag({ a: "k1", b: "k2" }, "k2")).toBe("B");
    expect(pointTag({ a: "k1", b: "k2" }, "k3")).toBeUndefined();
    expect(pointTag({ a: "k1", b: "k1" }, "k1")).toBe("A");
    expect(pointTag(NO_POINTS, "k1")).toBeUndefined();
  });
});

describe("the toolbar buttons' labels and reasons (BEH-QD-988)", () => {
  it("the mark button reads `Mark as point A`, `Clear point A` on A, and says why it cannot act with no selection", () => {
    expect(markButton(NO_POINTS, "k1")).toEqual({ label: "Mark as point A", reason: undefined });
    expect(markButton({ a: "k1", b: undefined }, "k1")).toEqual({ label: "Clear point A", reason: undefined });
    expect(markButton({ a: "k1", b: undefined }, "k2")).toEqual({ label: "Mark as point A", reason: undefined });
    expect(markButton(NO_POINTS, undefined)).toEqual({ label: "Mark as point A", reason: "Select a row first." });
  });

  it("the compare button gives each reason: no selection, no point A, and the selection is point A", () => {
    expect(compareButton({ a: "k1", b: undefined }, undefined).reason).toBe("Select a row first.");
    expect(compareButton(NO_POINTS, "k2").reason).toBe("Mark point A first.");
    expect(compareButton({ a: "k1", b: undefined }, "k1").reason).toBe("Select another row.");
    expect(compareButton({ a: "k1", b: undefined }, "k2")).toEqual({ label: "Compare with A", reason: undefined });
  });
});

describe("the one reason both toolbar buttons share (BEH-QD-988)", () => {
  it("is the compare button's reason, and the mark button's only when no row is selected", () => {
    const marked = { a: "k1", b: undefined };
    for (const [points, selected] of [
      [NO_POINTS, undefined],
      [NO_POINTS, "k2"],
      [marked, "k1"],
      [marked, "k2"],
    ] as const) {
      expect(pointsReason(points, selected)).toBe(compareButton(points, selected).reason);
      expect(markButton(points, selected).reason).toBe(selected === undefined ? pointsReason(points, selected) : undefined);
    }
  });
});
