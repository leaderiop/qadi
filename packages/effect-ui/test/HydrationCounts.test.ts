/**
 * Effect UI counts its hydration where the dock reads it (ADR-QD-240, DVMOD-06): one module writes
 * core's five counters into the default registry, and a refused page state is a hydration drop.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationServicesNone,
  hydrationDehydratedTotal,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
} from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestQuery } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { QadiDecision } from "../src/DecisionQuery.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { countMismatch, countRecheck } from "../src/HydrationCounts.ts";
import { PageStateRefusal, dropReasonOf, readPageState } from "../src/PageState.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

/** One reason's count in the default registry, read on the fiber with no registry provided. */
const droppedUnder = (reason: string) =>
  Effect.map(Metric.value(hydrationDroppedTotal), (state) => state.occurrences.get(reason) ?? 0);

describe("DVMOD-06: a refused page is a hydration drop in the default registry", () => {
  it.effect("a page state that is not JSON counts one MalformedPayload drop", () =>
    Effect.gen(function* () {
      const before = yield* droppedUnder("MalformedPayload");
      const reading = yield* readPageState("not json");
      assert.strictEqual(reading._tag, "Fresh");
      assert.strictEqual((yield* droppedUnder("MalformedPayload")) - before, 1);
    }),
  );
});

describe("DVMOD-06: each refusal maps to one drop reason, by one closed table", () => {
  const TABLE: ReadonlyArray<readonly [PageStateRefusal, string]> = [
    [PageStateRefusal.NotJson(), "MalformedPayload"],
    [PageStateRefusal.Malformed(), "MalformedPayload"],
    [PageStateRefusal.TooDeep(), "PayloadTooDeep"],
    [PageStateRefusal.ForeignSubject(), "PayloadSubjectMismatch"],
    [PageStateRefusal.Static(), "StaticPayload"],
    [PageStateRefusal.Failure(), "PayloadWithFailure"],
  ];

  for (const [refusal, reason] of TABLE) {
    it(`${refusal._tag} is counted under ${reason}`, () => {
      assert.strictEqual(dropReasonOf(refusal), reason);
    });
  }

  it("the table covers all six refusals", () => {
    assert.lengthOf(TABLE, 6);
  });
});

describe("DVMOD-06: the other counters are written at their events", () => {
  it.effect("a server-role seed counts one dehydrated entry, a client-role one counts none", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const ask = (role: "server" | "client") =>
        QadiDecision.get({ subject: state.key, policy: catalog.ref("readDoc") }).pipe(
          Effect.provide(
            Layer.mergeAll(
              decisionLayer(catalog, { role, evaluate: localEvaluation(EvaluationServicesNone) }),
              TestQuery.layer(),
            ).pipe(Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] }))),
          ),
          Effect.scoped,
        );
      const before = (yield* Metric.value(hydrationDehydratedTotal)).count;
      yield* ask("client");
      assert.strictEqual((yield* Metric.value(hydrationDehydratedTotal)).count, before);
      yield* ask("server");
      assert.strictEqual((yield* Metric.value(hydrationDehydratedTotal)).count, before + 1);
    }),
  );

  it.effect("a re-check and a mismatch each move their own counter by one", () =>
    Effect.gen(function* () {
      const rechecks = (yield* Metric.value(hydrationRechecksTotal)).count;
      const mismatches = (yield* Metric.value(hydrationMismatchesTotal)).count;
      countRecheck();
      assert.strictEqual((yield* Metric.value(hydrationRechecksTotal)).count, rechecks + 1);
      assert.strictEqual((yield* Metric.value(hydrationMismatchesTotal)).count, mismatches);
      countMismatch();
      assert.strictEqual((yield* Metric.value(hydrationMismatchesTotal)).count, mismatches + 1);
    }),
  );
});

describe("DVMOD-06: a host registry on the fiber does not detach the dock's reader", () => {
  it.effect("a refusal read under a host MetricRegistry still counts in the default one", () =>
    Effect.gen(function* () {
      const before = yield* droppedUnder("PayloadTooDeep");
      const host = new Map();
      yield* readPageState("[".repeat(50_000) + "]".repeat(50_000)).pipe(
        Effect.provideService(Metric.MetricRegistry, host),
      );
      assert.strictEqual((yield* droppedUnder("PayloadTooDeep")) - before, 1);
      assert.strictEqual(host.size, 0);
    }),
  );
});
