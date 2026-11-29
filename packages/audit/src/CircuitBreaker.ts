/**
 * A half-open circuit breaker that admits, guards and settles one store call at a
 * time, protecting one kind of audit store call (the trail's write, or staging's
 * stage or commit) from a caller's store being down.
 *
 * The probe protocol is this module's own detail: read status, claim the one
 * half-open probe, re-read on a lost claim, settle the outcome, and release an
 * unsettled claim on every exit path. {@link CircuitBreaker.withPermit} is the
 * single admission entry point, so the claim's lifetime and its release guard
 * share one scope by construction (ARCH-07 C4b: the sink used to scope the
 * guard to the write rather than to the claim, and a probe interrupted during
 * staging held the claim until the age-out).
 *
 * **Fully internal, no port.** Unlike `AuditTrailPort`/`AuditStagingPort`,
 * the breaker has no I/O of its own — it is an Effect-native `Ref`-backed
 * state machine [AuditDecisionSinkLive.ts](./AuditDecisionSinkLive.ts)
 * constructs when its `DecisionSink` `Layer` is built, using
 * `Clock.currentTimeMillis` rather than `Date.now()` (AGENTS.md §6), unlike
 * HexDi's version (`libs/guard/core/src/guard/circuit-breaker.ts`).
 *
 * **No public error type.** HexDi's `createCircuitBreaker` returns a
 * `CircuitOpenError` from a `check()` nothing in its real enforcement path
 * ever calls — a well-formed error type reachable only in principle, never in
 * practice, the exact defect this map exists to avoid repeating. A refusal
 * here is a plain {@link Refused} value, not an error; nothing outside this
 * module ever constructs or inspects a failure from it.
 *
 * **A construction refusal is not a tripped breaker.** `makeCircuitBreaker` fails
 * with `InvalidAuditSinkOption` when `failureThreshold` is not a positive safe
 * integer or `resetTimeoutMs` is not a finite, positive, whole number of
 * milliseconds within the safe integers, so every breaker that exists can open
 * and close (ARCH-92,
 * ADR-QD-158); refusing a write is still the plain {@link Refused} value.
 *
 * The state machine's shape was never HexDi's defect, only its wiring and its
 * `Date.now()` usage were — kept as-is: `closed → open` after
 * `failureThreshold` consecutive failures, `open → half-open` after
 * `resetTimeoutMs`, `half-open → closed` on the next success, `half-open →
 * open` on the next failure. Added since (ticket #38 / H4, narrowed by
 * ticket #47): `half-open → open` also on a probe that never resolves at
 * all. `Effect.exit` around the write folds a typed failure, a defect and an
 * adapter's own self-interruption into a recorded failure. A *caller's*
 * interruption is not folded (the fiber itself is interrupted), so for a probe
 * the release finalizer is the primary path, and for a non-probe write nothing
 * is recorded. `status`'s own age-out check is the last fallback — so none of
 * these can wedge the breaker `HalfOpen` forever.
 *
 * **The age-out is the last fallback, not the probe's deadline.** A half-open
 * window ages out `resetTimeoutMs` after it began, or `resetTimeoutMs` plus the
 * probe bound once its probe is claimed, so a probe that is still running is not
 * abandoned and its success is not dropped, and one that never settles is still
 * released (ADR-QD-158).
 *
 * Package-private: not exported from the barrel or any entry point
 * (ADR-QD-099); this module is assembly-internal.
 */
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Exit from "effect/Exit";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Record from "effect/Record";
import * as Ref from "effect/Ref";
import { checkFailureThreshold, checkResetTimeoutMs } from "./SinkOptionChecks.ts";

export type CircuitBreakerStatus = "Closed" | "Open" | "HalfOpen";

export interface CircuitBreakerOptions {
  /**
   * A positive safe integer of consecutive failures before the breaker opens;
   * anything else is refused with `InvalidAuditSinkOption` when the breaker is built.
   */
  readonly failureThreshold: number;
  /**
   * `Duration.Input`, not a bare `number` — `@qadi/http`'s `DecisionStreamOptions.reauth.interval`
   * is the convention this now matches (issue #107). The field keeps its
   * `Ms`-suffixed name for source compatibility (every existing caller
   * passing a plain millisecond number is still valid `Duration.Input`,
   * unchanged); only the type widened.
   *
   * Finite, positive and a whole number of milliseconds, at most
   * `Number.MAX_SAFE_INTEGER`; anything else is refused with
   * `InvalidAuditSinkOption` when the breaker is built. A plain number is
   * tested for being whole; a string or `Duration` is read to the nanosecond,
   * as `Duration` keeps it, and must come to whole milliseconds.
   */
  readonly resetTimeoutMs: Duration.Input;
  /**
   * How long a half-open probe can run before its permit's `attempt` settles.
   *
   * The caller that makes the store calls states it (the sink, from its deadline
   * and the calls a probe makes), so the breaker holds no opinion of its own. A
   * claimed half-open window is kept this much longer than an unclaimed one, so a
   * probe that is still running is not abandoned at `resetTimeoutMs` and its
   * success is not dropped (ADR-QD-158).
   *
   * Resolved once, rounded up to whole milliseconds and capped at
   * `Number.MAX_SAFE_INTEGER`; `Duration.infinity` (no bound) gives a claimed
   * window one more `resetTimeoutMs`. The sink passes its checked `storeCallTimeout`,
   * because each permit covers one store call (ADR-QD-219); a breaker built directly
   * in a test passes `Duration.zero`. It is not checked, because only that checked
   * deadline (a positive duration or `Duration.infinity`) or a test's `Duration.zero`
   * reaches it.
   */
  readonly probeBound: Duration.Duration;
  /**
   * The frequency this breaker announces each status it moves to.
   *
   * The sink builds one breaker per kind of store call (the trail write, the stage, the
   * commit), each told its own metric so a dashboard tells them apart; the metric is declared once at module scope and passed in, so a breaker
   * declares nothing of its own (ADR-QD-123, ADR-QD-219).
   */
  readonly transitions: Metric.Frequency;
}

/** No write this time: the breaker is Open, or another caller holds this half-open window's probe. */
export class Refused extends Data.TaggedClass("Refused")<Record<never, never>> {}

/**
 * A write may be attempted; `probe` is true when it is this half-open window's
 * one trial write.
 *
 * `attempt` runs the write under `Effect.exit` and records its outcome on the
 * breaker, but only the first time it is called for this permit; later calls
 * run the write and return its `Exit` without recording.
 */
export class Admitted extends Data.TaggedClass("Admitted")<{
  readonly probe: boolean;
  /** The window this permit was admitted under; opaque to callers, used by the release guard. */
  readonly generation: number;
  readonly attempt: <A, E, R>(
    write: Effect.Effect<A, E, R>,
  ) => Effect.Effect<Exit.Exit<A, E>, never, R>;
}> {}

export type Permit = Refused | Admitted;

export interface CircuitBreaker {
  /**
   * Current status, transitioning `Open` to `HalfOpen` as a side effect of
   * the read once `resetTimeoutMs` has elapsed, and reopening a half-open window
   * at its limit (see the module header) — that transition only ever
   * matters at the moment something is about to ask "should I attempt a
   * write", so there is no separate ambient timer to keep in sync.
   */
  readonly status: Effect.Effect<CircuitBreakerStatus>;
  /**
   * Admits, guards and settles one write: runs `use` with a {@link Permit}.
   *
   * **One probe per window.** A half-open breaker admits exactly one
   * concurrent probe write; every other caller racing it gets {@link Refused}
   * and must behave as though the breaker were still `Open`. Without this,
   * `Qadi.ts`'s `filter`/`filterStream` fan-out would let a recovering store
   * receive the whole fan-out the instant `resetTimeoutMs` elapses, not the
   * one trial write half-open's own name promises. A claim made at or past the
   * unclaimed window's `resetTimeoutMs` reopens the window and is lost, so that
   * caller is refused too.
   *
   * **A lost claim has two causes** a single `Refused` fallback would
   * conflate (ticket #46): another caller holds this window's slot (still
   * `HalfOpen`), or the breaker moved on while this call was in flight, most
   * notably the prober's write just succeeded and closed it. Admission re-reads
   * `status` after a lost claim: `Closed` means this call may write normally;
   * anything else is {@link Refused}.
   *
   * **Release on every exit.** The claim is acquired uninterruptibly and
   * released when `use` exits unsuccessfully, wherever in `use` that happens —
   * staging included (ticket #38 / H4, ARCH-07 C4b). The release reopens the
   * breaker exactly as a failed probe would, and is a no-op once `attempt` has
   * settled the window, so a finalizer after a normal completion cannot
   * double-transition the state or restart the reset-timeout window. A `use`
   * that succeeds without calling `attempt` on a probe permit leaves the claim
   * to `status`'s age-out, `resetTimeoutMs` plus the probe bound after the
   * window began.
   *
   * `attempt` records only its first outcome per permit, and only toward the
   * window that admitted it: a write admitted before a trip and settling after
   * it (or after a later half-open window began) is not evidence about the
   * store since, so the breaker ignores its outcome. The caller still sees the
   * write's `Exit` and meters it.
   */
  readonly withPermit: <A, E, R>(
    use: (permit: Permit) => Effect.Effect<A, E, R>,
  ) => Effect.Effect<A, E, R>;
}

/**
 * The breaker's state, one variant per status so each field exists only where
 * it means something. `Open`'s `openedAt` and `HalfOpen`'s `halfOpenAt` give
 * `status`'s reset and age-out checks a moment to measure from.
 *
 * Every variant carries a `generation`, incremented on each change of status. A
 * permit captures the generation it was admitted under, and its outcome counts
 * only while that generation is current (see {@link CircuitBreaker.withPermit}).
 */
export class StateClosed extends Data.TaggedClass("Closed")<{
  readonly generation: number;
  readonly consecutiveFailures: number;
}> {}
export class StateOpen extends Data.TaggedClass("Open")<{
  readonly generation: number;
  readonly openedAt: number;
}> {}
export class StateHalfOpen extends Data.TaggedClass("HalfOpen")<{
  readonly generation: number;
  readonly halfOpenAt: number;
  /** See {@link CircuitBreaker.withPermit}. */
  readonly probeClaimed: boolean;
}> {}
export type State = StateClosed | StateOpen | StateHalfOpen;

/** Every event is one of these five; `Observe` and `Claim` act on the current state and carry nothing. */
export class Observe extends Data.TaggedClass("Observe")<Record<never, never>> {}
/** A permit's write succeeded; counts only while `generation` is the window the permit was admitted under. */
export class Success extends Data.TaggedClass("Success")<{ readonly generation: number }> {}
/** A permit's write failed; counts only while `generation` is the window the permit was admitted under. */
export class Failure extends Data.TaggedClass("Failure")<{ readonly generation: number }> {}
/** A caller asks for the half-open window's one probe. */
export class Claim extends Data.TaggedClass("Claim")<Record<never, never>> {}
/** A probe's claim is given back unsettled; counts only while `generation` is the window that held it. */
export class Release extends Data.TaggedClass("Release")<{ readonly generation: number }> {}
export type Event = Observe | Success | Failure | Claim | Release;

export interface Rules {
  readonly failureThreshold: number;
  readonly resetTimeoutMillis: number;
  /** Whole, non-negative milliseconds a claimed half-open window is kept past `resetTimeoutMillis`. */
  readonly probeBoundMillis: number;
}

export interface Transition {
  readonly next: State;
  /** The status entered, exactly when the status changed; `undefined` otherwise. */
  readonly announced: CircuitBreakerStatus | undefined;
}

/** A status to enter (the generation bumps) or the state that replaces this one (it does not). */
type Move = CircuitBreakerStatus | State;
type Arm = (now: number, rules: Rules) => Move;
type Decide = (state: State, now: number, rules: Rules) => Move;

/**
 * Builds the state a status change enters, keyed by status.
 *
 * A `Record<CircuitBreakerStatus, …>`, the closed-record idiom of
 * {@link CIRCUIT_BREAKER_STATUSES_BY_STATUS}: a fourth status without an entry is
 * TS2741 rather than a state `step` cannot build.
 */
const ENTER: Record<CircuitBreakerStatus, (generation: number, now: number) => State> = {
  Closed: (generation) => new StateClosed({ generation, consecutiveFailures: 0 }),
  HalfOpen: (generation, now) =>
    new StateHalfOpen({ generation, halfOpenAt: now, probeClaimed: false }),
  Open: (generation, now) => new StateOpen({ generation, openedAt: now }),
};

// Defense in depth alongside the release finalizer (ticket #38 / H4): a
// half-open window ages out `resetTimeoutMillis` after it began, or
// `resetTimeoutMillis + probeBoundMillis` once its probe is claimed, and is
// reopened on the next read. A probe that is still running is never abandoned,
// and one that never settles is still released rather than left to wedge forever.
const observeState: (state: State) => Arm = Match.type<State>().pipe(
  Match.tagsExhaustive({
    Closed: (closed): Arm => () => closed,
    HalfOpen: (halfOpen): Arm => (now, rules) =>
      now - halfOpen.halfOpenAt <
      rules.resetTimeoutMillis + (halfOpen.probeClaimed ? rules.probeBoundMillis : 0)
        ? halfOpen
        : "Open",
    Open: (open): Arm => (now, rules) =>
      now - open.openedAt < rules.resetTimeoutMillis ? open : "HalfOpen",
  }),
);

const successState: (state: State) => Move = Match.type<State>().pipe(
  Match.tagsExhaustive({
    Closed: (closed): Move =>
      closed.consecutiveFailures === 0
        ? closed
        : new StateClosed({ generation: closed.generation, consecutiveFailures: 0 }),
    HalfOpen: (): Move => "Closed",
    Open: (open): Move => open,
  }),
);

// A no-op while `Open`: a write admitted before the trip and settling after it
// is not evidence about the store since (ARCH-07 C5, D-07-c).
const failureState: (state: State) => (rules: Rules) => Move = Match.type<State>().pipe(
  Match.tagsExhaustive({
    Open: (open): ((rules: Rules) => Move) => () => open,
    HalfOpen: (): ((rules: Rules) => Move) => () => "Open",
    Closed: (closed): ((rules: Rules) => Move) => (rules) => {
      const consecutiveFailures = closed.consecutiveFailures + 1;
      return consecutiveFailures >= rules.failureThreshold
        ? "Open"
        : new StateClosed({ generation: closed.generation, consecutiveFailures });
    },
  }),
);

// An unclaimed window is claimed in place only while it is inside its own
// `resetTimeoutMillis`; at or past that limit the claim reopens the window and is
// lost (ADR-QD-158), so a late claim cannot start a probe the age-out would
// already have released.
const claimState: (state: State) => Arm = Match.type<State>().pipe(
  Match.tagsExhaustive({
    Closed: (closed): Arm => () => closed,
    Open: (open): Arm => () => open,
    HalfOpen: (halfOpen): Arm => (now, rules) =>
      halfOpen.probeClaimed
        ? halfOpen
        : now - halfOpen.halfOpenAt < rules.resetTimeoutMillis
          ? new StateHalfOpen({
              generation: halfOpen.generation,
              halfOpenAt: halfOpen.halfOpenAt,
              probeClaimed: true,
            })
          : "Open",
  }),
);

const releaseState: (state: State) => Move = Match.type<State>().pipe(
  Match.tagsExhaustive({
    Closed: (closed): Move => closed,
    Open: (open): Move => open,
    HalfOpen: (halfOpen): Move => (halfOpen.probeClaimed ? "Open" : halfOpen),
  }),
);

const decide: (event: Event) => Decide = Match.type<Event>().pipe(
  Match.tagsExhaustive({
    Observe: (): Decide => (state, now, rules) => observeState(state)(now, rules),
    Success: (): Decide => (state) => successState(state),
    Failure: (): Decide => (state, _now, rules) => failureState(state)(rules),
    Claim: (): Decide => (state, now, rules) => claimState(state)(now, rules),
    Release: (): Decide => (state) => releaseState(state),
  }),
);

/** The generation an event was admitted under; `undefined` for an event that acts on the current state. */
const admittedUnder: (event: Event) => number | undefined = Match.type<Event>().pipe(
  Match.tagsExhaustive({
    Observe: () => undefined,
    Claim: () => undefined,
    Success: (e) => e.generation,
    Failure: (e) => e.generation,
    Release: (e) => e.generation,
  }),
);

/**
 * One event's effect on the breaker: the next state, and the status it announces when that changed.
 *
 * Before ARCH-92 five `Ref.modify` bodies each restated the stale-generation
 * check, the generation bump, the state rebuild and the announcement. Here the
 * stale check is {@link admittedUnder}, the bump is written once, through
 * {@link ENTER}, so a status change and its announcement cannot disagree
 * (ADR-QD-158). An event that changes nothing answers the state it was given,
 * reference-equal. `step` never reads the clock: `now` is an argument.
 */
export const step =
  (rules: Rules) =>
  (state: State, event: Event, now: number): Transition => {
    const admitted = admittedUnder(event);
    if (admitted !== undefined && admitted !== state.generation) {
      return { next: state, announced: undefined };
    }
    const move = decide(event)(state, now, rules);
    return typeof move === "string"
      ? { next: ENTER[move](state.generation + 1, now), announced: move }
      : { next: move, announced: undefined };
  };

/**
 * The bound a claimed half-open window is kept past `resetTimeoutMillis`, in whole milliseconds.
 *
 * A sub-millisecond bound rounds up so it never shortens the window, and the
 * answer is capped at `Number.MAX_SAFE_INTEGER`, so it is always a safe integer
 * and no `Infinity` reaches a sum of limits. That sum of two such terms may pass
 * the safe integers, which is harmless: it is only compared with an elapsed time.
 * A non-finite bound answers one more cooldown: a probe with no deadline cannot be
 * told from a hung one, and a hung probe must still be released (ADR-QD-158).
 */
export const probeBoundMillisOf = (bound: Duration.Duration, resetTimeoutMillis: number): number =>
  Duration.isFinite(bound)
    ? Math.min(Math.ceil(Duration.toMillis(bound)), Number.MAX_SAFE_INTEGER)
    : resetTimeoutMillis;

/** What one event did, as `run` answers it: the state it found and the state it left. */
interface Moved {
  readonly before: State;
  readonly next: State;
}

/**
 * Every `CircuitBreakerStatus` — {@link trailBreakerTransitionsTotal}'s,
 * {@link stageBreakerTransitionsTotal}'s and {@link commitBreakerTransitionsTotal}'s
 * closed domain.
 *
 * A `Record<CircuitBreakerStatus, true>` rather than an array literal, the
 * `EvaluationMetrics.ts` `*_BY_TAG` idiom: TypeScript requires every key
 * of the type to be present (TS2741 otherwise), so a fourth status added to
 * the state machine without a matching entry here is a compile error rather
 * than a word silently missing from this metric's snapshot.
 */
const CIRCUIT_BREAKER_STATUSES_BY_STATUS: Record<CircuitBreakerStatus, true> = {
  Closed: true,
  HalfOpen: true,
  Open: true,
};

const CIRCUIT_BREAKER_STATUSES: ReadonlyArray<CircuitBreakerStatus> = Record.keys(
  CIRCUIT_BREAKER_STATUSES_BY_STATUS,
);

/**
 * Circuit breaker state transitions, by the state transitioned to.
 *
 * This is the trail breaker's; the stage and commit breakers report to their own.
 *
 * **A tagged frequency, not a `0 = Closed, 1 = HalfOpen, 2 = Open` gauge**
 * (issue #107). The gauge encoded state as a number a reader could only
 * decode against this file's own comment — exactly the "unregistered word"
 * problem `preregisteredWords` exists to close, just for a metric whose
 * words were digits instead of names. This also retires the hand-rolled
 * `Metric.withAttributes`-per-status dispatch table the counter version
 * needed (`transitionsToOpen`/`transitionsToHalfOpen`/`transitionsToClosed`,
 * looked up through a `Record<CircuitBreakerStatus, Metric.Counter<number>>`)
 * — a `Metric.frequency` already *is* "count occurrences, by name," which is
 * what that table was building by hand.
 *
 * **What this trades away, deliberately.** A gauge is queryable for its
 * *current* value; a frequency's `occurrences` are cumulative counts with no
 * per-word timestamp, so "which state is the breaker in right now" is no
 * longer answerable from this metric alone the way `qadi_audit_circuit_breaker_state
 * == 2` could answer it before. `CircuitBreaker.status` is the channel for
 * that question — a live, in-process `Effect.Effect<CircuitBreakerStatus>`
 * this metric was never the only way to reach — and `AuditDecisionSinkLive.ts`
 * already reads it directly rather than through the metrics registry. What
 * this metric answers, and what a gauge snapshot alone could not without a
 * second time series to diff against, is churn: how many times has this
 * breaker gone `Open`, not just whether it is `Open` at this instant.
 */
export const trailBreakerTransitionsTotal = Metric.frequency("qadi_audit_circuit_breaker_transitions_total", {
  description: "Circuit breaker state transitions, by the state transitioned to.",
  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
});

/**
 * The stage breaker's state transitions, by the state transitioned to.
 *
 * A declaration of its own rather than a label on {@link trailBreakerTransitionsTotal}, so a
 * dashboard reading the trail's series keeps reading it unchanged. Re-declaring the trail's
 * id with another description would read zero, because the registry keys on the
 * description (ADR-QD-219).
 */
export const stageBreakerTransitionsTotal = Metric.frequency("qadi_audit_stage_circuit_breaker_transitions_total", {
  description: "Stage circuit breaker state transitions, by the state transitioned to.",
  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
});

/**
 * The commit breaker's state transitions, by the state transitioned to.
 *
 * A declaration of its own for the reason {@link stageBreakerTransitionsTotal} is one: a
 * dashboard tells the three breakers apart by series (ADR-QD-219).
 */
export const commitBreakerTransitionsTotal = Metric.frequency("qadi_audit_commit_circuit_breaker_transitions_total", {
  description: "Commit circuit breaker state transitions, by the state transitioned to.",
  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
});

/**
 * Emits the transition-frequency update for a status this call actually
 * caused — never called for a `Ref.modify` that left status unchanged, so
 * reading `status` while already half-open does not re-count a transition
 * that happened on an earlier call. It updates the metric the breaker was
 * given, and no other.
 */
const announceTransition = (
  transitions: Metric.Frequency,
  to: CircuitBreakerStatus,
): Effect.Effect<void> => Metric.update(transitions, to);

export const makeCircuitBreaker = Effect.fn("qadi.audit.makeCircuitBreaker")(function* (
  options: CircuitBreakerOptions,
) {
  const failureThreshold = yield* checkFailureThreshold(options.failureThreshold);

  // Decoded and checked once, here, rather than in every transition: `status` runs
  // on every `record()` call, and `step` is not the place to re-decode a
  // caller-supplied `Duration.Input` on each read.
  const resetTimeoutMillis = yield* checkResetTimeoutMs(options.resetTimeoutMs);

  const ref = yield* Ref.make<State>(new StateClosed({ generation: 0, consecutiveFailures: 0 }));

  const probeBoundMillis = probeBoundMillisOf(options.probeBound, resetTimeoutMillis);

  const transition = step({ failureThreshold, resetTimeoutMillis, probeBoundMillis });

  /**
   * Applies one event to `ref` through `step`: every event reads and writes `ref`
   * through a single `Ref.modify` call rather than a separate `Ref.get` followed
   * by a later `Ref.set` — the two-step form lets two fibers both read the same
   * stale state before either writes back, losing an update or double-counting a
   * transition under concurrent `record()` calls (`Qadi.ts`'s `filter`/
   * `filterStream` evaluate items concurrently, so this is a real, not
   * hypothetical, caller shape). `Ref.modify` performs the read-compute-write
   * as one atomic step, which is what actually closes the race rather than
   * just narrowing its window (INV-QD-052).
   */
  const run = (event: Event): Effect.Effect<Moved> =>
    Effect.gen(function* () {
      const now = yield* Clock.currentTimeMillis;
      const [moved, announced] = yield* Ref.modify(
        ref,
        (before): readonly [readonly [Moved, CircuitBreakerStatus | undefined], State] => {
          const { next, announced } = transition(before, event, now);
          return [[{ before, next }, announced], next];
        },
      );
      if (announced !== undefined) yield* announceTransition(options.transitions, announced);
      return moved;
    });

  type Observed = readonly [CircuitBreakerStatus, number];
  const observe: Effect.Effect<Observed> = run(new Observe()).pipe(
    Effect.map(({ next }): Observed => [next._tag, next.generation]),
  );

  const status: Effect.Effect<CircuitBreakerStatus> = Effect.map(observe, ([current]) => current);

  // Each outcome applies only while `generation` is still the one its permit
  // was admitted under (D-07-d); otherwise it is left unchanged.
  const recordSuccess = (generation: number): Effect.Effect<void> =>
    run(new Success({ generation })).pipe(Effect.asVoid);

  const recordFailure = (generation: number): Effect.Effect<void> =>
    run(new Failure({ generation })).pipe(Effect.asVoid);

  // The claim is one step: the check and the claim are one atomic `Ref.modify`, so
  // two concurrent callers cannot both believe they hold the one probe slot. Won
  // only when the state changed and the window it left was half-open; answers the
  // window's generation then. A claim that found the window aged out reopened it,
  // and is lost.
  //
  // `admit` observes and claims in two separate reads of the clock, and the claim
  // applies the unclaimed age-out against its own read. When the clock passes
  // `halfOpenAt + resetTimeoutMillis` between the two, the claim is lost, `admit`
  // answers `Refused`, and the next `record` finds a fresh window. Only a
  // `resetTimeoutMs` of a few milliseconds, within one scheduler tick of the gap
  // between the reads, makes that likely.
  const claimProbe: Effect.Effect<number | undefined> = run(new Claim()).pipe(
    Effect.map(({ before, next }): number | undefined =>
      next._tag === "HalfOpen" && !Equal.equals(before, next) ? next.generation : undefined,
    ),
  );

  // Guarded so a finalizer that runs after the probe already settled has
  // nothing left to undo: a genuinely new half-open window is only ever
  // reachable after `recordSuccess`/`recordFailure` has already moved on, and
  // `step`'s generation check means this call cannot steal a *different*
  // window's claim.
  const releaseProbe = (generation: number): Effect.Effect<void> =>
    run(new Release({ generation })).pipe(Effect.asVoid);

  const admit = Effect.gen(function* (): Effect.fn.Return<Permit> {
    const [initialStatus, initialGeneration] = yield* observe;
    const claimed = initialStatus === "HalfOpen" ? yield* claimProbe : undefined;
    // The claim was lost: re-read to tell "still half-open under another
    // caller's probe" apart from "the breaker moved on" (ticket #46).
    const [resolved, resolvedGeneration]: Observed =
      initialStatus === "HalfOpen" && claimed === undefined
        ? yield* observe
        : [initialStatus, initialGeneration];
    const probe = claimed !== undefined;
    if (!probe && resolved !== "Closed") return new Refused();
    const generation = claimed ?? resolvedGeneration;
    const settled = yield* Ref.make(false);
    const attempt = <A, E, R>(write: Effect.Effect<A, E, R>) =>
      Effect.gen(function* () {
        const exit = yield* Effect.exit(write);
        const alreadySettled = yield* Ref.getAndSet(settled, true);
        if (!alreadySettled) {
          yield* Exit.isSuccess(exit) ? recordSuccess(generation) : recordFailure(generation);
        }
        return exit;
      });
    return new Admitted({ probe, generation, attempt });
  });

  const withPermit = Effect.fn("qadi.audit.circuitBreaker.withPermit")(function* <A, E, R>(
    use: (permit: Permit) => Effect.Effect<A, E, R>,
  ) {
    return yield* Effect.acquireUseRelease(
      admit,
      (permit) =>
        Effect.annotateCurrentSpan({
          "qadi.audit.permit": permit._tag,
          "qadi.audit.probe": permit._tag === "Admitted" && permit.probe,
        }).pipe(Effect.andThen(use(permit))),
      (permit, exit) =>
        permit._tag === "Admitted" && permit.probe && Exit.isFailure(exit)
          ? releaseProbe(permit.generation)
          : Effect.void,
    );
  });

  return { status, withPermit } satisfies CircuitBreaker;
});
