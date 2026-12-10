/**
 * What a result was measured under, and why it is stale (BEH-QD-1025, INV-QD-504, DVEXR-01).
 *
 * A grant change is absent from the stale reasons on purpose: the session drops the result before the model hears the new
 * input, so a held result is never compared across grants.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as TestClock from "effect/testing/TestClock";
import { hasRole, permission, role } from "@qadi/core";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import { Grant, grantsOf } from "../../src/model/Grants.ts";
import {
  catalogueHashOf,
  MeasuredSource,
  measuredUnder,
  staleReasonsOf,
} from "../../src/model/MeasuredUnder.ts";
import type { MeasuredUnder } from "../../src/model/MeasuredUnder.ts";

/** A catalogue built anew on each call, so two of them are equal and never the same object. */
const catalogueBuilt = (policy = "reader"): Catalogue => ({
  policies: { canRead: hasRole(policy), canWrite: hasRole("editor") },
  roles: [role({ name: "reader", permissions: [permission("doc", "read")] }), role({ name: "editor" })],
});

interface Question {
  readonly action: string;
}

const measured = (overrides: Partial<MeasuredUnder<Question>> = {}): MeasuredUnder<Question> => ({
  question: { action: "read" },
  source: MeasuredSource.Fixtures(),
  faults: NO_FAULTS,
  grants: grantsOf(() => Grant.Granted()),
  catalogueHash: catalogueHashOf(catalogueBuilt()),
  withDirectory: false,
  ranAt: 1_000,
  ...overrides,
});

describe("staleReasonsOf names what differs, in a fixed order (BEH-QD-1025)", () => {
  it("answers none when the question, source and catalogue are equal", () => {
    assert.deepStrictEqual(staleReasonsOf(measured(), measured()), []);
    // Separately built, equal catalogues and sources are the same measurement.
    assert.deepStrictEqual(
      staleReasonsOf(
        measured({ source: MeasuredSource.Snapshot({ capturedAt: 5 }), catalogueHash: catalogueHashOf(catalogueBuilt()) }),
        measured({ source: MeasuredSource.Snapshot({ capturedAt: 5 }), catalogueHash: catalogueHashOf(catalogueBuilt()) }),
      ),
      [],
    );
  });

  it("names the question when it changed", () => {
    assert.deepStrictEqual(staleReasonsOf(measured(), measured({ question: { action: "write" } })), ["question"]);
  });

  it("compares questions with the comparison the caller gives", () => {
    const sameAction = (a: Question, b: Question) => a.action.toLowerCase() === b.action.toLowerCase();
    assert.deepStrictEqual(staleReasonsOf(measured(), measured({ question: { action: "READ" } }), sameAction), []);
    assert.deepStrictEqual(staleReasonsOf(measured(), measured({ question: { action: "READ" } })), ["question"]);
  });

  it("names the source when the choice changed or a snapshot is newer", () => {
    assert.deepStrictEqual(staleReasonsOf(measured(), measured({ source: MeasuredSource.Live() })), ["source"]);
    assert.deepStrictEqual(
      staleReasonsOf(
        measured({ source: MeasuredSource.Snapshot({ capturedAt: 10 }) }),
        measured({ source: MeasuredSource.Snapshot({ capturedAt: 20 }) }),
      ),
      ["source"],
    );
  });

  it("names the faults when the set armed differs, and not when an equal one was built again", () => {
    const failing = HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Fail());
    assert.deepStrictEqual(staleReasonsOf(measured(), measured({ faults: failing })), ["faults"]);
    assert.deepStrictEqual(staleReasonsOf(measured({ faults: failing }), measured()), ["faults"]);
    assert.deepStrictEqual(
      staleReasonsOf(measured({ faults: failing }), measured({ faults: HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Fail()) })),
      [],
    );
    assert.deepStrictEqual(
      staleReasonsOf(measured({ faults: failing }), measured({ faults: HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Kill()) })),
      ["faults"],
    );
  });

  it("names the catalogue when a policy changed", () => {
    assert.deepStrictEqual(
      staleReasonsOf(measured(), measured({ catalogueHash: catalogueHashOf(catalogueBuilt("editor")) })),
      ["catalogue"],
    );
  });

  it("names several reasons in the order question, source, faults, catalogue", () => {
    assert.deepStrictEqual(
      staleReasonsOf(
        measured(),
        measured({
          catalogueHash: catalogueHashOf(catalogueBuilt("editor")),
          faults: HashMap.set(NO_FAULTS, "AttributeResolver", PortFault.Fail()),
          source: MeasuredSource.Live(),
          question: { action: "write" },
        }),
      ),
      ["question", "source", "faults", "catalogue"],
    );
  });

  it("does not read a grant change as stale, because the session drops the result instead", () => {
    const withdrawn = grantsOf((capability) => (capability === "whoCan" ? Grant.NotGranted() : Grant.Granted()));
    assert.deepStrictEqual(staleReasonsOf(measured(), measured({ grants: withdrawn })), []);
  });
});

describe("catalogueHashOf is a hash of what the catalogue holds", () => {
  it("is equal for two catalogues built separately with equal policies and roles", () => {
    assert.strictEqual(catalogueHashOf(catalogueBuilt()), catalogueHashOf(catalogueBuilt()));
  });

  it("changes when one policy changes, a role changes, or a policy is renamed", () => {
    const base = catalogueHashOf(catalogueBuilt());
    assert.notStrictEqual(catalogueHashOf(catalogueBuilt("editor")), base);
    assert.notStrictEqual(
      catalogueHashOf({ ...catalogueBuilt(), roles: [role({ name: "reader" }), role({ name: "editor" })] }),
      base,
    );
    assert.notStrictEqual(
      catalogueHashOf({ ...catalogueBuilt(), policies: { read: hasRole("reader"), canWrite: hasRole("editor") } }),
      base,
    );
  });

  it("hashes a catalogue with nothing declared alike whether the fields are absent or empty, and unlike a declared one", () => {
    assert.strictEqual(catalogueHashOf({}), catalogueHashOf({ policies: {}, roles: [] }));
    assert.notStrictEqual(catalogueHashOf({}), catalogueHashOf(catalogueBuilt()));
  });
});

describe("measuredUnder reads Clock when the run starts (BEH-QD-1025)", () => {
  it.effect("pins ranAt to the test clock and records the catalogue's hash", () =>
    Effect.gen(function* () {
      yield* TestClock.adjust("5 seconds");
      const one = yield* measuredUnder({
        question: { action: "read" },
        source: MeasuredSource.Live(),
        faults: NO_FAULTS,
        grants: grantsOf(() => Grant.NotGranted()),
        catalogue: catalogueBuilt(),
        withDirectory: true,
      });
      assert.strictEqual(one.ranAt, 5_000);
      assert.strictEqual(one.catalogueHash, catalogueHashOf(catalogueBuilt()));
      assert.isTrue(one.withDirectory);
      assert.deepStrictEqual(one.question, { action: "read" });

      yield* TestClock.adjust("1 second");
      const later = yield* measuredUnder({
        question: { action: "read" },
        source: MeasuredSource.Live(),
        faults: NO_FAULTS,
        grants: grantsOf(() => Grant.NotGranted()),
        catalogue: catalogueBuilt(),
        withDirectory: false,
      });
      assert.strictEqual(later.ranAt, 6_000);
    }),
  );
});
