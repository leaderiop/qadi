/**
 * Prototype for BEH-QD-891's "Pending rule of decisionAt for queryMany" row: after a shared subject
 * value changes, what do `KeyedResults.get(args)` and each entry's result show for the new keys and
 * for the old ones, and is `restore: false` accepted on a `queryMany` entry?
 *
 * It runs against a bare `Query.Service` and a shared atom, before the binding's code exists. It is
 * deleted when the readers' own test pins the outcome through the real layer.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Component, Query, UiAtom, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";

class Row extends Query.Service<Row>()("prototype/Row", {
  args: { subject: Schema.String, row: Schema.Number },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

// Answers after 10 ms of test time, so a switch can land mid-flight; the answer names its subject, so
// an old subject's value showing under a new key would be visible in the text.
const RowLayer = Row.toLayer(({ subject, row }) =>
  Effect.sleep("10 millis").pipe(Effect.as(`${subject}:${row}`)),
);

const subjectAtom = Atom.make("a").pipe(Atom.keepAlive);

const Subject = UiAtom.share(subjectAtom, { name: "prototype/Subject", schema: Schema.String });

const Message = UiSchema.TaggedEnum({ Noop: {} });

/** What one render shows: `get` for the first old key, then each entry's args, tag and `waiting`. */
const Page = Component.define({
  name: "QueryManySwitchPage",
  model: Schema.Number,
  message: Message,
  reads: { subject: Subject },
  queries: {
    rows: {
      queryMany: Row,
      args: ({ reads }) => [1, 2, 3].map((row) => ({ subject: reads.subject, row })),
      restore: false,
    },
  },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("ul").children(
      [
        `get(a:1)=${Option.match(h.queries.rows.get({ subject: "a", row: 1 }), {
          onNone: () => "None",
          onSome: (entry) => `${entry.result._tag}${entry.result.waiting ? "+waiting" : ""}`,
        })}`,
        ...h.queries.rows.map(
          (entry) => `${entry.args.subject}:${entry.args.row}=${entry.result._tag}${entry.result.waiting ? "+waiting" : ""}`,
        ),
      ].join(" "),
    ),
});

const observe = (switchBeforeSettled: boolean) =>
  Effect.gen(function* () {
    const registry = yield* AtomRegistry.AtomRegistry;
    const root = yield* TestHost.mount(Page, {});
    yield* TestHost.settle;
    const first = root.text();
    if (!switchBeforeSettled) {
      yield* TestClock.adjust("10 millis");
      yield* TestHost.settle;
    }
    const beforeSwitch = root.text();
    registry.set(subjectAtom, "b");
    yield* TestHost.settle;
    const afterSwitch = root.text();
    yield* TestClock.adjust("10 millis");
    yield* TestHost.settle;
    return { first, beforeSwitch, afterSwitch, afterNewKeysSettle: root.text() };
  }).pipe(
    Effect.scoped,
    Effect.provide(
      RowLayer.pipe(
        Layer.provideMerge(Layer.sync(AtomRegistry.AtomRegistry, () => AtomRegistry.make())),
        Layer.provideMerge(TestHost.layer()),
      ),
    ),
  );

describe("the Pending rule of decisionAt for queryMany", () => {
  it.effect("restore: false is accepted on a queryMany entry", () =>
    Effect.gen(function* () {
      const seen = yield* observe(false);
      // It compiles and mounts, and the first render reads the three keys of the first subject.
      assert.include(seen.first, "a:1=Initial+waiting");
    }),
  );

  it.effect("after the subject switches, get(oldArgs) is None", () =>
    Effect.gen(function* () {
      const seen = yield* observe(false);
      assert.include(seen.beforeSwitch, "get(a:1)=Success");
      assert.include(seen.afterSwitch, "get(a:1)=None");
    }),
  );

  it.effect("each new key's result is Initial and waiting", () =>
    Effect.gen(function* () {
      const seen = yield* observe(false);
      assert.include(seen.afterSwitch, "b:1=Initial+waiting");
      assert.include(seen.afterSwitch, "b:2=Initial+waiting");
      assert.include(seen.afterSwitch, "b:3=Initial+waiting");
      assert.include(seen.afterNewKeysSettle, "b:1=Success");
    }),
  );

  it.effect("an old key's Success is never offered under a new key", () =>
    Effect.gen(function* () {
      for (const switchBeforeSettled of [false, true]) {
        const seen = yield* observe(switchBeforeSettled);
        // Every `b:` entry reads Initial after the switch, and no old key remains in the list.
        assert.notMatch(seen.afterSwitch, /(^| )a:\d=/);
        assert.notInclude(seen.afterSwitch, "b:1=Success");
        assert.notInclude(seen.afterSwitch, "b:2=Success");
        assert.notInclude(seen.afterSwitch, "b:3=Success");
      }
    }),
  );
});
