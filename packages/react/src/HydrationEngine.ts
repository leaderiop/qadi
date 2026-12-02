/**
 * The hydration payload codec, in both directions, and the two entry points over it.
 *
 * That is `dehydrateDecisions` and `hydrateDecisions`, which a consumer calls
 * (the latter through the atom set's `hydrateWith`). Each direction is a
 * planner, exported for tests and kept out of the barrel, that returns the
 * `HydrationEvent`s a call implies and writes no count and calls no reporter, and
 * its entry point is its only caller in package source. `HydrationEvent.ts` is
 * the one place those events become counts and reports (ARCH-60). The seed slot a
 * question keeps its seeds in, the rule that the client's own answer wins
 * ([INV-QD-028](../../../spec/invariants.md)) and the once-per-registry
 * announcement of a disagreement are `SeededQuestion.ts`'s (ADR-QD-155). Both
 * planners are pure: `planHydration` names the seeds a payload earns as values and
 * holds none. `hydrateWith` is where a planned seed is held, through the
 * {@link HydrationSeedLookup} it is handed, and this module does nothing else with a
 * seed.
 *
 * Both entry points are **synchronous**. Nothing here touches React; the
 * output of `hydrateDecisions` is `QadiProviderProps.initialValues`.
 *
 * The security shape of this module is the point, and it is
 * [ADR-QD-028](../../../spec/decisions/028-decision-hydration.md): a payload is
 * authorization state crossing a network, so it is **bound to a subject id**, it
 * **carries no trace** by default, and every entry it cannot verify is
 * **dropped** rather than trusted.
 *
 * The barrel names an exact list of this module's names, and those are public:
 * the two entry points and the payload and option types, which it names here, and
 * `InitialValues`, which it names through the re-export of `QadiProvider.tsx`.
 * Every name it does not list is package-private (AGENTS.md §9). A consumer
 * that could reach a seed slot could write an authorization decision straight
 * into the registry, bypassing the subject check and the evaluator
 * ([ADR-QD-039](../../../spec/decisions/039-a-seed-is-not-an-authority.md)). The
 * entry points sit with the codec because the structural target removed the cycle
 * that kept them apart (ADR-QD-204). This file imports nothing from `QadiAtoms.ts`
 * or `QadiProvider.tsx`, so no cycle (counting `import type` edges, ADR-QD-037)
 * can form through it.
 *
 * **A seed is not a `Decision`**: `SeededDecision.ts` holds the closed types
 * that say so, and this module rebuilds one from a payload without inventing a
 * trace root or a deny reason to make it look like an evaluation.
 *
 * No `"use client"`: this must also run under a server render.
 */
import type {
  AuthSubject,
  Decision,
  DecisionClaim,
  DecisionWire,
  DehydrationDropReason,
  Policy,
  SubjectId,
} from "@qadi/core";
import {
  decisionDisagreement,
  Policy as PolicySchema,
  encodeDecision,
  untrustedDecoder,
} from "@qadi/core";
import type { UntrustedValueRefusal } from "@qadi/core";
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Atom from "effect/reactivity/Atom";
import { reporterFor, SIGNALS } from "./DeveloperSignals.ts";
import { dehydrationBuckets, dropEvents, entryBuckets } from "./HydrationBuckets.ts";
import type { DecisionEntry, EntryDropReason, HydrationDropReporter, PayloadRefusalReason } from "./HydrationEvent.ts";
import { DehydrateEvent, HydrateEvent, emitDehydrate, emitHydrate } from "./HydrationEvent.ts";
import type { AskedQuestion } from "./QuestionBook.ts";
import type { SeededDecision } from "./SeededDecision.ts";
import { ALLOW_WITHHELD, AllowSeedFields, DENY_WITHHELD, DenySeedFields, SeededAllow, SeededDeny } from "./SeededDecision.ts";
import type { HydrationSeedLookup } from "./SeededQuestion.ts";

/** Seed values applied when the provider creates its registry. */
export type InitialValues = Iterable<readonly [Atom.Atom<unknown>, unknown]>;

// ---------------------------------------------------------------------------
// The payload
// ---------------------------------------------------------------------------

/**
 * One decision's wire form inside a payload: the seed's fields under the wire's tag.
 *
 * The subject lives on the envelope instead of each entry, and the trace (and,
 * for a denial, the reason) is replaced by a `disclosure`. The entry is built from
 * the seed's own fields, so the payload and the seed read one statement and no
 * field list is written twice (ARCH-91).
 */
const AllowEntry = Schema.TaggedStruct("Allow", AllowSeedFields.fields);

const DenyEntry = Schema.TaggedStruct("Deny", DenySeedFields.fields);

/**
 * One entry of a version-3 payload.
 *
 * `policy` is declared as `Schema.Unknown` rather than left off so decoding with
 * the module's strict decode — `onExcessProperty: "error"` — flags a
 * genuinely unrecognized key without also flagging `policy` itself. It has its
 * own decode path (`decodePolicy`) because it needs a type transformation
 * this struct does not perform, and folding it in would run `PolicySchema` a
 * second time.
 */
const DehydratedEntryWire = Schema.Struct({
  policy: Schema.Unknown,
  resource: Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  decision: Schema.Union([AllowEntry, DenyEntry]),
});

/** One dehydrated entry. `policy` is a plain JSON value, not a `Policy`. */
export type DehydratedEntry = typeof DehydratedEntryWire.Type;

/**
 * The payload's version: the only one `hydrateWith` reads (ADR-QD-078).
 *
 * Version 3 added the trace's optional `undetermined` mark to a disclosed trace (ADR-QD-214).
 * It is a version of its own, apart from the sink wire's, because a client of the previous
 * release must refuse such a payload by its version, not by an excess key it cannot read.
 */
const PAYLOAD_VERSION = 3;

const DehydratedDecisionsWire = Schema.Struct({
  version: Schema.Literal(PAYLOAD_VERSION),
  subjectId: Schema.optional(Schema.String),
  entries: Schema.Array(DehydratedEntryWire),
});

/**
 * A serializable projection of decisions, bound to one subject.
 *
 * Named for what it is. It is **not** `ReadonlyArray<Decision>`: the trace and a
 * denial's reason are withheld unless disclosed, so a hydrated decision is not
 * equal to the one the server made. It carries the same verdict, visible fields
 * and obligations — the things a UI acts on.
 *
 * `subjectId` is the subject these decisions were made for, checked on
 * hydration. **`undefined` means an empty payload** — `dehydrateDecisions([])`,
 * with no entries to name a subject — and is not itself a subject id
 * (EC-06): `""` would look like data a caller could key a cache on, when it
 * means "there is nothing here". A real subject id is never empty.
 */
export type DehydratedDecisions = typeof DehydratedDecisionsWire.Type;

/**
 * The envelope alone, with entries left as `unknown`.
 *
 * Entries are decoded one at a time so a bad one is dropped by itself rather
 * than taking the payload with it.
 */
const Envelope = DehydratedDecisionsWire.mapFields(
  Struct.assign({ entries: Schema.Array(Schema.Unknown) }),
);

/**
 * Encoding a typed policy **can** fail, so this side returns an `Option` too.
 *
 * The public constructors accept policies the schema refuses — `gte(NaN)`,
 * `gte(-Infinity)`, `hasRelationship(…, { depth: 1.5 })` — and an encode that
 * threw would crash a server's render. An entry whose policy does not encode is
 * left out as `UnencodablePolicy` instead (ARCH-60).
 */
const encodePolicy = Schema.encodeOption(PolicySchema);

/**
 * Every untrusted read in this module goes through `UntrustedDecode.ts`'s
 * decoder: the depth guard, then the strict decode, in that order, so a payload
 * nested past the call stack's limit is a typed refusal rather than a raw
 * `RangeError` defect. Decoding is the untrusted side, so a malformed value is
 * dropped rather than thrown on — the same fail-closed treatment a mismatched
 * subject gets.
 *
 * The envelope decoder leaves `entries` unwalked and each entry is guarded from
 * its own root by the entry decoder (INV-QD-306), which is what keeps one
 * hostile entry from refusing the payload or its siblings. The entry's `policy`
 * is then decoded again from its own root: that entry-then-policy double check
 * is deliberate and measured (ADR-QD-143), and it is why the policy decoder's
 * `TooDeep` arm is the same code the entry decoder's is.
 */
const decodePolicy = untrustedDecoder(PolicySchema, { unknownKeys: "refuse" }).decode;

/**
 * A payload whose `version` is not {@link PAYLOAD_VERSION}, raised by the
 * envelope decoder's `prepare`: a refusal of this module's own, beside the
 * decoder's `TooDeep` and `Malformed`, so `prepare` fails without a cast.
 */
type PayloadVersionRefusal = Data.TaggedEnum<{ UnsupportedPayloadVersion: {} }>;
const PayloadVersionRefusal = Data.taggedEnum<PayloadVersionRefusal>();

/**
 * Only `version: 3` is read. Any other value — version 2, the previous release's
 * format, or none, the format 0.9 and earlier wrote, whose reader 0.11.0 removed
 * (ADR-QD-078's 2026-10-06 amendment) — is a format this client does not read,
 * which is not the same as a malformed one. A payload is written and read by the
 * same release, so a version mismatch is the signature of mismatched releases
 * and no older version is retained. A value that is
 * not an object (an array included) passes through for the decode to call
 * malformed.
 */
const checkVersion = (input: unknown): Result.Result<unknown, PayloadVersionRefusal> =>
  Predicate.isObject(input) && (!Object.hasOwn(input, "version") || input["version"] !== PAYLOAD_VERSION)
    ? Result.fail(PayloadVersionRefusal.UnsupportedPayloadVersion())
    : Result.succeed(input);

/**
 * The payload decoder. `entries` is unwalked, since each entry is guarded from its
 * own root below (INV-QD-306), and the version is checked after the guard and
 * before the strict decode, so a version-4 payload nested past the bound is
 * `PayloadTooDeep`, not `UnsupportedPayloadVersion` (BEH-QD-488).
 */
const decodeEnvelope = untrustedDecoder(Envelope, {
  unknownKeys: "refuse",
  unwalked: ["entries"],
  prepare: checkVersion,
}).decode;

/**
 * What raises a whole-payload refusal: one of the payload decoder's own
 * refusals, by tag, or the subject check.
 *
 * Exported for `HydrationBuckets.tst.ts`; this module is package-private and out
 * of the barrel (AGENTS.md §9, ADR-QD-099).
 */
export type PayloadProducer =
  | (UntrustedValueRefusal | PayloadVersionRefusal)["_tag"]
  | "SubjectCheck";

/**
 * Each whole-payload refusal reason, and the producer that raises it.
 *
 * One row per reason of core's drop-reason table of kind `payload`, so a
 * `payload` row the table gains does not compile here until its producer is
 * stated (ADR-QD-183, amending ADR-QD-152's consequence that such a row compiled
 * everywhere), and a new producer then needs its slot in {@link PAYLOAD_REASONS}.
 * That is the whole of what the compiler checks: it cannot check that a call site
 * raises the producer. A producer given a slot and never raised compiles, and the
 * conformance test is what drives each row.
 *
 * A runtime value on purpose, though the engine reads it only as a type
 * (`typeof PAYLOAD_PRODUCERS`): it is the record that conformance test drives,
 * one refusal per row, and the source of truth {@link PAYLOAD_REASONS} is checked
 * against. Exported for that test and for `HydrationBuckets.tst.ts`; this module
 * is package-private and out of the barrel.
 */
export const PAYLOAD_PRODUCERS = {
  PayloadSubjectMismatch: "SubjectCheck",
  UnsupportedPayloadVersion: "UnsupportedPayloadVersion",
  MalformedPayload: "Malformed",
  PayloadTooDeep: "TooDeep",
} satisfies { readonly [R in PayloadRefusalReason]: PayloadProducer };

/**
 * The union itself when it has exactly one member, `never` otherwise.
 *
 * Exported for `HydrationBuckets.tst.ts`; this module is package-private and out
 * of the barrel.
 */
export type OnlyMember<U, All = U> = U extends unknown ? ([All] extends [U] ? U : never) : never;

/**
 * The one reason whose row in `Rows` names `P`, and `never` when no row does or
 * two rows do.
 *
 * `Rows` is {@link PAYLOAD_PRODUCERS} unless a type pin supplies another record
 * to show what a doubled or an unnamed producer types its slot. Exported for
 * `HydrationBuckets.tst.ts`; this module is package-private and out of the
 * barrel.
 */
export type ReasonRaisedBy<
  P extends PayloadProducer,
  Rows extends { readonly [R in PayloadRefusalReason]: PayloadProducer } = typeof PAYLOAD_PRODUCERS,
> = OnlyMember<
  { readonly [R in PayloadRefusalReason]: Rows[R] extends P ? R : never }[PayloadRefusalReason]
>;

/**
 * Each producer, and the reason its refusal is reported under: the inverse of
 * {@link PAYLOAD_PRODUCERS}, checked against it. A producer no row names, or two
 * rows name, types its slot `never`, and a decoder refusal with no slot is a
 * missing property, so the two directions cannot disagree. Indexed by the
 * refusal's own tag, so it needs no `Object.hasOwn` (AGENTS.md §5a, as
 * `VERDICTS`).
 *
 * Exported for `HydrationBuckets.tst.ts`; this module is package-private and out
 * of the barrel.
 */
export const PAYLOAD_REASONS: { readonly [P in PayloadProducer]: ReasonRaisedBy<P> } = {
  TooDeep: "PayloadTooDeep",
  Malformed: "MalformedPayload",
  UnsupportedPayloadVersion: "UnsupportedPayloadVersion",
  SubjectCheck: "PayloadSubjectMismatch",
};

const decodeEntry = untrustedDecoder(DehydratedEntryWire, { unknownKeys: "refuse" }).decode;

/**
 * Where a refused entry read lands: `TooDeep` is `EntryTooDeep` whichever read
 * raised it, `Malformed` is `malformed`, the reason of the read that did
 * (`MalformedEntry` for the entry, `UndecodablePolicy` for the policy). Shared by
 * both reads.
 */
const entryDropReason = (refusal: UntrustedValueRefusal, malformed: EntryDropReason): EntryDropReason =>
  Match.value(refusal).pipe(
    Match.tagsExhaustive({
      TooDeep: (): EntryDropReason => "EntryTooDeep",
      Malformed: (): EntryDropReason => malformed,
    }),
  );

export interface DehydrateOptions {
  /**
   * Ship the full trace, and a denial's reason.
   *
   * Off by default, and the default is the security decision. A trace names every
   * node's tag, its label and the sentence explaining why it refused — a
   * description of the policy's internal structure plus which branch this subject
   * failed, readable by anyone with developer tools and by any script on the page.
   * Withheld, an entry carries `disclosure: { _tag: "Withheld" }` and neither.
   */
  readonly includeTrace?: boolean;
  /**
   * Called with the entries left out of the payload, and why — once per reason,
   * with `wholePayload` always `false` (a server builds a payload; it never
   * refuses one whole).
   *
   * The same `HydrationDrop` shape `HydrateOptions.onDropped` receives, so one
   * function over `HydrationDropReason` serves both ends. Supplying this replaces
   * the development-mode console warning and runs in production, exactly as
   * `onHydrationMismatch` does — an entry left out means something upstream fed
   * this call another user's decision or built a policy the schema cannot carry,
   * which is a bug worth alerting on rather than only logging.
   *
   * It observes; it cannot change the outcome. The entries are left out either
   * way ([BEH-QD-146](../../../spec/behaviors/19-hydration.md)) — the only safe
   * reading of a mixed payload is to trust none of it.
   */
  readonly onDropped?: HydrationDropReporter<DecisionEntry, DehydrationDropReason>;
}

/** A wire verdict: the closed set of tags `encodeDecision` produces. */
type WireVerdict = DecisionWire["_tag"];
type WireOf = { readonly [V in WireVerdict]: Extract<DecisionWire, { readonly _tag: V }> };
type EntryOf = { readonly [V in WireVerdict]: Extract<DehydratedEntry["decision"], { readonly _tag: V }> };
type SeedOf = { readonly Allow: SeededAllow; readonly Deny: SeededDeny };
type DisclosedOf = {
  readonly [V in WireVerdict]: Extract<EntryOf[V]["disclosure"], { readonly _tag: "Disclosed" }>;
};

/** What one verdict does at the three places the Allow/Deny branch used to be written. */
interface Row<V extends WireVerdict> {
  readonly entry: (wire: WireOf[V], includeTrace: boolean) => EntryOf[V];
  readonly seed: (entry: EntryOf[V], subjectId: SubjectId) => SeedOf[V];
  readonly claim: (entry: EntryOf[V], disclosure: DisclosedOf[V]) => DecisionClaim;
}

/**
 * Each wire verdict's row: its payload entry, its seed and its claim against a disclosed trace.
 *
 * The Allow/Deny branch was written in `dehydrateDecision`, `rebuild` and
 * `entryAgrees`. A mapped type over `DecisionWire["_tag"]` makes a verdict
 * without a row a compile error, the closed-table pattern of `FieldLattice.ts`
 * (ADR-QD-092) and `HYDRATION_DROP_TABLE` (ADR-QD-152). The entry is built from
 * `encodeDecision`'s value, never from a struct's keys, because that value's key
 * order is the payload's bytes. The deny claim's `obligations: []` and the
 * reason from the disclosure are `entryAgrees`' rule, unchanged (INV-QD-170)
 * (ARCH-91, ADR-QD-157).
 */
const VERDICTS: { readonly [V in WireVerdict]: Row<V> } = {
  Allow: {
    entry: (wire, includeTrace) => ({
      ...Struct.omit(wire, ALLOW_WITHHELD),
      disclosure: includeTrace ? { _tag: "Disclosed", trace: wire.trace } : { _tag: "Withheld" },
    }),
    seed: (entry, subjectId) => new SeededAllow({ ...entry, subjectId }),
    claim: (entry) => ({ verdict: "Allow", visibleFields: entry.visibleFields, obligations: entry.obligations }),
  },
  Deny: {
    entry: (wire, includeTrace) => ({
      ...Struct.omit(wire, DENY_WITHHELD),
      disclosure: includeTrace
        ? { _tag: "Disclosed", trace: wire.trace, reason: wire.reason }
        : { _tag: "Withheld" },
    }),
    seed: (entry, subjectId) => new SeededDeny({ ...entry, subjectId }),
    claim: (_entry, disclosure) => ({ verdict: "Deny", reason: disclosure.reason, obligations: [] }),
  },
};

/** The one place a verdict becomes its row, generic so a call keeps its value and its row correlated. */
const rowOf = <V extends WireVerdict>(tag: V): Row<V> => VERDICTS[tag];

const entryOf = <V extends WireVerdict>(wire: WireOf[V] & { readonly _tag: V }, includeTrace: boolean): EntryOf[V] =>
  rowOf(wire._tag).entry(wire, includeTrace);

const seedOf = <V extends WireVerdict>(entry: EntryOf[V] & { readonly _tag: V }, subjectId: SubjectId): SeedOf[V] =>
  rowOf(entry._tag).seed(entry, subjectId);

const claimOf = <V extends WireVerdict>(
  entry: EntryOf[V] & { readonly _tag: V },
  disclosure: DisclosedOf[V],
): DecisionClaim => rowOf(entry._tag).claim(entry, disclosure);

const dehydrateDecision = (decision: Decision, includeTrace: boolean): DehydratedEntry["decision"] =>
  entryOf(encodeDecision(decision), includeTrace);

/**
 * One decision as a payload entry, or `None` when its policy does not encode.
 *
 * Derived from `encodeDecision`, so the fields a decision ships are the ones
 * `@qadi/core` says it has. The trace, and a denial's reason, ship only under
 * `includeTrace`. Reached only through {@link dehydrateDecisions}.
 */
const dehydrateEntry = (entry: DecisionEntry, includeTrace: boolean): Option.Option<DehydratedEntry> =>
  Option.map(encodePolicy(entry.policy), (policy) => ({
    policy,
    resource: entry.resource,
    decision: dehydrateDecision(entry.decision, includeTrace),
  }));

/**
 * What {@link dehydrateDecisions} produces, and the events it implies.
 *
 * A plan is pure: it writes no metric and calls no reporter. `dehydrateDecisions`
 * is its one caller in the package, which `HYDRATION_SEAM_BUDGET` in
 * `scripts/check-house-style.mjs` holds, so no payload is built that skips the
 * subject filter, its count or its report (ARCH-51, ADR-QD-078). Consumers cannot
 * reach it, because the package's `exports` map is a closed list and the barrel
 * does not name it (ADR-QD-099).
 *
 * The first entry's `subjectId` names the payload and any entry disagreeing with
 * it is **dropped**, because a payload mixing subjects is a bug whose only safe
 * reading is to trust none of it. Of the rest, an entry whose policy does not
 * encode is left out as `UnencodablePolicy`, so the call is total: one
 * `LeftOut` per non-empty reason, then `Dehydrated` for what was written. The
 * left-out events come from the side's bucket record.
 */
export const planDehydration = (
  entries: ReadonlyArray<DecisionEntry>,
  includeTrace: boolean,
): DehydrationPlan => {
  // `undefined`, not `""` (EC-06): an empty `entries` names no subject at
  // all, and `""` is not a value `SubjectId` can actually hold, so it read as
  // data rather than as "nothing here." `subjectId` is `undefined` only when
  // `entries` is already empty, so the loop below sees no entry in that case
  // and needs no special-casing.
  const subjectId = entries[0]?.decision.subjectId;

  // The subject filter first, so a foreign entry is never encoded and an entry
  // both foreign and unencodable is `ForeignSubject`.
  const drops = dehydrationBuckets();
  const written: Array<DehydratedEntry> = [];
  for (const entry of entries) {
    if (entry.decision.subjectId !== subjectId) {
      drops.ForeignSubject.push(entry);
      continue;
    }
    const encoded = dehydrateEntry(entry, includeTrace);
    if (Option.isSome(encoded)) written.push(encoded.value);
    else drops.UnencodablePolicy.push(entry);
  }

  // Said, not merely done. Dropping is correct and specified; doing it in
  // silence is what let a server ship one row where it meant to ship a thousand
  // and see nothing wrong. And counted: `qadi_hydration_seeded_total` next to the
  // dehydrated count is the difference between "hydration ran" and "hydration
  // ran and did nothing".
  const events: ReadonlyArray<DehydrateEvent> = [
    ...dropEvents(drops, (reason, dropped) =>
      DehydrateEvent.LeftOut({ reason, entries: dropped }),
    ),
    DehydrateEvent.Dehydrated({ count: written.length }),
  ];

  return { payload: { version: PAYLOAD_VERSION, subjectId, entries: written }, events };
};

const rebuild = (entry: DehydratedEntry, subjectId: SubjectId): SeededDecision =>
  seedOf(entry.decision, subjectId);

/**
 * Whether an entry's disclosed trace agrees with the entry, and is its policy's.
 *
 * A disclosed trace names the root policy it traced, and the evaluator's root
 * tag is always the policy's own `_tag`. One that says otherwise is not a trace
 * of this entry's policy — hand-built, or spliced from another entry — so the
 * entry is refused rather than seeded with it.
 *
 * The entry also repeats the verdict, `visibleFields`, `obligations` and
 * (a denial's) `reason` that the trace root already holds. `@qadi/core`'s
 * {@link decisionDisagreement} is the one rule for whether two such copies
 * agree; the verdict's row in {@link VERDICTS} only shapes the claim, and a seed that disagrees with the
 * trace it carries is refused the same way (INV-QD-170). A `Withheld` seed has
 * no trace, so its fields are the only copy and there is nothing to compare.
 */
const entryAgrees = (entry: DehydratedEntry, policy: Policy): boolean => {
  const decision = entry.decision;
  if (decision.disclosure._tag !== "Disclosed") return true;
  if (decision.disclosure.trace.policyTag !== policy._tag) return false;
  return decisionDisagreement(claimOf(decision, decision.disclosure), decision.disclosure.trace) === undefined;
};

export interface HydrateOptions {
  /**
   * Called with the entries this client refused to seed, and why.
   *
   * The sibling of `DehydrateOptions.onDropped`, in the same `HydrationDrop`
   * shape, and it carries a reason because
   * the ways a payload fails to seed have different causes: the payload naming
   * another subject is a cache-key bug, an entry malformed apart from its policy is usually version skew, an
   * undecodable policy is version skew of the policy shape specifically, a payload
   * of a `version` this client does not read — or of none, the pre-0.10 format —
   * is mismatched releases or a deploy in flight, a payload that
   * is not an envelope at all is not something a well-behaved server produces, and
   * neither is an entry nested past the structural depth guard. A bare count
   * cannot tell them apart, and each wants a different fix.
   *
   * The entries are `unknown`, because they are what failed to decode: nothing
   * about them can be assumed.
   *
   * Supplying this replaces the development-mode console warning and runs in
   * production, exactly as `DehydrateOptions.onDropped` and `onHydrationMismatch`
   * do.
   *
   * It observes; it cannot change the outcome. The entries are not seeded either
   * way — the only safe reading of a payload that cannot be verified is to ask
   * the questions again.
   */
  readonly onDropped?: HydrationDropReporter<unknown>;
}

/**
 * Any value that can seed an atom set's questions: the capability
 * `hydrateDecisions` calls.
 *
 * `QadiAtoms` extends it, so the signature is stated once. An atom set that
 * forwards `hydrate` (a spread copy, a wrapper) is a target too. Kept out of the
 * root so the public surface does not grow (ADR-QD-204): a consumer that needs
 * the type names it as `Parameters<typeof hydrateDecisions>[0]`. It holds only
 * the public `hydrate` member, never a seed slot.
 */
export interface HydrationTarget {
  /**
   * Seeds the target's questions from a server's dehydrated payload.
   *
   * The capability `hydrateDecisions` calls — **prefer `hydrateDecisions`**, which
   * is the documented entry point and checks the payload the same way. On an atom
   * set it writes the seed atoms that atom set keeps private (`QadiAtoms`).
   *
   * Never throws, and drops what it cannot verify — see `hydrateDecisions`. A
   * wrapper that forwards `decision` can forward this too, and a
   * hand-built test double supplies its own: that is the caller's code, not a
   * trust crossing.
   */
  readonly hydrate: (
    dehydrated: DehydratedDecisions,
    subject: AuthSubject,
    options?: HydrateOptions,
  ) => InitialValues;
}

/** What a dehydration writes, and the events it implies. */
export interface DehydrationPlan {
  readonly payload: DehydratedDecisions;
  readonly events: ReadonlyArray<DehydrateEvent>;
}

/** A verified entry's question and the seed rebuilt from it. */
export type PlannedSeed = readonly [question: AskedQuestion, seed: SeededDecision];

/** What a hydration would seed, and the events it implies. */
export interface HydrationPlan {
  readonly seeds: ReadonlyArray<PlannedSeed>;
  readonly events: ReadonlyArray<HydrateEvent>;
}

/**
 * What {@link hydrateWith} seeds, and the events it implies.
 *
 * Planning opens no question, holds no seed, writes no metric and calls no
 * reporter, so planning a payload twice returns equal plans, and nothing a reporter
 * does can stop an entry being seeded or counted. `hydrateWith` is its
 * one caller in the package, which `HYDRATION_SEAM_BUDGET` in
 * `scripts/check-house-style.mjs` holds; consumers cannot reach it, because the
 * package's `exports` map is a closed list and the barrel does not name it
 * (ADR-QD-099). Every refused entry is collected in the entry bucket record, and the
 * entry-drop events come from that record alone; a refused payload is one
 * `PayloadRefused` event, raised under the reason its producer's row names
 * (`PAYLOAD_REASONS`), with no bucket.
 */
export const planHydration = (payload: unknown, subject: AuthSubject): HydrationPlan => {
  // The count rule — a refused payload is at least one drop — is the
  // `PayloadRefused` arm's, not this function's (INV-QD-045).
  const refuse = (reason: PayloadRefusalReason, entries: ReadonlyArray<unknown>): HydrationPlan => ({
    seeds: [],
    events: [HydrateEvent.PayloadRefused({ reason, entries })],
  });

  const visible: ReadonlyArray<unknown> =
    Predicate.isObject(payload) && Array.isArray(payload["entries"]) ? payload["entries"] : [];

  const envelope = decodeEnvelope(payload);
  if (Result.isFailure(envelope)) {
    return refuse(PAYLOAD_REASONS[envelope.failure._tag], visible);
  }
  const { subjectId, entries } = envelope.success;

  // `undefined` names an empty payload (EC-06), not a subject that failed to
  // match — there is nothing to seed and nothing to warn about, the same
  // fail-quiet outcome as a genuinely empty `entries`. A payload that lied —
  // `subjectId: undefined` alongside real `entries` — still gets no trust:
  // there is no subject here to check them against, so they are dropped the same
  // way a real mismatch drops them, just without asserting a wrong id that was
  // never named.
  if (subjectId === undefined) {
    return entries.length > 0
      ? refuse(PAYLOAD_REASONS.SubjectCheck, entries)
      : { seeds: [], events: [] };
  }

  // The whole payload is rejected on a subject mismatch, not entry by entry: the
  // id is a property of the payload, so one wrong id means the wrong page. The
  // entries are handed back whole; unlike the dehydrate side this discloses
  // nothing new — they are the caller's own argument, returned to them — so only
  // the *default* reporter withholds them.
  if (subjectId !== subject.id) return refuse(PAYLOAD_REASONS.SubjectCheck, entries);

  const seeds: Array<PlannedSeed> = [];
  const drops = entryBuckets();

  for (const entry of entries) {
    const fields = decodeEntry(entry);
    // Checked before the policy: an entry malformed at this level — a string
    // where durationMillis belongs, an obligations value that isn't an array, a
    // disclosure of the wrong shape — is a different failure than a policy shape
    // this schema doesn't know, and warrants its own reason.
    if (Result.isFailure(fields)) {
      drops[entryDropReason(fields.failure, "MalformedEntry")].push(entry);
      continue;
    }

    const decoded = decodePolicy(fields.success.policy);
    // Collected rather than reported one at a time: a version skew makes *every*
    // entry of a shape undecodable, and one warning per entry would bury the
    // page's other output under a payload's worth of identical lines.
    if (Result.isFailure(decoded)) {
      drops[entryDropReason(decoded.failure, "UndecodablePolicy")].push(entry);
      continue;
    }

    if (!entryAgrees(fields.success, decoded.success)) {
      drops.MalformedEntry.push(entry);
      continue;
    }

    seeds.push([
      { policy: decoded.success, resource: fields.success.resource },
      rebuild(fields.success, subject.id),
    ]);
  }

  const events: ReadonlyArray<HydrateEvent> = [
    ...dropEvents(drops, (reason, dropped) =>
      HydrateEvent.EntriesDropped({ reason, entries: dropped }),
    ),
    HydrateEvent.Seeded({ count: seeds.length }),
  ];

  return { seeds, events };
};

/**
 * Turns a payload into `initialValues`, seeding what it can verify.
 *
 * `payload` is `unknown` on purpose: it arrives as JSON in a page, and
 * `JSON.parse` yields `any`, so a type on the parameter protects nothing. This
 * **never throws** — every exit is a drop that is counted and announced
 * (BEH-QD-230, INV-QD-045), including a payload that is not an object, has no
 * `entries` array, or names a version this client does not read — or none.
 *
 * Drops every entry whose shape or policy this client cannot verify, and the
 * whole payload when it names another subject. A dropped entry leaves its atom
 * `Initial`, so the client asks the question properly — the page flashes, which
 * is exactly what would have happened without hydration and is the correct
 * outcome for a payload that cannot be verified. Not throwing is deliberate: a
 * cache serving one user's page to another is a misconfiguration, and turning it
 * into a blank page would be a worse outcome than re-deciding. Trusting it would
 * be a breach.
 *
 * Held by the question's seed slot, never written to the decision atom. See
 * `makeSeededQuestion` (`SeededQuestion.ts`).
 *
 * Plans the payload, then opens each planned question and holds its seed through
 * `seedFor`, in plan order, before any count moves or reporter runs; it emits, and
 * returns one pair per planned seed. `seedFor` is the atom set's own closure over
 * its families (`QadiAtoms.hydrate`), so the seed slots stay unreachable from
 * outside it (ADR-QD-039) without a module-scope side table keyed on the atom set.
 *
 * The mirror of {@link dehydrateDecisions}.
 */
export const hydrateWith = (
  seedFor: HydrationSeedLookup,
  payload: unknown,
  subject: AuthSubject,
  options?: HydrateOptions,
): InitialValues => {
  const plan = planHydration(payload, subject);
  const initialValues = plan.seeds.map(([question, seed]) => seedFor(question).hold(seed));
  // Emitted after every seed is held, never interleaved with them.
  emitHydrate(plan.events, {
    // Resolved at each call, from the environment that call runs in.
    dropped: reporterFor(SIGNALS.HydrationDropped, "hydrateDecisions", options?.onDropped),
  });
  return initialValues;
};

// ---------------------------------------------------------------------------
// The entry points
// ---------------------------------------------------------------------------

/**
 * Projects decisions into a payload safe to embed in a server-rendered page.
 *
 * Every entry must belong to the same subject; the first one's `subjectId` names
 * the payload and any entry disagreeing with it is **dropped**, because a payload
 * mixing subjects is a bug whose only safe reading is to trust none of it.
 * Every entry left out — for another subject, or for a policy the schema cannot
 * carry — is counted and reported to `onDropped` as a `HydrationDrop`, once per
 * reason.
 *
 * The mirror of {@link hydrateWith}. It owns both the subject filter and the
 * envelope, so a payload cannot be built from unfiltered entries (ARCH-51,
 * ADR-QD-078). Counts go to the default registry and the default warning to the
 * console, both through `HydrationEvent.ts` (ADR-QD-052, ADR-QD-041), after the
 * payload is built.
 */
export const dehydrateDecisions = (
  entries: ReadonlyArray<DecisionEntry>,
  options?: DehydrateOptions,
): DehydratedDecisions => {
  const plan = planDehydration(entries, options?.includeTrace ?? false);
  emitDehydrate(plan.events, {
    // Resolved at each call, from the environment that call runs in.
    leftOut: reporterFor(
      SIGNALS.DehydrationDropped,
      "dehydrateDecisions",
      options?.onDropped,
    ),
  });
  return plan.payload;
};

/**
 * Turns a payload into `initialValues` for `QadiProvider`.
 *
 * **Drops** every entry whose `subjectId` is not this subject's, and every entry
 * whose shape or policy this client cannot verify. A dropped entry leaves its atom
 * `Initial`, so the client asks the question properly — the page flashes, which is
 * exactly what would have happened without hydration and is the correct outcome
 * for a payload that cannot be verified.
 *
 * Not throwing is deliberate, **whatever the payload is**: it arrives as JSON in
 * a page, and `JSON.parse` yields `any`, so a value that is not even an envelope
 * is dropped and counted like any other. A cache serving one user's page to
 * another is a misconfiguration, and turning it into a blank page would be a
 * worse outcome than re-deciding. Trusting it would be a breach.
 *
 * Every one of those exits is **announced and counted**. They were all silent,
 * which made a page that re-decided everything from scratch indistinguishable
 * from one that had nothing to hydrate.
 *
 * Reads `version: 3` payloads only — what `dehydrateDecisions` writes now. A payload
 * with any other `version`, or none (the format 0.9 and earlier wrote, read until
 * 0.11.0), is dropped whole as
 * `UnsupportedPayloadVersion` (ADR-QD-078).
 *
 * Delegates to the target's `hydrate`, the capability an atom set closes over
 * its own seed atoms. A target that merely forwards `decision` and `hydrate`
 * — a spread copy, a wrapper — therefore seeds the same questions its inner one
 * does, which is correct: its decision atoms are the real ones.
 */
export const hydrateDecisions = (
  atoms: HydrationTarget,
  dehydrated: DehydratedDecisions,
  subject: AuthSubject,
  options?: HydrateOptions,
): InitialValues => atoms.hydrate(dehydrated, subject, options);
