# Requirements: Qadi v1.12 Arch Wave 17

**Defined:** 2026-11-27
**Core Value:** An authorization decision is never wrong and never silent.

**Source:** the 2026-11-27 architecture review (`/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi/3d1453f7-cb7b-4d80-8449-7e5c9c91356e/scratchpad/architecture-review-20261127.html`, session-scoped) and `.planning/research/` (STACK, FEATURES, ARCHITECTURE, PITFALLS, SUMMARY). Per-phase evidence, decisions and reserved numbers are in `.planning/phases/_WAVE17-CONTEXT.md`; SUMMARY.md's "Corrections to _WAVE17-CONTEXT.md" override it where they disagree. Every phase runs on branch `arch-wave-17` (off `main` at `866622ef`), strictly serial (92 → 99). Scope (all eight candidates), order and research (run) were chosen by the owner on 2026-11-27; every other grey area (SUMMARY "Where the researchers disagree") is decided at its phase's discuss step, taking the most complete, clean design.

## v1.12 Requirements

### The gates join reads the feed's closed unions (Phase 92, ARCH-139, devtools)

- [x] **GJOIN-01**: A golden written on the phase base, green there and after, pins `joinQuestions`' output for every combination of registry read, asked read, supplied questions and unsampled (size decided at discuss; it must separate a registry `Read` that is empty from one that lists guards, and supplied `[]` from absent), asserting both views' tags, the row count, each row's `asking` and the `instances` identity. A second base test pins that a `Starting → Live` status flip with supplied questions publishes nothing.
- [x] **GJOIN-02**: `joinQuestions` takes the feed's snapshot (with the supplied questions and the folded unsampled flag) and decides `RegistryRead` and `AskedRead` with exhaustive module-scope matchers; `registryInput`, `askedInput`, `joinInputOf` and the optional-field `JoinInput` with its "failed wins" precedence are deleted.
- [x] **GJOIN-03**: The impossible "registry guards and registry failure together" input can no longer be written: the `Gates.test.ts` row that builds it becomes a type pin that the state does not compile, and its sibling failure rows keep their meaning as `RegistryRead.Failed` rows. The rule "unsampled matters only with nothing supplied, and withholds the thunk's read but not its failure" is stated once.
- [x] **GJOIN-04**: `pnpm circular` stays clean: the join never imports `GatesFeed.ts` from `Gates.ts`; the unions' home (moved into `Gates.ts`, or a join module importing both) is decided at discuss with its madge verdict recorded. The `DockModel` derived-store key keeps no optional field and the same snapshot reference when nothing moved.
- [x] **GJOIN-05**: ADR-QD-205 records the phase (or ADR-QD-162/169 are amended and 205 named unused); INV-QD-343/357/358, the affected BEH entries, the overview rows and named-barrel groups move with it.

### Hydration is tested through its plan (Phase 93, ARCH-140, react)

- [x] **HPLAN-01**: Each side's events form a full closed union (dehydrate, hydrate, and the re-check side `SeededQuestion` emits), and each side's emitter takes a required hook slot, so an event from another side fails to compile (pinned with `not.toBeAssignableTo` under both tstyche passes).
- [x] **HPLAN-02**: `planDehydration` (`{ payload, events }`) and `planHydration` (`{ initialValues, events }`) are exported from `HydrationEngine.ts` for tests and stay unreachable through the barrel and the `exports` map; a scan proves only the engine calls them in `src`. ADR-QD-078's "private so a second caller can't skip the report" is amended, not weakened.
- [x] **HPLAN-03**: Tests assert plan events as values; one conformance table per side keeps the counter side, read as deltas of the default registry (never a fresh `MetricRegistry`), including an emission-order row ("counted before announced") and a throwing-reporter row, each shown failing once by a scratch variant.
- [x] **HPLAN-04**: The internal `dehydrateWith` is deleted and its three test importers retarget; the public `dehydrateDecisions`, its TSDoc contract and its `reporterFor` entry stay; `hydrateWith` stays distinct from `hydrateDecisions`.
- [x] **HPLAN-05**: ADR-QD-206 records the phase; ADR-QD-078 is amended, ADR-QD-183's buckets are kept; INV-QD-045/385/386, the affected BEH entries and traceability move with it. Whether `HydrationEngine.ts` joins `stryker.react.mjs` is decided at discuss and recorded.

### Fold the audit files that exist only to dodge a cycle (Phase 94, ARCH-141, audit)

- [x] **AFOLD-01**: The foreign-row characterisations stay green and unedited across the phase; rows for `Object.create(AuditEntry.prototype)` and `structuredClone(row)` are added on the base if absent.
- [x] **AFOLD-02**: The codec-made mark is module-private to `AuditEntry.ts` (a `const` `WeakSet`, membership by `has`, never `instanceof`, no `let`, no `globalThis`); `markCodecMade` is no longer exported, one exported guard narrows to `AuditEntry`, and `HostBatch.ts`'s second guard `isCodecMadeRow` is deleted. A scratch variant swapping `has` for `instanceof` turns a test red.
- [x] **AFOLD-03**: `RowsRefusalCases` moves beside `NowRefusalCases` in `HostBatch.ts` (importers `ArchiveFacts.ts`, `Retention.ts`, `HostBatch.tst.ts` re-pointed); `unwrittenRow`, `UnwrittenRow` and `LostWord` move into `AuditWriteOutcome.ts` over the real `UnwrittenStaging`, and `UnwrittenTag` is deleted. `CodecMade.ts` and `UnwrittenRow.ts` are deleted.
- [x] **AFOLD-04**: Each fold is its own commit with `pnpm circular` clean, `pnpm build` and gate 14 green, and the public surface identical (`surface-diff`); the `UnwrittenRow` type pin is made non-tautological.
- [x] **AFOLD-05**: ADR-QD-207 records the folds (or the existing ADRs are amended and 207 named unused); ADR-QD-161 D3, ADR-QD-190 and ADR-QD-202 D1 are amended, ADR-QD-204's fold table gains the rows, and every spec cell naming the deleted files is re-pointed.

### The configure prologue owns the held input (Phase 95, ARCH-142, devtools)

- [x] **CPRO-01**: The three feeds' configure tests stay green and unedited as the net; a base test pins that the held input is written before the steps run (a configure nested in a step decides), shown failing by a scratch variant that writes it after.
- [x] **CPRO-02**: `makeConfigure` owns the held cell and the closed guard and exposes a `held()` reader; its rule shrinks to the facts each feed really varies (initial, completion, sameness), the gates feed keeps its failed-watch retry as its own sameness callback, and the three `let held` copies and their `hold` setters are deleted. `ConfigurePrologue.test.ts` tests behaviour, not callback order.
- [x] **CPRO-03**: "An unchanged two-field snapshot publishes nothing" is stated once in `ExternalStore` and used by `DiagnosticsFeed.show` and `GatesFeed.publish`, comparing parts and constructing the snapshot only on change; its cost on the poll cadence is stated in the ADR.
- [x] **CPRO-04**: `GatesFeed`'s two "keep the previous value when the failure key is the same" memos are one helper that compares the failure key (never the per-throw `reason`) and keeps the previous reference, tested over both sources × {same twice, different, failure then success then same failure, throwing `name` getter}. No `key` is added to the public `Failed` members; the cadence fork stays before publish (ADR-QD-200 D4).
- [x] **CPRO-05**: ADR-QD-208 records the phase; ADR-QD-192 D2 and ADR-QD-200 D4 are amended; INV-QD-403/404/419/420 and the affected BEH entries move with it.

### Gate-kind facts live beside `GateKind` (Phase 96, ARCH-143, react)

- [x] **GKIND-01**: `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` stay green and unedited; a `useCan → Can` kind-change row is added on the base.
- [x] **GKIND-02**: The kind facts are one closed record keyed by `GateKind` in React-free code (whether `grouped` moves with `wraps` is decided at discuss); a ninth kind is a compile error (no `Partial`, no default row), pinned both ways.
- [x] **GKIND-03**: `GateIdentity.wraps` and its `sameIdentity` term are removed; `reconcile` reads the wrap fact from the kind; the "only `Can`/`Cannot` wrap" rule is stated once.
- [x] **GKIND-04**: Test rows that built `wraps: true` on a non-wrapping kind become `kind: "Can"` rows (not deleted); only the unreachable "re-registers when only wraps changed" row is deleted, with its reason in the row ledger; the `keyof GateIdentity` pin is rewritten, not deleted. Expected values are literals.
- [x] **GKIND-05**: ADR-QD-209 records the phase (or ADR-QD-186 is amended and 209 named unused); ADR-QD-186 D3, ADR-QD-111 and ADR-QD-140 D3 are amended; the affected BEH/INV entries move with it.

### The signature answer goes into the one verdict row (Phase 97, ARCH-144, core + devtools)

- [x] **SROW-01**: On the base, an agreement test pins `askSignature`, the fixture judgement and the span over matched, unmatched, empty, `signerRole` present and absent, and `Any` vs `Resource`; `Remedies` is characterised per outcome, including its skip paths.
- [x] **SROW-02**: The signature outcome (held / none on file / none matching) and the row from `(leaf, signatures)` live in the leaf `SignatureMatch.ts`; `LEAF_VERDICTS.HasSignature` uses it; `LeafNeeds.ts` drops its `SignatureHistory.ts` import; `askSignature` returns the port's own answer and `SignatureAnswer`/`signatureAnswerOf` are deleted. `pnpm circular` stays clean (the judgement never imports `LeafNeeds.ts`).
- [x] **SROW-03**: Core's fixture judgement returns the row's outcome and `Remedies` reads "held" only through an exported core function, never as a boolean collapse (acted `Unknown` is not "not held"); whether the acted twin (`ActedMatch.ts`) is in scope is decided at discuss, and if it is out the ADR records why.
- [x] **SROW-04**: The Breaking `@qadi/core` change ships with a Breaking minor changeset and an upgrade-guide entry; `spec/overview.md`, `core/test/surface.test.ts`, gate 14's probe and the three spec quotes of the renamed test title are updated together.
- [x] **SROW-05**: ADR-QD-210 records the phase; ADR-QD-167, ADR-QD-189 and INV-QD-353 are amended ("the one row" includes the fixture judgements); two mutation baselines (core, devtools `Remedies.ts`) are re-taken.

### One leaf read keyed by leaf tag (Phase 98, ARCH-145, core; spike first)

- [x] **LREAD-01**: Before any measurement, a bench pre-registration is committed: the workloads file (including a new `HasCustom` workload and an acted-overload workload), the noise rule (median of per-run minima, no workload > +5%, geomean ≤ +2%) and the patch SHA; the base is the Phase 97 close commit and the run uses `scripts/bench/ab.sh` and `analyze.mjs`.
- [x] **LREAD-02**: The spike's verdict decides the phase: either the keyed read lands keeping each port read traced (AGENTS.md §5), every read's typing (`readAttribute`'s spanless subject hit, `askActed`'s overloads, no `"toPredicate"` for relationship/custom/signature) and the bench gate, or the full unification is closed as a recorded rejection with the measurement attached.
- [x] **LREAD-03**: Either way, the `MissingResourceId` name is stated once per port (not derived from `serving.asked`), replacing the five hand-passed spellings, after the unreadable-member cases are characterised on the base; the error's `relation` field (a `SinkRecord` codec field) is not renamed.
- [x] **LREAD-04**: Every former per-read test case survives as a row with its own literal expectation; `PortAccess.tst.ts`' callable pins, `PORT_DOUBLE_BUDGET` and `SPAN_KEY_LITERAL_BUDGET` counts change only with their AGENTS.md tables in one commit.
- [x] **LREAD-05**: ADR-QD-211 records the verdict (code or rejection); ADR-QD-203 and ADR-QD-109/134 are amended where touched; a changeset ships only if code lands.

### The review's small finds (Phase 99, ARCH-146, devtools + react)

- [x] **FINDS-01**: `SIGNALS`' unread `resolved` field and its `Resolution` type are deleted or enforced (decided at discuss, rejected option recorded); ADR-QD-184 D6, BEH-QD-695 and INV-QD-387 are amended; `DeveloperSignals.ts` stays the one console-exempt file and its one `MODULE_STATE_BUDGET` row.
- [x] **FINDS-02**: The hydration drop/mismatch reporter types move into `HydrationEvent.ts` and `DeveloperSignals.ts` imports them (never the reverse, no re-export from `DeveloperSignals.ts`); `HydrationSeedLookup` moves beside `SeedSlot` (or decided home); the re-export chain and the stale "stays out of the barrel" comments go; `pnpm circular` stays clean and the public names are unchanged.
- [x] **FINDS-03**: Each feed's pre-build snapshot is stated once by the feed (`idleDiagnostics`, `idleTimeline`, `NO_HYDRATION`, `useSimulationSession`'s placeholder), with a reference-identity row proving the pre-build snapshot is the built feed's initial snapshot, and the `Starting, Off, Starting` regression pinned first.
- [x] **FINDS-04**: `StoppedBox`'s copy (lead, body, labels) joins its `FEEDS` table or one copy object, its header comment is corrected, and a base characterisation pins every string, test id, focus target and role/aria of both notices.
- [x] **FINDS-05**: ADR-QD-212 records the phase (or the existing ADRs are amended and 212 named unused); changesets for `@qadi/devtools` and `@qadi/react`; the last plan re-verifies Phases 93, 95 and 96, which this phase makes stale.

### Cross-cutting (every v1.12 phase)

- [x] **WX-01**: `pnpm check:pr < /dev/null` is green at the end of each phase.
- [x] **WX-02**: Each phase records its ADR (or names it "Unused" in its CCR row), its CCR row, and its BEH/INV/traceability changes, using only its reserved numbers (ADR-QD-205..212, CCR-QD-484..491, BEH-QD-796..835, INV-QD-429..444; per phase in order: one ADR, one CCR, five BEH, two INV). `node scripts/next-id.mjs` is never run.
- [x] **WX-03**: `spec/overview.md` names every added export and drops every removed one (gate 13). Gate 14 probes every changed public signature. The changeset policy carried from v1.11 applies: a patch per edited public package, none for package-private moves, a Breaking minor plus upgrade-guide entry for a Breaking change.
- [x] **WX-04**: Nothing new is added from this list: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable`, a module-scope `let`. A budget changes only together with its AGENTS.md table, in one commit.
- [x] **WX-05**: Coverage thresholds hold (core at least 95%, the others at least 90%). The Stryker score of touched files does not fall: re-taken per phase in `NN-mutation-base.json` at the phase base and at close with the same invocation (a `RENAMED` map for folds). A drop is closed with a test, never re-baselined. Unmeasured files are listed per phase.
- [x] **WX-06**: Every behaviour change is preceded by a characterisation or regression test written on the phase base: RED for a change, green for preserved behaviour. Every new check is shown failing once, with the scratch variant and failing text recorded. Every move records its `pnpm circular` verdict.
- [x] **WX-07**: No D-numbers, plan-local ids or phase numbers enter shipped source, test titles or BDD scenarios. Nothing is released, published, pushed or merged, and no version-packages PR is merged. Nothing under `.planning/milestones` is staged with `git add -A`.

## Future Requirements

- Align `@qadi/react`'s gate registry, which swallows listener errors, with ADR-QD-177's rethrow contract (carried from v1.7).
- Structural (deep) identity for feed inputs (carried from v1.9).
- Exporting the lens session from `@qadi/devtools`' barrel (carried from v1.9).
- Upstream: `@effect/atom-react`'s `RegistryProvider` has the same dispose-in-cleanup shape as the defect v1.10 Phase 82 fixed.
- `QadiProvider`'s three instrumentation decisions (writer, `UnwritableGateRegistry`, once-per-mount `InstrumentedInProduction`) are testable only by rendering (seen by the 2026-11-27 explorers; not a review candidate).
- The generic `QuestionBook`'s error message names `makeQadiAtoms: maxTrackedQuestions` (a small leak, not a review candidate).

## Out of Scope

| Item | Reason |
|------|--------|
| A shared helper for the two envelope decodes (`SinkCodec`, `AuditEntry`) | ~10 lines each; ADR-QD-170 makes each envelope state its own unknown-keys policy |
| Moving `scopedCall`/`readScoped` | ADR-QD-203: benchmark-gated, settled; Phase 98 keeps it as the inner route |
| Merging `AuditPortReply` with core's `PortReply` | Two vocabularies on purpose: the audit ports stay outside the registry (ADR-QD-126) |
| `RegistryLease`/`RegistryOwner` merged | ADR-QD-199 keeps the lease's state machine and mutation tests separate |
| `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS` reduced | ADR-QD-183 D4 chose it |
| Collapsing the hydrateDecisions → atoms.hydrate → hydrateWith hop | It keeps the seed slot private (ADR-QD-039/080) |
| A shared child-walk driver for Walk/Predicate | ADR-QD-073; measured and rejected |
| Upgrading any dependency | STACK: every API needed is installed |
| Formatting with `oxfmt` | AGENTS.md §17 |
| Merge, release or publish | Standing instruction: release only when the user explicitly asks for "the release" |

## Traceability

Which phases cover which requirements. Each phase-specific requirement maps to exactly one of Phases 92 to 99; the seven cross-cutting requirements (WX-01..07) apply to every phase and are listed under each phase in the roadmap as "Cross-cutting".

| Requirement | Phase | Status |
|-------------|-------|--------|
| GJOIN-01 | Phase 92 | Complete |
| GJOIN-02 | Phase 92 | Complete |
| GJOIN-03 | Phase 92 | Complete |
| GJOIN-04 | Phase 92 | Complete |
| GJOIN-05 | Phase 92 | Complete |
| HPLAN-01 | Phase 93 | Complete |
| HPLAN-02 | Phase 93 | Complete |
| HPLAN-03 | Phase 93 | Complete |
| HPLAN-04 | Phase 93 | Complete |
| HPLAN-05 | Phase 93 | Complete |
| AFOLD-01 | Phase 94 | Complete |
| AFOLD-02 | Phase 94 | Complete |
| AFOLD-03 | Phase 94 | Complete |
| AFOLD-04 | Phase 94 | Complete |
| AFOLD-05 | Phase 94 | Complete |
| CPRO-01 | Phase 95 | Complete |
| CPRO-02 | Phase 95 | Complete |
| CPRO-03 | Phase 95 | Complete |
| CPRO-04 | Phase 95 | Complete |
| CPRO-05 | Phase 95 | Complete |
| GKIND-01 | Phase 96 | Complete |
| GKIND-02 | Phase 96 | Complete |
| GKIND-03 | Phase 96 | Complete |
| GKIND-04 | Phase 96 | Complete |
| GKIND-05 | Phase 96 | Complete |
| SROW-01 | Phase 97 | Complete |
| SROW-02 | Phase 97 | Complete |
| SROW-03 | Phase 97 | Complete |
| SROW-04 | Phase 97 | Complete |
| SROW-05 | Phase 97 | Complete |
| LREAD-01 | Phase 98 | Complete |
| LREAD-02 | Phase 98 | Complete |
| LREAD-03 | Phase 98 | Complete |
| LREAD-04 | Phase 98 | Complete |
| LREAD-05 | Phase 98 | Complete |
| FINDS-01 | Phase 99 | Complete |
| FINDS-02 | Phase 99 | Complete |
| FINDS-03 | Phase 99 | Complete |
| FINDS-04 | Phase 99 | Complete |
| FINDS-05 | Phase 99 | Complete |
| WX-01 | Phases 92–99 (every phase) | Complete |
| WX-02 | Phases 92–99 (every phase) | Complete |
| WX-03 | Phases 92–99 (every phase) | Complete |
| WX-04 | Phases 92–99 (every phase) | Complete |
| WX-05 | Phases 92–99 (every phase) | Complete |
| WX-06 | Phases 92–99 (every phase) | Complete |
| WX-07 | Phases 92–99 (every phase) | Complete |

**Coverage:**
- v1.12 requirements: 47 total (40 phase-specific + 7 cross-cutting)
- Mapped to phases: 47 (40 phase-specific, each to exactly one of Phases 92 to 99: Phase 92 5, Phase 93 5, Phase 94 5, Phase 95 5, Phase 96 5, Phase 97 5, Phase 98 5, Phase 99 5; 7 cross-cutting, each applying to all eight)
- Unmapped: 0

---
*Requirements defined: 2026-11-27*
*Last updated: 2026-11-27 after roadmap creation (traceability filled)*
