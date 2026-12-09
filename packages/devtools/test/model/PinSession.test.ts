/**
 * The pin session through its interface (ADR-QD-247, BEH-QD-996 to BEH-QD-998): a pinned question
 * runs under fixtures and shows its verdict, an expectation becomes a counted assertion, a draft's
 * verdict shows beside the current one, and a refused store is never written over.
 *
 * The runs that are counted are `PinSession.runs.test.ts`'s; the seal is `PinSession.sealed.test.ts`'s.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { hasRelationship, toJson } from "@qadi/core";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import type { PolicySighting } from "../../src/model/Catalogue.ts";
import { PIN_TEXT_BOUND, PinCommandResult, PinOrigin, PinStorageRead, PinStorageRefusal, decodeStoredPins, encodeStoredPins } from "../../src/model/Pins.ts";
import type { Pin } from "../../src/model/Pins.ts";
import { makePinSession } from "../../src/model/PinSession.ts";
import type { PinSession, PinsSnapshot } from "../../src/model/PinSession.ts";
import { replayInput } from "../../src/model/Replay.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import { settleTurns } from "../helpers.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";
import { canRead, canReadRevised, canWrite, declaredFrom, memoryStorage, named, partsOf, pinOf, question } from "../pinSessionFixtures.ts";

/** A session over a sightings store and a real explorer, its storage a recording stub. */
const sessionOver = (
  sightings: ReadonlyArray<PolicySighting>,
  stored: Parameters<typeof memoryStorage> = [],
) =>
  Effect.gen(function* () {
    const rail = makeExternalStore(sightings);
    const explorer = makeExplorerSession({ sightings });
    const { storage, calls, external } = memoryStorage(...stored);
    const simulation = yield* makeSimulationSession({ sightings });
    const session = yield* makePinSession({ storage, sightings: rail, explorer, simulation, declared: declaredFrom(rail) });
    return { session, rail, explorer, simulation, calls, external };
  });

const tagsOf = (rows: PinsSnapshot["rows"]): ReadonlyArray<string> => rows.map(({ badge }) => badge._tag);

const rowOf = (session: PinSession, id: number) => {
  const row = session.getSnapshot().rows.find(({ pin }) => pin.id === id);
  if (row === undefined) throw new Error(`no row ${id}`);
  return row;
};

describe("a pinned question", () => {
  it.effect("is run under fixtures, goes Pending then Allowed, and is written to storage once", () =>
    Effect.gen(function* () {
      const { session, calls } = yield* sessionOver([named("canRead", canRead)]);
      const seen: Array<string> = [];
      session.subscribe(() => seen.push(...tagsOf(session.getSnapshot().rows)));

      const made = session.pin(partsOf(canRead, "canRead"));
      assert.strictEqual(made._tag, "Pinned");
      yield* settleTurns;

      assert.deepStrictEqual(seen.slice(0, 1), ["Pending"]);
      assert.deepStrictEqual(seen.at(-1), "Allowed");
      assert.strictEqual(calls.writes.length, 1);
      assert.deepStrictEqual(calls.writes[0]?.map(({ id }) => id), [1]);
      const snapshot = session.getSnapshot();
      assert.deepStrictEqual(snapshot.tally, { passed: 0, failed: 0, pending: 0, unresolved: 0, unasserted: 1 });
      assert.isUndefined(snapshot.draftTally);
      assert.strictEqual(snapshot.mode, "Browser");
    }));
});

describe("what a pin cannot run", () => {
  it.effect("is Unresolved with its reason: UnknownName, Undecodable and CannotRun", () =>
    Effect.gen(function* () {
      const unknown = pinOf(1, partsOf(canRead, "nobodyKnows"));
      const noAction = pinOf(2, partsOf(canRead, undefined, { subject: { id: "alice" } }));
      // A stored body the policy codec refuses cannot come through `decodeStoredPins`, so it is built the way a
      // hand-edited held list would be: JSON that is not a policy, typed by `JSON.parse`.
      const forged: Pin = { ...pinOf(3, partsOf(canRead, undefined)), policy: { _tag: "Inline", policy: JSON.parse('{"_tag":"Nope"}') } };
      const { session } = yield* sessionOver([], [PinStorageRead.Stored({ pins: [unknown, noAction, forged] })]);
      yield* settleTurns;

      const reasons = session.getSnapshot().rows.map(({ badge }) => (badge._tag === "Unresolved" ? badge.reason._tag : badge._tag));
      assert.deepStrictEqual(reasons, ["UnknownName", "CannotRun", "Undecodable"]);
      assert.deepStrictEqual(session.getSnapshot().tally.unresolved, 3);
    }));
});

describe("a list a host hands in with an id twice", () => {
  it.effect("runs each pin once and settles both, never re-running the first slot's twin", () =>
    Effect.gen(function* () {
      // `decodeStoredPins` refuses such a list; the `pinStorage` seam is typed, not decoded, so the session holds its own.
      const twin: Pin = { ...pinOf(1, partsOf(canWrite, undefined)), id: 1 };
      const { session } = yield* sessionOver([], [PinStorageRead.Stored({ pins: [pinOf(1, partsOf(canRead, undefined)), twin] })]);
      yield* settleTurns;

      assert.deepStrictEqual(tagsOf(session.getSnapshot().rows), ["Allowed", "Denied"]);
    }));
});

describe("an expectation", () => {
  it.effect("makes the pin an assertion, and a Failed badge is Fail for either expectation", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([named("canRead", canRead)]);
      const allowed = session.pin(partsOf(canRead, "canRead"));
      const failing = session.pin(partsOf(hasRelationship("owner"), undefined, { subject: question.subject, action: "read" }));
      const unasserted = session.pin(partsOf(canWrite, undefined));
      if (allowed._tag !== "Pinned" || failing._tag !== "Pinned" || unasserted._tag !== "Pinned") throw new Error("pinned");
      session.expect(allowed.pin.id, "Allow");
      session.expect(failing.pin.id, "Deny");
      yield* settleTurns;

      assert.strictEqual(rowOf(session, allowed.pin.id).assertion, "Pass");
      const failedRow = rowOf(session, failing.pin.id);
      assert.strictEqual(failedRow.badge._tag, "Failed");
      assert.strictEqual(failedRow.assertion, "Fail");
      assert.isUndefined(rowOf(session, unasserted.pin.id).assertion);
      assert.deepStrictEqual(session.getSnapshot().tally, { passed: 1, failed: 1, pending: 0, unresolved: 0, unasserted: 1 });

      session.expect(allowed.pin.id, undefined);
      yield* settleTurns;
      assert.isUndefined(rowOf(session, allowed.pin.id).assertion);
    }));

  it.effect("a denied pin expected to Deny passes and one expected to Allow fails", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([]);
      const denied = session.pin(partsOf(canWrite, undefined));
      if (denied._tag !== "Pinned") throw new Error("pinned");
      session.expect(denied.pin.id, "Deny");
      yield* settleTurns;
      assert.strictEqual(rowOf(session, denied.pin.id).assertion, "Pass");
      session.expect(denied.pin.id, "Allow");
      yield* settleTurns;
      assert.strictEqual(rowOf(session, denied.pin.id).assertion, "Fail");
    }));
});

describe("a held draft", () => {
  it.effect("gives each pin it touches a second badge and a draftTally, and dropping it removes both", () =>
    Effect.gen(function* () {
      const sightings = [named("canRead", canRead), named("canWrite", canWrite)];
      const { session, explorer } = yield* sessionOver(sightings);
      const read = session.pin(partsOf(canRead, "canRead"));
      const write = session.pin(partsOf(canWrite, "canWrite"));
      if (read._tag !== "Pinned" || write._tag !== "Pinned") throw new Error("pinned");
      session.expect(read.pin.id, "Allow");
      yield* settleTurns;

      // A draft over `canRead` that denies what it allowed.
      explorer.choose(canRead);
      explorer.editJson(Effect.runSync(toJson(canReadRevised)));
      explorer.load();
      yield* settleTurns;

      const touched = rowOf(session, read.pin.id);
      assert.strictEqual(touched.badge._tag, "Allowed");
      assert.strictEqual(touched.draft?.badge._tag, "Denied");
      assert.strictEqual(touched.draft?.assertion, "Fail");
      assert.isUndefined(rowOf(session, write.pin.id).draft);
      assert.deepStrictEqual(session.getSnapshot().draftTally, { passed: 0, failed: 1, pending: 0, unresolved: 0, unasserted: 0 });

      explorer.choose(canRead);
      yield* settleTurns;
      assert.isUndefined(rowOf(session, read.pin.id).draft);
      assert.isUndefined(session.getSnapshot().draftTally);
    }));
});

describe("the storage rules", () => {
  it.effect("an Unreadable store is held and never written until clearStored, then the next pin writes", () =>
    Effect.gen(function* () {
      const { session, calls } = yield* sessionOver(
        [],
        [PinStorageRead.Unreadable({ reason: PinStorageRefusal.OtherVersion() })],
      );

      session.pin(partsOf(canRead, undefined));
      assert.strictEqual(calls.writes.length, 0);
      assert.strictEqual(calls.holds.length, 1);
      assert.strictEqual(session.getSnapshot().rows.length, 1);
      assert.strictEqual(session.getSnapshot().storage._tag, "Unreadable");

      session.clearStored();
      assert.strictEqual(calls.clears, 1);
      assert.strictEqual(session.getSnapshot().storage._tag, "Empty");
      session.pin(partsOf(canWrite, undefined));
      assert.strictEqual(calls.writes.length, 1);
      assert.strictEqual(calls.writes[0]?.length, 2);
      yield* settleTurns;
    }));

  it.effect("a list another tab wrote is adopted, each pin the session still holds keeps its badge, and the session writes nothing over it (WR-A-06)", () =>
    Effect.gen(function* () {
      const { session, calls, external } = yield* sessionOver([named("canRead", canRead)]);
      session.pin(partsOf(canRead, "canRead"));
      yield* settleTurns;
      const mine = rowOf(session, 1);
      assert.strictEqual(mine.badge._tag, "Allowed");
      const writes = calls.writes.length;

      // The other tab pinned a second question: its stored list holds mine and its own, under the next id.
      const theirs = pinOf(2, partsOf(canWrite, undefined));
      external(PinStorageRead.Stored({ pins: [mine.pin, theirs] }));
      yield* settleTurns;

      assert.deepStrictEqual(session.getSnapshot().rows.map(({ pin }) => pin.id), [1, 2]);
      assert.strictEqual(rowOf(session, 1), mine);
      assert.strictEqual(calls.writes.length, writes);
      assert.strictEqual(session.getSnapshot().storage._tag, "Stored");

      // The next pin takes an id past the adopted list's, and the write carries the adopted pins with it.
      const made = session.pin(partsOf(canRead, undefined));
      assert.strictEqual(made._tag === "Pinned" ? made.pin.id : -1, 3);
      assert.deepStrictEqual(calls.writes.at(-1)?.map(({ id }) => id), [1, 2, 3]);
      yield* settleTurns;
    }));

  it.effect("a pin the other tab removed leaves, and a stored key that was removed empties the list", () =>
    Effect.gen(function* () {
      const kept = pinOf(1, partsOf(canRead, undefined));
      const dropped = pinOf(2, partsOf(canWrite, undefined));
      const { session, external } = yield* sessionOver([], [PinStorageRead.Stored({ pins: [kept, dropped] })]);
      yield* settleTurns;

      external(PinStorageRead.Stored({ pins: [kept] }));
      yield* settleTurns;
      assert.deepStrictEqual(session.getSnapshot().rows.map(({ pin }) => pin.id), [1]);

      external(PinStorageRead.Empty());
      yield* settleTurns;
      assert.deepStrictEqual(session.getSnapshot().rows, []);
      assert.strictEqual(session.getSnapshot().storage._tag, "Empty");
    }));

  it.effect("a value this build cannot read, written by another tab, keeps the list and is never written over", () =>
    Effect.gen(function* () {
      const { session, calls, external } = yield* sessionOver([]);
      session.pin(partsOf(canRead, undefined));
      yield* settleTurns;
      const writes = calls.writes.length;

      external(PinStorageRead.Unreadable({ reason: PinStorageRefusal.OtherVersion() }));
      assert.deepStrictEqual(session.getSnapshot().rows.map(({ pin }) => pin.id), [1]);
      assert.strictEqual(session.getSnapshot().storage._tag, "Unreadable");

      session.pin(partsOf(canWrite, undefined));
      assert.strictEqual(calls.writes.length, writes);
      assert.strictEqual(calls.holds.length, 1);
      assert.strictEqual(session.getSnapshot().rows.length, 2);
      yield* settleTurns;
    }));

  it.effect("a session whose scope closed hears no further change from the store", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const probe = memoryStorage();
      const rail = makeExternalStore<ReadonlyArray<PolicySighting>>([]);
      const explorer = makeExplorerSession({ sightings: [] });
      const simulation = yield* makeSimulationSession({ sightings: [] });
      const session = yield* makePinSession({ storage: probe.storage, sightings: rail, explorer, simulation, declared: declaredFrom(rail) }).pipe(Scope.provide(scope));
      yield* Scope.close(scope, Exit.void);

      probe.external(PinStorageRead.Stored({ pins: [pinOf(7, partsOf(canRead, undefined))] }));

      assert.deepStrictEqual(session.getSnapshot().rows, []);
    }));

  it.effect("an Unavailable store starts the session from what the mount held", () =>
    Effect.gen(function* () {
      const heldPins = [pinOf(4, partsOf(canRead, undefined)), pinOf(9, partsOf(canWrite, undefined))];
      const { session } = yield* sessionOver(
        [],
        [PinStorageRead.Unavailable({ detail: "blocked" }), heldPins],
      );
      yield* settleTurns;

      assert.deepStrictEqual(session.getSnapshot().rows.map(({ pin }) => pin.id), [4, 9]);
      const next = session.pin(partsOf(canRead, undefined));
      assert.strictEqual(next._tag === "Pinned" ? next.pin.id : -1, 10);
    }));

  it.effect("a refused pin at the bound drops nothing, and update keeps the label, origin and expectation", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([]);
      const made = session.pin({ ...partsOf(canRead, undefined), origin: PinOrigin.Decision({ evaluationId: "e1" }) });
      if (made._tag !== "Pinned") throw new Error("pinned");
      session.expect(made.pin.id, "Allow");
      session.rename(made.pin.id, "  reads  ");
      session.rename(made.pin.id, "   ");

      const updated = session.update(made.pin.id, partsOf(canWrite, undefined));
      assert.strictEqual(updated?._tag, "Pinned");
      yield* settleTurns;
      const row = rowOf(session, made.pin.id);
      assert.strictEqual(row.pin.label, "reads");
      assert.deepStrictEqual(row.pin.origin, { _tag: "Decision", evaluationId: "e1" });
      assert.strictEqual(row.pin.expectation, "Allow");
      assert.strictEqual(row.badge._tag, "Denied");
      assert.isUndefined(session.update(99, partsOf(canRead, undefined)));

      session.unpin(made.pin.id);
      assert.strictEqual(session.getSnapshot().rows.length, 0);
    }));
});

describe("the other origins", () => {
  const entry = entryOf(decisionRecord({ evaluationId: "ev-9", action: "read", resource: { id: "doc-1" } }));

  it.effect("pinEntry pins a logged row's replay under Decision, pinGate the same under Lens, and a row with no policy neither", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([]);
      const replay = replayInput(entry);
      if (replay._tag !== "Replayable") throw new Error("replayable");

      const entered = session.pinEntry(entry);
      const gated = session.pinGate(entry, "d-3");
      if (entered?._tag !== "Pinned" || gated?._tag !== "Pinned") throw new Error("pinned");

      assert.deepStrictEqual(entered.pin.origin, PinOrigin.Decision({ evaluationId: "ev-9" }));
      assert.deepStrictEqual(gated.pin.origin, PinOrigin.Lens({ decisionId: "d-3" }));
      assert.deepStrictEqual(entered.pin.input, replay.input);
      assert.deepStrictEqual(gated.pin.input, replay.input);
      assert.deepStrictEqual(entered.pin.unseeded, replay.unseeded.map(({ key }) => key));

      const orphan = entryOf(obligationRecord());
      assert.isUndefined(session.pinEntry(orphan));
      assert.isUndefined(session.pinGate(orphan, "d-4"));
      assert.strictEqual(session.getSnapshot().rows.length, 2);
    }));
});

describe("a pin edited in the Simulator", () => {
  it.effect("open puts the policy, input and Fixtures into the Simulator and marks editing; updateFromSimulator writes the action back, runs it once and ends editing", () =>
    Effect.gen(function* () {
      const { session, simulation, calls } = yield* sessionOver([named("canRead", canRead)]);
      const made = session.pin(partsOf(canRead, "canRead"));
      if (made._tag !== "Pinned") throw new Error("pinned");
      simulation.chooseSource("Snapshot");
      yield* settleTurns;

      assert.isTrue(session.open(made.pin.id));
      const opened = simulation.getSnapshot();
      assert.strictEqual(opened.policy._tag, "Listed");
      assert.deepStrictEqual(opened.draft, made.pin.input);
      assert.strictEqual(opened.sourceChoice, "Fixtures");
      assert.deepStrictEqual(session.getSnapshot().editing, { id: made.pin.id, label: made.pin.label });

      simulation.setAction("write");
      // A later Simulator edit does not end the edit: the line says what `Update pin` will write to.
      assert.deepStrictEqual(session.getSnapshot().editing, { id: made.pin.id, label: made.pin.label });
      const writes = calls.writes.length;
      const before = rowOf(session, made.pin.id).badge;

      const updated = session.updateFromSimulator();
      assert.strictEqual(updated?._tag, "Pinned");
      yield* settleTurns;

      const row = rowOf(session, made.pin.id);
      assert.strictEqual(row.pin.input.action, "write");
      assert.strictEqual(row.pin.label, made.pin.label);
      // A new badge object: the pin ran again under its new question (`doc:read` allows whatever the action).
      assert.notStrictEqual(row.badge, before);
      assert.strictEqual(row.badge._tag, "Allowed");
      assert.strictEqual(calls.writes.length, writes + 1);
      assert.isUndefined(session.getSnapshot().editing);
      assert.isUndefined(session.updateFromSimulator());
    }));

  it.effect("removing the edited pin ends the edit, and opening a second pin replaces it", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([named("canRead", canRead), named("canWrite", canWrite)]);
      const first = session.pin(partsOf(canRead, "canRead"));
      const second = session.pin(partsOf(canWrite, "canWrite"));
      if (first._tag !== "Pinned" || second._tag !== "Pinned") throw new Error("pinned");

      session.open(first.pin.id);
      session.open(second.pin.id);
      assert.strictEqual(session.getSnapshot().editing?.id, second.pin.id);

      session.unpin(second.pin.id);
      assert.isUndefined(session.getSnapshot().editing);
      assert.isUndefined(session.updateFromSimulator());
    }));

  it.effect("open answers false for an unknown id and for a pin whose name nobody has seen", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([]);
      const unknown = session.pin(partsOf(canRead, "nobodyKnows"));
      if (unknown._tag !== "Pinned") throw new Error("pinned");

      assert.isFalse(session.open(99));
      assert.isFalse(session.open(unknown.pin.id));
      assert.isUndefined(session.getSnapshot().editing);
    }));
});

describe("the stored text bound", () => {
  /** A pin whose resource holds `size` characters, so the list's encoded length can be set to the character. */
  const heavy = (id: number, size: number): Pin =>
    pinOf(id, partsOf(canRead, undefined, { ...question, resource: { id: "doc-1", blob: "a".repeat(size) } }));

  /** A list encoding to `PIN_TEXT_BOUND - gap` characters. */
  const nearBound = (gap: number): ReadonlyArray<Pin> => {
    const filler = Array.from({ length: 100 }, (_, index) => heavy(index + 1, 9_000));
    const last = heavy(101, 0);
    const missing = PIN_TEXT_BOUND - gap - encodeStoredPins([...filler, last]).length;
    return [...filler, heavy(101, missing)];
  };

  it.effect("a pin that would encode past PIN_TEXT_BOUND answers TooLong, leaves the list alone and writes nothing", () =>
    Effect.gen(function* () {
      const stored = nearBound(50);
      assert.isAbove(encodeStoredPins(stored).length, PIN_TEXT_BOUND - 100);
      assert.strictEqual(decodeStoredPins(encodeStoredPins(stored))._tag, "Stored");
      const { session, calls } = yield* sessionOver([], [PinStorageRead.Stored({ pins: stored })]);

      const refused = session.pin(partsOf(canRead, undefined, { ...question, resource: { id: "doc-2", blob: "b".repeat(200) } }));

      assert.deepStrictEqual(refused, PinCommandResult.TooLong({ bound: 1_000_000 }));
      assert.strictEqual(session.getSnapshot().rows.length, 101);
      assert.strictEqual(calls.writes.length, 0);
    }));

  it.effect("update, expect and rename that would grow the list past it are refused the same way", () =>
    Effect.gen(function* () {
      const stored = nearBound(10);
      const { session, calls } = yield* sessionOver([], [PinStorageRead.Stored({ pins: stored })]);
      const id = stored[0]?.id ?? 0;
      const label = rowOf(session, id).pin.label;

      assert.deepStrictEqual(session.rename(id, "x".repeat(100)), PinCommandResult.TooLong({ bound: 1_000_000 }));
      assert.deepStrictEqual(session.expect(id, "Deny"), PinCommandResult.TooLong({ bound: 1_000_000 }));
      assert.strictEqual(rowOf(session, id).pin.label, label);
      assert.isUndefined(rowOf(session, id).pin.expectation);
      assert.strictEqual(calls.writes.length, 0);
    }));
});

describe("a pin's last decided run", () => {
  it.effect("is the policy it ran against and the trace it decided with, and is gone while an edit waits to run again", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([]);
      const made = session.pin(partsOf(canRead, undefined));
      if (made._tag !== "Pinned") throw new Error("pinned");
      assert.isUndefined(rowOf(session, made.pin.id).lastTrace);
      yield* settleTurns;

      const ran = rowOf(session, made.pin.id);
      assert.strictEqual(ran.lastPolicy, canRead);
      assert.strictEqual(ran.lastTrace?.allowed, true);

      session.update(made.pin.id, partsOf(canRead, undefined, { ...question, subject: { id: "alice" } }));
      assert.isUndefined(rowOf(session, made.pin.id).lastTrace);
      yield* settleTurns;
      assert.strictEqual(rowOf(session, made.pin.id).lastTrace?.allowed, false);
    }));

  it.effect("is absent for a pin that cannot run", () =>
    Effect.gen(function* () {
      const { session } = yield* sessionOver([]);
      session.pin(partsOf(canRead, "nobodyKnows"));
      yield* settleTurns;

      const [row] = session.getSnapshot().rows;
      assert.strictEqual(row?.badge._tag, "Unresolved");
      assert.isUndefined(row?.lastPolicy);
      assert.isUndefined(row?.lastTrace);
    }));
});
