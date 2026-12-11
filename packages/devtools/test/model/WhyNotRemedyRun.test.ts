/**
 * The remedy run a host without a Simulator makes (DVCLI-02, BEH-QD-1052, ADR-QD-249): a replay of the record over fixtures,
 * planned before it runs, and refused when the row is no decision.
 *
 * The recorded decision comes out of `evaluate`, so the replay is compared with the evaluator and not with a trace its
 * author wrote.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  anyOf,
  currentSubjectLayer,
  Decided,
  evaluate,
  EvaluationServicesNone,
  hasRole,
  makeSubject,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { RemedyRun, remedyRunOf } from "../../src/model/WhyNotRun.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const policy: Policy = anyOf([hasRole("admin"), hasRole("editor")]);

const deniedEntry = Effect.gen(function* () {
  const decision = yield* evaluate(policy, {}).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(makeSubject({ id: "alice" })), EvaluationServicesNone)),
  );
  return entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) }));
});

const deniedOf = (entry: TimelineEntry): Extract<WhyNot, { readonly _tag: "Denied" }> => {
  const reading = whyNot(entry);
  if (reading._tag !== "Denied") throw new Error(`expected Denied, read ${reading._tag}`);
  return reading;
};

describe("remedyRunOf", () => {
  it.effect("plans a count of evaluations before it runs and verifies as the dock does", () =>
    Effect.gen(function* () {
      const entry = yield* deniedEntry;
      const run = remedyRunOf(entry, deniedOf(entry));
      assert.isTrue(RemedyRun.$is("Planned")(run));
      if (!RemedyRun.$is("Planned")(run)) return;
      assert.isAbove(run.runs, 0);
      const report = yield* run.verify;
      assert.strictEqual(report._tag, "Verified");
      if (report._tag === "Verified") assert.isAbove(report.remedies.length, 0);
    }),
  );

  it.effect("is refused, with the replay's own reason, for a row that is no decision", () =>
    Effect.gen(function* () {
      const entry = yield* deniedEntry;
      const run = remedyRunOf(entryOf(obligationRecord()), deniedOf(entry));
      assert.strictEqual(run._tag, "Refused");
    }),
  );
});
