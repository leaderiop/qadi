# Phase 99: the earlier phases re-verified

This file records the checks of Phases 85 to 98, re-run at HEAD on the commits this phase landed. Each run is compared with its ledger row in
`99-earlier-checks.mjs`, measured at phase_base `90292c45`, after the moves of every landed table commit are applied. A run whose row
no move touches must read as it did at phase_base. A moved run must read as the commits that moved it left it. Every move is keyed on the
exact subject of the commit that makes it.

- **Measured on:** HEAD `256dab1f` (`chore(99-15): reconcile the earlier-phase ledger with the landed commits`), the main tree, clean.
- **Command:** `node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs < /dev/null`
- **Result:** exit 0, `earlier-checks: 156 runs, all match their rows`

How the reconcile was made (`chore(99-15): reconcile the earlier-phase ledger with the landed commits`, `256dab1f`):

- **Before the reconcile, at `f25738f2`:** the same command exited 1 with 236 differences, in eight runs. That is the same set
  `--measure 4173268a` printed, since the commits after it touch only this phase's directory. The differences are 15 from the code
  commits of plans 07 to 11, recorded in their `- earlier:` lines below, and the rest from plan 13's three records commits.
- **Each landed table commit was measured on a clone of itself** with `--measure <sha>`. Plans 07 to 09 and 13 had already done this
  for their commits. The reconcile measured the rest: `4c219251`, `fe2938b0`, `7af98239`, `fa4f4053` and `a5e8c876`. Each
  difference was then read against the commit that first shows it.
- **No difference is a regression of an earlier phase's claim.** Each comes from an earlier judge reading a file or a record that this
  phase changes on purpose, as if the change were its own phase's. Examples are a held test file this phase edits under its own rows
  ledger, a spec document that plan 13 bumps, an id this phase reserves, and the three changesets plan 12 adds. Nothing that an earlier phase
  claimed about the product went false. The runs that hold those claims are unmoved, as each section below names.
- **Two predictions were corrected in their computation.**
  - The predicted rows of `91-pinned-check.mjs` were applied to `91-pinned-check.mjs --all-applied` too. It reads the same held
    files with every step applied, and the landed commits moved both runs alike.
  - `87-pinned-check.mjs` gained `Simulator.broke.test.tsx`, held against the commit that added it, under the stop-copy commit.
- **The moves no row predicted were added after the predicted rows, keyed on the commit that makes them** (`reconciled`):
  - `98-check.mjs rows --close`, under each code commit that edits or adds a test file. The run's stderr is cut at 65,536 bytes, so
    a later commit's lines push earlier lines out, and those are that commit's drops.
  - `97-check.mjs records --close`'s `pnpm spec:verify:strict` line, added by `8b52d1ee` and dropped by `a59446e2`.
  - Every records run (`93-`, `94-`, `96-check.mjs records`, `97-`, `98-check.mjs records --close`), under the three records commits.
  - A line number is `<n>` and a ten-digit hash is `<sha>`, as the ledger writes them.
  - No expectation was widened: no `<text>` was added, no row was dropped and no run was taken out.
- **The keys were checked against every measured commit.** With the moves of the commits up to each one applied, the ledger matches
  the rows measured on each of the 16 landed commits from `a2fe6078` to `4173268a`, with no difference. `--self-test` passes (`self-test: 38 passed`).
- **Each new key was seen failing.** On a scratch clone of the reconcile commit, the planted script took out one key's moves and
  exited 1, naming the rows those moves set. On the same commit unplanted, the run exits 0. The plants are listed under "The new keys
  seen failing".

## The new keys seen failing

Each plant was made on its own `99-check.mjs scratch plant-<name> --clone 256dab1f` clone. `unplant.mjs`, a scratch script outside the repository, took the moves out of the clone's `99-earlier-checks.mjs`. The run was `QD99_MAIN_TREE=<main tree> node <clone>/.planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs < /dev/null`, from the clone, and each clone was removed afterwards. Unplanted, the same commit exits 0 (above).

| Plant | Taken out | Exit | Differences | First difference |
| --- | --- | --- | --- | --- |
| memberPins | the moves keyed on `test(99-11): pin the members each fixture judgement asks with` | 1 | 16: `98-check.mjs rows --close` 16 | 98-check.mjs rows --close: missing reason ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md lists 0 of the 1 copies of the title HydrationVocabulary.tst.… |
| decision | the moves keyed on `docs(99-13): record the small-finds decision` | 1 | 46: `93-check.mjs records` 4, `94-check.mjs records` 6, `96-check.mjs records` 12, `97-check.mjs records --close` 14, `98-check.mjs records --close` 10 | 93-check.mjs records: missing reason "spec/README.md gained 6 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420, 1.419"… |
| amendedNotes | the moves keyed on `docs(99-13): note the decisions the phase amends` | 1 | 15: `94-check.mjs records` 3, `96-check.mjs records` 3, `97-check.mjs records --close` 6, `98-check.mjs records --close` 3 | 94-check.mjs records: unexpected reason "spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md:63 opens a dated note that is not exactly its record shape: > … |
| records | the moves keyed on `docs(99-13): state the small finds' behaviours and invariants` | 1 | 162: `93-check.mjs records` 21, `94-check.mjs records` 30, `96-check.mjs records` 34, `97-check.mjs records --close` 48, `98-check.mjs records --close` 29 | 93-check.mjs records: missing reason "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25"… |
| computations | the two corrected computations: `91-pinned-check.mjs --all-applied` taken out of the 91 rows, and the 87 stop-copy row | 1 | 13: `87-pinned-check.mjs` 1, `91-pinned-check.mjs --all-applied` 12 | 87-pinned-check.mjs: unexpected reason "packages/devtools/test/react/Simulator.broke.test.tsx: differs from the commit that added it at line 25"… |
| code | every reconciled row keyed on a code or changeset commit of plans 07 to 12 (the `98-check.mjs rows --close` rows; the `97-check.mjs records --close` spec:verify line it also takes out is added and dropped again before HEAD, so it nets to nothing there) | 1 | 343: `98-check.mjs rows --close` 343 | 98-check.mjs rows --close: unexpected reason ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md has 0 rows for the base title of ExternalStore.test.ts: ma… |

## The landed commits' records

Each `- earlier:` line of `99-RED-EVIDENCE.md`, as plans 07 to 11 recorded it on the landed commit:

> earlier: test(99-07): pin when each entry point resolves its reporter a2fe6078c05abf18cacac8bedfb28d30275bd4aa differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignalReporters.test.tsx: changed by a2fe6078c0 \"test(99-07): pin when each entry point resolves its reporter\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)"; 98-check.mjs rows --close exits 1, not 0: ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md has 0 rows for the base title of DeveloperSignalReporters.test.tsx: makeQadiAtoms: onHydrationMismatch and onGateIdCollision" (carried to the reconcile, not fixed here)
>
> earlier: refactor(99-07): delete the developer-signal table's unread resolution column 1a099dcbd263bcad3c732452ee20d6f85c45c48e differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignals.test.ts: differs from its base text at line 3", beside the test commit's two differences, which it carries (the 91 reason for DeveloperSignalReporters.test.tsx and 98-check.mjs rows --close at exit 1) (carried to the reconcile, not fixed here)
>
> earlier: test(99-08): pin the hydration vocabulary's shapes at the package root a572f58d01f099b1a4e4a37758ea9afa85da66af adds no difference: it carries the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), and the predicted move of 96-check.mjs comments (89 files to 90) is the run measured (carried to the reconcile, not fixed here)
>
> earlier: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af differs, beside the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reasons "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line 17" and "packages/react/test/SeededQuestion.test.ts: differs from its base text at line 8", and for each of Hydration.test.ts, Hydration.tst.ts, HydrationCounts.test.ts, HydrationPayload.test.ts, UntrustedSeams.test.ts the unexpected reason "packages/react/test/<file>: changed by 8b52d1ee44 \"refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)", where the ledger's move predicts those five held; 97-check.mjs records --close gains the unexpected reason "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1." (the overview's 1.151 entry cites CCR-QD-491, which the CCR register holds only from the records plan, so its coverage check fails); every other run that moved (93-check.mjs shape and records, 94-check.mjs records, 96-check.mjs unchanged, records and net-held, 97-check.mjs unchanged and 98-check.mjs unchanged) moved as the ledger predicts (carried to the reconcile, not fixed here)
>
> earlier: refactor(99-08): declare the seed lookup beside the seed slot b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f adds no difference: it carries the eleven of the vocabulary commit, and the predicted move of 93-check.mjs shape (the seed lookup's lines in SeededQuestion.ts) is the run measured (carried to the reconcile, not fixed here)
>
> earlier: test(99-09): pin each pre-build snapshot against the built feed's own 203c370c5c608be8620b662cf9754fb116ea45e7 differs, beside the eleven of the 99-07 and 99-08 commits (the 91 reasons for DeveloperSignals.test.ts at line 3, DeveloperSignalReporters.test.tsx, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8 and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/react/useSimulationSession.test.tsx: differs from its base text at line 20", and 98-check.mjs rows --close, still at exit 1, now names PreBuildSnapshot.test.ts's titles first (12 differences; carried to the reconcile, not fixed here)
>
> earlier: refactor(99-09): build every pre-build store with one idle store 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35 differs, beside the twelve of the test commit, which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/model/ExternalStore.test.ts: differs from its base text at line 8", and 98-check.mjs rows --close, still at exit 1, now names ExternalStore.test.ts's base title makeExternalStore first (13 differences; carried to the reconcile, not fixed here)
>
> earlier: fix(99-09): a pre-build snapshot is the built feed's own value 8ee4d44cd8a7e844a88c43fcf9cdf97dd551ef2b adds no difference: it carries the thirteen of the refactor commit (carried to the reconcile, not fixed here)
>
> earlier: test(99-10): pin every string, test id, focus target and role of both stop notices 4c2192518882d00d023caf7c061c7ef1a002eb83 adds no difference: it carries the thirteen of the 99-09 commits (the 91 reasons for ExternalStore.test.ts at line 8, useSimulationSession.test.tsx at line 20, DeveloperSignals.test.ts at line 3, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8, DeveloperSignalReporters.test.tsx and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1; carried to the reconcile, not fixed here)
>
> earlier: refactor(99-10): state each stopped feed's copy in its row of the box's table fe2938b06454e9c235b5ab454cf51b75b18679e7 differs, beside the thirteen of the test commit, which it carries: 87-pinned-check.mjs gains the unexpected reason "packages/devtools/test/react/Simulator.broke.test.tsx: differs from the commit that added it at line 25" and 91-pinned-check.mjs --all-applied gains "packages/devtools/test/react/Simulator.broke.test.tsx: differs from its base text at line 25"; 98-check.mjs rows --close, still at exit 1, still names ExternalStore.test.ts's base title makeExternalStore first (15 differences; carried to the reconcile, not fixed here)
>
> earlier: test(99-11): pin the members each fixture judgement asks with 7af982391e770aad8fa9601913700236ba09f73f differs, beside the fifteen of the 99-10 commits, which it carries: 98-check.mjs rows --close, still at exit 1, now names first the title FixtureJudgementMembers.tst.ts gained, "the members each fixture judgement asks with", which 98-ROWS.md does not list (15 differences; carried to the reconcile, not fixed here)
>
> earlier: refactor(99-11): ask each port with the leaf members the judgement read fa4f4053b1d6236ca46e94bd2f95310cd10b165e adds no difference: it carries the fifteen of the test commit; every Phase 97 and Phase 98 run that reads DecisionHistory.ts, SignatureHistory.ts or SignatureMatch.ts matches the row the move predicts (carried to the reconcile, not fixed here)
>

The three records commits of plan 13 (`a59446e2`, `8e982f5d`, `4173268a`), the stop-copy, member-pin, members and changesets commits have no `- earlier:` line of their own; each was measured on its landed commit with `--measure <sha>` for the reconcile.

## Phase 85

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `85-check.mjs no-react-in-model` | exit 1: packages/devtools/src/model/HydrationView.ts:20 imports ./ExternalStore.ts, not only effect/Data and ./Hydration.ts | exit 0, "no-react-in-model: the hydration view is pure, and no model file imports React" | exit 1, 4 reasons |
| `85-check.mjs three-predicates` | exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once | exit 1, 2 reasons | unmoved |
| `85-check.mjs panel-decides-nothing` | exit 0: panel-decides-nothing: the panel renders the hydration view and decides nothing | exit 0, "panel-decides-nothing: the panel renders the hydration view and decides nothing" | unmoved |
| `85-check.mjs frame-reads-status` | exit 0: frame-reads-status: the dock frame reads the poll's status alone | exit 0, "frame-reads-status: the dock frame reads the poll's status alone" | unmoved |
| `85-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `85-check.mjs records --close` | exit 0: records: the pinned-by lists name tests that exist, and every reserved record is written | exit 0, "records: the pinned-by lists name tests that exist, and every reserved record is written" | unmoved |
| `85-check.mjs --self-test` | exit 0: self-test: 245 passed | exit 0, "self-test: 245 passed" | unmoved |
| `85-pinned-check.mjs --self-test` | exit 0: self-test: 37 passed | exit 0, "self-test: 37 passed" | unmoved |
| `85-mutation.mjs --self-test` | exit 0: self-test: 57 passed | exit 0, "self-test: 57 passed" | unmoved |
| `85-earlier-checks.mjs --self-test` | exit 0: self-test: 17 passed | exit 0, "self-test: 17 passed" | unmoved |

Moves applied:

- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `85-check.mjs no-react-in-model`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `fix(99-09): a pre-build snapshot is the built feed's own value` (8ee4d44c): `85-check.mjs no-react-in-model`
  (its `- earlier:` record is quoted under "The landed commits' records" above)

delta: `no-react-in-model` fails at HEAD, because `HydrationView.ts` imports `idleStore` from `./ExternalStore.ts` and declares `unwiredHydration`, `UNWIRED` and `PENDING` at module scope (`3ddce86e`, `8ee4d44c`). These are the one idle store and the shared placeholders that ADR-QD-212 decides. No reason names React, so the claim that no model file imports React still holds. The view's "types, enums and functions only" shape is what the phase changes by design.

## Phase 86

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `86-check.mjs owner-shape` | exit 0: owner-shape: the registry's lifetime is kept by one React-free module | exit 0, "owner-shape: the registry's lifetime is kept by one React-free module" | unmoved |
| `86-check.mjs provider-forwards-only` | exit 0: provider-forwards-only: the provider builds the owner once and only forwards to it | exit 0, "provider-forwards-only: the provider builds the owner once and only forwards to it" | unmoved |
| `86-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `86-check.mjs records --close` | exit 0: records: the pinned-by lists name tests that exist, and every reserved record is written | exit 0, "records: the pinned-by lists name tests that exist, and every reserved record is written" | unmoved |
| `86-pinned-check.mjs` | exit 1: packages/react/src/RegistryLease.ts is reported as M against its base, not unchanged | exit 1, 26 reasons | exit 1, 29 reasons |
| `86-check.mjs --self-test` | exit 0: self-test: 262 passed | exit 0, "self-test: 262 passed" | unmoved |
| `86-pinned-check.mjs --self-test` | exit 0: self-test: 18 passed | exit 0, "self-test: 18 passed" | unmoved |
| `86-mutation.mjs --self-test` | exit 0: self-test: 64 passed | exit 0, "self-test: 64 passed" | unmoved |
| `86-earlier-checks.mjs --self-test` | exit 0: self-test: 21 passed | exit 0, "self-test: 21 passed" | unmoved |

Moves applied:

- `refactor(99-07): delete the developer-signal table's unread resolution column` (1a099dcb): `86-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `86-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)

delta: `86-pinned-check.mjs` gains three held react tests that it reports as modified: `DeveloperSignals.test.ts` (`1a099dcb`), and `DeveloperSignals.tst.ts` and `SeededQuestion.test.ts` (`8b52d1ee`). Each is one of the phase's edited test files, and each edit is an import retarget or the deleted column's assertion that `99-ROWS.md` records.

## Phase 87

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `87-check.mjs stated-run-shape` | exit 0: stated-run-shape: StatedRun.ts is the one run that states its stop | exit 0, "stated-run-shape: StatedRun.ts is the one run that states its stop" | unmoved |
| `87-check.mjs prologue-shape` | exit 1: packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls held( | exit 1, 2 reasons | unmoved |
| `87-check.mjs feeds-supply-only-engine` | exit 0: feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine | exit 0, "feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine" | unmoved |
| `87-check.mjs session-stop` | exit 0: session-stop: the session starts its runs through the stated run | exit 0, "session-stop: the session starts its runs through the stated run" | unmoved |
| `87-check.mjs simulator-pre` | exit 0: simulator-pre: the broken-run box is a labelled preformatted block | exit 0, "simulator-pre: the broken-run box is a labelled preformatted block" | unmoved |
| `87-check.mjs onfailure-gone` | exit 0: onfailure-gone: no failure hook remains | exit 0, "onfailure-gone: no failure hook remains" | unmoved |
| `87-check.mjs built-feeds-once` | exit 0: built-feeds-once: test/builtFeeds.ts builds and configures through one helper | exit 0, "built-feeds-once: test/builtFeeds.ts builds and configures through one helper" | unmoved |
| `87-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `87-pinned-check.mjs` | exit 1: packages/devtools/test/helpers.ts: differs from its base text at line 14 | exit 1, 11 reasons | exit 1, 14 reasons |
| `87-check.mjs --self-test` | exit 0: self-test: 301 passed | exit 0, "self-test: 301 passed" | unmoved |
| `87-pinned-check.mjs --self-test` | exit 0: self-test: 35 passed | exit 0, "self-test: 35 passed" | unmoved |
| `87-mutation.mjs --self-test` | exit 0: self-test: 103 passed | exit 0, "self-test: 103 passed" | unmoved |
| `87-earlier-checks.mjs --self-test` | exit 0: self-test: 21 passed | exit 0, "self-test: 21 passed" | unmoved |

Moves applied:

- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `87-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `87-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-10): state each stopped feed's copy in its row of the box's table` (fe2938b0): `87-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)

delta: `87-pinned-check.mjs` gains `useSimulationSession.test.tsx` (`203c370c`) and `ExternalStore.test.ts` (`3ddce86e`), which it holds against its base, and `Simulator.broke.test.tsx` (`fe2938b0`), which it holds against the commit that added it. All three are edited test files of the phase. The reconcile adds the third, which the ledger had not predicted.

## Phase 88

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `88-check.mjs box-keys-itself` | exit 0: box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole | exit 0, "box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole" | unmoved |
| `88-check.mjs ledger-module` | exit 0: ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook | exit 0, "ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook" | unmoved |
| `88-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `88-pinned-check.mjs` | exit 1: packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line 4 | exit 1, 11 reasons | exit 1, 13 reasons |
| `88-check.mjs --self-test` | exit 0: self-test: 302 passed | exit 0, "self-test: 302 passed" | unmoved |
| `88-pinned-check.mjs --self-test` | exit 0: self-test: 38 passed | exit 0, "self-test: 38 passed" | unmoved |
| `88-mutation.mjs --self-test` | exit 0: self-test: 68 passed | exit 0, "self-test: 68 passed" | unmoved |
| `88-earlier-checks.mjs --self-test` | exit 0: self-test: 46 passed | exit 0, "self-test: 46 passed" | unmoved |

Moves applied:

- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `88-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `88-pinned-check.mjs`
  (its `- earlier:` record is quoted under "The landed commits' records" above)

delta: `88-pinned-check.mjs` gains `useSimulationSession.test.tsx` (`203c370c`) and `ExternalStore.test.ts` (`3ddce86e`), both edited test files of the phase, as predicted.

## Phase 89

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `89-check.mjs entry-points-first` | exit 0: entry-points-first: archiveAuditTrail, verifySequenceIntegrity, planRetention, planPurge each admit the batch first; planPurge does not call planRetention; veri… | exit 0, "entry-points-first: archiveAuditTrail, verifySequenceIntegrity, planRetention, planPurge each admit the batch first; planPurge does not call planRetention; verifiedArchiveFacts takes AdmittedRows" | unmoved |
| `89-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `89-pinned-check.mjs` | exit 1: packages/audit/src/CodecMade.ts was deleted | exit 1, 15 reasons | unmoved |
| `89-check.mjs --self-test` | exit 0: self-test: 381 passed | exit 0, "self-test: 381 passed" | unmoved |
| `89-pinned-check.mjs --self-test` | exit 0: self-test: 57 passed | exit 0, "self-test: 57 passed" | unmoved |
| `89-mutation.mjs --self-test` | exit 0: self-test: 92 passed | exit 0, "self-test: 92 passed" | unmoved |
| `89-earlier-checks.mjs --self-test` | exit 0: self-test: 47 passed | exit 0, "self-test: 47 passed" | unmoved |

re-verified

## Phase 90

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `90-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `90-check.mjs scoped-route derived` | exit 0: scoped-route derived: the scoped read is derived from the leaf rows and routed on each port's need | exit 0, "scoped-route derived: the scoped read is derived from the leaf rows and routed on each port's need" | unmoved |
| `90-check.mjs scoped-route route` | exit 0: scoped-route route: the scoped read is derived from the leaf rows and routed on each port's need | exit 0, "scoped-route route: the scoped read is derived from the leaf rows and routed on each port's need" | unmoved |
| `90-pinned-check.mjs` | exit 1: features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line 250 | exit 1, 32 reasons | exit 1, 35 reasons |
| `90-pinned-check.mjs --all-applied` | exit 1: features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line 250 | exit 1, 33 reasons | exit 1, 36 reasons |
| `90-check.mjs --self-test` | exit 0: self-test: 543 passed | exit 0, "self-test: 543 passed" | unmoved |
| `90-pinned-check.mjs --self-test` | exit 0: self-test: passed | exit 0, "self-test: passed" | unmoved |
| `90-mutation.mjs --self-test` | exit 0: self-test: 105 passed | exit 0, "self-test: 105 passed" | unmoved |
| `90-earlier-checks.mjs --self-test` | exit 0: self-test: 77 passed | exit 0, "self-test: 77 passed" | unmoved |

Moves applied:

- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `90-pinned-check.mjs`, `90-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `90-pinned-check.mjs`, `90-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-10): state each stopped feed's copy in its row of the box's table` (fe2938b0): `90-pinned-check.mjs`, `90-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)

delta: both `90-pinned-check.mjs` runs gain the three devtools test files the phase edits: `useSimulationSession.test.tsx`, `ExternalStore.test.ts` and `Simulator.broke.test.tsx` (`203c370c`, `3ddce86e`, `fe2938b0`), as predicted.

## Phase 91

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `91-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `91-check.mjs barrels --text` | exit 0: barrels: 3 barrels are named per module | exit 0, "barrels: 3 barrels are named per module" | unmoved |
| `91-check.mjs rule` | exit 0: rule: the named-barrel rule governs the five barrels and no live old rule name remains | exit 0, "rule: the named-barrel rule governs the five barrels and no live old rule name remains" | unmoved |
| `91-pinned-check.mjs` | exit 1: packages/react/test/HydrationDropEvents.test.ts was deleted | exit 1, 101 reasons | exit 1, 113 reasons |
| `91-pinned-check.mjs --all-applied` | exit 1: packages/react/test/HydrationDropEvents.test.ts was deleted | exit 1, 101 reasons | exit 1, 113 reasons |
| `91-check.mjs --self-test` | exit 0: self-test: 482 passed | exit 0, "self-test: 482 passed" | unmoved |
| `91-pinned-check.mjs --self-test` | exit 0: self-test: 120 passed | exit 0, "self-test: 120 passed" | unmoved |
| `91-mutation.mjs --self-test` | exit 0: self-test: 125 passed | exit 0, "self-test: 125 passed" | unmoved |
| `91-earlier-checks.mjs --self-test` | exit 0: self-test: 84 passed | exit 0, "self-test: 84 passed" | unmoved |

Moves applied:

- `refactor(99-07): delete the developer-signal table's unread resolution column` (1a099dcb): `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `refactor(99-10): state each stopped feed's copy in its row of the box's table` (fe2938b0): `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `test(99-07): pin when each entry point resolves its reporter` (a2fe6078): `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`
  (its `- earlier:` record is quoted under "The landed commits' records" above)

delta: both `91-pinned-check.mjs` runs gain the held react and devtools test files the phase edits. They also gain the phase-86 files that its `EARLIER_HELD` lets only its own folds change: `DeveloperSignalReporters.test.tsx` (`a2fe6078`), and five hydration tests whose imports `8b52d1ee` retargets. The reconcile applies the predicted rows to `--all-applied` as well, which reads the same held files.

## Phase 92

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `92-check.mjs golden-held` | exit 0: golden-held: the golden outside its import block and its adapter is its birth commit's text | exit 0, "golden-held: the golden outside its import block and its adapter is its birth commit's text" | unmoved |
| `92-check.mjs gatesfeed-body-held` | exit 1: packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line 73: * Keeps a source's previous `Failed` while … | exit 1, 3 reasons | unmoved |
| `92-check.mjs shape` | exit 0: shape: the join reads the feed's two reads through two matchers, over 74 source files | exit 0, "shape: the join reads the feed's two reads through two matchers, over 74 source files" | unmoved |
| `92-check.mjs pins` | exit 0: pins: the Gates.tst.ts budget row and its AGENTS.md row landed together, and the pins they count are there | exit 0, "pins: the Gates.tst.ts budget row and its AGENTS.md row landed together, and the pins they count are there" | unmoved |
| `92-check.mjs records` | exit 0: records: the pinned-by lists name tests that exist | exit 0, "records: the pinned-by lists name tests that exist" | unmoved |
| `92-check.mjs --self-test` | exit 0: self-test: 468 passed | exit 0, "self-test: 468 passed" | unmoved |
| `92-mutation.mjs --self-test` | exit 0: self-test: 139 passed | exit 0, "self-test: 139 passed" | unmoved |
| `92-earlier-checks.mjs --self-test` | exit 0: self-test: 63 passed | exit 0, "self-test: 63 passed" | unmoved |

re-verified

## Phase 93

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `93-check.mjs plan-golden-held` | exit 0: plan-golden-held: the plan golden outside its import block and its adapter is its birth commit's text | exit 0, "plan-golden-held: the plan golden outside its import block and its adapter is its birth commit's text" | unmoved |
| `93-check.mjs shape` | exit 1: packages/react/src/SeededQuestion.ts gained a line outside its HydrationEvent import and its emit call: /** Finds the slot standing behind one decision. Closure… | exit 0, "shape: the hydration modules have the phase's shape, over 20 source files" | exit 1, 4 reasons |
| `93-check.mjs seam` | exit 0: seam: the budget, its token, its AGENTS.md table and the house-style script agree, and the rule follows the export | exit 0, "seam: the budget, its token, its AGENTS.md table and the house-style script agree, and the rule follows the export" | unmoved |
| `93-check.mjs stryker` | exit 0: stryker: the react list names the engine and not the seeded question, and the DoD row follows | exit 0, "stryker: the react list names the engine and not the seeded question, and the DoD row follows" | unmoved |
| `93-check.mjs records` | exit 1: spec/README.md gained 7 Change History entries since phase_base, not one: 1.425, 1.424, 1.423, 1.422, 1.421, 1.420, 1.419 | exit 1, 10 reasons | exit 1, 18 reasons |
| `93-check.mjs export-only` | exit 0: export-only: the export commit's diff of the engine is exactly the export lines | exit 0, "export-only: the export commit's diff of the engine is exactly the export lines" | unmoved |
| `93-check.mjs --self-test` | exit 0: self-test: 487 passed | exit 0, "self-test: 487 passed" | unmoved |
| `93-mutation.mjs --self-test` | exit 0: self-test: 140 passed | exit 0, "self-test: 140 passed" | unmoved |
| `93-earlier-checks.mjs --self-test` | exit 0: self-test: 62 passed | exit 0, "self-test: 62 passed" | unmoved |

Moves applied:

- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `93-check.mjs shape`, `93-check.mjs records`
  > earlier: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af differs, beside the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reasons "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line 17" and "packages/react/test/SeededQuestion.test.ts: differs from its base text at line 8", and for each of Hydration.test.ts, Hydration.tst.ts, HydrationCounts.test.ts, HydrationPayload.test.ts, UntrustedSeams.test.ts the unexpected reason "packages/react/test/<file>: changed by 8b52d1ee44 \"refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)", where the ledger's move predicts those five held; 97-check.mjs records --close gains the unexpected reason "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1." (the overview's 1.151 entry cites CCR-QD-491, which the CCR register holds only from the records plan, so its coverage check fails); every other run that moved (93-check.mjs shape and records, 94-check.mjs records, 96-check.mjs unchanged, records and net-held, 97-check.mjs unchanged and 98-check.mjs unchanged) moved as the ledger predicts (carried to the reconcile, not fixed here)
- `refactor(99-08): declare the seed lookup beside the seed slot` (b2bc48d2): `93-check.mjs shape`
  > earlier: refactor(99-08): declare the seed lookup beside the seed slot b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f adds no difference: it carries the eleven of the vocabulary commit, and the predicted move of 93-check.mjs shape (the seed lookup's lines in SeededQuestion.ts) is the run measured (carried to the reconcile, not fixed here)
- `docs(99-13): record the small-finds decision` (a59446e2): `93-check.mjs records`
  > no `- earlier:` record: measured on the landed commit by `--measure a59446e2` for the reconcile
- `docs(99-13): state the small finds' behaviours and invariants` (4173268a): `93-check.mjs records`
  > no `- earlier:` record: measured on the landed commit by `--measure 4173268a` for the reconcile

delta: `shape` gains `SeededQuestion.ts`'s removed `DeveloperSignals.ts` import (`8b52d1ee`) and the `HydrationSeedLookup` lines beside the seed slot (`b2bc48d2`), as predicted. `records` reads the spec documents that the vocabulary commit and the three records commits bump as phase 93's own (`8b52d1ee`, `a59446e2`, `4173268a`; the notes commit moves no line of it). `seam` is unmoved, so `HYDRATION_SEAM_BUDGET` and its table still agree.

## Phase 94

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `94-check.mjs foreign-held` | exit 0: foreign-held: one commit appends the foreign rows to packages/audit/test/ForeignRows.test.ts after its last line, any later commit is an explained one, and HEAD… | exit 0, "foreign-held: one commit appends the foreign rows to packages/audit/test/ForeignRows.test.ts after its last line, any later commit is an explained one, and HEAD holds that text" | unmoved |
| `94-check.mjs shape` | exit 0: shape: the audit source has the shape of its stage, over 22 source files | exit 0, "shape: the audit source has the shape of its stage, over 22 source files" | unmoved |
| `94-check.mjs comments` | exit 0: comments: no line names a deleted file or symbol | exit 0, "comments: no line names a deleted file or symbol" | unmoved |
| `94-check.mjs stryker` | exit 0: stryker: stryker.audit.mjs is the base's, its list selects both fold targets and the close files exist | exit 0, "stryker: stryker.audit.mjs is the base's, its list selects both fold targets and the close files exist" | unmoved |
| `94-check.mjs records` | exit 1: spec/README.md gained 6 Change History entries since phase_base, not one: 1.425, 1.424, 1.423, 1.422, 1.421, 1.420 | exit 1, 100 reasons | exit 1, 122 reasons |
| `94-check.mjs --self-test` | exit 0: self-test: 596 passed | exit 0, "self-test: 596 passed" | unmoved |
| `94-mutation.mjs --self-test` | exit 0: self-test: 190 passed | exit 0, "self-test: 190 passed" | unmoved |
| `94-earlier-checks.mjs --self-test` | exit 0: self-test: 86 passed | exit 0, "self-test: 86 passed" | unmoved |

Moves applied:

- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `94-check.mjs records`
  (its `- earlier:` record is quoted under "The landed commits' records" above)
- `docs(99-13): record the small-finds decision` (a59446e2): `94-check.mjs records`
  (no `- earlier:` record: measured on the landed commit by `--measure a59446e2` for the reconcile)
- `docs(99-13): note the decisions the phase amends` (8e982f5d): `94-check.mjs records`
  (no `- earlier:` record: measured on the landed commit by `--measure 8e982f5d` for the reconcile)
- `docs(99-13): state the small finds' behaviours and invariants` (4173268a): `94-check.mjs records`
  (no `- earlier:` record: measured on the landed commit by `--measure 4173268a` for the reconcile)

delta: `records` reads the spec documents that the vocabulary commit and the three records commits bump as phase 94's own (`8b52d1ee`, `a59446e2`, `8e982f5d`, `4173268a`). Every other phase-94 run is unmoved.

## Phase 95

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `95-check.mjs shape` | exit 0: shape --stage memo: the tree holds the moves of every stage up to memo | exit 0, "shape --stage memo: the tree holds the moves of every stage up to memo" | unmoved |
| `95-check.mjs comments` | exit 0: comments --stage memo: 219 files name no symbol a commit up to memo removes | exit 0, "comments --stage memo: 217 files name no symbol a commit up to memo removes" | exit 0, "comments --stage memo: 219 files name no symbol a commit up to memo removes" |
| `95-check.mjs stryker` | exit 0: stryker: stryker.devtools.mjs is the base's, its list selects the 5 touched files and the close files exist | exit 0, "stryker: stryker.devtools.mjs is the base's, its list selects the 5 touched files and the close files exist" | unmoved |
| `95-check.mjs net-held` | exit 1: packages/devtools/test/model/ExternalStore.test.ts differs from phase_base (M) | exit 0, "net-held: 136 test files of phase_base byte-identical, none deleted or renamed" | exit 1, 3 reasons |
| `95-check.mjs base-pins-held` | exit 0: base-pins-held: 2 base pins, each added by test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure and … | exit 0, "base-pins-held: 2 base pins, each added by test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure and byte-identical to its text there" | unmoved |
| `95-check.mjs --self-test` | exit 0: self-test: 713 passed | exit 0, "self-test: 713 passed" | unmoved |
| `95-mutation.mjs --self-test` | exit 0: self-test: 203 passed | exit 0, "self-test: 203 passed" | unmoved |
| `95-earlier-checks.mjs --self-test` | exit 0: self-test: 92 passed | exit 0, "self-test: 92 passed" | unmoved |

Moves applied:

- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `95-check.mjs net-held`, `95-check.mjs comments` (with a key on more than one subject)
  > earlier: test(99-09): pin each pre-build snapshot against the built feed's own 203c370c5c608be8620b662cf9754fb116ea45e7 differs, beside the eleven of the 99-07 and 99-08 commits (the 91 reasons for DeveloperSignals.test.ts at line 3, DeveloperSignalReporters.test.tsx, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8 and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/react/useSimulationSession.test.tsx: differs from its base text at line 20", and 98-check.mjs rows --close, still at exit 1, now names PreBuildSnapshot.test.ts's titles first (12 differences; carried to the reconcile, not fixed here)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `95-check.mjs net-held`
  > earlier: refactor(99-09): build every pre-build store with one idle store 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35 differs, beside the twelve of the test commit, which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/model/ExternalStore.test.ts: differs from its base text at line 8", and 98-check.mjs rows --close, still at exit 1, now names ExternalStore.test.ts's base title makeExternalStore first (13 differences; carried to the reconcile, not fixed here)
- `refactor(99-10): state each stopped feed's copy in its row of the box's table` (fe2938b0): `95-check.mjs net-held`
  > earlier: refactor(99-10): state each stopped feed's copy in its row of the box's table fe2938b06454e9c235b5ab454cf51b75b18679e7 differs, beside the thirteen of the test commit, which it carries: 87-pinned-check.mjs gains the unexpected reason "packages/devtools/test/react/Simulator.broke.test.tsx: differs from the commit that added it at line 25" and 91-pinned-check.mjs --all-applied gains "packages/devtools/test/react/Simulator.broke.test.tsx: differs from its base text at line 25"; 98-check.mjs rows --close, still at exit 1, still names ExternalStore.test.ts's base title makeExternalStore first (15 differences; carried to the reconcile, not fixed here)
- `test(99-10): pin every string, test id, focus target and role of both stop notices` (4c219251): `95-check.mjs comments` (with a key on more than one subject)
  > earlier: test(99-10): pin every string, test id, focus target and role of both stop notices 4c2192518882d00d023caf7c061c7ef1a002eb83 adds no difference: it carries the thirteen of the 99-09 commits (the 91 reasons for ExternalStore.test.ts at line 8, useSimulationSession.test.tsx at line 20, DeveloperSignals.test.ts at line 3, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8, DeveloperSignalReporters.test.tsx and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1; carried to the reconcile, not fixed here)

delta: `comments` reads 219 files: two new devtools test files, `PreBuildSnapshot.test.ts` (`203c370c`) and `StopNotices.characterisation.test.tsx` (`4c219251`), and neither names a removed symbol. `net-held` gains the three devtools test files the phase edits. `shape` and `stryker` are unmoved, so the idle readouts and the pair writer's build keep the memo stage's shape.

## Phase 96

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `96-check.mjs base` | exit 0: base: phase_base 860c43e903db1b401bd0bff09c563bb536e088db descends from 62ac160b with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept | exit 0, "base: phase_base 860c43e903db1b401bd0bff09c563bb536e088db descends from 62ac160b with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept" | unmoved |
| `96-check.mjs shape` | exit 0: shape --stage derived: the gate files hold the record, its readers and the identity as the stage states them | exit 0, "shape --stage derived: the gate files hold the record, its readers and the identity as the stage states them" | unmoved |
| `96-check.mjs comments` | exit 0: comments --stage derived: 90 files of the package's source and tests say nothing a commit up to derived removes | exit 0, "comments --stage derived: 89 files of the package's source and tests say nothing a commit up to derived removes" | exit 0, "comments --stage derived: 90 files of the package's source and tests say nothing a commit up to derived removes" |
| `96-check.mjs rule` | exit 1: scripts/check-house-style.mjs has 21 RULES entries, not the base's 19 and the one new entry | exit 1, 4 reasons | unmoved |
| `96-check.mjs unchanged` | exit 1: features/features/port-calls/port-calls.steps.test.ts differs from phase_base | exit 1, 5 reasons | exit 1, 12 reasons |
| `96-check.mjs records` | exit 1: spec/README.md gained 4 Change History entries since phase_base, not one: 1.425, 1.424, 1.423, 1.422 | exit 1, 77 reasons | exit 1, 110 reasons |
| `96-check.mjs proof` | exit 0: proof: 4 code commits since phase_base, each with one block of 7 steps at exit 0 | exit 0, "proof: 4 code commits since phase_base, each with one block of 7 steps at exit 0" | unmoved |
| `96-check.mjs rows` | exit 0: rows: 36 base titles of 3 files, each with its fate, the added titles listed | exit 0, "rows: 36 base titles of 3 files, each with its fate, the added titles listed" | unmoved |
| `96-check.mjs net-held` | exit 1: packages/react/test/DeveloperSignalReporters.test.tsx differs from phase_base (M) | exit 0, "net-held: 64 test files of phase_base byte-identical, none deleted or renamed, GateWriter.kinds.test.tsx and GateRegistration.characterisation.test.tsx among them" | exit 1, 15 reasons |
| `96-check.mjs base-pins-held` | exit 0: base-pins-held: 2 base pins, each added by test(96-09): pin that a changed kind re-registers across the wrap fact, byte-identical to their text there and free o… | exit 0, "base-pins-held: 2 base pins, each added by test(96-09): pin that a changed kind re-registers across the wrap fact, byte-identical to their text there and free of wraps and KIND_FACTS" | unmoved |
| `96-check.mjs literals` | exit 0: literals: 4 tests name no KIND_FACTS, and packages/react/test/GateKindFacts.test.ts names it once, as the subject of its golden of literals | exit 0, "literals: 4 tests name no KIND_FACTS, and packages/react/test/GateKindFacts.test.ts names it once, as the subject of its golden of literals" | unmoved |
| `96-check.mjs stryker` | exit 0: stryker: stryker.react.mjs and spec/process/definitions-of-done.md are the base's, neither gate file is in the mutate list and no scratch configuration is kept | exit 0, "stryker: stryker.react.mjs and spec/process/definitions-of-done.md are the base's, neither gate file is in the mutate list and no scratch configuration is kept" | unmoved |
| `96-check.mjs changesets` | exit 1: 8 changesets are added since phase_base, not one | exit 1, 6 reasons | exit 1, 9 reasons |
| `96-check.mjs evidence --plan 05` | exit 0: evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, variant, seen-failing, evidence, scratch-clean seen failing under ## Pla… | exit 0, "evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, variant, seen-failing, evidence, scratch-clean seen failing under ## Plan 05" | unmoved |
| `96-check.mjs evidence --plan 06` | exit 0: evidence: shape, shape-derived, net-held, base-pins-held, literals, comments, rows, proof, barrel, stryker, changesets, rule, records, close seen failing under … | exit 0, "evidence: shape, shape-derived, net-held, base-pins-held, literals, comments, rows, proof, barrel, stryker, changesets, rule, records, close seen failing under ## Plan 06" | unmoved |
| `96-check.mjs evidence --plan 08` | exit 0: evidence: earlier-fixed-row, earlier-computed-unkeyed, earlier-subject seen failing under ## Plan 08 | exit 0, "evidence: earlier-fixed-row, earlier-computed-unkeyed, earlier-subject seen failing under ## Plan 08" | unmoved |
| `96-check.mjs evidence --plan 10` | exit 0: evidence: V1, V2 seen failing under ## Plan 10 | exit 0, "evidence: V1, V2 seen failing under ## Plan 10" | unmoved |
| `96-check.mjs evidence --plan 11` | exit 0: evidence: import-type, multi-line, side-effect, dynamic, renamed-file seen failing under ## Plan 11 | exit 0, "evidence: import-type, multi-line, side-effect, dynamic, renamed-file seen failing under ## Plan 11" | unmoved |
| `96-check.mjs evidence --plan 13` | exit 0: evidence: P1, P2, P3, P4, G1, G2, G3, N1, N2, N3, shape-partial, shape-second-declaration, shape-row-order, element-table-red seen failing under ## Plan 13 | exit 0, "evidence: P1, P2, P3, P4, G1, G2, G3, N1, N2, N3, shape-partial, shape-second-declaration, shape-row-order, element-table-red seen failing under ## Plan 13" | unmoved |
| `96-check.mjs evidence --plan 15` | exit 0: evidence: V1, V2, R1, R2, R3, N3-reconcile, Y1, Y1-typecheck, Y2, shape-second-sentence, shape-sameidentity-terms, shape-third-reader, comments-derived, T1, T2 … | exit 0, "evidence: V1, V2, R1, R2, R3, N3-reconcile, Y1, Y1-typecheck, Y2, shape-second-sentence, shape-sameidentity-terms, shape-third-reader, comments-derived, T1, T2 seen failing under ## Plan 15" | unmoved |
| `96-check.mjs --self-test` | exit 0: self-test: 871 passed | exit 0, "self-test: 871 passed" | unmoved |
| `96-mutation.mjs --self-test` | exit 0: self-test: 165 passed | exit 0, "self-test: 165 passed" | unmoved |
| `96-earlier-checks.mjs --self-test` | exit 0: self-test: 82 passed | exit 0, "self-test: 82 passed" | unmoved |

Moves applied:

- `refactor(99-07): delete the developer-signal table's unread resolution column` (1a099dcb): `96-check.mjs unchanged`, `96-check.mjs net-held`
  > earlier: refactor(99-07): delete the developer-signal table's unread resolution column 1a099dcbd263bcad3c732452ee20d6f85c45c48e differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignals.test.ts: differs from its base text at line 3", beside the test commit's two differences, which it carries (the 91 reason for DeveloperSignalReporters.test.tsx and 98-check.mjs rows --close at exit 1) (carried to the reconcile, not fixed here)
- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `96-check.mjs unchanged`, `96-check.mjs net-held`, `96-check.mjs records`
  > earlier: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af differs, beside the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reasons "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line 17" and "packages/react/test/SeededQuestion.test.ts: differs from its base text at line 8", and for each of Hydration.test.ts, Hydration.tst.ts, HydrationCounts.test.ts, HydrationPayload.test.ts, UntrustedSeams.test.ts the unexpected reason "packages/react/test/<file>: changed by 8b52d1ee44 \"refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)", where the ledger's move predicts those five held; 97-check.mjs records --close gains the unexpected reason "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1." (the overview's 1.151 entry cites CCR-QD-491, which the CCR register holds only from the records plan, so its coverage check fails); every other run that moved (93-check.mjs shape and records, 94-check.mjs records, 96-check.mjs unchanged, records and net-held, 97-check.mjs unchanged and 98-check.mjs unchanged) moved as the ledger predicts (carried to the reconcile, not fixed here)
- `test(99-07): pin when each entry point resolves its reporter` (a2fe6078): `96-check.mjs net-held`
  > earlier: test(99-07): pin when each entry point resolves its reporter a2fe6078c05abf18cacac8bedfb28d30275bd4aa differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignalReporters.test.tsx: changed by a2fe6078c0 \"test(99-07): pin when each entry point resolves its reporter\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)"; 98-check.mjs rows --close exits 1, not 0: ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md has 0 rows for the base title of DeveloperSignalReporters.test.tsx: makeQadiAtoms: onHydrationMismatch and onGateIdCollision" (carried to the reconcile, not fixed here)
- `refactor(99-08): declare the seed lookup beside the seed slot` (b2bc48d2): `96-check.mjs net-held`
  > earlier: refactor(99-08): declare the seed lookup beside the seed slot b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f adds no difference: it carries the eleven of the vocabulary commit, and the predicted move of 93-check.mjs shape (the seed lookup's lines in SeededQuestion.ts) is the run measured (carried to the reconcile, not fixed here)
- `test(99-08): pin the hydration vocabulary's shapes at the package root` (a572f58d): `96-check.mjs comments`
  > earlier: test(99-08): pin the hydration vocabulary's shapes at the package root a572f58d01f099b1a4e4a37758ea9afa85da66af adds no difference: it carries the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), and the predicted move of 96-check.mjs comments (89 files to 90) is the run measured (carried to the reconcile, not fixed here)
- `chore(99-12): add the react, devtools and core changesets` (a5e8c876): `96-check.mjs changesets`
  > no `- earlier:` record: measured on the landed commit by `--measure a5e8c876` for the reconcile
- `docs(99-13): record the small-finds decision` (a59446e2): `96-check.mjs records`
  > no `- earlier:` record: measured on the landed commit by `--measure a59446e2` for the reconcile
- `docs(99-13): note the decisions the phase amends` (8e982f5d): `96-check.mjs records`
  > no `- earlier:` record: measured on the landed commit by `--measure 8e982f5d` for the reconcile
- `docs(99-13): state the small finds' behaviours and invariants` (4173268a): `96-check.mjs records`
  > no `- earlier:` record: measured on the landed commit by `--measure 4173268a` for the reconcile

delta: `comments` reads 90 files: one new react test file, `HydrationVocabulary.tst.ts` (`a572f58d`). `unchanged` and `net-held` gain the react source and test files that sub-plans 99c and 99b edit. `records` reads the bumped spec documents as phase 96's own. `changesets` counts the three changesets that `a5e8c876` adds. `shape`, `literals` and `rule` are unmoved.

## Phase 97

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `97-check.mjs base` | exit 0: base: phase_base cdb174c98b37620bcb9351b84a64e6c82e8a6446 descends from 76eef07c with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept | exit 0, "base: phase_base cdb174c98b37620bcb9351b84a64e6c82e8a6446 descends from 76eef07c with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept" | unmoved |
| `97-check.mjs unchanged` | exit 1: features/features/port-calls/port-calls.steps.test.ts differs from phase_base | exit 1, 14 reasons | exit 1, 32 reasons |
| `97-check.mjs net-held` | exit 1: packages/core/test/PortAccess.test.ts differs from phase_base (M) | exit 1, 3 reasons | exit 1, 6 reasons |
| `97-check.mjs base-pins-held` | exit 1: packages/core/test/LeafRowAgreement.test.ts differs from its birth commit beyond its imports and its adapters | exit 1, 1 reason | unmoved |
| `97-check.mjs rows --close` | exit 0: rows: 210 base titles of 9 files, each with its fate and every assertion kept or named in table four, none open, table three complete, the added titles listed | exit 0, "rows: 210 base titles of 9 files, each with its fate and every assertion kept or named in table four, none open, table three complete, the added titles listed" | unmoved |
| `97-check.mjs shape` | exit 1: PortAccess.ts does not declare askSignature once | exit 1, 1 reason | unmoved |
| `97-check.mjs rule` | exit 1: scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds its one entry and one check | exit 1, 3 reasons | unmoved |
| `97-check.mjs records --close` | exit 1: spec/README.md gained 3 Change History entries since phase_base, not one: 1.425, 1.424, 1.423 | exit 1, 61 reasons | exit 1, 98 reasons |
| `97-check.mjs evidence --plan 05` | exit 0: evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, variant, seen-failing, evidence, scratch-clean seen failing under ## Pla… | exit 0, "evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, variant, seen-failing, evidence, scratch-clean seen failing under ## Plan 05" | unmoved |
| `97-check.mjs evidence --plan 06` | exit 0: evidence: commit, shape, net-held, base-pins-held, rows, rows-removed-assertion, proof, barrel, stryker, changesets, rule, quotes, records, records-decider-fiel… | exit 0, "evidence: commit, shape, net-held, base-pins-held, rows, rows-removed-assertion, proof, barrel, stryker, changesets, rule, quotes, records, records-decider-field, close seen failing under ## Plan 06" | unmoved |
| `97-check.mjs evidence --plan 08` | exit 0: evidence: earlier-fixed-row, earlier-computed-unkeyed, earlier-subject seen failing under ## Plan 08 | exit 0, "evidence: earlier-fixed-row, earlier-computed-unkeyed, earlier-subject seen failing under ## Plan 08" | unmoved |
| `97-check.mjs evidence --plan 10` | exit 0: evidence: sig-span-role, sig-port-role, sig-judgement-role, sig-onfile-count, acted-unknown-arm, acted-polarity, remedies-acted-held, remedies-signature-held, r… | exit 0, "evidence: sig-span-role, sig-port-role, sig-judgement-role, sig-onfile-count, acted-unknown-arm, acted-polarity, remedies-acted-held, remedies-signature-held, remedies-skip-reason seen failing under ## Plan 10" | unmoved |
| `97-check.mjs evidence --plan 11` | exit 0: evidence: rule-leneeds-import, rule-port-import, rule-dynamic-import, rule-value-import, rule-multiline-import, rule-empty-files, rule-madge-blind seen failing … | exit 0, "evidence: rule-leneeds-import, rule-port-import, rule-dynamic-import, rule-value-import, rule-multiline-import, rule-empty-files, rule-madge-blind seen failing under ## Plan 11" | unmoved |
| `97-check.mjs evidence --plan 13` | exit 0: evidence: row-ignores-role, row-ignores-role-literals, row-ignores-role-span, row-swaps-none, is-held-unknown, rule-leneeds-after-move, shape-leneeds-after-move… | exit 0, "evidence: row-ignores-role, row-ignores-role-literals, row-ignores-role-span, row-swaps-none, is-held-unknown, rule-leneeds-after-move, shape-leneeds-after-move, remedies-held-literal, acted-polarity-swap, acted-polarity-swap-types seen failing under ## Plan 13" | unmoved |
| `97-check.mjs evidence --plan 17` | exit 0: evidence: kill-1, kill-2 seen failing under ## Plan 17 | exit 0, "evidence: kill-1, kill-2 seen failing under ## Plan 17" | unmoved |
| `97-check.mjs --self-test` | exit 0: self-test: 1149 passed | exit 0, "self-test: 1149 passed" | unmoved |
| `97-mutation.mjs --self-test` | exit 0: self-test: 188 passed | exit 0, "self-test: 188 passed" | unmoved |
| `97-earlier-checks.mjs --self-test` | exit 0: self-test: 93 passed | exit 0, "self-test: 93 passed" | unmoved |

Moves applied:

- `refactor(99-07): delete the developer-signal table's unread resolution column` (1a099dcb): `97-check.mjs unchanged`
  > earlier: refactor(99-07): delete the developer-signal table's unread resolution column 1a099dcbd263bcad3c732452ee20d6f85c45c48e differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignals.test.ts: differs from its base text at line 3", beside the test commit's two differences, which it carries (the 91 reason for DeveloperSignalReporters.test.tsx and 98-check.mjs rows --close at exit 1) (carried to the reconcile, not fixed here)
- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `97-check.mjs unchanged`, `97-check.mjs records --close`
  > earlier: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af differs, beside the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reasons "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line 17" and "packages/react/test/SeededQuestion.test.ts: differs from its base text at line 8", and for each of Hydration.test.ts, Hydration.tst.ts, HydrationCounts.test.ts, HydrationPayload.test.ts, UntrustedSeams.test.ts the unexpected reason "packages/react/test/<file>: changed by 8b52d1ee44 \"refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)", where the ledger's move predicts those five held; 97-check.mjs records --close gains the unexpected reason "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1." (the overview's 1.151 entry cites CCR-QD-491, which the CCR register holds only from the records plan, so its coverage check fails); every other run that moved (93-check.mjs shape and records, 94-check.mjs records, 96-check.mjs unchanged, records and net-held, 97-check.mjs unchanged and 98-check.mjs unchanged) moved as the ledger predicts (carried to the reconcile, not fixed here)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `97-check.mjs unchanged`, `97-check.mjs net-held`
  > earlier: refactor(99-09): build every pre-build store with one idle store 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35 differs, beside the twelve of the test commit, which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/model/ExternalStore.test.ts: differs from its base text at line 8", and 98-check.mjs rows --close, still at exit 1, now names ExternalStore.test.ts's base title makeExternalStore first (13 differences; carried to the reconcile, not fixed here)
- `fix(99-09): a pre-build snapshot is the built feed's own value` (8ee4d44c): `97-check.mjs unchanged`
  > earlier: fix(99-09): a pre-build snapshot is the built feed's own value 8ee4d44cd8a7e844a88c43fcf9cdf97dd551ef2b adds no difference: it carries the thirteen of the refactor commit (carried to the reconcile, not fixed here)
- `refactor(99-10): state each stopped feed's copy in its row of the box's table` (fe2938b0): `97-check.mjs unchanged`, `97-check.mjs net-held`
  > earlier: refactor(99-10): state each stopped feed's copy in its row of the box's table fe2938b06454e9c235b5ab454cf51b75b18679e7 differs, beside the thirteen of the test commit, which it carries: 87-pinned-check.mjs gains the unexpected reason "packages/devtools/test/react/Simulator.broke.test.tsx: differs from the commit that added it at line 25" and 91-pinned-check.mjs --all-applied gains "packages/devtools/test/react/Simulator.broke.test.tsx: differs from its base text at line 25"; 98-check.mjs rows --close, still at exit 1, still names ExternalStore.test.ts's base title makeExternalStore first (15 differences; carried to the reconcile, not fixed here)
- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `97-check.mjs net-held`
  > earlier: test(99-09): pin each pre-build snapshot against the built feed's own 203c370c5c608be8620b662cf9754fb116ea45e7 differs, beside the eleven of the 99-07 and 99-08 commits (the 91 reasons for DeveloperSignals.test.ts at line 3, DeveloperSignalReporters.test.tsx, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8 and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/react/useSimulationSession.test.tsx: differs from its base text at line 20", and 98-check.mjs rows --close, still at exit 1, now names PreBuildSnapshot.test.ts's titles first (12 differences; carried to the reconcile, not fixed here)
- `docs(99-13): record the small-finds decision` (a59446e2): `97-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure a59446e2` for the reconcile
- `docs(99-13): note the decisions the phase amends` (8e982f5d): `97-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure 8e982f5d` for the reconcile
- `docs(99-13): state the small finds' behaviours and invariants` (4173268a): `97-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure 4173268a` for the reconcile

delta: `unchanged` gains the react and devtools source files the phase edits. The three core files of `fa4f4053` are among phase 97's ten edited files, so they add nothing. `net-held` gains the devtools test files the phase edits. `records --close` reads the bumped spec documents, their notes and the ids this phase reserves as phase 97's own, with `pnpm spec:verify:strict` red only between `8b52d1ee` and `a59446e2`. `shape` and `base-pins-held` are unmoved: `[signature-row-leaf]` and `LeafRowAgreement.test.ts` read as at phase_base.

## Phase 98

| Run | Observed at HEAD | Ledger row at phase_base | Row with the landed moves applied |
| --- | --- | --- | --- |
| `98-check.mjs base` | exit 0: base: phase_base 1e791b0316ed1472d651d7ee6d9732e75dd9cf97 descends from 96e3c47a with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept; th… | exit 0, "base: phase_base 1e791b0316ed1472d651d7ee6d9732e75dd9cf97 descends from 96e3c47a with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept; the table holds 37 rows, 28 required and 9 optional" | unmoved |
| `98-check.mjs unchanged` | exit 1: packages/core/src/SignatureMatch.ts differs from phase_base | exit 0, "unchanged: 268 file(s) of 32 path(s) equal phase_base, 12 file(s) with an allowance changed only through the commits allowed to change them, 7 with none changed only through review fixes the disposition names" | exit 1, 21 reasons |
| `98-check.mjs net-held` | exit 0: net-held: 269 test files of phase_base under packages/core/test, packages/http/test, features byte-identical, none deleted or renamed; packages/core/test/Missin… | exit 0, "net-held: 269 test files of phase_base under packages/core/test, packages/http/test, features byte-identical, none deleted or renamed; packages/core/test/MissingResourceName.test.ts, packages/core/test/PortAccess.tst.ts, packages/http/test/QadiHttpError.test.ts as the characterisation commits left them" | unmoved |
| `98-check.mjs rows --close` | exit 1: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md lists 0 of the 1 copies of the title FixtureJudgementMembers.tst.ts gained: the members each f… | exit 0, "rows: 682 base titles of 16 files, each with its fate, every assertion and literal kept or named, none open in a changed file, the added titles listed" | exit 1, 351 reasons |
| `98-check.mjs shape` | exit 0: shape: packages/core/src is at the keyed stage, as the history reaches | exit 0, "shape: packages/core/src is at the keyed stage, as the history reaches" | unmoved |
| `98-check.mjs names` | exit 0: names: no call of readScoped or requireResourceId passes the leaf's name, MissingResourceId is built only in requireResourceId and DecisionHistory.ts reads no i… | exit 0, "names: no call of readScoped or requireResourceId passes the leaf's name, MissingResourceId is built only in requireResourceId and DecisionHistory.ts reads no isEvent(leaf.event)" | unmoved |
| `98-check.mjs typing --variant packages/core/test/PortAccess.tst.ts` | exit 0: typing: every base pin of packages/core/test/PortAccess.tst.ts maps to a pin of packages/core/test/PortAccess.tst.ts at the keyed landing with its expectation, … | exit 0, "typing: every base pin of packages/core/test/PortAccess.tst.ts maps to a pin of packages/core/test/PortAccess.tst.ts at the keyed landing with its expectation, and no other negative pin is there" | unmoved |
| `98-check.mjs records --close` | exit 1: .changeset/core-fixture-judgement-asks-read-members.md is a changeset added since phase_base besides the two the phase adds | exit 0, "records: changesets, decision, amendments, behaviours, sweep, upgrade as the lands branch states them, every reserved id written or named Unused and every changed spec document bumped once" | exit 1, 45 reasons |
| `98-check.mjs evidence --plan 05` | exit 0: evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, net-held, rows, rows-removed-assertion, shape, names, typing, bench, lan… | exit 0, "evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, net-held, rows, rows-removed-assertion, shape, names, typing, bench, landed, proof, records, records-decider-field, records-sweep, close, variant, seen-failing, evidence, scratch-clean seen failing under ## Plan 05" | unmoved |
| `98-check.mjs evidence --plan 06` | exit 0: evidence: earlier-subject, earlier-fixed-row, earlier-computed-unkeyed seen failing under ## Plan 06 | exit 0, "evidence: earlier-subject, earlier-fixed-row, earlier-computed-unkeyed seen failing under ## Plan 06" | unmoved |
| `98-check.mjs evidence --plan 09` | exit 0: evidence: pin-relationship, pin-custom, pin-signature, pin-any-acted, pin-results, subject-hit-span, scope-ignored, red seen failing under ## Plan 09 | exit 0, "evidence: pin-relationship, pin-custom, pin-signature, pin-any-acted, pin-results, subject-hit-span, scope-ignored, red seen failing under ## Plan 09" | unmoved |
| `98-check.mjs evidence --plan 10` | exit 0: evidence: k, l seen failing under ## Plan 10 | exit 0, "evidence: k, l seen failing under ## Plan 10" | unmoved |
| `98-check.mjs evidence --plan 12` | exit 0: evidence: d, f, g, h, j, i, m-slice seen failing under ## Plan 12 | exit 0, "evidence: d, f, g, h, j, i, m-slice seen failing under ## Plan 12" | unmoved |
| `98-check.mjs evidence --plan 14` | exit 0: evidence: m-keyed seen failing under ## Plan 14 | exit 0, "evidence: m-keyed seen failing under ## Plan 14" | unmoved |
| `98-check.mjs --self-test` | exit 0: self-test: 805 passed | exit 0, "self-test: 805 passed" | unmoved |
| `98-mutation.mjs --self-test` | exit 0: self-test: 232 passed | exit 0, "self-test: 232 passed" | unmoved |
| `98-earlier-checks.mjs --self-test` | exit 0: self-test: 78 passed | exit 0, "self-test: 78 passed" | unmoved |

Moves applied:

- `refactor(99-07): delete the developer-signal table's unread resolution column` (1a099dcb): `98-check.mjs unchanged`, `98-check.mjs rows --close`
  > earlier: refactor(99-07): delete the developer-signal table's unread resolution column 1a099dcbd263bcad3c732452ee20d6f85c45c48e differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignals.test.ts: differs from its base text at line 3", beside the test commit's two differences, which it carries (the 91 reason for DeveloperSignalReporters.test.tsx and 98-check.mjs rows --close at exit 1) (carried to the reconcile, not fixed here)
- `refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts` (8b52d1ee): `98-check.mjs unchanged`, `98-check.mjs rows --close`
  > earlier: refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts 8b52d1ee4486e1b9135ae3f57124c26920b1b8af differs, beside the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reasons "packages/react/test/DeveloperSignals.tst.ts: differs from its base text at line 17" and "packages/react/test/SeededQuestion.test.ts: differs from its base text at line 8", and for each of Hydration.test.ts, Hydration.tst.ts, HydrationCounts.test.ts, HydrationPayload.test.ts, UntrustedSeams.test.ts the unexpected reason "packages/react/test/<file>: changed by 8b52d1ee44 \"refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)", where the ledger's move predicts those five held; 97-check.mjs records --close gains the unexpected reason "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1." (the overview's 1.151 entry cites CCR-QD-491, which the CCR register holds only from the records plan, so its coverage check fails); every other run that moved (93-check.mjs shape and records, 94-check.mjs records, 96-check.mjs unchanged, records and net-held, 97-check.mjs unchanged and 98-check.mjs unchanged) moved as the ledger predicts (carried to the reconcile, not fixed here)
- `refactor(99-09): build every pre-build store with one idle store` (3ddce86e): `98-check.mjs unchanged`, `98-check.mjs rows --close`
  > earlier: refactor(99-09): build every pre-build store with one idle store 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35 differs, beside the twelve of the test commit, which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/model/ExternalStore.test.ts: differs from its base text at line 8", and 98-check.mjs rows --close, still at exit 1, now names ExternalStore.test.ts's base title makeExternalStore first (13 differences; carried to the reconcile, not fixed here)
- `fix(99-09): a pre-build snapshot is the built feed's own value` (8ee4d44c): `98-check.mjs unchanged`
  > earlier: fix(99-09): a pre-build snapshot is the built feed's own value 8ee4d44cd8a7e844a88c43fcf9cdf97dd551ef2b adds no difference: it carries the thirteen of the refactor commit (carried to the reconcile, not fixed here)
- `refactor(99-10): state each stopped feed's copy in its row of the box's table` (fe2938b0): `98-check.mjs unchanged`, `98-check.mjs rows --close`
  > earlier: refactor(99-10): state each stopped feed's copy in its row of the box's table fe2938b06454e9c235b5ab454cf51b75b18679e7 differs, beside the thirteen of the test commit, which it carries: 87-pinned-check.mjs gains the unexpected reason "packages/devtools/test/react/Simulator.broke.test.tsx: differs from the commit that added it at line 25" and 91-pinned-check.mjs --all-applied gains "packages/devtools/test/react/Simulator.broke.test.tsx: differs from its base text at line 25"; 98-check.mjs rows --close, still at exit 1, still names ExternalStore.test.ts's base title makeExternalStore first (15 differences; carried to the reconcile, not fixed here)
- `refactor(99-11): ask each port with the leaf members the judgement read` (fa4f4053): `98-check.mjs unchanged`
  > earlier: refactor(99-11): ask each port with the leaf members the judgement read fa4f4053b1d6236ca46e94bd2f95310cd10b165e adds no difference: it carries the fifteen of the test commit; every Phase 97 and Phase 98 run that reads DecisionHistory.ts, SignatureHistory.ts or SignatureMatch.ts matches the row the move predicts (carried to the reconcile, not fixed here)
- `chore(99-12): add the react, devtools and core changesets` (a5e8c876): `98-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure a5e8c876` for the reconcile
- `test(99-07): pin when each entry point resolves its reporter` (a2fe6078): `98-check.mjs rows --close`
  > earlier: test(99-07): pin when each entry point resolves its reporter a2fe6078c05abf18cacac8bedfb28d30275bd4aa differs: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/react/test/DeveloperSignalReporters.test.tsx: changed by a2fe6078c0 \"test(99-07): pin when each entry point resolves its reporter\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)"; 98-check.mjs rows --close exits 1, not 0: ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md has 0 rows for the base title of DeveloperSignalReporters.test.tsx: makeQadiAtoms: onHydrationMismatch and onGateIdCollision" (carried to the reconcile, not fixed here)
- `test(99-08): pin the hydration vocabulary's shapes at the package root` (a572f58d): `98-check.mjs rows --close`
  > earlier: test(99-08): pin the hydration vocabulary's shapes at the package root a572f58d01f099b1a4e4a37758ea9afa85da66af adds no difference: it carries the three differences of the 99-07 commits (the 91 reasons for DeveloperSignals.test.ts at line 3 and DeveloperSignalReporters.test.tsx, and 98-check.mjs rows --close at exit 1), and the predicted move of 96-check.mjs comments (89 files to 90) is the run measured (carried to the reconcile, not fixed here)
- `refactor(99-08): declare the seed lookup beside the seed slot` (b2bc48d2): `98-check.mjs rows --close`
  > earlier: refactor(99-08): declare the seed lookup beside the seed slot b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f adds no difference: it carries the eleven of the vocabulary commit, and the predicted move of 93-check.mjs shape (the seed lookup's lines in SeededQuestion.ts) is the run measured (carried to the reconcile, not fixed here)
- `test(99-09): pin each pre-build snapshot against the built feed's own` (203c370c): `98-check.mjs rows --close`
  > earlier: test(99-09): pin each pre-build snapshot against the built feed's own 203c370c5c608be8620b662cf9754fb116ea45e7 differs, beside the eleven of the 99-07 and 99-08 commits (the 91 reasons for DeveloperSignals.test.ts at line 3, DeveloperSignalReporters.test.tsx, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8 and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1), which it carries: 91-pinned-check.mjs --all-applied gains the unexpected reason "packages/devtools/test/react/useSimulationSession.test.tsx: differs from its base text at line 20", and 98-check.mjs rows --close, still at exit 1, now names PreBuildSnapshot.test.ts's titles first (12 differences; carried to the reconcile, not fixed here)
- `test(99-10): pin every string, test id, focus target and role of both stop notices` (4c219251): `98-check.mjs rows --close`
  > earlier: test(99-10): pin every string, test id, focus target and role of both stop notices 4c2192518882d00d023caf7c061c7ef1a002eb83 adds no difference: it carries the thirteen of the 99-09 commits (the 91 reasons for ExternalStore.test.ts at line 8, useSimulationSession.test.tsx at line 20, DeveloperSignals.test.ts at line 3, DeveloperSignals.tst.ts at line 17, SeededQuestion.test.ts at line 8, DeveloperSignalReporters.test.tsx and the five 8b52d1ee44 files, 97-check.mjs records --close at exit 1 and 98-check.mjs rows --close at exit 1; carried to the reconcile, not fixed here)
- `test(99-11): pin the members each fixture judgement asks with` (7af98239): `98-check.mjs rows --close`
  > earlier: test(99-11): pin the members each fixture judgement asks with 7af982391e770aad8fa9601913700236ba09f73f differs, beside the fifteen of the 99-10 commits, which it carries: 98-check.mjs rows --close, still at exit 1, now names first the title FixtureJudgementMembers.tst.ts gained, "the members each fixture judgement asks with", which 98-ROWS.md does not list (15 differences; carried to the reconcile, not fixed here)
- `docs(99-13): record the small-finds decision` (a59446e2): `98-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure a59446e2` for the reconcile
- `docs(99-13): note the decisions the phase amends` (8e982f5d): `98-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure 8e982f5d` for the reconcile
- `docs(99-13): state the small finds' behaviours and invariants` (4173268a): `98-check.mjs records --close`
  > no `- earlier:` record: measured on the landed commit by `--measure 4173268a` for the reconcile

delta: `unchanged` gains the react and devtools source files the phase edits, plus `SignatureMatch.ts` and the two judgement files outside phase 98's allowances (`fa4f4053`). `rows --close` holds every title of a test file changed since phase 98's base to `98-ROWS.md`, and `99-ROWS.md` records those titles. Its stderr is cut at 65,536 bytes, so its row holds the lines that fit. `records --close` reads the bumped spec documents and the three new changesets as phase 98's own. `shape`, `names`, `typing` and `net-held` are unmoved, so INV-QD-441 and INV-QD-442 read as at phase_base.

