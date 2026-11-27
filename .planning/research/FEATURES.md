# Feature Research — v1.12 Arch Wave 17 (Phases 92–99, ARCH-139..146)

**Domain:** internal architecture deepenings of an Effect v4 authorization monorepo (no new user-facing features; "features" here are
the observable behaviour a deepened module must keep, the interface it must deliver, and the extras worth taking).
**Researched:** 2026-11-27 (tree: `arch-wave-17` at `0212bc42`, i.e. `866622ef` plus the milestone-start docs commit; no source differs)
**Confidence:** HIGH for every evidence correction (each was read on this tree, `file:line`). MEDIUM for the Phase 97 and Phase 98
design judgements (they are reasoning from the import graph and the ADRs; Phase 98 is a spike by decision D5).

Baselines measured today, not quoted: `node scripts/check-api-surface.mjs` prints `943 export(s) documented across 9 package(s)`;
`pnpm circular` (madge) prints `No circular dependency found`, 246 files. All nine packages are at `0.12.0`, so a "Breaking" changeset
is a `minor` (precedent: `.changeset/core-port-facts-on-the-description.md`, which points at a `## 0.13: …` section of
`apps/website/src/content/docs/docs/reference/upgrading.md`).

Reading guide for the roadmap author: a phase's "Preserve" list is what its first plan pins with characterisation tests written
against `HEAD` (seen green before the change, per `_SHARED-CONTEXT.md` test-first rule). "Table stakes" are the interface the phase
must deliver to count as done. "Differentiators" are extra locality worth taking in the same phase. "Anti-features" would break an
ADR, a budget in `scripts/check-house-style.mjs`, the public surface or a user preference.

---

## Public-surface and changeset summary (answers "which phases change gate 13?")

| Phase | Public names change? | api-surface count | Changeset (precedent: Wave 16 gave every phase one) | Why |
|-------|----------------------|-------------------|-----------------------------------------------------|-----|
| 92 | No | 943 | `@qadi/devtools` patch, "No export changes" | `joinQuestions`/`JoinInput` are package-private (`packages/devtools/test/surface.tst.ts:176` pins `joinQuestions` as not exported). `GatesSnapshot`, `RegistryRead`, `AskedRead` (public, `index.ts:52-53`) must keep their shape. |
| 93 | No | 943 | `@qadi/react` patch | `dehydrateDecisions`/`hydrateDecisions` stay (`index.ts:31`); `dehydrateWith`, `hydrateWith`, `planDehydration`, `planHydration`, `HydrationEvent`, `HydrationHooks` are not in the barrel. |
| 94 | No | 943 | `@qadi/audit` patch | `CodecMade.ts` and `UnwrittenRow.ts` are out of the barrel (not in `packages/audit/src/index.ts`); the public refusal unions `ArchiveInputRefusal`/`RetentionInputRefusal` keep their members. |
| 95 | No | 943 | `@qadi/devtools` patch | `ConfigurePrologue`, `sameFields`, the feeds' internals are package-private. |
| 96 | No | 943 | `@qadi/react` patch | `GateKind` stays a public type (`index.ts:26`); `GateIdentity`, `KIND_FACTS` are not exported. |
| 97 | **Yes, @qadi/core** | 943 → about 945 (decide at discuss; range 942–946) | **`@qadi/core` Breaking minor** + `@qadi/devtools` patch + upgrade-guide entry | `SignatureAnswer` (`core/src/index.ts:571`, `spec/overview.md:292`), `signatureAnswerFromSignatures` (`index.ts:563`, overview `:279`) and `actedAnswerFromEvents` (`index.ts:84`, overview `:276`) are public. Devtools depends only on core's barrel, so handing `Remedies` "the row's outcome" needs outcome types and `isHeld` exported. |
| 98 | No (`PortAccess.ts` is not in core's barrel) | 943 | `@qadi/core` patch if code lands; none if closed as a rejection | `askActed`, `askRelationship`, `askCustom`, `askSignature`, `readAttribute` are internal. But it edits AGENTS.md §6's `NOT_CALLABLE_PIN_BUDGET` row for `PortAccess.tst.ts` and possibly §5. |
| 99 | Names stay, **homes move** | 943 | `@qadi/react` patch + `@qadi/devtools` patch, "No export changes" (precedent `audit-named-barrel.md`) | `HydrationDrop`, `HydrationDropReporter` (`index.ts:20`, from `DeveloperSignals.ts`) and `HydrationMismatch`, `HydrationMismatchReporter` (`index.ts:42-43`, via `QadiAtoms.ts`) move to `HydrationEvent.ts`; `spec/overview.md:583` and the barrel's per-module groups change (`named-barrel` rule, INV-QD-427). |

Only Phase 97 needs the Breaking changeset. If the planner wants a zero-Breaking wave, Phase 97 must be reshaped so devtools gets the
outcome through a new additive export while the old function stays, which keeps the pass-through the phase exists to remove. Recorded
as an anti-feature below.

## Cross-cutting constraints every phase inherits

| Constraint | Source | Bites in |
|------------|--------|----------|
| `pnpm circular` must stay clean; a type-only import back counts as a cycle | ADR-QD-037, ADR-QD-204 | 94, 97, 99 (and 98 if it adds a module) |
| Per-file Stryker score of touched files must not fall; a drop is closed by a test, never labelled EQUIVALENT | `_SHARED-CONTEXT.md` XC-05 | all |
| Every `spec/` Source cell that names a moved file is checked (`pnpm spec:verify:strict`, gate 13, `spec:claims`) | AGENTS.md §11, §15 | 94 (file names), 99 (module homes), 97 (names) |
| Do not run `node scripts/next-id.mjs`; ids are reserved (ADR 205–212, CCR 484–491, BEH 796–835, INV 429–444); unused ones are named in the CCR row | `_WAVE17-CONTEXT.md` | all |
| `NOT_CALLABLE_PIN_BUDGET` rows move with their file | AGENTS.md §6 | 98 (`PortAccess.tst.ts`: 6 pins) |
| `UNTRACED_BUDGET`, `SWITCH_BUDGET`, `ANY_BUDGET`, `MODULE_STATE_BUDGET` are exact counts checked both ways | AGENTS.md §5, §5a, §6 | 98 (§5), 99 (module state stays 1) |
| Closed union over widening; no `Record<string, unknown>` | user memory | 92, 93, 96 |
| Never `Effect.orDie` in evaluation paths; no `as`/`!`/`any` | AGENTS.md §4, §6 | 97, 98 |

---

## Phase 92 — ARCH-139 (devtools): the gates join reads the feed's closed unions

### Preserve (pin first)
The join is `joinQuestions` (`packages/devtools/src/model/Gates.ts:359`) fed by `joinInputOf` (`DockModel.ts:301`) and held in a
`makeDerivedStore` keyed on `JoinKey {feed, supplied, unsampled}` (`DockModel.ts:289-293`, key built at `:403-410`).

- Questions view precedence: questions read (rows, or `Empty`) → `questionsFailed` → `unsampled` → `Absent` (`Gates.ts:325-335`).
- Registry view: `Failed` first, then `Absent` (unhanded), `Empty`, `Listed` (`Gates.ts:337-345`); a failed registry leaves each row's `asking`
  `undefined` and lists no guard (`Gates.ts:360-366`), so no row claims "nothing mounted" about a registry nobody could read.
- The two failures are independent: a failed questions read leaves the registry view alone (`Gates.test.ts:402` builds both).
- Supplied questions win over the thunk's; the thunk's read is withheld while the poll has not sampled **and nothing was supplied**
  (`DockModel.ts:305`, `:409`); a thunk failure is carried but moot when questions are supplied.
- Reference stability: the questions snapshot keeps its reference when nothing moved (BEH-QD-583, INV-QD-343).
- Gap to close first: no test enumerates the whole input space at the dock level. Write one table over
  `RegistryRead` (Unwatched | Read | Failed) × `AskedRead` (Unhanded | Read | Failed) × supplied (absent | present) × unsampled (false | true)
  = 36 cells against `HEAD`'s `QuestionsSnapshot`, before any edit. That table is what lets the 19 `joinQuestions(...)` rows in
  `Gates.test.ts` be rewritten safely.

### Table stakes
- `joinQuestions` takes the `GatesSnapshot` (and the supplied questions and the unsampled fact), not an optional-field record.
  `registryInput`, `askedInput`, `joinInputOf` (`DockModel.ts:265-309`) and `Gates.ts`'s `JoinInput` (`:305-314`) are deleted.
- The state "`gates` set and `failed` set" cannot be written. Today `Gates.test.ts:354`, `:366`, `:402` build exactly that state to pin
  "failed wins"; those rows become a type-level pin (`Gates.tst.ts`) that the combination does not compile, plus the surviving behavioural rows.
- `input.failed === undefined` is no longer re-checked (`Gates.ts:360`, `:365`); the failed-registry branch is one arm of one `Match`.
- The "unsampled" rule is stated once: `isUnsampled(status)` already is (`DiagnosticsFeed.ts:87`); what is stated three times is
  "unsampled only matters when nothing is supplied and withholds the thunk's read" (`DockModel.ts:305`, `:409`; `Gates.ts:332`). Put that
  in one place the join reads.
- Update `Gates.test.ts` (19 calls), `Lens.adapter.test.tsx:44`, `Lens.questions.characterisation.test.tsx:39`; `questionsPanelInput.ts:9`
  and `DockModel.test.ts:1349` only mention the function in comments.

### Differentiators
- Make the join's input a single closed value, e.g. `{ feed: GatesSnapshot; supplied; unsampled }`, so `JoinKey` and the join input are the
  same type and the derived store's `key` is the join's argument. Removes one translation layer, not just one function.
- Have the Match arms live beside `RegistryRead`/`AskedRead` consumers in `Gates.ts`, so a fourth `RegistryRead` member is a compile error
  where the view is decided (today it is a compile error in `DockModel.ts`, one module away from the views it feeds).

### Anti-features
- Adding a field to the public `RegistryRead.Failed` / `AskedRead.Failed` to carry anything (both are exported, `index.ts:52`); that is a
  public-type change in a "no surface change" phase.
- Moving the join into `GatesFeed.ts`: ADR-QD-162 and ADR-QD-169 keep the feed host-code-only and the join a pure dock-model function over
  one snapshot (INV-QD-357, INV-QD-343). Do not give the join `Effect` or a listener.
- Widening `JoinKey` with the whole `shownReading` snapshot: the derived store compares key fields by identity (`sameFields`), so a field
  that changes on every sample recomputes the join (BEH-QD-583 regression).

### Touches
ADR-QD-162 (gates are the eighth store), ADR-QD-169 D6–7 (one feed). BEH-QD-506, 583, 616, 700. INV-QD-343, 357, 358. Reserved: ADR-QD-205,
CCR-QD-484, BEH-QD-796–800, INV-QD-429–430.

### Complexity: MEDIUM
Two source files, about 25 test call sites, one new 36-cell characterisation. The risk is the derived-store key identity, not the types.

### Evidence verification (`_WAVE17-CONTEXT.md` Phase 92)
All line references hold on this tree: `DockModel.ts:265` (`registryInput`), `:274` (`askedInput`), `:289` (`JoinKey`), `:301` (`joinInputOf`),
`:409` (unsampled); `Gates.ts:305-372`, `:332` (unsampled), `:360` and `:365` (the two `failed` re-checks); 19 `joinQuestions(` calls in
`Gates.test.ts`, one each in `Lens.adapter.test.tsx` and `Lens.questions.characterisation.test.tsx`.
Soft correction: the context says "92 before 95 (both edit `GatesFeed.ts`)". The change as described in PROJECT.md edits `DockModel.ts` and
`Gates.ts`, not `GatesFeed.ts` (the snapshot union is already closed there, `GatesFeed.ts:69-72`). The order 92 → 95 is still right
(95 changes the producer of the snapshot 92 consumes) but the stated reason only holds if 92 adds something to `GatesFeed.ts`.

---

## Phase 93 — ARCH-140 (react): hydration is tested through its plan

### Preserve (pin first)
- **Emission order and count-before-announce.** Each event counts first and announces second (`HydrationEvent.ts:183-225`), events are
  emitted only after the whole plan is built (`HydrationEngine.ts:419`, `:493`, `:714`), and inside each reporter call "its reason is
  already counted and what was seeded or written has not been yet" (`HydrationDropEvents.test.ts` header). A reporter that throws is
  contained (`contain`, `DeveloperSignals.ts`) and changes no result, seed or count (ARCH-60).
- Dehydrate side: one `LeftOut` per non-empty reason in declared order, then `Dehydrated`; first entry's subject names the payload; foreign
  subject dropped before encoding, so "both foreign and unencodable" is `ForeignSubject` (`HydrationEngine.ts:437-480`).
- Hydrate side: a refused payload is **one** `PayloadRefused` and counts `Math.max(1, entries.length)` (`HydrationEvent.ts:199`); a
  subject mismatch refuses whole (`HydrationEngine.ts:638`); empty payload with `subjectId: undefined` is silent (`:622-628`); entry drops
  are bucketed (`HydrationBuckets.ts`), then `Seeded`.
- Counters: `qadi_hydration_{dehydrated,seeded,dropped,rechecks,mismatches}_total`; mismatches are a strict subset of rechecks
  (`HydrationEvent.ts:212-220`, INV-QD-045, INV-QD-385/386, BEH-QD-230/231/686/690).
- Wire bytes: dehydrated payload JSON is byte-for-byte unchanged (`HydrationSeedFields.test.ts`, `HydrationPayload.test.ts`).
- Gap to close first: nothing asserts a plan's events as values; the 4 tests that read metric deltas (`HydrationCounts`,
  `HydrationDropEvents`, `HydrationEngine`, `HydrationEvent`) plus `DeveloperSignalReporters.test.tsx:162` cannot scope the default registry
  ("a test cannot scope", `HydrationEngine.test.ts:35`), so they are order-sensitive to each other.

### Table stakes
- **Three** event sets, not two: dehydrate side (`Dehydrated`, `LeftOut`), hydrate side (`PayloadRefused`, `EntriesDropped`, `Seeded`), and the
  re-check side (`Rechecked`, emitted by `SeededQuestion.ts:231`, which no plan produces). The current single `HydrationEvent` union
  (`HydrationEvent.ts:113-135`) and all-optional `HydrationHooks` (`:148-152`) let a wrong-side event compile, be counted and never be
  reported. Each side gets its own closed union and a **required** hook (`leftOut`, `dropped`, `mismatch`; required property that may hold
  `undefined`, as `reporterFor` returns `undefined` for none).
- `planDehydration` (`HydrationEngine.ts:437`) and `planHydration` (`:603`) are exported from the module for tests only; the barrel and the
  `exports` map keep them unreachable (ADR-QD-099).
- Tests assert `plan.events` as values (`assert.deepStrictEqual`, `Data.taggedEnum` values are structural), not registry deltas. Exactly one
  conformance test per side keeps the counter side (the delta read) so INV-QD-045 stays evidenced.
- The duplicate name goes: `dehydrateWith` (`HydrationEngine.ts:488`) and `dehydrateDecisions` (`:737`) become one function. **The surviving
  name is `dehydrateDecisions`** (public, `index.ts:31`, in `spec/overview.md`). Three test files import `dehydrateWith`
  (`HydrationDropEvents.test.ts:37`, `HydrationEngine.test.ts:22`, `HydrationSeedFields.test.ts:29`) and are retargeted.
- `hydrateWith` is not a duplicate: `hydrateDecisions` delegates to `atoms.hydrate` (`HydrationEngine.ts:771-776`), whose closure
  (`QadiAtoms.ts:334-340`) calls `hydrateWith` with the private seed lookup (ADR-QD-039/080: "looked shallow, earns its keep"). Keep it.

### Differentiators
- One `project` `Match.type` per side at module scope (AGENTS.md §5a), so each is exhaustive over its own set and no arm handles a foreign tag.
- Derive the three event types from one tag table so `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS` (ADR-QD-183 D4) and the buckets still map
  one-to-one; keep their `OnlyMember`/`ReasonRaisedBy` pins.
- Make `emitAll` per-side (`emitDehydration(plan, hooks)`, `emitHydration(plan, hooks)`), so "a plan is emitted after it is built, in order"
  has one statement per side.

### Anti-features
- Exporting a plan through `index.ts`, or removing the `exports` closed list protection: ADR-QD-078's "private so a second caller cannot skip
  the report" is answered only by ADR-QD-099 (package-private modules are unimportable). Reopen ADR-QD-078 by amendment, do not weaken ADR-QD-099.
- Re-bucketing the drop reasons or changing counts: ADR-QD-183's buckets and ARCH-60's projection table are kept as is.
- Declaring a metric or a scoped registry in a test to "isolate" counts: `METRIC_ID_LITERAL_BUDGET` forbids test declarations, and an Effect
  4 off-fiber write always hits the default registry (user memory `reference_effect_metric_registry_keying`).
- Narrowing by `Exclude<HydrationEvent, …>` over the old union: user preference is the full closed union per side, not a derived widening.
- Putting `Rechecked` in a plan: `SeededQuestion` emits it on the re-check path, outside any plan; folding it into a plan changes when the
  counter moves (INV-QD-045 ordering).

### Touches
ADR-QD-078 (reopened), ADR-QD-183 (kept), ADR-QD-039, ADR-QD-052, ADR-QD-099. BEH-QD-230, 231, 686, 690. INV-QD-045, 170, 385, 386.
Reserved: ADR-QD-206, CCR-QD-485, BEH-QD-801–805, INV-QD-431–432.

### Complexity: MEDIUM-HIGH
13 `Hydration*` files to keep green while the event types are split, 4,445 lines of tests, 3 retargeted imports, one reopened ADR.

### Evidence verification and corrections
- `planDehydration` does **not** return `{ value, events }`: it returns `{ payload, events }` (`HydrationEngine.ts:437-440`, `:479`);
  `planHydration` returns `HydrationPlan { initialValues, events }` (`:603`, `:590-592`). Use these names in the plan.
- Line drift: `dehydrateWith` is at `:488` (context says ≈493); `hydrateWith` at `:706` (≈714). `planDehydration` `:437`, `planHydration` `:603`,
  `dehydrateDecisions` `:737`, `HydrationEvent.ts:148`, `SeededQuestion.ts:231` all hold.
- "four test files use the private name": **three** import `dehydrateWith`/`hydrateWith` (listed above). A fourth, `HydrationEvent.test.ts`,
  imports neither.
- "12 `Hydration*` test files (~3.9k lines)": there are **13** (`ls test/Hydration*`: 10 `.test.ts(x)` and 3 `.tst.ts`) totalling **4,445**
  lines (4,065 without the `.tst` files). Only four of them read metric deltas.
- "`dehydrateDecisions` is the same function under a second name" is true but one-sided: the **public** name is `dehydrateDecisions`; deleting
  it would be a Breaking change. Delete `dehydrateWith`.
- The hook trio is `leftOut`/`dropped`/`mismatch` (`HydrationEvent.ts:148-152`): three hooks for three sides, matching the three-set finding.

---

## Phase 94 — ARCH-141 (audit): fold the cycle-dodge files

### Preserve (pin first)
- INV-QD-400, ADR-QD-190: only `encodeAuditEntry`/`decodeAuditEntry` make a row; membership is **identity in a `WeakSet`**, not `instanceof`
  (a prototype answers `instanceof`, `Object.create` fakes it); the row and its `record` are frozen before they are recorded
  (`AuditEntry.ts:110-126`); a host cannot record a row of its own (module out of the barrel).
- INV-QD-399/423/424, ADR-QD-202: admission order `now` → key material / `maxAgeMs` → rows; the list is read once, each index once, first
  refused entry stops the scan (`HostBatch.ts`, `AdmissionOrder.characterisation.test.ts`, `ForeignRows.test.ts`, `BatchReadOnce.test.ts`).
- The documented limit: the registry is **one per loaded copy** of the module; a row from another copy is refused as
  `ArchiveInputInvalid` naming `entries` (`CodecMade.ts` header). The fold must keep this, and must not lift it with a `globalThis` registry.
- INV-QD-341 / BEH-QD-578: the unwritten row table: `NotWired` → `Lost("not_wired")`, `Staged` → `StagingOnly`, `StageFailed` →
  `Lost("failed")`, read by `durabilityOf` (`AuditWriteOutcome.ts:114-115`), `lostLabel` and `unwrittenLine` (`AuditWriteReport.ts:95`, `:128`);
  `UnwrittenRow.tst.ts` pins "a fourth variant is refused" and "the row's word is the lost label's word".
- The public refusal members `EntriesNotAList` and `EntryNotMadeByCodec` (inside `ArchiveInputRefusal` and `RetentionInputRefusal`).

### Table stakes
- `markCodecMade`/`isCodecMade` become module-local to `AuditEntry.ts`: the `WeakSet` is declared there; the guard is one exported function
  from `AuditEntry.ts` typed `entry is AuditEntry` (so `HostBatch.ts:75`'s `isCodecMadeRow` second guard disappears); `madeByCodec` keeps
  freeze-then-record. `CodecMade.ts` is deleted.
- `RowsRefusalCases` moves beside `NowRefusalCases` in `HostBatch.ts` (`:23`); `ArchiveFacts.ts:36`, `Retention.ts:29` and
  `HostBatch.tst.ts:16` re-point. **`Retention.ts:29` imports it too; the context lists only AuditEntry, HostBatch and ArchiveFacts.**
- `unwrittenRow`, `UnwrittenRow`, `LostWord` move into `AuditWriteOutcome.ts` over the **real** `UnwrittenStaging` union
  (`AuditWriteOutcome.ts:56`); the structural `UnwrittenTag` (`UnwrittenRow.ts:24-29`) disappears; `AuditWriteReport.ts:25-26` re-points;
  `UnwrittenRow.test.ts`/`.tst.ts` re-point (file names may stay or fold; `traceability.md:273`, `:925` name them).
- Each fold proven acyclic by `pnpm circular` and recorded per fold (ADR-QD-204's verdict-table style). Today's baseline: 246 files, clean.
  Static reasoning agrees: `AuditEntry.ts` imports only `@qadi/core` and `CodecMade.ts`; `HostBatch.ts` already imports `AuditEntry.ts`;
  `AuditStagingPort.ts` imports only `type AuditEntry`; `UnwrittenRow.ts` imports only `effect/Match`.
- Spec Source/Enforcement cells re-pointed: `invariants.md:3391`, `:4046`, `:4629`, `:4641`, `:4956`; `traceability.md:273`, `:321`, `:322`,
  `:925`; `behaviors/33-audit-pipeline.md:669`, `:1225`, `:1291`, `:1329`; stale prose in `AuditArchive.ts:154`, `ArchiveFacts.ts:27`,
  `:137`, `:144`, `Retention.ts:47`, `:51`.

### Differentiators
- State the one-copy limit once, in `AuditEntry.ts`, next to the `WeakSet`, with the same "install one copy" guidance.
- Give `AuditWriteOutcome.ts` the `LostWord` type so `LostLabel["staging"]` (`AuditWriteReport.ts:37`) is derived rather than pinned equal by a
  tstyche test.
- Delete the doc paragraph in `ADR-QD-202` D1 that explains why the guard cannot live beside the record, by amending it (dated note), not rewriting it.

### Anti-features
- A registry on `globalThis` or `Symbol.for` to "make the guard cross copies": defeats INV-QD-400 (any host could record a row); named as rejected in `CodecMade.ts`.
- `instanceof AuditEntry` as the guard: rejected by ADR-QD-190 (prototype-answerable).
- Exporting the guard or the class from the barrel: the class is deliberately exported as a type alone (`AuditEntry.ts:106`).
- Folding `HostBatch.ts` into `AuditEntry.ts` or vice versa: ADR-QD-202's single admission step and ADR-QD-190's codec are separate concepts
  (`AuditWriteReport` and `HostBatch` are "looked shallow, earns its keep").
- Changing any refusal member, message or the order of admission.

### Touches
ADR-QD-161 D3, ADR-QD-190, ADR-QD-202 D1 (amended), ADR-QD-204's fold table (extended), ADR-QD-037. BEH-QD-578, 721, 722, 781–785.
INV-QD-341, 399, 400, 423, 424. Reserved: ADR-QD-207, CCR-QD-486, BEH-QD-806–810, INV-QD-433–434.

### Complexity: LOW-MEDIUM
Three small source moves; the real work is the spec re-pointing and the per-file mutation held (`CodecMade.ts`'s one static mutant was killed by hand
in ADR-QD-202; that kill must move with the arrow to `AuditEntry.ts`).

### Evidence verification and corrections
`CodecMade.ts` is 59 lines; `markCodecMade` `:30`, `RowsRefusalCases` `:42`, `isCodecMade` `:58`. `AuditEntry.ts:46` imports it, `:125` calls it.
`HostBatch.ts:14-15` imports, `:75` is the second guard, `:99` uses it. `ArchiveFacts.ts:36`. `UnwrittenRow.ts` is 40 lines, `UnwrittenTag`
`:24-29`, `unwrittenRow` `:34`; `AuditWriteOutcome.ts:24` imports it (this is the edge that forced the structural copy);
`AuditWriteReport.ts:25-26`. Corrections: (1) `Retention.ts:29` is a fourth importer of `RowsRefusalCases`. (2) `HostBatch.ts` "≈27–28" holds
`NowRefusalCases`/`NowRefusal` (`:23-28`); the `RowsRefusalCases` constructors are built at `:29-31`. (3) The no-cycle claim is now measured
(madge clean at 246 files) but not yet proven for the folded graph; that is the phase's job.

---

## Phase 95 — ARCH-142 (devtools): the configure prologue owns the held input

### Preserve (pin first)
- ADR-QD-192 order, pinned by `ConfigurePrologue.test.ts` (161 lines): closed guard → normaliser → read held → identity gate → hold →
  steps. A refused input throws before anything moves (ADR-QD-191); a configure after close reads and publishes nothing (BEH-QD-636,
  INV-QD-420); the wanted value is held **before** the steps, and steps read the held value when they run, so a configure nested in a step
  decides (ADR-QD-192).
- INV-QD-403 / BEH-QD-732–733: a configure that moves no input reaches no host code, with the one exception that any configure retries a failed
  watch (`GatesFeed.ts:287`).
- INV-QD-404: every input field is compared (`sameFields`, `ExternalStore.ts:153`); an absent input is a state of its own (`sameFieldsOrAbsent`,
  `:169`); `{}` differs from `undefined` for diagnostics.
- Snapshot identity: an unchanged `{status, reading}` (`DiagnosticsFeed.ts:179-183`) or `{registry, asked}` (`GatesFeed.ts:223-227`) publishes nothing
  and keeps the reference, because the dock's join key compares the snapshot by identity (Phase 92) and `ExternalStore.set` only compares references
  (`:111`), so a freshly built snapshot object would always notify.
- GatesFeed failure memo behaviour (`GatesFeed.ts:180-221`): the same failure (same `name: message` key, or `"unreadable"` when reading the key
  throws, `:117-126`) keeps the previous `Failed` object; a different one makes a new one; the registry's memo is cleared on every read and
  set only on a failure.
- Characterise the memo with a table before touching it: 2 sources × {same failure twice, different failure, failure then success,
  throwing `name` getter}.

### Table stakes
- `makeConfigure` owns `held`: it takes the initial held value and returns the `configure` plus a read of the held value, so the three feeds'
  `held: () => held` / `hold: (wanted) => { held = wanted; }` copies (`TimelineFeed.ts:194-198`, `DiagnosticsFeed.ts:213-217`,
  `GatesFeed.ts:285-289`) and their `let held` declarations go. The rule keeps `complete`, `same` and `closed` (and `closed` is stated once, as
  `runs.closed`, rather than three times; a feed with a stated run passes its run).
- "An unchanged two-field snapshot publishes nothing" is stated once, by reusing `ExternalStore.ts`'s `sameFields` (e.g. a
  `setIfFieldsChanged`/`setFields` on the store, so `show` and `publish` shrink to a call).
- `GatesFeed.readRegistry` and `readAsked` share one "keep the previous value when the failure key is unchanged" step with the key stored by the
  caller, not as two loose `let` variables (`registryKey`, `askedKey`, `:157-158`).
- `ConfigurePrologue.test.ts` is rewritten for the new interface (call order of `complete`/`same`/hold/steps, nested configure) and each of
  the three feeds' existing configure tests stays untouched and green.

### Differentiators
- Have the prologue itself return `before`/`wanted` to steps as today, and also expose `held()` so `restart` (`DiagnosticsFeed.ts:226`) and
  `plan()` (`TimelineFeed.ts:166-170`) read the same cell the prologue wrote, which kills the "stale closure" class of bug by construction.
- Let `GatesFeed` express "failed watch is retried" as part of `same` still, but name it `retryWhen` so the rule's one stated exception is
  visible at the interface (ADR-QD-192 §5).

### Anti-features
- Adding a `key` field to the public `RegistryRead.Failed`/`AskedRead.Failed` to hold the memo key: both are exported (`index.ts:52`);
  keep the key outside the public value.
- Moving `GatesFeed`'s cadence fork into the prologue: ADR-QD-200 D4 says the gates feed "shares only the prologue; it keeps forking its cadence
  before it publishes". Reordering it breaks BEH-QD-733.
- Making the prologue a class or giving it listeners/notification: ADR-QD-177/194 keep notification in `callAll` and the store.
- Folding `DockModel.configure` into this prologue: it has seven steps and a different ADR (ADR-QD-191/194, BEH-QD-735).
- Replacing `sameFields` with deep equality or `Equal.equals` (INV-QD-404 is per-field identity; policy objects must not be walked on a poll tick).

### Touches
ADR-QD-192 D2 (held inputs, identity gate), ADR-QD-200 D4 (amended), ADR-QD-191, ADR-QD-194, ADR-QD-177. BEH-QD-731–735, 771–773.
INV-QD-403, 404, 419, 420. Reserved: ADR-QD-208, CCR-QD-487, BEH-QD-811–815, INV-QD-435–436.

### Complexity: MEDIUM
Three feeds and one prologue, but the order is already pinned. The hazard is performance and identity of `sameFields` on a hot path
(`Object.entries` + `Map` per call): measure `show` on a 1-per-interval poll before reusing it per sample.

### Evidence verification
All references hold: `ConfigurePrologue.ts` is 49 lines and `makeConfigure`'s body is 6 lines (`:40-48`); `TimelineFeed.ts:190-199` (`closed` `:192`,
`held` `:194`, `hold` `:196-198`); `DiagnosticsFeed.ts:208-218` (`:210`, `:213`, `:215-217`); `GatesFeed.ts:281-291` (`:283`, `:285`, `:288-290`);
`DiagnosticsFeed.show` `:179-183`; `GatesFeed.publish` `:223-227`; `GatesFeed.readRegistry` `:180`, `readAsked` `:203`; `ExternalStore.ts:153`.
Only three feeds call `makeConfigure` (`TimelineFeed.ts:190`, `DiagnosticsFeed.ts:208`, `GatesFeed.ts:281`); `DockModel` does not.
Context's "92 before 95 (both edit `GatesFeed.ts`)": see Phase 92; for 95 the real overlap with 99 is `DiagnosticsFeed.ts` and `TimelineFeed.ts`.

---

## Phase 96 — ARCH-143 (react): gate-kind facts live beside `GateKind`

### Preserve (pin first)
- The eight-row truth table of `KIND_FACTS` (`useGate.ts:51-61`): `wraps` is true for `Can` and `Cannot` only; `grouped` is true for `usePolicies` and
  `useQuestions` only (ids `${base}/${name}`, `useGate.ts:238`).
- `element` is carried only for a wrapping kind (`GateWriter.ts:388`), and the hook ref only when a writer exists and the kind wraps
  (`useGate.ts:245`); a hook has no node, "enumerable and not locatable" (`GateWriter.ts` `GateInstance.element` doc).
- Reconcile behaviour (ADR-QD-186, INV-QD-391/392, BEH-QD-701–705): same identity is kept (same `Registered` object) and told the new state;
  changed identity unregisters then registers; `policy`/`resource` alone do not re-register (the atom stands for them).
- Gap: add a table test over the eight kinds asserting the registered `element`/`ref` presence, written against `HEAD`, so deriving `wraps`
  from `kind` is a no-op by construction.

### Table stakes
- A fact table keyed by `GateKind`, a closed `Record<GateKind, { wraps; grouped }>`, lives in `GateWriter.ts` beside the type (React-free, ADR-QD-140),
  and `useGate.ts` reads it (`:210`).
- `GateIdentity.wraps` (`GateWriter.ts:308`) is removed; `reconcile` reads the table through `identity.kind` (`:388`); `sameIdentity`
  (`:322-323`) compares `kind`, `atom`, `marker` only, with its doc updated; `useGates` stops passing `wraps` twice (`:245`, `:251`).
- The unreachable rows go: `GateWriter.reconcile.test.ts` default `{ kind: "useCan", wraps: false }` (`:52-55`), the `wraps: true` overrides
  (`:135`, `:142`, `:150`), "re-registers when only wraps changed" (`:337`, title `:344`); `GateWriter.reconcile.tst.ts:63`, `:75`, `:87` drop `"wraps"`
  from the pinned key set; `GateWriter.test.tsx:27` follows.
- The "only `Can` and `Cannot` wrap" sentence is stated once (today in `GateInstance.element`'s doc, `KIND_FACTS`'s doc and `useGates`'s doc).

### Differentiators
- Derive `GateKind` itself from the table (`keyof typeof KIND_FACTS`) so the union and its facts cannot drift; the type is identical, so the
  public `GateKind` is unchanged. Gate it with the existing `DecisionOutcome.tst.ts`-style both-ways pin.
- Make the test helper build identities from a kind, so an impossible `(useCan, wraps: true)` identity cannot be constructed in tests either.

### Anti-features
- Exporting the table or `GateIdentity` from the barrel (`index.ts:23-29` lists the five public gate names; adding one is a gate-13 row and a
  count change in a "no surface change" phase).
- Importing React into `GateWriter.ts` (ADR-QD-140: React-free below the atom set).
- Keeping `wraps` on the identity "for test convenience".
- Putting the table in `@qadi/devtools`: devtools reads `GateInstance.element` and must not learn kinds.

### Touches
ADR-QD-186 D3 (compared fields, amended), ADR-QD-111 (`KIND_FACTS`, D-49-b), **ADR-QD-140 D3** ("`useGate.ts` holds the hooks. `KIND_FACTS`, …"; the context
omits this one, and `053-a-gate-can-be-found.md:81` also names `KIND_FACTS` in `useGate.ts`). BEH-QD-068, 701–705. INV-QD-046, 391, 392.
Reserved: ADR-QD-209, CCR-QD-488, BEH-QD-816–820, INV-QD-437–438.

### Complexity: LOW
One table move, one field removal, three test files. The only risk is the typing of `useGates` (it builds identities in a `Record.map`).

### Evidence verification
All hold: `GateKind` `GateWriter.ts:32`; `GateIdentity.wraps` `:308`; `sameIdentity` `:322-323`; `reconcile` reads `identity.wraps` `:388`;
`KIND_FACTS` `useGate.ts:51-61`; `wraps` passed at `:245` (the `ref`) and `:251` (the identity). Reconcile test default `useCan/false` at
`:55`; the pin "re-registers when only atom, kind, wraps or marker changed" is at `:337-344`. Note `useCan` + `wraps: true` is also what rows
`:135-150` use for the `element` behaviour, so those rows are rewritten with `kind: "Can"`, not deleted.

---

## Phase 97 — ARCH-144 (core + devtools): the signature answer goes into the one verdict row

### Preserve (pin first)
- INV-QD-353 / BEH-QD-606: every leaf tag has one `LEAF_VERDICTS` row, read by `evaluate` and `toPredicate` through `isHeld`
  (`LeafNeeds.ts:301`, `:376-388`); `HasSignature` today: `matched ? Held : onFile === 0 ? NoneOnFile : NoneMatching` (`LeafNeeds.ts:385-386`), so
  the deny reason distinguishes "nothing on file" from "none match". That distinction must survive byte for byte
  (`LeafVerdict.test.ts`, `LeafNeeds.test.ts`).
- INV-QD-354 / BEH-QD-607: acted `Unknown` denies both polarities (`actedRow`, `LeafNeeds.ts:313-319`).
- The span: `qadi.matched` is on the signature span from `disclose`, which reads the signatures themselves via `signatureMatches`
  (`SignatureHistory.ts:166`), so a **served** read (which builds no answer) leaves the same attribute; `onFile` stays off the span (ADR-QD-109,
  BEH-QD-227). `qadi.interpreter` is the constant `"evaluate"` for the signature read.
- The read and the fixture judgement cannot answer differently (`SignatureHistory.test.ts` agreement over fixture rows, `signatureAnswerOf`'s
  single rule, `SignatureMatch.ts:39-46`); a refused key fails closed and never throws (BEH-QD-410, ADR-QD-189 D4).
- Remedies: `RemedySignatureConformance.test.ts` and `RemedyActedConformance.test.ts` compare the remedy table with core's evaluation;
  a requirement the port refuses is skipped with the port's refusal.
- `MissingResourceId` for a `Resource`-scoped leaf with no id, on the port's own span (INV-QD-288/426).

### Table stakes
- `LEAF_VERDICTS.HasSignature` takes `(leaf, signatures)` and decides from `signatureMatches(signatures, leaf.meaning, leaf.signerRole)` and
  `signatures.length`; `askSignature` (`PortAccess.ts:594`) returns the signatures it read, not a `SignatureAnswer`; `signatureAnswerOf`
  (`SignatureMatch.ts:39`) and the `SignatureAnswer` interface (`SignatureHistory.ts:119`) stop being a pass-through. `LeafNeeds.ts:28`
  loses its type import from `SignatureHistory.ts`.
- Remedies no longer decides "held": `Remedies.ts:605` (`answer === "Acted"`) and `:635` (`answer.matched`) read the row's outcome through
  `isHeld`, so INV-QD-353's "one row both interpreters read" has no third reader.
- Public surface is consciously changed and recorded: `SignatureAnswer` removed or re-purposed, `signatureAnswerFromSignatures` and
  `actedAnswerFromEvents` answer an outcome, and the outcome types plus `isHeld` are exported. A Breaking `@qadi/core` changeset, an upgrade-guide
  section (`## 0.13: …` in `apps/website/src/content/docs/docs/reference/upgrading.md`), `spec/overview.md` rows
  (`:276`, `:279`, `:292` change), `packages/core/test/surface.test.ts` value lines, and `SignatureHistory.tst.ts:16` (pins the result type) updated together.

### Differentiators
- Do the same for acted in this phase (the context's "fixture judgements" is plural and Remedies' `:605` is the acted twin): the judgement for a
  `HasActed` leaf returns the row's outcome narrowed to what a closed-world fixture can give (`Held | NotPerformed`, no `Unknown`,
  ADR-QD-189 D2), so one table of judgement types says which outcome each leaf's fixture can produce.
- One shared helper so `askSignature`'s read and the fixture judgement both go "request → rows → row" through the same function
  (the shape ADR-QD-134 gave `readScoped`).

### Anti-features
- A boolean "held" for Remedies: ADR-QD-189 rejected a boolean ("it hides both refusals", `189-*.md:131`) and INV-QD-353 forbids a third reader of the answer.
- Having a port module import `LeafNeeds.ts` to build the outcome. **This is the design trap:** `LeafNeeds.ts` imports types from the port modules
  (`DecisionHistory.ts` `ActedResult` `:8`, `RelationshipResolver.ts` `RelatedResult` `:14`, `SignatureHistory.ts` `SignatureAnswer` `:15`), and
  `ScopedLeaf.ts:19-21` already records that routing through it "would close a cycle". The outcome must be composed in a module **above** the
  port modules and `LeafNeeds.ts` (or the `ActedResult`/`RelatedResult` types must move to a leaf first). Prove with `pnpm circular`.
- Keeping `SignatureAnswer` alive "for compatibility": user preference is the complete design; breaking is allowed with a Breaking changeset and
  an upgrade-guide entry (D6).
- Exporting `LEAF_VERDICTS` or `LeafNeeds.ts` wholesale from the barrel to give devtools the row: it is core's interpreter table, not a host API.
- Changing `SignatureMatch.ts` semantics (`signedAt`, `algorithm`, `keyId` are trust-on-presence, ADR-QD-058).

### Touches
ADR-QD-167 (each leaf's answer is one row), ADR-QD-189 (judgement return types, amended), ADR-QD-058, ADR-QD-109, ADR-QD-134. BEH-QD-092, 093, 227,
410, 606–608. INV-QD-007, 018, 288, 353, 354, 426. Reserved: ADR-QD-210, CCR-QD-489, BEH-QD-821–825, INV-QD-439–440.

### Complexity: HIGH
The only phase with a public Breaking change, a cycle hazard, a devtools consumer, an upgrade-guide section and new gate-13 rows.

### Evidence verification and corrections
`PortAccess.ts:594-612` is `askSignature`; the answer is built at `:601-606` (context ≈600–606 holds). `LeafNeeds.ts:385-386` (`LEAF_VERDICTS.HasSignature`,
context ≈386 holds); `SignatureHistory.ts:119` (`SignatureAnswer`) and `:166` (`disclose`) are the `≈119, ≈166` the context attributes to `LeafNeeds`'s
import; the import itself is `LeafNeeds.ts:28` and its use `:353`. `Remedies.ts:605` and `:635` are exact. Corrections and omissions:
(1) The context never says `SignatureAnswer`, `signatureAnswerFromSignatures` and `actedAnswerFromEvents` are **public**; they are, which makes this a Breaking phase.
(2) `signatureAnswerFromSignatures` (`SignatureHistory.ts:480-496`) also calls `signatureAnswerOf`; so the pass-through has two producers, not one.
(3) `SignatureMatch.ts`'s own header says it is a leaf "for a reason of layering"; deleting `signatureAnswerOf` may let it shrink to `signatureMatches` only.
(4) 97 → 98 is a real dependency: both rewrite `askSignature`.

---

## Phase 98 — ARCH-145 (core): one leaf read keyed by leaf tag (spike first)

### Verdict on viability (answer to the owner's explicit question)

**The full unification, "one leaf read keyed by leaf tag replacing the five `ask*` reads", does not look viable as a code change under AGENTS.md §5 and
ADR-QD-203 without amending both, and its payoff is small. The likely correct outcome is the recorded rejection D5 allows, plus one narrow, cheap
slice that is viable: state the missing-resource name once.** Reasons, each checked on this tree:

1. **The leverage left is small.** ADR-QD-134 and ADR-QD-203 already unified the part that mattered: every scoped read goes through one `readScoped`
   (`PortAccess.ts:360`) typed from the `LEAF_NEEDS` rows, and every read ends in one `readPort` (`:199`) built from the description's `asks`
   (`port.asks[leaf._tag](leaf, { subject, resource })`). What is left per read is a 6–10 line wrapper that picks a port, an `Interpreter` and a
   `relation` string (`:497-508`, `:552-559`, `:568-577`, `:594-612`). Walk's four port arms (`Walk.ts:185`, `:242`, `:260`, `:278`) turn an answer into
   a verdict and sentence and stay regardless: the dispatch `evaluateNode` is a budgeted `switch` (SWITCH_BUDGET).
2. **The signatures are genuinely different.** `readAttribute` takes `(interpreter, subject, leaf)` and never opens a span on a subject hit
   (`:457-467`, `Walk.ts:346`); `askActed` takes an interpreter, has two overloads so an `AnyActedLeaf` read cannot fail with `MissingResourceId`
   (`:526-538`, used by `Predicate.ts:591`); `askRelationship`/`askCustom`/`askSignature` take **no** interpreter, so `"toPredicate"` is not admissible
   (`toPredicate` refuses those leaves, ADR-QD-055/INV-QD-056); `askSignature` post-processes (Phase 97 removes that). One function keyed by tag has to
   re-encode all of that in a type-level table (answer, error, service, interpreter-admissibility per tag), which is more type machinery than the five wrappers.
3. **§5 says these reads "stay `Effect.fn` and traced"** (AGENTS.md §5, "The boundary stops exactly at these three"). A single generic function cannot be
   `Effect.fn(<static name>)`; it must either build five `Effect.fn(port.span)` in a table (keeps §5 literally, but then it is five functions again) or use
   `Effect.withSpan(d.span)` as `servePortRead` does (`:628-632`). The second changes the construct §5 names and is a measured-cost question, not an argument.
   `UNTRACED_BUDGET` (3) stays untouched only if the reads stay traced.
4. **ADR-QD-203's bench gate stands.** "Reopening the routing needs a new measurement" (`203-*.md:324`). The gate of record: `scripts/bench/ab.sh <patch> <out> 4
   base <variant> packages/core/bench/Evaluate.bench.ts .` then `node scripts/bench/analyze.mjs …`, 37 workloads (the file has 37 `bench(` calls today, including
   the two `scoped-heavy` ones at `Evaluate.bench.ts:514`, `:517` that exist for exactly this path), no workload more than 5% slower, geomean no worse than +2%.
   The landed routing measured -0.5% / -0.3% on the scoped-heavy workloads; a per-read tag lookup that replaces five static call sites with a table read starts
   from a measured zero and can only add cost.
5. **The test win is smaller than stated.** "`PortAccess.test.ts` has 25 per-read cases a leaf-tag table could replace" does not match the file: 760 lines,
   23 `it.effect` call sites, and four of the seven describe blocks are already tables (the 9-row local-vs-served table `:344-410`, the 3-row missing-id
   table `:576-612`, the 2×2 scope loop `:690-695`).

### Viable slice (recommended instead, or in addition to a rejection)
- **State the missing-resource name once.** Today the name passed to `readScoped`/`requireResourceId` is spelled by hand at three read sites
  (`PortAccess.ts:504` `leaf.event`, `:558` `leaf.relation`, `:600` `leaf.meaning`) and two judgements (`DecisionHistory.ts:397`, `SignatureHistory.ts:491`).
  One per-port function on the description (or a `missingName` derived beside `asks`) removes all five and makes the name impossible to disagree with the
  request. **Pitfall to pin first:** the judgements fail closed on unreadable members (`DecisionHistory.ts:393` omits a non-string `event` from the request), so a name
  derived from the *request* can differ from `leaf.event` read raw; characterise the unreadable-member cases (ADR-QD-189 D4, BEH-QD-410) before choosing the source.
- Replace the `relation: string` parameter of `readScoped` by the derived name; that is a package-private signature change, no surface, no benchmark beyond a sanity A/B.

### Preserve (pin first, whichever outcome)
`PortFacts.characterisation.test.ts` (the route table over every scoped leaf tag, scope, site shape and interpreter, with span list, question and counts);
`PortAccess.test.ts`; the span goldens in `EvaluationSpan.contract.test.ts`; INV-QD-288/289/425/426 and BEH-QD-445/588/789/227; the baseline bench run on `HEAD`
recorded **before** any variant (the ADR-QD-203 style: fixed patch committed first, then one run).

### Table stakes (if code lands)
- A benchmark spike first (D5): the five reads as today (base) vs one keyed read (variant), 4+4 interleaved rounds, the ADR-QD-203 statistic and gate.
- If the variant fails the gate or §5 cannot be kept, the phase closes with ADR-QD-211 + CCR-QD-490 stating the measurement and the rejection; no code change; BEH/INV ids named
  unused.
- If it passes: reads stay traced, `UNTRACED_BUDGET` unchanged, `PortAccess.tst.ts` pins re-expressed through `Params<…>` with positive twins, AGENTS.md §6's table row for that file
  updated with the budget in the same change.

### Differentiators
- Derive the leaf-tag → (port, interpreter-admissibility) facts from the descriptions' `asks` keys and `LEAF_NEEDS` rather than a new hand table (ADR-QD-134's rule).
- Record the measurement in `spec/process/house-rules-evidence.md` style so the next reopening starts from numbers.

### Anti-features
- Replacing the traced reads with `Effect.fnUntraced` ("one shared child-walk driver measured and rejected", ADR-QD-073 addendum; §5 says reopening needs a new measurement).
- Hiding the interpreter admissibility behind a runtime check: `"toPredicate"` for relationship/custom/signature must stay a compile error.
- Loosening `readScoped`'s `need`-typed routing or adding a per-read `LEAF_NEEDS` lookup: ADR-QD-203 D7 ("No row is read at run time and no matcher is built").
- A cast to unify the heterogenous answer/error types (§6 forbids `as`/`any`); `ANY_BUDGET` is exact.
- Putting `readAttribute` in the keyed read: its subject-first short circuit must emit no span (INV-QD-044 note, `PortAccess.ts` header).

### Touches
ADR-QD-109, ADR-QD-134, ADR-QD-203 (benchmark gate), ADR-QD-073, ADR-QD-077, AGENTS.md §5. BEH-QD-227, 445, 588, 789, 790. INV-QD-288, 289, 345, 425, 426.
Reserved: ADR-QD-211, CCR-QD-490, BEH-QD-826–830, INV-QD-441–442.

### Complexity: HIGH (spike) / LOW (the name slice)

### Evidence verification and corrections
Lines hold: `resolveAttribute` `PortAccess.ts:439`, `readAttribute` `:457`, `readActed` `:497`, `askActed` `:526/:532/:538`, `askRelationship` `:552`, `askCustom` `:568`,
`askSignature` `:594`. Hand-passed names: `:504`, `:558`, `:600`, `DecisionHistory.ts:397`, `SignatureHistory.ts:491` (five sites; the context says "3 sites here and at"
two more, correct). Walk arms: `evaluateActed` `:185`, `evaluateHasRelationship` `:242`, `evaluateHasCustom` `:260`, `evaluateHasSignature` `:278` (correct). Corrections:
(1) The context's "four port arms" leaves out the fifth read, `readAttribute` (`Walk.ts:346`), which has a different shape. (2) Not all five asks are keyed per leaf by
`asks` the same way: `asks.HasActed` and `asks.HasNotActed` share a port, so "keyed by leaf tag" has seven tags over five ports. (3) The "25 per-read cases" figure is not in the
file (see reason 5). (4) The context says AGENTS.md §5 and ADR-QD-203 constrain this; the ADR text that binds is `203-*.md:324` and the bench-gate section `:150-210`.

---

## Phase 99 — ARCH-146 (devtools + react): the review's small finds

Four independent sub-items; plan them as four small plans, in this order, so each is revertible alone.

### 99a. Pre-build placeholders stated once in the feed

**Preserve:** the first pass of `useDiagnostics`/`useTimeline`/`QuestionsPanel` before a feed exists; `Off` without options, `Starting` with them; one
constant per case so the first pass keeps one identity (`DiagnosticsFeed.ts:128-137`); the placeholder timeline store is inert (all seven members,
`TimelineFeed.ts:142-150`, `isPaused` always false); ADR-QD-192's recorded `Starting, Off, Starting` bug (add or keep a test that renders
`useDiagnostics` with and without options across the pass before the feed exists).
**Table stakes:** `idleDiagnostics(options)` (`DiagnosticsFeed.ts:136`) states the "options present ⇒ `Starting`" rule once, from the same source as the
feed's own `starting` step (`:187`) and `diagnosticsStarting`; `idleTimeline` is derived from the timeline store's own inert shape rather than a
hand-written seven-member copy; `NO_HYDRATION` (`QuestionsPanel.tsx:94`) moves beside `HydrationView.Unwired()` in the model; `useSimulationSession.ts:39-45`
(`noSubscription`/`useSnapshotOf`) states its absent-session read once.
**Differentiator:** one `idleStore(snapshot)` helper in `ExternalStore.ts`, so every placeholder is a `ReadableStore` built the same way.
**Anti-feature:** exporting any placeholder from a barrel (ADR-QD-173 D5 keeps them private); making the headless interface (`makeXFeed`) return a placeholder, since a
headless shell has "no pass-before-build".

### 99b. Hydration vocabulary moves into `HydrationEvent.ts`

**Preserve:** the public names and their shapes: `HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch`, `HydrationMismatchReporter` (`index.ts:20`,
`:42-43`); `DecisionEntry` (`index.ts:38`); the console line's sentence is untouched (it stays in `DeveloperSignals.ts`, the one exempt file for
`no-ambient-console`); no import cycle.
**Table stakes:** the four types are declared in `HydrationEvent.ts` (it currently imports them as types from `DeveloperSignals.ts`, `HydrationEvent.ts:70-74`;
that import direction reverses: `DeveloperSignals.ts` imports them from `HydrationEvent.ts`, which imports nothing from it, so no cycle; prove with `pnpm circular`);
`HydrationSeedLookup` (`HydrationEngine.ts:721`) sits with `SeedSlot` (`SeededQuestion.ts:62`) or beside the engine's other private types, one place; the two
re-export hops (`HydrationEngine.ts:79` → `QadiAtoms.ts:40` → `index.ts:42-43`) become one barrel line naming `./HydrationEvent.ts`; the stale comments are corrected
(`HydrationEngine.ts:76-78`, `QadiAtoms.ts:38-39`: "`DeveloperSignals.ts` stays out of the barrel" is false since `index.ts:20` names two of its types). Barrel groups
re-sorted by module path (named-barrel rule); `spec/overview.md:583` Source cell and the rows for the other three names re-pointed.
**Differentiator:** retarget the 16 test and source files that import these types from `DeveloperSignals.ts` in one mechanical commit (list: `grep -l` shows
`DeveloperSignals.test.ts`, `Hydration.test.ts`, `HydrationCounts`, `HydrationDropEvents`, `HydrationEngine`, `HydrationEvent`, `HydrationPayload`, `QadiAtoms`,
`SeededQuestion`, `UntrustedSeams`, `DeveloperSignalReporters.test.tsx`, `hooks.test.tsx`, `QadiProvider.lifetime`/`.seed`, and the two `.tst.ts`).
**Anti-feature:** a re-export of the moved names from `DeveloperSignals.ts` "so imports keep working" (INV-QD-427: no module exists to publish names; each name at one module);
moving `reporterFor`/`SIGNALS` out of `DeveloperSignals.ts`.
**Ordering:** after Phase 93, which types `HydrationHooks` and edits the same `HydrationEvent.ts`.

### 99c. `SIGNALS`' unread `resolved` is deleted or enforced

**Facts:** `EntryFacts.resolved` / `Resolution` (`DeveloperSignals.ts:293-299`) is set on all seven entry rows (`:406-451`) and read by no code; only `.often` (`:484`,
`defaultOf`) and `.entries[entry].option` (`:508`, `reporterFor`) are read. `DeveloperSignals.test.ts:130-141` says so, and ADR-QD-184's own text admits it
(`184-*.md:115-118`: "`resolved` is read by no code … detects a row changed without review and is no evidence of when a reporter is resolved").
**Recommendation (opinionated):** delete it, because a table field no code reads is a claim nothing keeps true; the timing is pinned where it is real, by "when each
reporter is resolved" in `DeveloperSignalReporters.test.tsx`. Move the sentence to the entry-point doc comments. "Enforce" would mean making a resolver read it, which only
adds a branch to a hot-enough path for no behaviour.
**Preserve:** `reporterFor` semantics (supplied replaces default, wrapped by `contain` under the option name; default only under its condition); every row's `speaks`/`often`/option;
the per-entry timing tests unchanged.
**Table stakes:** `Resolution`, `EntryFacts.resolved`, the seven `resolved:` values and the test's `writtenOutTable` field (`DeveloperSignals.test.ts:132`, `:152-159`) go; ADR-QD-184
**D6** (not D1; D1 only lists the row facts, D6 `:69` is "the table says when") and BEH-QD-695 ("Each reporter is resolved when its row says") and INV-QD-387 are amended so
they stop saying the table states when. `MODULE_STATE_BUDGET` (the latch) is untouched.
**Anti-feature:** keeping the field "as documentation" with a test that compares it to a copy of itself (the thing the review found); adding a second table to hold it.

### 99d. `StoppedBox` copy joins its `FEEDS` table

**Preserve:** every test id (`qadi-diagnostics-*`, `qadi-timeline-*`), the focus target after Restart (`[data-diagnostics-status]`, `[data-testid='qadi-dock-body']`), the
alert-at-mount and record-at-commit rules (ADR-QD-201, INV-QD-421/422, BEH-QD-776/777), `data-sampled` rendered only when given, the exact copy strings in
`TimelineNotice.tsx` and `DiagnosticsNotice.tsx`.
**Table stakes:** `StoppedBoxProps` has 8 props (`notice`, `reason`, `lead`, `body`, `reasonLabel`, `restartLabel`, `feed`, `sampled`; `StoppedBox.tsx:63-80`); the `FEEDS` row
(`:55-60`, today `{ hooks, focusTarget }`) gains `lead`/`body`/labels (or the notice files hand one `copy` object), so the box takes the notice plus the reason and the feed picks its
own copy; the header comment (`:5-7`, "the caller owns the copy and the test-id prefix") is corrected because the table already owns the prefix.
**Differentiator:** keep `FEEDS` closed over `StoppedFeed` so a third feed is TS2741 for its copy too.
**Anti-feature:** moving the ledger back into the component (ADR-QD-197/201); passing a `key` from a notice; putting the copy in `theme.ts`.

### Touches
ADR-QD-173 D5 (kept), ADR-QD-184 D1/D6 (amended), ADR-QD-201 (kept), ADR-QD-192 (the Starting bug), ADR-QD-197. BEH-QD-691, 695, 776, 777. INV-QD-387, 388, 421, 422, 427.
Reserved: ADR-QD-212, CCR-QD-491, BEH-QD-831–835, INV-QD-443–444.

### Complexity: MEDIUM
Many small edits and a wide mechanical retarget; each sub-item is LOW on its own. Must run last (D3): it edits `DiagnosticsFeed.ts`/`TimelineFeed.ts` after 95, and
`HydrationEvent.ts`/`DeveloperSignals.ts`/`StoppedBox.tsx` after 93, 95 and Wave 16's Phase 88.

### Evidence verification and corrections
Holds: `DiagnosticsFeed.ts:122-137` (`idle` `:122`, `IDLE_*` `:128-129`, `idleDiagnostics` `:136`); `TimelineFeed.ts:142-157` (`idleTimeline` `:142`, `idleTimelineStatus` `:153`);
`QuestionsPanel.tsx:94`; `useSimulationSession.ts:39-45`; `DeveloperSignals.ts:293-299`, `:406-451`, `:484`, `:508`; `HydrationSeedLookup` `HydrationEngine.ts:721`, implemented `QadiAtoms.ts:334`;
re-export chain `HydrationEngine.ts:79` → `QadiAtoms.ts:40` → `index.ts:42`; stale comments `HydrationEngine.ts:76-78`, `QadiAtoms.ts:38-39`; `StoppedBox.tsx` 8 props, `FEEDS` `:55-60`.
Corrections: (1) `resolved`'s decision is **ADR-QD-184 D6**, not D1 (the context's "ADR-QD-184 D1"). (2) `HydrationDrop` and `HydrationDropReporter` already reach the barrel directly from
`DeveloperSignals.ts` (`index.ts:20`), so the "two re-export hops" apply to `HydrationMismatch`/`HydrationMismatchReporter` only; the Drop pair moves homes without a hop. (3) The sixteen
files that name these types are listed above; the context does not count them.

---

## Feature dependencies

```
92 (join reads snapshot) ──soft──> 95 (producer of that snapshot; only a hard edge if 92 edits GatesFeed.ts)
95 (prologue/held/closed) ─────────> 99a (idleDiagnostics/idleTimeline edit the same feeds)
93 (typed hooks per side) ─────────> 99b (vocabulary moves into HydrationEvent.ts)
93 ─ 95 ─ (Wave 16 Phase 88's StopLedger) ─> 99d (StoppedBox copy)
97 (askSignature stops post-processing) ─> 98 (one read; spike measures the final shape)
94, 96: independent of every other phase (audit; react GateWriter/useGate)
99c (SIGNALS.resolved): independent; run inside 99 for one ADR-QD-184 amendment
```

Notes: "strictly serial 92 → 99" (D3) satisfies every edge. 94 and 96 could run in any slot; their position changes nothing except spec-register churn. 99 is the only phase whose
**ids** span two packages (devtools and react), so it needs two changesets.

### Dependency notes
- **97 enables 98:** after 97 `askSignature` is a plain `readScoped` plus a return, and the leaf-read spike measures the shape that would ship.
- **93 enables 99b:** the typed hooks in `HydrationEvent.ts` and the moved vocabulary are one file; doing 99b first would be rewritten by 93.
- **95 enables 99a:** `idleDiagnostics`/`idleTimeline` sit next to the `held` state 95 moves.
- **Conflict:** none of the eight phases conflicts with another; the shared contention is the spec registers (`invariants.md`, `traceability.md`, `README.md` CCR table), which is why execution is serial.

## MVP definition (what must be true to call the wave done)

### Launch with (all eight, per decision D1)
- [ ] 92: join reads `GatesSnapshot`; impossible `gates`+`failed` state unwritable; 36-cell characterisation green on `HEAD` and after.
- [ ] 93: three typed event sets with required hooks; plans asserted as values; one `dehydrateDecisions`; one conformance test per counter side.
- [ ] 94: `CodecMade.ts` and `UnwrittenRow.ts` gone; `pnpm circular` clean after each fold; spec cells re-pointed.
- [ ] 95: prologue owns held and closed; `sameFields` reused; memo stated once; all three feeds' configure tests untouched.
- [ ] 96: `wraps` derived from `kind`; unreachable rows deleted; `GateKind` unchanged.
- [ ] 97: row takes `(leaf, signatures)`; Remedies reads the row's outcome; Breaking changeset + upgrade-guide + overview rows.
- [ ] 98: bench spike run under the ADR-QD-203 gate; ADR + CCR recording the outcome (rejection acceptable); the missing-resource-name slice taken if it passes characterisation.
- [ ] 99: four small items, each with its own plan; barrel groups and overview re-pointed; `resolved` deleted with ADR-QD-184 D6 amended.

### Add after validation
- [ ] 98 full unification: only if the spike shows no workload over 5% slower, geomean within +2%, and §5 is amended by ADR for `Effect.withSpan` (or five table-built `Effect.fn`s).

### Future consideration
- [ ] Moving `ActedResult`/`RelatedResult` to a leaf module so `LeafNeeds.ts` imports no port module (removes the Phase 97 cycle hazard permanently).
- [ ] An `idleStore` helper shared by every placeholder (99a differentiator).

## Evidence-correction register (consolidated; every line is on this tree)

| # | Context claim | Correction | Where |
|---|---------------|------------|-------|
| 1 | 92: "92 before 95 (both edit `GatesFeed.ts`)" | 92's change set is `DockModel.ts` and `Gates.ts`; the producing union is already closed at `GatesFeed.ts:69-72` | `DockModel.ts:265-309`, `Gates.ts:305-372` |
| 2 | 93: `planDehydration`/`planHydration` "return `{ value, events }`" | `{ payload, events }` and `HydrationPlan { initialValues, events }` | `HydrationEngine.ts:437-440`, `:590-592`, `:603` |
| 3 | 93: `dehydrateWith ≈493`, `hydrateWith ≈714` | `:488` and `:706` | `HydrationEngine.ts` |
| 4 | 93: "four test files use the private name" | three: `HydrationDropEvents.test.ts:37`, `HydrationEngine.test.ts:22`, `HydrationSeedFields.test.ts:29` | `packages/react/test` |
| 5 | 93: "12 `Hydration*` test files (~3.9k lines)" | 13 files (10 test, 3 tst), 4,445 lines (4,065 without tst); 4 read metric deltas | `ls test/Hydration*` |
| 6 | 93: "`dehydrateDecisions` is the same function under a second name" | the public name is `dehydrateDecisions`; the private one to delete is `dehydrateWith` | `index.ts:31`, `HydrationEngine.ts:488`, `:737` |
| 7 | 93: hooks `{ leftOut?, dropped?, mismatch? }` over two sides | three sides; `Rechecked` is emitted by `SeededQuestion.ts:231`, outside both plans | `HydrationEvent.ts:134`, `:148-152` |
| 8 | 94: `CodecMade` "imported by `AuditEntry`, `HostBatch`, `ArchiveFacts`" | also `Retention.ts:29` (and `HostBatch.tst.ts:16`) | `packages/audit` |
| 9 | 94: `HostBatch.ts` "builds the `RowsRefusalCases` values (≈27–28)" | those lines are `NowRefusalCases`; `RowsRefusalCases` constructors are `:29-31` | `HostBatch.ts` |
| 10 | 96: ADR list omits ADR-QD-140 | ADR-QD-140 D3 puts `KIND_FACTS` in `useGate.ts`; ADR-QD-053 note `:81` too | `spec/decisions/140-*.md:79` |
| 11 | 97: (silent on surface) | `SignatureAnswer`, `signatureAnswerFromSignatures`, `actedAnswerFromEvents` are public: Breaking | `core/src/index.ts:84`, `:563`, `:571`; `overview.md:276`, `:279`, `:292` |
| 12 | 97: `LeafNeeds` imports a type from `SignatureHistory.ts` "(≈119, ≈166)" | the import is `LeafNeeds.ts:28` (use `:353`); `:119` and `:166` are in `SignatureHistory.ts` | `LeafNeeds.ts`, `SignatureHistory.ts` |
| 13 | 98: "four port arms" in `Walk.ts` | five reads: `readAttribute` (`Walk.ts:346`) has a different shape | `Walk.ts` |
| 14 | 98: "`PortAccess.test.ts` has 25 per-read cases" | 23 `it.effect` sites in 760 lines; four describe blocks are already tables | `PortAccess.test.ts` |
| 15 | 99: `resolved` under "ADR-QD-184 D1" | the "table says when" decision is D6 (`184-*.md:69`); D1 lists the facts; the admission is `:115-118` | `spec/decisions/184-*.md` |
| 16 | 99: re-export "chain Engine ≈79 → QadiAtoms ≈40 → index ≈42" | correct for `HydrationMismatch*`; `HydrationDrop*` reach the barrel straight from `DeveloperSignals.ts` | `index.ts:20`, `:42-43` |
| 17 | wave: "api-surface count 943" | confirmed by running the gate today; 97 is the only phase that moves it | `node scripts/check-api-surface.mjs` |

Everything else in `_WAVE17-CONTEXT.md` checked out to within a few lines: `DockModel.ts` ≈264–310/409, `Gates.ts` ≈305–372/332, `HydrationEvent.ts` ≈148, `SeededQuestion.ts` ≈231,
`CodecMade.ts` 59 lines, `UnwrittenRow.ts` 40 lines, `ConfigurePrologue.ts` 49 lines and its 161-line test, the three `held`/`hold` copies, `GateWriter.ts` ≈32/308/323/388, `useGate.ts` ≈51–61/245/251,
`PortAccess.ts` ≈439–612, `Remedies.ts` 605/635, `LeafNeeds.ts` ≈386, `DeveloperSignals.ts` ≈293–299/406–451/490/508, `StoppedBox.tsx` 8 props and `FEEDS` ≈55–60.

## Sources

- Tree reads (HIGH): the files cited inline, all under `/Users/mohammadalmechkor/Projects/Perso/qadi/packages/*/src` and `packages/*/test`.
- Gates run today (HIGH): `node scripts/check-api-surface.mjs` (943 exports, 9 packages); `pnpm -s circular` (no cycle, 246 files).
- Governing text (HIGH): `AGENTS.md` §1–§17; `spec/decisions/` 037, 039, 053, 058, 073, 078, 080, 094, 099, 109, 111, 134, 140, 161, 162, 167, 169, 173, 177, 183, 184, 186, 189, 190, 191, 192, 194,
  197, 200, 201, 202, 203, 204; `spec/invariants.md` INV-QD-045, 046, 170, 288, 289, 341, 343, 345, 353, 354, 357, 358, 385–388, 391, 392, 399, 400, 403, 404, 419–427;
  `spec/behaviors/*` titles for the BEH ids named per phase.
- Precedent for changesets and upgrade guide (HIGH): `.changeset/core-port-facts-on-the-description.md`, `.changeset/core-signature-answer-from-signatures.md`,
  `.changeset/audit-named-barrel.md`; `apps/website/src/content/docs/docs/reference/upgrading.md` (sections `## 0.13: …`, last at `:1423`).
- Bench gate (HIGH): `spec/decisions/203-*.md:150-210`, `scripts/bench/ab.sh`, `scripts/bench/analyze.mjs`, `packages/core/bench/Evaluate.bench.ts` (37 `bench(` calls).
- Design judgements for Phase 97 (cycle hazard) and Phase 98 (viability) are MEDIUM: derived from the import graph (`LeafNeeds.ts:8-15`, `ScopedLeaf.ts:19-21`) and the ADRs, not from a built prototype.
