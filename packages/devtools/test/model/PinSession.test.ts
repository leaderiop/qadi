/**
 * The pin session through its interface (ADR-QD-247, BEH-QD-996 to BEH-QD-998): a pinned question
 * runs under fixtures and shows its verdict, an expectation becomes a counted assertion, a draft's
 * verdict shows beside the current one, and a refused store is never written over.
 *
 * The runs that are counted are `PinSession.runs.test.ts`'s; the seal is `PinSession.sealed.test.ts`'s.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasRelationship, toJson } from "@qadi/core";
import { makeExplorerSession } from "../../src/model/ExplorerSession.ts";
import { makeExternalStore } from "../../src/model/ExternalStore.ts";
import type { PolicySighting } from "../../src/model/Catalogue.ts";
import { PinOrigin, PinStorageRead, PinStorageRefusal } from "../../src/model/Pins.ts";
import type { Pin } from "../../src/model/Pins.ts";
import { makePinSession } from "../../src/model/PinSession.ts";
import type { PinSession, PinsSnapshot } from "../../src/model/PinSession.ts";
import { makeSimulationSession } from "../../src/model/SimulationSession.ts";
import { settleTurns } from "../helpers.ts";
import { canRead, canReadRevised, canWrite, memoryStorage, named, partsOf, pinOf, question } from "../pinSessionFixtures.ts";

/** A session over a sightings store and a real explorer, its storage a recording stub. */
const sessionOver = (
  sightings: ReadonlyArray<PolicySighting>,
  stored: Parameters<typeof memoryStorage> = [],
) =>
  Effect.gen(function* () {
    const rail = makeExternalStore(sightings);
    const explorer = makeExplorerSession({ sightings });
    const { storage, calls } = memoryStorage(...stored);
    const simulation = yield* makeSimulationSession({ sightings });
    const session = yield* makePinSession({ storage, sightings: rail, explorer, simulation });
    return { session, rail, explorer, simulation, calls };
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
