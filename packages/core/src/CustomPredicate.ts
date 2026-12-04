/**
 * Resolves a policy's `HasCustom` node — a named, externally-registered
 * predicate for logic the built-in matchers cannot express.
 *
 * A `HasCustom` node stores a name, never a function (ADR-QD-055): the policy
 * tree stays serializable, and the actual logic lives here, behind a service,
 * the same shape `AttributeResolver` already uses. `CustomPredicateNone`
 * denying when nothing is wired is the same fail-closed default every other
 * required service pays for; a registry that *is* wired but has no entry for a
 * given name fails instead of denying, because that is a wiring mistake, not a
 * legitimate answer — the same distinction `AttributeResolver.resolve`'s own
 * doc comment draws between an absent value and a broken lookup.
 */
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import type * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import type { AuthSubject } from "./AuthSubject.ts";
import { CustomPredicateError } from "./Errors.ts";
import type { InvalidBoundedPermits } from "./Errors.ts";
import { SubjectIdSchema } from "./Identity.ts";
import { toJson, toJsonRecord } from "./JsonHazard.ts";
import { ownValue } from "./Operand.ts";
import { boundedPort, nonePort, retryingPort, timingOutPort } from "./PortDerivation.ts";
import type { LeafOf, PortDescription, ReadSite } from "./PortDescription.ts";
import { readGuarded, requestKey } from "./PortKey.ts";
import {
  portSpan,
  sharedQuestionFields,
  sharedQuestionKeys,
  spanStruct,
} from "./PortSpanEncode.ts";
import type { PortServingFacet } from "./PortServing.ts";
import { portWire, sameAnswer, WIRE_MAX_DEPTH } from "./PortWireEncode.ts";
import type { Resource } from "./Resource.ts";
import { causeMessage, thrownMessage } from "./ThrownMessage.ts";

export interface CustomPredicateShape {
  /**
   * Which implementation this is — same purpose and the same "nothing may
   * branch on it" rule as {@link AttributeResolverShape.name}.
   */
  readonly name?: string | undefined;
  /**
   * Evaluates the named predicate.
   *
   * `params` is whatever `hasCustom`'s caller passed, handed over exactly as
   * decoded from the policy — this service, not the policy tree, is where a
   * caller validates its shape.
   *
   * An implementation is not required to fail cleanly. `PortAccess.ts`'s
   * custom read (`LEAF_READS.HasCustom`, through `readLeaf`) catches a defect
   * from this call and converts it into
   * this same `CustomPredicateError` — its `reason` then renders the defect
   * (`causeMessage`: its `Cause.pretty` text, or the died value's own text when
   * that cannot render), the same way it already renders an unregistered name as
   * a sentence, so a predicate that dies with any value ends as a typed error
   * and never a defect — matching `AttributeResolverShape.resolve`'s own contract;
   * see its doc comment for why (issue #100).
   */
  readonly evaluate: (
    name: string,
    subject: AuthSubject,
    resource: Resource | undefined,
    params: unknown,
  ) => Effect.Effect<boolean, CustomPredicateError>;
}

export class CustomPredicate extends Context.Service<
  CustomPredicate,
  CustomPredicateShape
>()("qadi/CustomPredicate") {
  /** One-step accessor. `use` requires its callback to return an Effect. */
  static readonly evaluate = (
    name: string,
    subject: AuthSubject,
    resource: Resource | undefined,
    params: unknown,
  ) => CustomPredicate.use((r) => r.evaluate(name, subject, resource, params));
}

/** The custom predicate's request: what `evaluate` receives, positionally. */
type CustomArgs = [
  name: string,
  subject: AuthSubject,
  resource: Resource | undefined,
  params: unknown,
];

/**
 * What the custom-predicate span says (BEH-QD-227). The registered name is
 * recorded; `params` never are, since they are arbitrary caller data.
 */
const customSpan = portSpan({
  question: spanStruct(
    { name: Schema.optionalKey(Schema.String), ...sharedQuestionFields },
    { name: "qadi.custom_predicate", ...sharedQuestionKeys },
  ),
  answer: spanStruct({ answer: Schema.optionalKey(Schema.Boolean) }, { answer: "qadi.answer" }),
  pose: ([name, subject]: CustomArgs) => ({ name, subjectId: subject.id }),
  disclose: (answer: boolean) => ({ answer }),
});

/**
 * What the custom-predicate question and answer look like on a wire (ARCH-31).
 *
 * **The subject is its id and nothing else.** The serving side builds the
 * request with the *session's* `AuthSubject`, so a predicate is handed the
 * session's roles and attributes and never a client's description of them.
 * `resource` and `params` are JSON, refused (never thrown) where they hold a
 * `Set`, a function or a cycle; an absent `params` is absent on the wire too, because
 * `portWire` drops a member `toQuestion` states as `undefined`.
 */
const customWire = portWire({
  question: Schema.Struct({
    subjectId: SubjectIdSchema,
    name: Schema.String,
    resource: Schema.optionalKey(Schema.Record(Schema.String, Schema.Json)),
    params: Schema.optionalKey(Schema.Json),
  }),
  answer: Schema.Boolean,
  toQuestion: ([name, subject, resource, params]: CustomArgs) => {
    const wireResource =
      resource === undefined
        ? Result.succeed(undefined)
        : toJsonRecord(resource, WIRE_MAX_DEPTH);
    const wireParams = params === undefined ? Result.succeed(undefined) : toJson(params, WIRE_MAX_DEPTH);
    return Result.flatMap(wireResource, (resourceJson) =>
      Result.map(wireParams, (paramsJson) => ({
        subjectId: subject.id,
        name,
        resource: resourceJson,
        params: paramsJson,
      })),
    );
  },
  fromQuestion: (question, subject): CustomArgs => [
    question.name,
    subject,
    question.resource,
    question.params,
  ],
  ...sameAnswer<boolean>(),
});

/**
 * The request `HasCustom` puts to this port: the name the leaf names, handed
 * the subject and the resource of the site and the leaf's params exactly as
 * decoded.
 *
 * The only place this leaf becomes a request (ARCH-70, ADR-QD-134).
 */
const customAsks = {
  HasCustom: (
    leaf: LeafOf["HasCustom"],
    site: ReadSite,
  ): [name: string, subject: AuthSubject, resource: Resource | undefined, params: unknown] => [
    leaf.name,
    site.subject,
    site.resource,
    leaf.params,
  ],
};

/**
 * A host serves predicates only from a required allowlist.
 *
 * A predicate name is a client-chosen resource, and what it runs is the host's
 * own code, so a declaration must list every name it serves and an empty list
 * admits nothing. Only `HasCustom` reads this port.
 */
const customServing: PortServingFacet<
  "CustomPredicate",
  [name: string, subject: AuthSubject, resource: Resource | undefined, params: unknown]
> = {
  allowlist: "required",
  asked: ([name]) => name,
  admitted: (declaration) => declaration.names,
  declare: ({ names }) => ({ CustomPredicate: { names } }),
};

/**
 * Resolves from a static table of named predicate functions.
 *
 * A name absent from `table` **fails** rather than denies: unlike
 * `CustomPredicateNone`'s blanket absence, a populated table missing one
 * entry is a wiring mistake — most likely a typo in `hasCustom`'s `name` —
 * and "failure is not denial" applies to a misconfigured registry exactly as
 * it does to a broken attribute lookup. A name the table does not own, an
 * inherited `Object.prototype` member included, is unregistered.
 */
export const customPredicateFromRecord = (
  table: {
    readonly [name: string]: (
      subject: AuthSubject,
      resource: Resource | undefined,
      params: unknown,
    ) => Effect.Effect<boolean, CustomPredicateError>;
  },
): Layer.Layer<CustomPredicate> =>
  Layer.succeed(CustomPredicate, {
    name: "customPredicateFromRecord",
    evaluate: (name, subject, resource, params) => {
      const registered = ownValue(table, name);
      return registered === undefined
        ? Effect.fail(
            new CustomPredicateError({
              name,
              reason: "no predicate is registered under this name",
            }),
          )
        : registered(subject, resource, params);
    },
  });

/** The span a read of this port opens; `PortSpanOf` (`Ports.ts`) reads it back. */
const customSpanName = "qadi.hasCustom";

/**
 * The custom-predicate port, described once (`PortDescription.ts`).
 *
 * **The one port that states its own `key` and `defect`.** The other four are
 * built with `makePortDescription`, which derives both (ADR-QD-133); this one
 * is not, for two reasons. A request is keyed by everything the predicate
 * receives — the subject's id, the name, the params, the resource and the rest
 * of the subject, its roles, permissions and attributes — through
 * `requestKey`, the injective, budgeted request key `PortKey.ts` defines and
 * documents (a subject that cannot be read, a throwing getter or a `null`, is an
 * `Unreadable` refusal at the request root, never a throw), whereas the wire
 * question carries only the subject's id and JSON `resource` and `params`; so a what-if that drops a role, or a simulation
 * that edits the resource, never replays an answer given to a different
 * question (ARCH-45 I1), and a key derived from the question could not say so.
 * And `CustomPredicateError` has no `cause` field, so `failure` renders the
 * cause into `reason` (`thrownMessage`: a string stays as it is, a replayed outage
 * or a scripted `"down"`, an `Error` gives its message, anything else its `String`
 * form) and `defect` renders a defect with `causeMessage` — what `PortAccess.ts`
 * always did (ARCH-10), its `Cause.pretty` text, but total — where the derived
 * defect is the failure of the squashed cause.
 */
export const customPredicatePort: PortDescription<
  "CustomPredicate",
  CustomPredicate,
  CustomPredicateShape,
  [name: string, subject: AuthSubject, resource: Resource | undefined, params: unknown],
  boolean,
  CustomPredicateError,
  [name: string, subject: AuthSubject, resource: Resource | undefined, params: unknown],
  typeof customSpan,
  typeof customAsks,
  typeof customSpanName,
  { readonly [name: string]: boolean }
> = {
  port: "CustomPredicate",
  method: "evaluate",
  span: customSpanName,
  attributes: customSpan,
  asks: customAsks,
  wire: customWire,
  serving: customServing,
  service: CustomPredicate,
  invoke: (shape) => (name, subject, resource, params) =>
    shape.evaluate(name, subject, resource, params),
  make: (name, call) => ({ name, evaluate: call }),
  failure: ([name], cause) => new CustomPredicateError({ name, reason: thrownMessage(cause) }),
  defect: ([name], cause) => new CustomPredicateError({ name, reason: causeMessage(cause) }),
  key: ([name, subject, resource, params]) =>
    readGuarded([], () => [
      subject.id,
      name,
      params,
      resource,
      {
        roles: subject.roles,
        permissions: subject.permissions,
        attributes: subject.attributes,
      },
    ]).pipe(Result.flatMap(requestKey)),
  none: { name: "CustomPredicateNone", answer: false },
  fixture: (answers) =>
    customPredicateFromRecord(Record.map(answers, (answer) => () => Effect.succeed(answer))),
};

/**
 * Registers nothing.
 *
 * The default. Every name denies — the same fail-closed shape as
 * `AttributeResolverNone`. This is a `succeed`, not a `fail`, for the same
 * reason: an application that never reaches for `hasCustom` should be able to
 * wire this in and never observe it again. Derived from
 * {@link customPredicatePort}'s `none` (ADR-QD-040).
 */
export const CustomPredicateNone: Layer.Layer<CustomPredicate> = nonePort(customPredicatePort);

/**
 * Wraps a registry layer so every `evaluate` call retries on
 * `CustomPredicateError` under the given schedule before surfacing it.
 *
 * The same wrapper as `attributeResolverRetrying` — see its own doc comment
 * for why this is additive rather than a change to `CustomPredicateShape`.
 * Both annotate `qadi.attempts` on the caller's span and count failed
 * attempts in `portRetriesTotal`, derived from the port's description by
 * `PortDerivation.ts`'s `retryingPort`. Until ARCH-10 this one did neither,
 * while this comment claimed it mirrored the attribute wrapper exactly.
 */
export const customPredicateRetrying: (
  schedule: Schedule.Schedule<unknown, CustomPredicateError>,
) => (layer: Layer.Layer<CustomPredicate>) => Layer.Layer<CustomPredicate> =
  retryingPort(customPredicatePort);

/**
 * Wraps a registry layer so no more than `permits` calls to `evaluate` run at
 * once, queuing the rest — `attributeResolverBounded` for this port.
 *
 * `permits` that is not a positive integer fails construction with
 * {@link InvalidBoundedPermits} rather than building a layer that deadlocks
 * every call. Derived by `PortDerivation.ts`'s `boundedPort`.
 */
export const customPredicateBounded: (
  permits: number,
) => (
  layer: Layer.Layer<CustomPredicate>,
) => Layer.Layer<CustomPredicate, InvalidBoundedPermits> = boundedPort(customPredicatePort);

/**
 * Wraps a registry layer so an `evaluate` call that does not settle within
 * `duration` fails with a typed `CustomPredicateError` — its `reason` the
 * deadline message — instead of holding its caller open:
 * `attributeResolverTimingOut` for this port (see its doc comment for the
 * composition order), counting in `portTimeoutsTotal`. A registered predicate
 * calling out to a slow service had no library-provided deadline until every
 * port had this wrapper (ARCH-10 E1).
 */
export const customPredicateTimingOut: (
  duration: Duration.Input,
) => (layer: Layer.Layer<CustomPredicate>) => Layer.Layer<CustomPredicate> =
  timingOutPort(customPredicatePort);
