/**
 * The provider's sandbox slot: an override atom set in its own registry, development only (ADR-QD-248, INV-QD-501).
 *
 * Resolved by `#sandbox` under `development`. `enter` builds a fresh atom set over the layer it is given and a
 * registry of its own seeded with the sandbox subject; the provider renders its guards from that pair while it is
 * set and leaves the host's atom set, registry, subject, sink and cache alone (T-126-11). `leave` ends it and
 * disposes its registry, and so does `enter` over an override already set. No hydration seed is ever put in the
 * registry, and the atom set is built new, so a seed of the real subject is never read for the sandbox subject
 * (T-126-16).
 *
 * `build` is the sentinel `qadi-sandbox-live:react`, carried on the slot this module makes, so it is reached from the live
 * slot's own code path: a minifier keeps it in a development build and no production build holds it, and the example
 * bundle scans and gate 14 find a live slot where none belongs (IN-C-04). The state is the closure of
 * one slot, never the module's, so two providers hold two overrides.
 */
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { GatePolicy, gateKeyOf, outcomeOf } from "@qadi/core";
import type { DecisionResult } from "@qadi/core";
import { makeQadiAtoms, makeQuestionInvalidator } from "./QadiAtoms.ts";
import type { AskedQuestion } from "./QuestionBook.ts";
import { questionReactivityKey } from "./SeededQuestion.ts";
import type {
  SandboxEnterRefusal,
  SandboxEntry,
  SandboxOverride,
  SandboxSeamBuild,
  SandboxSlot,
  SandboxSlotOf,
} from "./SandboxSeam.ts";

/** Which module this is. */
export const build: SandboxSeamBuild = "qadi-sandbox-live:react";

/** A slot for one provider. Building it opens nothing, so a render React discards leaves nothing behind. */
export const sandboxSlot: SandboxSlotOf = (yourself): SandboxSlot => {
  let override: SandboxOverride | undefined = undefined;
  // Closed once the provider has unmounted: an `enter` kept past it sets nothing (WR-C-06).
  let closed = false;
  const listeners = new Set<() => void>();

  // Listeners hear the change before the old registry goes, so a reader leaves it before it is disposed;
  // the disposal runs even if a listener throws.
  const swap = (next: SandboxOverride | undefined): void => {
    const previous = override;
    override = next;
    try {
      for (const listener of Array.from(listeners)) listener();
    } finally {
      if (previous !== undefined) Deferred.doneUnsafe(previous.ended, Effect.void);
      previous?.registry.dispose();
    }
  };

  const enter = ({ layer, subject }: SandboxEntry): Result.Result<void, SandboxEnterRefusal> => {
    if (closed) return Result.fail("NoBinding");
    const atoms = makeQadiAtoms(layer);
    swap({
      atoms,
      invalidateQuestion: makeQuestionInvalidator(atoms.runtime),
      registry: AtomRegistry.make({ initialValues: [[atoms.subject, subject]] }),
      subject,
      ended: Deferred.makeUnsafe<void>(),
    });
    return Result.succeed(undefined);
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  // Each question under `key` is refreshed once, as soon as it holds an answer: a refresh before the first answer
  // would restart that ask and leave a re-check with no verdict to read over (ADR-QD-248). The question is read through
  // `outcomeOf`, the one read of a result.
  const asksAgain = (result: DecisionResult): boolean => {
    const outcome = outcomeOf(result)._tag;
    return outcome !== "Pending" && outcome !== "Rechecking";
  };
  // One question is asked again through its own reactivity key, which clears the override's cache first: the other questions
  // of the override keep their answers, so a held question is the only guard that shows `Rechecking` (WR-C-05).
  const reaskQuestion = (current: SandboxOverride, question: AskedQuestion): void => {
    const reactivityKey = questionReactivityKey(question.policy, question.resource);
    if (reactivityKey === undefined) return;
    const release = current.registry.mount(current.invalidateQuestion);
    current.registry.set(current.invalidateQuestion, reactivityKey);
    release();
  };
  const reask = (key: string): void => {
    const current = override;
    if (current === undefined) return;
    for (const question of current.atoms.asked()) {
      const questionKey = gateKeyOf(GatePolicy.Body({ policy: question.policy }), question.resource);
      if (!Option.isSome(questionKey) || questionKey.value !== key) continue;
      const atom = current.atoms.decision(question.policy, question.resource);
      if (asksAgain(current.registry.get(atom))) {
        reaskQuestion(current, question);
        continue;
      }
      const stop = current.registry.subscribe(atom, (result) => {
        if (!asksAgain(result)) return;
        stop();
        reaskQuestion(current, question);
      });
    }
  };

  return {
    build,
    seam: {
      enter,
      leave: () => {
        if (override !== undefined) swap(undefined);
      },
      active: () => override !== undefined,
      yourself,
      subscribe,
      reask,
    },
    current: () => override,
    subscribe,
    open: () => {
      closed = false;
    },
    close: () => {
      closed = true;
      if (override !== undefined) swap(undefined);
    },
  };
};
