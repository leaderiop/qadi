/**
 * Reading the hydration counts without depending on whoever writes them.
 *
 * `@qadi/react` is deliberately absent from this file, as it is from the
 * package: the two share a metric registry and nothing else. So the writes here
 * go through the metric handles `@qadi/core` exports — the same objects
 * `@qadi/react`'s `HydrationEvent.ts` writes through — which is exactly the contract under
 * test. Importing the React package to drive it would prove the reader agrees
 * with itself.
 *
 * Every count assertion is a **delta**. The writer is off fiber and always
 * updates the default registry, and the reader reads that one whatever
 * `MetricRegistry` is wired (ARCH-45 I8), so a per-test registry is not
 * available and absolute numbers would depend on suite ordering.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Metric from "effect/Metric";
import {
  hydrationDehydratedTotal,
  hydrationDropReasons,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
} from "@qadi/core";
import {
  hasHydrated,
  hydrationActivity,
  unaccountedEntries,
} from "../../src/model/Hydration.ts";
import type { HydrationActivity } from "../../src/model/Hydration.ts";

const registry = Context.empty();

/** A fabricated reading, for the two functions that only fold one. */
const activity = (fields: Partial<HydrationActivity>): HydrationActivity => ({
  dehydrated: 0,
  seeded: 0,
  rechecked: 0,
  mismatched: 0,
  drops: [],
  ...fields,
});

describe("hydrationActivity", () => {
  it.effect("runs with no layer at all", () =>
    Effect.gen(function* () {
      // The property that makes this readable from a panel: the default metric
      // registry is memoised on the reference, so nothing has to be wired.
      const read = yield* hydrationActivity;

      assert.isNumber(read.dehydrated);
      assert.isNumber(read.seeded);
      assert.isNumber(read.rechecked);
      assert.isNumber(read.mismatched);
    }));

  it.effect("reads what a writer wrote through core's own handles", () =>
    Effect.gen(function* () {
      const before = yield* hydrationActivity;

      hydrationDehydratedTotal.updateUnsafe(4, registry);
      hydrationSeededTotal.updateUnsafe(3, registry);
      hydrationRechecksTotal.updateUnsafe(2, registry);
      hydrationMismatchesTotal.updateUnsafe(1, registry);

      const after = yield* hydrationActivity;

      assert.strictEqual(after.dehydrated - before.dehydrated, 4);
      assert.strictEqual(after.seeded - before.seeded, 3);
      assert.strictEqual(after.rechecked - before.rechecked, 2);
      assert.strictEqual(after.mismatched - before.mismatched, 1);
    }));

  it.effect("a count written off-fiber is read whatever registry the host wired", () =>
    Effect.gen(function* () {
      // `@qadi/react` writes off fiber, into the default registry; a host may
      // run this reader under its own `MetricRegistry`. effect 4.0.0 looks the
      // registry up on every update, so a reader that followed the fiber's
      // registry would read zero forever (ARCH-45 I8).
      const before = yield* hydrationActivity;
      hydrationSeededTotal.updateUnsafe(3, registry);
      hydrationDroppedTotal.updateUnsafe("UndecodablePolicy", registry);
      const after = yield* hydrationActivity;

      assert.strictEqual(after.seeded - before.seeded, 3);
      const countOf = (self: HydrationActivity) =>
        self.drops.find((drop) => drop.reason === "UndecodablePolicy")?.count ?? 0;
      assert.strictEqual(countOf(after) - countOf(before), 1);
    }).pipe(Effect.provideService(Metric.MetricRegistry, new Map())));

  it.effect("reports every reason, including the ones that never fired", () =>
    Effect.gen(function* () {
      const read = yield* hydrationActivity;

      // A healthy system and a build that has lost a reason must not look the
      // same. It is the reasons at zero that tell a reader they are watched for.
      // In declaration order, which pre-registration fixes — so two readings can
      // be put side by side.
      assert.deepStrictEqual(
        read.drops.slice(0, hydrationDropReasons.length).map((drop) => drop.reason),
        [...hydrationDropReasons],
      );
      // Eleven, written out: a reason core adds reaches this panel at zero with no
      // edit here (BEH-QD-232). `PayloadWithFailure` is the eleventh, and nothing in
      // this suite raises it; `UnencodablePolicy` is the other that stays at zero.
      assert.strictEqual(hydrationDropReasons.length, 11);
      assert.strictEqual(read.drops.find((drop) => drop.reason === "UnencodablePolicy")?.count, 0);
    }));

  it.effect("explains the two payload-level reasons, rather than calling them unrecognised", () =>
    Effect.gen(function* () {
      const read = yield* hydrationActivity;

      // Written out, not read from `hydrationDropReasons`: that constant is the
      // thing a deleted reason would also delete from.
      for (const reason of ["UnsupportedPayloadVersion", "MalformedPayload"]) {
        const row = read.drops.find((drop) => drop.reason === reason);
        assert.isDefined(row, reason);
        assert.notInclude(row?.meaning ?? "", "not a reason this build knows");
      }
      assert.include(
        read.drops.find((drop) => drop.reason === "UnsupportedPayloadVersion")?.meaning ?? "",
        "version",
      );
      assert.include(
        read.drops.find((drop) => drop.reason === "MalformedPayload")?.meaning ?? "",
        "dehydrated payload",
      );
    }));

  it.effect("reports a key it does not recognise rather than hiding it", () =>
    Effect.gen(function* () {
      // Nothing stops another module writing into this frequency, and a count
      // nobody can explain is still a count — dropping it would make the totals
      // stop adding up, which is worse than an unexplained row.
      hydrationDroppedTotal.updateUnsafe("SomethingElse", registry);
      const read = yield* hydrationActivity;

      const foreign = read.drops.find((drop) => drop.reason === "SomethingElse");
      assert.isDefined(foreign);
      assert.isTrue((foreign?.count ?? 0) >= 1);
      assert.include(foreign?.meaning ?? "", "not a reason this build knows");
    }));

  it.effect("gives every reason a distinct sentence", () =>
    Effect.gen(function* () {
      const read = yield* hydrationActivity;
      const meanings = read.drops.map((drop) => drop.meaning);

      assert.strictEqual(new Set(meanings).size, meanings.length);
      assert.isTrue(meanings.every((meaning) => meaning.length > 0));
    }));

  it.effect("counts a raised reason against its own row", () =>
    Effect.gen(function* () {
      const countOf = (self: HydrationActivity, reason: string): number =>
        self.drops.find((drop) => drop.reason === reason)?.count ?? -1;

      const before = yield* hydrationActivity;
      hydrationDroppedTotal.updateUnsafe("UndecodablePolicy", registry);
      const after = yield* hydrationActivity;

      assert.strictEqual(
        countOf(after, "UndecodablePolicy") - countOf(before, "UndecodablePolicy"),
        1,
      );
      assert.strictEqual(
        countOf(after, "PayloadSubjectMismatch") - countOf(before, "PayloadSubjectMismatch"),
        0,
      );
    }));

  it.effect("reports an unraised reason as zero, never as absent", () =>
    Effect.gen(function* () {
      const read = yield* hydrationActivity;

      // The panel renders these; `undefined` reaching it would print as blank
      // and read as "not measured".
      assert.isTrue(read.drops.every((drop) => typeof drop.count === "number"));
      assert.isTrue(read.drops.every((drop) => drop.count >= 0));
    }));
});

describe("unaccountedEntries", () => {
  it("is the shortfall where a process built more than it seeded", () => {
    assert.strictEqual(unaccountedEntries(activity({ dehydrated: 10, seeded: 4 })), 6);
  });

  it("is zero where the two agree", () => {
    assert.strictEqual(unaccountedEntries(activity({ dehydrated: 4, seeded: 4 })), 0);
  });

  it("REFUSES THE SUBTRACTION where it would be negative", () => {
    // A browser seeds from payloads it did not build, so `seeded` exceeding
    // `dehydrated` is the ordinary case there rather than a fault. Reporting
    // "-4 unaccounted" would invite a reader to hunt a bug that is not one.
    assert.isUndefined(unaccountedEntries(activity({ dehydrated: 0, seeded: 4 })));
  });
});

describe("hasHydrated", () => {
  it("is false for a process that has hydrated nothing", () => {
    assert.isFalse(hasHydrated(activity({})));
  });

  it("is true once anything has been built, seeded or re-checked", () => {
    assert.isTrue(hasHydrated(activity({ dehydrated: 1 })));
    assert.isTrue(hasHydrated(activity({ seeded: 1 })));
    assert.isTrue(hasHydrated(activity({ rechecked: 1 })));
  });

  it("is false for a process that only dropped", () => {
    // Deliberate: drops with no hydration at all is a payload that arrived and
    // was refused entire. Reporting "has hydrated" for it would be a claim
    // nothing supports.
    //
    // Asserted with a *drop*, not with `mismatched: 3`. A mismatch implies a
    // re-check implies a seed, so a reading carrying one and no re-checks is a
    // state the writer cannot produce — and a test whose input cannot occur
    // pins nothing.
    assert.isFalse(
      hasHydrated(
        activity({
          drops: [{ reason: "PayloadSubjectMismatch", count: 3, meaning: "wrong client" }],
        }),
      ),
    );
  });
});
