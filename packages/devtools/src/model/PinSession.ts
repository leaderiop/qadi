/**
 * The pin session: the store that holds the pins, runs each through `simulate` under fixtures,
 * re-runs only what an edit touches, turns expectations into a tally and shows a draft's verdict
 * beside the current one (ADR-QD-247, BEH-QD-996 to BEH-QD-998).
 *
 * **Every run is `simulate` under `fixtures` with the deterministic clock** (INV-QD-491): a pin
 * carries its own subject and fixture rows, so no host port is reached and, because `simulate`
 * shadows the sink and the cache, no record or cache entry is written (T-125-27, T-125-28). The
 * pins run one at a time, through one `makeStatedRun` the session owns, each in its own span
 * (`runPin`); a badge is written only through the run's guard, so a run the scope
 * has ended writes nothing.
 *
 * **What re-runs a pin, and nothing else** (BEH-QD-996): the pin's own input or expectation changing, the
 * hash `policyHashOf` gives the policy it resolves to differing from the hash it was measured
 * against (its first resolution included), and a held draft over its policy changing. A sightings
 * tick that leaves a policy's hash alone, a rename, a subject switch and hydration run nothing.
 * The loop picks its next pin from the state as it is then, so an edit during a run needs no
 * restart: the result of a pin whose key moved meanwhile is dropped and the pin is picked again.
 *
 * **A draft's base is the policy the explorer showed before the draft** (BEH-QD-998). The explorer's
 * snapshot states the draft and not its base, so the session keeps the last policy shown without
 * one. A pin touches the draft when the policy it resolves to has the base's hash.
 *
 * **A store that failed to decode is never written over** (INV-QD-490): while the stored state is
 * `Unreadable` or `Unavailable` a pin change goes to `storage.hold`, and only `clearStored` reaches
 * the page's value. The list a rebuilt session starts from is then `storage.held()`.
 *
 * `makePinSession` and `PinDeps` are package-private (ADR-QD-099); the dock model builds the session.
 */
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import { Policy, policyHashOf } from "@qadi/core";
import type { Decision, EvaluationOutcome } from "@qadi/core";
import type { PolicySighting } from "./Catalogue.ts";
import type { ExplorerSnapshot } from "./ExplorerSession.ts";
import { callAll, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { PinBadge, PinUnresolvedReason, makePin } from "./Pins.ts";
import type {
  Pin,
  PinAssertion,
  PinCommandResult,
  PinExpectation,
  PinParts,
  PinStorage,
  PinStorageMode,
  PinStorageRead,
  PinTally,
} from "./Pins.ts";
import { simulate } from "./Simulation.ts";
import { fixtures } from "./SimulationSource.ts";
import { makeStatedRun } from "./StatedRun.ts";
import type { RunLive } from "./StatedRun.ts";

/** One part of a row: a badge, and what the pin's expectation makes of it. */
interface PinPart {
  readonly badge: PinBadge;
  readonly assertion?: PinAssertion;
}

/**
 * One pin as the list shows it: the pin, its badge and assertion, and, only while a draft touches
 * the pin, the draft's own badge and assertion beside them.
 */
export interface PinRow extends PinPart {
  readonly pin: Pin;
  readonly draft?: PinPart;
}

/** What the session shows. */
export interface PinsSnapshot {
  /** The pins in the order they were made, newest last. */
  readonly rows: ReadonlyArray<PinRow>;
  readonly tally: PinTally;
  /** The tally of the draft badges; absent while no draft touches a pin. */
  readonly draftTally?: PinTally;
  /** What the store holds now: what it began with, then what each write or clear answered. */
  readonly storage: PinStorageRead;
  readonly mode: PinStorageMode;
}

/** The commands over the list; the store is read through `subscribe` and `getSnapshot`. */
export interface PinSession extends ReadableStore<PinsSnapshot> {
  /** Makes a pin from a question; refused, with nothing dropped, at the bound or for a value JSON cannot carry. */
  readonly pin: (parts: PinParts) => PinCommandResult;
  /**
   * Writes an edited question back to a pin, which keeps its label, origin and expectation. `undefined` for
   * an id the list does not hold.
   */
  readonly update: (id: number, parts: PinParts) => PinCommandResult | undefined;
  readonly unpin: (id: number) => void;
  readonly expect: (id: number, expectation: PinExpectation | undefined) => void;
  /** A blank label is refused. */
  readonly rename: (id: number, label: string) => void;
  /** Deletes the stored value, the one command that writes over a refused store. */
  readonly clearStored: () => void;
}

/** What the session reads: where the pins live, the policies the dock has seen, and the explorer. */
export interface PinDeps {
  readonly storage: PinStorage;
  readonly sightings: ReadableStore<ReadonlyArray<PolicySighting>>;
  readonly explorer: ReadableStore<ExplorerSnapshot>;
}

/** A policy and its hash, `undefined` when it has none (a policy carrying a custom predicate). */
interface Stamp {
  readonly policy: Policy;
  readonly hash: string | undefined;
}

/** What a badge is measured under: the policy, the pin's input and its expectation. */
interface RunKey {
  readonly _tag: "Run";
  readonly stamp: Stamp;
  readonly input: Pin["input"];
  readonly expectation: PinExpectation | undefined;
}

interface NoRun {
  readonly _tag: "Unresolved";
  readonly reason: PinUnresolvedReason;
}

type Want = RunKey | NoRun;

/** A draft's badge for one pin, with the key it was measured under. */
interface DraftPart {
  readonly want: RunKey;
  readonly badge: PinBadge;
  readonly done: boolean;
}

/** One pin with its badge; replaced, never mutated, so a row cached against it stays right. */
interface Slot {
  readonly pin: Pin;
  readonly want: Want;
  readonly badge: PinBadge;
  /** Whether the badge was measured under `want`; an unresolved pin is done, a pending one is not. */
  readonly done: boolean;
  readonly draft: DraftPart | undefined;
}

/** One run to make, named by the pin and the key to measure it under. */
interface Job {
  readonly id: number;
  readonly kind: "current" | "draft";
  readonly want: RunKey;
}

interface Now {
  readonly sightings: ReadonlyArray<PolicySighting>;
  readonly draft: { readonly base: Stamp; readonly stamp: Stamp } | undefined;
}

const stampOf = (policy: Policy): Stamp => ({ policy, hash: Option.getOrUndefined(policyHashOf(policy)) });

/** By hash when both have one; a policy with none is compared by value. */
const sameStamp = (a: Stamp, b: Stamp): boolean =>
  a.hash === undefined || b.hash === undefined ? a.hash === b.hash && Equal.equals(a.policy, b.policy) : a.hash === b.hash;

const sameKey = (a: RunKey, b: RunKey): boolean =>
  a.input === b.input && a.expectation === b.expectation && sameStamp(a.stamp, b.stamp);

const sameWant = (a: Want, b: Want): boolean =>
  a._tag === "Run"
    ? b._tag === "Run" && sameKey(a, b)
    : b._tag === "Unresolved" && Equal.equals(a.reason, b.reason);

const isPolicy = Schema.is(Policy);

/** Whether a held body still reads as a policy; a body too deep to check is not one. */
const readable = (policy: Policy): boolean =>
  Result.match(Result.try({ try: () => isPolicy(policy), catch: () => undefined }), {
    onFailure: () => false,
    onSuccess: (ok) => ok,
  });

/** The one run of a pin: `simulate` under fixtures and the deterministic clock, in its own span. */
const runPin = Effect.fn("qadi.devtools.pins.run")(function* (policy: Policy, input: Pin["input"]) {
  return yield* simulate(policy, input, { source: fixtures, clock: "deterministic" });
});

const decisionBadge: (decision: Decision) => PinBadge = Match.type<Decision>().pipe(
  Match.tagsExhaustive({
    Allow: ({ visibleFields, obligations }) =>
      PinBadge.Allowed({ fields: visibleFields, obligations: obligations.map(({ id }) => id) }),
    Deny: () => PinBadge.Denied(),
  }),
);

/** A failure is its own badge and never a denial (INV-QD-006). */
const badgeOf: (outcome: EvaluationOutcome) => PinBadge = Match.type<EvaluationOutcome>().pipe(
  Match.tagsExhaustive({
    Decided: ({ decision }) => decisionBadge(decision),
    Failed: ({ error }) => PinBadge.Failed({ error: error._tag }),
  }),
);

const passes = (holds: boolean): PinAssertion => (holds ? "Pass" : "Fail");

/** What an expectation makes of a badge; a `Failed` badge is `Fail` for either expectation. */
const assertionOf = (badge: PinBadge, expectation: PinExpectation | undefined): PinAssertion | undefined =>
  expectation === undefined
    ? undefined
    : Match.value(badge).pipe(
        Match.tagsExhaustive({
          Pending: () => undefined,
          Unresolved: () => undefined,
          Allowed: () => passes(expectation === "Allow"),
          Denied: () => passes(expectation === "Deny"),
          Failed: () => passes(false),
        }),
      );

const partOf = (badge: PinBadge, expectation: PinExpectation | undefined): PinPart => {
  const assertion = assertionOf(badge, expectation);
  return assertion === undefined ? { badge } : { badge, assertion };
};

/** Each part once: no verdict yet and not run are counted for what they are, whatever the pin expects. */
const tallyOf = (parts: ReadonlyArray<PinPart>): PinTally => {
  const count = (keep: (part: PinPart) => boolean): number => parts.filter(keep).length;
  const settled = (part: PinPart): boolean => part.badge._tag !== "Pending" && part.badge._tag !== "Unresolved";
  return {
    passed: count((part) => settled(part) && part.assertion === "Pass"),
    failed: count((part) => settled(part) && part.assertion === "Fail"),
    pending: count((part) => part.badge._tag === "Pending"),
    unresolved: count((part) => part.badge._tag === "Unresolved"),
    unasserted: count((part) => settled(part) && part.assertion === undefined),
  };
};

/** The pin with another expectation, or none. */
const expecting = (pin: Pin, expectation: PinExpectation | undefined): Pin => {
  const { expectation: _previous, ...rest } = pin;
  return expectation === undefined ? rest : { ...rest, expectation };
};

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makePinSession = Effect.fn("qadi.devtools.makePinSession")(function* (
  deps: PinDeps,
): Effect.fn.Return<PinSession, never, Scope.Scope> {
  let storage = deps.storage.read();
  const started =
    storage._tag === "Stored" ? storage.pins : storage._tag === "Empty" ? [] : deps.storage.held();
  let nextId = started.reduce((top, { id }) => Math.max(top, id), 0) + 1;

  const bodies = new WeakMap<Policy, boolean>();
  const bodyReads = (policy: Policy): boolean => {
    const known = bodies.get(policy);
    if (known !== undefined) return known;
    const reads = readable(policy);
    bodies.set(policy, reads);
    return reads;
  };

  /** The pin run against `found`, or why it cannot be: a body that no longer reads, or no action. */
  const runnable = (pin: Pin, found: Policy): Want => {
    if (!bodyReads(found)) {
      return { _tag: "Unresolved", reason: PinUnresolvedReason.Undecodable({ detail: "the stored policy no longer reads as a policy" }) };
    }
    if (pin.input.action === undefined) {
      return { _tag: "Unresolved", reason: PinUnresolvedReason.CannotRun({ detail: "the question has no action" }) };
    }
    return { _tag: "Run", stamp: stampOf(found), input: pin.input, expectation: pin.expectation };
  };

  /** What the pin runs against now: a named policy's newest sighting, else its held body. */
  const wantFor = (pin: Pin, sightings: ReadonlyArray<PolicySighting>): Want => {
    const { policy } = pin;
    if (policy._tag === "Inline") return runnable(pin, policy.policy);
    const found = sightings.find(({ label }) => label === policy.name);
    return found === undefined
      ? { _tag: "Unresolved", reason: PinUnresolvedReason.UnknownName({ name: policy.name }) }
      : runnable(pin, found.policy);
  };

  const freshSlot = (pin: Pin, sightings: ReadonlyArray<PolicySighting>): Slot => {
    const want = wantFor(pin, sightings);
    return want._tag === "Unresolved"
      ? { pin, want, badge: PinBadge.Unresolved({ reason: want.reason }), done: true, draft: undefined }
      : { pin, want, badge: PinBadge.Pending(), done: false, draft: undefined };
  };

  /** The slot as it should stand now: re-keyed when what it is measured under moved, kept as it is when not. */
  const refresh = (slot: Slot, now: Now): Slot => {
    const moved = freshSlot(slot.pin, now.sightings);
    const current = sameWant(slot.want, moved.want) ? slot : { ...moved, draft: slot.draft };
    const want = current.want;
    const draftKey: RunKey | undefined =
      now.draft !== undefined && want._tag === "Run" && sameStamp(want.stamp, now.draft.base)
        ? { ...want, stamp: now.draft.stamp }
        : undefined;
    if (draftKey === undefined) return current.draft === undefined ? current : { ...current, draft: undefined };
    if (current.draft !== undefined && sameKey(current.draft.want, draftKey)) return current;
    return { ...current, draft: { want: draftKey, badge: PinBadge.Pending(), done: false } };
  };

  const slots: Array<Slot> = started.map((pin) => freshSlot(pin, deps.sightings.getSnapshot()));
  let touched = false;
  /** The policy the explorer showed before its draft, and the draft's, as the last read left them. */
  let base: Policy | undefined;
  let draftPolicy: Policy | undefined;

  const sync = (): void => {
    const explored = deps.explorer.getSnapshot();
    if (explored._tag !== "Showing") {
      base = undefined;
      draftPolicy = undefined;
    } else if (explored.shown._tag === "Draft") {
      draftPolicy = explored.shown.policy;
    } else {
      base = explored.policy;
      draftPolicy = undefined;
    }
    const now: Now = {
      sightings: deps.sightings.getSnapshot(),
      draft: base !== undefined && draftPolicy !== undefined ? { base: stampOf(base), stamp: stampOf(draftPolicy) } : undefined,
    };
    slots.forEach((slot, index) => {
      const next = refresh(slot, now);
      if (next === slot) return;
      slots[index] = next;
      touched = true;
    });
  };

  const rows = new WeakMap<Slot, PinRow>();
  const rowOf = (slot: Slot): PinRow => {
    const known = rows.get(slot);
    if (known !== undefined) return known;
    const row: PinRow = {
      pin: slot.pin,
      ...partOf(slot.badge, slot.pin.expectation),
      ...(slot.draft === undefined ? {} : { draft: partOf(slot.draft.badge, slot.pin.expectation) }),
    };
    rows.set(slot, row);
    return row;
  };

  const build = (): PinsSnapshot => {
    const listed = slots.map(rowOf);
    const drafts = listed.flatMap(({ draft }) => (draft === undefined ? [] : [draft]));
    return {
      rows: listed,
      tally: tallyOf(listed),
      ...(drafts.length === 0 ? {} : { draftTally: tallyOf(drafts) }),
      storage,
      mode: deps.storage.mode,
    };
  };

  sync();
  touched = false;
  const store = makeExternalStore<PinsSnapshot>(build());
  const flush = (): void => {
    if (!touched) return;
    touched = false;
    store.publish(build());
  };

  let draining = false;
  let running: Job | undefined;

  /** Writes a finished run's badge, unless the pin or its key moved while it ran. */
  const settle = (job: Job, badge: PinBadge): void => {
    const index = slots.findIndex(({ pin }) => pin.id === job.id);
    const slot = slots[index];
    if (slot === undefined) return;
    if (job.kind === "current") {
      if (slot.want !== job.want) return;
      slots[index] = { ...slot, badge, done: true };
    } else {
      const draft = slot.draft;
      if (draft === undefined || draft.want !== job.want) return;
      slots[index] = { ...slot, draft: { ...draft, badge, done: true } };
    }
    touched = true;
  };

  /** The first run owed, each pin's own before its draft's, in the list's order. */
  const nextJob = (): Job | undefined => {
    for (const slot of slots) {
      if (!slot.done && slot.want._tag === "Run") return { id: slot.pin.id, kind: "current", want: slot.want };
      if (slot.draft !== undefined && !slot.draft.done) return { id: slot.pin.id, kind: "draft", want: slot.draft.want };
    }
    return undefined;
  };

  const loop = (live: RunLive): Effect.Effect<void> =>
    Effect.suspend(() => {
      const job = nextJob();
      if (job === undefined) {
        draining = false;
        return Effect.void;
      }
      running = job;
      return runPin(job.want.stamp.policy, job.want.input).pipe(
        Effect.map(
          live.guard((outcome: EvaluationOutcome) => {
            running = undefined;
            settle(job, badgeOf(outcome));
            flush();
          }),
        ),
        Effect.flatMap(() => loop(live)),
      );
    });

  // A run that ends on a defect marks the pin it was running `Failed`, so it is not run again, and goes on.
  const runs = yield* makeStatedRun(() => {
    draining = false;
    const owed = running;
    running = undefined;
    if (owed !== undefined) settle(owed, PinBadge.Failed({ error: "Defect" }));
    try {
      flush();
    } finally {
      drain();
    }
  });

  function drain(): void {
    if (draining || runs.closed() || nextJob() === undefined) return;
    draining = true;
    runs.start({ starting: () => {}, engine: loop });
  }

  /** Publishes what moved, then starts the loop, as `StatedRun` publishes then forks. */
  const reconcile = (): void => {
    sync();
    try {
      flush();
    } finally {
      drain();
    }
  };

  const releases = [deps.sightings.subscribe(reconcile), deps.explorer.subscribe(reconcile)];
  yield* Effect.addFinalizer(() =>
    Effect.sync(() => callAll(releases, "More than one of the pin session's parent releases threw.")),
  );

  /** A pin change goes to the page only while the store can take it; a refused one is held in the mount. */
  const persist = (): void => {
    const pins = slots.map(({ pin }) => pin);
    if (storage._tag === "Empty" || storage._tag === "Stored") storage = deps.storage.write(pins);
    else deps.storage.hold(pins);
    touched = true;
  };

  const replace = (id: number, change: (pin: Pin) => Pin | undefined): void => {
    const index = slots.findIndex(({ pin }) => pin.id === id);
    const slot = slots[index];
    if (slot === undefined) return;
    const pin = change(slot.pin);
    if (pin === undefined) return;
    slots[index] = { ...slot, pin };
    persist();
    reconcile();
  };

  drain();

  return {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    pin: (parts) => {
      const made = makePin(nextId, parts, slots.length);
      if (made._tag !== "Pinned") return made;
      nextId += 1;
      slots.push(freshSlot(made.pin, deps.sightings.getSnapshot()));
      persist();
      reconcile();
      return made;
    },
    update: (id, parts) => {
      const held = slots.find(({ pin }) => pin.id === id)?.pin;
      if (held === undefined) return undefined;
      const made = makePin(id, { ...parts, label: held.label, origin: held.origin }, 0);
      if (made._tag === "Pinned") replace(id, () => expecting(made.pin, held.expectation));
      return made;
    },
    unpin: (id) => {
      const index = slots.findIndex(({ pin }) => pin.id === id);
      if (index === -1) return;
      slots.splice(index, 1);
      persist();
      reconcile();
    },
    expect: (id, expectation) => replace(id, (pin) => (pin.expectation === expectation ? undefined : expecting(pin, expectation))),
    rename: (id, label) => {
      const named = label.trim();
      if (named === "") return;
      replace(id, (pin) => (pin.label === named ? undefined : { ...pin, label: named }));
    },
    clearStored: () => {
      storage = deps.storage.clear();
      touched = true;
      flush();
    },
  };
});
