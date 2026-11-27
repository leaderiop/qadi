# Project Research Summary

**Project:** Qadi v1.12 "Arch Wave 17" (Phases 92-99, ARCH-139..146), Effect v4 authorization monorepo
**Domain:** internal architecture deepening (no new features). Devtools model, `@qadi/react` hydration/gates/signals, `@qadi/audit` admission, `@qadi/core` port reads and leaf verdicts.
**Researched:** 2026-11-27 (base `arch-wave-17` off `main` at `866622ef`; every line number is against that commit and must be re-read at each phase base)
**Confidence:** HIGH for repo mechanics, importer lists and madge verdicts (each was run). MEDIUM for the exact interface names of 93, 95, 97, 98 and for Phase 98's outcome (open by design, D5).

Inputs: `STACK.md`, `FEATURES.md`, `ARCHITECTURE.md`, `PITFALLS.md` (this directory) and `.planning/phases/_WAVE17-CONTEXT.md` (decisions D1-D6 locked). Where a researcher file and the context file disagree, "Corrections to _WAVE17-CONTEXT.md" lists the fix. Where researchers disagree with each other, "Where the researchers disagree" lists it and leaves the call to the discuss step unless D1-D6 decide it.

## Executive Summary

Wave 17 is eight serial deepenings. Each removes a restated rule, a duplicate guard, a pass-through or an impossible state. There is no live defect to fix. The stack is fixed: no dependency, no version bump, no new tool, no new `exports` key. Every trap is gate-shaped, not type-shaped:
- madge counts `import type` (and `import { type X }`, and `export type {} from`) as an edge, so a correct move can fail `pnpm circular`.
- Budgets in `scripts/check-house-style.mjs` are exact counts mirrored in AGENTS.md tables.
- `check-api-surface` and `surface-diff` are presence/kind checks. They will not notice a changed signature or a wrong `Source` cell.
- Stryker covers only some of the touched files and does not run in `check:pr`.

Recommended approach: keep D3's order 92 -> 99, which satisfies every dependency edge. Every phase does the following:
- Opens with a characterisation written green against its base.
- Moves before it deletes.
- Runs `pnpm circular` after each move (about 1.3 s).
- Records a per-file Stryker comparison (XC-05) where a config covers the file.

Only Phase 97 is Breaking (public `SignatureAnswer`, `signatureAnswerFromSignatures`, `actedAnswerFromEvents`). Phase 99 moves the homes of four public type names without changing them. Phase 98 may legitimately close with no code. FEATURES' viability verdict is that the full "one read keyed by leaf tag" is not viable under AGENTS.md section 5 and ADR-QD-203 without amending both, and the payoff is small. The cheap slice (state the `MissingResourceId` name once) is viable.

Key risks:
1. A cycle from a type-only import: 92 (`Gates.ts` <-> `GatesFeed.ts`), 97 (port module -> `LeafNeeds.ts`), 99 (`HydrationEvent` <-> `DeveloperSignals`).
2. Tests that cannot fail: bare negative pins on Effect-returning functions, "RED" for a pure refactor, expectations computed by the code under test, metric deltas replaced by event values so the counter side loses its only check.
3. A budget or spec table edited on one side only.
4. Stryker blind spots: `HydrationEngine.ts`, `GateWriter.ts`, `useGate.ts`, `DeveloperSignals.ts`, `StoppedBox.tsx` and every new file have no baseline.

Mitigation is procedural and per phase: characterisation first, a scratch-clone madge verdict recorded, a row ledger for deleted tests, budget and table edits in one commit, and a named scratch variant that turns each new check red.

## Key Findings

### Recommended Stack (STACK.md)

No change. Installed versions, read from the tree:
- effect 4.1.2
- @effect/vitest 4.1.2
- react 19.3.1
- typescript 7.0.2 (`tsc`), and TS 6.0.3 for tstyche only
- tstyche 7.2.5
- vitest and coverage-v8 5.1.0
- Stryker 10.1.1
- madge 8.0.0 (no `.madgerc`)
- oxlint

**Facts that change planning:**
- `pnpm circular` is `madge --circular --extensions ts,tsx packages/*/src`. It covers 246 files and is clean at `866622ef`. It sees only intra-package edges, and tests are not scanned.
- tstyche compiles with TS 6.0.3. `pnpm test:tstyche` runs twice (floatingEffect off, then on), so a pin passing under `tsc` can differ.
- `Effect.fn(name)` fixes its span name at definition, so a read keyed by tag at call time cannot name its span through it. It costs about 2.7-2.9 us per call over `fnUntraced`. `Effect.withSpan` still allocates an `Error` unless `captureStackTrace: false`.
- Metric registry: a conformance test must read the default registry (`Metric.value(hydrationDroppedTotal.X)` or `valueUnsafe(Context.empty())`) and read deltas. It must never use a fresh `MetricRegistry`, because off-fiber writes ignore it.
- Mutation does not run in `check:pr`. XC-05 is a manual per-phase procedure: base `NN-mutation-base.json`, re-take after review. The `reports/` directories are stale, so never use them as a base.
- Coverage floors: core 95, devtools `src/model` 95, everything else 90.

**What NOT to add:**
- No dependency.
- No `Effect.fnUntraced` (`UNTRACED_BUDGET` = `Walk.ts` 3).
- No `switch` (`SWITCH_BUDGET` = `Walk.ts` 1 + `Matcher.ts` 2).
- No `Record<string, unknown>`, `as`, `!` or `any`.
- No new `exports` key or subpath.
- No new `Schema.TaggedError` (budget 12).
- No module-scope `let` or `var`.
- No widening of a closed union.
- No `globalThis` registry for the Phase 94 mark.
- No release.

### Expected Features (FEATURES.md)

"Features" here are the interface a deepened module must deliver and the behaviour it must preserve.

**Must have (table stakes), by phase:**
- 92:
  - `joinQuestions` takes the `GatesSnapshot` closed unions.
  - `JoinInput`, `registryInput`, `askedInput` and `joinInputOf` are deleted.
  - The state "`gates` set and `failed` set" is unwritable.
  - The "unsampled" rule is stated once.
- 93:
  - Three event sets (dehydrate, hydrate, re-check), each with a required hook.
  - Planners are exported from `HydrationEngine.ts`, not the barrel, and asserted as values.
  - `dehydrateWith` is deleted and `dehydrateDecisions` survives.
  - One counter conformance test per side.
- 94:
  - `CodecMade.ts` and `UnwrittenRow.ts` are deleted.
  - The mark is module-local to `AuditEntry.ts` with one exported guard typed `entry is AuditEntry`.
  - `RowsRefusalCases` sits beside `NowRefusalCases` in `HostBatch.ts`.
  - `unwrittenRow`, `UnwrittenRow` and `LostWord` live in `AuditWriteOutcome.ts` over the real `UnwrittenStaging`.
- 95:
  - `makeConfigure` owns `held` and returns `configure` plus a `held()` reader.
  - `closed` is stated once.
  - "Unchanged two-field snapshot publishes nothing" is stated once via `sameFields`.
  - The `GatesFeed` failure-key memo is stated once.
- 96:
  - A closed `Record<GateKind, { wraps; grouped }>` sits beside `GateKind` in `GateWriter.ts`.
  - `GateIdentity.wraps` is removed.
  - `sameIdentity` compares `kind`, `atom` and `marker`.
  - Unreachable test rows are deleted.
- 97:
  - `LEAF_VERDICTS.HasSignature` takes `(leaf, signatures)`.
  - `askSignature` returns the signatures it read.
  - `signatureAnswerOf` and `SignatureAnswer` stop being a pass-through.
  - `Remedies.ts` reads the row's outcome through `isHeld`.
- 98:
  - A benchmark spike runs under ADR-QD-203's gate.
  - An ADR and CCR record the outcome (a rejection is acceptable).
  - The missing-resource name is stated once if it passes characterisation.
- 99:
  - (a) Pre-build placeholders are stated once.
  - (b) The hydration vocabulary moves into `HydrationEvent.ts`.
  - (c) `EntryFacts.resolved` and `Resolution` are deleted.
  - (d) The `StoppedBox` copy joins its `FEEDS` table.

**Should have (differentiators):**
- 92: one closed join input, so `JoinKey` and the join argument are one type.
- 93: per-side `Match.type` projections and per-side emitters.
- 94: `LostWord`, so `LostLabel["staging"]` is derived.
- 95: the prologue exposes `held()`.
- 96: derive `GateKind` from the facts table.
- 97: the acted twin.
- 98: description-derived leaf-tag facts.
- 99a: one `idleStore` helper.

**Defer:**
- 98 full unification, only if the spike passes the gate and section 5 is amended by ADR.
- Moving `ActedResult` and `RelatedResult` to a leaf module, so `LeafNeeds.ts` imports no port module.
- A shared `idleStore`.

**Anti-features (all phases):**
- Exporting a plan, guard, table or `GateIdentity` from a barrel.
- Adding fields to public `RegistryRead.Failed` or `AskedRead.Failed`.
- Re-exporting moved names "so imports keep working" (INV-QD-427).
- `instanceof` as the audit guard.
- A boolean "held" for Remedies (ADR-QD-189 rejected it).
- `Effect.fnUntraced` for port reads.
- Putting `readAttribute` in a keyed read, because its subject-hit path must emit no span.

### Architecture Approach (ARCHITECTURE.md)

Each phase is a move or fold inside existing seams. Package-private is enforced by the closed `exports` map (ADR-QD-099), not by the barrel alone. A public-name move re-groups barrel lines and needs a hand edit of the `spec/overview.md` `Source` cell. The named-barrel rule is one value group then one type group per module, in module-path then ASCII order, with no inline `type`. Gate 13 does not check `Source` cells.

**Major seams:**
1. Devtools gates join (`Gates.ts`, `DockModel.ts`, `GatesFeed.ts`). `JoinKey` stays `{feed, supplied, unsampled}` with `unsampled` already reduced. A raw status in the key recomputes on every status flip.
2. React hydration (`HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts`). Planners are exported in place. `hydrateDecisions -> atoms.hydrate -> hydrateWith` is untouched (ADR-QD-039/080).
3. Audit admission (`AuditEntry.ts`, `HostBatch.ts`, `AuditWriteOutcome.ts`). The mark is identity membership in a module-local `WeakSet`. It is a `const`, so it adds no `MODULE_STATE_BUDGET` row.
4. Devtools configure prologue (`ConfigurePrologue.ts`, `ExternalStore.ts` and three feeds). The held cell lives in the prologue and ADR-QD-192's write-before-steps order is preserved.
5. React gate facts (`GateWriter.ts`, which is React-free per ADR-QD-140, and `useGate.ts`).
6. Core leaf verdicts (`SignatureMatch.ts` leaf, `LeafNeeds.ts`, `PortAccess.ts`, `Walk.ts`, `Remedies.ts`).
7. Core port reads (`PortAccess.ts`, port descriptions). `readPort`, `readScoped`, `scopedCall` and `servePortRead` stay.

### Critical Pitfalls (PITFALLS.md; per-phase entries are in the phase blocks)

1. **A check that cannot fail (X-1):**
   - A bare negative tstyche pin on an Effect-returning function. Phase 98's `PortAccess.tst.ts` has 6 pins; move them to `paramsOf` or `Params<>` with a positive twin.
   - "RED" for a pure refactor. Use base-green characterisations with declared flips, or a scratch variant recorded in `NN-RED-EVIDENCE.md`.
   - Expectations computed from the row under test. Write literals per tag or kind.
   - Every `NN-check.mjs` carries a `--self-test`.
2. **A type-only import is a cycle (X-2):** measure each fold on a scratch clone, record the verdict, replay on the real tree, and run `pnpm circular` after each fold commit.
3. **Budgets move on one side only (X-3):** edit the script constant, the `_NAMES` guard, the AGENTS.md table and the `[...-table]` input in one commit. Run `pnpm lint` after every task that touches a budgeted token.
4. **Mutation blind spots (X-4):**
   - Record the base after the previous phase's post-review score.
   - Add tests at the new seam before deleting the old ones.
   - A new file has no base, so hold it to no `Survived` and no `NoCoverage`.
5. **Deleted versus moved test rows (X-5):** keep a row ledger `NN-ROWS.md`. A deleted row needs the refusing type pinned.
6. **Spec register drift (X-6, X-7):**
   - Use reserved ids only and never run `next-id.mjs`.
   - Amend ADRs with dated notes.
   - Test titles quoted in spec are references (97).
   - No gate checks that a public change has a changeset.
7. **Serial staleness (X-8):** 99 stales 93, 95 and 96. Copy v1.11's earlier-checks ledger to 99. Phase scripts take line ranges from `git diff <phase-base>`, never absolute lines.

## Implications for Roadmap

Keep D3's order: eight phases, one per ARCH id, strictly serial. Each phase ends with the same close:
- `pnpm check:pr`.
- A per-file Stryker compare where covered.
- `git diff <base> -- packages/*/src/index.ts` explained.
- A CCR row stating "changeset: none/patch/Breaking" and naming unused reserved ids.

### Madge verdicts (every move; run on scratch copies, ARCHITECTURE experiments 1-8 plus STACK probes)

| Phase | Move | Verdict | Rule for the plan |
|---|---|---|---|
| baseline | real tree | clean, 246 files, 68 resolver warnings | `import type`, `import { type X }` and `export type {} from` each close a cycle (probed) |
| 92 | `Gates.ts` imports `GatesSnapshot`/`RegistryRead`/`AskedRead` from `GatesFeed.ts` | **CYCLE** (2: `Gates > GatesFeed`, `Diagnostics > Gates > GatesFeed`) | forbidden even as `import type` |
| 92 | the three unions declared in `Gates.ts`, `GatesFeed.ts` imports them | clean | recommended home. Alternative: a new leaf or join module importing both, equally acyclic |
| 92 | `Gates.ts` calls `isUnsampled` from `DiagnosticsFeed.ts` | **CYCLE** (`Gates > DiagnosticsFeed > Diagnostics > Gates`; PITFALLS X-2, read not run) | export the fold from `Gates.ts`. Do not import the feed's predicate |
| 93 | export planners in place; per-side types in `HydrationEvent.ts` | no edge added; acyclic by construction | do not move to a new `HydrationPlan.ts`, because it needs the engine-private `HydrationSeedLookup` |
| 94 | delete `CodecMade.ts` and `UnwrittenRow.ts`, re-point importers | clean (22 files); only edges removed | leave no type re-export behind |
| 95 | state moves between functions | no new edge | `pnpm circular` as last verify |
| 96 | table moves within existing edge `useGate.ts -> GateWriter.ts` | no new edge | keep `react` out of `GateWriter.ts` by hand; no script enforces it |
| 97 | `SignatureHistory.ts` imports `LEAF_VERDICTS` from `LeafNeeds.ts` | **CYCLE** `LeafNeeds > SignatureHistory` | never compute the outcome from a port module through `LeafNeeds` |
| 97 | outcome and row in leaf `SignatureMatch.ts`; `LeafNeeds.ts` imports it and drops its `SignatureHistory.ts` import | clean | recommended signature shape |
| 97 | acted twin: new leaf `ActedMatch.ts` (`ActedResult`, `ActedOutcome`, `actedRow`) imported by `LeafNeeds.ts` and `DecisionHistory.ts` | clean | optional; see disagreement 3 |
| 98 | table in `PortAccess.ts` or a sibling; description-side name fact | no new edge expected | a sibling importing back `readScoped` is the one way to make a cycle; run madge after any new file |
| 99 | `HydrationEvent.ts` drops every `DeveloperSignals.ts` import; `DeveloperSignals.ts` imports the four moved types; `HydrationSeedLookup` in `SeededQuestion.ts` | clean (20 files), **only in that direction** | any leftover import in `HydrationEvent.ts` (`reporterFor`, `contain`) re-closes the cycle |

### Public-surface and changeset table

Baseline `node scripts/check-api-surface.mjs`: 943 exports, 9 packages. All packages are at 0.12.0 in one `fixed` changeset group, so a Breaking changeset is a `minor`.

| Phase | Public names change | api-surface | Changeset | Notes |
|---|---|---|---|---|
| 92 | No. `RegistryRead`, `AskedRead` and `GatesSnapshot` keep shape. If declarations move to `Gates.ts`, barrel groups and overview `Source` cells move | 943 | `@qadi/devtools` patch, "No export changes" | `joinQuestions` is not exported (`surface.tst.ts:176` pins it) |
| 93 | No | 943 | `@qadi/react` patch | `dehydrateDecisions` and `hydrateDecisions` stay. `dehydrateWith`, planners, `HydrationEvent` and `HydrationHooks` are not in the barrel |
| 94 | No | 943 | `@qadi/audit` patch | `CodecMade.ts` and `UnwrittenRow.ts` were never in the barrel |
| 95 | No | 943 | `@qadi/devtools` patch | |
| 96 | No (`GateKind` unchanged) | 943 | `@qadi/react` patch | table and `GateIdentity` stay private |
| 97 | **Yes, `@qadi/core`** | 943 -> about 945 (range 942-946; decide at discuss) | **`@qadi/core` Breaking minor** + `@qadi/devtools` patch + upgrade-guide `## 0.13: ...` entry in `apps/website/src/content/docs/docs/reference/upgrading.md` | `SignatureAnswer` (`index.ts:571`, overview `:292`), `signatureAnswerFromSignatures` (`:563`, `:279`) and `actedAnswerFromEvents` (`:84`, `:276`) change. Outcome types and `isHeld` must be exported, or `.d.ts` emission hits TS2883. Also edit `core/test/surface.test.ts` value lines, `SignatureHistory.tst.ts:16` and the gate-14 consumer probe |
| 98 | No (`PortAccess.ts` not in barrel) | 943 | `@qadi/core` patch if code lands; none if closed as a rejection | edits AGENTS.md section 6's `NOT_CALLABLE_PIN_BUDGET` row for `PortAccess.tst.ts` (and possibly section 5) if pins move |
| 99 | Names stay, **homes move**: `HydrationDrop` and `HydrationDropReporter` (`index.ts:20`), `HydrationMismatch` and `HydrationMismatchReporter` (`index.ts:42-43`) -> `./HydrationEvent.ts` | 943 | `@qadi/react` patch + `@qadi/devtools` patch, "No export changes" (precedent `audit-named-barrel.md`) | run `node scripts/surface-diff.mjs snapshot` then `compare`; it catches a value turned type-only. Hand-edit overview `Source` cells |

Only Phase 97 needs the Breaking changeset. Gate 13 is presence-only and `surface-diff` compares kind only, so a changed return type passes both. Only these catch it:
- typecheck
- the compiled ` ```typescript ` spec fences (`06-services.md:536` names `SignatureAnswer`)
- the `SignatureHistory` and `LeafNeeds` tests

### Stryker coverage per touched file

| Config | Scope | Touched files by phase | Baseline possible? |
|---|---|---|---|
| `stryker.devtools.mjs` (`packages/devtools/src/model/**` only) | measured | 92: `Gates.ts`, `DockModel.ts` (score 1 since v1.8), `GatesFeed.ts` if touched. 95: `ConfigurePrologue.ts`, `ExternalStore.ts`, `TimelineFeed.ts`, `DiagnosticsFeed.ts`, `GatesFeed.ts`. 97: `Remedies.ts`. 99a: `DiagnosticsFeed.ts`, `TimelineFeed.ts`, maybe `ExternalStore.ts` | yes |
| `stryker.audit.mjs` (all `audit/src` except `index.ts`) | measured | 94: `AuditEntry.ts`, `HostBatch.ts`, `ArchiveFacts.ts`, `Retention.ts`, `AuditWriteOutcome.ts`, `AuditWriteReport.ts`, plus the deleted `CodecMade.ts` and `UnwrittenRow.ts` | yes. Deleted-file mutants vanish under `90-mutation.mjs`'s removed-mutant rule, but a new open mutant never passes. `CodecMade.ts`'s one static mutant was killed by hand in ADR-QD-202, and that kill must move to `AuditEntry.ts` |
| `stryker.config.mjs` (all `core/src` except `index.ts`) | measured | 97: `LeafNeeds.ts`, `SignatureHistory.ts`, `SignatureMatch.ts`, `DecisionHistory.ts`, `PortAccess.ts` (51/51 since v1.11), `Walk.ts`. 98: `PortAccess.ts`, `Walk.ts`, `Predicate.ts`, port descriptions | yes. `LEAF_VERDICTS` and `LEAF_NEEDS` rows are module-scope tables hidden by `ignoreStatic`, so only tests that run them protect them |
| `stryker.react.mjs` (**six files**: `DecisionOutcome`, `QuestionBook`, `HydrationEvent`, `SweepScheduler`, `RegistryLease`, `RegistryOwner`) | measured | 93 and 99b: `HydrationEvent.ts` only | yes. Its `drop`/`project` arms are killed today by `HydrationEvent.test.ts` deltas, so keep that file intact |

**No baseline can exist** (state "unmeasured" in the phase VALIDATION and rely on characterisation rows plus the row ledger):
- React: `HydrationEngine.ts`, `GateWriter.ts`, `useGate.ts`, `DeveloperSignals.ts`, `SeededQuestion.ts`, `QadiAtoms.ts`.
- Devtools react: `StoppedBox.tsx`, `QuestionsPanel.tsx`, `useSimulationSession.ts`, `TimelineNotice.tsx`, `DiagnosticsNotice.tsx`, `useStopNotice.ts`.
- Every file created by this wave: a possible `GatesRead.ts` or join module in 92, `ActedMatch.ts` in 97, any new react leaf in 96. A new file is held to no `Survived` and no `NoCoverage`.

Plan-time decisions:
- Whether to add `HydrationEngine.ts` to `stryker.react.mjs` after 93 makes the planners the asserted surface. It costs run time and lowers the score floor on a 777-line file.
- 96's gate-kind facts are rendering metadata. Leave them out and say so.

Mutation mechanics:
- `ignoreStatic` skips module-scope mutants.
- `perTest` means a retargeted test that never executes the moved function leaves it with no killers.
- No type-check runs, so type-only changes are invisible.

### Phase 92: The gates join reads the feed's closed unions (ARCH-139, devtools)
**Rationale:** first in rank. It produces the consumer shape that 95 later feeds. **Reserved:** ADR-205, CCR-484, BEH-796..800, INV-429..430.

**Delivers:**
- `joinQuestions` over `{ feed: GatesSnapshot, supplied, unsampled }`.
- `registryInput`, `askedInput`, `joinInputOf` and `JoinInput` are deleted.
- `RegistryRead` and `AskedRead` are decided by two module-scope `Match.type` (`tagsExhaustive`).
- "Failed registry means no instances and `asking: undefined`" is the `Failed` arm's alone.
- The rule "unsampled only matters with nothing supplied and withholds the thunk's read" is stated once. Export the fold from `Gates.ts` and do not import `isUnsampled` from the feed.

**Madge:** types into `Gates.ts` (clean), or a join module that imports both. Never `Gates.ts` -> `GatesFeed.ts`.

**Avoids:**
- 92-A: join precedence silently changed.
  - The order is questions read, then thunk failure, then unsampled, then absent.
  - `AskedRead.Read` is withheld while unsampled, but `Failed` is not.
  - A supplied list makes both moot.
- 92-B: `JoinKey` stays `{feed, supplied, unsampled}` with no optional field, and the same `GatesSnapshot` reference when nothing changed. Write the test "a `Starting -> Live` flip with supplied questions publishes nothing" green on base first.
- X-5:
  - The `Gates.test.ts:402` "both set" row becomes a `Gates.tst.ts` pin that the state does not compile.
  - The sibling rows at `:354` and `:366` keep their meaning as `RegistryRead.Failed` rows.
- Named-barrel regrouping if the types move.
- No field added to public `Failed` members.
- The join is not moved into `GatesFeed.ts` (ADR-QD-162/169, INV-QD-343/357).

**Tests that change:** `Gates.test.ts` (19 `joinQuestions(` calls, 21 references), `Lens.adapter.test.tsx` and `Lens.questions.characterisation.test.tsx`. `questionsPanelInput.ts` and `DockModel.test.ts:1349` only mention it in comments.

### Phase 93: Hydration is tested through its plan (ARCH-140, react)
**Rationale:** must precede 99b, which edits the same `HydrationEvent.ts`. **Reserved:** ADR-206, CCR-485, BEH-801..805, INV-431..432.

**Delivers:**
- `planDehydration` returns `{ payload, events }` and `planHydration` returns `HydrationPlan { initialValues, events }`. These are the names as found, not `{value, events}`.
- Both are exported from `HydrationEngine.ts` for tests and unreachable via the barrel or `exports` (ADR-QD-099).
- **Three** closed event unions, each with a required (possibly `undefined`) hook:
  - dehydrate: `Dehydrated | LeftOut`
  - hydrate: `PayloadRefused | EntriesDropped | Seeded`
  - re-check: `Rechecked`, emitted by `SeededQuestion.ts:231` and never by a plan
- One hoisted `project` `Match.type` per side, and per-side emitters.
- `dehydrateWith` is deleted, `dehydrateDecisions` (public) survives, and `hydrateWith` stays.

**Madge:** no edge added.

**Avoids:**
- 93-A:
  - A "required" hook is still `| undefined`, so pin that every tag of a side reaches its slot.
  - A hydrate-side set must not claim `Rechecked`.
  - Scan that only `HydrationEngine.ts` imports the planners. ADR-QD-078 is reopened by amendment, and ADR-QD-099 must not be weakened.
- 93-B: asserting events as values removes the only test of counters, emission order and "counted before announced".
  - Keep one conformance table per side via `Metric.value(hydrationDroppedTotal.X)`.
  - Add an ordering row and a throwing-reporter row.
  - Scratch variants: drop one `updateUnsafe`, swap `Math.max(1, entries.length)`, announce before counting.
- 93-C: the public name, its TSDoc contract and the `"dehydrateDecisions"` string in `reporterFor` stay. Do not merge `hydrateWith` with `hydrateDecisions`.
- X-1.4: read deltas only, never a fresh `MetricRegistry`, and no `it.concurrent`.
- No metric re-declaration or id literal in tests. The `METRIC_ID_LITERAL_BUDGET` rows are in `HydrationMetrics.test.ts` (5).
- Wrong-side pins use `not.toBeAssignableTo`. They are not callable pins, so no budget row. Run them under both TS versions.

**Tests that change:**
- 13 `Hydration*` files (10 test and 3 `.tst`, 4,445 lines). Four read metric deltas, plus `DeveloperSignalReporters.test.tsx:162`.
- Three retarget off `dehydrateWith`: `HydrationEngine.test.ts` (17 refs), `HydrationDropEvents.test.ts` (8) and `HydrationSeedFields.test.ts` (4). A CHANGELOG mention also names it.
- A new plan test.
- `HydrationCounts.test.ts` and `HydrationEvent.test.ts` keep the counter side.
- BDD (`features/features/hydration-counts`) imports only the public barrel.

### Phase 94: Fold the cycle-dodge files (ARCH-141, audit)
**Rationale:** independent of every other phase, LOW-MEDIUM. **Reserved:** ADR-207, CCR-486, BEH-806..810, INV-433..434.

**Delivers:**
- `markCodecMade` is private to `AuditEntry.ts` with the `WeakSet` (a module-private `const`).
- One exported guard `isCodecMade(entry: unknown): entry is AuditEntry`. It removes `HostBatch.ts:75` `isCodecMadeRow`.
- `RowsRefusalCases` sits beside `NowRefusalCases` in `HostBatch.ts`. Re-point its importers `ArchiveFacts.ts:36`, **`Retention.ts:29`** and `test/HostBatch.tst.ts:16`.
- `unwrittenRow`, `UnwrittenRow` and `LostWord` move into `AuditWriteOutcome.ts`, typed by the real `UnwrittenStaging`. `UnwrittenTag` is deleted.
- `CodecMade.ts` and `UnwrittenRow.ts` are deleted.
- The one-copy-per-loaded-module limit is stated once, beside the `WeakSet`.

**Madge:** acyclic (experiment 4), proven per fold, no edge added.

**Avoids:**
- 94-A:
  - The guard stays `WeakSet.has` identity membership, never `instanceof`. No `let`, no `globalThis`.
  - Keep the foreign-row characterisations green unchanged.
  - Add `Object.create(AuditEntry.prototype)` and `structuredClone(row)` rows if absent.
  - Scratch variant: swap `has` for `instanceof`.
- 94-B: `.d.ts` naming (TS2883) and gate 14 check 3c.
  - Run `pnpm build` and `pnpm spec:package` after each fold.
  - Keep the `LostWord`-equals-`LostLabel["staging"]` row.
- X-1.6: make `UnwrittenRow.tst.ts` row 1 non-tautological, so it fails if the parameter widens to `{ _tag: string }`.
- M-1 and M-2: stale comments. A file rename edits `traceability.md` and the callable-pin table together. `AuditWriteOutcome.tst.ts` keeps its 3 callable pins.

**Spec re-pointing (computed):**
- `invariants.md`: 3391, 4046, 4629, 4641, 4956.
- `traceability.md`: 273, 321, 322, 925.
- `behaviors/33-audit-pipeline.md`: 669, 1225, 1291, 1329.
- ADR-161 D3, ADR-190, ADR-202 D1 (amend) and ADR-204's fold table.
- Comments in `AuditArchive.ts:154`, `ArchiveFacts.ts:27/137/144`, `Retention.ts:47/51`, `AuditEntry.ts:68` and `AuditWriteOutcome.ts:106`.

### Phase 95: The configure prologue owns the held input (ARCH-142, devtools)
**Rationale:** after 92 and before 99a. The real overlap is the `GatesFeed.ts` head (92) versus body (95), and only if 92 edits that file. **Reserved:** ADR-208, CCR-487, BEH-811..815, INV-435..436.

**Delivers:**
- `makeConfigure` returns `configure` plus a `held()` reader. The rule is reduced to `{ initial, closed, complete, same }` and `hold` is removed. The prologue writes the cell between `same` and the steps.
- `closed` is stated once (`runs.closed`).
- An `ExternalStore` helper for "set only if fields moved", used by `DiagnosticsFeed.show` and `GatesFeed.publish`.
- One "keep previous value when the failure key is the same" helper in `GatesFeed.ts` for `readRegistry` and `readAsked`, with the key stored by the caller.
- The three `let held` declarations go.

**Madge:** no new edge.

**Avoids:**
- 95-A:
  - Write-before-steps, so a configure nested in a step decides.
  - The gates `same` keeps `sameFields(a, b) && watchFailure === undefined` as a callback.
  - Diagnostics keeps `sameFieldsOrAbsent`.
  - Feeds still read `held` outside `configure` via the reader.
  - Do not reorder the run's finalizer.
  - Scratch variant "write `held` after the steps" must turn the nested row red.
- 95-B:
  - Compare the failure **key**, never `reason` (a per-throw stack).
  - Keep the previous object reference.
  - The memo is cleared each read, so failure -> success -> same failure publishes again.
  - Table: 2 sources x {same twice, different, failure-then-success, throwing `name` getter}.
- 95-C: compare the parts and construct the snapshot only on change. `sameFields` allocates (`Object.entries` and a `Map`), so say so in the ADR and measure `show` on a per-interval poll.
- Anti-features:
  - No `key` on public `Failed`.
  - The cadence fork stays in `GatesFeed` (ADR-QD-200 D4, BEH-QD-733).
  - `DockModel.configure` is untouched (seven steps, ADR-QD-191/194).
  - No deep equality.

**Tests:** `ConfigurePrologue.test.ts` (161 lines) is rewritten for the new interface, and `ConfigureRule.test.ts` and `ConfigureInputs.tst.ts` follow. The three feed configure tests stay untouched and green as the net. Do `GatesFeed.ts` last inside the phase.

### Phase 96: Gate-kind facts beside `GateKind` (ARCH-143, react)
**Rationale:** independent, LOW. **Reserved:** ADR-209, CCR-488, BEH-816..820, INV-437..438.

**Delivers:**
- A closed `Record<GateKind, { wraps; grouped }>` in `GateWriter.ts` (React-free, ADR-QD-140), read by `reconcile` (`identity.kind`) and `useGates`.
- `GateIdentity.wraps` and its `sameIdentity` term are removed.
- The "only `Can`/`Cannot` wrap" sentence is stated once, and the `GateInstance.element` doc points at the record.
- Unreachable rows are deleted.

**Madge:** no new edge (`useGate.ts -> GateWriter.ts` exists).

**Avoids:**
- 96-A and X-5:
  - The `wraps: true` element rows at `GateWriter.reconcile.test.ts:135/142/150` become `kind: "Can"`. They are not deleted, or "non-wrapping registers undefined even when the marker holds an element" passes for the wrong reason.
  - Delete only the `["wraps", { wraps: true }]` row at `:337/:344`.
  - Add a `useCan -> Can` kind-change row.
  - Rewrite, do not delete, the `keyof GateIdentity` pin in `GateWriter.reconcile.tst.ts:63/75/87`, and follow `GateWriter.test.tsx:27`.
- 96-B: a ninth kind must still be TS2741, so no `Partial` and no `Object.hasOwn` default. Pin `keyof typeof facts` equal to `GateKind` both ways.
- Expected values are literals, not read from the table (X-1.3).
- `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` stay green untouched.
- Stryker does not measure these files, so the row ledger is the evidence.
- Update ADR-QD-186 D3, ADR-QD-111, **ADR-QD-140 D3** and the `053-a-gate-can-be-found.md:81` mention.

### Phase 97: The signature answer goes into the one verdict row (ARCH-144, core + devtools)
**Rationale:** the wave's only Breaking phase, and the only one with a public cycle hazard. It must precede 98, because they share three files: `PortAccess.ts`, `SignatureHistory.ts` and `Walk.ts`. **Reserved:** ADR-210, CCR-489, BEH-821..825, INV-439..440.

**Delivers:**
- The outcome (`Held | NoneOnFile | NoneMatching`) and the row from `(signatures, leaf)` live in the leaf `SignatureMatch.ts`, built on `signatureMatches`.
- `LEAF_VERDICTS.HasSignature` references it (precedent: `HasAttribute` -> `judgeMatcher`) and stays `satisfies LeafVerdicts`.
- `LeafNeeds.ts` drops its `SignatureHistory.ts` type import (`:28`).
- `askSignature` returns the port's own answer (the signature list), and `evaluateHasSignature` applies the row.
- `signatureAnswerOf` and the `SignatureAnswer` interface are deleted.
- The fixture judgement returns the outcome (rename, e.g. `signatureOutcomeFromSignatures`).
- `Remedies.ts:635` (`answer.matched`) and `:605` (`answer === "Acted"`) read the row's outcome through an exported `isHeld`.
- Outcome types are exported (TS2883).
- Amend ADR-QD-167, ADR-QD-189 and INV-QD-353 ("one row both interpreters read" now includes the fixture judgements).
- Rewrite the `SignatureMatch.ts` header comment.

**Madge:** the row in the leaf is clean. The judgement importing `LEAF_VERDICTS` is a cycle. Prove with `pnpm circular`.

**Avoids:**
- X-7: Breaking minor, upgrade-guide, overview rows `:276/:279/:292`, `surface.test.ts` value lines and `SignatureHistory.tst.ts:16`. Gate 13 will not notice any of these.
- 97-A:
  - `matched` is computed by the row and by `disclose` by design. ADR-QD-109 says a served read leaves `qadi.matched`, and `onFile` stays off the span.
  - Write one agreement test across `askSignature`, the judgement and the span. Cover matched, unmatched, empty, `signerRole` present and absent, and `Any` vs `Resource`.
  - Scratch variant: invert `signerRole` in the row only.
- 97-B:
  - Remedies must not collapse the outcome to a boolean. ADR-QD-189 rejected it, and acted `Unknown` must not become "not held".
  - Keep the `skipReason` paths.
  - Characterise Remedies per outcome on base, with no flips.
- X-6: the test title "signatureAnswerFromSignatures answers a SignatureAnswer or exactly its two failures" is quoted in `06-services.md:621`, `189-...md:183` and `traceability.md:568`. Rename them together.
- `SignatureMatch.ts` semantics are unchanged (ADR-QD-058 trust-on-presence).
- No `Effect.fnUntraced` or `switch` near `Walk.ts` (`UNTRACED_BUDGET`, `SWITCH_BUDGET`).

**Two mutation baselines:** core files via `stryker.config.mjs`, `Remedies.ts` via `stryker.devtools.mjs`.

**Tests that change:**
- `LeafNeeds.test.ts` and `.tst.ts`
- `LeafVerdict.test.ts` (the end-to-end net)
- `SignatureHistory.test.ts`
- `PortAccess.test.ts` and `.tst.ts`
- `DecisionHistory.test.ts` (if acted)
- `RemedySignatureConformance.test.ts` and `RemedyActedConformance.test.ts`
- `core/test/surface.test.ts`
- `features/` port-call steps, if they read the answer

### Phase 98: One leaf read keyed by leaf tag (ARCH-145, core; spike first, D5)
**Rationale:** after 97, because the post-97 `askSignature` is the raw port answer. **Reserved:** ADR-211, CCR-490, BEH-826..830, INV-441..442.

**Viability verdict (FEATURES, the owner's explicit question).** The full unification is not viable as a code change under AGENTS.md section 5 and ADR-QD-203 without amending both, and its payoff is small.
1. ADR-QD-134 and ADR-QD-203 already unified the leverage (`readScoped`, `readPort`, `port.asks[tag]`). What is left is a 6-10 line wrapper per read.
2. The signatures genuinely differ:
   - `readAttribute` emits no span on a subject hit.
   - `askActed` has two overloads, so an `Any` read cannot fail with `MissingResourceId`.
   - Relationship, custom and signature take no interpreter, so `"toPredicate"` is a compile error.
   - A keyed function must re-encode all of that in a type-level table, which is more machinery than five wrappers.
3. Section 5 says port reads stay `Effect.fn`, and `Effect.fn`'s name is fixed at definition. So the keyed read is either a table of five `Effect.fn(port.span)` (five functions again) or `Effect.withSpan`, which is a different construct and a measured-cost question.
4. ADR-QD-203's gate stands: no workload more than 5% slower and geomean <= +2%. The landed routing measured -0.5% and -0.3%, so a table lookup starts from zero and can only add cost.
5. The test win is smaller than the context says (see corrections).

**Likely correct outcome:** a recorded rejection (ADR-QD-211 + CCR-QD-490, no code) plus the viable slice below.

**Viable slice, "name stated once".**
- The `MissingResourceId` name is spelled by hand at five sites: `PortAccess.ts:504` (`leaf.event`), `:558` (`leaf.relation`), `:600` (`leaf.meaning`), `DecisionHistory.ts:397` and `SignatureHistory.ts:491`.
- Derive it from one per-port description fact, not `serving.asked`. Signature's `serving.asked` is deliberately `() => undefined`.
- Replace `readScoped`'s `relation: string` parameter. This is package-private with no surface change.
- **Pin first:**
  - The judgements fail closed on unreadable members. `DecisionHistory.ts:393` omits a non-string `event` from the request, so a name derived from the request can differ from `leaf.event` read raw.
  - Characterise the unreadable-member cases (ADR-QD-189 D4, BEH-QD-410) before choosing the source.
- Do not rename the error field `relation`. It is one of nine `SinkRecord` codec errors, so a rename is a wire change.

**Spike protocol:**
- Run `scripts/bench/ab.sh <patch> <out> <even rounds >= 4> <base> <variant> packages/core/bench/Evaluate.bench.ts <pattern>`, then `node scripts/bench/analyze.mjs` over a committed workloads file.
- The statistic is the median of per-run minima. A workload is SLOWER above +5%, and the geomean must be <= +2%.
- `packages/` must be clean at the start and after each arm. The bench file must be tracked, and the patch touches `packages/` only.
- Do one run of record. The gate is the verdict.
- The base is the **Phase 97 close commit**, not `866622ef`.
- **No workload reaches `HasCustom` (`askCustom`)**, and none isolates the attribute-hit path. Commit a `HasCustom` workload and an acted-overload workload as a base change before the base measurement, as Phase 90 did.
- Pre-declare the noise rule, the workloads file and the patch SHA-256 before numbers exist.

**Avoids:**
- 98-A: one `pnpm bench` is not a measurement, because of about 30% run-to-run noise.
- 98-B: the workload gap.
- 98-C: static span names, overloads, interpreter typing, and `readAttribute` subject-hit emitting nothing.
- X-1.1: a generic keyed read breaks `Params<typeof f>`.
  - Move the pins to `paramsOf(f)` with positive twins.
  - `PortAccess.tst.ts` keeps 6 callable pins, or edit `NOT_CALLABLE_PIN_BUDGET` and AGENTS.md section 6 together.
- X-3:
  - No `fnUntraced` and no `switch`.
  - Re-count `PORT_DOUBLE_BUDGET` (`PortAccess.test.ts` 2) and `SPAN_KEY_LITERAL_BUDGET` (3).
  - `no-port-span-key-literals` means the table reads `port.span`.
- Any table that replaces per-read cases must keep each former case as a row with its own literal expectation (X-5).

### Phase 99: The review's small finds (ARCH-146, devtools + react)
**Rationale:** last by D3. That is justified by 93 (`HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`) and 95 (`DiagnosticsFeed.ts`, `TimelineFeed.ts`, `ExternalStore.ts`) alone. **Reserved:** ADR-212, CCR-491, BEH-831..835, INV-443..444.

Plan it as four sub-plans, each with its own characterisation and each revertible alone. It needs two changesets, devtools and react.

- **99c `EntryFacts.resolved` and `Resolution` (do first, cheapest):**
  - Delete them. Recommendation: a table field no code reads is a claim nothing keeps true, and timing is pinned by "when each reporter is resolved" in `DeveloperSignalReporters.test.tsx`.
  - The test line at `DeveloperSignals.test.ts:130-141` and `writtenOutTable` go with it.
  - Amend **ADR-QD-184 D6**, BEH-QD-695 and INV-QD-387.
  - `MODULE_STATE_BUDGET` stays at `DeveloperSignals.ts` 1.
  - "Enforce" would need a consumer that does not exist. D6 lets discuss decide this and record the rejected option.
- **99b hydration vocabulary:**
  - The four reporter, drop and mismatch types move into `HydrationEvent.ts`, and `DeveloperSignals.ts` imports them.
  - `HydrationSeedLookup` moves beside `SeedSlot` in `SeededQuestion.ts` (or the engine's private types).
  - The re-export chain collapses and barrel groups are re-sorted.
  - Fix the stale comments at `HydrationEngine.ts:76-78` and `QadiAtoms.ts:38-39`.
  - Retarget the 16 files that import from `DeveloperSignals.ts` in one mechanical commit.
  - Hand-edit `spec/overview.md:583` and the other three rows.
  - **The direction flip is the madge risk** (see the table).
  - Anti-feature: a re-export from `DeveloperSignals.ts`.
- **99a pre-build placeholders:**
  - `idleDiagnostics(options)` is derived from the feed's own initial-state definition, not a mirror.
  - `idleTimeline` is derived from the interface, or pinned to cover `keyof TimelineStore`.
  - `NO_HYDRATION` moves beside `HydrationView.Unwired()`, and `useSimulationSession.ts:39-45` is fixed.
  - An optional `idleStore` helper goes in `ExternalStore.ts`.
  - 99-A: `DiagnosticsFeed.characterisation.test.ts` stays green. Add a reference-identity row: the pre-build snapshot is identical by reference to the built feed's initial snapshot.
  - The `Starting, Off, Starting` regression test comes first (house rule).
  - Re-read after 95. `surface.tst.ts:258-264` pins the three as not exported.
- **99d `StoppedBox`:**
  - It has 8 props (`StoppedBox.tsx:63-80`).
  - `FEEDS` (`:55-60`) gains lead, body and labels, or the notices hand over one `copy` object.
  - Correct the header comment (`:5-7`) and keep `FEEDS` closed over `StoppedFeed`.
  - Characterise on base first: exact strings, test ids (`qadi-diagnostics-*`, `qadi-timeline-*`), focus targets and role/aria of both notices. Stryker does not measure this file.
  - `pnpm test:bdd` is the id backstop. ADR-QD-197 and ADR-QD-201 (alert at mount, record at commit) are kept.
  - No earlier phase edits these files.

**Avoids:**
- 99-A, 99-B, 99-C and 99-D.
- X-8: this stales 93, 95 and 96. Copy v1.11's `91-earlier-checks.mjs` ledger and schedule re-verification in the last plan.
- `DeveloperSignals.ts` stays the one `no-ambient-console` exempt file and the one `MODULE_STATE_BUDGET` row.

### Phase Ordering Rationale

- D3's order satisfies every edge:
  - 92 -> 95 is soft.
  - 93 -> 99b.
  - 95 -> 99a.
  - 97 -> 98 is hard, over three shared files.
  - 94 and 96 are independent.
  - 99c is independent but stays inside 99 for one ADR-QD-184 amendment.
- Grouping follows packages, so each phase uses one Stryker config, except 97 (core and devtools, two baselines) and 99 (devtools model measured; devtools react and most react files not).
- The spec registers (`invariants.md`, `traceability.md`, README CCR table) are the real contention. That is why execution is serial and `use_worktrees` is false.

### Research Flags

Phases that open with a spike or characterisation, so the first plan is not a code change:
- **Phase 98 opens with a benchmark spike** (D5).
  - It needs committed `HasCustom` and acted-overload workloads, a workloads file and patch SHA before the run, and the Phase 97 close commit as base.
  - Closing as a recorded rejection is a first-class outcome.
  - Needs `/gsd-plan-phase --research-phase`: yes.
- **Phase 97 opens with a characterisation** (agreement across three readers, and Remedies per outcome) plus a scratch-clone madge verdict on the chosen home.
  - It needs discuss decisions on acted-twin scope and on the exported outcome and `isHeld` names.
  - Deeper research: yes (cycle hazard, public surface).
- **Phase 92 opens with a golden table over the full input space**, written on the base function (36 or 96 cells; see disagreements), plus the status-flip recompute-count test. Run a madge scratch verdict on the chosen home. Light research.
- **Phase 93 opens with a characterisation**: planner events mirrored as value assertions, green on unchanged planners, plus the counter conformance tables. Decide at plan time whether to add `HydrationEngine.ts` to `stryker.react.mjs`. Moderate research.
- **Phase 95 opens with two new pins**: nested configure reads the newer held value, and configure after close reads and holds nothing. Add the failure-memo table, and measure `show` per sample if `sameFields` is reused. Light research.
- **Phase 99 opens per sub-plan with its own characterisation**: 99a identity-by-reference and the `Starting, Off, Starting` regression, and 99d exact-string render. Re-read the files at the Phase 99 base, not `866622ef`.

Phases with standard patterns (skip research-phase):
- **94**: acyclicity is measured and the move list is complete. The work is spec re-pointing and holding the mutation score.
- **96**: one table move, one field removal, three test files.

## Where the researchers disagree

Each resolution is left to the discuss step unless D1-D6 decide it.

| # | Question | Positions | Resolution |
|---|---|---|---|
| 1 | **92: golden size** | FEATURES and ARCHITECTURE: 36 cells (3 registry x 3 asked x 2 supplied x 2 unsampled). PITFALLS: 96 rows (4 registry x 4 asked x 3 supplied x 2 unsampled), splitting Read empty from listed, `[]` from non-empty, and supplied undefined from `[]` from non-empty. It asserts `gates._tag`, `questions._tag`, row count, `asking` defined-ness and `instances` identity. | **Discuss.** Synthesis opinion: take the 96 rows. The 36-cell table cannot tell `Read` empty from listed, or supplied `[]` from absent. Those are exactly the cases where `Empty` vs `Absent` and `instances` identity are decided. D1-D6 do not decide it. |
| 2 | **92 and `GatesFeed.ts`** | CONTEXT/D3: both 92 and 95 edit it. FEATURES: 92 edits only `DockModel.ts` and `Gates.ts`. ARCHITECTURE: moving the unions into `Gates.ts` edits the `GatesFeed.ts` head. PITFALLS: keep `GatesFeed.ts` untouched beyond types. | **Discuss**, tied to the home choice. If the join lives in a module that imports both, 92 does not edit `GatesFeed.ts` and FEATURES is right. If the unions move into `Gates.ts`, 92 edits its head and ARCHITECTURE is right. Either way 92 must not touch the body. D3's order is locked regardless. |
| 3 | **97: does it include the acted twin?** | ARCHITECTURE: yes, per "prefer complete" (`ActedMatch.ts`, experiment 7 clean). A rejection must say why one third reader is fixed and the other left. FEATURES: yes, as a differentiator. PITFALLS 97-B: Remedies' acted arm has three values and `Unknown` is not held (a risk, not an objection). STACK: signature row only. | **Discuss.** D6 leans in. Synthesis opinion: include it as a second sub-plan after the signature row is green, with `ActedMatch.ts` held to no survivors (no baseline). If it is out, the ADR must record the rejection. |
| 4 | **97: where the signature row lives and what it takes** | STACK: `LEAF_VERDICTS.HasSignature: (leaf, signatures)` importing `signatureMatches` and `signatureAnswerOf` from `SignatureMatch.ts`. ARCHITECTURE: outcome type and row function in `SignatureMatch.ts`, with `LEAF_VERDICTS` referencing it. | **Discuss.** The two are compatible: both keep the row in the leaf and drop `LeafNeeds -> SignatureHistory`. Names are the planner's. |
| 5 | **98: full spike or slice only** | D5: open with a spike. FEATURES: full unification not viable, so take the slice and record a rejection. STACK and ARCHITECTURE: describe the spike and a go-case table of five `Effect.fn(port.span)` that keeps section 5 without an ADR. | **D5 decides that a spike runs and that rejection is acceptable. Discuss decides its scope.** Options: (a) full spike, which needs the `HasCustom` workload and costs bench time, then an ADR; (b) slice only, with a recorded rejection of the full unification and a sanity A/B. Synthesis opinion: (a) is cheap relative to its evidence value and is what D5 literally says. Run it small, expect rejection, and land the slice. |
| 6 | **93: hydration file count and `dehydrateWith` users** | ARCHITECTURE and PITFALLS: 12 files, and PITFALLS 93-C says four tests use `dehydrateWith`. FEATURES and STACK (grep): 13 files (10 test and 3 `.tst`), three import `dehydrateWith`/`hydrateWith`, and a fourth (`HydrationEvent.test.ts`) imports neither. | **Counted, not a real dispute.** Use 13 files and 4,445 lines (4,065 without `.tst`), and three importers. Re-grep under `bash -c` at the phase base. |
| 7 | **93: how planners derive event types** | ARCHITECTURE: `Extract<HydrationEvent, ...>`, with `HydrationEvent` staying the union. FEATURES anti-feature: do not narrow by `Exclude<HydrationEvent, ...>` over the old union. The user preference is the full closed union per side. | **Discuss. The user preference favours FEATURES**: a full closed union per side, then `HydrationEvent = A \| B \| C`, per the memory "closed union over widening". |
| 8 | **93: house-style rule that only the engine calls planners** | ARCHITECTURE: optional, and the planner decides whether it earns a budget. PITFALLS 93-A: a scan in `NN-check.mjs`. | **Discuss.** A phase-script scan is the cheap default. A standing `check-house-style.mjs` rule is a new budget and needs its own table row. |
| 9 | **96: does `grouped` move with `wraps`?** | FEATURES and ARCHITECTURE: the whole `KIND_FACTS` goes into `GateWriter.ts`. PITFALLS 96-A: `grouped` is a hook fact only `useGate.ts` reads, so moving it puts a hook fact in a React-free module. | **Discuss.** Both keep the record closed. The question is one record versus `wraps` beside the type with `grouped` left in `useGate.ts`. |
| 10 | **99b: home of `HydrationSeedLookup`** | ARCHITECTURE: `SeededQuestion.ts` beside `SeedSlot` (experiment 8 clean). FEATURES: `SeededQuestion.ts` or beside the engine's other private types. | **Discuss.** |
| 11 | **99: sub-plan order** | ARCHITECTURE: 99c, 99b, 99a, 99d (shrink `DeveloperSignals.ts` first). FEATURES: a, b, c, d. | **Discuss.** Synthesis opinion: ARCHITECTURE's order. |
| 12 | **99c: delete or enforce `resolved`** | FEATURES: delete. ARCHITECTURE: delete, the cheapest item. PITFALLS 99-C: either, and record the rejected option, since deletion removes a documented column. | **D6 leaves it to discuss. All three lean to delete.** |
| 13 | **95: reuse `sameFields` on a hot path** | ARCHITECTURE: not hot (seconds cadence); state it in the ADR. FEATURES: measure `show` per poll sample before reusing. PITFALLS 95-C: compare the parts and build the snapshot only on change. | **Discuss.** Reconcilable: a store helper that takes the parts and constructs only on change, plus the ADR statement. |
| 14 | **99 stale-file justification** | CONTEXT: 99 edits files 93 and 95 settle, including `DeveloperSignals.ts` and `StoppedBox.tsx`. ARCHITECTURE: 92-98 do not edit `DeveloperSignals.ts`, and no earlier phase edits `StoppedBox.tsx`. So "99 last" is justified by 93 and 95 only. | **The order stands (D3).** Planners should not cite those two files as dependencies. |
| 15 | **Stale reports after the wave** | PITFALLS X-8: expect 93, 95 and 96 to read stale. FEATURES: no phase conflicts with another. | Not a design disagreement. Schedule re-verification in 99's last plan. |

## Corrections to _WAVE17-CONTEXT.md

Every item is verified on the tree. Use the corrected form in plans.

1. **92:** the context says 92 and 95 both edit `GatesFeed.ts`. The 92 change set is `DockModel.ts` and `Gates.ts`, and the producing union is already closed at `GatesFeed.ts:69-72`.
   - 92 edits `GatesFeed.ts` only if the three unions move into `Gates.ts`, and then only its head.
   - Otherwise **92 may not edit `GatesFeed.ts`**. 95 owns the body.
   - D3's order is unaffected.
2. **92:** `joinQuestions` has 19 calls in `Gates.test.ts` (21 references). There are 2 more in `Lens.adapter.test.tsx` and 2 in `Lens.questions.characterisation.test.tsx`, which is about 25 call sites in ARCHITECTURE's count.
3. **93:** the planners return `{ payload, events }` (`planDehydration`, `HydrationEngine.ts:437-440`) and `HydrationPlan { initialValues, events }` (`planHydration`, `:590-592`, `:603`), not `{ value, events }`.
4. **93:** `dehydrateWith` is at `:488` (not about 493) and `hydrateWith` at `:706` (not about 714).
5. **93:** `dehydrateDecisions` is **public** (`index.ts:31`, `spec/overview.md`, `surface.test.ts`, `Hydration.tst.ts`, `DeveloperSignals.tst.ts`).
   - The duplicate to delete is the private **`dehydrateWith`**.
   - **`dehydrateWith` goes and `dehydrateDecisions` survives.**
   - The string `"dehydrateDecisions"` in `reporterFor(...)` and the dev-warning stays.
6. **93:** **three** test files import `dehydrateWith`/`hydrateWith` (`HydrationDropEvents.test.ts:37`, `HydrationEngine.test.ts:22`, `HydrationSeedFields.test.ts:29`), not four.
7. **93:** there are **13** `Hydration*` test files (10 `.test.ts(x)` and 3 `.tst.ts`) with 4,445 lines (4,065 without `.tst`), not 12 and about 3.9k. Only four read metric deltas, plus `DeveloperSignalReporters.test.tsx:162`.
8. **93:** **`Rechecked` is a third event side** (`HydrationEvent.ts:134`). `SeededQuestion.ts:231` emits it, and no plan produces it. That makes three sets and three hooks (`leftOut`, `dropped`, `mismatch`), not two.
9. **94:** `RowsRefusalCases` is also imported by **`Retention.ts:29`** and `test/HostBatch.tst.ts:16` (4 uses), not only `AuditEntry`, `HostBatch` and `ArchiveFacts`. `AuditEntry.ts` itself imports `CodecMade.ts` for `markCodecMade`, not `RowsRefusalCases`.
10. **94:** `HostBatch.ts` lines about 27-28 hold `NowRefusalCases` and `NowRefusal` (`:23-28`). The `RowsRefusalCases` constructors are at `:29-31`. The no-cycle claim is now measured for the folded graph (experiment 4), and still must be proven on the real tree per fold.
11. **96:** the ADR list omits **ADR-QD-140 D3**, which places `KIND_FACTS` in `useGate.ts`. `053-a-gate-can-be-found.md:81` also names it.
12. **97:** `SignatureAnswer`, `signatureAnswerFromSignatures` and `actedAnswerFromEvents` are **public**. The phase is **Breaking**, with an upgrade-guide entry and overview rows `:276/:279/:292`. The context is silent on this.
13. **97:** the `LeafNeeds.ts` import is at `:28` (use `:353`). `:119` and `:166` are in `SignatureHistory.ts` (`SignatureAnswer`, `disclose`). `signatureAnswerFromSignatures` (`SignatureHistory.ts:480-496`) is a second producer of the pass-through.
14. **97 -> 98** is a dependency over three files (`PortAccess.ts`, `SignatureHistory.ts`, `Walk.ts`), not one function.
15. **98:**
    - There are **five** reads. `readAttribute` (`Walk.ts:346`) has a different shape, so it is not "four port arms".
    - There are seven leaf tags over five ports, because `HasActed` and `HasNotActed` share one.
    - The hand-passed names are at five sites: three in `PortAccess.ts`, plus `DecisionHistory.ts:397` and `SignatureHistory.ts:491`.
16. **98:** `PortAccess.test.ts` has **23** `it.effect` sites in 760 lines, not 25. Four of its seven describe blocks are already tables.
    - The binding bench text is `203-*.md:324` and the bench-gate section `:150-210`.
    - `Evaluate.bench.ts` has 37 `bench(` calls and no `HasCustom` workload.
17. **99:** `EntryFacts.resolved`'s decision is **ADR-QD-184 D6**, not D1. D6 at `:69` is "the table says when", and the admission is at `:115-118`.
18. **99:** `HydrationDrop` and `HydrationDropReporter` already reach the barrel straight from `DeveloperSignals.ts` (`index.ts:20`). The two re-export hops apply to `HydrationMismatch` and `HydrationMismatchReporter` only. Sixteen files import these types from `DeveloperSignals.ts`.
19. **Wave-wide:**
    - The api-surface baseline is confirmed at **943**, and 97 is the only phase that moves it.
    - `scripts/next-id.mjs` was not run.
    - The shared reservation file reads CCR 491, ADR 212, BEH 835, INV 444.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Versions read from `node_modules` and `pnpm-workspace.yaml`. Effect source was read for `Effect.fn`, `withSpan`, `MetricRegistry` and `Data.taggedEnum`. madge behaviour was probed on 8.0.0 |
| Features | HIGH / MEDIUM | HIGH for every evidence correction (`file:line` on this tree). MEDIUM for the 97 and 98 design judgements, derived from the import graph and ADRs with no built prototype |
| Architecture | HIGH / MEDIUM | HIGH for importers, file lists and every madge verdict (each run on a scratch copy). MEDIUM for exact interface names (93, 95, 97, 98) and for 98's outcome |
| Pitfalls | HIGH | Repo mechanics were read from scripts and prior-wave records. A few claims were derived from reading and not seen to fail: the `Gates.ts -> DiagnosticsFeed.ts` second 92 cycle, and whether `withSpan` drops the stack attributes that `Effect.fn` carries |

**Overall confidence:** HIGH for 92-96 and 99. MEDIUM for 97 (public-surface design and acted twin) and 98 (open by design).

### Gaps to Address

- **Phase 98 outcome and measurement:**
  - It needs the `HasCustom` and acted-overload workloads committed first, and a pre-registered noise rule.
  - Whether `Effect.withSpan` carries the same span attributes and stack frames as `Effect.fn` is unverified (MEDIUM).
  - Handle both in the spike and record the numbers in the ADR either way.
- **Phase 97 export names:** outcome type names, `isHeld` versus a purpose-named export, the judgement rename, and the final api-surface count (942-946). Decide at discuss. Gate 13 will not check the result.
- **Phase 97 acted-twin scope** (disagreement 3), and **92 golden size and home** (disagreements 1 and 2): decide at the respective discuss steps.
- **Mutation baselines for unmeasured files** (`HydrationEngine.ts`, `GateWriter.ts`, `useGate.ts`, `DeveloperSignals.ts`, `StoppedBox.tsx` and new files): decide at plan time whether to add `HydrationEngine.ts` to `stryker.react.mjs`. Otherwise record "unmeasured" and rely on the row ledger.
- **The 92 `Gates.ts -> DiagnosticsFeed.ts` cycle** (PITFALLS X-2) was read, not run. Confirm on a scratch clone before choosing where the "unsampled" fold lives.
- **Line numbers** are against `866622ef`. They are stale for any file an earlier phase touched, so each phase's pinned checks take ranges from `git diff <phase-base>`.
- **Tooling carry-overs:**
  - `gsd-tools query commit` writes no co-author trailer. Amend and read `%(trailers)` per phase close.
  - zsh `grep` is an alias, so use `bash -c` or `/usr/bin/grep`.
  - Never run `git add -A`. The tree has untracked `*-REVIEW*.iter*.md`, `.agents/` and `.codex/`.
  - `spec-revise.mjs` needs `--date`.

## Sources

### Primary (HIGH confidence)
- `node_modules/effect` 4.1.2 source: `internal/effect.ts` (`fn`, `fnUntraced`), `internal/tracer.ts` (`addSpanStackTrace`), `Metric.ts` (`MetricRegistry`, `hook`), `Data.ts` (`$is`, `$match`).
- Repo config and scripts:
  - `pnpm-workspace.yaml`, root `package.json`, `tstyche.json`, `tsconfig.*`, `vitest.config.ts`
  - `stryker.{config,devtools,audit,react}.mjs`
  - `scripts/check-house-style.mjs`, `scripts/check-api-surface.mjs`, `scripts/surface-diff.mjs`
  - `scripts/bench/{ab.sh,analyze.mjs}`, `packages/core/bench/Evaluate.bench.ts`
- Source read at `866622ef` (devtools model and react, react, audit, core), as listed in each researcher file. Also `AGENTS.md` sections 1-17.
- `spec/decisions/` 037, 039, 053, 058, 073, 078, 080, 094, 099, 109, 111, 134, 140, 161, 162, 167, 169, 173, 177, 183, 184, 186, 189-192, 194, 197, 200-204.
- `spec/invariants.md` INV-QD-045, 046, 170, 288, 289, 341, 343, 345, 353, 354, 357, 358, 385-388, 391, 392, 399, 400, 403, 404, 419-427.
- Runs on this tree:
  - `pnpm circular` (clean, 246 files)
  - `node scripts/check-api-surface.mjs` (943 exports)
  - scratch madge probes, where `import type`, inline `type` and `export type {} from` all report cycles
  - ARCHITECTURE experiments 1-8
  - the shared reservation file (CCR 491, ADR 212, BEH 835, INV 444)
- Changeset precedents: `.changeset/core-port-facts-on-the-description.md`, `.changeset/core-signature-answer-from-signatures.md` and `.changeset/audit-named-barrel.md`. Also `apps/website/src/content/docs/docs/reference/upgrading.md` (`## 0.13: ...`).

### Secondary (MEDIUM confidence)
- `.planning/RETROSPECTIVE.md`, `.planning/milestones/v1.11-MILESTONE-AUDIT.md`, `QD-90-*/90-BENCH.md` and `90-mutation.mjs`. These give the prior-wave procedure: the removed-mutant rule, the earlier-checks ledger, and noise near the gate.

### Tertiary (LOW confidence)
- None. Items needing validation are listed under Gaps.

---
*Research completed: 2026-11-27*
*Ready for roadmap: yes*
