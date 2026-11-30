import { assert } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as Metric from "effect/Metric";
import * as References from "effect/References";
import * as Tracer from "effect/Tracer";
import * as FastCheck from "fast-check";
import { attributeResolverPort } from "../src/AttributeResolver.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { makeSubject } from "../src/AuthSubject.ts";
import { currentSubjectLayer } from "../src/CurrentSubject.ts";
import type { ActedResult } from "../src/DecisionHistory.ts";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import type { EvaluationServices, StandingEvaluationServices } from "../src/EvaluationServices.ts";
import { evaluationEnvironment } from "../src/EvaluationEnvironment.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import type { LeafOf } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { portsLayer } from "../src/Ports.ts";
import type { PortOverrides } from "../src/Ports.ts";
import type { RelatedResult } from "../src/RelationshipResolver.ts";
import { relationshipResolverPort } from "../src/RelationshipResolver.ts";
import type { Resource } from "../src/Resource.ts";

/** Everything an evaluation needs — `EvaluationServices`, under the name these tests use. */
export type QadiServices = EvaluationServices;

/**
 * A fully-wired evaluation environment with deterministic identifiers.
 *
 * Every port sits at its fail-closed default unless `overrides` names it,
 * keyed by port name (`{ AttributeResolver: … }`). Built from the port
 * registry (`portsLayer`, `Ports.ts`), as `@qadi/testing`'s
 * `qadiReviewLayer` is: this helper used to hand-copy that package's body —
 * `@qadi/core` cannot depend on `@qadi/testing`, which depends on it — and
 * nothing caught one copy going stale without the other. Now neither lists
 * the ports, and both are the same core builder (`evaluationEnvironment`), so a
 * port added to the registry reaches both without an edit.
 */
export const testLayer = (
  subject: AuthSubject,
  overrides?: PortOverrides,
): Layer.Layer<QadiServices> =>
  Layer.merge(currentSubjectLayer(subject), subjectSetLayer(overrides));

/**
 * The same environment with **no** current subject.
 *
 * Subject-set evaluation supplies its own per element, so requiring one here
 * would let a test pass while the public signature asked for a value that could
 * not affect any answer (ADR-QD-022).
 */
export const subjectSetLayer = (
  overrides?: PortOverrides,
): Layer.Layer<StandingEvaluationServices> =>
  evaluationEnvironment({
    ports: portsLayer(overrides),
    idPrefix: "eval",
    clock: Layer.empty,
    shadow: "none",
  });

/**
 * Same shape as `@qadi/testing`'s `Fixtures.ts` `subjectWith`, and for the
 * same circular-import reason `testLayer` above cross-references — but the
 * default `id` deliberately differs (`"u1"` here, `"test-subject"` there).
 * Neither default is wrong on its own; a test relying on the specific string
 * rather than passing `id` explicitly is the thing to fix if the two ever
 * need to agree.
 */
export const subjectWith = (config: {
  readonly id?: string;
  readonly roles?: ReadonlyArray<string>;
  readonly permissions?: ReadonlyArray<`${string}:${string}`>;
  readonly attributes?: Readonly<Record<string, unknown>>;
}): AuthSubject =>
  makeSubject({
    id: config.id ?? "u1",
    roles: config.roles ?? [],
    permissions: config.permissions ?? [],
    attributes: config.attributes ?? {},
  });

/**
 * A `Tracer` that replaces whatever is ambient and records every span it
 * sees. Provide it anywhere the evaluations to be watched will run, then read
 * `spans` afterward.
 *
 * The identical implementation `@qadi/testing`'s `CollectingTracer.ts`
 * exports, hand-copied here rather than imported for the same
 * circular-import reason `testLayer`/`subjectWith` above cross-reference:
 * `@qadi/core` cannot depend on `@qadi/testing`, which depends on it.
 * `scripts/check-house-style.mjs`'s `test-helper-twin` rule fails when the two
 * bodies differ, so a divergence is a gate failure rather than a span this
 * file's own tests quietly stopped seeing.
 */
export const collectingTracer = (spans: Array<Tracer.Span>): Layer.Layer<never> =>
  Layer.succeed(
    Tracer.Tracer,
    Tracer.make({
      span: (options) => {
        const span = new Tracer.NativeSpan(options);
        spans.push(span);
        return span;
      },
    }),
  );

/**
 * The attribute record of the first span with this name, which must exist.
 *
 * One reading of a {@link collectingTracer}'s spans, shared by every span test, so
 * a test states which span and what it carries and never how to find it.
 */
export const attributesOf = (spans: ReadonlyArray<Tracer.Span>, name: string) => {
  const span = spans.find((s) => s.name === name);
  assert.isDefined(span);
  return Object.fromEntries(span?.attributes ?? []);
};

/** The attribute record of every span with this name, in span order. */
export const allAttributesOf = (spans: ReadonlyArray<Tracer.Span>, name: string) =>
  spans.filter((s) => s.name === name).map((s) => Object.fromEntries(s.attributes));

/**
 * Gives an effect its own `MetricRegistry` for the duration of a test.
 *
 * The identical implementation `@qadi/testing`'s `IsolatedMetrics.ts` exports,
 * a twin for the same circular-import reason as {@link collectingTracer}, and
 * held equal to it by `scripts/check-house-style.mjs`'s `test-helper-twin` rule.
 *
 * At effect 4.0.0 the registry owns the series and is looked up on every update,
 * so a fresh `MetricRegistry` alone isolates a metric already touched elsewhere;
 * `v4-api-smoke.test.ts` pins that fact. (Earlier builds of `effect/Metric` memoised an
 * untagged metric's hooks on the metric object, which is what a
 * `CurrentMetricAttributes` override used to defeat; nothing needs it now.) It
 * cannot isolate an off-fiber write such as `@qadi/react`'s hydration counters,
 * which land in the default registry whatever the fiber carries.
 */
export const isolatedMetrics = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R> => Effect.provideService(effect, Metric.MetricRegistry, new Map());

/** One recorded log line (the twin of `@qadi/testing`'s `CapturedLog`). */
export interface CapturedLog {
  readonly message: unknown;
  readonly level: string;
  readonly annotations: Readonly<{ readonly [key: string]: unknown }>;
}

/**
 * A logger that replaces whatever is ambient and records every line it sees.
 *
 * The identical implementation `@qadi/testing`'s `CollectingLogger.ts` exports,
 * a twin for the same circular-import reason as {@link collectingTracer}.
 */
export const collectingLogger = (): {
  readonly lines: ReadonlyArray<CapturedLog>;
  readonly layer: Layer.Layer<never>;
} => {
  const lines: Array<CapturedLog> = [];
  const layer = Logger.layer([
    Logger.make((options) => {
      lines.push({
        message: options.message,
        level: options.logLevel,
        annotations: options.fiber.getRef(References.CurrentLogAnnotations),
      });
    }),
  ]);
  return { lines, layer };
};

/**
 * How many scheduler turns {@link forkAndSettle}/{@link forkAllAndSettle} yield
 * before assuming every forked fiber has reached whatever it is blocked on.
 *
 * A magic number in name only: it is the one place this test suite's
 * blocking-resolver tests (`CustomPredicate.test.ts`, `Qadi.test.ts`, and
 * this file's own callers) tune it, rather than each
 * inlining its own copy of the loop and its own guess at how many turns are
 * enough.
 */
const SETTLE_TURNS = 20;

/**
 * Forks `effect`, yields enough scheduler turns for it to run up to whatever
 * it is blocked on, then returns the fiber — still running, not yet joined.
 * The caller opens whatever gate they are blocked on and joins it afterward.
 */
export const forkAndSettle = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  Effect.gen(function* () {
    const fiber = yield* Effect.forkChild(effect);
    for (let i = 0; i < SETTLE_TURNS; i++) yield* Effect.yieldNow;
    return fiber;
  });

/**
 * Forks every effect in `effects`, yields enough scheduler turns for all of
 * them to run up to whatever they are blocked on, then returns the fibers —
 * still running, not yet joined. The caller opens whatever gate they are
 * blocked on and joins them afterward.
 */
export const forkAllAndSettle = <A, E, R>(effects: ReadonlyArray<Effect.Effect<A, E, R>>) =>
  Effect.gen(function* () {
    const fibers = yield* Effect.forEach(effects, (e) => Effect.forkChild(e));
    for (let i = 0; i < SETTLE_TURNS; i++) yield* Effect.yieldNow;
    return fibers;
  });

// ---------------------------------------------------------------------------
// ARCH-02 — tree arbitraries and chain builders
// ---------------------------------------------------------------------------

const fieldsOption: FastCheck.Arbitrary<{ readonly fields?: ReadonlyArray<string> }> =
  FastCheck.oneof(
    FastCheck.constant({}),
    FastCheck.constant({ fields: [] }),
    FastCheck.constant({ fields: ["title", "body"] }),
  );

const customLeaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
  fieldsOption.map((o) => P.hasCustom("isOwner", undefined, o)),
  FastCheck.constant(P.hasCustom("quota", { limit: 3 })),
);

/**
 * One generator per `Policy` tag, keyed by tag so a new tag is a compile error
 * here too. Composites take the recursive position as an argument.
 */
const policyBuilders = (
  node: FastCheck.Arbitrary<P.Policy>,
): Record<P.Policy["_tag"], FastCheck.Arbitrary<P.Policy>> => ({
  HasRole: fieldsOption.map((o) => P.hasRole("editor", o)),
  HasPermission: fieldsOption.map((o) => P.hasPermission(permission("doc", "read"), o)),
  HasAttribute: fieldsOption.map((o) => P.hasAttribute("seniority", M.gte(3), o)),
  HasResourceAttribute: fieldsOption.map((o) =>
    P.hasResourceAttribute("ownerId", M.eq(M.subjectId()), o),
  ),
  HasRelationship: fieldsOption.map((o) => P.hasRelationship("owner", o)),
  HasAction: fieldsOption.map((o) => P.hasAction("read", o)),
  HasActed: fieldsOption.map((o) => P.hasActed("raised", o)),
  HasNotActed: fieldsOption.map((o) => P.hasNotActed("approved", { scope: "Any", ...o })),
  HasCustom: customLeaf,
  HasSignature: fieldsOption.map((o) => P.hasSignature("approved", o)),
  AllOf: FastCheck.array(node, { maxLength: 3 }).map((ps) => P.allOf(ps)),
  AnyOf: FastCheck.array(node, { maxLength: 3 }).map((ps) => P.anyOf(ps)),
  Rules: FastCheck.tuple(
    FastCheck.array(
      FastCheck.tuple(node, FastCheck.boolean()).map(([c, permits]) =>
        permits ? P.permitWhen(c) : P.denyWhen(c),
      ),
      { maxLength: 3 },
    ),
    FastCheck.constantFrom<P.Combining>("FirstApplicable", "PermitOverrides", "DenyOverrides"),
  ).map(([rs, combining]) => P.rules(rs, { combining })),
  Not: node.map(P.not),
  Obliged: node.map((p) => P.obliged(obligation("audit.log"), p)),
  Labeled: node.map((p) => P.labeled("l", p)),
});

/** The tags that name a condition and hold no policy: what `draws: "answers"` replaces. */
type LeafTag = Exclude<P.Policy["_tag"], "AllOf" | "AnyOf" | "Rules" | "Not" | "Obliged" | "Labeled">;

/**
 * The leaves `draws: "answers"` uses, keyed by leaf tag so a new leaf tag is a compile error
 * here too. Each can come back undetermined when {@link AnswerWorld} says so: a relationship
 * nobody confirms, an acted question with no history, a reference the subject does not carry
 * and a cell that is `null`, text or not finite. Every leaf names an attribute, event or
 * relation that {@link answerWorldLayer} answers.
 *
 * The attribute leaves also draw the composite matchers (`someMatch`, `everyMatch`, `size`,
 * `fieldMatch`) over the arrays and the object a world holds. A composite is where an inner
 * answer can be lost: an inner reference the subject does not carry, or an element that cannot
 * be compared, is read by the composite and not by the leaf that holds it (ADR-QD-214's
 * Consequences), so a generator that drew none would never meet the case.
 */
const answerLeaves: Record<LeafTag, FastCheck.Arbitrary<P.Policy>> = {
  HasRole: FastCheck.constantFrom("member", "admin").map((r) => P.hasRole(r)),
  HasPermission: FastCheck.constant(P.hasPermission(permission("doc", "read"))),
  HasAttribute: FastCheck.oneof(
    FastCheck.constant(P.hasAttribute("clearance", M.gte(3))),
    FastCheck.constantFrom(
      M.someMatch(M.gte(3)),
      M.everyMatch(M.gte(3)),
      M.someMatch(M.eq(M.subject("manager"))),
      M.everyMatch(M.eq(M.subject("manager"))),
      M.size(M.eq(M.subject("manager"))),
      M.size(M.gte(2)),
    ).map((m) => P.hasAttribute("clearance", m)),
  ),
  HasResourceAttribute: FastCheck.oneof(
    FastCheck.constantFrom(M.gte(3), M.lt(3)).map((m) => P.hasResourceAttribute("level", m)),
    FastCheck.constantFrom(M.eq(M.subject("manager")), M.eq(M.subjectId())).map((m) =>
      P.hasResourceAttribute("ownerId", m),
    ),
    FastCheck.constantFrom(
      M.someMatch(M.gte(3)),
      M.everyMatch(M.lt(3)),
      M.someMatch(M.eq(M.subject("manager"))),
      M.size(M.eq(M.subject("manager"))),
    ).map((m) => P.hasResourceAttribute("scores", m)),
    FastCheck.constantFrom(
      M.fieldMatch("ownerId", M.eq(M.subject("manager"))),
      M.fieldMatch("ownerId", M.gte(3)),
    ).map((m) => P.hasResourceAttribute("meta", m)),
  ),
  HasRelationship: FastCheck.constant(P.hasRelationship("blocked")),
  HasAction: FastCheck.constant(P.hasAction("read")),
  HasActed: FastCheck.constant(P.hasActed("flagged", { scope: "Any" })),
  HasNotActed: FastCheck.constant(P.hasNotActed("cleared", { scope: "Any" })),
  HasCustom: customLeaf,
  HasSignature: FastCheck.constant(P.hasSignature("approved", { scope: "Any" })),
};

/**
 * Every one of the 16 `Policy` tags is reachable.
 *
 * `draws` says what the leaves are drawn to be. `"shapes"` (the default, and what the
 * option's absence means) draws the leaf shapes the evaluator is walked over and is
 * unchanged, so every seeded property keeps sampling the policies it always has.
 * `"answers"` draws leaves that can come back undetermined under {@link answerWorldLayer}:
 * INV-QD-018 was broken three times by generators that never drew the case that breaks it,
 * and a deny row whose condition cannot be established is such a case.
 */
export const policyArbitrary = (options?: {
  readonly maxDepth?: number;
  readonly draws?: "shapes" | "answers";
}): FastCheck.Arbitrary<P.Policy> =>
  FastCheck.letrec<{ node: P.Policy }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth: options?.maxDepth ?? 4, withCrossShrink: true },
      ...Object.values(
        options?.draws === "answers"
          ? { ...policyBuilders(tie("node")), ...answerLeaves }
          : policyBuilders(tie("node")),
      ),
    ),
  })).node;

/** A value a column or attribute can hold in a world: a number, text, or `null`. */
type Cell = number | string | null;

/**
 * What the ports answer for one evaluation under `draws: "answers"`.
 *
 * An absent value is a property that is missing, never one written as `undefined`: a
 * missing `manager` is a subject that does not carry one, and a missing `level` is a
 * resource with no `level` key, which is not the same as `level: null`.
 *
 * `clearance` is a cell or an array of cells, so the composite matchers meet elements that
 * hold, elements that do not, `null`, text and no element at all. `scores` (an array of cells)
 * and `meta` (an object whose `ownerId` is a cell or missing) are the resource's own keys for
 * the same reason, and `answerWorldResource` spreads them when present.
 */
export interface AnswerWorld {
  readonly related: RelatedResult;
  readonly acted: ActedResult;
  readonly clearance?: Cell | ReadonlyArray<Cell>;
  readonly level?: Cell;
  readonly manager?: string;
  readonly scores?: ReadonlyArray<Cell>;
  readonly meta?: { readonly ownerId?: Cell };
}

/** Arrays that mix passing, failing, `null` and text elements, and the empty one. */
const cellArrays: FastCheck.Arbitrary<ReadonlyArray<Cell>> = FastCheck.constantFrom<
  ReadonlyArray<Cell>
>([4, 1], [4, 4], [1, null], ["3", 4], [1, 1], []);

/** Every answer a world can give, with each optional value drawn present or absent. */
export const answerWorldArbitrary: FastCheck.Arbitrary<AnswerWorld> = FastCheck.record(
  {
    related: FastCheck.constantFrom<RelatedResult>("Related", "Unrelated", "Unknown"),
    acted: FastCheck.constantFrom<ActedResult>("Acted", "NotActed", "Unknown"),
    clearance: FastCheck.oneof(FastCheck.constantFrom<Cell>(4, 1, null, "3"), cellArrays),
    level: FastCheck.constantFrom<Cell>(4, 1, null, "3", Number.NaN),
    manager: FastCheck.constant("u-2"),
    scores: cellArrays,
    meta: FastCheck.record(
      { ownerId: FastCheck.constantFrom<Cell>("u-2", 4, null, "3") },
      { requiredKeys: [] },
    ),
  },
  { requiredKeys: ["related", "acted"] },
);

/**
 * The environment a world describes: the subject carries `manager` when the world has one,
 * and each port answers what the world holds, whatever it is asked.
 */
export const answerWorldLayer = (world: AnswerWorld): Layer.Layer<QadiServices> =>
  testLayer(
    subjectWith({
      id: "u1",
      roles: ["member"],
      attributes: world.manager === undefined ? {} : { manager: world.manager },
    }),
    {
      AttributeResolver: scriptedPort(attributeResolverPort, (_subjectId, attribute) =>
        PortReply.answer(attribute === "clearance" ? world.clearance : undefined),
      ).layer,
      RelationshipResolver: scriptedPort(relationshipResolverPort, () =>
        PortReply.answer(world.related),
      ).layer,
      DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.answer(world.acted)).layer,
    },
  );

/**
 * The resource a world describes: `r1`, owned by `u-2`, with a `level`, `scores` and `meta`
 * only when the world has one.
 */
export const answerWorldResource = (world: AnswerWorld): Resource => ({
  id: "r1",
  ownerId: "u-2",
  ...(world.level === undefined ? {} : { level: world.level }),
  ...(world.scores === undefined ? {} : { scores: world.scores }),
  ...(world.meta === undefined ? {} : { meta: world.meta }),
});

/**
 * A node composed into a parent that references the *same object* two or three
 * times, which pins identity-memo behaviour.
 */
export const sharedPolicyArbitrary: FastCheck.Arbitrary<P.Policy> = policyArbitrary({
  maxDepth: 3,
}).chain((x) =>
  FastCheck.constantFrom(
    P.allOf([x, P.not(x), x]),
    P.anyOf([x, x]),
    P.rules([P.permitWhen(x), P.denyWhen(x)]),
    P.labeled("shared", P.allOf([x, x, x])),
  ),
);

const valueRefArbitrary: FastCheck.Arbitrary<M.ValueRef> = FastCheck.oneof(
  FastCheck.constant(M.subject("team")),
  FastCheck.constant(M.subjectId()),
  FastCheck.constant(M.resource("ownerId")),
  FastCheck.constant(M.action()),
  FastCheck.constant(M.literal(1)),
);

/** Every one of the 12 `Matcher` tags (and all five `ValueRef` tags) is reachable. */
export const matcherArbitrary = (maxDepth: number): FastCheck.Arbitrary<M.Matcher> => {
  const builders = (
    node: FastCheck.Arbitrary<M.Matcher>,
  ): Record<M.Matcher["_tag"], FastCheck.Arbitrary<M.Matcher>> => ({
    Eq: valueRefArbitrary.map(M.eq),
    Neq: valueRefArbitrary.map(M.neq),
    Dominates: valueRefArbitrary.map(M.dominates),
    In: FastCheck.constant(M.inArray([1, 2, "a"])),
    Exists: FastCheck.constant(M.exists()),
    Gte: FastCheck.constant(M.gte(3)),
    Lt: FastCheck.constant(M.lt(3)),
    Contains: FastCheck.constant(M.contains("x")),
    FieldMatch: node.map((m) => M.fieldMatch("a", m)),
    SomeMatch: node.map(M.someMatch),
    EveryMatch: node.map(M.everyMatch),
    Size: node.map(M.size),
  });
  return FastCheck.letrec<{ node: M.Matcher }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth, withCrossShrink: true },
      ...Object.values(builders(tie("node"))),
    ),
  })).node;
};

/** An n-deep single-child chain, built iteratively so building cannot overflow. */
export const chain = <T>(wrap: (inner: T) => T, n: number, leaf: T): T => {
  let current = leaf;
  for (let i = 0; i < n; i++) current = wrap(current);
  return current;
};

/**
 * A policy leaf, narrowed to its own node type.
 *
 * The smart constructors (`P.hasActed`, …) return `Policy`, the whole union, and
 * a port read takes the one node it answers (`LeafOf`, ARCH-70), so a test that
 * builds a leaf with a constructor narrows it here, with a guard and without a
 * cast. A leaf built as another tag is a test-writing mistake and throws.
 */
export const leafOf = <T extends P.Policy["_tag"]>(tag: T, policy: P.Policy): LeafOf[T] => {
  const isTag = (candidate: P.Policy): candidate is LeafOf[T] => candidate._tag === tag;
  if (isTag(policy)) return policy;
  throw new Error(`expected a ${tag} leaf, built a ${policy._tag}`);
};

/**
 * A thrown value that can be neither stringified nor asked for its message.
 *
 * The one hostile value the thrown-value tests share (ADR-QD-182): both its
 * `toString` and its `message` getter throw, so a copy of `thrownMessage` that
 * guards only one of them fails here.
 */
export const hostile = {
  toString(): string {
    throw new Error("toString threw");
  },
  get message(): string {
    throw new Error("message threw");
  },
};

/** An `Error` whose `message` getter throws, so `String` of it throws too. */
export const hostileError = Object.defineProperty(new Error("unread"), "message", {
  get(): string {
    throw new Error("message threw");
  },
});

/** One value a closed-union policy field can carry in process, with how a sentence shows it. */
export interface OutsideUnion {
  /** The value's JSON text, or `undefined` for the value that is no JSON at all. */
  readonly label: string | undefined;
  readonly value: unknown;
  /** What `renderExplanation` prints for it: a string quoted, an object named, anything else as `String` does. */
  readonly shown: string;
}

/**
 * Every value a closed-union policy field can hold that is no member of the union.
 *
 * Decode rejects each of them (ADR-QD-006), so only a policy built in code carries one:
 * an unknown string, the keys `Object.prototype` supplies, the empty string, the near
 * miss in the other case, and a value that is not a string at all. Each `value` comes
 * out of `JSON.parse`, never a cast, and the last is the `absent` key of a parsed
 * object, which is `undefined` as an untyped caller leaves a field out.
 */
export const OUTSIDE_UNION: ReadonlyArray<OutsideUnion> = [
  { label: '"Xor"', value: JSON.parse('"Xor"'), shown: '"Xor"' },
  { label: '"deny"', value: JSON.parse('"deny"'), shown: '"deny"' },
  { label: '""', value: JSON.parse('""'), shown: '""' },
  { label: '"toString"', value: JSON.parse('"toString"'), shown: '"toString"' },
  { label: '"constructor"', value: JSON.parse('"constructor"'), shown: '"constructor"' },
  { label: '"__proto__"', value: JSON.parse('"__proto__"'), shown: '"__proto__"' },
  { label: '"hasOwnProperty"', value: JSON.parse('"hasOwnProperty"'), shown: '"hasOwnProperty"' },
  { label: "42", value: JSON.parse("42"), shown: "42" },
  { label: "true", value: JSON.parse("true"), shown: "true" },
  { label: "{}", value: JSON.parse("{}"), shown: "an object" },
  { label: "null", value: JSON.parse("null"), shown: "null" },
  { label: undefined, value: JSON.parse("{}").absent, shown: "undefined" },
];

/**
 * An array of `length` with holes everywhere but the listed indexes: not an array of
 * `undefined`, which `Array.prototype.some` and `.every` do visit.
 */
export const sparseArray = (
  length: number,
  present: ReadonlyArray<readonly [number, unknown]> = [],
): ReadonlyArray<unknown> => {
  const xs: Array<unknown> = [];
  xs.length = length;
  for (const [index, value] of present) xs[index] = value;
  return xs;
};
