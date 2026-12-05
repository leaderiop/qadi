/**
 * The contract between a writer in `@qadi/react` and a reader in `@qadi/devtools`.
 *
 * Neither of those packages appears here, and that is the point: what binds them
 * is the metric registry, whose key is `type:id:description`. A test asserting
 * the *counts* would pass in whichever package it lived in and would say nothing
 * about whether the other one can see them. These assertions pin the key
 * instead.
 *
 * Every count assertion is a **delta**, and it has to be. The writer is off
 * fiber and always updates the default registry (`Context.empty()`), which no
 * test can scope, so absolute assertions would depend on test ordering across
 * the whole suite. (At effect 4.0.0 a fresh registry does isolate an *on-fiber*
 * read, but these counts are written off fiber.)
 */
import { assert, describe, it } from "@effect/vitest";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Metric from "effect/Metric";
import {
  hydrationDehydratedTotal,
  hydrationDropReasons,
  hydrationDroppedTotal,
  hydrationDropMeaning,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
  isHydrationDropReason,
} from "../src/HydrationMetrics.ts";
import type { HydrationDropReason } from "../src/HydrationMetrics.ts";
import { isolatedMetrics } from "./helpers.ts";

/** Whatever registry these metrics were first touched through. */
const registry = Context.empty();

/** How much a counter moved while `act` ran. */
const counterDelta = (metric: Metric.Metric<number, { readonly count: number }>, act: () => void): number => {
  const before = metric.valueUnsafe(registry).count;
  act();
  return metric.valueUnsafe(registry).count - before;
};

/** How much one frequency key moved while `act` ran. */
const frequencyDelta = (
  metric: Metric.Metric<string, { readonly occurrences: ReadonlyMap<string, number> }>,
  word: string,
  act: () => void,
): number => {
  const before = metric.valueUnsafe(registry).occurrences.get(word) ?? 0;
  act();
  return (metric.valueUnsafe(registry).occurrences.get(word) ?? 0) - before;
};

describe("HydrationMetrics", () => {
  describe("the registry key", () => {
    // `makeKey` is `type:id:description`. Anything asserted below being wrong
    // detaches `@qadi/devtools` from `@qadi/react` **silently** — the reader
    // gets its own registry entry and reads zero, and nothing raises.
    it.effect("qadi_hydration_dehydrated_total is a Counter with its description", () =>
      Effect.gen(function* () {
        assert.strictEqual(hydrationDehydratedTotal.id, "qadi_hydration_dehydrated_total");
        assert.strictEqual(hydrationDehydratedTotal.type, "Counter");
        assert.strictEqual(
          hydrationDehydratedTotal.description,
          "Decisions projected into a payload by dehydrateDecisions.",
        );
      }),
    );

    it.effect("qadi_hydration_seeded_total is a Counter with its description", () =>
      Effect.gen(function* () {
        assert.strictEqual(hydrationSeededTotal.id, "qadi_hydration_seeded_total");
        assert.strictEqual(hydrationSeededTotal.type, "Counter");
        assert.strictEqual(
          hydrationSeededTotal.description,
          "Decisions seeded into an atom set by hydrateDecisions.",
        );
      }),
    );

    it.effect("qadi_hydration_dropped_total is a Frequency with its description", () =>
      Effect.gen(function* () {
        assert.strictEqual(hydrationDroppedTotal.id, "qadi_hydration_dropped_total");
        assert.strictEqual(hydrationDroppedTotal.type, "Frequency");
        assert.strictEqual(
          hydrationDroppedTotal.description,
          "Decisions a payload discarded rather than trusted, by reason.",
        );
      }),
    );

    it.effect("qadi_hydration_rechecks_total is a Counter with its description", () =>
      Effect.gen(function* () {
        assert.strictEqual(hydrationRechecksTotal.id, "qadi_hydration_rechecks_total");
        assert.strictEqual(hydrationRechecksTotal.type, "Counter");
        assert.strictEqual(
          hydrationRechecksTotal.description,
          "Seeded questions this client has re-answered for itself.",
        );
      }),
    );

    it.effect("qadi_hydration_mismatches_total is a Counter with its description", () =>
      Effect.gen(function* () {
        assert.strictEqual(hydrationMismatchesTotal.id, "qadi_hydration_mismatches_total");
        assert.strictEqual(hydrationMismatchesTotal.type, "Counter");
        assert.strictEqual(
          hydrationMismatchesTotal.description,
          "Re-checks whose verdict disagreed with the server's seed.",
        );
      }),
    );

    it.effect("the five ids are distinct", () =>
      Effect.gen(function* () {
        const ids = [
          hydrationDehydratedTotal.id,
          hydrationSeededTotal.id,
          hydrationDroppedTotal.id,
          hydrationRechecksTotal.id,
          hydrationMismatchesTotal.id,
        ];
        assert.strictEqual(new Set(ids).size, ids.length);
      }),
    );
  });

  describe("writing off a fiber", () => {
    // An off-fiber `updateUnsafe` and an on-fiber `Metric.value` meeting is the
    // property the whole design rests on: `dehydrateDecisions` runs on a server
    // rendering a page and `hydrateDecisions` during a client's first render,
    // and neither has a runtime, so `Metric.update` — an `Effect` — is not
    // available to them. Read back through the Effect API rather than through
    // `valueUnsafe`, so this asserts the two halves meet rather than that one
    // function round-trips with itself.
    it.effect("an off-fiber write is visible to an on-fiber read", () =>
      Effect.gen(function* () {
        const before = (yield* Metric.value(hydrationSeededTotal)).count;
        hydrationSeededTotal.updateUnsafe(10, registry);
        const after = (yield* Metric.value(hydrationSeededTotal)).count;
        assert.strictEqual(after - before, 10);
      }),
    );

    it.effect("a counter takes the whole batch in one call", () =>
      Effect.gen(function* () {
        // The reason these two are counters rather than keys on a shared
        // frequency: a thousand-entry payload must not be a thousand map writes.
        const moved = counterDelta(hydrationDehydratedTotal, () => {
          hydrationDehydratedTotal.updateUnsafe(1000, registry);
        });
        assert.strictEqual(moved, 1000);
      }),
    );

    // The reasons are written out rather than read from `hydrationDropReasons`,
    // and that is the whole point of this assertion. An earlier version looped
    // over the constant to check the constant, so emptying the array made the
    // loop run zero times and pass — five surviving mutants, all of them this
    // one mistake. A test may not use the thing it is verifying as its oracle.
    const REASONS = [
      "ForeignSubject",
      "UnencodablePolicy",
      "PayloadSubjectMismatch",
      "MalformedEntry",
      "UndecodablePolicy",
      "EntryTooDeep",
      "UnsupportedPayloadVersion",
      "MalformedPayload",
      "PayloadTooDeep",
      "StaticPayload",
      "PayloadWithFailure",
    ] as const;

    it.effect("names every drop reason, in order", () =>
      Effect.gen(function* () {
        assert.deepStrictEqual([...hydrationDropReasons], [...REASONS]);
      }),
    );

    it.effect("every reason is in the snapshot before this suite raises any", () =>
      Effect.gen(function* () {
        const state = hydrationDroppedTotal.valueUnsafe(registry);
        // Pre-registered, so a reader gets the closed key set off the metric and
        // an unraised reason reads as *did not happen* rather than *not known*.
        // Asserted as presence, not as zero: the suite may already have run.
        for (const reason of REASONS) {
          assert.notStrictEqual(state.occurrences.get(reason), undefined, reason);
        }
      }),
    );

    it.effect("a raised reason moves only its own key", () =>
      Effect.gen(function* () {
        let others = 0;
        const moved = frequencyDelta(hydrationDroppedTotal, "UndecodablePolicy", () => {
          const before = hydrationDroppedTotal.valueUnsafe(registry).occurrences.get("ForeignSubject") ?? 0;
          hydrationDroppedTotal.updateUnsafe("UndecodablePolicy", registry);
          others =
            (hydrationDroppedTotal.valueUnsafe(registry).occurrences.get("ForeignSubject") ?? 0) - before;
        });
        assert.strictEqual(moved, 1);
        assert.strictEqual(others, 0);
      }),
    );

    it.effect("a mismatch moves both counters, so the pair is a rate", () =>
      Effect.gen(function* () {
        const rechecks = counterDelta(hydrationRechecksTotal, () => {
          hydrationRechecksTotal.updateUnsafe(1, registry);
          hydrationRechecksTotal.updateUnsafe(1, registry);
        });
        const mismatches = counterDelta(hydrationMismatchesTotal, () => {
          hydrationMismatchesTotal.updateUnsafe(1, registry);
        });
        assert.strictEqual(rechecks, 2);
        assert.strictEqual(mismatches, 1);
      }),
    );
  });

  describe("what each reason means", () => {
    // Written out by hand rather than read from `hydrationDropReasons`: a table
    // derived from the thing under test cannot notice that thing losing a row.
    const pinned: ReadonlyArray<readonly [HydrationDropReason, string, string]> = [
      ["ForeignSubject", "two subjects' decisions", "no safe reading"],
      [
        "UnencodablePolicy",
        "a non-finite bound or a fractional depth",
        "cannot cross the network. The entry was left out and the client will ask the question itself; fix the policy",
      ],
      ["PayloadSubjectMismatch", "not rendered for", "serving one user's page to another"],
      ["MalformedEntry", "apart from its policy", "hand-built payload"],
      ["UndecodablePolicy", "version skew", "did not decode"],
      ["EntryTooDeep", "depth guard", "deeper than this client will walk"],
      ["UnsupportedPayloadVersion", "deploy in flight", "different @qadi/react releases"],
      ["MalformedPayload", "dehydrated payload", "unmodified"],
      ["PayloadTooDeep", "outside its entries", "something between the server and the client changed it"],
      ["StaticPayload", "static page", "every gate asks for itself"],
      ["PayloadWithFailure", "decision that failed", "tampered page state"],
    ];

    for (const [reason, summary, remedy] of pinned) {
      it(`${reason} has its summary and its remedy`, () => {
        assert.include(hydrationDropMeaning(reason).summary, summary);
        assert.include(hydrationDropMeaning(reason).remedy, remedy);
      });
    }

    it("covers every reason, with a distinct non-empty sentence of each kind", () => {
      assert.strictEqual(pinned.length, 11);
      assert.strictEqual(pinned.length, hydrationDropReasons.length);
      const summaries = hydrationDropReasons.map((reason) => hydrationDropMeaning(reason).summary);
      const remedies = hydrationDropReasons.map((reason) => hydrationDropMeaning(reason).remedy);
      for (const sentence of [...summaries, ...remedies]) assert.isAbove(sentence.length, 0);
      assert.strictEqual(new Set(summaries).size, hydrationDropReasons.length);
      assert.strictEqual(new Set(remedies).size, hydrationDropReasons.length);
    });

    it("narrows a metric key to a reason this build knows, and refuses any other", () => {
      for (const reason of hydrationDropReasons) assert.isTrue(isHydrationDropReason(reason));
      assert.isFalse(isHydrationDropReason("SomethingElse"));
      assert.isFalse(isHydrationDropReason(""));
      // The removed reason: a build that still counts it is not this one.
      assert.isFalse(isHydrationDropReason("UnregisteredAtoms"));
    });
  });

  /**
   * The eleven drop reasons written out by hand, in the order the metric's snapshot holds them.
   *
   * The order is observable: it is the metric's preregistered order and the rows
   * of the devtools panel, and an oracle read from the list under test cannot
   * notice that list changing. A fresh registry (`isolatedMetrics`) makes every
   * word read zero whatever this suite raised, so the comparison is exact
   * rather than a delta (ADR-QD-052). The inherited names guard the own-key
   * test, which a prototype lookup would fail.
   */
  describe("the drop reasons, written out: eleven words in their order and no others", () => {
    const NINE = [
      "ForeignSubject",
      "UnencodablePolicy",
      "PayloadSubjectMismatch",
      "MalformedEntry",
      "UndecodablePolicy",
      "EntryTooDeep",
      "UnsupportedPayloadVersion",
      "MalformedPayload",
      "PayloadTooDeep",
      "StaticPayload",
      "PayloadWithFailure",
    ] as const;

    it.effect("the metric preregisters the eleven words, in order, at zero", () =>
      Effect.gen(function* () {
        const state = yield* isolatedMetrics(Metric.value(hydrationDroppedTotal));
        assert.deepStrictEqual(
          [...state.occurrences],
          NINE.map((word): [string, number] => [word, 0]),
        );
      }),
    );

    it("a name every object inherits is not a reason", () => {
      for (const word of ["toString", "constructor", "hasOwnProperty", "__proto__", "valueOf"]) {
        assert.isFalse(isHydrationDropReason(word), word);
      }
    });
  });
});
