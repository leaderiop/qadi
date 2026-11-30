/**
 * Answers questions about what a subject has already done: "has this approver
 * already raised this invoice?"
 *
 * A **port**, not a store. The history lives in the caller's system, behind this
 * interface, exactly as relationships do. Qadi holding accesses itself would
 * make it a system of record, which the URS forbids
 * ([ADR-QD-016](../../../spec/decisions/016-gxp-out-of-scope.md)).
 *
 * Read-only, and deliberately so. Recording that an approval happened is the
 * caller's write: an evaluator that writes is no longer reproducible, and Qadi
 * is called speculatively all the time — `filter` evaluates one policy across a
 * list, and React's `Can` re-evaluates on render, so a component mounting would
 * record accesses that never happened.
 */
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import type * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import { DecisionHistoryUnavailable } from "./Errors.ts";
import type { InvalidBoundedPermits, MissingResourceId } from "./Errors.ts";
import {
  makeResourceId,
  makeSubjectId,
  ResourceIdSchema,
  SubjectIdSchema,
} from "./Identity.ts";
import type { ResourceId, SubjectId } from "./Identity.ts";
import {
  boundedPort,
  makePortDescription,
  nonePort,
  retryingPort,
  timingOutPort,
} from "./PortDerivation.ts";
import { describeKeyRefusal } from "./PortDescription.ts";
import type { KeyRefusal, LeafOf, PortDescription, ReadSite, ScopedName } from "./PortDescription.ts";
import { readGuarded, readRows } from "./PortKey.ts";
import type { GuardedMembers } from "./PortKey.ts";
import {
  portSpan,
  sharedQuestionFields,
  sharedQuestionKeys,
  spanStruct,
} from "./PortSpanEncode.ts";
import type { PortServingFacet } from "./PortServing.ts";
import { sameAnswer } from "./PortWireEncode.ts";
import { requireResourceId, scopedResourceIdOf } from "./ScopedLeaf.ts";

/**
 * What the port can say about a past event.
 *
 * Three values rather than two, and that is the whole of
 * [ADR-QD-020](../../../spec/decisions/020-decision-history-port.md). A boolean
 * has a polarity: whichever way an unwired default answers, it grants under one
 * of `hasActed`/`hasNotActed`. `"Unknown"` denies under both.
 *
 * `"Unknown"` means *nobody can say* — no store is wired. A store that is wired
 * and unreachable is a `DecisionHistoryUnavailable`, which is an error, not an
 * answer.
 */
export const ActedResult = Schema.Literals(["Acted", "NotActed", "Unknown"]);

export type ActedResult = typeof ActedResult.Type;

/**
 * The outcome of an acted leaf. `Performed` and `NotPerformed` say which opposite
 * answer came back (Acted to a `HasNotActed` leaf, NotActed to a `HasActed` one),
 * so a denial can name it without the walk knowing either polarity.
 */
export type ActedOutcome = "Held" | "Unknown" | "Performed" | "NotPerformed";

/**
 * An acted row. Called with an answer that is never `Unknown`, it never answers
 * `Unknown` either; called with any answer, it can.
 */
interface ActedRow<O extends Exclude<ActedOutcome, "Held" | "Unknown">> {
  (answer: Exclude<ActedResult, "Unknown">): "Held" | O;
  (answer: ActedResult): "Held" | "Unknown" | O;
}

/**
 * An acted leaf's row: `Held` for the answer it wants, `Unknown` for no answer, and
 * `opposite` for the other one.
 *
 * Written once for `HasActed` and `HasNotActed`, which differ only in the answer
 * they want. The overloads are on the returned row, so a closed-world answer (a
 * fixture's, which is never `Unknown`) reads as a narrow outcome with no cast.
 */
function actedRow<O extends Exclude<ActedOutcome, "Held" | "Unknown">>(
  wanted: Exclude<ActedResult, "Unknown">,
  opposite: O,
): ActedRow<O> {
  function row(answer: Exclude<ActedResult, "Unknown">): "Held" | O;
  function row(answer: ActedResult): "Held" | "Unknown" | O;
  function row(answer: ActedResult): "Held" | "Unknown" | O {
    return answer === wanted ? "Held" : answer === "Unknown" ? "Unknown" : opposite;
  }
  return row;
}

/**
 * The two acted leaves' rows, one per polarity: the answer each reads, to the
 * outcome it decides.
 *
 * The rows differ only in the answer they want. `Unknown` is neither, so both
 * polarities deny under an unwired port; that is why the port is three-valued
 * rather than boolean (ADR-QD-020). `LEAF_VERDICTS` reads these, and so does
 * {@link actedOutcomeFromEvents}.
 */
export const ACTED_ROWS = {
  HasActed: actedRow("Acted", "NotPerformed"),
  HasNotActed: actedRow("NotActed", "Performed"),
} satisfies Record<"HasActed" | "HasNotActed", ActedRow<Exclude<ActedOutcome, "Held" | "Unknown">>>;

export interface ActedQuery {
  readonly subjectId: SubjectId;
  /**
   * What was done before — `"raised"`, `"approved"`.
   *
   * An `event`, not an `action` and not a `relation`. The action is what the
   * caller is doing *now* (`hasAction`); a relation is an edge in the caller's
   * graph (`hasRelationship`); an event is what this subject did *before*.
   */
  readonly event: string;
  /** The resource it was done to. Absent when the question is "ever, at all". */
  readonly resourceId: ResourceId | undefined;
}

export interface DecisionHistoryShape {
  /** Which implementation this is. A label only — see `AttributeResolverShape`. */
  readonly name?: string | undefined;
  /**
   * Answers `hasActed`/`hasNotActed`.
   *
   * An implementation is not required to fail cleanly. `PortAccess.ts`'s acted
   * read (`LEAF_READS.HasActed` and `LEAF_READS.HasNotActed`, through `readLeaf`)
   * catches a defect from this call and converts it into this same
   * `DecisionHistoryUnavailable`, matching `AttributeResolverShape.resolve`'s own
   * contract — see its doc comment for why (issue #100).
   */
  readonly hasActed: (
    query: ActedQuery,
  ) => Effect.Effect<ActedResult, DecisionHistoryUnavailable>;
}

export class DecisionHistory extends Context.Service<
  DecisionHistory,
  DecisionHistoryShape
>()("qadi/DecisionHistory") {
  static readonly hasActed = (query: ActedQuery) =>
    DecisionHistory.use((h) => h.hasActed(query));
}

/**
 * What the history span says (BEH-QD-227). The answer is a closed three-valued
 * enum, so it discloses nothing a policy tag does not.
 */
const actedQuestion = spanStruct(
  {
    event: Schema.optionalKey(Schema.String),
    scope: Schema.optionalKey(Schema.Literals(["Any", "Resource"])),
    resourceId: Schema.optionalKey(Schema.String),
    ...sharedQuestionFields,
  },
  {
    event: "qadi.event",
    scope: "qadi.scope",
    resourceId: "qadi.resource_id",
    ...sharedQuestionKeys,
  },
);

const actedSpan = portSpan({
  question: actedQuestion,
  answer: spanStruct({ answer: Schema.optionalKey(ActedResult) }, { answer: "qadi.answer" }),
  pose: ([query]: [query: ActedQuery]) => ({
    subjectId: query.subjectId,
    event: query.event,
    scope: query.resourceId === undefined ? "Any" : "Resource",
    resourceId: query.resourceId,
  }),
  disclose: (answer: ActedResult) => ({ answer }),
});

/**
 * The request `HasActed` and `HasNotActed` put to this port, the same one: the
 * subject's id and the event the leaf names, about the site's resource when the
 * leaf is `Resource`-scoped and about none when it is `Any`.
 *
 * A `Resource`-scoped leaf at a site with no usable resource id is a request
 * with no `resourceId`, which the read refuses (`readScoped`, `PortAccess.ts`):
 * the request is stated as far as the site allows, and what to do about the
 * rest is the read's. The only place these leaves become a request (ARCH-70,
 * ADR-QD-134).
 *
 * It takes the leaf's members the fixture judgement reads guarded, `event` and
 * `scope`, so the judgement asks with its guarded read. A whole leaf held as a
 * value is still such a value; an object literal that names another member,
 * `_tag` included, is refused as an excess property. A member read here outside
 * the `Pick` does not compile in this body, and widening the `Pick` to admit it
 * is then a compile error at the judgement's guarded read until that member is
 * guarded too, an optional one included, because that read's record `satisfies`
 * `GuardedMembers` of this parameter.
 */
const askedActed = (
  leaf: Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" | "scope">,
  site: ReadSite,
): [query: ActedQuery] => [
  {
    subjectId: site.subject.id,
    event: leaf.event,
    resourceId: scopedResourceIdOf(leaf, site.resource),
  },
];

/**
 * The `DecisionHistory` port's `asks`: both acted tags build their request with
 * {@link askedActed}, since only the polarity the caller applies to the answer
 * differs between them.
 */
const actedAsks = { HasActed: askedActed, HasNotActed: askedActed };

/**
 * A host may serve events from an allowlist or leave the port open.
 *
 * The answer is a closed three-valued word, so an event name discloses no more
 * than a policy tag does (INV-QD-044). `HasActed` and `HasNotActed` both ask
 * the same event of this one port.
 */
const actedServing: PortServingFacet<"DecisionHistory", [query: ActedQuery]> = {
  allowlist: "open",
  asked: ([query]) => query.event,
  admitted: (declaration) => declaration.events,
  declare: ({ names }) => ({ DecisionHistory: { events: names } }),
};

const isEvent = Schema.is(Schema.String);

/**
 * Resolves against a static event list.
 *
 * A closed world: anything not listed is `"NotActed"` rather than `"Unknown"`,
 * because this layer *is* the store and it does know. Suitable for tests and
 * small fixed policies.
 *
 * A row or a query with no key fails closed: a refused entry fails every read, and
 * a refused query fails its own, with `DecisionHistoryUnavailable` carrying the
 * refusal's sentence, never `"NotActed"`, which `hasNotActed` would read as an
 * allow. No typed row or query is refused, so that branch is reached only by an
 * untyped caller.
 */
export const decisionHistoryFromEvents = (
  events: ReadonlyArray<ActedEventInput>,
): Layer.Layer<DecisionHistory> => {
  const lookup = actedLookup(events);
  return Layer.succeed(DecisionHistory, {
    name: "decisionHistoryFromEvents",
    hasActed: (query) =>
      Result.match(lookup(query), {
        onSuccess: Effect.succeed,
        onFailure: (refusal) =>
          Effect.fail(decisionHistoryPort.failure([query], describeKeyRefusal(refusal))),
      }),
  });
};

/** The span a read of this port opens; `PortSpanOf` (`Ports.ts`) reads it back. */
const actedSpanName = "qadi.acted";

/**
 * The decision-history port, described once (`PortDescription.ts`).
 *
 * A request is keyed as its wire question, `{ subjectId, event, resourceId }`
 * (`makePortDescription`, ADR-QD-133); an absent resource is absent from the
 * question, distinct from every present value, so an "ever, at all" question
 * stays distinct from any resource-scoped one.
 */
export const decisionHistoryPort: PortDescription<
  "DecisionHistory",
  DecisionHistory,
  DecisionHistoryShape,
  [query: ActedQuery],
  ActedResult,
  DecisionHistoryUnavailable,
  [query: ActedQuery],
  typeof actedSpan,
  typeof actedAsks,
  typeof actedSpanName,
  ReadonlyArray<ActedEventInput>
> &
  ScopedName<Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" | "scope">> = {
  ...makePortDescription({
    port: "DecisionHistory",
    method: "hasActed",
    span: actedSpanName,
    attributes: actedSpan,
    asks: actedAsks,
    /**
     * What the history question and answer look like on a wire (ARCH-31).
     *
     * An absent `resourceId` is an "ever, at all" question (`scope: "Any"`); the
     * span says which it was.
     */
    wire: {
      question: Schema.Struct({
        subjectId: SubjectIdSchema,
        event: Schema.String,
        resourceId: Schema.optionalKey(ResourceIdSchema),
      }),
      answer: ActedResult,
      toQuestion: ([query]) => ({
        subjectId: query.subjectId,
        event: query.event,
        resourceId: query.resourceId,
      }),
      fromQuestion: (question, subject): [query: ActedQuery] => [
        { subjectId: subject.id, event: question.event, resourceId: question.resourceId },
      ],
      ...sameAnswer<ActedResult>(),
    },
    serving: actedServing,
    service: DecisionHistory,
    invoke: (shape) => (query) => shape.hasActed(query),
    make: (name, call) => ({ name, hasActed: call }),
    // The event is set only when its schema admits the request's value, so a refused
    // request fails as this error and never as a defect.
    failure: ([query], cause) =>
      new DecisionHistoryUnavailable({
        ...(isEvent(query.event) ? { event: query.event } : {}),
        cause,
      }),
    none: { name: "DecisionHistoryUnknown", answer: "Unknown" },
    fixture: decisionHistoryFromEvents,
  }),
  /**
   * The event a leaf of this port asks about: the name `MissingResourceId`
   * carries, read from the leaf's members the fixture judgement reads guarded.
   */
  leafName: (leaf) => leaf.event,
};

/**
 * Knows nothing, so every history policy denies.
 *
 * The default. Unlike `RelationshipResolverNever` this needs no polarity
 * argument: `"Unknown"` is not "did not act", so `hasNotActed` denies under it
 * just as `hasActed` does. That is why the port is three-valued
 * ([INV-QD-007](../../../spec/invariants.md#inv-qd-007-defaults-fail-closed)).
 * Derived from {@link decisionHistoryPort}'s `none` (ADR-QD-040).
 */
export const DecisionHistoryUnknown: Layer.Layer<DecisionHistory> = nonePort(decisionHistoryPort);

/**
 * One event to seed {@link decisionHistoryFromEvents} with.
 *
 * A named struct, not a `readonly [string, string, string]` positional
 * tuple — see {@link RelationshipEdgeInput} in `RelationshipResolver.ts` for
 * why: a tuple's field order is convention only, and a transposed call
 * type-checks cleanly while silently answering about the wrong subject or
 * event.
 */
export interface ActedEventInput {
  readonly subjectId: string;
  readonly event: string;
  readonly resourceId: string;
}

/**
 * Whether the listed events hold the one a query names: on its resource, or on
 * any resource when it names none.
 *
 * A closed world, so an unlisted event is `"NotActed"` and never `"Unknown"`.
 * Rows and queries are keyed by {@link decisionHistoryPort}'s `key`, whose text is
 * injective (`PortKey.ts`) and keeps the `Any` request apart from every
 * resource-scoped one: each row contributes the key of its own request and the
 * key of its `Any` request. A row or a query the key refuses fails rather than
 * answering `"NotActed"`, which `hasNotActed` would read as an allow.
 *
 * The list and every field of a row are read through `readGuarded`, so a list that
 * is a revoked proxy or whose `length` throws, and a row that is `null` or
 * `undefined` or whose property read throws, are a refusal like one the key makes
 * and not a throw.
 *
 * `decisionHistoryFromEvents` and `actedOutcomeFromEvents` both read it, so the
 * layer and the judgement cannot answer differently.
 */
const actedLookup = (
  events: ReadonlyArray<ActedEventInput>,
): ((query: ActedQuery) => Result.Result<"Acted" | "NotActed", KeyRefusal>) => {
  const keyed = Result.map(
    Result.flatMap(readRows(["events"], events), (rows) =>
      Result.all(
        rows.map((event) =>
          Result.flatMap(
            Result.all({
              subjectId: readGuarded(["subjectId"], () => event.subjectId),
              event: readGuarded(["event"], () => event.event),
              resourceId: readGuarded(["resourceId"], () => event.resourceId),
            }),
            (row) => {
              const asked = { subjectId: makeSubjectId(row.subjectId), event: row.event };
              const resourceId = makeResourceId(row.resourceId);
              return Result.all([
                decisionHistoryPort.key([{ ...asked, resourceId }]),
                decisionHistoryPort.key([{ ...asked, resourceId: undefined }]),
              ]);
            },
          ),
        ),
      ),
    ),
    (keys) => new Set(keys.flat()),
  );

  return (query) =>
    Result.flatMap(keyed, (keys) =>
      Result.map(decisionHistoryPort.key([query]), (key) =>
        keys.has(key) ? "Acted" : "NotActed",
      ),
    );
};

/**
 * The outcome the history port, read for a `hasActed` leaf at `site` over these
 * fixture events, gives that leaf's row, with no Effect.
 *
 * It asks the description's own request (`decisionHistoryPort.asks`), so an
 * `Any`-scoped leaf asks about no resource even where the site has one. A
 * resource-scoped leaf at a site with no usable resource id fails with
 * `MissingResourceId`, before any event is read (`requireResourceId`). Otherwise
 * it reads the lookup `decisionHistoryFromEvents` reads and applies `ACTED_ROWS`'
 * `HasActed` row to it. The fixture is a closed world, so it never answers
 * `"Unknown"` and the outcome is `"Held"` or `"NotPerformed"`, and its type says
 * so. A row or a request the key refuses fails with `DecisionHistoryUnavailable`
 * carrying `describeKeyRefusal`'s sentence, never a not-acted answer, which
 * `hasNotActed` would read as an allow.
 *
 * It never throws, whatever a row, the site's subject or the site's resource holds
 * (BEH-QD-410): a `null` row, a getter or a proxy that throws is a refusal. A row's
 * is the lookup's, naming the field. The leaf is read first, once, each member
 * through its own `readGuarded`, so an `event` or a `scope` an untyped
 * caller's getter cannot give fails with no `event`, naming that member of the
 * leaf, and the site is then never read. The request is built from those
 * members, so the site's guard covers the site alone: a subject or resource
 * that throws fails with the leaf's own `event`, which the site does not
 * decide, and the refusal's sentence naming the site.
 * The agreement with the acted read (`LEAF_READS.HasActed`)
 * over the fixture layer is pinned by `DecisionHistory.test.ts`.
 */
export const actedOutcomeFromEvents = (
  events: ReadonlyArray<ActedEventInput>,
  leaf: LeafOf["HasActed"],
  site: ReadSite,
): Result.Result<
  "Held" | "NotPerformed",
  MissingResourceId | DecisionHistoryUnavailable
> =>
  Result.gen(function* () {
    const members = yield* Result.mapError(
      Result.all({
        event: readGuarded(["leaf", "event"], () => leaf.event),
        scope: readGuarded(["leaf", "scope"], () => leaf.scope),
      } satisfies GuardedMembers<Parameters<typeof askedActed>[0]>),
      (unread) => new DecisionHistoryUnavailable({ cause: describeKeyRefusal(unread) }),
    );
    const [query] = yield* Result.mapError(
      readGuarded(["site"], () => decisionHistoryPort.asks.HasActed(members, site)),
      (refusal) => {
        const event = decisionHistoryPort.leafName(members);
        return new DecisionHistoryUnavailable({
          ...(isEvent(event) ? { event } : {}),
          cause: describeKeyRefusal(refusal),
        });
      },
    );
    yield* requireResourceId(members, query.resourceId, decisionHistoryPort, members);
    const answer = yield* Result.mapError(actedLookup(events)(query), (refusal) =>
      decisionHistoryPort.failure([query], describeKeyRefusal(refusal)),
    );
    return ACTED_ROWS.HasActed(answer);
  });

/**
 * Wraps a history layer so every `hasActed` call retries on
 * `DecisionHistoryUnavailable` under the given schedule before surfacing it —
 * `attributeResolverRetrying` for this port: it annotates `qadi.attempts` on
 * the caller's span and counts failed attempts in `portRetriesTotal`. Derived
 * from {@link decisionHistoryPort} by `PortDerivation.ts`'s `retryingPort`.
 */
export const decisionHistoryRetrying: (
  schedule: Schedule.Schedule<unknown, DecisionHistoryUnavailable>,
) => (layer: Layer.Layer<DecisionHistory>) => Layer.Layer<DecisionHistory> =
  retryingPort(decisionHistoryPort);

/**
 * Wraps a history layer so no more than `permits` calls to `hasActed` run at
 * once, queuing the rest — `attributeResolverBounded` for this port. A history
 * policy evaluated over a large collection under `concurrency: "unbounded"`
 * otherwise reaches the audit store once per item, all at once. `permits` that
 * is not a positive integer fails construction with `InvalidBoundedPermits`.
 */
export const decisionHistoryBounded: (
  permits: number,
) => (
  layer: Layer.Layer<DecisionHistory>,
) => Layer.Layer<DecisionHistory, InvalidBoundedPermits> = boundedPort(decisionHistoryPort);

/**
 * Wraps a history layer so a `hasActed` call that does not settle within
 * `duration` fails with a typed `DecisionHistoryUnavailable` instead of
 * holding its caller open — `attributeResolverTimingOut` for this port (see
 * its doc comment for the composition order), and counts in
 * `portTimeoutsTotal`. A hung audit store held an evaluation open with no
 * library-provided deadline until every port had this wrapper (ARCH-10 E1).
 */
export const decisionHistoryTimingOut: (
  duration: Duration.Input,
) => (layer: Layer.Layer<DecisionHistory>) => Layer.Layer<DecisionHistory> =
  timingOutPort(decisionHistoryPort);
