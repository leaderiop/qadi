/**
 * The questions view is the gates feed's alone: a poll that is starting, or that stopped
 * before its first sample, hides nothing, and a supplied list wins without the thunk being
 * called.
 *
 * This is the consequence ADR-QD-169 states ("a poll that stops still shows the questions,
 * which the feed reads on its own cadence"), pinned at the dock, where the host's inputs meet
 * the feeds. The diagnostics poll is made to sit in each state with a layer that never
 * builds or a collector that dies on its first snapshot, and the thunk is the only source
 * that answers.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import { DiagnosticsStatus } from "../../src/model/DiagnosticsFeed.ts";
import type { AskedQuestionLike } from "../../src/model/Gates.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { makeCollectorDouble } from "../collectorDouble.ts";
import { readPolicy, settleTurns } from "../helpers.ts";

describe("the questions store reads the gates feed alone", () => {
  it.effect("a thunk's rows are shown while the diagnostics poll is starting", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({
        diagnostics: { layer: Layer.effectDiscard(Effect.never) },
        questions: () => [{ policy: readPolicy }],
      });

      assert.isTrue(DiagnosticsStatus.$is("Starting")(model.diagnostics.getSnapshot().status));
      const view = model.questions.getSnapshot().questions;
      assert.strictEqual(view._tag, "Rows");
      if (view._tag === "Rows") assert.strictEqual(view.rows.length, 1);
    }));

  it.effect("a thunk's rows are shown after the diagnostics poll stopped before its first sample", () =>
    Effect.gen(function* () {
      const { collector } = makeCollectorDouble(() => {
        throw new Error("collector died before its first sample");
      });
      const model = yield* dockModelOf({ diagnostics: { collector }, questions: () => [{ policy: readPolicy }] });
      yield* settleTurns;

      const status = model.diagnostics.getSnapshot().status;
      assert.isTrue(DiagnosticsStatus.$is("Stopped")(status));
      if (DiagnosticsStatus.$is("Stopped")(status)) assert.isFalse(status.sampled);
      const view = model.questions.getSnapshot().questions;
      assert.strictEqual(view._tag, "Rows");
      if (view._tag === "Rows") assert.strictEqual(view.rows.length, 1);
    }));

  it.effect("with no question source handed, a starting poll reads as absent", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ diagnostics: { layer: Layer.effectDiscard(Effect.never) } });

      assert.isTrue(DiagnosticsStatus.$is("Starting")(model.diagnostics.getSnapshot().status));
      assert.strictEqual(model.questions.getSnapshot().questions._tag, "Absent");
    }));

  it.effect("a supplied list wins and the thunk is never called, at configure or on the cadence", () =>
    Effect.gen(function* () {
      const seen = { calls: 0 };
      const thunk = (): ReadonlyArray<AskedQuestionLike> => {
        seen.calls += 1;
        return [{ policy: readPolicy }];
      };
      const supplied: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const model = yield* dockModelOf({ questions: thunk, reading: { questions: supplied } });
      assert.strictEqual(seen.calls, 0);

      yield* settleTurns;
      yield* TestClock.adjust("4000 millis");
      yield* settleTurns;
      assert.strictEqual(seen.calls, 0);

      const view = model.questions.getSnapshot().questions;
      assert.strictEqual(view._tag, "Rows");
      if (view._tag === "Rows") assert.strictEqual(view.rows[0]?.question, supplied[0]);
    }));
});
