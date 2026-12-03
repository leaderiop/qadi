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
import * as Hash from "effect/Hash";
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
}

/** What an unkeyable policy's ref carries in place of a hash; `resolve` refuses it before comparing. */
const UNKEYABLE_HASH = "00000000";

/** The rendered hash of each policy object, computed once; `none` when the policy has no key. */
const hashes = new WeakMap<Policy, Option.Option<string>>();

const render = (text: string): string => (Hash.string(text) >>> 0).toString(16).padStart(8, "0");

const hashOf = (policy: Policy): Option.Option<string> => {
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
  return {
    ref: <N extends keyof R & string>(name: N) => {
      const policy = entry(name);
      const hash = policy === undefined ? Option.none() : hashOf(policy);
      return refFor<N>()(`${name}#${Option.getOrElse(hash, () => UNKEYABLE_HASH)}`);
    },
    resolve: (ref) => {
      const at = ref.lastIndexOf("#");
      if (at === -1) return Option.none();
      const policy = entry(ref.slice(0, at));
      if (policy === undefined) return Option.none();
      const hash = hashOf(policy);
      const offered = ref.slice(at + 1);
      return Option.isSome(hash) && /^[0-9a-f]{8}$/.test(offered) && hash.value === offered
        ? Option.some(policy)
        : Option.none();
    },
  };
};
