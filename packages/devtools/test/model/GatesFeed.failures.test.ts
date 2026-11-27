/**
 * When the gates feed keeps a source's failure, and when it states a new one, for each of its two
 * sources and four cases.
 *
 * A failure is kept when the next read of the same source fails with the same key: the `name:
 * message` of an `Error`, else its rendering. The reason is not what decides, because it carries
 * the throw's stack and two throws of one failure from two call sites differ in it. Keeping the
 * first `Failed` by reference is what lets the next read publish nothing. Each row builds a feed
 * whose source already fails (so the first read is the build's configure), reads it a second time
 * by the other call site (the registry's own notification, or a tick of the questions cadence),
 * and compares the snapshot's part by identity and the notifications it counted.
 *
 * The table is the test's own: two sources, four cases, one runner.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import type { AskedQuestionLike } from "../../src/model/Gates.ts";
import { AskedRead, RegistryRead } from "../../src/index.ts";
import { gatesFeedOf } from "../builtFeeds.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { guard, heardOn, readPolicy, settleTurns, tick } from "../helpers.ts";

type Source = "registry" | "questions";
type Case = "sameTwice" | "different" | "clearedBetween" | "unreadableKey";

/** One source's part of a feed's snapshot. */
type Part = RegistryRead | AskedRead;

/** A built feed whose source failed on its first read, and the ways to read it again. */
interface Rig {
  /** The notifications the feed published since the first read. */
  readonly heard: { readonly calls: number };
  /** The source throws `thrown` on each read, and the other call site reads it. */
  readonly again: (thrown: unknown) => Effect.Effect<void>;
  /** The source answers again, and the other call site reads it. */
  readonly mend: () => Effect.Effect<void>;
  readonly part: () => Part;
}

interface SourceFixture {
  /** Builds a feed whose source throws `thrown` when the build's configure reads it. */
  readonly build: (thrown: unknown) => Effect.Effect<Rig, never, Scope.Scope>;
}

type CaseSteps = (source: SourceFixture) => Effect.Effect<void, never, Scope.Scope>;

const answer: ReadonlyArray<AskedQuestionLike> = [];

const SOURCES: Record<Source, SourceFixture> = {
  registry: {
    build: (thrown) =>
      Effect.gen(function* () {
        const double = makeGateRegistryDouble([guard("a", readPolicy)]);
        double.failReads(thrown);
        const feed = yield* gatesFeedOf({ gates: double.registry });
        yield* settleTurns;
        return {
          heard: heardOn(feed),
          again: (next) => Effect.sync(() => double.failReads(next)),
          mend: () => Effect.sync(() => double.mendReads()),
          part: () => feed.getSnapshot().registry,
        };
      }),
  },
  questions: {
    build: (thrown) =>
      Effect.gen(function* () {
        const state: { failure: { readonly thrown: unknown } | undefined } = { failure: { thrown } };
        const feed = yield* gatesFeedOf({
          questions: () => {
            if (state.failure !== undefined) throw state.failure.thrown;
            return answer;
          },
        });
        yield* settleTurns;
        return {
          heard: heardOn(feed),
          again: (next) =>
            Effect.suspend(() => {
              state.failure = { thrown: next };
              return tick;
            }),
          mend: () =>
            Effect.suspend(() => {
              state.failure = undefined;
              return tick;
            }),
          part: () => feed.getSnapshot().asked,
        };
      }),
  },
};

const failedOf = (part: Part) => {
  if (part._tag !== "Failed") return assert.fail(`expected Failed, read ${part._tag}`);
  return part;
};

/** An `Error` whose `name` getter throws, so the key of a throw of it cannot be read. */
const unreadable = (): Error =>
  Object.defineProperty(new Error("x"), "name", {
    get(): string {
      throw new Error("name threw");
    },
  });

const CASES: Record<Case, CaseSteps> = {
  sameTwice: (source) =>
    Effect.gen(function* () {
      // Two lines, two stacks: the reasons differ and the key does not.
      const firstThrown = new Error("down");
      const secondThrown = new Error("down");
      const rig = yield* source.build(firstThrown);
      const first = failedOf(rig.part());

      yield* rig.again(secondThrown);

      assert.notStrictEqual(firstThrown.stack, secondThrown.stack);
      assert.strictEqual(failedOf(rig.part()), first);
      assert.strictEqual(rig.heard.calls, 0);
    }),
  different: (source) =>
    Effect.gen(function* () {
      const rig = yield* source.build(new Error("down"));
      const first = failedOf(rig.part());

      yield* rig.again(new Error("up the creek"));

      const second = failedOf(rig.part());
      assert.notStrictEqual(second, first);
      assert.include(second.reason, "up the creek");
      assert.strictEqual(rig.heard.calls, 1);
    }),
  clearedBetween: (source) =>
    Effect.gen(function* () {
      const rig = yield* source.build(new Error("down"));
      const first = failedOf(rig.part());

      yield* rig.mend();
      assert.strictEqual(rig.part()._tag, "Read");
      assert.strictEqual(rig.heard.calls, 1);

      yield* rig.again(new Error("down"));

      const third = failedOf(rig.part());
      assert.notStrictEqual(third, first);
      assert.include(third.reason, "down");
      assert.strictEqual(rig.heard.calls, 2);
    }),
  unreadableKey: (source) =>
    Effect.gen(function* () {
      const rig = yield* source.build(unreadable());
      const first = failedOf(rig.part());

      yield* rig.again(unreadable());

      assert.strictEqual(failedOf(rig.part()), first);
      assert.strictEqual(rig.heard.calls, 0);
    }),
};

const run = (source: Source, name: Case) => CASES[name](SOURCES[source]);

describe("the gates feed's kept failure", () => {
  it.effect("GF1 a registry that throws one failure from two call sites keeps its first Failed and notifies nothing", () =>
    run("registry", "sameTwice"),
  );

  it.effect("GF2 a registry that throws a different message builds a new Failed and notifies once", () =>
    run("registry", "different"),
  );

  it.effect("GF3 a registry that fails, answers, then fails the same way again builds a new Failed and notifies", () =>
    run("registry", "clearedBetween"),
  );

  it.effect("GF4 a registry whose thrown error cannot say its name does not throw and keeps its first Failed", () =>
    run("registry", "unreadableKey"),
  );

  it.effect("GF5 a questions thunk that throws one failure from two call sites keeps its first Failed and notifies nothing", () =>
    run("questions", "sameTwice"),
  );

  it.effect("GF6 a questions thunk that throws a different message builds a new Failed and notifies once", () =>
    run("questions", "different"),
  );

  it.effect("GF7 a questions thunk that fails, answers, then fails the same way again builds a new Failed and notifies", () =>
    run("questions", "clearedBetween"),
  );

  it.effect("GF8 a questions thunk whose thrown error cannot say its name does not throw and keeps its first Failed", () =>
    run("questions", "unreadableKey"),
  );
});
