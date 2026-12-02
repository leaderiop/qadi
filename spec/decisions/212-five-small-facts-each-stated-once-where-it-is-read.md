# ADR-QD-212 — Five small facts, each stated once where it is read

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-212                                   |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-11-30                                     |
> | Status         | Accepted — amends ADR-QD-173, ADR-QD-184, ADR-QD-201 and INV-QD-387; keeps ADR-QD-197 |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.1 (2026-12-02): a dated note: HydrationSeedLookup takes the question and is still declared beside SeedSlot (ADR-QD-225, CCR-QD-505)<br>1.0 (2026-11-30): new (ARCH-146, CCR-QD-491) |

---

## Context

A review of the wave found four small facts that were each stated twice, or stated in a module that does not read them. A
fifth of the same kind was carried by the mutation records of [ADR-QD-211](./211-one-leaf-read-keyed-by-leaf-tag.md)'s change.

- **A table column no code read.** Each entry point of a row of `SIGNALS` (`packages/react/src/DeveloperSignals.ts`) carried a
  `resolved` member saying when that entry point resolves its reporter: `OncePerAtomSet`, `OncePerRegistry`, `OncePerCall` or
  `OnEveryReport`. No code read it. The moment is decided by where each entry point calls `reporterFor`, and the one test that
  read the column compared it with a written-out copy, which detects an edit and is no evidence of a moment. Four of the eight
  (signal, entry point) pairs the table names had no behaviour row pinning their moment at all.
- **The hydration vocabulary in the console module.** `HydrationMismatch`, `HydrationMismatchReporter`, `HydrationDrop` and
  `HydrationDropReporter` were declared in `DeveloperSignals.ts` and reached the package root through a chain of re-exports
  (`HydrationEngine.ts`, `QadiAtoms.ts`), while `DecisionEntry`, the entry a drop carries, was declared in `HydrationEvent.ts`.
  `HydrationSeedLookup` was declared in `HydrationEngine.ts`, apart from `SeedSlot`, the type it returns.
- **Pre-build snapshots that were second values.** Five hand-written idle stores sat across three devtools feeds and two
  readers. Three of the values a reader holds before its feed is built were equal to the built feed's first value and not the
  same value: the diagnostics feed's first `Starting` was a fresh pair and not `diagnosticsStarting`, the pre-build timeline store
  showed its own `emptyTimeline()`, and `hydrationView` built a fresh `Unwired` view on every call, so a panel rendered alone
  never held the dock's value. React compares snapshots by identity, so each hand-over from the pre-build readout to the built
  feed was a change.
- **A box's facts split between the box and its callers.** `StoppedBox`'s `FEEDS` table held each stopped feed's test-id prefix
  and focus target, and each of the two notices handed the box the rest: the lead, the body, the reason label, the restart label,
  the reason and whether a reading was sampled, seven props in all.
- **A leaf copy with a literal tag.** The acted and the signature fixture judgements read the leaf's members guarded and then
  built a whole leaf from them, `{ _tag: "HasActed", ...members }` and its `HasSignature` twin, only to call asks typed over the
  whole leaf. The literal restated a tag the judgement never reads, and the string-literal mutant of each survived, recorded as
  equivalent.

The fifth is a scope addition to the four the review named. It is recorded here because it is the same kind of find, its clean
form was known, and a known defect on lines this wave added is not left for a later change.

## Decision

Each of the five facts is stated once, in the module that reads it. `DeveloperSignals.ts`' table types, `ExternalStore.ts`'s
`idleStore`, `TimelineStore.ts`'s shared empty timeline, `HydrationView.ts`'s constants, `StoppedBox.tsx`'s `FEEDS` and
`SignatureMatch.ts`'s `signatureOutcomeOf` are package-private, out of every barrel ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)),
so the listings below are fenced `ts`: a compiled example could not import them.

### 1. The developer-signal table states where, how often and the option, and no moment

A row of `SIGNALS` states where its console default speaks, how often, what it says, and for each entry point that takes a
reporter for the signal the option it is passed under:

```ts
interface EntryFacts<Option extends string> {
  readonly option: Option;
}
```

`Resolution` and `EntryFacts.resolved` are deleted, with the eight literals. Each entry point resolves its reporter at its own
moment, and that moment is stated at the entry point and pinned per pair by a behaviour row:

| Signal | Entry point | Moment |
| ------ | ----------- | ------ |
| `SeedSuperseded`, `GateIdCollision` | `makeQadiAtoms` | once, when the atom set is built |
| `GateIdCollision` | `makeGateRegistry` | once, when the registry is built |
| `DehydrationDropped` | `dehydrateDecisions` | at each call |
| `HydrationDropped` | `hydrateDecisions` | at each call |
| `InstrumentedInProduction`, `AtomsReplaced`, `UnwritableGateRegistry` | `QadiProvider` | on every report, through a ref |

Each call site of `reporterFor` states its moment in a one-line comment: `QadiAtoms.ts` already did, and `makeGateRegistry` in
`GateWriter.ts` and `hydrateWith` and `dehydrateDecisions` in `HydrationEngine.ts` gain one. The "when each reporter is resolved"
describe of `packages/react/test/DeveloperSignalReporters.test.tsx` holds one row for each of the eight pairs, nine rows in all: four
were added before the column was deleted, each green on the code that still had it and each seen failing on a variant that moves
its pair's moment. `DeveloperSignals.ts` stays the one file that writes to `console` or reads `process.env`, and its latch stays
the one rebindable module-scope binding.

- **Rejected: enforcing the column.** A resolver would have to read the field and act on it, a consumer that does not exist, and
  the moment is decided by where an entry point makes its call, which no value the call is handed can check. It adds a branch to
  every resolution for no behaviour.
- **Rejected: keeping it as documentation**, compared with a written-out copy by a test. A field no code reads is a claim nothing
  keeps true; the comparison detects an edit and proves nothing about a moment.
- **Rejected: moving it to a second table.** The same unread claim, one file over.
- **Rejected: a type-level statement of the moment.** No type sees when a call happens, which is why the column could not be
  checked in the first place.
- **Rejected: deleting the column with four pairs unpinned.** The column was then the only statement of their moment.

### 2. The hydration vocabulary is declared in `HydrationEvent.ts`

`HydrationMismatch`, `HydrationMismatchReporter`, `HydrationDrop` and `HydrationDropReporter` are declared in
`packages/react/src/HydrationEvent.ts`, after `DecisionEntry`, with their doc comments. `HydrationEvent.ts` imports nothing from
`DeveloperSignals.ts`: it imports `SeededDecision` as a type from `SeededDecision.ts`, a leaf, and `ClientHydrationDropReason` from
`@qadi/core`. `DeveloperSignals.ts` imports `HydrationDrop` and `HydrationMismatch` as types from `HydrationEvent.ts` for its rows
and exports none of the four. The edge has one direction, because the other closes a cycle `pnpm circular` refuses.

The re-export chain is deleted: `HydrationEngine.ts`'s two re-exports (the mismatch types, and `DecisionEntry`) and `QadiAtoms.ts`'s
re-export of the mismatch types. The package root names all five in one type group at their home, as AGENTS.md §9's named barrel
requires:

```ts
export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";
```

`HydrationSeedLookup`, `(policy, resource) => SeedSlot`, is declared in `SeededQuestion.ts` directly after `SeedSlot`, and the
engine imports it as a type from there. Every public name keeps its name, its kind and its shape, and `spec/overview.md`'s Source
cells name `HydrationEvent.ts` for the five.

- **Rejected: a re-export from `DeveloperSignals.ts` so that old imports keep working.** Two homes for one name, which
  [INV-QD-427](../invariants.md#inv-qd-427-a-public-root-names-each-export-once-at-one-module-and-no-packed-declaration-escapes-its-package)
  and [INV-QD-428](../invariants.md#inv-qd-428-no-module-exists-only-to-publish-names-a-fold-leaves-no-import-cycle-and-a-part-public-modules-other-names-stay-unimportable)
  refuse.
- **Rejected: moving `reporterFor`, `contain` or `SIGNALS` as well.** They are the console module's rule, and any of them imported
  back into `HydrationEvent.ts` closes the cycle again.
- **Rejected: a `HydrationVocabulary.ts` of its own.** A module made only to hold types `HydrationEvent.ts` already speaks about,
  the visibility-only file [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) folded away.
- **Rejected: a house-style rule for the edge's direction.** `pnpm circular` refuses the reverse edge, and a second statement of
  it would catch no defect of its own.
- **Rejected: one change per importer.** Every intermediate state either fails to compile or needs the re-export rejected above.
- **Rejected: keeping `DecisionEntry`'s re-export from the engine.** One name reachable at two modules, which is what the chain's
  deletion ends.
- **Rejected homes for the seed lookup:** `HydrationEvent.ts`, because `SeededQuestion.ts` imports it and naming `SeedSlot` there
  closes a cycle; `QadiAtoms.ts`, its one implementer, because the engine importing the atom set closes the cycle ADR-QD-204's
  structural `HydrationTarget` removed; and the engine, because the lookup describes a seed slot and not the codec.

The other intra-package re-exports of `@qadi/react` (`QadiProvider.tsx`'s and `QadiAtoms.ts`' own) are documented public homes
INV-QD-427 admits, and none is hydration vocabulary, so they are left as they are.

### 3. One idle store, and each pre-build snapshot is the built feed's own value

`model/ExternalStore.ts` holds the one statement of a store that holds one value and never notifies, the store a reader holds
before its feed exists. It is exported from that module only, as `sameFields` and `callAll` are:

```ts
export const idleStore = <A>(snapshot: A): ReadableStore<A> => ({
  subscribe: () => () => {},
  getSnapshot: () => snapshot,
});
```

It builds every pre-build store: the diagnostics feed's idle readout (`{ ...idleStore(snapshot), restart }`), `idleTimelineStatus`,
the read half of `idleTimeline`, `HydrationView.ts`'s `unwiredHydration`, which a questions panel rendered alone reads, and
`useSimulationSession`'s placeholder, one module-scope `idleStore(undefined)`. `idleTimeline` keeps its `: TimelineStore` annotation,
which guarantees its key set, and states only its inert writes: `accept`, `clear` and `setPaused` change nothing, and `resize` and
`isPaused` answer `false`. The panel's own `NO_HYDRATION` and the session hook's per-render store are deleted.

Each pre-build snapshot is the value the built feed starts from, by reference:

- **Diagnostics.** `diagnosticsOff` and `diagnosticsStarting` are the feed's own two unsampled snapshots. The pair writer's build
  answers `diagnosticsStarting` for the pair (`diagnosticsStarting.status`, `noDiagnostics`) and a fresh pair otherwise, so
  `makePairWriter` stays the one statement of when a snapshot is rebuilt and `plan.starting` is unchanged. Both are frozen with
  their status, and `noDiagnostics`, the reading both hold, is frozen with its wiring and its activity, so a host's write to any of
  them throws instead of reaching every feed.
- **Timeline.** `EMPTY_AT_DEFAULT_BOUND`, one `emptyTimeline()` declared in `TimelineStore.ts` and exported from that module only, is
  where a store built with no capacity starts and what `idleTimeline` shows; a store handed a capacity, the default one included,
  starts from its own. Every timeline transition returns a new value, so
  nothing in the package writes through it, and it is frozen with its entries, as the diagnostics snapshots are, so a host's write to
  the snapshot it holds throws instead of reaching every other store. The public `emptyTimeline` stays a fresh value per call. `READING` is the one status constant both
  the feed and `idleTimelineStatus` read, frozen for the same reason.
- **Hydration.** `HydrationView.ts` declares `UNWIRED` and `PENDING` once, and `hydrationView`'s two nullary arms answer them, so a
  recompute that keeps a nullary view notifies no listener, the identity contract `ExternalStore.ts` states. Both are frozen, for the
  same reason as the others. A nullary view carries no sentence, so the module's rule that every sentence is built inside a function
  body holds. Freezing a `Data` value is safe, because `effect` caches a hash and an equality result in a `WeakMap`, never on the
  value.

The identity of a feed was to be rejected, and its feed to keep only the helper, if it turned red the `Starting, Off, Starting` pin
of `ConfigureFirstRender.characterisation.test.tsx`, `DiagnosticsFeed.characterisation.test.ts`,
`DockModel.characterisation.test.ts` or a questions-panel characterisation. None turned red, so no identity was rejected: all three
feeds hold their own snapshot by reference.

- **Rejected: no helper.** The five copies are the duplication the review found.
- **Rejected: building the idle timeline from a real store, frozen.** `accept` would still fold into the hidden live timeline and
  `isPaused` would answer `true`, against [ADR-QD-047](./047-a-headless-devtools-model.md)'s inert store that nothing can be fed into.
- **Rejected: a mapped inert type over `TimelineStore`'s keys.** Each write's inert answer differs, so it needs a cast or a per-key
  table that restates the same members.
- **Rejected: identity for `Off` alone.** `Off` was already the feed's own; the state that moves is `Starting`.
- **Rejected: a branch in `plan.starting`.** A second statement beside the pair writer's rule of when a snapshot is rebuilt.
- **Rejected: `emptyTimeline()` answering a shared constant.** It changes a public function's per-call freshness for every host.
- **Rejected: exporting a placeholder.** [ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md)'s decision 5 keeps them
  private, and a headless shell has no pass before its feed is built.
- **Rejected: a constant for `Unwired` alone.** `Pending` would keep building a fresh value per recompute, the same drift one arm
  over.
- **Rejected: the panel-alone store in the panel's file.** The constant is the model's own, and the model is where the mutation run
  measures it.
- **Rejected: keeping the session hook's per-render store.** A third hand-written idle form, and a `getSnapshot` closure built on
  every render.

### 4. One closed row per stopped feed states its copy, its test ids and its focus target

`FEEDS` in `packages/devtools/src/react/StoppedBox.tsx` stays closed over `StoppedFeed` and is typed by each feed's own stop:

```ts
interface StatusOf {
  readonly diagnostics: DiagnosticsStatus;
  readonly timeline: TimelineStatus;
}
type StopOf<K extends StoppedFeed> = Extract<StatusOf[K], { readonly _tag: "Stopped" }>;
const FEEDS: { readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> } = { /* … */ };

export interface StoppedBoxProps<K extends StoppedFeed> {
  readonly notice: StopNoticeProps<StatusOf[K]>;
  readonly feed: K;
  readonly stop: StopOf<K>;
}
```

A row holds `hooks` (the test-id prefix), `focusTarget`, `lead`, `body: (stop) => string` (the diagnostics row reads
`stop.sampled`), `reasonLabel`, `restartLabel` and `sampled: (stop) => boolean | undefined` (`undefined` for the timeline, so
`data-sampled` is rendered only when the row gives it). The box takes the notice props, the feed and the stop, and reads its reason
from `stop.reason`. Each notice renders `<StoppedBox notice={notice} feed="…" stop={status} />` and holds no stop string;
`DiagnosticsNotice.tsx` keeps its `Starting` copy, which is not a stop. A third feed is a missing key for its copy too (TS2741), and
no `as` is needed. The key the box derives (`stoppedKey`), the alert decided at mount and the record at commit are unchanged, and so
is every string, test id, focus target and role the two notices render.

- **Rejected: the notices handing one `copy` object.** The box's two callers would keep owning half its facts, the split the review
  found.
- **Rejected: the copy in each notice's file, read by `FEEDS`.** `StoppedBox.tsx` importing the notices that import it is a cycle.
- **Rejected: a copy module of its own.** A file made only to hold strings the box alone reads.
- **Rejected: the copy in `theme.ts`.** That module holds style, not copy.
- **Rejected: a `key` passed from a notice.** The box keys itself ([ADR-QD-201](./201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md)).

### 5. A fixture judgement asks its port with the members it read

Each ask, both scoped descriptions' `leafName` and `signatureOutcomeOf` take a `Pick` of exactly the leaf members the fixture
judgement reads guarded:

```ts
// DecisionHistory.ts
const askedActed = (
  leaf: Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" | "scope">,
  site: ReadSite,
): [query: ActedQuery] => /* … */;
// SignatureHistory.ts: signatureAsks.HasSignature
(leaf: Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">, site: ReadSite) => /* … */;
// SignatureMatch.ts
export const signatureOutcomeOf = (
  leaf: Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, "meaning" | "signerRole">,
  signatures: ReadonlyArray<Signature>,
): SignatureOutcome => /* … */;
```

`decisionHistoryPort` and `signatureHistoryPort` are declared `… & ScopedName<Pick<…>>` over the same `Pick`. The two judgements,
`actedOutcomeFromEvents` and `signatureOutcomeFromSignatures`, pass their guarded read, `members`, to the ask, to `leafName`, to
`requireResourceId` and, for a signature, to `signatureOutcomeOf`; the leaf copy and its literal tag are deleted. `signatureOutcomeOf`
is package-private and its file adds no import, so the `signature-row-leaf` rule holds. A whole leaf held as a value is still
accepted everywhere it was (`readLeaf`'s call of `d.asks[leaf._tag]`, `LEAF_VERDICTS.HasSignature`, `readScoped`), because a
function over fewer members is assignable where one over the whole leaf is asked for. An object literal that names a member outside
the `Pick`, `_tag` or `fields` included, is refused as an excess property, so a host call that writes the whole leaf inline does not
compile: it passes the leaf as a value or drops those members. That is the one break, and the `@qadi/core` changeset is a minor
that says so. The public `LeafRequests` is unchanged. The emitted types of the two exported
descriptions widen the parameters of their asks and their `leafName`, and no name moves; gate 14
(`node scripts/check-package-install.mjs`) compiles a packed consumer that calls each ask with a value holding only those members.

The form is closed on purpose: a member an ask starts reading outside its `Pick` does not compile, in the ask's own body, and
widening the `Pick` to admit it is then a compile error at the judgement's guarded read until that member is guarded too. That holds
for an optional member as well (`signerRole`, or a `fields` an ask began to pick), because a value that lacks an optional member
still fits a `Pick` that names it: each judgement's record of guarded reads `satisfies` `GuardedMembers` of its ask's parameter, a
package-private type in `PortKey.ts` that needs every member of the parameter as a key, so dropping one from the record, or picking
one the record does not read, is a missing property where the record is built.

- **Rejected: `Omit<…, "_tag">`.** It is open: it keeps the optional `fields`, which no ask reads, so either the guarded read reads
  it to satisfy `GuardedMembers`, or without that an ask that began reading `fields` would read `undefined` off the guarded value
  and compile.
- **Rejected: `{ ...members, _tag: leaf._tag }`.** It reads the tag unguarded, so a throwing `_tag` getter escapes the rule that a
  judgement never throws ([BEH-QD-410](../behaviors/06-services.md), [INV-QD-442](../invariants.md#inv-qd-442-a-scoped-read-and-its-fixture-judgement-never-throw-or-die-on-the-leafs-name)).
- **Rejected: a `const` holding the tag.** The literal stays, and with it the mutant.
- **Rejected: widening `LeafRequests`' public parameter.** It changes the constraint of every port's `asks` for two fixtures' sake.
- **Rejected: `Struct.pick` from `effect/Struct`.** It reads the leaf's members directly, unguarded; `Result.all` over `readGuarded`
  is already the Effect-native guarded read.
- **Rejected: recording the two survivors as equivalent.** The literals they were on are deleted.

### The assumption delta

The assumption-delta detector reported one signal of kind `optional`, on the roadmap's phrase "an `idleStore` helper in
`ExternalStore.ts` is optional". The noun is the pre-build snapshot helper, `idleStore`, the one statement of a store that holds one
value and never notifies. The decision is no change. "Optional" was the roadmap's word for a planning choice that decision 3 settles,
because five hand copies of the store existed, and not an optional runtime behaviour, a configuration or a caller's choice. No field
became optional and no anchor moved: each feed has exactly one pre-build snapshot, its own initial value. The companion tests are the
reference-identity rows of `packages/devtools/test/model/PreBuildSnapshot.test.ts` (each pre-build snapshot `toBe` the built feed's
own, and a recompute that keeps a nullary view telling no listener) and the `Starting, Off, Starting` pin of
`packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx`, held byte for byte; either turns red when a feed's
pre-build value becomes a second value. Decided autonomously on 2026-11-29 under the owner's standing instruction.

## What enforces it

These run in `pnpm check`:

- **The table states no moment, and each pair's moment is pinned** (BEH-QD-831): the compiler, which refuses a `resolved` member
  on a row as an excess property of `EntryFacts` under `satisfies SignalTable`; the "when each reporter is resolved" describe of
  `packages/react/test/DeveloperSignalReporters.test.tsx`, its five rows of the base and the four added ("an atom set built in
  development keeps its mismatch default after the environment turns to production", "dehydrateDecisions reads the environment at
  each call", "a reporter supplied on a later render is the one told the next production-instrumentation signal", "a reporter
  supplied on a later render is the one told the next unwritable-registry signal"); and the table describe of
  `packages/react/test/DeveloperSignals.test.ts` ("agrees with a written-out statement of it, row by row"), which compares the
  options.
- **The vocabulary is declared once, in `HydrationEvent.ts`** (BEH-QD-832, INV-QD-444):
  `packages/react/test/HydrationVocabulary.tst.ts` ("the hydration vocabulary at the package root"), which pins the five shapes
  through the root and was written before the move and held through it; the `named-barrel` rule of `scripts/check-house-style.mjs`;
  `pnpm circular`, which refuses the reverse edge; and gate 13 (`node scripts/check-api-surface.mjs`), whose figure is unchanged.
- **A pre-build snapshot is the built feed's own** (BEH-QD-833, INV-QD-443): `packages/devtools/test/model/PreBuildSnapshot.test.ts`
  ("the pre-build snapshot"), every comparison `toBe`; `packages/devtools/test/model/SharedSnapshot.test.ts` ("a snapshot shared
  by every store that starts from it"), a host's write to every shared snapshot and every value it holds throwing and the next store unchanged; `packages/devtools/test/model/ExternalStore.test.ts` ("an idle store answers
  one value on every read, never calls a listener, and its release can be called twice");
  `packages/devtools/test/react/useSimulationSession.test.tsx` ("the first pass reads no snapshot and the pass after the session
  exists reads its snapshot"); and the held characterisations named in decision 3.
- **A stopped feed's facts are its row** (BEH-QD-834): the compiler, through `FEEDS`' mapped key set; and
  `packages/devtools/test/react/StopNotices.characterisation.test.tsx` ("the diagnostics notice as it renders", "the timeline notice
  as it renders"), which pins every element's tag, test id, role, label, `tabindex`, `data-announce`, `data-sampled` and text and
  each restart's focus target, written before the move and held through it.
- **A judgement asks with the members it read** (BEH-QD-835): `packages/core/test/FixtureJudgementMembers.tst.ts` ("the members each
  fixture judgement asks with"), which pins each parameter as the written-out `Pick`, a whole leaf held as a value accepted and an
  object literal naming `_tag` refused, and a guarded-read record that lacks the optional `signerRole` refused by `GuardedMembers`;
  the compiler, which refuses a guarded read that drops a member an ask reads, an optional one included, through `GuardedMembers`,
  and an ask that reads a member outside its `Pick`; and the packed consumer of gate 14
  (`node scripts/check-package-install.mjs`).

## Consequences

- **Three changesets**, each saying no export changes: two patches, `@qadi/react` (the hydration vocabulary in its module, and a
  table that states no moment) and `@qadi/devtools` (each pre-build snapshot the feed's own, and the stop copy in the box's row),
  and a minor for `@qadi/core` (the acted and signature asks accept the members they read), marked breaking because a whole leaf
  written inline as an object literal is refused. Nothing is versioned or published.
- **No export is added or removed.** Gate 13 (`node scripts/check-api-surface.mjs`) reads 946 throughout, and the public surface snapshot is equal.
- **No budget moves.** `MODULE_STATE_BUDGET`, `HYDRATION_SEAM_BUDGET`, `DECISION_READ_BUDGET`, `NOT_CALLABLE_PIN_BUDGET`,
  `UNTRUSTED_DECODE_BUDGET` and the `no-ambient-console` exempt file are what they were, and AGENTS.md is unchanged.
- **Five behaviours and two invariants are new** (BEH-QD-831 to BEH-QD-835, INV-QD-443 and INV-QD-444). INV-QD-387 and BEH-QD-695 are
  amended in place, and BEH-QD-776 is restated. ADR-QD-173, ADR-QD-184 and ADR-QD-201 each carry a dated note.
- **ADR-QD-197 is kept.** Its stop ledger, the box's key and the announce-once rule are unchanged.

## Alternatives considered

- **The four review finds in their listed order.** Rejected: the vocabulary's move would rewrite a `DeveloperSignals.ts` the
  column's deletion then shrinks, and the deletion would edit lines the move had just placed. The column went first, then the
  vocabulary, the pre-build snapshots, the stop box and the judgements.
- **One change per package.** Rejected: the pre-build snapshots and the stop box share `@qadi/devtools` and neither needs the other,
  and one revert unit for two finds would stop each reverting alone. Each of the five reverts alone.
- **Leaving the judgements' copy to a later change.** Rejected: two survivors on lines this wave added, with the clean form known.
- **A second pin of the `Starting, Off, Starting` sequence.** Rejected: two statements of one regression; the existing pin is held.
- **Amending ADR-QD-197.** Rejected: nothing it decides changes.

## Related

[ADR-QD-047](./047-a-headless-devtools-model.md), [ADR-QD-099](./099-entry-points-are-a-closed-list.md),
[ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md) (amended),
[ADR-QD-184](./184-developer-signal-reporters-are-resolved-through-one-table.md) (amended),
[ADR-QD-192](./192-feeds-and-the-dock-model-take-inputs-only-through-configure.md),
[ADR-QD-197](./197-a-configurable-value-one-questions-path-for-the-lens-and-one-stop-ledger.md) (kept: the stop ledger is unchanged),
[ADR-QD-201](./201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md) (amended),
[ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md),
[ADR-QD-211](./211-one-leaf-read-keyed-by-leaf-tag.md). BEH-QD-831 to BEH-QD-835 and INV-QD-443 and INV-QD-444 state what it
decides; INV-QD-387 and BEH-QD-695 are amended.

## Amendment (2026-12-02, ADR-QD-225, CCR-QD-505)

**`HydrationSeedLookup` takes the question.** It is now `(question: AskedQuestion) => SeedSlot` where it was
`(policy, resource) => SeedSlot`, so the plan's one question value is what the book receives ([ADR-QD-225](./225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)). It is still declared in
`SeededQuestion.ts`, directly after `SeedSlot`, as this record's second fact requires.
