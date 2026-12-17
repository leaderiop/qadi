/**
 * What a suspending read hands React while an override re-checks a question it has already answered (ADR-QD-248).
 *
 * `sandboxedDecision` throws a promise for a `Rechecking` outcome, and that promise must stay pending for as long as the
 * override's atom is waiting: a promise that settled on the previous answer would have React render again at once, over a
 * question still being asked.
 */
import { DecisionCache, DecisionOutcome, EvaluationServicesNone, decisionCacheLayer, hasRole, makeSubject } from "@qadi/core";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { describe, expect, it } from "vitest";
import { makeQadiAtoms } from "../src/index.ts";
import { makeQuestionInvalidator } from "../src/QadiAtoms.ts";
import { sandboxedDecision } from "../src/SandboxRead.ts";
import type { SandboxOverride } from "../src/SandboxSeam.ts";
import { settle } from "./support/settle.ts";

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

describe("a re-checked question under an override", () => {
  it("throws a promise that stays pending until the new answer, and one that settles when the override ends first", async () => {
    // The second ask of the cache waits for the test, so the question is being re-checked with its first answer held.
    const second = Deferred.makeUnsafe<void>();
    let asks = 0;
    const cache = Layer.effect(
      DecisionCache,
      Effect.gen(function* () {
        const inner = Context.get(yield* Layer.build(decisionCacheLayer()), DecisionCache);
        return {
          ...inner,
          getOrCompute: (...args: Parameters<typeof inner.getOrCompute>) =>
            Effect.suspend(() => {
              asks += 1;
              return (asks === 2 ? Deferred.await(second) : Effect.void).pipe(Effect.andThen(inner.getOrCompute(...args)));
            }),
        };
      }),
    );
    const atoms = makeQadiAtoms(Layer.merge(EvaluationServicesNone, cache));
    const registry = AtomRegistry.make({ initialValues: [[atoms.subject, editor]] });
    const over: SandboxOverride = {
      atoms,
      invalidateQuestion: makeQuestionInvalidator(atoms.runtime),
      registry,
      subject: editor,
      ended: Deferred.makeUnsafe<void>(),
    };
    const question = atoms.decision(isEditor, undefined);
    registry.mount(question);
    await settle();
    expect(asks).toBe(1);

    const release = registry.mount(atoms.invalidate);
    registry.set(atoms.invalidate, undefined);
    release();
    await settle();
    expect(asks).toBe(2);

    const waiting = thrownBy(() => sandboxedDecision(over, isEditor, undefined, DecisionOutcome.Rechecking()));
    let settled = false;
    void waiting.then(() => {
      settled = true;
    });
    await settle();
    expect(settled).toBe(false);

    Deferred.doneUnsafe(second, Effect.void);
    await settle();
    expect(settled).toBe(true);

    // Asked again with no answer ever coming, the override ending releases it.
    const never = Deferred.makeUnsafe<void>();
    const endless = Layer.effectDiscard(Effect.never);
    const stuckAtoms = makeQadiAtoms(Layer.merge(EvaluationServicesNone, endless));
    const stuck: SandboxOverride = {
      atoms: stuckAtoms,
      invalidateQuestion: makeQuestionInvalidator(stuckAtoms.runtime),
      registry: AtomRegistry.make({ initialValues: [[stuckAtoms.subject, editor]] }),
      subject: editor,
      ended: never,
    };
    const released = thrownBy(() => sandboxedDecision(stuck, isEditor, undefined, DecisionOutcome.Pending()));
    let freed = false;
    void released.then(() => {
      freed = true;
    });
    await settle();
    expect(freed).toBe(false);
    Deferred.doneUnsafe(never, Effect.void);
    await settle();
    expect(freed).toBe(true);
  });
});
