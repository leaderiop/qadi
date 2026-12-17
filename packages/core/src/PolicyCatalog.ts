/**
 * A named set of policies a client refers to by `name#hash`.
 *
 * A policy crosses to the server by reference and never by body, so the server
 * evaluates the policy it holds and never one a client sent. The hash is the
 * decision cache's own text for the policy ({@link canonicalKey}) put through
 * `Hash.string` and rendered as eight lowercase hex digits. It detects drift between
 * two builds of one catalog, a client that names a policy the server holds in another
 * form. It is not a security boundary: anyone holding the policy computes it, and
 * authorisation never depends on it.
 *
 * A catalog is a plain value with plain functions, total and synchronous. A policy
 * `canonicalKey` refuses (a function in a literal, a class instance, a cycle in
 * `HasCustom.params`) still gets a ref, ending `#00000000`, and `resolve` refuses that
 * ref always: the refusal's text is never hashed, so no ref can match it.
 *
 * A leaf of `effect` and of `./Policy.ts` and `./PortKey.ts`; no `"use client"`, so a
 * server render reads it too.
 */
import * as Brand from "effect/Brand";
import * as Context from "effect/Context";
import * as Hash from "effect/Hash";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { Policy } from "./Policy.ts";
import { canonicalKey } from "./PortKey.ts";

/** A policy reference: any text ending in `#` and eight lowercase hex digits. */
export type PolicyRefWire = string & Brand.Brand<"PolicyRef">;

/** Type-only: the key of the phantom field that carries a policy's name in a reference's type. */
declare const policyName: unique symbol;

/**
 * The phantom a reference carries to name its policy: no value has it, and it is optional so the
 * brand below can be made without a cast. Invariant in `N` (a function of `N` to `N`), so a
 * reference for one policy is no reference for another, and no name is a subtype of `string`'s.
 */
interface NamesPolicy<N extends string> {
  readonly [policyName]?: (name: N) => N;
}

/**
 * A reference whose type also names its policy.
 *
 * `PolicyCatalog.ref` returns it, so a value made for one policy (a resource projected to the
 * keys that policy reads) cannot be given where another policy is asked. It is a
 * {@link PolicyRefWire}, so every place that takes a ref takes it. A plain `PolicyRefWire` is not
 * one: the `NamedPolicyRef` brand is what only `ref` makes, and the name sits in a phantom field
 * (`NamesPolicy`) and not in a brand key, so the brand's constructor stays generic in `N`.
 */
export type PolicyRefOf<N extends string> = PolicyRefWire & Brand.Brand<"NamedPolicyRef"> & NamesPolicy<N>;

/** Module-private: a ref is built only in this file, from a name and a rendered hash. */
const brandPolicyRef = Brand.nominal<PolicyRefWire>();

/**
 * Module-private: the one place a ref's text is made a {@link PolicyRefOf}.
 *
 * `Brand.nominal` states the brand and checks nothing, like every nominal brand; the fact is that
 * `definePolicies.ref` built this text from the name `N`. Generic in `N` because `N` is in no brand key,
 * so the constructor's `Brand.Unbranded` parameter resolves to the text.
 */
const refFor = <N extends string>() => Brand.nominal<PolicyRefOf<N>>();

/** The schema of a {@link PolicyRefWire}, parsed at the last `#` because a name may hold one. */
export const PolicyRefWire = Schema.String.check(Schema.isPattern(/#[0-9a-f]{8}$/)).pipe(
  Schema.fromBrand("PolicyRef", brandPolicyRef),
);

/** A catalog of the policies in `R`: a typed `ref` and a fail-closed `resolve`. */
export interface PolicyCatalog<R extends Readonly<Record<string, Policy>>> {
  /** The reference for one of the catalog's own names, naming it in its type; any other name does not compile. */
  readonly ref: <N extends keyof R & string>(name: N) => PolicyRefOf<N>;
  /** The policy a reference names, only for a known name whose hash matches; otherwise none. */
  readonly resolve: (ref: string) => Option.Option<Policy>;
  /**
   * The reference the catalog gives a policy, found by canonical key text and never by object
   * identity, so a structurally equal policy built elsewhere gets it too.
   *
   * None for an undeclared policy, for one `canonicalKey` refuses, and for one two names declare:
   * a name is never invented or picked, and `#00000000` is never returned (ADR-QD-234).
   */
  readonly refOf: (policy: Policy) => Option.Option<PolicyRefWire>;
  /**
   * Every reference the catalog gives a policy, in the order the names were declared, found as {@link refOf} finds it.
   *
   * Empty for an undeclared policy and for one `canonicalKey` refuses; more than one for a policy two names
   * declare. {@link declaredPolicies} reads it so that a catalog's ambiguity vetoes a name instead of abstaining
   * (ADR-QD-234); `refOf` is the one-ref case of it.
   */
  readonly refsOf: (policy: Policy) => ReadonlyArray<PolicyRefWire>;
}

/**
 * What an unkeyable policy's ref carries in place of a hash; `resolve` refuses it before comparing.
 *
 * Exported for `GateRegistry.ts`'s `gateKeyOf`, which reads it back as "no key", so the sentinel has
 * one declaration. Not in the barrel.
 */
export const UNKEYABLE_HASH = "00000000";

/** The rendered hash of each policy object, computed once; `none` when the policy has no key. */
const hashes = new WeakMap<Policy, Option.Option<string>>();

const render = (text: string): string => (Hash.string(text) >>> 0).toString(16).padStart(8, "0");

/**
 * The rendered hash of a policy, the part of a ref after the last `#`; none when `canonicalKey` refuses it.
 *
 * Exported so a reader can name a record's policy by hash when no declared catalog does
 * (ADR-QD-234).
 */
export const policyHashOf = (policy: Policy): Option.Option<string> => {
  const known = hashes.get(policy);
  if (known !== undefined) return known;
  const key = canonicalKey(policy);
  const hash = Result.isSuccess(key) ? Option.some(render(key.success)) : Option.none();
  hashes.set(policy, hash);
  return hash;
};

/**
 * A catalog over `record`, whose later changes the catalog does not see.
 *
 * `resolve` parses a ref at the last `#`, reads the name with `Object.hasOwn` so an
 * inherited key (`constructor`, `__proto__`) is unknown, and recomputes the hash.
 */
export const definePolicies = <const R extends Readonly<Record<string, Policy>>>(
  record: R,
): PolicyCatalog<R> => {
  const table: Readonly<Record<string, Policy>> = Object.fromEntries(Object.entries(record));
  const entry = (name: string): Policy | undefined =>
    Object.hasOwn(table, name) ? table[name] : undefined;
  // Canonical key text to every ref its names give it; two names for one key make two refs.
  // Built lazily and once per catalog: a catalog that is never asked pays nothing.
  let byKey: Map<string, ReadonlyArray<PolicyRefWire>> | undefined;
  const refsByKey = (): Map<string, ReadonlyArray<PolicyRefWire>> => {
    if (byKey !== undefined) return byKey;
    const built = new Map<string, ReadonlyArray<PolicyRefWire>>();
    for (const [name, policy] of Object.entries(table)) {
      const key = canonicalKey(policy);
      if (Result.isFailure(key)) continue;
      built.set(key.success, [
        ...(built.get(key.success) ?? []),
        brandPolicyRef(`${name}#${render(key.success)}`),
      ]);
    }
    byKey = built;
    return built;
  };
  const answers = new WeakMap<Policy, ReadonlyArray<PolicyRefWire>>();
  const refsOf = (policy: Policy): ReadonlyArray<PolicyRefWire> => {
    const known = answers.get(policy);
    if (known !== undefined) return known;
    const key = canonicalKey(policy);
    const refs = Result.isSuccess(key) ? (refsByKey().get(key.success) ?? []) : [];
    answers.set(policy, refs);
    return refs;
  };
  const answerOf = new WeakMap<Policy, Option.Option<PolicyRefWire>>();
  return {
    refsOf,
    refOf: (policy) => {
      const known = answerOf.get(policy);
      if (known !== undefined) return known;
      const [only, ...rest] = refsOf(policy);
      const answer = only !== undefined && rest.length === 0 ? Option.some(only) : Option.none();
      answerOf.set(policy, answer);
      return answer;
    },
    ref: <N extends keyof R & string>(name: N) => {
      const policy = entry(name);
      const hash = policy === undefined ? Option.none() : policyHashOf(policy);
      return refFor<N>()(`${name}#${Option.getOrElse(hash, () => UNKEYABLE_HASH)}`);
    },
    resolve: (ref) => {
      const at = ref.lastIndexOf("#");
      if (at === -1) return Option.none();
      const policy = entry(ref.slice(0, at));
      if (policy === undefined) return Option.none();
      const hash = policyHashOf(policy);
      const offered = ref.slice(at + 1);
      return Option.isSome(hash) && /^[0-9a-f]{8}$/.test(offered) && hash.value === offered
        ? Option.some(policy)
        : Option.none();
    },
  };
};

/** What a host declares to say which of its catalogs name a policy: the one question a record's emitter asks. */
export interface DeclaredPoliciesShape {
  /** The ref the declared catalogs agree on for a policy, or none (see {@link PolicyCatalog.refOf}). */
  readonly refOf: (policy: Policy) => Option.Option<PolicyRefWire>;
}

/**
 * The optional service a host provides so each decision record names its policy as `name#hash`.
 *
 * Read with `Effect.serviceOption` beside the sink, so it adds nothing to the requirements and a host
 * that never declares one gets records with no `policyRef` key (ADR-QD-234).
 */
export class DeclaredPolicies extends Context.Service<DeclaredPolicies, DeclaredPoliciesShape>()(
  "qadi/DeclaredPolicies",
) {}

/**
 * The {@link DeclaredPolicies} layer over some catalogs: a policy gets a ref only when exactly one distinct
 * ref text results from asking every catalog for every ref it gives, so two names for one policy, across
 * catalogs or inside one, name nothing rather than the wrong one. A catalog that holds a policy under two
 * names counts both, so it vetoes: no other catalog's single ref stands over it (ADR-QD-234).
 */
export const declaredPolicies = (
  ...catalogs: ReadonlyArray<Pick<PolicyCatalog<Readonly<Record<string, Policy>>>, "refsOf">>
): Layer.Layer<DeclaredPolicies> =>
  Layer.succeed(DeclaredPolicies, {
    refOf: (policy) => {
      const refs = new Set<PolicyRefWire>(catalogs.flatMap((catalog) => catalog.refsOf(policy)));
      const [only, ...rest] = refs;
      return only !== undefined && rest.length === 0 ? Option.some(only) : Option.none();
    },
  });
