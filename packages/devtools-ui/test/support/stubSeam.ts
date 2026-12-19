/**
 * A sandbox seam that records what the controller does to it, standing in for a binding in a test of the controller.
 *
 * It holds no override of its own: `enter` keeps the entry it was handed so a test can run a guard in its layer, and
 * `endByPage` is the binding ending its override without the controller, as a change of subject or a provider
 * unmounting does.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { makeSubject } from "@qadi/core";
import type { AuthSubject, StandingEvaluationServices } from "@qadi/core";
import type * as Layer from "effect/Layer";
import type { SandboxEnterRefusal, SandboxSeam, SandboxYourselfRefusal } from "../../src/sandbox/Sandbox.ts";

/** One entry the seam was handed. */
export interface StubEntry {
  readonly layer: Layer.Layer<StandingEvaluationServices>;
  readonly subject: AuthSubject;
}

/** The seam and what it saw. */
export interface StubSeam {
  readonly seam: SandboxSeam;
  readonly entries: Array<StubEntry>;
  readonly reasks: Array<string>;
  /** How many times `leave` was called. */
  readonly leaves: () => number;
  /** How many times `yourself` was read. */
  readonly reads: () => number;
  /** The binding ending its override itself. */
  readonly endByPage: () => void;
  /** Makes the next `enter` fail like a binding that could not key the subject, or stop doing so. */
  readonly refuse: (reason: SandboxEnterRefusal | undefined) => void;
  /** A key the binding minted for an override of its own: it owns it for good, as a keying binding does. */
  readonly mint: (key: string) => void;
}

/** A stub seam whose page is `subject`, or one that cannot say who the page is. */
export const stubSeam = (own: AuthSubject | SandboxYourselfRefusal = makeSubject({ id: "u1" })): StubSeam => {
  const entries: Array<StubEntry> = [];
  const reasks: Array<string> = [];
  const listeners = new Set<() => void>();
  let active = false;
  let leaves = 0;
  let reads = 0;
  let refusal: SandboxEnterRefusal | undefined;
  const minted = new Set<string>();
  const tell = (): void => {
    for (const listener of Array.from(listeners)) listener();
  };
  const seam: SandboxSeam = {
    enter: (entry) =>
      refusal === undefined
        ? Effect.sync(() => {
            entries.push(entry);
            active = true;
            tell();
          })
        : Effect.fail(refusal),
    leave: () => {
      leaves += 1;
      if (active) {
        active = false;
        tell();
      }
    },
    active: () => active,
    yourself: () => {
      reads += 1;
      return typeof own === "string" ? Result.fail(own) : Result.succeed(own);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reask: (key) => {
      reasks.push(key);
    },
    owns: (key) => minted.has(key),
  };
  return {
    seam,
    entries,
    reasks,
    leaves: () => leaves,
    reads: () => reads,
    endByPage: () => {
      active = false;
      tell();
    },
    refuse: (reason) => {
      refusal = reason;
    },
    mint: (key) => {
      minted.add(key);
    },
  };
};
