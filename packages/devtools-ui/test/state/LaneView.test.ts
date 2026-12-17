/**
 * The sandbox lane's view state: the Log's source segment, the lane's rows and entry lookup, its caption, its session, and what the
 * lens popover says and offers about a sandboxed guard (ADR-QD-248, BEH-QD-1035, INV-QD-480, INV-QD-502).
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HashMap from "effect/HashMap";
import * as Scope from "effect/Scope";
import { describe, expect, it } from "vitest";
import { GatePolicy, hasPermission, makeSubject, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { CandidateSubject, Hold, dockText, emptyTimeline, entryKey, ingestAll, makeExternalStore, sandboxText } from "@qadi/devtools";
import type { Sandbox, SandboxLaneEntry } from "@qadi/devtools";
import {
  HoldControl,
  laneCaptionOf,
  laneEntryOf,
  laneRowsOf,
  laneTimelineOf,
  makeLaneSession,
  popoverSandboxOf,
  sourceSegmentOf,
} from "../../src/state/LaneView.ts";
import { laneEntry } from "../support/laneEntries.ts";
import { stored } from "../support/timelines.ts";

describe("the Log source segment", () => {
  it("is absent while the lane is empty and the page is shown, so a page that never sandboxes keeps today's toolbar", () => {
    expect(sourceSegmentOf("page", 0)).toBeUndefined();
  });

  it("offers Page and Sandbox lane with its count once the lane holds a decision, Page pressed", () => {
    expect(sourceSegmentOf("page", 2)).toEqual({
      group: "Log source",
      page: { text: "Page", pressed: true },
      lane: { text: "Sandbox lane", pressed: false, count: 2 },
    });
  });

  it("presses the lane's button while the lane is shown", () => {
    const segment = sourceSegmentOf("lane", 2);
    expect(segment?.page.pressed).toBe(false);
    expect(segment?.lane.pressed).toBe(true);
  });

  it("stays while the lane is shown and empty, so the way back to the page never vanishes", () => {
    expect(sourceSegmentOf("lane", 0)?.lane.count).toBe(0);
  });

  it("takes its words from dockText", () => {
    const segment = sourceSegmentOf("page", 1);
    expect([segment?.group, segment?.page.text, segment?.lane.text]).toEqual([dockText.lane.group, dockText.lane.page, dockText.lane.lane]);
  });
});

describe("the lane's rows and entry lookup", () => {
  const lane = [laneEntry("a", 1), laneEntry("b", 2, "deny"), laneEntry("c", 3)];

  it("lists each entry alone, in the lane's order, which is the page grid's (oldest first)", () => {
    const rows = laneRowsOf(lane);
    expect(rows.map((row) => row.entry.evaluationId)).toEqual(["a", "b", "c"]);
    expect(rows.every((row) => row.role === "Alone" && row.partners.length === 0 && !row.disagrees)).toBe(true);
  });

  it("makes the entries a timeline for the grid and for a guard's decision link", () => {
    expect(laneTimelineOf(lane).entries.map((entry) => entry.evaluationId)).toEqual(["a", "b", "c"]);
  });

  it("finds an entry by its key and never by its position", () => {
    const [first, second] = lane;
    if (first === undefined || second === undefined) throw new Error("fixture");
    expect(laneEntryOf(lane, entryKey(second.entry))).toBe(second);
    // A newer entry arriving at the end moves no key.
    const grown = [...lane, laneEntry("d", 4)];
    expect(laneEntryOf(grown, entryKey(second.entry))).toBe(second);
  });

  it("finds nothing for a page row's key, for an unknown key and for no key", () => {
    const page = ingestAll(emptyTimeline(), [stored("a", 1)]).entries[0];
    if (page === undefined) throw new Error("fixture");
    expect(laneEntryOf(lane, entryKey(page))).toBeUndefined();
    expect(laneEntryOf(lane, "nothing")).toBeUndefined();
    expect(laneEntryOf(lane, undefined)).toBeUndefined();
  });
});

describe("the lane's caption", () => {
  it("says what the lane is, and adds the empty line only while it holds nothing", () => {
    expect(laneCaptionOf(2)).toEqual({ caption: sandboxText.laneCaption, empty: undefined });
    expect(laneCaptionOf(0)).toEqual({ caption: sandboxText.laneCaption, empty: "The sandbox has decided nothing yet." });
  });
});

const open = (lane = makeExternalStore<ReadonlyArray<SandboxLaneEntry>>([])) => {
  const scope = Scope.makeUnsafe();
  const session = Effect.runSync(makeLaneSession(lane).pipe(Scope.provide(scope)));
  return { lane, session, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
};

describe("the lane's session", () => {
  it("starts on the page's rows and changes source when told to", () => {
    const { session, close } = open();
    expect(session.source.getSnapshot()).toBe("page");
    session.show("lane");
    expect(session.source.getSnapshot()).toBe("lane");
    session.show("page");
    expect(session.source.getSnapshot()).toBe("page");
    close();
  });

  it("follows the lane: its rows and its grid's keys gain each entry in order, keyed by the entry and not by its place", () => {
    const { lane, session, close } = open();
    expect(session.rows.getSnapshot()).toEqual([]);
    const a = laneEntry("a", 1);
    lane.set([a]);
    const b = laneEntry("b", 2);
    lane.set([a, b]);
    expect(session.rows.getSnapshot().map((row) => row.entry.evaluationId)).toEqual(["a", "b"]);
    expect(session.grid.keys.getSnapshot()).toEqual([entryKey(a.entry), entryKey(b.entry)]);
    session.grid.focusRow(entryKey(a.entry));
    lane.set([a, b, laneEntry("c", 3)]);
    expect(session.grid.focusKey.getSnapshot()).toBe(entryKey(a.entry));
    close();
  });

  it("stops following the lane when its scope closes", () => {
    const { lane, session, close } = open();
    close();
    lane.set([laneEntry("a", 1)]);
    expect(session.rows.getSnapshot()).toEqual([]);
  });
});

const read = permission("doc", "read");
const instanceOf = (fields: Partial<GateInstance> = {}): GateInstance => ({
  id: "g1",
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: hasPermission(read) }),
  state: "Allowed",
  decisionId: "d1",
  resource: undefined,
  element: undefined,
  ...fields,
});

const sandboxOf = (holds: Sandbox["holds"] = HashMap.empty()): Sandbox => ({
  subject: CandidateSubject.Typed({ subject: makeSubject({ id: "u1" }) }),
  asYourself: true,
  source: { _tag: "Fixtures" },
  faults: HashMap.empty(),
  holds,
  activatedAt: 0,
});

describe("what the popover says and offers while the sandbox is on", () => {
  it("is nothing at all while the sandbox is off: no note, no tag, no hold", () => {
    expect(popoverSandboxOf(instanceOf(), undefined)).toBeUndefined();
  });

  it("carries the SANDBOX tag and the note, and offers both holds on a question not held", () => {
    const view = popoverSandboxOf(instanceOf(), sandboxOf());
    expect(view?.tag).toBe("SANDBOX");
    expect(view?.note).toBe("Decided by the devtools sandbox.");
    const control = view?.control;
    if (control === undefined) throw new Error("expected a hold control");
    expect(HoldControl.$is("NotHeld")(control)).toBe(true);
    if (!HoldControl.$is("NotHeld")(control)) return;
    expect([control.pending.label, control.rechecking.label]).toEqual(["Hold Pending", "Hold Rechecking"]);
    expect([control.pending.hold._tag, control.rechecking.hold._tag]).toEqual(["Pending", "Rechecking"]);
  });

  it("offers one Release hold and the held line on a held question, naming how it is held", () => {
    const first = popoverSandboxOf(instanceOf(), sandboxOf());
    const key = first?.control?.key;
    if (key === undefined) throw new Error("expected a key");
    for (const hold of [Hold.Pending(), Hold.Rechecking()]) {
      const view = popoverSandboxOf(instanceOf(), sandboxOf(HashMap.make([key, hold])));
      expect(view?.control).toEqual({ _tag: "Held", key, line: `Held ${hold._tag}.`, release: "Release hold" });
    }
  });

  it("offers no hold for a guard whose question has no key, and still says it is decided by the sandbox", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const view = popoverSandboxOf(instanceOf({ resource: cyclic }), sandboxOf());
    expect(view?.control).toBeUndefined();
    expect(view?.note).toBe("Decided by the devtools sandbox.");
  });

  it("names a question by the same key for two guards asking it, so a hold set for one reads held for the other", () => {
    const one = popoverSandboxOf(instanceOf({ id: "g1" }), sandboxOf())?.control?.key;
    const two = popoverSandboxOf(instanceOf({ id: "g2" }), sandboxOf())?.control?.key;
    expect(one).toBeDefined();
    expect(one).toBe(two);
  });
});
