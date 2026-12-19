/**
 * How a component asks a decision: the two entry constructors, `decision` and `decisions`, and the
 * projection that keeps a whole resource out of the query's keys and the page's state.
 *
 * They are the only exports of the package that build a {@link QadiDecision} entry (BEH-QD-892); both go
 * through {@link decisionEntry}, which the headless gates use too and which stays out of the barrel. Each builds its
 * `args` from the shared asking subject alone and carries only the subject's key (never the subject), a
 * policy reference and a projected resource, so two components asking one question share one entry
 * and one fetch. Both set `restore: false`: an entry restored from history would show a decision
 * made for a subject that is no longer the current one. `decision` also sets `dropPrevious: true`,
 * so after a subject switch the entry opens `Initial` and the last subject's answer is never shown
 * under the new key; a `queryMany` entry takes no `dropPrevious`, and a switch already reads each
 * new key as `Initial` there (BEH-QD-891).
 *
 * A resource reaches `args` only as a {@link ProjectedResource}: whatever is in `args` is serialized
 * into a query key and into page state, so a full resource would carry every field the page holds
 * about it where only the keys the policy reads are needed (ADR-QD-231).
 *
 * No `"use client"`: a server render reads it too.
 */
import * as Brand from "effect/Brand";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import { encodeResourceWire, projectResource, resourceKeyProjection } from "@qadi/core";
import type { PolicyCatalog, PolicyRefOf, PolicyRefWire, Resource, ResourceWire, ResourceWireRefusal } from "@qadi/core";
import type { DecisionArgs } from "./DecisionQuery.ts";
import { QadiDecision } from "./DecisionQuery.ts";
import type { SubjectState } from "./Subject.ts";

/** The policy name a reference carries in its type, or `string` for a reference that names none. */
type PolicyNameOf<Ref extends PolicyRefWire> = Ref extends PolicyRefOf<infer N> ? N : string;

/** Type-only: the key of the phantom field that carries a projection's policy name in its type. */
declare const projectedFor: unique symbol;

/** The phantom a projection carries to name its policy: optional, so the brand needs no cast, and invariant in `N`. */
interface ProjectedForPolicy<N extends string> {
  readonly [projectedFor]?: (name: N) => N;
}

/**
 * A resource cut to the keys the policy behind `Ref` reads, in its JSON wire form.
 *
 * Its type names the policy, so a projection made for one policy cannot be given where another is
 * asked. A reference that does not name its policy in its type (a plain {@link PolicyRefWire}
 * decoded from text) takes no projection: ask it with no resource. The `Projected` brand is what only
 * `projectFor` makes, and the name sits in a phantom field and not in a brand key, so the brand's
 * constructor stays generic in the policy.
 */
export type ProjectedResource<Ref extends PolicyRefWire> = ResourceWire &
  Brand.Brand<"Projected"> &
  ProjectedForPolicy<PolicyNameOf<Ref>>;

/**
 * Module-private: the one place a wire object becomes a {@link ProjectedResource}.
 *
 * `Brand.nominal` states the brand and checks nothing, like every nominal brand; the fact is that
 * `projectFor` cut this wire object for the policy `N`. Generic in `N` because `N` is in no brand
 * key, so the constructor's `Brand.Unbranded` parameter resolves to the wire object.
 */
const projectedForPolicy = <N extends string>() => Brand.nominal<ProjectedResource<PolicyRefOf<N>>>();

/**
 * The resource cut to the keys `ref`'s policy reads, ready for a decision entry.
 *
 * Core's projection for the policy the catalog holds under `ref`, then `encodeResourceWire`: a
 * `Date`, a `bigint`, a `NaN` or an instance is a typed {@link ResourceWireRefusal} and never a
 * throw. A policy that reads no resource gives an empty projection, and so does a reference the
 * catalog does not resolve: the decision layer fails that one as `UnknownPolicy` before evaluating,
 * so nothing is learned from the projection, and the error channel stays the wire refusal alone.
 */
export const projectFor = <N extends string>(
  catalog: Pick<PolicyCatalog<never>, "resolve">,
  ref: PolicyRefOf<N>,
  resource: Resource,
): Result.Result<ProjectedResource<PolicyRefOf<N>>, ResourceWireRefusal> =>
  Result.map(
    encodeResourceWire(
      Option.match(catalog.resolve(ref), {
        onNone: () => ({}),
        onSome: (policy) => projectResource(resourceKeyProjection(policy), resource) ?? {},
      }),
    ),
    (wire) => projectedForPolicy<N>()(wire),
  );

/**
 * What an entry's `args` is built from: the subject the binding asks for, and the component's props and Model.
 *
 * `qadiAsking` is the page's subject, except while a development sandbox is set, when it is the sandbox's: the entry is
 * asked for whoever the page is deciding as, and host code reading `qadiSubject` is never moved by it (BEH-QD-1034). A
 * component that does not list `qadiReads` in its `reads` has no `qadiAsking` here, so it does not compile.
 */
export interface Asker<Props, Model> {
  readonly props: Props;
  readonly model: Model;
  readonly reads: { readonly qadiAsking: SubjectState };
}

/** A `query` entry of {@link QadiDecision}: asked for the current subject, never restored from history. */
export interface DecisionEntry<Props, Model> {
  readonly query: typeof QadiDecision;
  readonly args: ($: Asker<Props, Model>) => DecisionArgs | undefined;
  readonly restore: false;
  readonly dropPrevious: true;
}

/** A `queryMany` entry of {@link QadiDecision}: one decision per resource, never restored from history. */
export interface DecisionsEntry<Props, Model> {
  readonly queryMany: typeof QadiDecision;
  readonly args: ($: Asker<Props, Model>) => ReadonlyArray<DecisionArgs>;
  readonly restore: false;
}

/**
 * The one builder of a single decision entry: `decision` and the headless gates go through it and
 * nothing else builds one (BEH-QD-892).
 *
 * `policy` and `resource` are functions of the component's props, Model and reads, so a gate can
 * take both from its props where `decision` passes a constant reference. The entry's `args` read the
 * subject's key and nothing else of it; with no subject known yet (`undefined`) they return
 * `undefined`, which disables the entry, so nothing is fetched until the subject is. Package-private:
 * out of the barrel.
 */
export const decisionEntry = <Props, Model>(
  policy: ($: Asker<Props, Model>) => PolicyRefWire,
  resource: (($: Asker<Props, Model>) => ResourceWire | undefined) | undefined,
): DecisionEntry<Props, Model> => ({
  query: QadiDecision,
  args: ($) => {
    const state = $.reads.qadiAsking;
    if (state === undefined) return undefined;
    const projection = resource?.($);
    return projection === undefined
      ? { subject: state.key, policy: policy($) }
      : { subject: state.key, policy: policy($), resource: projection };
  },
  restore: false,
  dropPrevious: true,
});

/**
 * One decision for the current subject: `queries: { canEdit: decision(catalog.ref("edit"), { resource }) }`.
 *
 * `resource` builds the projection from the component's props and Model. See {@link decisionEntry}
 * for what the entry's `args` carry.
 */
export const decision = <Ref extends PolicyRefWire, Props = unknown, Model = unknown>(
  ref: Ref,
  options?: { readonly resource?: ($: Asker<Props, Model>) => ProjectedResource<NoInfer<Ref>> | undefined },
): DecisionEntry<Props, Model> => decisionEntry(() => ref, options?.resource);

/**
 * One decision per resource for the current subject, as one `queryMany`: `queries: { rows: decisions(ref, { resources }) }`.
 *
 * With no subject known yet the list is empty, so nothing is fetched, and an empty `resources`
 * list asks nothing either. A `queryMany` entry takes no `dropPrevious`; a subject switch reads each
 * new key as `Initial` there.
 */
export const decisions = <Ref extends PolicyRefWire, Props = unknown, Model = unknown>(
  ref: Ref,
  options: { readonly resources: ($: Asker<Props, Model>) => ReadonlyArray<ProjectedResource<NoInfer<Ref>>> },
): DecisionsEntry<Props, Model> => ({
  queryMany: QadiDecision,
  args: ($) => {
    const state = $.reads.qadiAsking;
    return state === undefined
      ? []
      : options.resources($).map((resource) => ({ subject: state.key, policy: ref, resource }));
  },
  restore: false,
});
