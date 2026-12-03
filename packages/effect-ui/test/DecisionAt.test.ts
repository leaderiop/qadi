/**
 * `decisionAt` reads one row of a `decisions` list by its args (BEH-QD-893), and after a subject
 * switch every row reads `Pending` until the new subject's answers land (BEH-QD-891's `queryMany`
 * switch, INV-QD-463): no frame shows the last subject's allow on any row.
 */
import { assert, describe, it } from "@effect/vitest";
import { DecisionUnavailable, EvaluationServicesNone, SubjectKey } from "@qadi/core";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisions, projectFor } from "../src/Asking.ts";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { QadiDecision } from "../src/DecisionQuery.ts";
import type { DecisionAsk } from "../src/Evaluation.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { decisionAt } from "../src/Reading.ts";
import { qadiReads, SetSubject, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

/** Local evaluation whose every answer is held back by this much `TestClock` time. */
const HELD = "50 millis";

const heldLocal = Effect.map(localEvaluation(EvaluationServicesNone), (evaluate) => (ask: DecisionAsk) =>
  Effect.sleep(HELD).pipe(Effect.andThen(evaluate(ask))),
);

const host = (state: SubjectState, held: boolean) =>
  decisionLayer(catalog, {
    role: "client",
    evaluate: held ? heldLocal : localEvaluation(EvaluationServicesNone),
  }).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

const ref = catalog.ref("ownDoc");

/** A resource projected for `ownDoc`, which reads only `ownerId`. */
const ownedBy = (ownerId: string) => Result.getOrThrow(projectFor(catalog, ref, { ownerId, title: `${ownerId}'s` }));

/** Row 1 and 3 are alice's, row 2 is carol's: alice reads allow, deny, allow; bob reads deny on all. */
const aliceRow = ownedBy("alice");
const rows = [aliceRow, ownedBy("carol"), aliceRow];
const unasked = ownedBy("dave");

const Messages = UiSchema.TaggedEnum({ Switched: {} });

/**
 * A DOM-free list: it asks `asked` (in that order) and renders `decisionAt`'s tag for each of
 * `shown`, in that order, comma-separated; it switches to `next` on `Switched`.
 */
const Docs = (
  next: NonNullable<SubjectState>,
  asked: ReadonlyArray<ReturnType<typeof ownedBy>>,
  shown: ReadonlyArray<ReturnType<typeof ownedBy>>,
) =>
  Component.define({
    name: "Docs",
    model: Schema.Number,
    message: Messages,
    reads: qadiReads,
    queries: { rows: decisions(ref, { resources: () => asked }) },
  }).make({
    init: () => 0,
    update: { Switched: ($) => $.run(SetSubject.make(next)) },
    view: (h) =>
      h
        .el("span")
        .children(shown.map((row) => decisionAt(h.queries.rows, ref, row, h.reads.qadiSubject)._tag).join(",")),
  });

describe("decisionAt: a list row read by its args", () => {
  it.effect("decisionAt reads each row's own answer by its args", () =>
    Effect.gen(function* () {
      const a = yield* stateOf(alice);
      const b = yield* stateOf(bob);
      // The same three rows asked in either order read the same, because a row is found by its args.
      for (const asked of [rows, [...rows].reverse()]) {
        yield* Effect.gen(function* () {
          const root = yield* TestHost.mount(Docs(b, asked, rows), {});
          yield* TestHost.settle;
          assert.strictEqual(root.text(), "Allowed,Denied,Allowed");
        }).pipe(Effect.scoped, Effect.provide(host(a, false)));
      }
    }),
  );

  it.effect("after SetSubject every row reads pending until the new answers land", () =>
    Effect.gen(function* () {
      const a = yield* stateOf(alice);
      const b = yield* stateOf(bob);
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(Docs(b, rows, rows), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Pending,Pending,Pending");
        yield* TestClock.adjust("100 millis");
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed,Denied,Allowed");

        const before = root.frames().length;
        root.send(Messages.Switched());
        yield* TestHost.settle;
        // B's answers are still in flight: A's allows are gone from every row.
        assert.strictEqual(root.text(), "Pending,Pending,Pending");
        yield* TestClock.adjust("100 millis");
        yield* TestHost.settle;

        const after = root.frames().slice(before);
        assert.isTrue(after.length > 0);
        assert.isFalse(
          after.some((frame) => frame.includes("Allowed")),
          `frames after the switch: ${after.join(" | ")}`,
        );
        assert.strictEqual(after[0], "Pending,Pending,Pending");
        assert.strictEqual(after.at(-1), "Denied,Denied,Denied");
      }).pipe(Effect.scoped, Effect.provide(host(a, true)));
    }),
  );

  it.effect("a row not asked reads pending", () =>
    Effect.gen(function* () {
      const a = yield* stateOf(alice);
      const b = yield* stateOf(bob);
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(Docs(b, rows, [...rows, unasked]), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Allowed,Denied,Allowed,Pending");
      }).pipe(Effect.scoped, Effect.provide(host(a, false)));
    }),
  );

  it.effect("a list asking nothing reads pending on every row and asks nothing", () =>
    Effect.gen(function* () {
      const a = yield* stateOf(alice);
      const b = yield* stateOf(bob);
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(Docs(b, [], rows), {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Pending,Pending,Pending");
      }).pipe(Effect.scoped, Effect.provide(host(a, false)));
    }),
  );

  it("an undefined subject reads pending whatever the list holds", () => {
    const failed = AsyncResult.failure<never, DecisionUnavailable>(Cause.fail(new DecisionUnavailable({ reason: "Evaluation" })));
    // Holds a settled entry under any args, so only the subject state decides what is read.
    const results: Component.KeyedResults<typeof QadiDecision> = Object.assign(
      Array<Component.KeyedEntry<typeof QadiDecision>>(),
      {
        get: (args: Component.KeyedEntry<typeof QadiDecision>["args"]) =>
          Option.some({ args, result: failed, patched: false }),
      },
    );
    const state: SubjectState = { key: SubjectKey.make(`alice#${"A".repeat(43)}`), subject: Option.none() };
    assert.strictEqual(decisionAt(results, ref, aliceRow, state)._tag, "Failed");
    assert.strictEqual(decisionAt(results, ref, aliceRow, undefined)._tag, "Pending");
  });
});
