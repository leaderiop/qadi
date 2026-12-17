/**
 * One port, described once: everything a wrapper, a default, a double or an
 * environment needs to know about it.
 *
 * Five evaluation ports (`AttributeResolver`, `RelationshipResolver`,
 * `CustomPredicate`, `DecisionHistory`, `SignatureHistory`) each had their
 * error constructor, request key and fail-closed answer restated wherever
 * something wrapped, replayed, defaulted, doubled or enumerated them — in the
 * three hand-written `*Retrying`/`*Bounded`/`*TimingOut` families (two of
 * which had drifted apart, ARCH-10 E1/E2), in `@qadi/devtools`' capture and
 * replay (which copied every fail-closed answer by hand, E14), and in a test
 * double per port. A description states those facts once, beside the service
 * it describes; `PortDerivation.ts` and `PortDoubles.ts` derive the wrappers,
 * the named default and the scriptable doubles from it, and `Ports.ts` holds
 * the closed registry of all five (ADR-QD-094).
 *
 * The description is a **lens over the Shape, not a replacement for it**
 * (ADR-QD-010 is unchanged). The five Shapes keep their own method names and
 * arities — `resolve(subjectId, attribute)` and
 * `evaluate(name, subject, resource, params)` are positional, the other three
 * take one request object — and `invoke`/`make` translate between a Shape and
 * a single `(...args: Args) => Effect<A, E>` call, which is all a generic
 * derivation needs (ARCH-10).
 */
import type * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Data from "effect/Data";
import type * as Duration from "effect/Duration";
import type * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import type * as Result from "effect/Result";
import type { AuthSubject } from "./AuthSubject.ts";
import type { WirePath } from "./JsonRefusal.ts";
import type { Policy } from "./Policy.ts";
import { isMarkedDefault } from "./PortDefault.ts";
import type { PortName } from "./PortName.ts";
import type { PortSpanAttributesLike, SpanFields, SpanStruct, SpanType } from "./PortSpan.ts";
import type { PortServingFacet } from "./PortServing.ts";
import type { PortWire } from "./PortWire.ts";
import type { Resource } from "./Resource.ts";

/**
 * What every port Shape has in common: an optional implementation label.
 *
 * A label only — see `AttributeResolverShape.name` for the "nothing branches
 * on it" rule. Derived wrappers compose it (`"<inner> (retrying)"`), which is
 * the only reason the generic machinery needs to see it.
 */
export interface PortShape {
  readonly name?: string | undefined;
}

/**
 * Which kind of value a request key cannot represent.
 *
 * `Equal.equals` compares each of these by identity, or by a rule no text can
 * reproduce, so a key either collides two requests the evaluator tells apart
 * or splits two it treats as one (`PortKey.ts` says which, case by case):
 *
 * - `function`: a function, compared by identity.
 * - `symbol`: a symbol value, compared by identity.
 * - `symbol-key`: an object with a symbol-keyed property, which `Equal`
 *   reads and text cannot name.
 * - `instance`: an object that is neither plain (`Object.prototype` or `null`
 *   prototype) nor a `Date`, `RegExp`, array, `Set` or `Map`, or one that
 *   implements `Equal` itself — a class instance, a boxed primitive, binary
 *   data, an `Error`, a `Promise`, an Effect data type.
 */
export type UnkeyableKind = "function" | "symbol" | "symbol-key" | "instance";

/**
 * Why a request has no key: a value inside it lies outside the key's domain.
 *
 * A closed union, mirroring `EncodeRefusal` (`JsonRefusal.ts`), so a reporter
 * matching on it with `Match.tagsExhaustive` is a compile error away from a
 * new reason.
 *
 * - `Circular`: an object is its own ancestor at `path`.
 * - `Unkeyable`: the value at `path` is of a {@link UnkeyableKind}; `brand`
 *   is its constructor's name (`"Uint8Array"`, `"Point"`), or `"Function"`,
 *   `"Symbol"`.
 * - `Unreadable`: reading the value at `path` threw (a getter, a proxy trap);
 *   `message` is what it threw.
 * - `TooLarge`: the request's text would pass `limit` UTF-16 code units; `path`
 *   is where the walk was when it knew.
 */
export type KeyRefusal = Data.TaggedEnum<{
  Circular: { readonly path: WirePath };
  Unkeyable: { readonly path: WirePath; readonly kind: UnkeyableKind; readonly brand: string };
  Unreadable: { readonly path: WirePath; readonly message: string };
  TooLarge: { readonly path: WirePath; readonly limit: number };
}>;

/** Constructors and guards for {@link KeyRefusal}. */
export const KeyRefusal = Data.taggedEnum<KeyRefusal>();

/** `params.when`, or `the request` for a refusal found at the root. */
const where = (path: WirePath): string => (path.length === 0 ? "the request" : path.join("."));

/**
 * One sentence per {@link KeyRefusal}: where in the request, and what kind of
 * value — never the value itself.
 *
 * `Unreadable`'s sentence carries the thrown message, which can be text a host
 * wrote, so a sentence is never a span annotation (INV-QD-044).
 */
export const describeKeyRefusal: (self: KeyRefusal) => string = Match.type<KeyRefusal>().pipe(
  Match.tagsExhaustive({
    Circular: (refusal) => `${where(refusal.path)}: a circular reference has no request key`,
    Unkeyable: (refusal) => `${where(refusal.path)}: an unkeyable ${refusal.kind} (${refusal.brand}) has no request key`,
    Unreadable: (refusal) => `${where(refusal.path)}: reading it threw: ${refusal.message}`,
    TooLarge: (refusal) => `${where(refusal.path)}: too large to key within ${refusal.limit} code units`,
  }),
);

/**
 * Each policy tag mapped to its own node type, so a handler stored under a tag
 * receives exactly that tag's node.
 *
 * Stated once, here: the serving facet's leaf map and `servingFor` each kept a
 * copy of this index before ARCH-70 (ADR-QD-134). The mapped form, and not
 * `Extract<Policy, …>` at each use, is what lets a function generic in the tag
 * apply the handler stored under it (TS #47109).
 */
export type LeafOf = { readonly [T in Policy["_tag"]]: Extract<Policy, { readonly _tag: T }> };

/**
 * Where a read is made: the subject asking and the resource asked about, if
 * there is one.
 *
 * What a policy leaf cannot say for itself and a request needs. A leaf names
 * the question (`hasActed("approved")`); the site names who is asking and about
 * what, so the same leaf makes a different request at each.
 */
export interface ReadSite {
  readonly subject: AuthSubject;
  readonly resource: Resource | undefined;
}

/**
 * The request each policy leaf puts to one port, keyed by the leaf's tag, and
 * only for the tags that port reads.
 *
 * `P` is the request **as far as the site supplies it**: the port method's own
 * `Args` for four ports, and for `RelationshipResolver` the request whose
 * `resourceId` may still be absent, which is what a read with no resource id
 * annotates before it fails (ARCH-70, ADR-QD-134).
 */
export type LeafRequests<P extends ReadonlyArray<unknown>> = {
  readonly [T in Policy["_tag"]]?: (leaf: LeafOf[T], site: ReadSite) => P;
};

/**
 * The name a scoped port's leaf asks about: the event, the relation or the
 * meaning `MissingResourceId` carries when the leaf's request has no resource id.
 *
 * Stated once on each scoped port's description, over that port's own scoped
 * leaves, and read only where a request is refused: for its missing id
 * (`requireResourceId`, `ScopedLeaf.ts`), and in the acted judgement's site
 * refusal (`actedOutcomeFromEvents`), so the read and the fixture judgements
 * name the same thing and no call site spells the leaf's member.
 * `readScoped` (`PortAccess.ts`) requires it of every scoped port, so a port
 * that becomes scoped is a compile error at its read until its description
 * states one. The two unscoped ports state none.
 */
export interface ScopedName<L> {
  readonly leafName: (leaf: L) => string;
}

/**
 * One port's description.
 *
 * - `N` — the port's name, a member of the closed `PortName`.
 * - `Self`/`Shape` — the `Context.Service` class and its Shape.
 * - `Args` — the port method's parameters, as a labelled tuple. Written
 *   mutable (`[subjectId: SubjectId, attribute: string]`), not `readonly`:
 *   a script or observer written with positional parameters,
 *   `(subjectId, attribute) => …`, is then assignable to `(...args: Args)`.
 * - `A`/`E` — the method's answer and typed error.
 * - `P` — the request as far as a read site supplies it: what `asks` build,
 *   and what `serving.asked` and the span's `pose` accept beside `Args`.
 *   Defaulted to `Args`, which is what it is for every port whose request has
 *   no part a site can leave out.
 * - `Span` — the span's attributes, exactly typed per port. Defaulted to the
 *   structural bound, so the generic derivations (`PortDerivation.ts`,
 *   `PortDoubles.ts`) need not name a port's fields.
 * - `Asks` — the leaves that read the port, exactly typed per port, so a read
 *   can call the entry for its own tag without asking whether there is one.
 *   Defaulted to the structural bound at `P`, which is all generic code needs.
 * - `SpanName` — the span `PortAccess.ts` opens around a read of this port, as
 *   the one literal its module states (`typeof` a module-private constant).
 *   The registry reads it back (`PortSpanOf`, `Ports.ts`), so the union of the
 *   five is derived from the descriptions and no table beside them restates it,
 *   and `DistinctSpanNames` (`PortDerivation.ts`) refuses two registry entries
 *   whose spans overlap and a span that is not one literal. Defaulted to the pattern every span name matches, which is all generic
 *   code needs.
 * - `FixtureData` — the plain data {@link PortDescription.fixture} builds the
 *   port's layer from. Plain by convention: the parameter is not bounded, so a
 *   function or a `Layer` type would compile here, and review is what keeps
 *   each port's data a table or a list of rows. Defaulted to `never`, so
 *   generic code can only name the builder, and a call with data has to be
 *   written against one port's own type.
 */
export interface PortDescription<
  N extends PortName,
  Self,
  Shape extends PortShape,
  Args extends ReadonlyArray<unknown>,
  A,
  E,
  P extends ReadonlyArray<unknown> = Args,
  Span extends PortSpanAttributesLike = PortSpanAttributesLike,
  Asks extends LeafRequests<P> = LeafRequests<P>,
  SpanName extends `qadi.${string}` = `qadi.${string}`,
  FixtureData = never,
> {
  /** The port's name — the word its metrics are keyed by. */
  readonly port: N;
  /**
   * The Shape's one method, by name (`"resolve"`). Read by the timing-out
   * wrapper's deadline message, `"<port>.<method> did not settle within the
   * configured deadline"`.
   */
  readonly method: string;
  /**
   * The span `PortAccess.ts` opens around a read of this port (BEH-QD-227): the
   * port's own literal, given as the `SpanName` type argument. Two registry
   * entries cannot share one (`DistinctSpanNames`, `PortDerivation.ts`, applied
   * at `PORTS`); a description outside the registry is not checked, and its span
   * can be any `qadi.` name.
   */
  readonly span: SpanName;
  /**
   * What that span says: the question annotated before the call, the answer
   * annotated after it, and the two projections that fill them, `pose` from a
   * request to its question and `disclose` from the port's answer and its
   * request to the answer's fields (ADR-QD-051, BEH-QD-227, ADR-QD-109).
   * `PortAccess.ts` writes through it, local read and served read alike, and
   * `@qadi/devtools` reads through it, so a key and a projection are spelled
   * once, here. Every field is a `SpanValue`, which is INV-QD-044 as a type.
   *
   * `pose` also takes the request as far as the site supplies it (`P`), so a
   * read that has no resource id can state its question before it fails
   * (ARCH-70).
   *
   * Typed `Span` for the exact per-port fields, intersected with the two
   * functions typed by *this description's* request and answer: a function
   * generic in the port (`readPort`) cannot call `Span`'s own `pose`, whose
   * parameter is `never`, but it can call these, the same correlation `wire`
   * gets from `PortWire<Args, A>`. Only the two functions are intersected, so
   * `Span`'s `question` and `answer` structs stay exact for `PortSpanRowOf`.
   */
  readonly attributes: Span & {
    readonly pose: (args: Args | P) => SpanType<SpanStruct<SpanFields>>;
    readonly disclose: (answer: A, args: Args) => SpanType<SpanStruct<SpanFields>>;
  };
  /**
   * What the port's question and answer look like on a wire: the only
   * statement of them off-process (ARCH-31, ADR-QD-107). `answerRemotely`
   * serves a port through it and `askRemotely` asks one through it, so a host
   * writes neither half by hand and a sixth port is a compile error until it
   * states its wire.
   *
   * Separate from {@link attributes} on purpose (INV-QD-044): a span field
   * cannot hold an attribute's value, and a wire must — to the session's own
   * subject.
   */
  readonly wire: PortWire<Args, A>;
  /**
   * The request each policy leaf puts to this port, as far as the read site
   * supplies it. The only place a leaf becomes a request: every read in
   * `PortAccess.ts` builds its request through it, and `servingFor` reads the
   * name each leaf asks from the same request (ARCH-70, ADR-QD-134), so a
   * served name and a read cannot disagree.
   *
   * A port lists only the tags it reads, and the entry's tag is the leaf's:
   * `asks.HasActed` receives a `HasActed` node. Building a request is cheap and
   * allocates nothing a read would not; serving work never runs here.
   */
  readonly asks: Asks;
  /**
   * What a host may answer about this port (ADR-QD-114). `answerRemotely`
   * admits a request through it and `servingFor` declares through it; which
   * name a leaf asks is `asked` of the request `asks` builds, not a statement
   * of its own.
   *
   * Typed by the description's own name `N`, so generic code reading
   * `d.serving.admitted(serving)` stays correlated with the port's
   * `PortServing` slot, the same way {@link wire} stays correlated with
   * `Args`.
   */
  readonly serving: PortServingFacet<N, Args, P>;
  /** The service key. */
  readonly service: Context.Key<Self, Shape>;
  /**
   * The lens onto the method. Must call the method **through** the shape
   * (`(shape) => (s, a) => shape.resolve(s, a)`), never hand back the method
   * unbound: an adapter written as a class would lose its `this`.
   */
  readonly invoke: (shape: Shape) => (...args: Args) => Effect.Effect<A, E>;
  /** Builds a Shape from a label and one call — the inverse of `invoke`. */
  readonly make: (name: string, call: (...args: Args) => Effect.Effect<A, E>) => Shape;
  /**
   * The port's own typed error for a call that failed with `cause`: a
   * deadline (`timingOutPort`), a scripted `Fail` (`scriptedPort`), a replayed
   * outage (`@qadi/devtools`). Every derived layer fails only with an error
   * this builds (INV-QD-095).
   */
  readonly failure: (args: Args, cause: unknown) => E;
  /**
   * The port's own typed error for a call that **died** — what
   * `PortAccess.ts`'s `catchPortDefect` turns a defect into (ADR-QD-077).
   * Separate from `failure` because `CustomPredicateError` renders a defect
   * with `causeMessage` (`Cause.pretty` when it renders, else the squashed
   * value's text), not as the squashed value alone (ARCH-10). A port built with
   * `makePortDescription` derives it as `failure(args, Cause.squash(cause))`
   * (ADR-QD-133); `CustomPredicate` states its own.
   */
  readonly defect: (args: Args, cause: Cause.Cause<unknown>) => E;
  /**
   * The text that identifies one request, or why it has none: two requests
   * share a key exactly when they ask the same wire question.
   *
   * For `CustomPredicate` that is every argument being `Equal.equals`. For a
   * derived port the question drops an `undefined` member, so an absent
   * optional member and one stated `undefined` are the same question and share
   * a key (they are two requests to `Equal`, one question on the wire).
   *
   * A derived port's key is `requestKey` (`PortKey.ts`) over its wire
   * question (`makePortDescription`, ADR-QD-133), so a member the question
   * names cannot be left out of the key; `CustomPredicate` states its own,
   * over everything it receives (ADR-QD-094, ARCH-65). A capture taken for
   * one subject, resource, depth or param therefore never answers a question
   * about another, and two equal requests built in another order still share
   * one.
   * A request holding a value outside the key's domain (a cycle, a function,
   * a class instance), or one over the port's key bound, is refused with a
   * {@link KeyRefusal} rather than collided with another or thrown. A consumer
   * branches on the `Result`; the `Result` itself is never a map key.
   *
   * `PortKey.test.ts` checks the key's law once, the ARCH-69 describe of
   * `PortDescription.test.ts` checks that a derived key is its question's, and
   * the per-port rows of `PortConformance.test.ts` check only that each
   * argument reaches the key.
   */
  readonly key: (args: Args) => Result.Result<string, KeyRefusal>;
  /**
   * The fail-closed default: its name and the answer it gives to every
   * request (INV-QD-007, ADR-QD-040). The only statement of that answer — the
   * named default layer, an unscripted double and a replay's unseen request
   * all read it here.
   */
  readonly none: { readonly name: string; readonly answer: A };
  /**
   * Builds this port's layer from plain data: a static table, a list of rows or
   * a map of fixed answers.
   *
   * The one place the data-to-layer mapping is written: `PORT_FIXTURES`
   * (`Ports.ts`) projects it by port name, and `fixturePortsLayer`, which
   * `@qadi/testing`'s review layer and `@qadi/devtools`' Fixtures simulation
   * build with, reads it there. The data is meant to be data, never a layer,
   * because devtools' Fixtures mode is sealed and takes data; `FixtureData` is
   * not bounded, so that is a convention review checks, not one the type
   * enforces. Required, so a port cannot be described without saying how a test
   * or a simulation fills it.
   */
  readonly fixture: (data: FixtureData) => Layer.Layer<Self>;
}

/**
 * What a scripted port does with one request (ARCH-10).
 *
 * Closed and tagged: `Answer` succeeds with a value; `Fail` fails with the
 * port's own error, built by the description's `failure` from `cause`; `Die`
 * dies with `defect`; `Throw` throws `error` synchronously from the method
 * body, the way a careless adapter does — `PortAccess.ts` turns both of the
 * last two into the port's typed error; `After` is `reply` once `duration` has
 * passed, through `Effect.sleep`, so `TestClock` drives it (ADR-QD-246).
 */
export type PortReply<A> =
  | PortReplyNow<A>
  | { readonly _tag: "Throw"; readonly error: unknown }
  | { readonly _tag: "After"; readonly duration: Duration.Duration; readonly reply: PortReplyNow<A> };

/**
 * The three replies that carry no wait: the only ones `After` may delay.
 *
 * Written out, not derived with `Exclude`, so the two it refuses stay visible
 * here. A `Throw` is synchronous, so it has no time to be delayed by, and an
 * `After` inside an `After` would only be one longer wait stated twice.
 */
export type PortReplyNow<A> =
  | { readonly _tag: "Answer"; readonly value: A }
  | { readonly _tag: "Fail"; readonly cause: unknown }
  | { readonly _tag: "Die"; readonly defect: unknown };

/** Constructors for {@link PortReply}. */
export const PortReply = {
  answer: <A>(value: A): PortReplyNow<A> => ({ _tag: "Answer", value }),
  fail: (cause: unknown): PortReplyNow<never> => ({ _tag: "Fail", cause }),
  die: (defect: unknown): PortReplyNow<never> => ({ _tag: "Die", defect }),
  throw: (error: unknown): PortReply<never> => ({ _tag: "Throw", error }),
  after: <A>(duration: Duration.Duration, reply: PortReplyNow<A>): PortReply<A> => ({
    _tag: "After",
    duration,
    reply,
  }),
};

/**
 * A script for one port: what to do with each request. `undefined` falls
 * through to the description's `none` answer — the fail-closed default — so a
 * script states only the requests it cares about.
 */
export type PortScript<Args extends ReadonlyArray<unknown>, A> = (
  ...args: Args
) => PortReply<A> | undefined;

/**
 * Whether `service` is the fail-closed default of the port `d` describes, or a
 * wrapper that carries it.
 *
 * Structural: the default's mark names the port it defaults, so a shape moved onto
 * another port's service is never that port's default. `nonePort` sets it, every
 * derived wrapper copies it, and a hand-written wrapper keeps it by spreading
 * `...inner`; one that builds a fresh object does not, and reads as a real adapter
 * (ARCH-94). Total over any value.
 */
export const isPortDefault = (d: { readonly port: PortName }, service: unknown): boolean =>
  isMarkedDefault(d.port, service);
