# Phase 99: The review's small finds - Context

**Gathered:** 2026-11-29 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-29
under the owner's standing instruction: "do not ask me, you are in the autonomous mode. always pick the most complete and
clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and under the wave's D3
and D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Breaking changes are allowed, compatibility is never the tiebreaker, a
closed union beats widening, no `Record<string, unknown>`, and an Effect-native module is checked for first. Nothing is
released: changesets are written, never versioned or published.)
**Status:** Ready for planning, after the orchestrator reads the review items below

## Orchestrator review needed

Facts read at HEAD `bb827220` (Phase 98 complete) that contradict or sharpen a decision the orchestrator fixed, or a roadmap
line. Each decision below is written in the closest correct form; nothing was changed silently. None of them blocks planning.

**Orchestrator review (2026-11-29):** all nine accepted as written, decided autonomously: each is a fact read at HEAD that sharpens a fixed decision without loosening it (the backstop named truly, the four missing timing rows added before the deletion, the identity rows made a RED characterisation with one fix commit, the importer list exact, both measured react files scored, `SignatureMatch.ts` and the two widened port values counted and probed, every stale cell and comment corrected).

1. **D-05's "`pnpm test:bdd` is the test-id backstop" is not true at HEAD.** No `.feature` file and no step file under
   `features/` reads a notice's test id, copy, role or label: `/usr/bin/grep` for `qadi-diagnostics-`, `qadi-timeline-`,
   `Restart diagnostics`, `Timeline stopped` and `notice` under `features/` finds nothing. The real backstop is the devtools
   React suite (ten files read the ids: `DiagnosticsNotice.test.tsx`, `TimelineNotice.test.tsx`, `useStopNotice.test.tsx`,
   `DockFrame.stops.characterisation.test.tsx`, `DockFrame.announce.characterisation.test.tsx`, `DiagnosticsScreens.test.tsx`,
   `QuestionsPanel.characterisation.test.tsx`, `QuestionsPanel.feed.characterisation.test.tsx`, `QuestionsPanel.thunk.test.tsx`,
   `ServicesPanel.characterisation.test.tsx`) plus D-21's new characterisation. D-22 records this; `test:bdd` still runs inside
   `check:pr` but is not cited as the backstop.
2. **D-02's "timing stays pinned by 'when each reporter is resolved'" covers four of the eight pairs.** `SIGNALS` names eight
   (row, entry point) pairs, each with a `resolved` literal. The describe at `DeveloperSignalReporters.test.tsx:551-621` pins
   `GateIdCollision`/`makeQadiAtoms`, `GateIdCollision`/`makeGateRegistry` (two rows), `HydrationDropped`/`hydrateDecisions` and
   `AtomsReplaced`/`QadiProvider`. `SeedSuperseded`/`makeQadiAtoms` (`OncePerAtomSet`), `DehydrationDropped`/`dehydrateDecisions`
   (`OncePerCall`), `InstrumentedInProduction`/`QadiProvider` and `UnwritableGateRegistry`/`QadiProvider` (`OnEveryReport`) have no
   timing row, although BEH-QD-695's requirement names them. Deleting the column as the orchestrator decided would drop the only
   statement of those four. D-08 keeps the deletion and adds the four rows first, green on base, each seen failing.
3. **D-04's reference-identity row is RED on base in three of five places, so 99a is a behaviour change, not a pure move.**
   Read from the code: a bare diagnostics feed holds `diagnosticsOff` (`DiagnosticsFeed.ts:170`), and the bare timeline status
   holds `READING` (`TimelineFeed.ts:172`), the constants the pre-build readouts show, so those two rows are green. But the
   feed's first `Starting` is a fresh `{ status, reading }` the pair writer builds (`:179-186`), never `diagnosticsStarting`; the
   pre-build timeline store shows `IDLE_TIMELINE` (`TimelineFeed.ts:134`), a second `emptyTimeline()` the feed's own store does
   not share (`TimelineStore.ts:59`); and `hydrationView` mints a fresh `HydrationView.Unwired()` per call (`HydrationView.ts:117`),
   so the panel's `NO_HYDRATION` (`QuestionsPanel.tsx:93-97`) is never the bare dock's value. D-15 makes the three RED rows the
   characterisation and turns them green with one `fix(99-NN)` commit; the identity change is observable only as a snapshot
   reference, so the changeset stays "No export changes".
4. **D-04's "`idleTimeline` covers `keyof TimelineStore` by construction" already holds at HEAD.** `idleTimeline` is annotated
   `: TimelineStore` (`TimelineFeed.ts:142`), so a missing member is TS2741 and an extra one an excess-property error; the
   research's "fails the day the interface gains a member" is a compile error today, not a silent drift. What is hand-copied is
   the read half and the snapshot, not the key set. D-14 derives those and keeps the annotation as the key-set guarantee.
5. **The `Starting, Off, Starting` regression is already pinned, held byte-identical.** `ConfigureFirstRender.characterisation.test.tsx`
   C5 (`:212`, "useDiagnostics reads its options on every render, never Off between two Starting") has not changed since its
   birth commit `ac7578f3`. "Pinned first" is met by holding it: D-13 adds it to the phase's `unchanged` list and shows it
   failing on a scratch variant, and writes no duplicate.
6. **The importer count is 14 files naming `DeveloperSignals.ts`, not 16, plus two more hops.** At HEAD the four types are
   imported from `DeveloperSignals.ts` by four source files (`HydrationEvent.ts:75`, `HydrationEngine.ts:70` and its re-export
   `:81`, `SeededQuestion.ts:37`, `index.ts:20`) and ten tests (`DeveloperSignals.tst.ts:17`, `Hydration.test.ts:34`,
   `Hydration.tst.ts:26`, `HydrationConformance.test.ts:54`, `HydrationCounts.test.ts:33`, `HydrationEngine.test.ts:19`,
   `HydrationEvent.test.ts:26`, `HydrationPayload.test.ts:33`, `SeededQuestion.test.ts:8`, `UntrustedSeams.test.ts:9`). Two more
   names sit behind a hop the roadmap does not count: `HydrationEngine.ts:82` re-exports `DecisionEntry` (three tests import it
   from the engine: `HydrationConformance.test.ts:55`, `HydrationPlan.test.ts:17`, `HydrationEngine.test.ts:21`), and
   `QadiAtoms.ts:24` / `Hydration.test.ts:40` read `HydrationMismatch*` through the chain. `HydrationSeedLookup` has two test
   importers (`HydrationSeedFields.test.ts:28`, `support/hydrationPlan.ts:24`). D-10 lists the retarget exactly.
7. **`stryker.react.mjs` measures seven files, `HydrationEngine.ts` among them** (Phase 93 added it, `stryker.react.mjs:66-74`).
   The roadmap's "measures `HydrationEvent.ts`" understates it: 99b touches two measured react files. D-26 scores both.
8. **99e's cleanest form reaches one file the orchestrator's note does not name.** The closed form (D-19) types each ask and
   `leafName` by `Pick` of the members the judgement reads guarded, so `signatureOutcomeOf` (`SignatureMatch.ts:43-51`), which the
   signature judgement calls on the copy (`SignatureHistory.ts:501`), narrows its parameter too. `SignatureMatch.ts` is held by
   Phase 97's `[signature-row-leaf]` rule; the narrowing uses the built-in `Pick` and adds no import, so the rule holds, but
   Phase 97's judges read the file, which D-28 already counts. The narrowing also changes the emitted type of two public values
   (`decisionHistoryPort`, `signatureHistoryPort`: their `asks` and `leafName` parameters accept the read members), a widening
   for every caller: no name moves, so the `@qadi/core` patch stays "No export changes", and WX-03 asks gate 14 to probe it (D-20).
9. **Two stale Source cells and four stale comments beyond the roadmap's two.** `spec/overview.md:596` names `DecisionEntry` at
   `HydrationEngine.ts`, though the barrel names it at `./HydrationEvent.ts` (`index.ts:38`). Stale comments the move must also
   correct: `HydrationEvent.ts:25-29` ("out of the barrel ... same as `HydrationEngine.ts` and `DeveloperSignals.ts`"; both are
   part-public), `HydrationEngine.ts:25-30` (the two mismatch types "declared in `DeveloperSignals.ts` and re-exported here"),
   `SeededDecision.ts:11-16` (imported by `DeveloperSignals.ts` "whose `HydrationMismatch` names a `SeededDecision`"),
   `DeveloperSignals.ts:244-252` (the drop shape is generic "so this module needs no import from `HydrationEvent.ts`"), and
   `scripts/check-api-surface.mjs:74-76` (names `DeveloperSignals.ts` as a module deliberately out of the barrel).

<domain>
## Phase Boundary

The 2026-11-27 review's four small finds, plus the one Phase 98 carried: (99c) `SIGNALS`' unread `resolved` column; (99b) the
hydration drop and mismatch types declared in the console module instead of the hydration vocabulary module; (99a) each feed's
pre-build snapshot restated by hand beside the feed; (99d) `StoppedBox`'s copy passed in by its two callers while its own
table owns the rest; (99e) the two fixture judgements' guarded leaf copy restating `_tag`, the source of two runtime-equivalent
survivors. Each is resolved by a change, in its own sub-plan, revertible alone.

Code read at HEAD `bb827220` (`arch-wave-17`, Phase 98 complete). The phase base is the parent of the first Phase 99 plan
commit; its `packages/` equals `bb827220`'s, since only `.planning/` commits sit between. The roadmap's line numbers predate
Phases 93-98; the ones below are HEAD's.

- **99c, `DeveloperSignals.ts` (556 lines).** Header resolution paragraph `:15-25` (`:17` "when the entry point resolves it");
  `Resolution` `:292-293`; `EntryFacts { option, resolved }` `:295-299`; `SIGNALS`' doc `:390-400` (`:396-397` "The provider's
  rows say `OnEveryReport` because ..."); the eight `resolved:` literals `:406`, `:413`, `:414`, `:425`, `:432`, `:439`, `:445`,
  `:451`. Readers: `defaultOf` reads `.often` (`:490`), `reporterFor` reads `.entries[entry].option` (`:508`); nothing reads
  `resolved`. Latch `let warnedInstrumentedInProduction` `:379` (the one `MODULE_STATE_BUDGET` row, AGENTS.md `:630`;
  `scripts/check-house-style.mjs:885`). Tests: `DeveloperSignals.test.ts` (492 lines) `providerEntry` `:132`, `writtenOutTable`
  doc `:134-140` (the admission), table `:141-180`, read at `:386-395` and `:397-412`; `DeveloperSignals.tst.ts` (117 lines, no
  `resolved` pin); `DeveloperSignalReporters.test.tsx` (621 lines) "when each reporter is resolved" `:551-621`, five rows.
  Resolution sites: `QadiAtoms.ts:232-241` (two, once per atom set), `GateWriter.ts:468`, `HydrationEngine.ts:702` and `:736`
  (per call), `DeveloperSignals.ts:552-556` (`providerSignalReporter`, per report).
- **99b, the hydration vocabulary.** `HydrationMismatch` `DeveloperSignals.ts:55-64`, `HydrationMismatchReporter` `:66`,
  `HydrationDrop` `:244-272`, `HydrationDropReporter` `:274-276`; `DecisionEntry` `HydrationEvent.ts:81-87`. `HydrationEvent.ts`
  (331 lines) imports the three as types from `./DeveloperSignals.ts` `:75-79` and nothing else of it. `HydrationEngine.ts`
  (779 lines): imports `:70-71`, `:73-74`, `SeedSlot` `:77`; the stale comment and re-exports `:79-82`; `HydrationSeedLookup`
  `:707-708` (used `:588`, `:694`). `QadiAtoms.ts` (344 lines): imports `:24-28`, `:29`; stale comment and re-export `:38-40`; the
  lookup is the closure at `:332-340` (`:336`), naming no type. `SeededQuestion.ts` (251 lines): `SeedSlot` `:62-64`, the import
  `:37`; it already imports `HydrationEvent.ts` (`:38`). `SeededDecision.ts` imports only core and Effect. Barrel `index.ts`
  (81 lines): `:20` (`HydrationDrop*` from `./DeveloperSignals.ts`), `:38` (`DecisionEntry` from `./HydrationEvent.ts`), `:40-48`
  (`HydrationMismatch*` from `./QadiAtoms.ts`, `:42-43`). Overview rows `spec/overview.md:584`, `:596`, `:602`. Other
  intra-package re-exports, out of scope (D-12): `QadiProvider.tsx:119` (`InitialValues`), `:123`, `:127`; `QadiAtoms.ts:42`.
  Budgets that must not move: `HYDRATION_SEAM_BUDGET` (`HydrationEngine.ts` 8, `HydrationEvent.ts` 3, `SeededQuestion.ts` 2;
  script `:760`, AGENTS.md `:904-906`), `DECISION_READ_BUDGET` (`SeededQuestion.ts` 2, script `:670`), `NAMED_BARRELS` (`:2631`).
- **99a, the pre-build placeholders (devtools).** `DiagnosticsFeed.ts` (230 lines): `diagnosticsOff` `:69-73`,
  `diagnosticsStarting` `:75-79`, `idle` `:122-126`, `IDLE_OFF`/`IDLE_STARTING` `:128-129`, `idleDiagnostics` `:131-137`, the bare
  view `:170`, the pair writer `:179-182`, `plan.starting` `:186`, the configure step `:215-221`. `TimelineFeed.ts` (200 lines):
  `READING` `:56-57`, `IDLE_TIMELINE` `:134`, `idleTimeline` `:136-150`, `idleTimelineStatus` `:152-157`, the store `:170` and
  status `:172`. `TimelineStore.ts:58-59` (`makeTimelineStore` starts from a fresh `emptyTimeline(options)`). `ExternalStore.ts`
  (257 lines): `ReadableStore` `:41-51`. `HydrationView.ts` (118 lines): `hydrationView` `:108-118`. `QuestionsPanel.tsx`
  (451 lines): `UNWIRED` `:91`, `NO_HYDRATION` `:93-97`, read `:119`. `useSimulationSession.ts` (89 lines): `noSubscription` and
  `useSnapshotOf` `:39-45`, a fresh `{ subscribe, getSnapshot }` every render, read `:87-88`. Readers: `useDiagnostics.ts:41`,
  `useTimeline.ts:67`, `:70`, `:108-110` (`useTimelineStore` reads `idleTimelineStatus` for a store fed by hand).
  Pins: `surface.tst.ts:262-270` (the three not exported), `DiagnosticsFeed.test.ts:516-522`, `TimelineFeed.test.ts:204-218`,
  `:840-849`, `DiagnosticsFeed.characterisation.test.ts` (299 lines, FC1 `:74`, FC2 `:86`), `ConfigureFirstRender.characterisation.test.tsx`
  C5 `:212`, `DockModel.test.ts:1814` (M57: a bare model's hydration is `Unwired`), `HydrationView.test.ts:44`.
- **99d, `StoppedBox.tsx` (145 lines).** Header `:5-7` ("The caller owns the copy and the test-id prefix"; the table owns the
  prefix), `StoppedFeed` `:46`, `FEEDS` `:48-60` (`hooks`, `focusTarget`), `StoppedBoxProps` `:62-76` (eight props), `StoppedBox`
  `:93-98` (keys itself, ADR-QD-201), `StoppedBody` `:100-145`. Copy: `TimelineNotice.tsx` (47 lines) `:16-20`, passed `:31-39`;
  `DiagnosticsNotice.tsx` (108 lines) stop copy `:27-33` (the body depends on `sampled`), passed `:83-92`; the `Starting` copy
  `:24-26` is not a stop and stays. A third caller: `Simulator.broke.test.tsx:28-39` renders `StoppedBox` with its own copy
  (`body="It stopped."`). `useStopNotice.ts:15` imports only `StopNoticeProps`.
- **99e, the carried find.** `DecisionHistory.ts` (511 lines): `askedActed` `:199-208` (reads `event`, `scope`), `actedAsks`
  `:215`, the description's `ScopedName<LeafOf["HasActed"] | LeafOf["HasNotActed"]>` `:285`, `leafName` `:330`, the judgement
  `:441-473` with the guarded read `:450-456` and the copy `:457`. `SignatureHistory.ts` (538 lines): `signatureAsks` `:166-175`
  (reads `scope`, `meaning`, `signerRole`), `ScopedName<LeafOf["HasSignature"]>` `:268`, `leafName` `:331`, the judgement
  `:482-502` with the guarded read `:486-493` and the copy `:492`, `signatureOutcomeOf(read, rows)` `:501`. `SignatureMatch.ts:43-51`
  (`signatureOutcomeOf` reads `meaning`, `signerRole`; also `LEAF_VERDICTS.HasSignature`, `LeafNeeds.ts:368`).
  `requireResourceId<L>` `ScopedLeaf.ts:70-93` (infers `L` from the description and the leaf). `LeafRequests` (public,
  `PortDescription.ts:145-147`, core `index.ts:398`) types each ask by `LeafOf[T]`; each description's `Asks` parameter is
  `typeof actedAsks` / `typeof signatureAsks`, so a builder's own parameter type is what a caller of `asks.<Tag>` sees.
  The survivors: `98-REVIEW-MEASURES.md:54-78` and `98-REVIEW-DISPOSITION.md:200-208`; with them out, `DecisionHistory.ts` reads
  86/86 normal and 132/132 static, `SignatureHistory.ts` 123/124 and 158/159.
- **Graph and surface.** `pnpm circular` 244 files, clean at the Phase 98 close; the react source graph is 20 files. Surface 946
  names at the Phase 98 close (`98-surface-base.json`); both re-read at plan 01.
</domain>

<decisions>
## Implementation Decisions

All decided autonomously on 2026-11-29; each lists the alternatives rejected.

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phases 92-98; not re-decided)

- **D-00 (carried).** Reserved numbering: ARCH-146, ADR-QD-212, CCR-QD-491, BEH-QD-831..835, INV-QD-443..444.
  `node scripts/next-id.mjs` is never run; an unused number is named "Unused" in the CCR row. No id, D-number or phase number
  enters shipped source, test titles or BDD scenarios (WX-07); no phase-relative wording ("until now", "no longer",
  "previously", "this phase", "any more") enters shipped source, comments, test titles or spec text outside change history.
  Nothing added from: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`, ambient `console`/`process.env`/clock,
  `Record<string, unknown>`, `// Stryker disable`, a module-scope `let`. A budget changes only together with its AGENTS.md
  table, in one commit. Closed unions, never `old | "New"`. Every command runs with `< /dev/null`; `/usr/bin/grep`. Probes
  only on scratch clones under `<S>` (outside the repository). Nothing under `.planning/milestones` is staged with
  `git add -A`; never `git add -A` at all (untracked `*-REVIEW*.iter*.md`, `.agents/`, `.codex/`). No push, merge or release.
- **D-00a (carried lessons, each a rule of this phase).** (1) Proof reads only the table's code commits; every commit touching
  `packages/` (review fixes included) has a `pnpm circular` line read from a clone of **its own sha**; post-review measures go
  in `99-REVIEW-MEASURES.md` through an optional row; the review ends in `99-REVIEW-DISPOSITION.md`, every finding with its
  disposition and source sha, plus an "Orchestrator findings outside the reviewed scope" section. (2) The records judge checks
  that each record names its deciding declaration in the record's own field (an invariant's `**Source**:`, a behavior's
  `Decided by`), never anywhere in its section: port 98's `judgeRecordsClose` and its self-test. (3) A pinned status line names
  every decision the phase amends or notes. (4) A standing gate rule ships with its own plant-and-expect self-test inside
  `scripts/check-house-style.mjs` and reads its file through TypeScript's parse from the start; every phase judge that reads
  source structure (`vocabulary`, `timing`, `copy`, `members`) reads it through TypeScript's parse too, never a regex over lines.
  (5) Identity tokens or closed records over counters; an equivalent survivor is listed by name with its reason. (6) A scratch
  clone used by a judge gets the local refs the base check reads, and variant clones are `git clone --local` of the phase
  scratch clone given the same refs. (7) The wording rule, checked by `99-check.mjs scan-ids` over the added lines. (8) A
  prototype runs with declaration emit (`pnpm exec tsc -b tsconfig.json`). (9) A judge's table reader is self-tested on a
  bare root-file row and on a barrel line the decisions require. (10) A held file changes only by the import-line and
  renamed-identifier diff its ledger row lists. (11) A prototype's failing-test list is measured on a scratch clone and becomes
  the plan's list of moved tests. (12) Judges are ported from Phase 98's (`98-check.mjs`, `98-earlier-checks.mjs`,
  `98-mutation.mjs`), adapted, not rewritten.
- **D-00b (new lessons from Phase 98, decided here as rules).** (13) **A pre-close judge correction has its own optional
  row**, `chore(99-NN): correct the phase judges before the mutation close`, separate from the post-review row, as 98's
  `6b198ae1` needed and its table had to grow. (14) **A review fix is admitted by a judge only when the disposition table names
  it**, written into `unchanged`, `net-held`, `rows` and `stray` from their first commit (98's `51d4ffb3` had to add it after the
  review refused its own fixes); a fix the disposition does not name is still refused. (15) **A static `RuntimeError` whose
  `statusReason` starts with "An error occurred outside of a test run" counts as the detected counterpart of a normal-group
  Ignored mutant on a changed line** (a module-scope mutant that stops the suite loading), held as `runtimeErrorMutants` in the
  record, built into `99-mutation.mjs` from its first commit with a self-test case each way; a `RuntimeError` with any other
  reason fails. This phase adds module-scope values in measured files (D-14's constants, D-16's `UNWIRED`), so the rule is
  expected to fire. (16) **A runtime-equivalent survivor found after the review is named in `99-REVIEW-MEASURES.md` with its
  reason, and no judge is edited for it**; its fix is carried as a named item, as 98 carried 99e. A survivor found before the
  review goes in `EQUIVALENT` with its reason, or is killed. (17) The earlier-phase ledger's predictions are measured on the
  landed commits, never on stand-in plants (98's reconcile `51c24b34` corrected 13 rows); its rehearsal runs on a scratch clone
  of each landed code commit. (18) `LAYOUT_ROOTS` (or its equivalent) holds `features/` from the start, and `proof --record`
  judges the ledger with the block it is writing (98's two other pre-close defects).
- **D-00c (sequencing).** One plan per wave, strictly sequential, executed on the main tree (`use_worktrees` false). Each of the
  five sub-plans opens with its own characterisation, written on the base before any source in its scope moves, and its commits
  revert alone: no sub-plan's code commit depends on another sub-plan's, which `99-check.mjs revert` proves by reverting each
  sub-plan's code commits on a scratch clone of the close and running that sub-plan's tests and `pnpm typecheck`.

### Area 1: Order and scope (FINDS-01..05)

- **D-01. Five sub-plans in this order: 99c, 99b, 99a, 99d, 99e.** 99c first because it is a pure deletion that shrinks
  `DeveloperSignals.ts` before 99b moves four declarations out of it; 99b next because it rewrites the import lines 99c's file
  and Phase 93's files share; 99a after both, on Phase 95's settled feeds; 99d after 99a because both edit devtools and 99d's
  characterisation reads the dock that 99a's identity rows touch; 99e last because it is core-only and its mutation close is
  read against Phase 98's close records. **99e is a scope addition** to the roadmap's four, decided autonomously because Phase
  98's records promised it to this phase's small finds (`98-REVIEW-MEASURES.md:76-78`); it needs no new requirement id (it serves
  the phase goal and WX-05) and is recorded in ADR-QD-212 and CCR-QD-491. Its mutation close must show both survivors gone with
  no score falling.
  Rejected: the research's alternative order a, b, c, d (99b would then rewrite a `DeveloperSignals.ts` 99c is about to
  shrink, and 99c's deletion would edit lines 99b just moved); **leaving 99e to a later milestone** (two named equivalent
  mutants on lines this wave added, with the clean fix known, is the "known defect left for later" the owner rejects);
  **one sub-plan per package** (99a and 99d share devtools but neither needs the other's characterisation, and one revert unit
  for two finds would break FINDS' "revertible alone").

### Area 2: 99c — `SIGNALS`' unread `resolved` (FINDS-01)

- **D-02. Delete `resolved` and `Resolution`; the timing is stated by the entry points and pinned by behaviour rows.**
  `Resolution` (`:292-293`), `EntryFacts.resolved` (`:298`) and the eight literals go; `EntryFacts` keeps `option` alone (the name
  stays: it is what one entry point states about a signal). The header's resolution paragraph (`:15-18`) drops "when the entry
  point resolves it", and `SIGNALS`' doc drops the `OnEveryReport` sentence (`:396-398`), which `providerSignalReporter`'s own doc
  (`:543-551`) already states. Each resolution site keeps (or gains) its one-line comment naming its moment, as `QadiAtoms.ts:232-233`
  already has: `GateWriter.ts:468`, `HydrationEngine.ts:702`, `:736`. `DeveloperSignals.ts` stays the one `no-ambient-console`
  exempt file and its one `MODULE_STATE_BUDGET` row (`warnedInstrumentedInProduction`); no count moves.
  Rejected: **enforce** (a resolver would have to read the field and act on it, a consumer that does not exist; it adds a branch
  to every resolution for no behaviour, and the timing it states is decided by where each entry point calls `reporterFor`, not by
  a value the call could check); **keep it "as documentation"** with the test comparing it to a written-out copy (the very
  finding: a table field no code reads is a claim nothing keeps true, and `DeveloperSignals.test.ts:137-139` already says the
  comparison proves nothing); **move it to a second table** (the same unread claim, one file over).
- **D-03. `DeveloperSignals.test.ts`' admission rows change only as the characterisation prescribes, each seen failing.**
  `providerEntry` (`:132`) and `writtenOutTable` (`:141-180`) lose `resolved`, and the admission paragraph (`:134-140`) is
  rewritten to say what the table states (where, how often, the option per entry point) and where the timing is pinned
  (D-08's rows). The two `it`s that read the table (`:386-412`) keep their titles and bodies. `writtenOutTable`'s type is
  tightened while it is edited, closed over the table's own keys instead of `Record<string, …>` (`{ readonly [T in SignalTag]:
  { …; readonly entries: { readonly [entry: string]: { readonly option: string } } } }` or the closest form that compiles; the
  test keeps being an independent statement, so its value is written out, never derived). The file header's first sentence
  (`:1-4`, "through which option each entry point resolves a reporter") is restated without the timing claim. Seen failing:
  a scratch variant that re-adds `resolved` to one `SIGNALS` row fails `tsc` (excess property against `satisfies SignalTable`),
  and one that changes an option fails "agrees with a written-out statement of it, row by row".
- **D-04. `DeveloperSignals.tst.ts` is unchanged by 99c** (it pins no `resolved`); 99b edits only its import line (D-10).

### Area 3: 99c — the timing rows (FINDS-01, WX-06)

- **D-08. Four timing rows join "when each reporter is resolved", green on base, before the deletion.** In
  `DeveloperSignalReporters.test.tsx:551-621`, one row per uncovered (row, entry point) pair: (a) an atom set built in development
  keeps its mismatch default after the environment turns to production (`SeedSuperseded`/`makeQadiAtoms`, resolved once per atom
  set); (b) `dehydrateDecisions` reads the environment at each call (`DehydrationDropped`, per call); (c) and (d) a reporter
  supplied on a later render is the one told the next `InstrumentedInProduction` and the next `UnwritableGateRegistry`
  (`QadiProvider`, on every report). The titles are the planner's, naming the behaviour and the entry point, never an id. After
  them the describe holds one row for each of the eight pairs `SIGNALS` names, and a judge (`99-check.mjs timing`) reads the
  pairs off `SIGNALS` (TypeScript parse) and the describe's titles off a row ledger, so a ninth pair without a row fails.
  Seen failing on scratch variants: the atom set's mismatch reporter resolved per question (a); `dehydrateDecisions` resolving
  once at module load (b); `providerSignalReporter` caching the first reporter it is handed (c, d).
  Rejected: **deleting with the four uncovered** (the deletion would drop the only statement of their timing; BEH-QD-695 requires
  all eight); **a type-level statement of timing** (no type can see when a call happens, which is why the column could not be
  enforced in the first place); **one parametrised row for the provider pairs** (allowed, as the planner's discretion, if each
  pair still reports its own failure).

### Area 4: 99b — the hydration vocabulary (FINDS-02)

- **D-09. The four types move into `HydrationEvent.ts`; `DeveloperSignals.ts` imports them, never the reverse.** `HydrationMismatch`,
  `HydrationMismatchReporter`, `HydrationDrop` and `HydrationDropReporter` are declared in `HydrationEvent.ts`, beside
  `DecisionEntry`, with their doc comments (the drop's comment loses its "so this module needs no import from
  `HydrationEvent.ts`" clause, which the move makes false). `HydrationEvent.ts` then imports nothing from `DeveloperSignals.ts`
  (it gains a type import of `SeededDecision` from `./SeededDecision.ts`, a leaf, and `ClientHydrationDropReason` from core).
  `DeveloperSignals.ts` imports `HydrationDrop` and `HydrationMismatch` as types from `./HydrationEvent.ts` for its rows and exports
  none of the four. No re-export of a moved name from `DeveloperSignals.ts` or any other module but the barrel. The edge is
  acyclic only in this direction (research experiment 8), so the move is run on a scratch clone with `pnpm circular` before the
  plan writes it, and the same file count is read after (`circular` row).
  Rejected: **a re-export from `DeveloperSignals.ts` "so imports keep working"** (two homes for one name, INV-QD-427/428's
  "no module exists only to publish names"); **moving `reporterFor`, `contain` or `SIGNALS` too** (they are the console module's
  rule, and any of them imported back into `HydrationEvent.ts` re-closes the cycle); **a new `HydrationVocabulary.ts`** (a module
  made only to hold types `HydrationEvent.ts` already speaks about, the visibility-only file ADR-QD-204 folded away); **a
  house-style rule for the edge's direction** (`pnpm circular` already refuses the reverse edge; a second statement of it would
  catch no defect of its own).
- **D-10. Every importer is retargeted in the move's one commit, mechanically.** The src lines: `HydrationEngine.ts:70` (into its
  existing `HydrationEvent.ts` type line `:73`, so the value line `:74` that `HYDRATION_SEAM_BUDGET` counts is untouched),
  `SeededQuestion.ts:37`, `QadiAtoms.ts:24-28` (its `HydrationMismatchReporter` comes from `./HydrationEvent.ts`). The tests (import
  line only, D-00a-10): the ten of review item 6, plus `HydrationConformance.test.ts:55`, `HydrationPlan.test.ts:17` and
  `HydrationEngine.test.ts:21` (`DecisionEntry` from `./HydrationEvent.ts`) and `Hydration.test.ts:40` (`HydrationMismatch` from
  `./HydrationEvent.ts`). `HydrationEvent.test.ts` changes only its import lines, which keeps Stryker's killers of the `drop`
  and `project` arms intact. `DeveloperSignalReporters.test.tsx:49` and the BDD step file import from the package root and do not
  change. The exact list is measured on the scratch clone (D-00a-11) and becomes the commit's path list.
  Rejected: **a commit per importer** (every intermediate state either fails to compile or needs the temporary re-export D-09
  rejects).
- **D-11. The re-export chain and its comments go in the same commit; the barrel names all five at their home.**
  `HydrationEngine.ts:79-82` (the comment and both re-exports, `DecisionEntry`'s included) and `QadiAtoms.ts:38-40` are deleted;
  `index.ts:20` and `:42-43` go, and `:38` becomes one type group `export type { DecisionEntry, HydrationDrop,
  HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";` (ASCII order, one type group
  per module, at `./HydrationEvent.ts`'s path position: AGENTS.md §9, the `named-barrel` rule). The stale comments of review item 9
  are corrected in the same commit (each says the present fact: `HydrationEvent.ts` is part-public and the root names five types
  from it; `SeededDecision.ts` is imported by `HydrationEvent.ts` for `HydrationMismatch`; `check-api-surface.mjs:74-76` names a
  current example of a part-public module, the `@qadi/react` barrel's per-module groups). `spec/overview.md`'s Source cells
  (`:584`, `:596`, `:602`) are edited in the same commit, so no commit of the phase states a wrong home (gate 13 does not read
  Source cells, so a judge, `99-check.mjs sources`, checks the three rows name `HydrationEvent.ts`). Public names and kinds
  unchanged: `node scripts/surface-diff.mjs snapshot` on the base (`99-surface-base.json`, plan 02) and `compare` at the move's
  commit and at the close, no added, removed or kind-changed name.
  Rejected: **the Source cells in the records plan** (a window of commits whose overview names a module that no longer declares
  the names); **leaving `DecisionEntry`'s engine re-export** (one name reachable at two modules, which the same chain cleanup
  exists to end).
- **D-12. `HydrationSeedLookup` moves into `SeededQuestion.ts`, beside `SeedSlot`, in its own commit.** It is `(policy, resource)
  => SeedSlot`; `SeededQuestion.ts` already imports `Policy` and `Resource` and declares `SeedSlot`, and the engine already
  imports `SeedSlot` from it (`HydrationEngine.ts:77`), so the edge exists and no new one forms. The engine imports the type
  (`:588`, `:694`), the header's `{@link HydrationSeedLookup}` (`:13`) points at its new home, and the two test importers are
  retargeted. Rejected homes: **`HydrationEvent.ts`** (`SeededQuestion.ts` imports `HydrationEvent.ts`, so `HydrationEvent.ts`
  naming `SeedSlot` closes a cycle); **`QadiAtoms.ts`**, its one implementer (the engine importing the atom set closes the cycle
  ADR-QD-204's structural `HydrationTarget` removed); **staying in the engine** (it describes a seed slot's lookup, not the codec,
  and the review's finding is that it lives apart from the type it returns). The other intra-package re-exports
  (`QadiProvider.tsx:119`, `:123`, `:127`, `QadiAtoms.ts:42`) are documented public homes INV-QD-427 admits ("the one whose own
  re-export is its documented public home") and are not hydration vocabulary: left, and named in Deferred.
- **D-13a. A base type characterisation of the five shapes, through the package root, before the move.** A new tstyche file
  (default `packages/react/test/HydrationVocabulary.tst.ts`) pins each of the five types' written-out shape with `toBe`, read
  from `../src/index.ts`: `HydrationDrop<A, R>`'s default `R` (`ClientHydrationDropReason`), its three members,
  `HydrationDropReporter<A, R>`, `HydrationMismatch`'s four members, `HydrationMismatchReporter` and `DecisionEntry`. Green on base
  and held byte for byte through the move (a held file, D-00a-10). It adds no negative callable or constructable pin, so
  `NOT_CALLABLE_PIN_BUDGET` does not move. Seen failing: a variant whose moved `HydrationDrop` loses its default reason.
  Rejected: relying on `surface-diff` alone (it sees names and kinds, not a changed generic default or member).

### Area 5: 99a — each feed's pre-build snapshot (FINDS-03)

- **D-13. The `Starting, Off, Starting` pin is C5, held.** `ConfigureFirstRender.characterisation.test.tsx` (unchanged since
  `ac7578f3`) is in the phase's `unchanged` list from plan 03, and is shown failing on a scratch variant before 99a's code: the
  pre-build readout derived from the feed's held input instead of the hook's `options` (C5 reads `Off` between two `Starting`).
  `DiagnosticsFeed.characterisation.test.ts` is held byte for byte too (its tape records status tags and reading identity, never
  the snapshot object, so D-15 leaves it green). Rejected: a second pin of the same sequence (two statements of one regression).
- **D-14. One idle store in `ExternalStore.ts`, adopted because five hand copies of it exist across three feeds and two
  readers.** `idleStore<A>(snapshot: A): ReadableStore<A>` (`subscribe` returns a no-op release, `getSnapshot` returns the one
  value), exported from the module only, not from a barrel, as `sameFields`, `callAll` and `makePairWriter` are. Its readers:
  `DiagnosticsFeed.ts`'s `idle` (`:122-126`, the readout is `{ ...idleStore(snapshot), restart }`), `idleTimelineStatus` (`:153-157`),
  `idleTimeline`'s read half (`:143-144`), the hydration store of D-16 and the session placeholder of D-17. `idleTimeline` keeps
  its `: TimelineStore` annotation (the key-set guarantee, review item 4) and states only the inert writes (`accept`, `clear`,
  `setPaused` change nothing, `resize` answers `false`, `isPaused` answers `false`): those answers are what inert means and cannot
  be derived from the live store. A test of `idleStore` lives in `ExternalStore.test.ts` (one row: the same value on every read,
  a listener never called, the release callable twice).
  Rejected: **no helper** (the five copies are the duplication the finding names); **building the idle timeline from a real
  store** (`makeTimelineStore()` frozen: `accept` still folds into the hidden live timeline and `isPaused` becomes `true`,
  against ADR-QD-047's "inert, so nothing can be fed into a store several components share"); **a mapped "inert" type over
  `TimelineStore`'s keys** (each write's inert answer differs, so it would need a cast or a per-key table that restates the
  same seven members).
- **D-15. Each pre-build snapshot is the built feed's own value, by reference.** One statement per feed:
  - Diagnostics: `diagnosticsOff` and `diagnosticsStarting` are the feed's own two unsampled snapshots. The feed publishes
    `diagnosticsStarting` itself for a `Starting` over the empty reading: the pair writer's `build` (`:179-182`) returns the
    constant for the pair `(diagnosticsStarting.status, noDiagnostics)` and a fresh pair otherwise, so `makePairWriter` stays the
    one statement of when a snapshot is rebuilt and `plan.starting` (`:186`) is unchanged. `idleDiagnostics(options)` keeps its
    one rule ("options present ⇒ `Starting`") and reads the same two constants (`IDLE_OFF`, `IDLE_STARTING` over `idleStore`).
  - Timeline: one default-bound empty timeline, declared once in `TimelineStore.ts` (package-private), is where a store built
    at the default bound starts (`makeTimelineStore` `:59`) and what `idleTimeline` shows; `IDLE_TIMELINE` (`TimelineFeed.ts:134`)
    goes. `READING` stays the one status constant both read. The public `emptyTimeline` is unchanged.
  - Hydration: D-16.
  Rows (default file `packages/devtools/test/model/PreBuildSnapshot.test.ts`, the name the planner's, naming the behaviour):
  green on base, a bare diagnostics feed's snapshot `===` `idleDiagnostics(undefined).getSnapshot()` and a bare timeline feed's
  status snapshot `===` `idleTimelineStatus.getSnapshot()`; RED on base (review item 3), a feed's first snapshot after
  `configure({})` `===` `idleDiagnostics({}).getSnapshot()`, a bare timeline feed's store snapshot `===` `idleTimeline.getSnapshot()`,
  and a bare dock model's hydration snapshot `===` the panel's alone-store snapshot. RED rows run only in their fixing task's
  verify (`_SHARED-CONTEXT.md`).
  Stop condition: if C5, `DiagnosticsFeed.characterisation.test.ts`, `DockModel.characterisation.test.ts` or a
  `QuestionsPanel.*characterisation*` file goes red under the identity change, the identity for that feed is rejected and
  recorded (ADR-QD-212), the RED row is deleted with its reason in `99-ROWS.md`, and the feed keeps only D-14's helper.
  Rejected: **identity for `Off` only** (green already; it leaves the handover the coupling 99-A warns about on the one state
  that moves); **a branch in `plan.starting`** (a second statement beside the pair writer's rule of when a snapshot is rebuilt);
  **`emptyTimeline()` returning a shared constant** (changes a public function's per-call freshness for every host);
  **exporting any placeholder** (ADR-QD-173 D5 keeps them private; `surface.tst.ts:262-270` stays green).
- **D-16. `NO_HYDRATION` moves beside `HydrationView.Unwired()`, and each nullary hydration view is one constant.**
  `HydrationView.ts` declares `UNWIRED` and `PENDING` once (package-private) and `hydrationView`'s two nullary arms return them
  (`:116-117`); it exports the panel-alone store, `idleStore(UNWIRED)` (the name the planner's, e.g. `unwiredHydration`), which
  `QuestionsPanel.tsx:119` reads; `QuestionsPanel.tsx:91-97` goes. The derived store then notifies on a recompute only when the
  view moved, the identity contract `ExternalStore.ts:14-19` states; a base row pins the notification count of one recompute that
  keeps `Unwired` (one notification on base, RED to zero after), so the change is seen and not inferred. `HydrationView.ts`'s
  header rule ("every sentence is built inside a function body") holds: a nullary tagged value carries no sentence.
  Rejected: **`UNWIRED` only** (the other nullary state keeps minting a fresh value per recompute, the same drift one arm over);
  **the store in the panel file** (`src/react` is not measured; the model is, and the constant must be the model's own).
- **D-17. `useSimulationSession`'s placeholder is one constant store.** `noSubscription` and `useSnapshotOf` (`:39-45`) go;
  the hook reads `useStoreSnapshot<SimulationSnapshot | undefined>(session ?? NO_SESSION)` with `NO_SESSION = idleStore(undefined)`
  at module scope (a `ReadableStore<SimulationSnapshot>` is assignable: both members are covariant in the value). No new
  store object per render. `useSimulationSession.test.tsx` holds; one row pins that the first pass returns `undefined` and the
  pass after the session exists returns its snapshot. Rejected: keeping the per-render store (a third hand-written idle form,
  and a `getSnapshot` closure rebuilt every render).

### Area 6: 99d — `StoppedBox`'s copy joins its `FEEDS` table (FINDS-04)

- **D-18. Each feed's row states its prefix, focus target and stop copy; the box takes the notice, the feed and the stop.**
  `FEEDS` stays closed over `StoppedFeed` (`:46`), typed per feed by that feed's own stop: `{ readonly [K in StoppedFeed]:
  StoppedFacts<StopOf[K]> }`, `StopOf` mapping `diagnostics` to `Extract<DiagnosticsStatus, { _tag: "Stopped" }>` and `timeline`
  to `Extract<TimelineStatus, { _tag: "Stopped" }>` (type imports from the model, which imports nothing from `react/`). A row holds
  `hooks`, `focusTarget`, `lead`, `body: (stop) => string` (diagnostics reads `stop.sampled`), `reasonLabel`, `restartLabel` and
  `sampled: (stop) => boolean | undefined` (`undefined` for the timeline, so `data-sampled` renders only when given). The copy
  strings move from `TimelineNotice.tsx:16-20` and `DiagnosticsNotice.tsx:27-33` into the rows; `DiagnosticsNotice.tsx` keeps its
  `Starting` copy (not a stop). `StoppedBoxProps` becomes three props: `notice`, `feed` and `stop` (the reason is `stop.reason`).
  The key (`stoppedKey`), the alert decided at mount and the record at commit are unchanged (ADR-QD-197, ADR-QD-201). The header
  (`:5-7`) states the present fact: one row per stopped feed states its test-id prefix, focus target and copy; the notice hands
  its stop and the dock's notice props; the box owns everything else. A third feed is TS2741 for its copy too. No `as`: the
  indexed access over a mapped type with a generic key is prototyped with emit first (D-00a-8); if it needs a cast, the
  fallback is one accessor per feed (`diagnosticsFacts`, `timelineFacts`) over the same closed table, never `as`.
  `Simulator.broke.test.tsx:28-39` renders the box with a real `TimelineStatus.Stopped` and the row's copy; its golden of the
  reason block's style is held.
  Rejected: **the notices hand one `copy` object** (keeps the box's two callers owning half its facts, the split the finding
  names); **the copy in each notice file, read by `FEEDS`** (`StoppedBox.tsx` importing the notices that import it is a cycle);
  **a copy module of its own** (a file made only to hold strings the box alone reads); **the copy in `theme.ts`** (style, not
  copy, FEATURES' anti-feature); **a `key` passed from a notice** (ADR-QD-201: the box keys itself).
- **D-21. A base characterisation of both notices, whole, before the move.** A new file (default
  `packages/devtools/test/react/StopNotices.characterisation.test.tsx`) renders each notice in every status (diagnostics `Off`,
  `Starting`, `Live`, `Stopped` sampled and unsampled, each with an empty and a non-empty reason; timeline `Reading`, `Stopped`
  with an empty and a non-empty reason) and pins, as literals: every element's tag, `data-testid`, `role`, `aria-label`,
  `tabindex`, `data-announce`, `data-sampled` and text; the restart's focus target after a click, read as the focused element's
  attribute; and that a second render of the same stop announces nothing. Styles are not pinned (they are not copy and the move
  does not touch them; `Simulator.broke.test.tsx` already pins the reason block's style). Green on base, held byte for byte
  through the move. Seen failing: a swapped restart label, a diagnostics body that ignores `sampled`, a swapped focus target.
  Rejected: **an `outerHTML` literal** (pins theme values the move does not touch, so a theme change would fail a copy test).
- **D-22. The backstop is the devtools React suite, not `pnpm test:bdd`** (review item 1). The ten files that read the ids, plus
  D-21's file, run green at every 99d commit; `TimelineNotice.test.tsx` and `useStopNotice.test.tsx` change only where they render
  `StoppedBox` with props, each such change a ledger row. The spec's BEH-QD-776/777 strings (`28-devtools-screens.md:1770-1777`)
  are checked against the rows' copy by `99-check.mjs copy`.

### Area 7: 99e — the fixture judgements ask with the members they read (carried from Phase 98)

- **D-19. Each ask, `leafName` and `signatureOutcomeOf` take `Pick` of the members they read; the guarded read is that value,
  with no copy and no `_tag`.** `askedActed`'s parameter becomes `Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" |
  "scope">`, `signatureAsks.HasSignature`'s `Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">`, the two descriptions'
  `ScopedName<…>` take the same `Pick`, and `signatureOutcomeOf` (`SignatureMatch.ts:43-44`) takes `Pick<Extract<LeafPolicy, {
  readonly _tag: "HasSignature" }>, "meaning" | "signerRole">` (the built-in, so the file imports nothing new and
  `[signature-row-leaf]` holds). The judgements then pass `members` itself where they built `read` (`DecisionHistory.ts:457`,
  `SignatureHistory.ts:492` go). A full leaf is still accepted everywhere it was (`readLeaf`'s `d.asks[leaf._tag](leaf, …)`,
  `LEAF_VERDICTS.HasSignature`, `readScoped`'s `ScopedName<ScopedLeafOf<K>>`): a function over fewer members is assignable where
  one over the whole leaf is asked for. The public `LeafRequests` is unchanged. The closed form is the point: a member an ask
  starts reading that the judgement did not guard is a compile error at the guarded read, which `Omit` would not give.
  Rejected: **`Omit<…, "_tag">`** (open: it keeps the optional `fields`, so an ask that began reading `fields` would read
  `undefined` off the guarded value and compile); **`{ ...members, _tag: leaf._tag }`** (reads the tag unguarded, so a throwing
  `_tag` getter escapes the never-throw rule, BEH-QD-410, INV-QD-442); **a `const TAG = "HasActed"`** (the literal and its mutant
  stay); **widening `LeafRequests`' public parameter** (changes the constraint of every port's `asks` for one fixture's sake);
  **`Struct.pick` from `effect/Struct`** (checked: it reads the leaf's members directly, unguarded; `Result.all` over `readGuarded`
  is already the Effect-native guarded read); **naming the survivors in `EQUIVALENT`** (the orchestrator's D-01: they disappear).
- **D-20. A RED type pin first, the gate-14 probe with the change.** `test(99-NN): pin the members each fixture judgement asks
  with` adds `toBe` pins (no negative callable pin, so no budget moves) in a core type test (default `DecisionHistory.tst.ts`
  and `SignatureHistory.tst.ts`, or one new file named for the behaviour) that each ask's, `leafName`'s and `signatureOutcomeOf`'s
  first parameter is the written-out `Pick`: RED on base. The refactor turns them green and holds every runtime row
  (`ActedLeafEvent.test.ts`, `MissingResourceName.test.ts`, `DecisionHistory.test.ts`, `SignatureHistory.test.ts`,
  `LeafRowAgreement.test.ts`, held). `scripts/check-package-install.mjs`'s consumer compiles a call of
  `decisionHistoryPort.asks.HasActed` and `signatureHistoryPort.asks.HasSignature` with a members-only value (WX-03). Seen failing:
  the guarded read dropping `scope` (TS error at the ask), an ask reading `leaf.fields` (TS error against the `Pick`).

### Area 8: Records (FINDS-05, WX-02, WX-03)

- **D-23. ADR-QD-212** (new, `spec/decisions/212-<slug>.md`, Rev 1.0, the slug the planner's, naming what is stated once). It
  records the five resolutions and their rejected options (D-02, D-09..D-12, D-14..D-17, D-18, D-19), the scope addition of 99e,
  and any identity rejected under D-15's stop condition. **Amended, each with a dated note and its `index.yaml` status line:**
  ADR-QD-184 (decision 1's "and when the entry point resolves it" `:42-43`, decision 6 `:69-71`, and the Consequences' admission
  `:115-119`: the table states where, how often and the option; each entry point's moment is pinned by a behaviour row per pair),
  ADR-QD-173 (decision 5 `:60-61`: the placeholders stay private, and each is the built feed's own value by reference),
  ADR-QD-201 (the box looks its copy up by its feed; alert at mount and record at commit kept). ADR-QD-197 is kept and named, not
  amended. CCR-QD-491 in `spec/README.md`; ARCH-146 closes in `traceability.md`.
- **D-24. BEH and INV.** BEH-QD-831 (each entry point resolves its reporter at its own moment, one row per signal and entry
  point; the table states no moment), BEH-QD-832 (the hydration vocabulary, the four reporter types and `DecisionEntry`, is
  declared in `HydrationEvent.ts` and the root names it there; the seed lookup sits with the seed slot), BEH-QD-833 (a devtools
  feed's pre-build readout is the built feed's own snapshot, by reference), BEH-QD-834 (a stopped feed's box takes its copy, test
  ids and focus target from its feed's row), BEH-QD-835 (a fixture judgement asks its port with exactly the leaf members it read
  guarded). INV-QD-443 (a pre-build snapshot is never a second equal value: the feed and its idle readout share one constant),
  INV-QD-444 (the hydration vocabulary flows one way: `DeveloperSignals.ts` imports `HydrationEvent.ts` and never the reverse, and
  each of its names is declared once). **Amended in place, dated:** BEH-QD-695 (`19-hydration.md:1227`: its title and requirement
  stop saying "when its row says"), INV-QD-387 (`invariants.md:4563`: its statement drops "when each entry point resolves the
  reporter it was handed", its Enforcement names D-08's rows). Any number the phase does not use is named "Unused" in the CCR row.
  Each record names its deciding declaration in its own field (D-00a-2).
- **D-25. Changesets: three patches, each "No export changes."** `.changeset/react-hydration-vocabulary-in-its-module.md`
  (`"@qadi/react": patch`: the four hydration types are declared in `HydrationEvent.ts` and the root names them there; the
  developer-signal table states no resolution moment; no name or kind changes), `.changeset/devtools-pre-build-snapshot-stated-once.md`
  (`"@qadi/devtools": patch`: a feed's pre-build readout is its own snapshot by reference, and the stop box takes its copy from its
  feed's row; no export changes), `.changeset/core-fixture-judgement-asks-read-members.md` (`"@qadi/core": patch`: the acted and
  signature asks accept the members they read; no export changes). Names the planner's, in the house's `<package>-<what>.md`
  form; precedent `audit-named-barrel.md`. No upgrade-guide entry (nothing Breaking). `spec/overview.md`: Source cells only (D-11);
  surface unchanged.

### Area 9: Measures, judges and the commit order (WX-01, WX-05, WX-06)

- **D-26. Mutation, three configs, base and close.** `99-mutation.mjs` spreads each config (never edited) and overrides `mutate`,
  `ignoreStatic` and the report path, in two groups each (`normal`, `ignoreStatic: true`; `static`, `false`, because
  module-scope values move in the measured files: the idle constants, `READING`, the shared empty timeline, `UNWIRED`/
  `PENDING`, the descriptions' asks). Measured touched files: `stryker.react.mjs` `HydrationEvent.ts`, `HydrationEngine.ts`;
  `stryker.devtools.mjs` `DiagnosticsFeed.ts`, `TimelineFeed.ts`, `TimelineStore.ts`, `ExternalStore.ts`, `HydrationView.ts`;
  `stryker.config.mjs` `DecisionHistory.ts`, `SignatureHistory.ts`, `SignatureMatch.ts`. The base covers every one, so no second
  base is needed. Close rules carried from 96-98: no file's score falls; a fall only from deleted killed mutants passes; a new open
  mutant never passes; every normal-group Ignored mutant on a changed line is Killed in `static`, or closed by D-00b-15's
  `RuntimeError` rule, or named. **99e's close must show the two `_tag` survivors gone**: neither `DecisionHistory.ts`'s nor
  `SignatureHistory.ts`'s record holds a Survived StringLiteral on a line that builds a leaf copy, and both files' scores are at
  least Phase 98's re-taken figures without the two (86/86, 132/132; 123/124, 158/159). `HydrationEngine.ts` and
  `HydrationEvent.ts` gain or lose no mutant from type-only moves; the close shows their records equal the base. `RENAMED` is
  empty (no file renames).
- **D-27. Unmeasured files, listed and proven by scratch variants.** React: `DeveloperSignals.ts`, `SeededQuestion.ts`,
  `QadiAtoms.ts`, `SeededDecision.ts` (comment only), `index.ts`. Devtools: `react/StoppedBox.tsx`, `react/TimelineNotice.tsx`,
  `react/DiagnosticsNotice.tsx`, `react/QuestionsPanel.tsx`, `react/useSimulationSession.ts`, and `react/useDiagnostics.ts`,
  `react/useTimeline.ts` if touched. Scripts: `check-api-surface.mjs` (comment), `check-package-install.mjs` (the probe). Each
  behaviour line among them has a scratch variant that fails a named test: D-03, D-08, D-17, D-21 list theirs.
- **D-28. The earlier-phase re-verification.** `99-earlier-checks.mjs` is 98's, adapted to Phases 85 to 98, with a prediction row
  per claim this phase moves, each keyed on its exact commit subject and measured on the landed commits (D-00b-17): Phase 93
  (`HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`: import lines and the chain's deletion; `HYDRATION_SEAM_BUDGET`
  unchanged), Phase 95 (`DiagnosticsFeed.ts`, `TimelineFeed.ts`, `ExternalStore.ts`: the idle readouts and the pair writer's
  `build`), Phase 96 (`GateWriter.ts`'s resolution comment if touched; its judges read `DeveloperSignals.ts`), Phase 97
  (`SignatureMatch.ts`'s parameter, `SignatureHistory.ts`; `[signature-row-leaf]` holds; `LeafRowAgreement.test.ts` held) and
  Phase 98 (`DecisionHistory.ts`, `SignatureHistory.ts`: the two copy lines and the narrowed types; INV-QD-441/442 hold). The
  last plan runs it and records each earlier phase as re-verified or as a named, explained delta.
- **D-29. `99-check.mjs`**, ported from 98's with its `--self-test`, modes: `base`, `commit`, `unchanged`, `trailers`, `stray`,
  `scratch`, `scratch-clean`, `variant`, `seen-failing` (over the react, devtools and core projects, vitest and tstyche),
  `evidence`, `circular`, `proof`, `scan-ids`, `scan-forbidden`, `net-held`, `rows`, `records`, `close`, and new: `timing` (D-08),
  `vocabulary` (each of the five names declared once, in `HydrationEvent.ts`; no `./DeveloperSignals.ts` import in it; no
  re-export of them outside `index.ts`; the barrel's one group), `sources` (D-11's three overview rows), `identity` (D-15's rows
  exist and are green at the close), `copy` (D-18's shape: three props, `FEEDS` closed, no stop copy string left in either notice,
  BEH-QD-776/777's strings equal the rows'), `members` (D-19: no leaf copy built with a `_tag` literal in the two judgements,
  and the asks typed by `Pick`), `budgets` (`MODULE_STATE_BUDGET`, `HYDRATION_SEAM_BUDGET`, `DECISION_READ_BUDGET`,
  `NOT_CALLABLE_PIN_BUDGET` and the `no-ambient-console` exempt list equal their base), `surface` (`surface-diff compare` equals
  the base) and `revert` (D-00c). Structural modes read through TypeScript's parse (D-00a-4).
- **D-30. The commit table** (`<D>` the phase directory; "code" touches `packages/`; the planner may merge plans but keeps
  subjects and order):

| Plan | Subject | Paths | |
| ---- | ------- | ----- | - |
| 01 | `docs(99-01): record the mutation base` | `<D>99-mutation.mjs`, `<D>99-mutation-base.json` | required |
| 02 | `docs(99-02): record the coverage base` | `<D>99-coverage-base.json` | required |
| 02 | `docs(99-02): record the surface base` | `<D>99-surface-base.json` | required |
| 03 | `chore(99-03): add the phase check's shared modes` | `<D>99-check.mjs`, `<D>99-RED-EVIDENCE.md` | required |
| 04 | `chore(99-04): add the phase check's timing, vocabulary, sources, identity, copy, members, budgets, surface and revert modes` | `<D>99-check.mjs` | required |
| 05 | `docs(99-05): record the base titles of the edited test files` | `<D>99-ROWS.md` (+ `<D>99-check.mjs` on a title-reader defect) | required |
| 05 | `docs(99-05): record the phase check's modes seen failing` | `<D>99-RED-EVIDENCE.md` | required |
| 06 | `chore(99-06): add the earlier-phase checks` | `<D>99-earlier-checks.mjs` | required |
| 06 | `chore(99-06): correct the earlier-phase ledger the rehearsal falsified` | `<D>99-earlier-checks.mjs` | optional |
| 06 | `docs(99-06): record the earlier-phase checks seen failing` | `<D>99-RED-EVIDENCE.md` | required |
| 07 | `test(99-07): pin when each entry point resolves its reporter` | `packages/react/test/DeveloperSignalReporters.test.tsx`, `<D>99-ROWS.md` | required, code |
| 07 | `refactor(99-07): delete the developer-signal table's unread resolution column` | `packages/react/src/DeveloperSignals.ts`, `packages/react/test/DeveloperSignals.test.ts`, the resolution sites' comments, `<D>99-ROWS.md` | required, code |
| 07 | `docs(99-07): record the signal table's proof` | `<D>99-COMMITS.md`, `<D>99-RED-EVIDENCE.md` | required |
| 08 | `test(99-08): pin the hydration vocabulary's shapes at the package root` | `packages/react/test/HydrationVocabulary.tst.ts`, `<D>99-ROWS.md` | required, code |
| 08 | `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` | react src of D-09..D-11, the tests of D-10, `scripts/check-api-surface.mjs`, `spec/overview.md`, `<D>99-ROWS.md` | required, code |
| 08 | `refactor(99-08): declare the seed lookup beside the seed slot` | `packages/react/src/{SeededQuestion,HydrationEngine}.ts`, its two test importers | required, code |
| 08 | `docs(99-08): record the hydration vocabulary's proof` | `<D>99-COMMITS.md`, `<D>99-RED-EVIDENCE.md` | required |
| 09 | `test(99-09): pin each pre-build snapshot against the built feed's own` | `packages/devtools/test/model/PreBuildSnapshot.test.ts`, the D-16/D-17 rows, `<D>99-ROWS.md` | required, code |
| 09 | `refactor(99-09): build every pre-build store with one idle store` | `packages/devtools/src/model/{ExternalStore,DiagnosticsFeed,TimelineFeed,HydrationView}.ts`, `packages/devtools/src/react/{QuestionsPanel.tsx,useSimulationSession.ts}`, `ExternalStore.test.ts`, `<D>99-ROWS.md` | required, code |
| 09 | `fix(99-09): a pre-build snapshot is the built feed's own value` | `packages/devtools/src/model/{DiagnosticsFeed,TimelineFeed,TimelineStore,HydrationView}.ts`, `<D>99-ROWS.md` | required, code |
| 09 | `docs(99-09): record the pre-build snapshots' proof` | `<D>99-COMMITS.md`, `<D>99-RED-EVIDENCE.md` | required |
| 10 | `test(99-10): pin every string, test id, focus target and role of both stop notices` | `packages/devtools/test/react/StopNotices.characterisation.test.tsx`, `<D>99-ROWS.md` | required, code |
| 10 | `refactor(99-10): state each stopped feed's copy in its row of the box's table` | `packages/devtools/src/react/{StoppedBox,TimelineNotice,DiagnosticsNotice}.tsx`, the tests that render the box, `<D>99-ROWS.md` | required, code |
| 10 | `docs(99-10): record the stop box's proof` | `<D>99-COMMITS.md`, `<D>99-RED-EVIDENCE.md` | required |
| 11 | `test(99-11): pin the members each fixture judgement asks with` | the core type test(s) of D-20, `<D>99-ROWS.md` | required, code |
| 11 | `refactor(99-11): ask each port with the leaf members the judgement read` | `packages/core/src/{DecisionHistory,SignatureHistory,SignatureMatch}.ts`, `scripts/check-package-install.mjs`, `<D>99-ROWS.md` | required, code |
| 11 | `docs(99-11): record the judgements' proof` | `<D>99-COMMITS.md`, `<D>99-RED-EVIDENCE.md` | required |
| 12 | `chore(99-12): add the react, devtools and core changesets` | the three changesets | required |
| 13 | `docs(99-13): record the small-finds decision` | `spec/decisions/212-*.md`, `index.yaml`, `spec/README.md`, `spec/traceability.md` | required |
| 13 | `docs(99-13): note the decisions the phase amends` | `spec/decisions/{184,173,201}-*.md`, `index.yaml`, `spec/README.md` | required |
| 13 | `docs(99-13): state the small finds' behaviours and invariants` | `spec/behaviors/{19-hydration,09-react,28-devtools-screens,06-services}.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md` | required |
| 14 | `chore(99-14): correct the phase judges before the mutation close` | at least one of `<D>99-check.mjs`, `<D>99-earlier-checks.mjs`, `<D>99-mutation.mjs`, `<D>99-01-PLAN.md` | optional |
| 14 | `test(99-14): kill the open mutants of the touched files` | `<D>99-RED-EVIDENCE.md` plus test paths | optional, code |
| 14 | `docs(99-14): record the mutation close` | `<D>99-mutation-close.json` (+ `<D>99-mutation.mjs` only when `EQUIVALENT` changes) | required |
| 15 | `docs(99-15): record the coverage close` | `<D>99-coverage-close.json` | required |
| 15 | `docs(99-15): record the earlier phases re-verified` | `<D>99-EARLIER.md` | required |
| 15 | `chore(99-15): reconcile the earlier-phase ledger with the landed commits` | `<D>99-earlier-checks.mjs` | optional |
| 15 | `docs(99-15): record the review fixes' madge verdicts` | `<D>99-RED-EVIDENCE.md` | optional |
| 15 | `docs(99-15): record the measures re-taken after the review` | `<D>99-REVIEW-MEASURES.md` | optional |
| 15 | `chore(99-15): correct a phase judge after the review` | at least one of `99-check.mjs`, `99-earlier-checks.mjs`, `99-mutation.mjs`, `99-01-PLAN.md` | optional |

  Why each sub-plan is test, then code, then proof: the test is the characterisation on the base (WX-06), the code commit is
  the sub-plan's revert unit, and the proof records the code commits' own-sha madge lines and the seen-failing blocks. 99a's two
  code commits are a refactor (D-14, D-17: no behaviour change, every green row held) then a fix (D-15, D-16: the RED rows turn
  green), so each half is provable alone. 99b's vocabulary move is one commit because every split either fails to compile or needs
  a re-export D-09 forbids; the seed lookup is a second because it moves nothing the first needs.
- **D-31. Per-commit proof and the close.** `pnpm circular < /dev/null` from a clone of each code commit's own sha, the verdict in
  `99-RED-EVIDENCE.md` against the base count (re-read at plan 01). Coverage (`99-coverage-base.json`/`-close.json`,
  path-filtered, never `--project`): core >= 95, react and devtools >= 90, each touched file's covered/total compared with its
  base by cross-multiplication. Mutation runs only through `99-mutation.mjs`, never a full `pnpm mutation`. `pnpm check:pr <
  /dev/null` green at the close (WX-01). No bench run: no touched path is benchmark-gated (`scopedCall` and the port reads are
  untouched; 99e's change is type-only at runtime, the guarded read's value passed where its copy was).

### Claude's Discretion

- The identifiers `idleStore`, the shared empty timeline's name, the hydration alone-store's name, `NO_SESSION`, `StoppedFacts`,
  `StopOf`, and the test file names, within the meanings above and never an id.
- The exact titles of D-08's four rows and D-15's identity rows, each naming the behaviour.
- The exact prose of ADR-QD-212, BEH-QD-831..835 and INV-QD-443..444, within D-00a-2's field rule, and which behaviors file
  holds each (`09-react.md` or `19-hydration.md` for 831/832, `28-devtools-screens.md` for 833/834, `06-services.md` for 835).
- Whether D-20's pins live in the two port type tests or one new file.
- The plan boundaries of D-30, keeping its subjects and order.
</decisions>

<canonical_refs>
## Canonical References

### Scope and requirements
- `.planning/ROADMAP.md` "### Phase 99" (`:1036`); `.planning/REQUIREMENTS.md` FINDS-01..05 (`:68-72`), WX-01..07 (`:76-82`);
  `.planning/phases/_WAVE17-CONTEXT.md` (D3, D6, the Phase 99 block `:143-156`); `.planning/phases/_SHARED-CONTEXT.md`.
- `.planning/research/SUMMARY.md` (`:483-526`, disagreements 10-12 and 14-15 `:570-575`, corrections 17-18 `:608-609`),
  `FEATURES.md` (`:508-581`), `PITFALLS.md` (99-A `:234`, 99-B `:240`, 99-C `:246`, 99-D `:252`, X-8 `:108`), `ARCHITECTURE.md`
  (`:272-292`, experiment 8 `:34`).
- Phase 98's carried find: `.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-REVIEW-MEASURES.md` (`:54-78`) and
  `98-REVIEW-DISPOSITION.md` (`:160-208`); its tooling: `98-check.mjs` (header), `98-earlier-checks.mjs`, `98-mutation.mjs`,
  `98-01-PLAN.md` (commit table `:200-235`), `98-18-SUMMARY.md` (the `RuntimeError` rule).
- The ledger precedent: `.planning/milestones/v1.11-phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-earlier-checks.mjs`.

### Spec
- `spec/decisions/184-*.md` (decision 1 `:37-44`, decision 6 `:69-71`, Consequences `:115-124`), `173-*.md` (decision 5 `:60-61`),
  `201-*.md` (decisions 1-3), `197-*.md`, `192-*.md` (the `Starting, Off, Starting` record `:36-38`, `:152-157`), `047-*.md`
  (`:443-446`, the inert placeholder), `099-*.md`, `204-*.md`, `037-*.md`, `041-*.md`, `189-*.md`, `211-*.md`.
- `spec/behaviors/19-hydration.md` (BEH-QD-695 `:1227`), `09-react.md` (BEH-QD-795), `28-devtools-screens.md` (BEH-QD-776/777
  `:1770-1777`, BEH-QD-509, 510); `spec/invariants.md` (INV-QD-387 `:4563`, 388, 421, 422, 427 `:5127`, 428, 442 `:5307`);
  `spec/overview.md` (`:584`, `:596`, `:602`).
- `AGENTS.md` §6 (`MODULE_STATE_BUDGET` `:630`, `no-ambient-console`), §9, §13 (`HYDRATION_SEAM_BUDGET` `:904-906`,
  `DECISION_READ_BUDGET`), §15.

### Code
- React: `packages/react/src/{DeveloperSignals,HydrationEvent,HydrationEngine,SeededQuestion,SeededDecision,QadiAtoms,GateWriter,
  QadiProvider}.ts(x)`, `index.ts`; tests `DeveloperSignals.test.ts`, `DeveloperSignals.tst.ts`, `DeveloperSignalReporters.test.tsx`,
  `HydrationEvent.test.ts` and the importers of review item 6.
- Devtools: `packages/devtools/src/model/{DiagnosticsFeed,TimelineFeed,TimelineStore,ExternalStore,HydrationView,StopLedger}.ts`,
  `src/react/{StoppedBox,TimelineNotice,DiagnosticsNotice,QuestionsPanel}.tsx`, `src/react/{useSimulationSession,useDiagnostics,
  useTimeline,useConfigured,useStopNotice}.ts`; tests `surface.tst.ts`, `model/DiagnosticsFeed{,.characterisation}.test.ts`,
  `model/TimelineFeed.test.ts`, `model/DockModel.test.ts`, `react/ConfigureFirstRender.characterisation.test.tsx`,
  `react/Simulator.broke.test.tsx` and the ten of review item 1.
- Core: `packages/core/src/{DecisionHistory,SignatureHistory,SignatureMatch,ScopedLeaf,PortDescription,PortAccess,LeafNeeds}.ts`.
- `stryker.react.mjs`, `stryker.devtools.mjs`, `stryker.config.mjs`; `scripts/surface-diff.mjs`, `scripts/check-house-style.mjs`
  (`:449`, `:670`, `:760`, `:885`, `:2631`), `scripts/check-api-surface.mjs` (`:74-76`), `scripts/check-package-install.mjs`.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ReadableStore`, `makeExternalStore`, `makePairWriter`, `sameFields`, `callAll` (`ExternalStore.ts`): `idleStore` joins them,
  module-exported only.
- `readGuarded` and `Result.all` (`PortKey.ts:229`, the judgements): the guarded read whose value becomes the ask's input.
- `inEnvironment`, `said`, `registerTwice` (`test/support/environment.ts`, `DeveloperSignalReporters.test.tsx:156`): D-08's rows.
- `surface-diff.mjs snapshot`/`compare`; Phase 98's judges and the `91`/`98` earlier-check ledgers.

### Established Patterns
- A store's snapshot keeps its reference until something changed (`ExternalStore.ts:14-19`); a nullary state is one constant
  (`diagnosticsOff`, `READING`).
- A part-public module is named per group in the barrel, at the module that declares the name (AGENTS.md §9, INV-QD-427).
- A table closed over a union states every per-member fact, so a new member is TS2741 (`FEEDS`, `SIGNALS`, `LEAF_VERDICTS`).
- A function's parameter states only what it reads, so a full value is accepted where fewer members are asked for.

### Integration Points
- 99b's move sits on Phase 93's `HydrationEvent.ts` and keeps `HYDRATION_SEAM_BUDGET`'s counted lines untouched.
- 99a's feeds are Phase 95's configure-prologue feeds; the prologue, `held` and `same` are untouched.
- 99e sits on Phase 98's slice and Phase 97's `SignatureMatch.ts`; `readLeaf`, `readScoped` and `requireResourceId` are untouched.
</code_context>

<specifics>
## Specific Ideas

- **Facts that contradict or sharpen the roadmap and the fixed decisions:** the nine review items above.
- `HydrationEvent.ts` header's "Deliberately out of the barrel" is replaced by the present fact: the root names its five
  vocabulary types, and its emitters and event unions stay package-private (ADR-QD-099).
- `DeveloperSignals.ts`' header (`:15-25`) and `SIGNALS`' doc keep `where`, `how often` and `the option`; the moment of
  resolution is said at each entry point, in one line beside its `reporterFor` call.
- Shipped docs state the present fact ("the box takes its copy from its feed's row"), never history (D-00a-7).
- Map from the orchestrator's fixed decisions to this file's numbers: its D-01 is D-01; its D-02 (99c) is D-02, D-03, D-04
  and D-08; its D-03 (99b) is D-09 to D-13a; its D-04 (99a) is D-13 to D-17; its D-05 (99d) is D-18, D-21, D-22; 99e's form
  (its D-01's last sentence) is D-19, D-20; its D-06 (records) is D-23 to D-25; its D-07 (process) is D-26 to D-31 and D-00c.
  The numbers D-05 to D-07 are not used here, so no D-number names two decisions.
- Decision count: 37 (D-00, D-00a, D-00b, D-00c, D-01 to D-04, D-08 to D-31, with D-13a) in 10 groups (the carried-rules block
  plus Areas 1-9). The nine "Orchestrator review needed" items are findings, not decisions.
</specifics>

<deferred>
## Deferred Ideas

- The other intra-package re-exports of `@qadi/react` (`InitialValues` through `QadiProvider.tsx:119`, `MissingQadiProviderError`
  `:123`, `ProviderSignal`/`ProviderSignalReporter` `:127`, `AskedQuestion` through `QadiAtoms.ts:42`): documented public homes
  INV-QD-427 admits, not hydration vocabulary. A later wave may name each at its declaring module.
- Pinning the stop notices' styles: `Simulator.broke.test.tsx` holds the reason block's; a full style golden would pin the theme.
- A `Pending`/`Unwired` constant for other tagged views in `src/model/` (`PortCards`, `Remedies`): not part of a pre-build
  snapshot; reopen only where a view feeds an identity contract.
- A gate rule refusing a `_tag` literal in a guarded leaf copy anywhere in core: D-19 removes the only two; `[signature-row-leaf]`
  and the judges' own `members` mode hold this phase's files.
</deferred>
