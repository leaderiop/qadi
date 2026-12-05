/**
 * What the dock's source is doing, as a closed view a status strip and an empty state can match on.
 *
 * `NoSource` is a model configured with no source, `InProcess` a source whose read hands no
 * connections (a record log in this process has none to be in a state of), and `Stream` an HTTP
 * source with the state it reports.
 *
 * ADR-QD-242 makes the view public, so the island reads it from the model and does not reach into
 * the feed. It holds a `SourceState` exactly as `Source.ts` defines it: a status number or a closed
 * cause tag, never a server's message or a cause's stack, so it can be shown and logged as it is.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import type { SourceConnection, SourceState } from "./Source.ts";

export type ConnectionView = Data.TaggedEnum<{
  /** No source is configured. */
  NoSource: {};
  /** A source with no connection to state, such as a record log read in this process. */
  InProcess: {};
  /** An HTTP source, in the state it reports; several connections read as their most severe one. */
  Stream: { readonly state: SourceState };
}>;

export const ConnectionView = Data.taggedEnum<ConnectionView>();

/**
 * How badly a state needs a reader's eye, so a merged source shows the worst of its parts.
 *
 * A refused member is never hidden by a connected one. Keyed by the state's own tag, so a new
 * state without a row does not compile.
 */
const SEVERITY: { readonly [Tag in SourceState["_tag"]]: number } = {
  Refused: 3,
  Disconnected: 2,
  Connecting: 1,
  Connected: 0,
};

/**
 * One view of the states of a read's connections: none is `InProcess`, otherwise `Stream` with the
 * most severe state, the first of them when several tie.
 */
export const connectionOfStates = (states: ReadonlyArray<SourceState>): ConnectionView => {
  const [first, ...rest] = states;
  if (first === undefined) return ConnectionView.InProcess();
  return ConnectionView.Stream({
    state: rest.reduce((worst, next) => (SEVERITY[next._tag] > SEVERITY[worst._tag] ? next : worst), first),
  });
};

/**
 * Publishes the view of a read's connections now and again on every change, until the scope closes.
 *
 * Each connection's `current` is read once, so the first view is published before this returns, and
 * one fork in the caller's scope follows every connection's `changes`, keeping the latest state of
 * each, and a last read as the scope closes. A read with no connections is `InProcess`. A publish of a view equal to the one shown is the
 * caller's to drop.
 */
export const watchConnections = (
  connections: ReadonlyArray<SourceConnection> | undefined,
  publish: (view: ConnectionView) => void,
): Effect.Effect<void, never, Scope.Scope> =>
  connections === undefined
    ? Effect.sync(() => publish(ConnectionView.InProcess()))
    : Effect.gen(function* () {
        const latest = yield* Effect.forEach(connections, (connection) => connection.current);
        yield* Effect.sync(() => publish(connectionOfStates(latest)));
        // A stream that ends right after its last state (a refusal) closes the scope before the fork
        // hears it, so the states are read once more as the scope closes.
        yield* Effect.addFinalizer(() =>
          Effect.flatMap(
            Effect.forEach(connections, (connection) => connection.current),
            (states) => Effect.sync(() => publish(connectionOfStates(states))),
          ),
        );
        yield* Effect.forkScoped(
          Stream.mergeAll(
            connections.map((connection, index) => Stream.map(connection.changes, (state) => ({ index, state }))),
            { concurrency: "unbounded" },
          ).pipe(
            Stream.runForEach(({ index, state }) =>
              Effect.sync(() => {
                latest[index] = state;
                publish(connectionOfStates(latest));
              }),
            ),
          ),
        );
      });

/** Whether two views are the same case with the same state, so a store drops a repeat. */
export const sameConnection = (a: ConnectionView, b: ConnectionView): boolean => Equal.equals(a, b);
