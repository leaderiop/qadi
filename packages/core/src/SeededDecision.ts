/**
 * The seed records, their field structs and the verdict table: what a server-rendered decision is once it has crossed into a client.
 *
 * A seed is not a `Decision` ([ADR-QD-028](../../../spec/decisions/028-decision-hydration.md)):
 * it is a projection of one, carrying the verdict, the visible fields and the
 * obligations a UI acts on, and a trace only when the server chose to disclose
 * it. {@link SeededAllow} and {@link SeededDeny} say so in the type, so a reader
 * cannot take a withheld trace for an evaluated one, and no trace root or deny
 * reason has to be invented to make a seed look like what it is not.
 *
 * The records, the field structs and the verdict table are stated once here so
 * every client binding reads one copy, not its own (ADR-QD-157, ADR-QD-228). The
 * table is module-private; {@link seedEntryOf}, {@link seededDecisionOf} and
 * {@link seedEntryAgrees} are the only way through it. A near-leaf: it imports
 * the decision, its wire and the policy's type, and no reader, so a reader may
 * import it without a cycle (ADR-QD-037).
 *
 * No `"use client"`: this must also run under a server render.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import type { Allow, Deny, DecisionClaim } from "./Decision.ts";
import { decisionDisagreement } from "./Decision.ts";
import type { DecisionWire } from "./DecisionWire.ts";
import { DecisionWireAllow, DecisionWireDeny } from "./DecisionWire.ts";
import type { SubjectId } from "./Identity.ts";
import type { Policy } from "./Policy.ts";
import type { SubjectKey } from "./SubjectKey.ts";

/** The trace and reason were left out of the payload, as they are by default. */
const Withheld = Schema.TaggedStruct("Withheld", {});

/**
 * What a seeded allow knows about the server's trace.
 *
 * `Withheld` is the default and the security decision (BEH-QD-147): a trace
 * names every node's tag, its label and the sentence explaining why it refused,
 * readable by anyone with developer tools and by any script on the page.
 * `Disclosed` carries the server's own trace, when `dehydrateDecisions` was told
 * to ship it.
 *
 * Built from {@link DecisionWireAllow}'s own `trace` field, not a second
 * description of it (ADR-QD-002).
 */
export const AllowDisclosure = Schema.Union([
  Withheld,
  Schema.TaggedStruct("Disclosed", { trace: DecisionWireAllow.fields.trace }),
]);
export type AllowDisclosure = typeof AllowDisclosure.Type;

/**
 * What a seeded denial knows about the server's trace and reason.
 *
 * A denial's reason is the same disclosure as its trace in one sentence, so the
 * two are withheld together and disclosed together.
 */
export const DenyDisclosure = Schema.Union([
  Withheld,
  Schema.TaggedStruct("Disclosed", {
    trace: DecisionWireDeny.fields.trace,
    reason: DecisionWireDeny.fields.reason,
  }),
]);
export type DenyDisclosure = typeof DenyDisclosure.Type;

/**
 * The `DecisionWire` fields an allow entry and its seed do not carry.
 *
 * The subject lives on the envelope and on the seed's own `subjectId`, and the
 * trace is replaced by a `disclosure`.
 */
export const ALLOW_WITHHELD = ["subjectId", "trace"] as const;

/**
 * A deny entry withholds what an allow does, plus the two fields a denial
 * discloses only under `includeTrace`, inside its `disclosure`.
 *
 * A denial's `obligations` are always empty (BEH-QD-081, ADR-QD-019), so they are not carried.
 */
export const DENY_WITHHELD = [...ALLOW_WITHHELD, "obligations", "reason"] as const;

/**
 * An allow seed's fields, stated once: the wire's allow minus what it withholds, plus its disclosure.
 *
 * `_tag` is omitted because the class carries its own (ADR-QD-078). The payload
 * entry is built from these same fields, so the entry and the seed cannot
 * disagree (ARCH-91, ADR-QD-157, the ADR-QD-135 pattern). `visibleFields` is the
 * wire's optional key, absent when the server sent none, which means every
 * field (see `VisibleFields`).
 */
export const AllowSeedFields = Schema.Struct({
  ...Struct.omit(DecisionWireAllow.fields, ["_tag", ...ALLOW_WITHHELD]),
  disclosure: AllowDisclosure,
});

/**
 * A denial seed's fields, stated once: the wire's denial minus what it withholds, plus its disclosure.
 *
 * See {@link AllowSeedFields}; a denial carries no `visibleFields`, `obligations` or `reason` outside its disclosure.
 */
export const DenySeedFields = Schema.Struct({
  ...Struct.omit(DecisionWireDeny.fields, ["_tag", ...DENY_WITHHELD]),
  disclosure: DenyDisclosure,
});

/**
 * The server's allow, as this client received it.
 *
 * Not an `Allow`: there is no evaluation tree here unless the server disclosed
 * one, and `_tag: "SeededAllow"` is distinct from `"Allow"` so
 * `Match.tagsExhaustive` (ADR-QD-003) and `Equal` cannot confuse the two. Read
 * its verdict with {@link permits}. Its fields are {@link AllowSeedFields} plus
 * the subject and, when one was given, the {@link SubjectKey} it was decided for.
 * The key is on the class and never in the fields, so the wire entry is unchanged
 * (ADR-QD-228).
 */
export class SeededAllow extends Data.TaggedClass("SeededAllow")<
  typeof AllowSeedFields.Type & { readonly subjectId: SubjectId; readonly subjectKey?: SubjectKey }
> {}

/**
 * The server's denial, as this client received it. See {@link SeededAllow}.
 * Its fields are {@link DenySeedFields} plus the subject and the optional key.
 */
export class SeededDeny extends Data.TaggedClass("SeededDeny")<
  typeof DenySeedFields.Type & { readonly subjectId: SubjectId; readonly subjectKey?: SubjectKey }
> {}

/** A decision rebuilt from a payload, which is a projection and not an evaluation. */
export type SeededDecision = SeededAllow | SeededDeny;

/**
 * Anything a decision atom can hold: an evaluated decision, or a seeded one.
 *
 * Closed (ADR-QD-003): four distinct tags. A consumer comparing
 * `decision._tag === "Allow"` keeps compiling and now treats a seeded allow as
 * not allowed, which fails closed — it never grants anything. Read the verdict
 * with {@link permits}.
 */
export type ClientDecision = Allow | Deny | SeededAllow | SeededDeny;

/** The verdict of every case, exhaustively: a fifth tag is a compile error here. */
const verdictOf: (self: ClientDecision) => boolean = Match.type<ClientDecision>().pipe(
  Match.tagsExhaustive({
    Allow: () => true,
    SeededAllow: () => true,
    Deny: () => false,
    SeededDeny: () => false,
  }),
);

const seededOf: (self: ClientDecision) => boolean = Match.type<ClientDecision>().pipe(
  Match.tagsExhaustive({
    Allow: () => false,
    SeededAllow: () => true,
    Deny: () => false,
    SeededDeny: () => true,
  }),
);

/**
 * Whether a decision permits the action, evaluated or seeded.
 *
 * The one verdict read for a {@link ClientDecision}: `isAllowed` from
 * `@qadi/core` rejects one, on purpose, so the compiler finds every site that
 * would have read a seed as if it were an evaluation. A type predicate, so the
 * `false` branch narrows to the two denial classes.
 */
export const permits = (self: ClientDecision): self is Allow | SeededAllow => verdictOf(self);

/** Whether a decision is a server seed rather than this client's own evaluation. */
export const isSeeded = (self: ClientDecision): self is SeededDecision => seededOf(self);

/**
 * One decision's wire form inside a hydration payload: the seed's fields under the wire's tag.
 *
 * The subject lives on the envelope instead of each entry, and the trace (and,
 * for a denial, the reason) is replaced by a `disclosure`. Built from the seed's
 * own fields, so the payload and the seed read one statement and no field list is
 * written twice (ARCH-91, ADR-QD-157).
 */
export const SeedEntry = Schema.Union([
  Schema.TaggedStruct("Allow", AllowSeedFields.fields),
  Schema.TaggedStruct("Deny", DenySeedFields.fields),
]);
export type SeedEntry = typeof SeedEntry.Type;

/** A wire verdict: the closed set of tags `encodeDecision` produces. */
type WireVerdict = DecisionWire["_tag"];
type WireOf = { readonly [V in WireVerdict]: Extract<DecisionWire, { readonly _tag: V }> };
type EntryOf = { readonly [V in WireVerdict]: Extract<SeedEntry, { readonly _tag: V }> };
type SeedOf = { readonly Allow: SeededAllow; readonly Deny: SeededDeny };
type DisclosedOf = {
  readonly [V in WireVerdict]: Extract<EntryOf[V]["disclosure"], { readonly _tag: "Disclosed" }>;
};

/** What one verdict does at the three places the Allow/Deny branch used to be written. */
interface Row<V extends WireVerdict> {
  readonly entry: (wire: WireOf[V], includeTrace: boolean) => EntryOf[V];
  readonly seed: (entry: EntryOf[V], subjectId: SubjectId, subjectKey?: SubjectKey) => SeedOf[V];
  readonly claim: (entry: EntryOf[V], disclosure: DisclosedOf[V]) => DecisionClaim;
}

/**
 * Each wire verdict's row: its payload entry, its seed and its claim against a disclosed trace.
 *
 * The Allow/Deny branch was written in three places of `@qadi/react`'s hydration
 * engine. A mapped type over `DecisionWire["_tag"]` makes a verdict without a row
 * a compile error, the closed-table pattern of `FieldLattice.ts` (ADR-QD-092) and
 * `HYDRATION_DROP_TABLE` (ADR-QD-152). The entry is built from `encodeDecision`'s
 * value, never from a struct's keys, because that value's key order is the
 * payload's bytes. The deny claim's `obligations: []` and the reason from the
 * disclosure are the agreement rule, unchanged (INV-QD-170) (ARCH-91, ADR-QD-157).
 */
const VERDICTS: { readonly [V in WireVerdict]: Row<V> } = {
  Allow: {
    entry: (wire, includeTrace) => ({
      ...Struct.omit(wire, ALLOW_WITHHELD),
      disclosure: includeTrace ? { _tag: "Disclosed", trace: wire.trace } : { _tag: "Withheld" },
    }),
    seed: (entry, subjectId, subjectKey) =>
      new SeededAllow({ ...entry, subjectId, ...(subjectKey === undefined ? {} : { subjectKey }) }),
    claim: (entry) => ({ verdict: "Allow", visibleFields: entry.visibleFields, obligations: entry.obligations }),
  },
  Deny: {
    entry: (wire, includeTrace) => ({
      ...Struct.omit(wire, DENY_WITHHELD),
      disclosure: includeTrace
        ? { _tag: "Disclosed", trace: wire.trace, reason: wire.reason }
        : { _tag: "Withheld" },
    }),
    seed: (entry, subjectId, subjectKey) =>
      new SeededDeny({ ...entry, subjectId, ...(subjectKey === undefined ? {} : { subjectKey }) }),
    claim: (_entry, disclosure) => ({ verdict: "Deny", reason: disclosure.reason, obligations: [] }),
  },
};

/** The one place a verdict becomes its row, generic so a call keeps its value and its row correlated. */
const rowOf = <V extends WireVerdict>(tag: V): Row<V> => VERDICTS[tag];

/**
 * A wire decision as a payload entry: the trace, and a denial's reason, ship only under `includeTrace`.
 *
 * The keys keep `encodeDecision`'s order minus the withheld ones, then `disclosure`
 * last, because that order is the payload's bytes.
 */
export const seedEntryOf = <V extends WireVerdict>(
  wire: WireOf[V] & { readonly _tag: V },
  includeTrace: boolean,
): EntryOf[V] => rowOf(wire._tag).entry(wire, includeTrace);

/**
 * A payload entry as the seed a client holds for the given subject.
 *
 * The key is passed only when the caller has one, so a keyless seed has no
 * `subjectKey` property at all (`exactOptionalPropertyTypes`).
 */
export const seededDecisionOf = <V extends WireVerdict>(
  entry: EntryOf[V] & { readonly _tag: V },
  subjectId: SubjectId,
  subjectKey?: SubjectKey,
): SeedOf[V] => rowOf(entry._tag).seed(entry, subjectId, subjectKey);

/**
 * Whether an entry's disclosed trace agrees with the entry, and with its policy's tag when one is given.
 *
 * A disclosed trace names the root policy it traced, and the evaluator's root
 * tag is always the policy's own `_tag`. One that says otherwise is not a trace
 * of this entry's policy, hand-built or spliced from another entry, so the entry
 * is refused rather than seeded with it. The tag is checked only when a caller
 * has a policy to name; a wire codec that has none passes none.
 *
 * The entry also repeats the verdict, `visibleFields`, `obligations` and
 * (a denial's) `reason` that the trace root already holds. {@link decisionDisagreement}
 * is the one rule for whether two such copies agree; the verdict's row only
 * shapes the claim (INV-QD-170). A `Withheld` entry has no trace, so its fields
 * are the only copy and there is nothing to compare.
 */
export const seedEntryAgrees = (entry: SeedEntry, policyTag?: Policy["_tag"]): boolean => {
  if (entry.disclosure._tag !== "Disclosed") return true;
  if (policyTag !== undefined && entry.disclosure.trace.policyTag !== policyTag) return false;
  return decisionDisagreement(claimOf(entry, entry.disclosure), entry.disclosure.trace) === undefined;
};

const claimOf = <V extends WireVerdict>(
  entry: EntryOf[V] & { readonly _tag: V },
  disclosure: DisclosedOf[V],
): DecisionClaim => rowOf(entry._tag).claim(entry, disclosure);
