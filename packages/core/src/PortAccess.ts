/**
 * Every port read either interpreter makes, and the one body they all run:
 * its question, span, call metric and defect mapping.
 *
 * `evaluate` and `toPredicate` are two interpreters over one policy tree
 * (ADR-QD-024). Before this module they agreed about *how to ask a port* only by
 * convention: the evaluator read each port through a traced, counted,
 * defect-mapped wrapper and the translator re-implemented two of those reads
 * bare, so a port that threw reached `toPredicate`'s caller as a defect while the
 * same port reached `evaluate`'s caller as a typed error (issue #100, and
 * ARCH-01's E4/E6). Each read lives here once, and each interpreter keeps only
 * what is genuinely its own: what to do with the answer.
 *
 * Every read is an entry of one table keyed by the leaf's tag (`LEAF_READS`,
 * read through `readLeaf`), and each entry is its port's own named `Effect.fn`
 * that owns its span (the attribute entry calls `resolveAttribute` on a miss).
 * It takes the policy leaf it answers and builds its request through the port's
 * description (`asks`, the one statement of what a leaf asks, ARCH-70), then
 * runs `readPort` (ADR-QD-109), a plain function that opens no span of its
 * own, or `readScoped` for a port whose question can be about one resource,
 * which routes on its port's need, the type its leaves' `LEAF_NEEDS` rows
 * compute. A host answering
 * another process (`servePortRead`) runs the same body under the port's span, so
 * a served span is a local one of the same request apart from `qadi.interpreter`.
 *
 * Deliberately out of the barrel (AGENTS.md §9): scaffolding shared by the two
 * interpreters, like `PortDerivation.ts`, and not importable from outside
 * `@qadi/core` (ADR-QD-099).
 *
 * The per-port facts a read needs — the span it opens, the question and answer
 * it annotates and the typed error a defect becomes — come from each port's
 * description (`PortDescription.ts`, ADR-QD-094), so no port's error class,
 * span name or span key is spelled here. The defect *rule* — which causes are
 * converted at all — stays here, in `catchPortDefect` (ADR-QD-077).
 */
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Result from "effect/Result";
import { attributeResolverPort } from "./AttributeResolver.ts";
import type { AuthSubject } from "./AuthSubject.ts";
import { customPredicatePort } from "./CustomPredicate.ts";
import { decisionHistoryPort } from "./DecisionHistory.ts";
import type { MissingResourceId } from "./Errors.ts";
import type { ResourceId } from "./Identity.ts";
import type { LEAF_NEEDS } from "./LeafNeeds.ts";
import { isOwnKey, ownValue } from "./Operand.ts";
import type { LeafOf, ScopedName } from "./PortDescription.ts";
import { portCallsTotal, predicatePortCallsTotal, servedPortCallsTotal } from "./PortMetrics.ts";
import type { Policy } from "./Policy.ts";
import type { PortName } from "./PortName.ts";
import { relationshipResolverPort } from "./RelationshipResolver.ts";
import type { Resource } from "./Resource.ts";
import { isResourceScoped, requireResourceId } from "./ScopedLeaf.ts";
import type {
  AnswerOf,
  ArgsOf,
  AskedOf,
  DescriptionOf,
  ErrorOf,
  PortTypes,
  ServiceOf,
} from "./Ports.ts";
import type { PortInterpreter, SpanFields, SpanStruct, SpanType } from "./PortSpan.ts";
import { annotateSpan } from "./PortSpanEncode.ts";
import { signatureHistoryPort } from "./SignatureHistory.ts";

/**
 * Which interpreter of a policy is asking: the evaluator or the translator.
 *
 * Closed on purpose: it is annotated on every port span (`qadi.interpreter`) and
 * decides which call metric a read counts in, so a new interpreter is a compile
 * error everywhere it is matched rather than a word that silently falls into
 * the wrong series. `"remote"`, the third member of {@link PortInterpreter}, is
 * not an interpreter of a policy at all but a host answering another process
 * (`servePortRead`), and is excluded here so no leaf read can claim it: it is
 * the one word `servePortRead` passes to {@link readPort} itself.
 */
type Interpreter = Exclude<PortInterpreter, "remote">;

/**
 * Annotates the current span with a port's **question**, as its description
 * states it (`PortDescription.attributes`, BEH-QD-227).
 *
 * A plain function, not an `Effect.fn`: it annotates the span the read already
 * opened and must not open one of its own (ADR-QD-073). Called before the port
 * is asked, so a call that fails still leaves a span saying what it was asked.
 * `readScoped` calls it itself for the one thing `readPort` cannot do for it,
 * annotating a question whose resource id is missing, where there is no port
 * call to annotate for (ADR-QD-077, ADR-QD-134).
 */
const annotateQuestion = <Q extends SpanFields>(
  d: { readonly attributes: { readonly question: SpanStruct<Q> } },
  question: SpanType<SpanStruct<Q>>,
): Effect.Effect<void> => annotateSpan(d.attributes.question, question);

/**
 * Annotates the current span with a port's **answer**, as its description's
 * `disclose` projected it — the one path from what a port returned to what a
 * span may say ([INV-QD-044](../../../spec/invariants.md)).
 *
 * Takes the projected fields, not the outcome: the projection is the
 * description's (`disclose(answer, request)`, which reads the request too, so
 * the signature port's span can say what the asker required, ADR-QD-109), and a
 * caller that already holds the description calls it where it holds the types.
 */
const annotateAnswer = <Ans extends SpanFields>(
  d: { readonly attributes: { readonly answer: SpanStruct<Ans> } },
  disclosed: SpanType<SpanStruct<Ans>>,
): Effect.Effect<void> => annotateSpan(d.attributes.answer, disclosed);

/**
 * Converts a port call's defect into its own typed error, leaving an
 * already-typed failure — or an interruption — to pass through unchanged.
 *
 * A port's declared error channel (`AttributeResolveError`, and its four
 * siblings) is a promise about what a *failure* looks like; nothing in that
 * promise said what happens when an adapter throws instead of failing, so a
 * defecting port sailed straight past `Effect.retry` (which only ever sees typed
 * errors) and reached `@qadi/http` as a bare 500 instead of the taxonomy's 502
 * (issue #100). Wrapping every port read in this module with this closes that gap
 * without changing what a well-behaved port already promised.
 *
 * Only a genuine defect is rewritten:
 * - `Cause.hasFails` — the port already failed with its declared error —
 *   passes through via `Effect.failCause`, unchanged, rather than being
 *   wrapped a second time. `retry`, `catchTag`, and everything downstream
 *   must keep seeing exactly the value the port raised.
 * - a cause with no `Fail` reason at all (a pure interruption, or an empty
 *   cause) also passes through unchanged: converting an interruption into an
 *   ordinary typed failure would let a caller's `Effect.retry` retry work
 *   that was deliberately cancelled — worse than the defect this function
 *   exists to catch, and not what "an authorization decision must never
 *   become a defect" (AGENTS.md §4) asks for.
 * - only a cause carrying a `Die` and no `Fail` becomes `onDefect(cause)`.
 *
 * Mirrors `DecisionSinkForwarding.ts`'s `Effect.catchCause` in spirit — a
 * port adapter can die as easily as `send` can — but where that swallows
 * every cause into `void`, a port call must still fail with something a
 * caller's `Effect.retry` can see, so a defect becomes the port's own typed
 * error instead of being silently absorbed.
 */
export const catchPortDefect =
  <E>(onDefect: (cause: Cause.Cause<E>) => E) =>
  <A, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
    effect.pipe(
      Effect.catchCause((cause) =>
        Cause.hasFails(cause) || !Cause.hasDies(cause)
          ? Effect.failCause(cause)
          : Effect.fail(onDefect(cause)),
      ),
    );

/**
 * The call metric a read counts in, by who is asking.
 *
 * Hoisted `Match.type` (§5a): each arm returns a closure over nothing but the
 * port name, and this runs on every port read of either interpreter and of a
 * host answering a remote asker. Total over {@link PortInterpreter}, so a fourth
 * asker is a compile error here rather than a read that counts nowhere.
 */
const countFor: (interpreter: PortInterpreter) => (port: PortName) => Effect.Effect<void> =
  Match.type<PortInterpreter>().pipe(
    Match.when("evaluate", () => (port: PortName) => Metric.update(portCallsTotal, port)),
    Match.when("toPredicate", () => (port: PortName) => Metric.update(predicatePortCallsTotal, port)),
    Match.when("remote", () => (port: PortName) => Metric.update(servedPortCallsTotal, port)),
    Match.exhaustive,
  );

/**
 * The one body of every port read, local or served (ADR-QD-109).
 *
 * In order: annotate the question the description's `pose` states for this
 * request, count the call, ask the port, annotate the answer the description's
 * `disclose` states, and return the answer; a defect in the call or in
 * `disclose` becomes the port's own typed error. A plain function and not an `Effect.fn`, so it opens **no**
 * span of its own: each caller owns the one span its read is named for, the
 * leaf reads through their `Effect.fn(<port>.span)` and `servePortRead`
 * through `Effect.withSpan(d.span)` (ADR-QD-051, AGENTS.md §5, `UNTRACED_BUDGET`
 * untouched).
 *
 * Before it, six reads each carried their own copy of these steps, and a served
 * read a seventh built from the wire's separate projection, so a served
 * signature span lacked the meaning and the match a local one carried, and a
 * store that **threw** instead of failing escaped the defect mapping, because
 * the service method was called outside any effect `catchPortDefect` wrapped.
 *
 * The invocation is `Effect.flatMap(d.service, …)` for that second reason: the
 * method is called *inside* the effect, so a synchronous throw is a defect
 * `catchPortDefect` sees, as it did for the `Service.use` accessors the local
 * reads called. `disclose` runs in an `Effect.tap` under the same mapping, for
 * the same reason: it reads the store's answer, and a malformed one must not
 * escape as a defect. `pose` reads only the request the read itself built, so it
 * stays outside.
 */
const readPort = <K extends PortName>(
  d: DescriptionOf<K>,
  interpreter: PortInterpreter,
  args: ArgsOf<PortTypes[K]>,
): Effect.Effect<AnswerOf<PortTypes[K]>, ErrorOf<PortTypes[K]>, ServiceOf<PortTypes[K]>> =>
  Effect.gen(function* () {
    // Widened to the structural bound: for a port named only by `K`, inference
    // would otherwise settle on one port's fields.
    yield* annotateQuestion<SpanFields>(d, { ...d.attributes.pose(args), interpreter });
    yield* countFor(interpreter)(d.port);
    return yield* Effect.flatMap(d.service, (shape) => d.invoke(shape)(...args)).pipe(
      // Inside the defect mapping: `disclose` reads what the store returned (the
      // signature port's matches its list against the requirement), so a store
      // that answers something `disclose` cannot read throws here, and that is
      // the port's own typed error, not a defect past `answerRemotely`'s "never
      // fails" (WR-01, ADR-QD-109).
      Effect.tap((answer) => annotateAnswer<SpanFields>(d, d.attributes.disclose(answer, args))),
      catchPortDefect((cause) => d.defect(args, cause)),
    );
  });

/**
 * The leaf tags that ask a port about one resource: every tag whose
 * `LEAF_NEEDS` row says `resourceId` is `"Always"` or `"ByScope"`, so a leaf
 * reclassified there changes this set and nothing here restates it.
 */
type ScopedLeafTag = {
  readonly [T in keyof typeof LEAF_NEEDS]: (typeof LEAF_NEEDS)[T]["resourceId"] extends "Never"
    ? never
    : T;
}[keyof typeof LEAF_NEEDS];

/**
 * The ports whose question is about one resource: every port that reads a
 * {@link ScopedLeafTag}, from the leaves its description's `asks` lists.
 *
 * Derived, so a port that starts reading a scoped leaf joins the set and the
 * tables keyed by it ask for its entry (TS2741) instead of a hand-written union
 * being widened by a side effect.
 */
type ScopedPort = {
  readonly [K in PortName]: [keyof PortTypes[K]["asks"] & ScopedLeafTag] extends [never] ? never : K;
}[PortName];

/**
 * A scoped port's request, as far as the site supplied it: what its `asks`
 * build, whose first member every scoped port states a `resourceId` in, possibly
 * absent.
 */
type ScopedRequest<K extends ScopedPort> = AskedOf<PortTypes[K]> &
  readonly [{ readonly resourceId: ResourceId | undefined }];

/** The scoped leaf tags port `K` reads: the tags its `asks` lists whose row is not `"Never"`. */
type ScopedLeafTagOf<K extends ScopedPort> = keyof PortTypes[K]["asks"] & ScopedLeafTag;

/** The scoped leaves port `K` reads, so a read is handed only a leaf of its own port. */
type ScopedLeafOf<K extends ScopedPort> = LeafOf[ScopedLeafTagOf<K>];

/** The row of the scoped leaf `T`: `"Always"` or `"ByScope"`, never `"Never"`. */
type NeedOf<T extends ScopedLeafTag> = (typeof LEAF_NEEDS)[T]["resourceId"];

/** What the scoped leaves of port `K` need, as the union of their rows. */
type PortNeed<K extends ScopedPort> = NeedOf<ScopedLeafTagOf<K>>;

/** The call of a port whose every scoped leaf's row is `"Always"`: it has no id-free call. */
interface AlwaysCall<K extends ScopedPort> {
  readonly need: "Always";
  /**
   * The request once it is known to have an id.
   *
   * For the relationship port, whose call cannot hold a missing id, it is the
   * same request with the id the read just checked written in.
   */
  readonly withId: (request: AskedOf<PortTypes[K]>, resourceId: ResourceId) => ArgsOf<PortTypes[K]>;
}

/** The call of a port whose every scoped leaf's row is `"ByScope"`: with an id, and without one. */
interface ByScopeCall<K extends ScopedPort> {
  readonly need: "ByScope";
  /** The request once it is known to have an id, which it already carries. */
  readonly withId: (request: AskedOf<PortTypes[K]>, resourceId: ResourceId) => ArgsOf<PortTypes[K]>;
  /** The request of a leaf that asks about the subject alone, which is already the call. */
  readonly bare: (request: AskedOf<PortTypes[K]>) => ArgsOf<PortTypes[K]>;
  /**
   * Whether one of the port's own leaves asks about one resource: the shared
   * scope test, `isResourceScoped`.
   *
   * Typed over the port's own leaves, so a `"ByScope"` port one of whose leaves
   * carries no `scope` is a compile error where its row is written, rather than a
   * read that cannot tell the leaf's scope and skips the id check.
   */
  readonly resourceScoped: (leaf: ScopedLeafOf<K>) => boolean;
}

/**
 * How one scoped port's request becomes its call, as its leaves' rows decide:
 * {@link AlwaysCall} when every row is `"Always"`, {@link ByScopeCall} when
 * every row is `"ByScope"`.
 *
 * A port whose leaves mix the two rows has no call (`never`), so the row written
 * for it does not compile, and a reclassified row is a compile error where its
 * port's entry in {@link scopedCall} is written.
 */
type ScopedCall<K extends ScopedPort> = [PortNeed<K>] extends ["Always"]
  ? AlwaysCall<K>
  : [PortNeed<K>] extends ["ByScope"]
    ? ByScopeCall<K>
    : never;

/** The call of each scoped port, keyed by the derived {@link ScopedPort} so a new one asks for its entry. */
const scopedCall: { readonly [K in ScopedPort]: ScopedCall<K> } = {
  DecisionHistory: {
    need: "ByScope",
    withId: (request) => request,
    bare: (request) => request,
    resourceScoped: isResourceScoped,
  },
  RelationshipResolver: {
    need: "Always",
    withId: ([request], resourceId) => [{ ...request, resourceId }],
  },
  SignatureHistory: {
    need: "ByScope",
    withId: (request) => request,
    bare: (request) => request,
    resourceScoped: isResourceScoped,
  },
};

/** What `readScoped` asks `requireResourceId` about: a leaf always about one resource. */
const RESOURCE_SCOPED = { scope: "Resource" } as const;

/**
 * The one read of a port whose question is about one resource: a request with
 * no resource id fails with `MissingResourceId` on the port's own span, where
 * the leaf's row says it needs one.
 *
 * The leaf's `LEAF_NEEDS` row decides (`LeafNeeds.ts`), through the type of its
 * port's entry in {@link scopedCall}, which the rows of the port's leaves compute:
 * an `"Always"` port's call has no id-free branch, and a `"ByScope"` port's reads
 * a leaf without an id only when its `scope` is not `"Resource"` (`resourceScoped`,
 * the shared `isResourceScoped`). No row is looked up per read: the compiler reads
 * it where the entry is written, and the read narrows on the entry's `need`. A leaf
 * that needs none is `readPort` alone, asked about the subject alone. A missing id
 * leaves the port's span, its question and the failure, and nothing else: no
 * other span opens, the port is not called and no call is counted.
 * Annotate-before-validate is ADR-QD-077's rule, so a span that records a wiring
 * error names what it was asked: the question is the description's `pose` of the
 * request as far as it is known, with `scope` the read's own fact (an absent id
 * still makes this a `Resource` question, and `pose` would say `Any`; a span with
 * no `scope` drops it). A present id is `readPort` alone, which annotates the
 * question once.
 *
 * The name `MissingResourceId` carries is the description's own `leafName`
 * (`ScopedName`): the event, the relation or the meaning the leaf asks, read only
 * when the id is missing. A plain function, like `readPort`: it runs under the
 * calling read's span and opens none, so it is not an `Effect.fn` and not in
 * `UNTRACED_BUDGET`. The one id test is `requireResourceId` (`ScopedLeaf.ts`),
 * which the fixture judgements call too, over the request `asks` built, whose
 * `resourceId` is `resourceIdOf` (`Resource.ts`), the writer's rule and the
 * reader's.
 */
const readScoped = <K extends ScopedPort>(
  d: DescriptionOf<K> & ScopedName<ScopedLeafOf<K>>,
  interpreter: Interpreter,
  leaf: ScopedLeafOf<K>,
  request: ScopedRequest<K>,
): Effect.Effect<
  AnswerOf<PortTypes[K]>,
  ErrorOf<PortTypes[K]> | MissingResourceId,
  ServiceOf<PortTypes[K]>
> => {
  const call: AlwaysCall<K> | ByScopeCall<K> = scopedCall[d.port];
  if (call.need === "ByScope" && !call.resourceScoped(leaf)) {
    return readPort(d, interpreter, call.bare(request));
  }
  return Effect.gen(function* () {
    const [{ resourceId }] = request;
    const found = requireResourceId(RESOURCE_SCOPED, resourceId, d, leaf);
    if (Result.isFailure(found)) {
      yield* annotateQuestion<SpanFields>(d, {
        ...d.attributes.pose(request),
        scope: "Resource",
        interpreter,
      });
      return yield* Effect.fail(found.failure);
    }
    return yield* readPort(d, interpreter, call.withId(request, found.success));
  });
};

/**
 * The read of a port whose question is never about one resource: `readPort`,
 * typed to refuse every {@link ScopedPort}.
 *
 * It is `readPort` itself, not a wrapper, so it costs nothing at run time. A
 * direct read names this and not `readPort`, so a leaf reclassified in
 * `LeafNeeds.ts` to need a resource id makes its port scoped, and the read that
 * still goes straight to the port is a compile error here until it routes
 * through {@link readScoped}. `readScoped` and `servePortRead` keep `readPort`'s
 * own signature: the first is the scoped route, and the second answers a remote
 * asker's already-routed question.
 */
const readUnscoped: <K extends Exclude<PortName, ScopedPort>>(
  d: DescriptionOf<K>,
  interpreter: Interpreter,
  args: ArgsOf<PortTypes[K]>,
) => Effect.Effect<AnswerOf<PortTypes[K]>, ErrorOf<PortTypes[K]>, ServiceOf<PortTypes[K]>> = readPort;

// ---------------------------------------------------------------------------
// The reads. One table, `LEAF_READS`, holds every port-reading leaf's read,
// keyed by the leaf's tag, and `readLeaf` is the one accessor both interpreters
// call. Each scoped and custom entry is its port's own `Effect.fn`, named for the
// port's span and made once, at load, by `leafRead` from its description and route
// (ADR-QD-051: a span says what was asked, and a tracer is what reads it back).
// The attribute entry is a plain function whose miss calls `resolveAttribute`,
// the attribute port's `Effect.fn`, made by the same builder.
// That is why none is in `UNTRACED_BUDGET`: none runs once per policy *node*
// the way `evaluateAllOf`/`evaluateAnyOf`/`evaluateRules` do, and the port call
// under it is the expensive part. A route builds the leaf's request through the
// port's description, `<port>Port.asks.<Tag>(leaf, { subject, resource })`, and
// hands the rest to `readUnscoped`, the one body (`readPort`, ADR-QD-109) typed
// for a port whose question is about no one resource, or to `readScoped` for a
// leaf of a scoped port. That call is all a read does with a description's
// statement of what is served: serving work never runs on the evaluation path.
// ---------------------------------------------------------------------------

/**
 * Builds one port's read: an `Effect.fn` named for the description's span,
 * which runs `route` with the description and every argument it was called with.
 *
 * Called once per port, at load, so each scoped and custom entry of
 * {@link LEAF_READS}, and `resolveAttribute` under its attribute entry, is its
 * port's own named, traced function, and the span's name is the description's
 * literal rather than one restated beside it. Each such function's definition
 * frame is this builder's line, since that is where `Effect.fn` is called.
 */
const leafRead = <D extends { readonly span: string }, Args extends Array<unknown>, A, E, R>(
  d: D,
  route: (d: D, interpreter: Interpreter, ...args: Args) => Effect.Effect<A, E, R>,
): ((interpreter: Interpreter, ...args: Args) => Effect.Effect<A, E, R>) =>
  Effect.fn(d.span)(function* (interpreter: Interpreter, ...args: Args) {
    return yield* route(d, interpreter, ...args);
  });

/** The leaf tags that read a port: every key of the five descriptions' `asks`. */
type PortLeafTag = {
  readonly [K in PortName]: keyof PortTypes[K]["asks"] & Policy["_tag"];
}[PortName];

/** A policy leaf that reads a port. */
type PortLeaf = LeafOf[PortLeafTag];

/** The port a leaf tag reads: the one whose `asks` lists it. */
type PortOf<T extends PortLeafTag> = {
  readonly [K in PortName]: T extends keyof PortTypes[K]["asks"] ? K : never;
}[PortName];

/**
 * The interpreters a read of each port-reading leaf admits.
 *
 * `toPredicate` translates an attribute and an acted leaf; it refuses a
 * relationship, a custom predicate and a signature before it would ask (none of
 * them folds into a row filter), so their reads admit the evaluator alone and the
 * refusal stays a compile error (ADR-QD-055). A tag no row names is a compile
 * error in {@link LeafReadTypes}.
 */
interface LeafInterpreters {
  readonly HasAttribute: Interpreter;
  readonly HasActed: Interpreter;
  readonly HasNotActed: Interpreter;
  readonly HasRelationship: "evaluate";
  readonly HasCustom: "evaluate";
  readonly HasSignature: "evaluate";
}

/**
 * What a read of each port-reading leaf takes and answers, keyed by the leaf's
 * tag: the interpreter it admits, its port's answer and service, and its error,
 * the port's own and `MissingResourceId` where the tag's `LEAF_NEEDS` row needs a
 * resource id.
 */
type LeafReadTypes = {
  readonly [T in PortLeafTag]: {
    readonly interpreter: LeafInterpreters[T];
    readonly answer: AnswerOf<PortTypes[PortOf<T>]>;
    readonly service: ServiceOf<PortTypes[PortOf<T>]>;
    readonly portError: ErrorOf<PortTypes[PortOf<T>]>;
    readonly error:
      | ErrorOf<PortTypes[PortOf<T>]>
      | (T extends ScopedLeafTag ? MissingResourceId : never);
  };
};

/** A read of a leaf tagged `T` failing with `E`: its port's answer and service, and `E`. */
type LeafReadOf<T extends PortLeafTag, E> = Effect.Effect<
  LeafReadTypes[T]["answer"],
  E,
  LeafReadTypes[T]["service"]
>;

/** What a read of a leaf tagged `T` is called with after its interpreter: the site and the leaf. */
type LeafArgs<T extends PortLeafTag> = [
  subject: AuthSubject,
  leaf: LeafOf[T],
  resource: Resource | undefined,
];

/**
 * What a read of leaf `L` fails with: its tag's error, except that a leaf asking
 * about the subject alone (`scope: "Any"`) has no resource id to miss and fails
 * only as its port does, so an {@link AnyActedLeaf} read keeps `toPredicate`'s
 * errors what they are (ADR-QD-134).
 */
type LeafReadError<L extends PortLeaf> = L extends { readonly scope: "Any" }
  ? LeafReadTypes[L["_tag"]]["portError"]
  : LeafReadTypes[L["_tag"]]["error"];

/**
 * The interpreters a read of leaf `L` admits: those every tag `L` may carry admits.
 *
 * Indexing {@link LeafInterpreters} by a union of tags gives the union of their
 * interpreters, so a leaf typed as an attribute or a signature leaf, or as one
 * object whose tag is either, would admit the translator. Removing every
 * interpreter some tag refuses, read from the tag rather than the leaf, keeps the
 * refusal a compile error whatever the leaf's type.
 */
type AdmittedBy<L extends PortLeaf> = Exclude<Interpreter, RefusedByTag<L["_tag"]>>;

/** The interpreters some leaf tag in `T` refuses, read one tag at a time. */
type RefusedByTag<T extends PortLeafTag> = T extends PortLeafTag
  ? Exclude<Interpreter, LeafInterpreters[T]>
  : never;

/** The read of one leaf tag, as {@link LeafReadTypes} states it. */
type LeafRead<T extends PortLeafTag> = (
  interpreter: LeafReadTypes[T]["interpreter"],
  ...args: LeafArgs<T>
) => LeafReadOf<T, LeafReadTypes[T]["error"]>;

/**
 * The port call, when the subject did not already have the attribute.
 *
 * A span here and not in the table's `HasAttribute` entry above it, so that a
 * **subject hit emits nothing at all**. The distinction is the one the reader
 * wants: a span named `qadi.attribute` means the resolver was asked, which is
 * the same event the call metric counts, so the trace and the metric agree about
 * what happened rather than counting two different things. It also keeps the
 * commonest branch — the attribute the subject already carries — free of any
 * tracing cost at all.
 *
 * **The value is never recorded**, and the only path from it to a span is the
 * description's `disclose` (`attributeResolverPort.attributes`,
 * [INV-QD-044](../../../spec/invariants.md)) — the same line
 * `dehydrateDecisions` draws with `includeTrace`. `readPort` annotates the
 * question before the call, so a resolver that fails still leaves a span saying
 * what it was asked.
 */
const resolveAttribute = leafRead(
  attributeResolverPort,
  (d, interpreter, request: ArgsOf<PortTypes["AttributeResolver"]>) =>
    readUnscoped(d, interpreter, request),
);

/** A `HasActed` or `HasNotActed` leaf, of either scope. */
type ActedLeaf = LeafOf["HasActed"] | LeafOf["HasNotActed"];

/**
 * An acted leaf that asks about the subject alone (`scope: "Any"`): the only
 * kind `toPredicate` plans, because a resource-scoped history question is keyed
 * by the row.
 *
 * Its own type so the read can say what it cannot do: an `Any`-scoped question
 * has no resource id to miss, so it never fails with `MissingResourceId`, and
 * `toPredicate`'s errors stay what they are ({@link LeafReadError}).
 */
export type AnyActedLeaf = ActedLeaf & { readonly scope: "Any" };

/** Whether an acted leaf asks about the subject alone, as the type {@link AnyActedLeaf}. */
export const isAnyActedLeaf = (leaf: ActedLeaf): leaf is AnyActedLeaf => leaf.scope === "Any";

/**
 * The decision history's read for an acted leaf, of either scope, under the
 * `qadi.acted` span: both acted tags' entry.
 *
 * Both scopes go through `readScoped`: a `Resource`-scoped leaf with no resource
 * id is the port's own span and a `MissingResourceId`, and an `Any`-scoped one
 * asks about the subject alone, even where the site has a resource, and the span
 * says what was asked rather than what was available. The leaf's scope decides the
 * request (`asks`) and, through its `ByScope` row, whether the read needs an id, by
 * the one shared test (`isResourceScoped`, INV-QD-288). The answer is three-valued
 * (`"Unknown"` matches neither polarity, so both deny under an unwired port,
 * ADR-QD-020); what to do with it is the caller's. `toPredicate` refuses a
 * resource-scoped history question because it is keyed by the row, but the entry
 * admits either interpreter all the same, because nothing about the read itself
 * is evaluator-specific.
 */
const actedLeafRead = leafRead(
  decisionHistoryPort,
  (d, interpreter, ...[subject, leaf, resource]: LeafArgs<ActedLeaf["_tag"]>) =>
    readScoped(d, interpreter, leaf, d.asks[leaf._tag](leaf, { subject, resource })),
);

/**
 * Every port-reading leaf's read, keyed by the leaf's tag.
 *
 * Its keys are derived from the five descriptions' `asks` ({@link PortLeafTag}),
 * so a tag added to any `asks` asks for its entry here (TS2741). Indexed only by
 * {@link readLeaf}, with a tag its own leaf carries, so no key falls outside the
 * table and it needs no fail-closed row (AGENTS.md §5a's third dispatch form).
 *
 * - `HasAttribute` consults the subject first, outside the traced call: an own
 *   attribute is the subject's answer even when it holds undefined, and only a
 *   name the subject does not own, an inherited member included, reaches the
 *   resolver. The miss-only call is what preserves short-circuiting: a branch
 *   that is never evaluated never triggers a lookup. The lookup reads the
 *   attribute from the request `asks` built, so the subject lookup and the port
 *   request cannot name different attributes.
 * - `HasRelationship` is evaluator-only: `toPredicate` refuses it before it would
 *   ask (a relationship is keyed by the row's id and cannot fold). It fails with
 *   `MissingResourceId` when the resource has no usable id (`readScoped`), and the
 *   request's `depth` is the clamped one `asks` built.
 * - `HasCustom` is evaluator-only (ADR-QD-055). `CustomPredicateError` has no
 *   `cause` field, so the description renders a defect into `reason` with
 *   `causeMessage` (`customPredicatePort.defect`).
 * - `HasSignature` is evaluator-only (INV-QD-056) and answers the port's own
 *   list. The leaf's row turns the list into an outcome
 *   (`LEAF_VERDICTS.HasSignature`), and the span's `disclose` reads the same list
 *   through the same match, so `qadi.matched` is on the span however the verdict is
 *   built. A `Resource`-scoped leaf with no usable resource id fails with
 *   `MissingResourceId` on the port's own span (`readScoped`, BEH-QD-227,
 *   ADR-QD-077); an `Any`-scoped one asks about the subject alone.
 */
const LEAF_READS: { readonly [T in PortLeafTag]: LeafRead<T> } = {
  HasAttribute: (interpreter, subject, leaf, resource) => {
    const request = attributeResolverPort.asks.HasAttribute(leaf, { subject, resource });
    const [, attribute] = request;
    return isOwnKey(subject.attributes, attribute)
      ? Effect.succeed(ownValue(subject.attributes, attribute))
      : resolveAttribute(interpreter, request);
  },
  HasActed: actedLeafRead,
  HasNotActed: actedLeafRead,
  HasRelationship: leafRead(
    relationshipResolverPort,
    (d, interpreter, ...[subject, leaf, resource]: LeafArgs<"HasRelationship">) =>
      readScoped(d, interpreter, leaf, d.asks.HasRelationship(leaf, { subject, resource })),
  ),
  HasCustom: leafRead(
    customPredicatePort,
    (d, interpreter, ...[subject, leaf, resource]: LeafArgs<"HasCustom">) =>
      readUnscoped(d, interpreter, d.asks.HasCustom(leaf, { subject, resource })),
  ),
  HasSignature: leafRead(
    signatureHistoryPort,
    (d, interpreter, ...[subject, leaf, resource]: LeafArgs<"HasSignature">) =>
      readScoped(d, interpreter, leaf, d.asks.HasSignature(leaf, { subject, resource })),
  ),
};

/**
 * Reads the port `leaf` asks, for `subject` at `resource`, through its entry in
 * {@link LEAF_READS}: the one read both interpreters make of a port.
 *
 * Typed by the leaf: the interpreters every tag its type may carry admits
 * ({@link AdmittedBy} over {@link LeafInterpreters}, so a translator's read of a
 * relationship, custom or signature leaf does not compile, nor of a union holding
 * one, nor of one object whose tag may be one), its port's answer and service, and {@link LeafReadError}, which leaves
 * `MissingResourceId` out for a leaf asking about the subject alone. The table is
 * indexed by the leaf's own tag, with no `Match` and no `switch` per read.
 */
export function readLeaf<L extends PortLeaf>(
  interpreter: AdmittedBy<L>,
  subject: AuthSubject,
  leaf: L,
  resource: Resource | undefined,
): LeafReadOf<L["_tag"], LeafReadError<L>>;
export function readLeaf<T extends PortLeafTag>(
  interpreter: LeafReadTypes[T]["interpreter"],
  subject: AuthSubject,
  leaf: LeafOf[T] & { readonly _tag: T },
  resource: Resource | undefined,
): LeafReadOf<T, LeafReadTypes[T]["error"]> {
  const tag: T = leaf._tag;
  return LEAF_READS[tag](interpreter, subject, leaf, resource);
}

/**
 * The served read of any port: ask it on behalf of a remote asker, with the
 * port's own span, call metric and defect mapping (ARCH-31, ADR-QD-077).
 *
 * `answerRemotely` reads a port only through this, so a served question is as
 * visible as an evaluated one: it opens the port's span with
 * `qadi.interpreter = "remote"`, counts in `servedPortCallsTotal`, and a store
 * that **dies or throws** becomes the port's typed error rather than a defect.
 * Before it, a host's routes called the service directly and the server's own
 * Port calls panel never showed the calls a browser caused.
 *
 * It is {@link readPort}, the body every local read runs, so the question goes
 * through the description's `pose` and the answer through `disclose(answer,
 * request)`: a served span equals a local one of the same request apart from
 * `qadi.interpreter` (ADR-QD-109).
 *
 * The span's name is the description's, which an `Effect.fn` name cannot be
 * (it is static), so the read runs under `Effect.withSpan(d.span)`.
 */
export const servePortRead = <K extends PortName>(
  d: DescriptionOf<K>,
  ...args: ArgsOf<PortTypes[K]>
): Effect.Effect<AnswerOf<PortTypes[K]>, ErrorOf<PortTypes[K]>, ServiceOf<PortTypes[K]>> =>
  readPort(d, "remote", args).pipe(Effect.withSpan(d.span));
