/**
 * The one grouped resolver that turns decision entries into batched requests to the decisions
 * route, and the completion of each entry on its own.
 *
 * This is the only place the resolver is built (BEH-QD-891): once per layer build, by
 * {@link makeDecisionBatcher}, never per call, so entries asked in different ticks of a render pass
 * meet in one window. Entries are grouped by the pair of subject key and policy reference,
 * compared by `Equal` (`makeGrouped` matches pending batches in a `MutableHashMap`), so no separator
 * can make two keys one and a batch never holds two subjects: its subject is its group key's. One
 * batch is one `DecisionsRequest` for one subject and one policy. A window of 5 milliseconds
 * collects them, and `DECISIONS_MAX_ROWS` caps a batch at the route's own row limit, so a page of
 * 200 rows is two requests.
 *
 * A row is matched to its entry by id, never by position: the id is the entry's index in the
 * batch, and a reply that reorders, drops or repeats rows still answers each entry correctly. The
 * reply is read only through `decodeDecisionsAnswer`, whatever its status, because the body is the
 * reply and a status says nothing the body does not (the contract `RemotePorts.ts` in `@qadi/http`
 * follows for ports); this module holds no JSON or schema decode of its own. The request is sent
 * once and never retried: a refetch is the query's rule, not the transport's, and the entry's
 * `Evaluation` failure is what makes the query's refetch rule ask again.
 *
 * No entry is ever left waiting. A row the reply lacks, an undecodable body, a refusal, a
 * transport failure (a request that has not answered within 10 seconds is one) and a 5xx
 * complete the entries they affect with `DecisionUnavailable("Evaluation")`, and a final step after
 * the whole body completes any entry still open the same way. A reply for another subject is the one case that interrupts instead:
 * answering it would show someone else's decision, so every entry of the batch is interrupted,
 * nothing is stored, and the mismatch is counted once.
 *
 * Package-private and out of the barrel: `remoteEvaluation` is its one caller.
 */
import type * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Predicate from "effect/Predicate";
import * as Request from "effect/Request";
import * as RequestResolver from "effect/RequestResolver";
import * as Result from "effect/Result";
import { DECISIONS_MAX_ROWS, DecisionUnavailable, DecisionsRequest, decodeDecisionsAnswer } from "@qadi/core";
import type { DecisionsAnswer, PolicyRefWire, SeededDecision, SubjectKey } from "@qadi/core";
import { subjectMismatchesTotal } from "./BindingMetrics.ts";
import type { DecisionArgs } from "./DecisionQuery.ts";

/** One entry's question; its answer is a keyless seed or why there is none. */
class Ask extends Request.Class<{ readonly args: DecisionArgs }, SeededDecision, DecisionUnavailable> {}

type Entries = Arr.NonEmptyArray<Request.Entry<Ask>>;

/** What a batch's reply came to: a decoded answer, or nothing readable at all. */
type Reading = DecisionsAnswer | { readonly _tag: "Unread" };

const unread: Reading = { _tag: "Unread" };

/** How long one batch's request may take, the reply's body included, before it counts as a transport failure. */
const DECISIONS_TIMEOUT = "10 seconds";

const unavailable = () => new DecisionUnavailable({ reason: "Evaluation" });

/** An entry's exit for one answered row: its decision, or its own failure. */
const exitOf = (row: SeededDecision | DecisionUnavailable): Exit.Exit<SeededDecision, DecisionUnavailable> =>
  Predicate.isTagged(row, "DecisionUnavailable") ? Exit.fail(row) : Exit.succeed(row);

/** Completes every entry of a batch with the same exit. */
const completeAll = (entries: Entries, exit: Exit.Exit<SeededDecision, DecisionUnavailable>) =>
  Effect.sync(() => {
    for (const entry of entries) entry.completeUnsafe(exit);
  });

/**
 * Interrupts every entry of a batch and counts the mismatch once, however many entries it held.
 *
 * An interrupt and not a failure, so no entry stores a decision for a subject it was not asked for.
 */
const refuseBatch = (entries: Entries) =>
  Metric.update(subjectMismatchesTotal, 1).pipe(Effect.andThen(completeAll(entries, Exit.interrupt())));

/** The answered rows by id, the first of a repeated id winning. */
const rowsById = (rows: Extract<DecisionsAnswer, { readonly _tag: "Answered" }>["rows"]) => {
  const byId = new Map<string, SeededDecision | DecisionUnavailable>();
  for (const row of rows) if (!byId.has(row.id)) byId.set(row.id, row.answer);
  return byId;
};

/** What completes a batch's entries, given the batch's entries and its own subject key. */
type Completion = (entries: Entries, subject: string) => Effect.Effect<void>;

/** Fails every entry of a batch, as `Evaluation`. */
const failAll: Completion = (entries) => completeAll(entries, Exit.fail(unavailable()));

/** How a reading completes its batch; hoisted, so each arm returns the work and is not rebuilt per batch. */
const completionOf: (reading: Reading) => Completion = Match.type<Reading>().pipe(
  Match.tagsExhaustive({
    Answered: (reply): Completion => (entries, subject) => {
      if (reply.subject !== subject) return refuseBatch(entries);
      const byId = rowsById(reply.rows);
      return Effect.sync(() => {
        entries.forEach((entry, index) => {
          const row = byId.get(String(index));
          entry.completeUnsafe(row === undefined ? Exit.fail(unavailable()) : exitOf(row));
        });
      });
    },
    Refused: (reply): Completion => (reply.reason === "SubjectMismatch" ? refuseBatch : failAll),
    Unread: (): Completion => failAll,
  }),
);

/**
 * Builds the grouped resolver over `url` and returns the function that asks it one entry.
 *
 * Captures the ambient `HttpClient` once. The returned function is what an evaluation applies per
 * entry, after the layer's guards passed.
 */
export const makeDecisionBatcher = Effect.fn("qadi.effect_ui.decision_batcher")(function* (url: string) {
  const client = yield* HttpClient.HttpClient;

  /** One batch: one POST, read, then each entry completed from it. */
  const runBatch = (entries: Entries, subject: SubjectKey): Effect.Effect<void> => {
    const body: DecisionsRequest = {
      subject,
      rows: entries.map((entry, index) => ({
        id: String(index),
        policy: entry.request.args.policy,
        ...(entry.request.args.resource === undefined ? {} : { resource: entry.request.args.resource }),
      })),
    };
    return HttpClientRequest.post(url).pipe(
      HttpClientRequest.schemaBodyJson(DecisionsRequest)(body),
      Effect.flatMap((request) => client.execute(request)),
      // The status is not read, on purpose: the body is the reply, and a 5xx's body does not decode.
      Effect.flatMap((response) => response.json),
      // A request that never answers is a transport failure after this long, so no entry waits forever.
      Effect.timeout(DECISIONS_TIMEOUT),
      Effect.map((json): Reading => Result.getOrElse(decodeDecisionsAnswer(json), () => unread)),
      Effect.catchCause(() => Effect.succeed(unread)),
      Effect.flatMap((reading) => completionOf(reading)(entries, subject)),
      // Completing an entry twice is a no-op, so this reaches only an entry nothing above completed.
      Effect.ensuring(completeAll(entries, Exit.fail(unavailable()))),
    );
  };

  // The group key is the pair itself: `makeGrouped` matches pending batches by `Equal`, which compares
  // a plain array element by element, so no separator can make two pairs one.
  const resolver = RequestResolver.makeGrouped<Ask, readonly [subject: SubjectKey, policy: PolicyRefWire]>({
    key: (entry) => [entry.request.args.subject, entry.request.args.policy],
    resolver: (entries, [subject]) => runBatch(entries, subject),
  }).pipe(RequestResolver.setDelay("5 millis"), RequestResolver.batchN(DECISIONS_MAX_ROWS));

  return (args: DecisionArgs) => Effect.request(new Ask({ args }), resolver);
});
