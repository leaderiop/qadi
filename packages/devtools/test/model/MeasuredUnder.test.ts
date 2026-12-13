/**
 * What a result was measured under, and why it is stale (BEH-QD-1025, INV-QD-504, DVEXR-01).
 *
 * A grant change is absent from the stale reasons on purpose: the session drops the result before the model hears the new
 * input, so a held result is never compared across grants.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Hash from "effect/Hash";
import * as Predicate from "effect/Predicate";
import * as HashMap from "effect/HashMap";
import * as TestClock from "effect/testing/TestClock";
import { hasRole, permission, role } from "@qadi/core";
import type { Role } from "@qadi/core";
import { NO_FAULTS, PortFault } from "../../src/model/PortFaults.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import { Grant, grantsOf } from "../../src/model/Grants.ts";
import {
  MeasuredSource,
  measuredUnder,
  sameCatalogue,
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
  catalogue: catalogueBuilt(),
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
        measured({ source: MeasuredSource.Snapshot({ capturedAt: 5 }), catalogue: catalogueBuilt() }),
        measured({ source: MeasuredSource.Snapshot({ capturedAt: 5 }), catalogue: catalogueBuilt() }),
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
      staleReasonsOf(measured(), measured({ catalogue: catalogueBuilt("editor") })),
      ["catalogue"],
    );
  });

  it("names several reasons in the order question, source, faults, catalogue", () => {
    assert.deepStrictEqual(
      staleReasonsOf(
        measured(),
        measured({
          catalogue: catalogueBuilt("editor"),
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

describe("sameCatalogue decides on equality of what the catalogue holds", () => {
  it("is true for two catalogues built separately with equal policies and roles", () => {
    assert.isTrue(sameCatalogue(catalogueBuilt(), catalogueBuilt()));
  });

  it("is false when one policy changes, a role changes, or a policy is renamed", () => {
    assert.isFalse(sameCatalogue(catalogueBuilt(), catalogueBuilt("editor")));
    assert.isFalse(sameCatalogue(catalogueBuilt(), { ...catalogueBuilt(), roles: [role({ name: "reader" }), role({ name: "editor" })] }));
    assert.isFalse(sameCatalogue(catalogueBuilt(), { ...catalogueBuilt(), policies: { read: hasRole("reader"), canWrite: hasRole("editor") } }));
  });

  it("holds a catalogue with nothing declared equal whether the fields are absent or empty, and unlike a declared one", () => {
    assert.isTrue(sameCatalogue({}, { policies: {}, roles: [] }));
    assert.isFalse(sameCatalogue({}, catalogueBuilt()));
  });

  it("does not read two roles that hash alike but differ as unchanged (IN-A-02)", () => {
    // A role whose hash is a constant, so any two of them collide: only the equality can tell them apart.
    const colliding = (permissions: ReadonlyArray<string>): Role => {
      const base = role({ name: "r", permissions: permissions.map((key) => permission("doc", key)) });
      return Object.assign(base, {
        [Hash.symbol]: () => 7,
        [Equal.symbol]: (that: unknown) => Predicate.hasProperty(that, "permissions") && Equal.equals(that.permissions, base.permissions),
      });
    };
    const one = colliding(["read"]);
    const other = colliding(["write"]);
    assert.strictEqual(Hash.hash(one), Hash.hash(other));
    assert.isFalse(sameCatalogue({ roles: [one] }, { roles: [other] }));
    assert.isTrue(sameCatalogue({ roles: [one] }, { roles: [colliding(["read"])] }));
    assert.deepStrictEqual(
      staleReasonsOf(measured({ catalogue: { roles: [one] } }), measured({ catalogue: { roles: [other] } })),
      ["catalogue"],
    );
  });
});

describe("measuredUnder reads Clock when the run starts (BEH-QD-1025)", () => {
  it.effect("pins ranAt to the test clock and records the catalogue it read", () =>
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
      assert.isTrue(sameCatalogue(one.catalogue, catalogueBuilt()));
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

describe("measuredUnder records the draft a question was measured under (DVMCP-03)", () => {
  const parts = {
    question: { action: "read" },
    source: MeasuredSource.Fixtures(),
    faults: NO_FAULTS,
    grants: grantsOf(() => Grant.NotGranted()),
    catalogue: catalogueBuilt(),
    withDirectory: false,
  };

  it.effect("keeps the draft the caller names, and holds no key at all when none was named", () =>
    Effect.gen(function* () {
      const drafted = yield* measuredUnder({ ...parts, draft: "d1" });
      const plain = yield* measuredUnder(parts);

      assert.strictEqual(drafted.draft, "d1");
      assert.isFalse(Object.hasOwn(plain, "draft"));
      // A draft is not a dock input: it is never a reason a held result is stale.
      assert.deepStrictEqual(staleReasonsOf(drafted, plain), []);
    }),
  );
});
