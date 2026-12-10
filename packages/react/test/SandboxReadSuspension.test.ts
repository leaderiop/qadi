/**
 * What a suspending read hands React while a sandbox override answers a question (ADR-QD-248, WR-C-02): the one promise a
 * retried render waits on, a fresh one after it settles, and the question's atom held for a second after its answer.
 */
import { assert, describe, it } from "@effect/vitest";
import { DecisionCache, DecisionOutcome, EvaluationServicesNone, decisionCacheLayer, hasRole, makeSubject } from "@qadi/core";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeQadiAtoms } from "../src/index.ts";
import { makeQuestionInvalidator } from "../src/QadiAtoms.ts";
import { sandboxedDecision } from "../src/SandboxRead.ts";
import type { SandboxOverride } from "../src/SandboxSeam.ts";
import { settleTurns } from "./support/settle.ts";

const isEditor = hasRole("editor");
const editor = makeSubject({ id: "sandbox-user", roles: ["editor"] });

/** What `sandboxedDecision` threw, read as a promise and nothing else. */
const thrownBy = (run: () => unknown): Promise<unknown> => {
  try {
    run();
  } catch (thrown) {
    if (thrown instanceof Promise) return thrown;
    throw thrown;
  }
  throw new Error("nothing was thrown");
};

/** An override over a cache that counts each ask of it, answering every question for an editor once `gate` is open. */
const countingOverride = (
  asks: { count: number },
  gate: Deferred.Deferred<void> | undefined = undefined,
): Effect.Effect<SandboxOverride> =>
  Effect.gen(function* () {
    const cache = Layer.effect(
      DecisionCache,
      Effect.gen(function* () {
        const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
        return {
          ...inner,
          getOrCompute: (...args: Parameters<typeof inner.getOrCompute>) =>
            Effect.suspend(() => {
              asks.count += 1;
              return (gate === undefined ? Effect.void : Deferred.await(gate)).pipe(Effect.andThen(inner.getOrCompute(...args)));
            }),
        };
      }),
    );
    const atoms = makeQadiAtoms(Layer.merge(EvaluationServicesNone, cache));
    return {
      atoms,
      invalidateQuestion: makeQuestionInvalidator(atoms.runtime),
      registry: AtomRegistry.make({ initialValues: [[atoms.subject, editor]] }),
      subject: editor,
      ended: yield* Deferred.make<void>(),
    };
  });

const read = (over: SandboxOverride, outcome: DecisionOutcome) =>
  thrownBy(() => sandboxedDecision(over, isEditor, undefined, outcome));

describe("a suspending read under an override", () => {
  it.effect("throws the one promise a retried render waits on, for a first ask and for a re-check, and a fresh one once it settled", () =>
    Effect.gen(function* () {
      const asks = { count: 0 };
      const gate = yield* Deferred.make<void>();
      const over = yield* countingOverride(asks, gate);
      const first = read(over, DecisionOutcome.Pending());
      assert.strictEqual(read(over, DecisionOutcome.Pending()), first);
      assert.strictEqual(read(over, DecisionOutcome.Rechecking()), first);
      yield* settleTurns;
      assert.strictEqual(asks.count, 1);
      yield* Deferred.succeed(gate, undefined);
      yield* Effect.promise(() => first);
      assert.strictEqual(asks.count, 1);
      const again = read(over, DecisionOutcome.Rechecking());
      assert.notStrictEqual(again, first);
      yield* Effect.promise(() => again);
    }),
  );

  it.effect("never throws an answered promise for a re-check, when the question was answered as it was asked", () =>
    Effect.gen(function* () {
      const asks = { count: 0 };
      const over = yield* countingOverride(asks);
      const first = read(over, DecisionOutcome.Pending());
      yield* Effect.promise(() => first);
      const second = read(over, DecisionOutcome.Rechecking());
      assert.notStrictEqual(second, first);
      yield* Effect.promise(() => second);
    }),
  );

  it.effect("keeps a question of one override apart from the same question of another", () =>
    Effect.gen(function* () {
      const asks = { count: 0 };
      const one = yield* countingOverride(asks);
      const other = yield* countingOverride(asks);
      const first = read(one, DecisionOutcome.Pending());
      const second = read(other, DecisionOutcome.Pending());
      assert.notStrictEqual(first, second);
      yield* Effect.promise(() => Promise.all([first, second]));
    }),
  );

  it.live("holds the answered question's atom for a second and then lets it go", () =>
    Effect.gen(function* () {
      const asks = { count: 0 };
      const over = yield* countingOverride(asks);
      yield* Effect.promise(() => read(over, DecisionOutcome.Pending()));
      assert.strictEqual(asks.count, 1);
      yield* settleTurns;
      yield* Effect.sleep("200 millis");
      // Held: reading it again is a read of the answer it holds, not a second ask.
      over.registry.get(over.atoms.decision(isEditor, undefined));
      assert.strictEqual(asks.count, 1);
      yield* Effect.sleep("1200 millis");
      yield* settleTurns;
      over.registry.get(over.atoms.decision(isEditor, undefined));
      assert.strictEqual(asks.count, 2);
    }),
  );
});
