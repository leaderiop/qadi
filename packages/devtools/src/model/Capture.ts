/**
 * Record what real resolvers answered, so a sweep can be run against it.
 *
 * The point is arithmetic. A what-if sweep runs one evaluation per edit, so a
 * subject with six grants is seven evaluations from one click — seven times the
 * lookups, against whatever store is behind the ports. Capturing once and
 * replaying six times is the same information for one round of I/O, and it is
 * the reason `LiveSource` is defensible at all rather than merely available.
 *
 * **A capture records answers, not calls.** `@qadi/core`'s `recordingPort`
 * records each request, which answers "was this consulted" and cannot answer
 * "with what". This records the pair, including failures, so a replay
 * reproduces an outage as an outage rather than as a miss.
 *
 * The fidelity of that reproduction is an agreement property in the family of
 * [INV-QD-018](../../../../spec/invariants.md) and INV-QD-038 — two paths
 * answering one question — and it is stated as
 * [INV-QD-043](../../../../spec/invariants.md) rather than assumed.
 */
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import {
  PortReply,
  decoratePorts,
  describeKeyRefusal,
  forEveryPort,
  mergePorts,
  scriptedPort,
  tabulatePorts,
  thrownMessage,
} from "@qadi/core";
import type { AnswerOf, ErrorOf, PortName, PortTypes } from "@qadi/core";
import type { EvaluationPorts } from "./SimulationInput.ts";

/**
 * One answer, as it was given.
 *
 * A closed union rather than a value beside an optional error: exactly one of
 * the two happened, and a shape admitting both or neither would put a "cannot
 * happen" branch in every replay.
 */
export type Answer<A> =
  | { readonly _tag: "Answered"; readonly value: A }
  | { readonly _tag: "Broke"; readonly message: string };

/**
 * Every answer a capture saw, per port, keyed by that port's request key.
 *
 * The keys are the text of each description's `key`. A request with no key
 * (a `KeyRefusal`: a cycle, a function, a class instance among its arguments,
 * or a request too large to key) is never captured, and always fails on replay.
 *
 * Keyed by **port name** and by each port's own description's `key`
 * (`@qadi/core`'s `PortDescription`), so the capture and the replay agree
 * about a key by construction rather than by calling the same hand-written
 * function from both sides — and so a port added to `@qadi/core`'s registry
 * is captured and replayed with no edit here. Every key is injective over
 * the request the port received (ADR-QD-094), so a capture taken for `alice`
 * does not answer a question asked about `bob`, nor about `alice` after her
 * `editor` role was dropped, nor about another resource or relationship depth
 * — the axes a what-if sweep and a session edit vary.
 */
export type CapturedAnswers = {
  readonly [K in PortName]: ReadonlyMap<string, Answer<AnswerOf<PortTypes[K]>>>;
};

/** The same, as the maps a running capture writes into. */
type CaptureMaps = { readonly [K in PortName]: Map<string, Answer<AnswerOf<PortTypes[K]>>> };

const freshMaps = (): CaptureMaps => tabulatePorts<CaptureMaps>(() => new Map());

export const emptyAnswers: CapturedAnswers = freshMaps();

/** How many answers a capture holds, for a panel that wants to say so. */
export const answerCount = (self: CapturedAnswers): number =>
  Record.values(self).reduce((total, answers) => total + answers.size, 0);

/**
 * Wraps live ports so every answer they give is recorded.
 *
 * Built on `@qadi/core`'s `decoratePorts`, which builds `ports` **once** and
 * derives every decorated service from that one context: five independent
 * `Layer.effect` blocks each building `ports` would not share a `MemoMap`, so
 * a `ports` layer with a side effect at construction (opening a connection)
 * would run it once per port for what is a single capture pass.
 *
 * State lives in this function's closure rather than the layer's, so `answers`
 * can read what the layer wrote — the same arrangement a decision log uses,
 * and the reason providing the returned layer twice shares one capture.
 */
export const capturing = (
  ports: Layer.Layer<EvaluationPorts>,
): {
  readonly layer: Layer.Layer<EvaluationPorts>;
  readonly answers: Effect.Effect<CapturedAnswers>;
} => {
  const maps = freshMaps();

  const layer = decoratePorts(ports, (d, inner) => {
    const call = d.invoke(inner);
    // A request with no key, or one too large to key, is passed through
    // unrecorded: capturing never changes what the live port answers, and a
    // replay fails it on its own.
    return d.make(`${inner.name ?? "?"} (capturing)`, (...args) =>
      Result.match(d.key(args), {
        onSuccess: (key) => record(maps[d.port], key, call(...args)),
        onFailure: () => call(...args),
      }),
    );
  });

  return {
    layer,
    // Copied on read, so a caller holding a snapshot is not handed a map that
    // keeps changing under a later capture.
    answers: Effect.sync(() => {
      const copy = freshMaps();
      forEveryPort((d) => {
        for (const [key, answer] of maps[d.port]) copy[d.port].set(key, answer);
      });
      return copy;
    }),
  };
};

/**
 * Runs one call, stores what it answered, and hands the answer on unchanged.
 *
 * `tapError` rather than `catchAll`: a capture must **observe** a failure
 * without absorbing it. The live run being wrapped still has to fail the way it
 * would have, or the capture would be a capture of something that did not
 * happen.
 */
const record = <A, E>(
  into: Map<string, Answer<A>>,
  key: string,
  call: Effect.Effect<A, E>,
): Effect.Effect<A, E> =>
  call.pipe(
    Effect.tap((value) => Effect.sync(() => into.set(key, { _tag: "Answered", value }))),
    Effect.tapError((error) =>
      Effect.sync(() => into.set(key, { _tag: "Broke", message: renderError(error) })),
    ),
  );

/**
 * One guarded read of a named field of a value whose shape is unknown.
 *
 * A getter, or a proxy trap, on the value may throw; that reads as no field.
 */
const fieldOf = (error: unknown, key: "_tag" | "cause" | "reason"): unknown => {
  try {
    return Reflect.get(Object(error), key);
  } catch {
    // A getter or a proxy trap on the error threw.
  }
  return undefined;
};

/**
 * The part of a port failure worth keeping.
 *
 * A replay rebuilds the error class from which port it was, so the capture
 * carries only the failure's own text: its `cause` (what a resolver reported),
 * else its `reason` (a custom predicate's), else the error's own string
 * `message`, which `thrownMessage` reads first. `String(error)` is not that
 * text: every port error is a `Data.TaggedError`, so it stringifies to its tag
 * (`"AttributeResolveError"`), and a `CustomPredicateError` to the predicate's
 * name. The third read exists for an error class that sets its own `message`;
 * no shipped port error does (each is a `Schema.TaggedError` that declares
 * none), so for them it reads `""`, and a failure with no `cause` and no
 * `reason` records the empty string. A value that is not an error at all, a
 * plain object say, records what `thrownMessage` makes of it (`"[object
 * Object]"`), not the empty string. Every read goes through `fieldOf` and
 * `thrownMessage`, so a cause that cannot be described is recorded with the one
 * placeholder and the capture still records that the port broke.
 *
 * A field is absent only when it is `undefined`. A `null` cause is a value the
 * resolver reported, so it is captured as `"null"`, as the live run carried it,
 * and does not fall through to `reason` or to the error's own text.
 *
 * A message string, not the cause itself: on the record wire a `cause` crosses
 * through `Schema.Defect()` (ADR-QD-060), but a capture has no wire to
 * survive, and a replay rebuilds the error class from the port, so the message
 * is all it needs. A cause is `unknown`, so it may be an `Error`, a plain
 * object, or something that cannot be stringified at all.
 */
export const renderError = (error: unknown): string => {
  const cause = fieldOf(error, "cause");
  if (cause !== undefined) return thrownMessage(cause);
  const reason = fieldOf(error, "reason");
  return thrownMessage(reason !== undefined ? reason : error);
};

/**
 * The reply for a request the capture never saw: the port's own typed error,
 * on every port.
 *
 * A port's `none` would deny the leaf that asked, and so allow `not(leaf)`: a
 * replay must never show an allow the capture cannot back (INV-QD-007,
 * ADR-QD-129). It is not one port's exception either: a request key may carry
 * something the capture cannot recover from what it holds (`SignatureHistory`'s
 * `meaning` and `signerRole`, a custom predicate's subject roles), so a miss
 * says nothing about what the real store would answer. A port added to
 * `@qadi/core`'s registry fails closed here with no edit.
 *
 * Not re-keyed by fewer arguments instead: a store may answer on any of them,
 * and a capture that dropped one from the key would replay one request's answer
 * for another, in the direction that allows.
 */
const unseenReply = (port: PortName): PortReply<never> => PortReply.fail(unseenText(port));

/** The words `unseenReply` fails with, which {@link uncapturedPortOf} reads back. */
const unseenText = (port: PortName): string => `the capture holds no answer for this ${port} request (not captured)`;

/**
 * What each port's own error is tagged, closed over `PortName` and typed by the port's error, so a renamed error
 * class is a compile error here and a port added to core's registry a missing key (TS2741).
 */
const PORT_ERROR_TAG: { readonly [K in PortName]: ErrorOf<PortTypes[K]>["_tag"] } = {
  AttributeResolver: "AttributeResolveError",
  RelationshipResolver: "RelationshipResolveError",
  DecisionHistory: "DecisionHistoryUnavailable",
  SignatureHistory: "SignatureHistoryUnavailable",
  CustomPredicate: "CustomPredicateError",
};

/**
 * The port a snapshot replay had no answer for, read from the error a row failed with, or `undefined` for any other failure.
 *
 * A miss is the port's own typed error (`unseenReply`), so it is read by that error's tag. The tag alone is not enough:
 * a captured outage replays as the same error (INV-QD-043), and it is an answer the snapshot holds, so the words
 * `unseenReply` fails with are read too. A request the capture could not key fails with other words and stays a failure.
 * Never throws: a getter or a proxy trap on the error reads as no field.
 */
export const uncapturedPortOf = (error: unknown): PortName | undefined => {
  const tag = fieldOf(error, "_tag");
  return forEveryPort((d) => d.port).find(
    (port) => PORT_ERROR_TAG[port] === tag && renderError(error) === unseenText(port),
  );
};

/**
 * Ports that answer from a capture.
 *
 * Each port is `@qadi/core`'s `scriptedPort` over its own description, named
 * `"snapshot"`: a captured answer is replayed as an answer, and a captured
 * outage as the port's own typed error (built by the description's `failure`
 * from the captured message).
 *
 * **A request the capture never saw fails** with the port's own typed error
 * ({@link unseenReply}), so a what-if that wanders outside the captured set
 * reports a failure rather than a verdict, under a node and under `not(...)` of
 * it alike, on every port.
 *
 * **A request with no key fails** too, naming why it has none: the capture
 * could not have recorded it, so the replay cannot know what was answered.
 */
export const replayLayer = (answers: CapturedAnswers): Layer.Layer<EvaluationPorts> =>
  mergePorts(
    tabulatePorts(
      (d) =>
        scriptedPort(
          d,
          (...args) =>
            Result.match(d.key(args), {
              onSuccess: (key) => replyOf(answers[d.port].get(key)) ?? unseenReply(d.port),
              onFailure: (refusal) =>
                PortReply.fail(`this ${d.port} request cannot be keyed: ${describeKeyRefusal(refusal)}`),
            }),
          "snapshot",
        ).layer,
    ),
  );

/**
 * A captured answer as a scripted reply. An outage replays as an outage:
 * turning a captured failure into a miss would make a snapshot *disagree* with
 * the run that produced it, which is exactly what INV-QD-043 forbids.
 */
const replyOf = <A>(captured: Answer<A> | undefined): PortReply<A> | undefined => {
  if (captured === undefined) return undefined;
  return captured._tag === "Answered"
    ? PortReply.answer(captured.value)
    : PortReply.fail(captured.message);
};
