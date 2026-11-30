# Phase 99: The review's small finds - Pattern Map

**Mapped:** 2026-11-29, at HEAD `2902beed`. `packages/` is the same as at `bb827220`, so CONTEXT's line numbers hold. Every excerpt below was read at HEAD.
**Files analyzed:** 41 (source, tests, scripts, phase tooling)
**Analogs found:** 41 / 41. Each analog is a tracked file in this repo, not a mirror.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/react/src/DeveloperSignals.ts` | config table + resolver | transform | itself (`defaultOf` :486-491, `reporterFor` :503-508) | exact |
| `packages/react/test/DeveloperSignals.test.ts` | test (admission table) | - | itself :132-180, :386-412 | exact |
| `packages/react/test/DeveloperSignalReporters.test.tsx` (+4 rows) | test | event-driven | its own describe :551-621 | exact |
| `GateWriter.ts:468`, `HydrationEngine.ts:702,:736` (comments) | comment | - | `QadiAtoms.ts:232-233` | exact |
| `packages/react/src/HydrationEvent.ts` (gains 4 types) | vocabulary types | - | `DecisionEntry` :81-87 in the same file | exact |
| `HydrationEngine.ts`, `SeededQuestion.ts`, `QadiAtoms.ts` (imports, re-export chain) | src imports | - | `HydrationEngine.ts:73` type line | exact |
| `packages/react/src/index.ts` | barrel (named groups) | - | its own groups :18-48 + AGENTS.md §9 | exact |
| `packages/react/src/SeededQuestion.ts` (+`HydrationSeedLookup`) | type | - | `SeedSlot` :62-64 | exact |
| `packages/react/test/HydrationVocabulary.tst.ts` (new) | type test | - | `packages/core/test/DecisionHistory.tst.ts` | role-match |
| 14 test importers + `support/hydrationPlan.ts`, `HydrationSeedFields.test.ts` | test imports | - | (import line only) | n/a |
| `spec/overview.md` :584, :596, :602 | doc Source cells | - | `91-17-PLAN.md:35-40` (Source-cell move) | exact |
| `scripts/check-api-surface.mjs` :74-76 | comment | - | - | n/a |
| `packages/devtools/src/model/ExternalStore.ts` (+`idleStore`) | utility | store | `ReadableStore` :41-51, `makePairWriter` | exact |
| `packages/devtools/src/model/DiagnosticsFeed.ts` | feed | store / pub-sub | itself `idle` :122-137, pair writer :179-186 | exact |
| `packages/devtools/src/model/TimelineFeed.ts`, `TimelineStore.ts` | feed + store | store | `idleTimeline` :136-150, `makeTimelineStore` :58-59 | exact |
| `packages/devtools/src/model/HydrationView.ts` | view model | transform | `hydrationView` :108-118 | exact |
| `packages/devtools/src/react/QuestionsPanel.tsx` | component | read | its own `NO_HYDRATION` :91-97 (goes away) | exact |
| `packages/devtools/src/react/useSimulationSession.ts` | hook | read | :39-45 (goes away) | exact |
| `packages/devtools/test/model/PreBuildSnapshot.test.ts` (new) | test (identity) | - | `DiagnosticsFeed.test.ts:518-522` (`assert.strictEqual`) | exact |
| `packages/devtools/test/model/ExternalStore.test.ts` (+1 row) | test | - | same file | exact |
| `packages/devtools/src/react/StoppedBox.tsx` | component + closed table | render | `FEEDS` :48-60 | exact |
| `TimelineNotice.tsx`, `DiagnosticsNotice.tsx` | component | render | call sites :31-39 / :83-92 | exact |
| `packages/devtools/test/react/StopNotices.characterisation.test.tsx` (new) | characterisation | render | `ConfigureFirstRender.characterisation.test.tsx`, `Simulator.broke.test.tsx:28-39` | role-match |
| `Simulator.broke.test.tsx`, `TimelineNotice.test.tsx`, `useStopNotice.test.tsx` | tests rendering box | - | - | n/a |
| `packages/core/src/DecisionHistory.ts`, `SignatureHistory.ts`, `SignatureMatch.ts` | port description + judgement | request-response | each other (they share one shape) | exact |
| `packages/core/test/{DecisionHistory,SignatureHistory}.tst.ts` (+pins) | type test | - | `DecisionHistory.tst.ts:1-25` | exact |
| `scripts/check-package-install.mjs` (probe) | gate consumer | - | its acted/signature block :753-786 | exact |
| `.changeset/*.md` (3) | config | - | `.changeset/audit-named-barrel.md` | exact |
| `spec/decisions/212-*.md`, amendments 184/173/201 | records | - | `spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md` | exact |
| `<D>99-check.mjs` | phase judge | batch | `98-check.mjs` (5300 lines) | exact |
| `<D>99-earlier-checks.mjs` | phase ledger | batch | `98-earlier-checks.mjs`, `91-earlier-checks.mjs` | exact |
| `<D>99-mutation.mjs` | scorer | batch | `98-mutation.mjs` + `6b198ae1` | exact (core-only, so it grows to 3 configs) |
| `<D>99-ROWS.md`, `99-RED-EVIDENCE.md`, `99-COMMITS.md`, `99-REVIEW-MEASURES.md`, `99-REVIEW-DISPOSITION.md` | records | - | the `98-` files of the same name | exact |

No analog: none in the code. The new judge modes (`timing`, `vocabulary`, `sources`, `identity`, `copy`, `members`, `budgets`, `surface`, `revert`) have no 98 counterpart. Build them on 98's TypeScript-parse helper (`--ast-child`, `98-check.mjs:5299`) and its `MODES` table shape (:3660).

## Pattern Assignments

### 99c: `DeveloperSignals.ts`

The column to delete (`:292-299`):
```ts
/** When an entry point resolves the reporter it was handed. */
type Resolution = "OncePerAtomSet" | "OncePerRegistry" | "OncePerCall" | "OnEveryReport";

/** What one entry point states about a signal: its reporter option, and when it reads it. */
interface EntryFacts<Option extends string> {
  readonly option: Option;
  readonly resolved: Resolution;
}
```
Every row looks like this (`:402-406`): `entries: { makeQadiAtoms: { option: "onHydrationMismatch", resolved: "OncePerAtomSet" } }`. Only `resolved: …` goes. The two readers never touch the column: `defaultOf` reads `row.often` (`:490`), and `reporterFor` reads `contain(row.entries[entry].option, supplied)` (`:508`). Update the doc comment on `EntryFacts` to match.

Resolution-site comment style: copy `QadiAtoms.ts:232-233` (a one-line `//` above the `reporterFor(...)` call). `HydrationEngine.ts:700-703` already has `// Emitted after the whole plan…` above `emitHydrate(plan.events, { dropped: reporterFor(SIGNALS.HydrationDropped, "hydrateDecisions", options?.onDropped) })`. Add the moment line next to it, and change nothing on the counted `emitHydrate` line (HYDRATION_SEAM_BUDGET).

`providerSignalReporter` (`:552-556`) already says "read again on every report" in its own doc (`:546-547`). That is why the `SIGNALS` doc sentence at `:396-397` can go.

### 99c: `DeveloperSignalReporters.test.tsx`: four timing rows

Copy the row shape at `:551-559`: build under one environment, report under the other, and compare with `toEqual` on `said(...)`:
```ts
it("an atom set built in development keeps its console default after the environment turns to production", () => {
  const atoms = inEnvironment("development", () => makeQadiAtoms(EvaluationServicesNone));
  expect(
    inEnvironment("production", () => said(() => registerTwice(atoms.gates))),
  ).toEqual([gateIdCollision("x")]);
});
```
For row (b), use the `hydrateDecisions` row at `:574-…` as the template (`withEntries([malformedEntry()])`) with `dehydrateDecisions`. For rows (c) and (d), rerender `QadiProvider` with a second reporter, then assert that the second reporter is the one called. Helpers: `inEnvironment` (`test/support/environment.ts`), `said`, `registerTwice` (`:156`).

### 99c: `DeveloperSignals.test.ts`
Edit `providerEntry` (`:132`) and `writtenOutTable` (`:141-180`): remove `resolved` and keep the value written out. Close the type over `SignalTag` keys rather than `Record<string, …>`, following the mapped-type shape of `FEEDS` (`StoppedBox.tsx:55-57`).

### 99b: the move into `HydrationEvent.ts`
Current import, which becomes declarations (`HydrationEvent.ts:75-79`):
```ts
import type {
  HydrationDropReporter,
  HydrationMismatch,
  HydrationMismatchReporter,
} from "./DeveloperSignals.ts";
```
Put the four declarations next to `DecisionEntry` (`:81-87`) and keep its doc-comment shape (one-line summary, then the why). Add the new type imports: `SeededDecision` from `./SeededDecision.ts`, and `ClientHydrationDropReason` added to the existing `@qadi/core` import (`:~60-71`).

Engine retarget (`HydrationEngine.ts:70-82`): merge `:70` into the existing type line `:73` (`import type { DecisionEntry, EntryDropReason, PayloadRefusalReason } from "./HydrationEvent.ts";`). Leave the value line `:74` alone (counted). Delete `:79-82`:
```ts
// Named here rather than reached through the barrel: `DeveloperSignals.ts` stays
// out of it (AGENTS.md §9), and `.d.ts` emission has to be able to name them.
export type { HydrationMismatch, HydrationMismatchReporter } from "./DeveloperSignals.ts";
export type { DecisionEntry } from "./HydrationEvent.ts";
```
`SeededQuestion.ts:37` (`import type { HydrationMismatchReporter } from "./DeveloperSignals.ts";`) points at `./HydrationEvent.ts`, which `:38` already imports. `QadiAtoms.ts:24-28` and `:38-40` change the same way.

Barrel (`index.ts`): remove `:20` (`export type { HydrationDrop, HydrationDropReporter } from "./DeveloperSignals.ts";`) and the two names in the QadiAtoms type group at `:42-43`. `:38` becomes:
```ts
export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";
```
The `named-barrel` rule (`check-house-style.mjs:2631`) wants one type group per module, in module-path order, with names in ASCII order. Wrap it multi-line like the `GateWriter` group at `:23-29`.

Seed lookup (`HydrationEngine.ts:707-708`):
```ts
/** Finds the slot standing behind one decision. Closure-private to an atom set. */
export type HydrationSeedLookup = (policy: Policy, resource: Resource | undefined) => SeedSlot;
```
It moves under `SeedSlot` (`SeededQuestion.ts:62-64`), and the engine imports it on its existing `import type { SeedSlot } from "./SeededQuestion.ts";` (`:77`).

Prior move of a type with its Source cells: `.planning/milestones/v1.11-phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-17-PLAN.md:35-40`. It used "a backticked file name, an em dash, a description", and the Source cell starts with the declaring module. Surface proof: `node scripts/surface-diff.mjs snapshot <out.json> [--phase-base <sha>]` / `compare <a> <b>` (`scripts/surface-diff.mjs:5-6`).

### 99b: `HydrationVocabulary.tst.ts` (tstyche shape pins)
Copy `packages/core/test/DecisionHistory.tst.ts:1-25`. It has a header saying no deliberate compile error lives there, `import { expect, test } from "tstyche"`, `declare const` subjects, and positive `.type.toBe<…>()`. Import from `"../src/index.ts"`. Add no `.not.toBeCallableWith`, so `NOT_CALLABLE_PIN_BUDGET` does not move.

### 99a: `idleStore` and the feeds
The idle store being hand-copied today (`DiagnosticsFeed.ts:122-129`):
```ts
const idle = (snapshot: DiagnosticsSnapshot): DiagnosticsReadout => ({
  subscribe: () => () => {},
  getSnapshot: () => snapshot,
  restart: () => {},
});
const IDLE_OFF = idle(diagnosticsOff);
const IDLE_STARTING = idle(diagnosticsStarting);
```
The other copies are `idleTimeline` (`TimelineFeed.ts:142-150`, annotated `: TimelineStore`, keep it), `idleTimelineStatus` (`:153-157`), `NO_HYDRATION` (`QuestionsPanel.tsx:93-97`) and `useSnapshotOf` (`useSimulationSession.ts:39-45`, which builds a fresh store each render). Put `idleStore` in `ExternalStore.ts` next to `ReadableStore` (`:41-51`) and type it as `ReadableStore<A>`.

The pair writer to adjust for the identity fix (`DiagnosticsFeed.ts:179-186`):
```ts
const show = makePairWriter(view, "status", "reading", (status, reading) => ({ status, reading }));
const plan = (next: Required<DiagnosticsOptions>): RunPlan => ({
  starting: () => show(diagnosticsStarting.status, view.getSnapshot().reading),
```
`build` returns `diagnosticsStarting` for `(diagnosticsStarting.status, noDiagnostics)`. `plan.starting` stays as it is.

Timeline: `const IDLE_TIMELINE: Timeline = emptyTimeline();` (`TimelineFeed.ts:134`) and `let timeline = emptyTimeline(options);` (`TimelineStore.ts:59`) should share one default-bound constant declared in `TimelineStore.ts`, package-private.

Hydration: `hydrationView` (`HydrationView.ts:113-117`) returns `HydrationView.Pending()` / `HydrationView.Unwired()`, which mint a fresh value each call. Swap in module constants.

Identity row style: copy `DiagnosticsFeed.test.ts:518-522`:
```ts
const off = idleDiagnostics(undefined);
assert.strictEqual(off.getSnapshot(), diagnosticsOff);
const starting = idleDiagnostics({});
assert.strictEqual(starting.getSnapshot(), diagnosticsStarting);
```
Hold the not-exported pins at `surface.tst.ts:260-270` (`// @ts-expect-error no exported member` / `export { idleTimeline } from "../src/index.ts";`). If `idleStore` stays off the barrel, add nothing there, as `sameFields` adds nothing. Hold C5 (`ConfigureFirstRender.characterisation.test.tsx:212`) byte for byte.

### 99d: `StoppedBox.tsx`
Grow the table (`:48-60`):
```ts
const FEEDS: {
  readonly [K in StoppedFeed]: { readonly hooks: string; readonly focusTarget: string };
} = {
  diagnostics: { hooks: "qadi-diagnostics", focusTarget: "[data-diagnostics-status]" },
  timeline: { hooks: "qadi-timeline", focusTarget: "[data-testid='qadi-dock-body']" },
};
```
Props to shrink to `notice`, `feed` and `stop`: `StoppedBoxProps<S>` `:62-76` (`reason`, `lead`, `body`, `reasonLabel`, `restartLabel` and the optional `sampled` go). The self-keying `StoppedBox` (`:93-98`, `key={stoppedKey(props.notice.announced.ledger, props.notice.status)}`) stays. The copy strings to move are at `TimelineNotice.tsx:16-20` and `DiagnosticsNotice.tsx:27-33`; diagnostics picks the body with `status.sampled ? STOPPED_BODY_SAMPLED : STOPPED_BODY_UNSAMPLED` (`:88`). `STARTING_LEAD`/`STARTING_BODY` (`:24-26`) stay in the notice.

Characterisation analog: use `ConfigureFirstRender.characterisation.test.tsx` (the C-numbered `it` titles, render then read) for structure, and `Simulator.broke.test.tsx:28-39` for rendering the box directly. Read attributes with `getAttribute` and the text with `textContent`, not `outerHTML` (D-21).

### 99e: core judgements
The ask, which gets a `Pick` parameter (`DecisionHistory.ts:199-208`):
```ts
const askedActed = (
  leaf: LeafOf["HasActed"] | LeafOf["HasNotActed"],
  site: ReadSite,
): [query: ActedQuery] => [
  { subjectId: site.subject.id, event: leaf.event, resourceId: scopedResourceIdOf(leaf, site.resource) },
];
```
The copy to remove (`DecisionHistory.ts:450-459`):
```ts
const members = yield* Result.mapError(
  Result.all({
    event: readGuarded(["leaf", "event"], () => leaf.event),
    scope: readGuarded(["leaf", "scope"], () => leaf.scope),
  }),
  (unread) => new DecisionHistoryUnavailable({ cause: describeKeyRefusal(unread) }),
);
const read: LeafOf["HasActed"] = { _tag: "HasActed", ...members };   // goes; pass `members`
```
`SignatureHistory.ts:486-501` has the same shape (`const read: LeafOf["HasSignature"] = { _tag: "HasSignature", ...members };` at `:492`). `read` is then passed to `asks.HasSignature`, `requireResourceId(read, …, read)` and `signatureOutcomeOf(read, rows)`. Each `ScopedName<…>` annotation (`DecisionHistory.ts:285`, `SignatureHistory.ts:268`) and `leafName` (`:330` / `:331`) takes the same `Pick`. `signatureOutcomeOf` (`SignatureMatch.ts:43-44`) takes `leaf: Extract<LeafPolicy, { readonly _tag: "HasSignature" }>` and reads only `meaning` and `signerRole`. Wrap it in the built-in `Pick` and add no import (`[signature-row-leaf]`).

Gate-14 probe: add to the acted/signature block in the consumer string (`scripts/check-package-install.mjs:753-786`). Copy its form: `expect("<what>", <value>, <expected>)`, plus a compile-only declaration like `const absentRelation: Extract<…> = undefined;` (`:781`). A members-only call `decisionHistoryPort.asks.HasActed({ event: "approved", scope: "Any" }, site)` compiles only after the change. `decisionHistoryPort` and `signatureHistoryPort` must join the consumer's `@qadi/core` import (`:571`-ish block).

## Shared Patterns

- **Closed table over a union** (TS2741 on a new member): `FEEDS` (`StoppedBox.tsx:55-60`), `SIGNALS`. Use it for D-18's `StoppedFacts<StopOf[K]>` rows and D-03's `writtenOutTable` type. Don't use `as`. If indexed access on the generic key needs a cast, write one accessor per feed (D-18).
- **One constant per nullary state, so a reference is stable**: `READING` (`TimelineFeed.ts:56-57`, "One value, so a repeat `set` notifies nothing"), `diagnosticsOff` (`DiagnosticsFeed.ts:69-73`).
- **Doc comment shape**: a one-line summary, then the why (AGENTS.md preamble). Use present-tense facts only, with no "no longer"/"until now" (D-00).
- **Budgets that must equal base**: `MODULE_STATE_BUDGET` (`check-house-style.mjs:885`), `HYDRATION_SEAM_BUDGET` (`:760`), `DECISION_READ_BUDGET` (`:670`), `NAMED_BARRELS` (`:2631`), `NOT_CALLABLE_PIN_BUDGET`.

## Phase tooling (port from 98)

**`98-check.mjs` → `99-check.mjs`.** These constants change: `PLAN_SUBJECT` (:157, `98-`→`99-`), `TABLE_SHAPE` (:159, recount from D-30: 39 rows, 29 required and 10 optional, but recount when writing as 98 had to), `RESERVED_IDS` (:182, ARCH-146, ADR-QD-212, CCR-QD-491, BEH-QD-831..835, INV-QD-443..444), `ANCHOR` (:154, set to the 99 base), `MADGE_BASE` 244 / `API_FIGURE` "946" (:176-178, re-read at plan 01), `MAIN_TREE_ENV` (`QD99_MAIN_TREE`), every `*_SUBJECT` const (:198-210, replace with D-30's subjects, including `PRE_CLOSE_CORRECTION_SUBJECT` and `CORRECTION_SUBJECT`), and `RED_PHRASE` (:180). Keep these as they are: `LAYOUT_ROOTS` (:161, already holds `features/`, D-00b-18), `BRANCH`/`EARLIER_BRANCH`, `TRAILER`, `NEVER_STAGED`, `PACKAGES`. Modes at :3660: keep `base, commit, unchanged, trailers, stray, scratch, variant, evidence, circular, rows, proof, records, close`, and add `scratch-clean, seen-failing, scan-ids, scan-forbidden, net-held` from 98's `HISTORY_MODES` list (`98-earlier-checks.mjs:1831`) where 98-check lacks them. Drop 98's `bench`, `landed`, `typing`, `names` and `shape` (bench-specific or slice-specific). `seen-failing` must run vitest and tstyche over react, devtools and core, where 98 ran core only. `51d4ffb3` added review-fix admission through `98-REVIEW-DISPOSITION.md`; write it into `unchanged`, `net-held`, `rows` and `stray` from the first commit (D-00b-14). Carry the `judgeRecordsClose` self-test.

**`98-mutation.mjs` → `99-mutation.mjs`.** `PACKAGES` (:57-60) is core-only. Add `react: { config: "stryker.react.mjs", files: [HydrationEvent.ts, HydrationEngine.ts] }` and `devtools: { config: "stryker.devtools.mjs", files: [DiagnosticsFeed, TimelineFeed, TimelineStore, ExternalStore, HydrationView] }`, and change core's `NINE` (:52) to `DecisionHistory.ts, SignatureHistory.ts, SignatureMatch.ts`. `EXACT` (:83-87) and `invocationOf` (:81) hard-code `core`; make them per-package. Keep `CONFIG_TEMPLATE`/`renderConfig` (:73-90, spread + override `mutate`, `ignoreStatic`, `jsonReporter`) and `GROUPS` (:64). `RENAMED` (:70) stays `{}`. `POOLED_ON_LANDS` (:68) goes (there is no keyed landing). The `RuntimeError` rule comes from `6b198ae1`: `OUTSIDE_TEST_RUN = "An error occurred outside of a test run"` and `runtimeErrorMutants` with `outsideTestRun`. Port it with a self-test case each way (D-00b-15). Coverage floors: core 95, react and devtools 90.

**`98-earlier-checks.mjs` → `99-earlier-checks.mjs`.** Extend the per-phase maps (:306-323 `COPIED`, `PHASE_PREFIX`, `SUBDIRECTORY`, `REPOSITORY`, `DIRECTORIES`, `LIBRARY`, `TREES`, `TREE_SELF_TESTS`) with `p98`, and fill `SUBJECT`/`REVIEW_SUBJECT` (:337, :359), `MOVES` (:856) and `LEDGER` (:1524) with the D-28 predictions for 93, 95, 96, 97 and 98, each keyed on an exact landed subject. Keep `OUT` under `TMPDIR` (:273), changing the `qd98` path. Use `91-earlier-checks.mjs` for the older-ledger form.

**Records.** `98-01-PLAN.md:200-236` is the commit table form, closed by a recount sentence ("The table holds N rows, R required and O optional"). `98-ROWS.md`, `98-RED-EVIDENCE.md`, `98-COMMITS.md` and `98-REVIEW-MEASURES.md` (the optional post-review row, `:54-78` for the survivor naming) port by name.

## Metadata
**Search scope:** packages/{react,devtools,core}/{src,test}, scripts/, .planning/phases/QD-98-*, .planning/milestones/v1.11-phases/QD-91-*
**Pattern extraction date:** 2026-11-29
