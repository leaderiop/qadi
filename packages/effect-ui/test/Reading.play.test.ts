/**
 * The no-stale-allow proof (BEH-QD-893, INV-QD-463): a component gating on its decision, mounted
 * on the test host, shows another subject's allow in no frame after a subject switch.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decision } from "../src/Asking.ts";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionAsk } from "../src/Evaluation.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { gate } from "../src/Reading.ts";
import { qadiReads, SetSubject, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

/** Local evaluation whose every answer is held back by this much `TestClock` time. */
const HELD = "50 millis";

const heldLocal = Effect.map(localEvaluation(EvaluationServicesNone), (evaluate) => (ask: DecisionAsk) =>
  Effect.sleep(HELD).pipe(Effect.andThen(evaluate(ask))),
);

const host = (state: SubjectState) =>
  decisionLayer(catalog, { role: "client", evaluate: heldLocal }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

const Messages = UiSchema.TaggedEnum({ Switched: {} });

/** A DOM-free component that renders what `gate` selects for its one decision, and switches to `next` on `Switched`. */
const Doc = (next: NonNullable<SubjectState>) =>
  Component.define({
    name: "Doc",
    model: Schema.Number,
    message: Messages,
    reads: qadiReads,
    queries: { answer: decision(catalog.ref("readDoc")) },
  }).make({
    init: () => 0,
    update: { Switched: ($) => $.run(SetSubject.make(next)) },
    view: (h) =>
      h
        .el("span")
        .children(
          gate(
            h.queries.answer,
            {
              allowed: () => `allowed:${h.reads.qadiSubject?.key ?? "?"}`,
              denied: () => "denied",
              pending: () => "pending",
            },
            h.reads.qadiSubject,
          ) ?? "",
        ),
  });

describe("a gate across a subject switch", () => {
  it.effect("no frame shows A's allow after SetSubject(B)", () =>
    Effect.gen(function* () {
      const a = yield* stateOf(alice);
      const b = yield* stateOf(bob);
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(Doc(b), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "pending");
        yield* TestClock.adjust(HELD);
        yield* TestHost.settle;
        assert.strictEqual(root.text(), `allowed:${a.key}`);

        const before = root.frames().length;
        root.send(Messages.Switched());
        yield* TestHost.settle;
        // B's answer is still in flight: A's allow is gone, nothing has replaced it yet.
        assert.strictEqual(root.text(), "pending");
        yield* TestClock.adjust(HELD);
        yield* TestHost.settle;

        const after = root.frames().slice(before);
        assert.isTrue(after.length > 0);
        assert.isFalse(after.some((frame) => frame.includes("allowed:")), `frames after the switch: ${after.join(" | ")}`);
        assert.strictEqual(after.at(-1), "denied");
        assert.deepStrictEqual(root.frames().map((frame) => frame.split(":")[0]), ["pending", "allowed", "pending", "denied"]);
      }).pipe(Effect.scoped, Effect.provide(host(a)));
    }),
  );
});
