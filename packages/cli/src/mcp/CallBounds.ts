import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as RateLimiter from "effect/persistence/RateLimiter";
import * as Semaphore from "effect/Semaphore";
import { CALL_CONCURRENCY, CALL_DEADLINE_MILLIS, CALL_RATE_PER_MINUTE } from "../Bounds.ts";
import type { RateLimited, TimedOut } from "./Answers.ts";
import type { ToolName } from "./ToolGrant.ts";

/**
 * What every tool call of one server shares: the rate limiter that counts its calls and the semaphore that caps how many run at
 * once (DVMCP-02, T-127-104).
 *
 * Both are the server's, not a tool's, so a loop alternating between tools meets the same bound as one calling a single tool.
 */
export interface CallBoundsShape {
  readonly limiter: RateLimiter.RateLimiter;
  readonly permits: Semaphore.Semaphore;
}

export class CallBounds extends Context.Service<CallBounds, CallBoundsShape>()("qadi/CallBounds") {}

/**
 * The limiter over its in-memory store and the semaphore, made when the server's layer is built and gone with it.
 *
 * The store is process memory: a restart forgets the minute, which is fine for a bound that protects a development server from
 * a loop and is no quota.
 */
export const CallBoundsLive: Layer.Layer<CallBounds> = Layer.effect(
  CallBounds,
  Effect.gen(function* () {
    return { limiter: yield* RateLimiter.make, permits: yield* Semaphore.make(CALL_CONCURRENCY) };
  }),
).pipe(Layer.provide(RateLimiter.layerStoreMemory));

/** The key every call's token is consumed under: the server's one budget, whichever tool asks. */
const RATE_KEY = "qadi-mcp";

/** What a call's log line says of its arguments: a string's length and any other value's JSON length, never its text (T-127-105). */
const lengthOf = (value: unknown): number => (typeof value === "string" ? value.length : (JSON.stringify(value)?.length ?? 0));

/** `name=length` for each argument, in the order the call carried them; an argument list with no entries is `none`. */
const argumentLengths = (params: unknown): string => {
  const entries = typeof params === "object" && params !== null ? Object.entries(params) : [];
  return entries.length === 0 ? "none" : entries.map(([name, value]) => `${name}=${String(lengthOf(value))}`).join(",");
};

const outcomeOf = (exit: Exit.Exit<unknown, { readonly _tag: string }>): string =>
  Exit.isSuccess(exit)
    ? "Success"
    : Option.match(Exit.findErrorOption(exit), { onNone: () => "Defect", onSome: (failure) => failure._tag });

/**
 * One call under the server's bounds: a rate token first, so a flood is refused before it queues; then a permit, so no more than
 * `CALL_CONCURRENCY` run; then the handler under the deadline, which interrupts it and answers `TimedOut` (T-127-104).
 */
const admitted = <A, E, R>(bounds: CallBoundsShape, call: Effect.Effect<A, E, R>): Effect.Effect<A, E | TimedOut | RateLimited, R> =>
  bounds.limiter
    .consume({
      algorithm: "fixed-window",
      onExceeded: "fail",
      window: "1 minute",
      limit: CALL_RATE_PER_MINUTE,
      key: RATE_KEY,
    })
    .pipe(
      // A limiter that cannot count answers as one that counted too many: a bound that fails open is no bound.
      Effect.mapError((): RateLimited => ({ _tag: "RateLimited", perMinute: CALL_RATE_PER_MINUTE })),
      Effect.andThen(
        call.pipe(
          Effect.timeoutOrElse({
            duration: CALL_DEADLINE_MILLIS,
            orElse: () => Effect.fail<TimedOut>({ _tag: "TimedOut", afterMillis: CALL_DEADLINE_MILLIS }),
          }),
          Semaphore.withPermits(bounds.permits, 1),
        ),
      ),
    );

/**
 * Runs `handler` on `params` under `bounds` and writes one stderr line about it: the tool, how long it took, the outcome's tag and
 * the length of each argument, never an argument's text or anything a record held (DVMCP-02, T-127-104, T-127-105).
 *
 * Every handler of both toolkits is registered through it, where the toolkit layer is built, so no tool can run unbounded. The
 * outcome is `Success`, the tag of the failure that ended the call (`TimedOut` and `RateLimited` among them) or `Defect`. The line is
 * a `Warning` because the stderr logger's minimum level is `Warn` and a call is the one event an operator reads (`mcpStderr`).
 */
export const boundedCall =
  (bounds: CallBoundsShape) =>
  <P, A, E extends { readonly _tag: string }, R>(
    tool: ToolName,
    params: P,
    handler: (params: P) => Effect.Effect<A, E, R>,
  ): Effect.Effect<A, E | TimedOut | RateLimited, R> =>
    Effect.gen(function* () {
      const [elapsed, exit] = yield* Effect.timed(Effect.exit(admitted(bounds, handler(params))));
      yield* Effect.logWarning("mcp call").pipe(
        Effect.annotateLogs({
          tool,
          durationMillis: Duration.toMillis(elapsed),
          outcome: outcomeOf(exit),
          argumentLengths: argumentLengths(params),
        }),
      );
      return yield* exit;
    });
