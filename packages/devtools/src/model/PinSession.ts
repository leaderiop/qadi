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
 * **A write by another tab is adopted, never written over**: the store says when the page's value changed under it
 * (`PinStorage.changed`), and the session then reads the store again and takes what it answers (`adopt`). A list it
 * decodes replaces the session's, each pin the session already held, unchanged, keeping its badge; a value this
 * build cannot read (a newer build's) leaves the list as it is and stops writing, as at the mount.
 *
 * `makePinSession` and `PinDeps` are package-private (ADR-QD-099); the dock model builds the session. `runPins` is the one name
 * of this module a host with no dock reads: every pin run once through the same run, badge, assertion and tally (ADR-QD-249).
 */
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as FiberSet from "effect/FiberSet";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import { Policy, policyHashOf } from "@qadi/core";
import type { Decision, EvaluationOutcome, Trace } from "@qadi/core";
import { declaredNameOf, policyNamed, type PolicySighting } from "./Catalogue.ts";
import type { ExplorerSnapshot } from "./ExplorerSession.ts";
import { callAll, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { PIN_TEXT_BOUND, PinBadge, PinCommandResult, PinOrigin, PinStorageRead, PinUnresolvedReason, encodeStoredPins, makePin } from "./Pins.ts";
import type {
  Pin,
  PinAssertion,
  PinExpectation,
  PinParts,
  PinStorage,
  PinStorageMode,
  PinTally,
} from "./Pins.ts";
import { replayInput } from "./Replay.ts";
import { replaySeed } from "./ReplaySeed.ts";
import type { PolicyChoice } from "./SeededChoice.ts";
import { simulate } from "./Simulation.ts";
import type { SimulationSession } from "./SimulationSession.ts";
import { fixtures } from "./SimulationSource.ts";
import { makeStatedRun } from "./StatedRun.ts";
import type { RunLive } from "./StatedRun.ts";
import type { TimelineDecision, TimelineEntry } from "./Timeline.ts";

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
  /**
   * The policy the pin last ran against and the trace that run decided with, absent while it has no decided run
   * (never run, pending after an edit, failed or unresolved). The coverage's `Pins` reading counts these, so a
   * trace is never read against a policy it was not made from. The draft's run never sets them.
   */
  readonly lastPolicy?: Policy;
  readonly lastTrace?: Trace;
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
  /** The pin the Simulator is editing, from `open` until `updateFromSimulator` or another `open`; absent while none is. */
  readonly editing?: { readonly id: number; readonly label: string };
}

/** The commands over the list; the store is read through `subscribe` and `getSnapshot`. */
export interface PinSession extends ReadableStore<PinsSnapshot> {
  /**
   * Makes a pin from a question; refused, with nothing dropped, at the bound, for a value JSON cannot
   * carry or when the list would encode longer than `PIN_TEXT_BOUND`, so the writer never stores what
   * `decodeStoredPins` would refuse (INV-QD-490).
   */
  readonly pin: (parts: PinParts) => PinCommandResult;
  /**
   * Pins the Simulator's current question, origin `Simulator`, `capturedFrom` when its source is `Live` or
   * `Snapshot`. `undefined` while the Simulator holds no policy.
   */
  readonly pinSimulator: () => PinCommandResult | undefined;
  /**
   * Pins a logged row's replay, origin `Decision`. `undefined` for a row that carries no policy to replay. The pin
   * exists at once with the replay's input and its `unseeded` list; when the record's seed then reproduces the
   * record, the same pin takes the seeded input, with no `unseeded`, and is run again like any edited pin.
   */
  readonly pinEntry: (entry: TimelineEntry) => PinCommandResult | undefined;
  /** Pins a gate's linked decision the way `pinEntry` does, origin `Lens`. `undefined` for a row with no policy. */
  readonly pinGate: (entry: TimelineEntry, decisionId: string) => PinCommandResult | undefined;
  /**
   * Puts the pin's policy, its input and the `Fixtures` source into the Simulator and marks the pin as the one
   * being edited. `false` for an id the list does not hold or a pin with no policy to put there.
   */
  readonly open: (id: number) => boolean;
  /**
   * Writes the Simulator's current question back into the edited pin and ends the edit. `undefined` while no
   * pin is being edited or the Simulator holds no policy; a refused write leaves the edit as it was.
   */
  readonly updateFromSimulator: () => PinCommandResult | undefined;
  /**
   * Writes an edited question back to a pin, which keeps its label, origin and expectation. `undefined` for
   * an id the list does not hold.
   */
  readonly update: (id: number, parts: PinParts) => PinCommandResult | undefined;
  readonly unpin: (id: number) => void;
  /** `undefined` when nothing changed: an unknown id or the expectation the pin already has. */
  readonly expect: (id: number, expectation: PinExpectation | undefined) => PinCommandResult | undefined;
  /** A blank label is refused. `undefined` when nothing changed. */
  readonly rename: (id: number, label: string) => PinCommandResult | undefined;
  /** Deletes the stored value, the one command that writes over a refused store. */
  readonly clearStored: () => void;
}

/**
 * What the session reads: where the pins live, the sightings (a move of which is the cue to read the catalogue
 * again, since the rail is built from it), and the explorer.
 */
export interface PinDeps {
  readonly storage: PinStorage;
  readonly sightings: ReadableStore<ReadonlyArray<PolicySighting>>;
  readonly explorer: ReadableStore<ExplorerSnapshot>;
  /** The Simulator a pin is made from and opened in: its question in, and a pin's question out. */
  readonly simulation: Pick<SimulationSession, "getSnapshot" | "choosePolicy" | "edit" | "chooseSource">;
  /**
   * The policies the host's catalogue declares, by name. A policy one of them names is pinned by that name, so
   * it follows the name's newest revision; any other is held whole. A named pin resolves through this and nothing
   * else (`policyNamed`, the resolution its export takes), so its badge and its export cannot disagree; absent,
   * every pin holds its body and a named one reads `UnknownName`.
   */
  readonly declared?: () => Readonly<Record<string, Policy>> | undefined;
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

/** What a pin's last decided run ran against and decided with. */
interface LastRun {
  readonly policy: Policy;
  readonly trace: Trace;
}

/** One pin with its badge; replaced, never mutated, so a row cached against it stays right. */
interface Slot {
  readonly pin: Pin;
  readonly want: Want;
  readonly badge: PinBadge;
  /** The run `badge` was read from, when it decided; a pin re-keyed or not yet run has none. */
  readonly last?: LastRun;
  /** Whether the badge was measured under `want`; an unresolved pin is done, a pending one is not. */
  readonly done: boolean;
  readonly draft: DraftPart | undefined;
}

/** One run to make, named by the pin and the key to measure it under. */
interface Job {
  readonly kind: "current" | "draft";
  readonly want: RunKey;
}

interface Now {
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

/** The length of the text these pins are stored as. A list that cannot be encoded is not stored, so it counts for nothing. */
export const storedLength = (pins: ReadonlyArray<Pin>): number =>
  Result.match(Result.try({ try: () => encodeStoredPins(pins).length, catch: () => undefined }), {
    onFailure: () => 0,
    onSuccess: (length) => length,
  });

/**
 * Pins kept in memory for the model's life, the storage a model built without one gets: nothing is read
 * at the start, and what is written or held is read back through `held`.
 */
export const memoryPinStorage = (): PinStorage => {
  let kept: ReadonlyArray<Pin> = [];
  return {
    mode: "Tab",
    read: () => PinStorageRead.Empty(),
    // Nothing else writes memory this model owns.
    changed: () => () => {},
    write: (pins) => {
      kept = pins;
      return PinStorageRead.Stored({ pins });
    },
    hold: (pins) => {
      kept = pins;
    },
    held: () => kept,
    clear: () => {
      kept = [];
      return PinStorageRead.Empty();
    },
  };
};

/** The policy the Simulator would run, or nothing while it holds none. */
const choicePolicy: (choice: PolicyChoice) => Policy | undefined = Match.type<PolicyChoice>().pipe(
  Match.tagsExhaustive({
    Empty: () => undefined,
    Listed: ({ value }) => value.policy,
    Evicted: ({ value }) => value.policy,
    Seeded: ({ policy }) => policy,
  }),
);

/**
 * Whether a held body still reads as a policy; a body too deep to check is not one.
 *
 * A pin the session makes, or reads through the island's storage, has passed the policy codec already. The
 * `PinStorage` seam is typed `Pin` and not decoded, so a host's own storage can hand in a body that is no
 * policy: this is the check at that seam, and `PinSession.test.ts` ("what a pin cannot run") reaches it there.
 */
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

const bodies = new WeakMap<Policy, boolean>();

/** Whether a held body reads as a policy, remembered per body: the answer is a function of the body alone. */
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

/** What the pin runs against: the policy `declared` names it by, else its held body, or why it cannot run. */
const wantOf = (pin: Pin, declared: Readonly<Record<string, Policy>> | undefined): Want => {
  const { policy } = pin;
  if (policy._tag === "Inline") return runnable(pin, policy.policy);
  const found = policyNamed(declared, policy.name);
  return found === undefined
    ? { _tag: "Unresolved", reason: PinUnresolvedReason.UnknownName({ name: policy.name }) }
    : runnable(pin, found);
};

/**
 * Every pin run once, in the list's order, and what each made of its expectation: the pins model with no session behind it.
 *
 * A host with no dock (the CLI's MCP server, ADR-QD-249) runs a pins file by this call. A pin resolves through
 * `wantOf` as the session's does and runs through `runPin` under fixtures and the deterministic clock (INV-QD-491), so its
 * badge and its assertion are the ones the dock shows, and the tally is the session's `tallyOf` over the same rows. Nothing is
 * stored, nothing is drafted and no row carries the trace of its run; `declared` is the catalogue's policies by name, and without
 * it a named pin is unresolved. A run that ends on a defect marks that pin `Failed { error: "Defect" }` and the others still run,
 * as the session does, so the call never dies on one pin.
 */
export const runPins = Effect.fn("qadi.devtools.pins.runAll")(function* (
  pins: ReadonlyArray<Pin>,
  declared?: Readonly<Record<string, Policy>> | undefined,
): Effect.fn.Return<Pick<PinsSnapshot, "rows" | "tally">> {
  const rows = yield* Effect.forEach(pins, (pin): Effect.Effect<PinRow> => {
    const want = wantOf(pin, declared);
    return want._tag === "Unresolved"
      ? Effect.succeed({ pin, ...partOf(PinBadge.Unresolved({ reason: want.reason }), pin.expectation) })
      : runPin(want.stamp.policy, want.input).pipe(
          Effect.map(badgeOf),
          // The session's rule: a run that ends on a defect marks its pin `Failed` and the rest run; an interrupt is not caught.
          Effect.catchDefect(() => Effect.succeed(PinBadge.Failed({ error: "Defect" }))),
          Effect.map((badge) => ({ pin, ...partOf(badge, pin.expectation) })),
        );
  });
  return { rows, tally: tallyOf(rows) };
});

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makePinSession = Effect.fn("qadi.devtools.makePinSession")(function* (
  deps: PinDeps,
): Effect.fn.Return<PinSession, never, Scope.Scope> {
  let storage = deps.storage.read();
  const started =
    storage._tag === "Stored" ? storage.pins : storage._tag === "Empty" ? [] : deps.storage.held();
  let nextId = started.reduce((top, { id }) => Math.max(top, id), 0) + 1;

  /** What the pin runs against now: the policy the host's catalogue declares under its name, else its held body. */
  const wantFor = (pin: Pin): Want => wantOf(pin, deps.declared?.());

  const freshSlot = (pin: Pin): Slot => {
    const want = wantFor(pin);
    return want._tag === "Unresolved"
      ? { pin, want, badge: PinBadge.Unresolved({ reason: want.reason }), done: true, draft: undefined }
      : { pin, want, badge: PinBadge.Pending(), done: false, draft: undefined };
  };

  /** The slot as it should stand now: re-keyed when what it is measured under moved, kept as it is when not. */
  const refresh = (slot: Slot, now: Now): Slot => {
    const moved = freshSlot(slot.pin);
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

  const slots: Array<Slot> = started.map((pin) => freshSlot(pin));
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
      ...(slot.last === undefined ? {} : { lastPolicy: slot.last.policy, lastTrace: slot.last.trace }),
      ...(slot.draft === undefined ? {} : { draft: partOf(slot.draft.badge, slot.pin.expectation) }),
    };
    rows.set(slot, row);
    return row;
  };

  /** The pin the Simulator is editing; a pin removed meanwhile is no longer found, so the edit ends with it (ids are never reused). */
  let editingId: number | undefined;

  const build = (): PinsSnapshot => {
    const listed = slots.map(rowOf);
    const drafts = listed.flatMap(({ draft }) => (draft === undefined ? [] : [draft]));
    const editing = slots.find(({ pin }) => pin.id === editingId)?.pin;
    return {
      rows: listed,
      tally: tallyOf(listed),
      ...(drafts.length === 0 ? {} : { draftTally: tallyOf(drafts) }),
      storage,
      mode: deps.storage.mode,
      ...(editing === undefined ? {} : { editing: { id: editing.id, label: editing.label } }),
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

  /**
   * Writes a finished run's badge, unless the pin or its key moved while it ran. The slot is the one holding the
   * job's own key (each is a fresh object), never the first with the job's pin id: a list a host handed in with an
   * id twice would otherwise be run again forever.
   */
  const settle = (job: Job, badge: PinBadge, last?: LastRun): void => {
    const index = slots.findIndex((slot) => (job.kind === "current" ? slot.want : slot.draft?.want) === job.want);
    const slot = slots[index];
    if (slot === undefined) return;
    if (job.kind === "current") {
      const { last: _previous, ...rest } = slot;
      slots[index] = { ...rest, badge, done: true, ...(last === undefined ? {} : { last }) };
    } else {
      const draft = slot.draft;
      if (draft === undefined) return;
      slots[index] = { ...slot, draft: { ...draft, badge, done: true } };
    }
    touched = true;
  };

  /** The first run owed, each pin's own before its draft's, in the list's order. */
  const nextJob = (): Job | undefined => {
    for (const slot of slots) {
      if (!slot.done && slot.want._tag === "Run") return { kind: "current", want: slot.want };
      if (slot.draft !== undefined && !slot.draft.done) return { kind: "draft", want: slot.draft.want };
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
            settle(job, badgeOf(outcome), outcome._tag === "Decided" ? { policy: job.want.stamp.policy, trace: outcome.decision.trace } : undefined);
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

  /**
   * Takes what the store now holds after another tab changed it. A pin that came back byte-for-byte as the session
   * held it is the same slot, so it keeps its badge and is not run again; an unreadable or unavailable value changes
   * the stored state and nothing else, so the list stays what it was and is held, never written over.
   */
  const adopt = (): void => {
    storage = deps.storage.read();
    const next = storage._tag === "Stored" ? storage.pins : storage._tag === "Empty" ? [] : undefined;
    if (next !== undefined) {
      const held = new Map(slots.map((slot) => [encodeStoredPins([slot.pin]), slot] as const));
      const adopted = next.map((pin) => {
        const text = encodeStoredPins([pin]);
        const same = held.get(text);
        held.delete(text);
        return same ?? freshSlot(pin);
      });
      slots.splice(0, slots.length, ...adopted);
      nextId = Math.max(nextId, next.reduce((top, { id }) => Math.max(top, id), 0) + 1);
    }
    touched = true;
    reconcile();
  };

  const releases = [deps.sightings.subscribe(reconcile), deps.explorer.subscribe(reconcile), deps.storage.changed(adopt)];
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

  /** `TooLong` when these pins would be stored as more text than `decodeStoredPins` reads, else nothing. */
  const refusedLength = (pins: ReadonlyArray<Pin>): PinCommandResult | undefined =>
    storedLength(pins) > PIN_TEXT_BOUND ? PinCommandResult.TooLong({ bound: PIN_TEXT_BOUND }) : undefined;

  const replace = (id: number, change: (pin: Pin) => Pin | undefined): PinCommandResult | undefined => {
    const index = slots.findIndex(({ pin }) => pin.id === id);
    const slot = slots[index];
    if (slot === undefined) return undefined;
    const pin = change(slot.pin);
    if (pin === undefined) return undefined;
    const refused = refusedLength(slots.map(({ pin: held }, at) => (at === index ? pin : held)));
    if (refused !== undefined) return refused;
    slots[index] = { ...slot, pin };
    persist();
    reconcile();
    return PinCommandResult.Pinned({ pin });
  };

  const pin = (parts: PinParts): PinCommandResult => {
    const made = makePin(nextId, parts, slots.length);
    if (made._tag !== "Pinned") return made;
    const refused = refusedLength([...slots.map(({ pin: held }) => held), made.pin]);
    if (refused !== undefined) return refused;
    nextId += 1;
    slots.push(freshSlot(made.pin));
    persist();
    reconcile();
    return made;
  };

  const update = (id: number, parts: PinParts): PinCommandResult | undefined => {
    const held = slots.find(({ pin: one }) => one.id === id)?.pin;
    if (held === undefined) return undefined;
    const made = makePin(id, { ...parts, label: held.label, origin: held.origin }, 0);
    return made._tag === "Pinned" ? (replace(id, () => expecting(made.pin, held.expectation)) ?? made) : made;
  };

  /** The name a declared policy has, so a pin made from it follows the name's newest revision. */
  const declaredName = (policy: Policy): string | undefined => declaredNameOf(deps.declared?.(), policy);

  const simulatorParts = (): PinParts | undefined => {
    const now = deps.simulation.getSnapshot();
    const policy = choicePolicy(now.policy);
    return policy === undefined
      ? undefined
      : {
          policy,
          input: now.draft,
          source: now.sourceChoice,
          name: declaredName(policy),
          origin: PinOrigin.Simulator(),
          unseeded: undefined,
        }
  };

  const entryParts = (entry: TimelineEntry, origin: (evaluationId: string) => PinOrigin): PinParts | undefined => {
    const replay = replayInput(entry);
    return replay._tag === "NotReplayable"
      ? undefined
      : {
          policy: replay.policy,
          input: replay.input,
          source: "Fixtures",
          name: declaredName(replay.policy),
          origin: origin(replay.evaluationId),
          unseeded: replay.unseeded.map(({ key }) => key),
        };
  };

  const seeds = yield* FiberSet.make<void>();
  const forkSeed = yield* FiberSet.runtime(seeds)<never>();

  /**
   * Tries the record's seed for a pin just made from it, and moves the pin onto the seeded input when the seed
   * reproduces the record. A pin the viewer edited or removed meanwhile is theirs and is left as it is, and a seed
   * that did not land (a defect, a refused write) leaves the pin on the replay's input.
   */
  const seedPin = (entry: TimelineDecision, made: Pin, parts: PinParts): void => {
    forkSeed(
      replaySeed(entry).pipe(
        Effect.map((seed) => {
          if (seed._tag !== "Calibrated") return;
          if (slots.find(({ pin: held }) => held.id === made.id)?.pin.input !== made.input) return;
          update(made.id, { ...parts, input: seed.input, unseeded: undefined });
        }),
        Effect.catchCause(() => Effect.void),
      ),
    );
  };

  /** Pins a logged row's replay and tries its seed; the command's own answer is the replay's pin. */
  const pinFromEntry = (
    entry: TimelineEntry,
    origin: (evaluationId: string) => PinOrigin,
  ): PinCommandResult | undefined => {
    const parts = entryParts(entry, origin);
    if (parts === undefined) return undefined;
    const made = pin(parts);
    if (made._tag === "Pinned" && entry._tag === "TimelineDecision") seedPin(entry, made.pin, parts);
    return made;
  };

  /** What a pin runs against: its held body, or the policy its name is declared as. */
  const policyOfPin = (held: Pin): Policy | undefined => {
    if (held.policy._tag === "Inline") return bodyReads(held.policy.policy) ? held.policy.policy : undefined;
    return policyNamed(deps.declared?.(), held.policy.name);
  };

  drain();

  return {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    pin,
    pinSimulator: () => {
      const parts = simulatorParts();
      return parts === undefined ? undefined : pin(parts);
    },
    pinEntry: (entry) => pinFromEntry(entry, (evaluationId) => PinOrigin.Decision({ evaluationId })),
    pinGate: (entry, decisionId) => pinFromEntry(entry, () => PinOrigin.Lens({ decisionId })),
    update,
    open: (id) => {
      const held = slots.find(({ pin: one }) => one.id === id)?.pin;
      const policy = held === undefined ? undefined : policyOfPin(held);
      if (held === undefined || policy === undefined) return false;
      deps.simulation.choosePolicy(policy);
      deps.simulation.chooseSource("Fixtures");
      deps.simulation.edit(held.input);
      editingId = id;
      touched = true;
      flush();
      return true;
    },
    updateFromSimulator: () => {
      const id = editingId;
      const parts = simulatorParts();
      if (id === undefined || parts === undefined) return undefined;
      // Ended first, so the one publish `update` makes already reads without it; a refused write restores it.
      editingId = undefined;
      const made = update(id, parts);
      if (made?._tag !== "Pinned") {
        editingId = id;
        touched = true;
        flush();
      }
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
      if (named === "") return undefined;
      return replace(id, (pin) => (pin.label === named ? undefined : { ...pin, label: named }));
    },
    clearStored: () => {
      storage = deps.storage.clear();
      touched = true;
      flush();
    },
  };
});
