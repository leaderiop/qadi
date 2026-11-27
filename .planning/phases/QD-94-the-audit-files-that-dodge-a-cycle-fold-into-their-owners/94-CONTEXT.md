# Phase 94: The audit files that dodge a cycle fold into their owners - Context

**Gathered:** 2026-11-27 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-27
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Nothing here is Breaking: `@qadi/audit`'s barrel, its
`exports` map and every public name, kind and signature stay as they are. Every name this phase moves, retypes or deletes
is package-private.)
**Status:** Ready for planning

<domain>
## Phase Boundary

Two `@qadi/audit` source files exist only so that an import cycle does not form:

- `CodecMade.ts` holds the record of the rows the codec made. It cannot name `AuditEntry`, because `AuditEntry.ts` imports
  it to fill the record. So its guard answers `boolean`, and `HostBatch.ts` adds a second guard, `isCodecMadeRow`, to read
  that answer as `entry is AuditEntry`. It also holds `RowsRefusalCases`, a type the admission step builds values of.
- `UnwrittenRow.ts` holds the one row per unwritten staging. It cannot import `UnwrittenStaging`, because
  `AuditWriteOutcome.ts` imports it. So it restates the union's three tags structurally as `UnwrittenTag`.

This phase folds each concept into the module that owns it:

- The record goes into `AuditEntry.ts`. It is module-private there, and one exported guard narrows to `AuditEntry`.
- `RowsRefusalCases` goes into `HostBatch.ts`, beside `NowRefusalCases`.
- `unwrittenRow`, `UnwrittenRow` and `LostWord` go into `AuditWriteOutcome.ts`, typed by the real `UnwrittenStaging`.
- Both files are deleted. Each fold is shown acyclic by `pnpm circular` at its own commit.

No behaviour changes. A row is still refused by the same rule, at the same index, with the same refusal. The lost-entry
row still gives the same durability, label word and log line. The public surface stays identical.

Code read at HEAD `fcd195f5` (Phase 93 complete, on `arch-wave-17` off `main` at `866622ef`). Phases 92 and 93 touched
no `@qadi/audit` file, so the line numbers below hold at the phase base. The phase base is the parent of the first
Phase 94 commit.

- **The record.** `packages/audit/src/CodecMade.ts` (59 lines) imports only `effect/Predicate`.
  - The header (1-23) states the identity rule: `instanceof` is answered by a prototype, and `Object.create` gives any
    object a row's. It also states the one-copy-per-loaded-module limit and why a `globalThis` registry is refused.
  - The record is `const codecMade = new WeakSet<object>()` (27).
  - `export const markCodecMade = <Row extends object>(row: Row): Row` is at 30-33.
  - `export type RowsRefusalCases` (42-47) holds `EntriesNotAList { value: unknown }` and
    `EntryNotMadeByCodec { index: number }`, with its doc at 35-41.
  - `export const isCodecMade = (entry: unknown): boolean => Predicate.isObjectKeyword(entry) && codecMade.has(entry)`
    is at 58-59. The doc at 49-57 says the type "is not named here because `AuditEntry.ts` imports this module".
- **The row.** `packages/audit/src/AuditEntry.ts` (206 lines).
  - Its imports (34-46) are `effect/Data`, `effect/Effect`, `effect/Result`, `effect/Schema`, `@qadi/core` and
    `{ markCodecMade } from "./CodecMade.ts"` (46). It imports no other audit module.
  - The class doc (59-93) says at 68 "each row the codec makes is also recorded in `CodecMade.ts`".
  - `class AuditEntry extends Data.Class<…>` (94-103) is exported as a type only (105).
  - `madeByCodec(record, sequenceNumber)` (107-126) builds the row, freezes the record and the row, and then
    `return markCodecMade(row)` (125). Its doc names `markCodecMade` at 109. It is the only caller of `markCodecMade`, and
    `encodeAuditEntry` (144) and `decodeAuditEntry` (190) are its only callers.
- **The admission step.** `packages/audit/src/HostBatch.ts` (128 lines).
  - Its imports (11-15) are `effect/Data`, `effect/Result`, the type `AuditEntry`, `{ isCodecMade }` and the type
    `RowsRefusalCases` from `./CodecMade.ts`.
  - `NowRefusalCases` is at 17-26. Its doc says "shared into both public refusal unions as `RowsRefusalCases` is".
  - `type NowRefusal`/`type RowsRefusal` are at 28-29, and the `taggedEnum` constructors at 30-31.
  - `isCodecMadeRow = (entry: unknown): entry is AuditEntry => isCodecMade(entry)` is at 68-75, with a doc on why the
    guard lives here (71-73). It is called once, in `admitRows` (99).
- **The rows-fragment importers.** `ArchiveFacts.ts:36` and `Retention.ts:29` (`import type { RowsRefusalCases } from
  "./CodecMade.ts"`), and `test/HostBatch.tst.ts:16` (4 uses at 49, 58, 77, 88).
  - Comments naming `CodecMade.ts`: `ArchiveFacts.ts` 27, 137 and 144; `Retention.ts` 47 and 51; `AuditArchive.ts` 154;
    `AuditEntry.ts` 68 and 109; `HostBatch.ts` 71.
- **The unwritten row.** `packages/audit/src/UnwrittenRow.ts` (40 lines) imports only `effect/Match`.
  - `LostWord = "not_wired" | "failed"` is at 16.
  - `UnwrittenRow` (19-21) is `{ durability: "StagingOnly" } | { durability: "Lost"; lost: LostWord }`.
  - `UnwrittenTag` (24-28) restates `NotWired | Staged | StageFailed` structurally.
  - The `lostRow`/`STAGING_ONLY` builders are at 30-31.
  - `unwrittenRow: (self: UnwrittenTag) => UnwrittenRow` is a hoisted `Match.type<UnwrittenTag>().pipe(
    Match.tagsExhaustive(…))` (34-40).
  - Its header (1-11) says the structural copy exists "because importing `UnwrittenStaging` from `AuditWriteOutcome.ts`,
    which imports this module, would be an import cycle (ADR-QD-037)".
- **The outcome.** `packages/audit/src/AuditWriteOutcome.ts` (117 lines) is part-public. The barrel names
  `AuditWriteOutcome`, `UnwrittenStaging`, `WrittenStaging`, `durabilityOf` and the type `Durability`.
  - It imports `{ unwrittenRow } from "./UnwrittenRow.ts"` (24).
  - `UnwrittenStaging` and its constructor value are at 47-63.
  - `durabilityOf` (103-117) reads `unwrittenRow(o.staging).durability`, and its doc names `UnwrittenRow.ts` at 106.
- **The report.** `packages/audit/src/AuditWriteReport.ts` (278 lines) imports `{ unwrittenRow }` and the type `LostWord`
  from `./UnwrittenRow.ts` (25-26).
  - `LostLabel.staging: LostWord` is at 37, and `LOST_CLAUSE: Record<LostWord, string>` at 68 (a closed key type).
  - `unwrittenLine` (94-99) and `lostLabel` (127-130) call `unwrittenRow`.
- **Barrel and exports.** `packages/audit/src/index.ts` names its exports per module (ADR-QD-204).
  - From `AuditEntry.ts` it names only `decodeAuditEntry`, `encodeAuditEntry` and the type `AuditEntry`.
  - It does not name `CodecMade.ts`, `UnwrittenRow.ts` or `HostBatch.ts` at all.
  - `packages/audit/package.json` `exports` is `.` only (ADR-QD-099).
  - `node scripts/check-api-surface.mjs` reads 943.
- **Tests.**
  - `test/ForeignRows.test.ts` (481 lines, 47 `describe`/`it` titles) is the foreign-row characterisation.
    - It has one prototype imitation, `Object.create(Object.getPrototypeOf(good),
      Object.getOwnPropertyDescriptors(good))`, at 100-106. It is given **only to `archiveAuditTrail`**.
    - `null` and a string are given only to the writer (108-111).
    - There is no `structuredClone` row anywhere in `packages/audit/test`.
    - Its "each function that takes a batch refuses what the admission step refuses" block (386-436) compares each entry
      point with `admitBatch`/`admitRows` over `hostBatchFaults.ts`'s tables. Those comparisons pin agreement, not an
      expected refusal.
  - `test/UnwrittenRow.test.ts` (76 lines, 8 titles) imports `unwrittenRow` from `../src/UnwrittenRow.ts` (14).
  - `test/UnwrittenRow.tst.ts` (29 lines, 4 rows) has `type Reader = Parameters<typeof unwrittenRow>[0]`. Its rows:
    - row 1: "every unwritten staging variant is accepted";
    - row 2: "a fourth variant is refused";
    - row 3: "the row's word is the lost label's staging word", which is `expect<LostWord>().type.toBe<
      LostLabel["staging"]>()`;
    - row 4: "a Lost row without a word is not a row".

    None is a callable pin.
  - `test/AuditEntry.tst.ts` (79 lines) imports `* as Row from "../src/AuditEntry.ts"`. Its negatives are
    `@ts-expect-error` lines, and none is a callable pin.
  - `test/AuditWriteOutcome.tst.ts` holds the 3 negative callable pins in `NOT_CALLABLE_PIN_BUDGET`. This phase does not
    edit it.
  - No test imports `CodecMade.ts`.
- **Stryker.** `stryker.audit.mjs` mutates `packages/audit/src/**/*.ts` except `index.ts`, with `ignoreStatic: true`,
  `perTest` and a break of 80. Every touched file is measured.
  - Phase 89's close (`89-mutation-close.json`): `CodecMade.ts` 5/5 with one Ignored mutant, the `ArrowFunction`
    `() => undefined` of `isCodecMade` at 58. `HostBatch.ts` 38/38 with one Ignored mutant, the `ArrowFunction` of
    `isCodecMadeRow` at 75.
  - ADR-QD-202 records that both static mutants were run by hand with static mutants on, and killed.
  - Phase 91's close: `ArchiveFacts.ts` 54/54.
  - `AuditEntry.ts`, `AuditWriteOutcome.ts`, `AuditWriteReport.ts`, `UnwrittenRow.ts`, `Retention.ts` and
    `AuditArchive.ts` have no record at their present text. The phase base measures them.
- **Madge.** `pnpm circular` on the base: **246 files, no cycle** (68 warnings).
- **Spec cells naming the deleted files or symbols** (re-verified at `fcd195f5`; the roadmap's numbers were taken at
  `866622ef` and have drifted, see Specific Ideas):
  - `spec/invariants.md`:
    - 3413, INV-QD-106 Source;
    - 4073 and 4077, INV-QD-341 Source and Enforcement;
    - 4691, INV-QD-400 Source;
    - 5006, INV-QD-424 Source, which says "asks `isCodecMade`" and is accurate after the fold, but is re-read.
  - `spec/traceability.md`:
    - 292, INV-QD-341;
    - 340, INV-QD-399, which names `CodecMade.ts`;
    - 341, INV-QD-400, which names `CodecMade.ts`;
    - 954, the test-file row for `UnwrittenRow.test.ts`/`.tst.ts`.
  - `spec/behaviors/33-audit-pipeline.md`:
    - 669-670, BEH-QD-578: "The row (`UnwrittenRow.ts`) is package-private";
    - 1225, BEH-QD-722's ` ```ts ` listing comment `// CodecMade.ts, package-private …` over `RowsRefusalCases`;
    - 1291 and 1329, BEH-QD-722 prose.
  - The ADRs: ADR-QD-161 D3 at line 80, `UnwrittenRow.ts`; ADR-QD-190 at 274-276, 352, 403-411 and 432-465;
    ADR-QD-202 D1 at 46-49 ("`CodecMade.ts` stays a leaf") and its record at 227-228; ADR-QD-204's fold verdict table at
    72-99.
  - `spec/README.md` CCR rows 376, 406 and 418 are change history and are not rewritten.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phases 92-93; not re-decided)
- **D-01: Branch, staging and hygiene.** Work only on `arch-wave-17`, on the main tree, one phase at a time.
  - No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never run `git add -A` or `git add .`. Stage paths by name.
  - Never stage `.planning/config.json`, the root `README.md`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/`,
    any `*.iter*.md`, or anything under `.planning/milestones/`.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project audit`, and `--project react` or `--project devtools` only for the earlier
    checks' rows.
  - zsh's `grep` is aliased, so verify commands use `bash -c '…'` or `/usr/bin/grep`.
  - Variants and probes run only on scratch clones, never on the tree. Leave no scratch file in the repository.
- **D-02: Reserved records only (WX-02).** Use ARCH-141, ADR-QD-207, CCR-QD-486, BEH-QD-806..810 and INV-QD-433..434.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-486 row ("Unused: …").
  - Pass `--date <real edit date>` to `scripts/spec-revise.mjs`.
  - Make review-round spec fixes in place, within this phase's own unreleased revision, with no second bump.
- **D-03: Characterise first, see every check fail (WX-06).**
  - Every behaviour or type claim this phase relies on is pinned by a test written against the unchanged code: green
    there for preserved behaviour, RED for a change.
  - A test of a new seam that only fails to compile on the base is not RED evidence (PITFALLS X-1.2). Its evidence is a
    scratch variant that turns it red.
  - Every new test, pin, phase-check mode and record check is seen failing once. The variant and the failing text are
    recorded in `94-RED-EVIDENCE.md`.
  - Every code commit records its `pnpm circular` verdict, with its file count. `pnpm check:pr < /dev/null` is green at
    the phase end (WX-01).
- **D-04: Commits and ids (WX-07).**
  - Every commit ends with exactly one trailer line, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
    `gsd-tools query commit` writes none, so amend, then read `%(trailers)`.
  - No D-number, plan-local id, requirement id (`AFOLD-0\d`, `WX-0\d`), `94-\d{2}`, `QD-94` or "Phase 94" enters shipped
    source, a test title or a BDD scenario. A title names a property.
  - Existing record ids already in titles, such as `UnwrittenRow.test.ts`'s "(ARCH-95, D-05)", are history and stay.
- **D-05: Requirement marks.** Executors never mark a requirement complete. Requirements close at verification.
  - `phase.complete` also ticks the cross-cutting WX-01..07, which span Phases 92-99. The orchestrator resets them to
    Pending by hand in the same transition, as Phases 92 and 93 needed.
  - Write requirement lines as explicit id lists, never ranges.
- **D-06: The earlier phases' checks (a ledger of tree-reading runs only).** `94-earlier-checks.mjs` follows
  `93-earlier-checks.mjs`'s design: copied scripts in `<scratch>/earlier/pNN/`, the 90/91 branch-pin rewrite in the copy
  only, and a ledger measured on a clone at Phase 94's `phase_base` with `fixed`, `reasons` and `computed` rows.
  - **What it runs:**
    - every run `93-earlier-checks.mjs` ledgers for Phases 85-92;
    - Phase 93's own `93-check.mjs` modes that read only the tree, or Phase 93's base-to-tree diff restricted to its own
      paths. The candidates to confirm on a clone are `plan-golden-held`, `shape`, `seam`, `stryker`, `records` and
      `pins`, if present;
    - `93-check.mjs --self-test`, `93-mutation.mjs --self-test` and `93-earlier-checks.mjs --self-test`.
  - Phase 93's base is an ancestor of this branch, so its range-reading modes answer.
  - **Dropped by name, with this reason:** they would judge Phase 94's commits by Phase 93's rules, and `94-check.mjs`
    states those rules for this phase. The modes are `93-check.mjs`'s `base`, `commit`, `unchanged`, `trailers`,
    `scan-ids`, `scan-forbidden`, `changesets`, `rows`, `records --close`, `circular`, `barrel` and `close`, plus every
    history, clone or `pnpm` mode `93-earlier-checks.mjs` already drops.
  - **This phase moves Phase 89's rows. The fact is measured, not predicted:**
    - `89-pinned-check.mjs` holds regions of `CodecMade.ts`, `ForeignRows.test.ts` and `HostBatch.tst.ts`.
      `89-check.mjs entry-points-first` and `records` read the audit tree.
    - The base rows commit (D-11) moves the `ForeignRows.test.ts` reasons.
    - The rows-fragment commit (D-19) moves the `HostBatch.tst.ts` import region.
    - The mark commit (D-14) produces "`CodecMade.ts` was deleted".
  - Every row a Phase 94 commit moves is a `computed` row keyed on that commit's exact subject, copied byte for byte from
    the subject table of `94-01-PLAN.md`.
  - The planner greps every copied script for `CodecMade`, `UnwrittenRow`, `HostBatch`, `AuditEntry`, `AuditWriteOutcome`,
    `ForeignRows`, `packages/audit` and `stryker.audit`.
  - A prediction that fails when its commit lands is corrected by a reviewed edit, never widened.
  - Keep the local `arch-wave-16` branch. The pinned rows read objects only it reaches.
- **D-07: The record-note shapes.** These are Phases 92 and 93's two shapes. `94-check.mjs records` accepts only them, and
  the date must equal the `--date` given to `spec-revise`.
  - An ADR gets a dated note that opens exactly `> **Note (YYYY-MM-DD, ADR-QD-207, CCR-QD-486).**`.
  - An INV or BEH restated in place gets a blockquote that opens exactly
    `> **Amended in CCR-QD-486 (ARCH-141, YYYY-MM-DD).**`.
  - Change history (old amendments, README CCR rows, CHANGELOG entries) is never rewritten.
- **D-08: Records say where a rule is decided in the code (Phase 92 review WR-01).** Every Source, Enforcement or ADR
  sentence names the function or declaration that decides the property:
  - "a row the codec did not make is refused" is decided by `isCodecMade` in `AuditEntry.ts`, asked by `admitRows` in
    `HostBatch.ts`;
  - "only the codec records a row" is decided by `madeByCodec` being the only writer of the module-private `codecMade`;
  - "a fourth staging variant is a compile error" is decided by `Match.tagsExhaustive` over `UnwrittenStaging` inside
    `unwrittenRow`.
- **D-09: Precise type claims (Phase 92 review WR-02).** Each claim states exactly what the type refuses.
  - `isCodecMade`'s `entry is AuditEntry` claims that a `true` answer is a row the codec made. That holds because only
    `madeByCodec` adds to the set, and it adds only `AuditEntry`s. It is not a structural claim about the entry, and the
    ADR says so.
  - `Reader` being exactly `UnwrittenStaging` is a type identity, and it is pinned as one (D-22).
- **D-10: Titles a later commit renames are tracked (Phase 92 review IN-01).** `94-ROWS.md` and `94-check.mjs rows` list
  every `describe`/`it`/`test` title at the phase base in every test file this phase edits. Those files are
  `ForeignRows.test.ts`, `HostBatch.tst.ts`, `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts` and `AuditEntry.tst.ts`.
  - Each title gets one fate: `kept`, `retargeted` (title identical, import or call changed), `renamed` (old title to
    new), `moved` (to `file :: title`) or `deleted` (with the reason and what holds the property now).
  - The script fails on a base title with no fate. Every spec quote of a moved or renamed title is re-pointed in the
    records plan.

### Area 1: The foreign-row characterisation on the base (AFOLD-01)
- **D-11: One new block of rows in `ForeignRows.test.ts`, landed on the phase base before any fold (AFOLD-01, WX-06).**
  Decided autonomously. The new block is titled by property, for example "a row's prototype or its structured clone is
  not a row the codec made".
  - **Three foreign rows**, each built from a row the codec made (`good`):
    - **The bare prototype:** `Object.create(Object.getPrototypeOf(good))`. It has the row's prototype and no own fields.
      This is the roadmap's `Object.create(AuditEntry.prototype)`, written this way because the class is exported as a
      type alone and no test can name `AuditEntry.prototype` as a value.
    - **The imitation:** `Object.create(Object.getPrototypeOf(good), Object.getOwnPropertyDescriptors(good))`. It has the
      prototype and the fields. Today the writer alone is given it.
    - **The clone:** `structuredClone(good)`. It has the fields as data and `Object.prototype`. It is not frozen.
  - **Five readers.** Each foreign row is given to `admitRows`, `archiveAuditTrail`, `verifySequenceIntegrity`,
    `planRetention` and `planPurge`, alone and after `good`.
  - **Literal answers.** Each answer is pinned as a literal: `EntryNotMadeByCodec { index: 0 }` alone, and
    `{ index: 1 }` after `good`, inside `ArchiveInputInvalid` or `RetentionInputInvalid`, with nothing archived or
    planned.
  - **Unedited.** The 47 existing titles and their bodies are unedited, and they stay unedited to the close
    (`94-check.mjs foreign-held`: the file is byte-identical from the base rows commit to the close).
  - Rejected:
    - Adding the rows only to `hostBatchFaults.ts`'s agreement tables. They compare an entry point with the step and pin
      no expected refusal, so an `instanceof` step would agree with an `instanceof` entry point and stay green.
    - A new test file. The foreign-row characterisation already has a home, and INV-QD-400 names it.
    - Building the imitation through a test-only export of the class. That would put a second constructor route into
      `src`.
- **D-12: The rows are seen failing on the variants that each one guards (WX-06). Measured on a scratch clone on
  2026-11-27, see Specific Ideas.**
  - **On the base,** variant A turns every new row red: `isCodecMade` answers `Predicate.isObjectKeyword(entry)` alone,
    so it accepts any object.
  - **After the mark fold (D-14),** variant B swaps `has` for `instanceof`: the guard's body becomes
    `entry instanceof AuditEntry`. It turns red the existing "an object with a real row's prototype and fields is not a
    row the codec made" (1 existing test), and the new bare-prototype and imitation rows for every reader. The clone rows
    stay green under B, because the clone's prototype is `Object.prototype`.
  - **Variant C, a structural check,** turns the clone rows red, together with 7 existing rows: 5 in `ForeignRows.test.ts` and
    `RowListAdmission.test.ts` X3/X4. Its body is `Predicate.hasProperty(entry, "record") &&
    Predicate.hasProperty(entry, "sequenceNumber")`.
  - Each variant, the test that turned red and its failing text are recorded in `94-RED-EVIDENCE.md`. B is the variant
    AFOLD-02 names.
- **D-13: INV-QD-400's Enforcement becomes true as written.** Today it says the imitation is refused "by the writer,
  `verifySequenceIntegrity`, `planRetention` and `planPurge`", and the test gives it to the writer alone. D-11 makes the
  claim true. The records plan then restates the Enforcement to name the bare prototype, the imitation and the clone over
  the five readers. It does not say more than the rows do.

### Area 2: The codec-made mark and its one guard (AFOLD-02)
- **D-14: The record lives in `AuditEntry.ts`, module-private, and `markCodecMade` is deleted (AFOLD-02).** Decided
  autonomously.
  - **The declaration.** `AuditEntry.ts` declares `const codecMade = new WeakSet<object>()` at module scope, directly
    after `export type { AuditEntry }`.
    - It is not exported.
    - It is a `const`. There is no `let`, no lazily created set and no `globalThis`/`Symbol.for` registry, so
      `MODULE_STATE_BUDGET` stays `DeveloperSignals.ts` 1.
    - It is typed `WeakSet<object>`, not `WeakSet<AuditEntry>`. Measured: `WeakSet<AuditEntry>` fails TS2345 at
      `codecMade.has(entry)` once `Predicate.isObjectKeyword` has narrowed `unknown` to `object`.
  - **`madeByCodec` adds inline.** It freezes the record and the row, then calls `codecMade.add(row)`, then returns the
    row. The order is unchanged: freeze, then record, as ADR-QD-190 Rev 1.4 states. `markCodecMade` is deleted, because a
    one-caller private wrapper over `add` would be a second name for one statement.
  - **The doc beside the `WeakSet`.** It carries, once, the record's whole rationale from `CodecMade.ts`'s header:
    - membership is identity, which `instanceof` is not;
    - a `WeakSet` holds no row alive;
    - only `madeByCodec` writes it and only `isCodecMade` reads it;
    - the module is part-public and the record is not exported (ADR-QD-099);
    - the one-copy-per-loaded-module limit, with the `globalThis` rejection, word for word in substance.

    The class doc's "recorded in `CodecMade.ts`" (68) and `madeByCodec`'s "({@link markCodecMade})" (109) are re-pointed.
  - **Why an Effect module does not do this** (owner preference: check installed `effect` first). Measured on scratch:
    `effect/MutableHashSet` (and `HashSet`) key by `Equal.equals`. Under that, a `Data.Class` row equals its imitation,
    so `MutableHashSet.has(set, imitation)` answers `true`. `effect` has no identity-keyed weak set, so the platform
    `WeakSet` is the tool, and the ADR records this.
  - Rejected:
    - Keeping `markCodecMade` as a private function. It is one statement with one caller.
    - Exporting the set, or any writer, for tests. That would be a second way to record a row.
    - `WeakSet<AuditEntry>`. It does not compile at the read.
    - A `globalThis` registry to lift the one-copy limit. Any host could then record a row, which defeats INV-QD-400.
- **D-15: One exported guard, `isCodecMade(entry: unknown): entry is AuditEntry`, in `AuditEntry.ts` (AFOLD-02).**
  Decided autonomously.
  - **The body** is unchanged: `Predicate.isObjectKeyword(entry) && codecMade.has(entry)`. It is identity membership by
    `has`, never `instanceof`. `effect/Predicate` joins `AuditEntry.ts`'s imports. The guard stays an expression-bodied
    `const` arrow, as every audit function is (`src` has no `function` declaration).
  - **The name stays `isCodecMade`.** It names the identity question, and AGENTS.md §8 reserves `is…` for type guards.
  - **Its doc** states D-09's claim: `true` means `madeByCodec` recorded the entry, and the codec makes only `AuditEntry`s,
    so membership is the evidence for the narrowing.
  - **`HostBatch.ts`'s second guard goes.** `isCodecMadeRow` and its doc (68-75) are deleted, and `admitRows` calls
    `isCodecMade(entry)`. `HostBatch.ts`'s imports become `{ isCodecMade }` and the type `AuditEntry` from
    `./AuditEntry.ts` (value and type imports split, per `verbatimModuleSyntax`), plus `effect/Data` and `effect/Result`.
  - **Nothing else calls it.** `isCodecMade` is called only by `admitRows` in `packages/audit/src`. This is a
    `94-check.mjs shape` assertion, as Phase 89's `admission-step` once checked. It is not a new standing house-style
    rule, because an extra caller of a pure predicate cannot weaken admission: every entry point calling `admitBatch`
    first is pinned by BEH-QD-781's tests.
  - **Unreachable from outside.** `AuditEntry.ts` is part-public, and the named barrel lists only `decodeAuditEntry`,
    `encodeAuditEntry` and the type, so `isCodecMade` is package-private.
  - Rejected:
    - Renaming it to `isAuditEntry`. That invites the class reading this phase forbids.
    - Leaving the guard in `HostBatch.ts` over an exported set. That puts the record's reader outside the record's
      module, which is the cycle-dodge this phase removes.
    - A function declaration to sidestep the static mutant. That departs from house style for a tooling artefact, and
      D-27 records the hand kill instead.
- **D-16: The guard's type is pinned (AFOLD-02).** `test/AuditEntry.tst.ts` gains a positive pin,
  `expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>()`. A `toBe` on a function value is not a
  callable pin, so no `NOT_CALLABLE_PIN_BUDGET` row is added.
  - It lands in the mark fold's commit. On the base it cannot compile, since the name is not there, so it is not RED
    evidence.
  - It is seen failing on two scratch variants, both recorded: the return type annotated `: boolean`, and the guard
    narrowing to `object`.
- **D-17: No `instanceof`, `let` or global in the fold (AFOLD-02, WX-04).** `94-check.mjs scan-forbidden` and `shape`
  enforce:
  - no `instanceof` in `AuditEntry.ts` or `HostBatch.ts`;
  - no `globalThis` and no `Symbol.for` in `packages/audit/src`;
  - no module-scope `let`/`var` added (`[module-state]` unchanged);
  - exactly one `new WeakSet` in `packages/audit/src`, in `AuditEntry.ts`;
  - `codecMade` referenced exactly twice besides its declaration: `.add` in `madeByCodec` and `.has` in `isCodecMade`;
  - exactly one `entry is AuditEntry` predicate in `packages/audit/src` (INV-QD-434, D-31).
- **D-18: The mark fold deletes `CodecMade.ts` (AFOLD-03).** It is the second fold commit (D-23). By then the file holds
  only the record and its guard, so the commit removes the file whole. After it, no source, test or spec cell outside
  change history names `CodecMade.ts`, `markCodecMade` or `isCodecMadeRow`, except spec text that the records plan
  re-points (D-23's comment rule covers source).

### Area 3: Homes for the rows fragment and the unwritten row (AFOLD-03)
- **D-19: `RowsRefusalCases` is declared in `HostBatch.ts` beside `NowRefusalCases` (AFOLD-03).** Decided autonomously.
  - **Placement.** It is declared directly after `NowRefusalCases` and exported as a type, with its members byte-identical,
    so both public unions' types are unchanged. `HostBatch.tst.ts`'s "each public refusal union is its members spelled
    out" pins this.
  - **One doc for both fragments.** The two fragment docs become one statement: the step states both fragments every
    function that takes a batch shares, beside the checks that answer them. `NowRefusalCases`'s "as `RowsRefusalCases`
    is" is rewritten to match.
  - **Imports re-pointed.** `ArchiveFacts.ts` and `Retention.ts` take `RowsRefusalCases` into their existing
    `import type { …, NowRefusalCases } from "./HostBatch.ts"` lines. `test/HostBatch.tst.ts:16` likewise joins its
    `HostBatch.ts` type import. `ArchiveFacts.ts` 27, 137 and 144 and `Retention.ts` 47 and 51 stop naming
    `CodecMade.ts`.
  - **No type re-export is left behind** (INV-QD-427). No module re-exports `RowsRefusalCases` from anywhere, and the
    barrel stays as it is.
  - Rejected:
    - Moving it into `ArchiveFacts.ts` beside `ArchiveInputRefusal`. `Retention.ts` would then import the archive's
      module for a shared fragment.
    - Inlining the two members into each public union. That states one shared fragment twice, the drift ADR-QD-190
      closed.
- **D-20: `unwrittenRow`, `UnwrittenRow` and `LostWord` are declared in `AuditWriteOutcome.ts`, typed by the real
  `UnwrittenStaging`, and `UnwrittenTag` is deleted (AFOLD-03).** Decided autonomously.
  - **Placement.** They go directly after `UnwrittenStaging`'s constructor value and before `Durability`: `LostWord`,
    `UnwrittenRow`, the `lostRow`/`STAGING_ONLY` builders (module-private, with their "builders, not literals" comment),
    then the row reader.
  - **The reader.** `export const unwrittenRow: (self: UnwrittenStaging) => UnwrittenRow =
    Match.type<UnwrittenStaging>().pipe(Match.tagsExhaustive({ NotWired, Staged, StageFailed }))`. The arms are
    byte-identical to today's.
  - **The union stays spelled out.** `UnwrittenRow` keeps its two literal variants. Neither is derived from `Durability`
    by `Extract`, because a closed union is preferred over narrowing a wider one.
  - **Re-pointed.** `durabilityOf`'s doc (106) names the reader, not a file. `AuditWriteReport.ts` imports `{ unwrittenRow
    }` and the type `LostWord` from `./AuditWriteOutcome.ts`, merged into its existing type import line. Its
    `Record<LostWord, string>` (a closed key) is unchanged.
  - **Not public.** The three names stay out of the barrel. `AuditWriteOutcome.ts` is a named-barrel module, so they need
    no `spec/overview.md` row and no `surface.test.ts` line, and `surface-diff` shows no change.
  - Rejected:
    - Keeping `UnwrittenTag` "for documentation". It is a second statement of a union that is now in scope.
    - A new `UnwrittenStaging.ts` holding the union and the row. That is a new file for a fold, and it moves a public
      export's declaring module for nothing.
    - Folding the row into `AuditWriteReport.ts`. `durabilityOf`, a public function, reads it, and the report imports
      the outcome module, not the reverse.
- **D-21: The two test files keep their names; only their imports change (AFOLD-03).** Decided autonomously.
  `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` name the `UnwrittenRow` concept, which survives as a type. This matches
  the package's concept-named tests (`ForeignRows`, `RowListAdmission`, `AuditLostAgreement`). Their imports re-point to
  `../src/AuditWriteOutcome.ts`, their titles stay (fate `retargeted`), and `traceability.md:954` needs no file rename.
  - Rejected:
    - Folding their rows into `AuditWriteOutcome.test.ts`/`.tst.ts`. That edits a `NOT_CALLABLE_PIN_BUDGET` file whose
      count must stay 3, adds `moved` fates, and merges two concepts into one file for no gain.
    - Renaming to `AuditWriteOutcome*.ts`. It collides with the existing files.
- **D-22: `UnwrittenRow.tst.ts` row 1 becomes an identity pin; rows 2-4 stay (AFOLD-04).** Decided autonomously.
  - **Why row 1.** After the fold, row 1 ("every unwritten staging variant is accepted",
    `expect<UnwrittenStaging>().type.toBeAssignableTo<Reader>()`) is true of any reader that takes `UnwrittenStaging`.
    It becomes `expect<Reader>().type.toBe<UnwrittenStaging>()`, retitled to state the property, for example "the reader
    takes exactly the unwritten staging variants" (fate `renamed`).
  - **Measured on scratch.** Widening the reader to `(self: { readonly _tag: string })` turns red both the new identity
    row and the existing row 2 ("a fourth variant is refused"). Row 1 as written today stays green under that widening.
    So row 2 already bites, and row 1 was the tautology. Rows 2, 3 (`LostWord` equals `LostLabel["staging"]`) and 4 stay
    word for word.
  - **Seen failing.** The identity row is seen failing on two variants, both recorded:
    - the widening above;
    - a narrowing, where the reader takes `UnwrittenStaging` minus `Staged` and its matcher drops that arm.
  - Rejected:
    - A callable pin. It would add a `NOT_CALLABLE_PIN_BUDGET` row and a twin for a property a `toBe` states exactly.
    - Deleting row 1. The property "exactly these three" deserves a row of its own.

### Area 4: Fold order and the per-fold proof (AFOLD-04)
- **D-23: Three fold commits, in this order, each complete (AFOLD-04).** Decided autonomously. The order differs from the
  roadmap's list.
  1. **The rows fragment** (D-19): `RowsRefusalCases` into `HostBatch.ts`. `CodecMade.ts` then holds only the record and
     its guard. Madge stays at 246 files (none deleted).
  2. **The mark** (D-14 to D-18): the record and the guard into `AuditEntry.ts`, `isCodecMadeRow` deleted, and
     `CodecMade.ts` deleted. The `AuditEntry.tst.ts` pin lands here. Madge: 245 files.
  3. **The unwritten row** (D-20 to D-22): into `AuditWriteOutcome.ts`, `UnwrittenTag` deleted, and `UnwrittenRow.ts`
     deleted. Madge: 244 files.

  The rows fragment goes first so that no commit leaves a file named `CodecMade.ts` holding only a refusal type. The
  roadmap's order (mark first) would.

  **Each commit re-points every comment** in `packages/audit/src` and `test` that names the file or symbol it deletes. No
  commit leaves a stale comment for the records plan to find. Spec cells move in the records plan (D-30, D-31).

  Rejected:
  - The roadmap's order, which leaves the misnamed intermediate file.
  - One commit for all three. AFOLD-04 requires a proof per fold.
  - Re-pointing comments only at the end.
- **D-24: The per-fold proof, recorded per commit (AFOLD-04, WX-06).** After each fold commit, and recorded in
  `94-FOLDS.md` against that commit's SHA, run:
  - `pnpm circular`: the verdict and the file count, 246 / 245 / 244;
  - `pnpm build`;
  - `pnpm typecheck`;
  - `node scripts/check-house-style.mjs`;
  - `pnpm spec:package` (gate 14, including check 3c, against TS2883 and any packed declaration path into `src/`);
  - `node scripts/surface-diff.mjs compare <94-surface-base.json> <that commit's snapshot>`, which must print
    `surface-diff: equal`;
  - `node scripts/check-api-surface.mjs`, which must read 943;
  - `vitest run --project audit`;
  - `pnpm test:tstyche packages/audit`.

  `94-check.mjs fold` reads `94-FOLDS.md` and refuses a fold commit with any step missing or red, or a madge count other
  than the stated one.
- **D-25: The scratch pre-verdict, recorded as ADR-QD-204's table is.** The three folds were applied cumulatively to a
  scratch clone of `fcd195f5` on 2026-11-27, and the result is the evidence for the order of D-23:

  | Step | Madge | Audit `tsc -b` | Audit vitest |
  |------|-------|----------------|--------------|
  | Rows fragment | none; 246 files | exit 0 | — |
  | Mark | none; 245 files | exit 0 | 734/734, plus 4 probe rows |
  | Unwritten row | none; 244 files | exit 0 | 734/734, plus 4 probe rows |

  Only edges are removed. The planner re-runs this table on a fresh clone at `phase_base` before the first fold, records
  it in `94-FOLDS.md`, and replays it on the tree, commit by commit.

### Area 5: Stryker, coverage, surface and changeset (WX-03, WX-05)
- **D-26: Mutation base and close, with a `RENAMED` fold map (WX-05).** `94-mutation.mjs` is copied from
  `93-mutation.mjs`, adopting `91-mutation.mjs`'s fold machinery: `RENAMED` maps a close path to its base sources, itself
  first, and the base side is the sum.
  - **Group:** `stryker.audit.mjs`, one invocation per side.
    - Base: `--mutate` `AuditEntry.ts`, `CodecMade.ts`, `HostBatch.ts`, `ArchiveFacts.ts`, `Retention.ts`,
      `AuditArchive.ts`, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts`.
    - Close: the same list minus the two deleted paths.
    - Both invocations are spelled out in `EXACT`.
  - **`RENAMED`:**
    - `AuditEntry.ts` ← [`AuditEntry.ts`, `CodecMade.ts`];
    - `AuditWriteOutcome.ts` ← [`AuditWriteOutcome.ts`, `UnwrittenRow.ts`].

    `HostBatch.ts` absorbs only a type, which has no mutant, so it is compared with itself. Its one Ignored mutant (the
    `isCodecMadeRow` arrow) vanishes under the removed-mutant rule.
  - **`CROSS_CHECK`** (printed, judged none):
    - `CodecMade.ts` 5/5 and `HostBatch.ts` 38/38 from `89-mutation-close.json`;
    - `ArchiveFacts.ts` 54/54 from `91-mutation-close.json`.
  - **`CLOSE_CLEAN`:** `AuditEntry.ts`, `AuditWriteOutcome.ts` and `HostBatch.ts` close with no open mutant. Every other
    touched file must not fall.
  - A drop is closed with a test, never re-baselined. `EQUIVALENT` holds only a reasoned, reviewed entry.
  - The base is taken at `phase_base`, on a quiet host, before the base rows commit. The close is taken with the same
    invocation.
- **D-27: The static mutants on moved lines are run by hand (WX-05).**
  - **Why.** `ignoreStatic` hides the `ArrowFunction` `() => undefined` mutant of the guard's expression arrow. ADR-QD-202
    killed it by hand in `CodecMade.ts`, and that kill moves to `AuditEntry.ts`.
  - **The hand run.** At the close, a config spreading `stryker.audit.mjs` with `ignoreStatic: false` runs over
    `AuditEntry.ts` and `AuditWriteOutcome.ts`. Every Ignored mutant on a line the phase added or moved must be Killed,
    and each is recorded in `EXAMINED` with its killing test:
    - `isCodecMade`'s arrow;
    - `lostRow`'s arrow;
    - `STAGING_ONLY`'s object literal;
    - `unwrittenRow`'s `tagsExhaustive` object literal.
  - A survivor is killed by a test, or it is proven unreachable in `STATIC_PROVEN` with a reason.
  - The config is a scratch file and is never committed.
- **D-28: Coverage (WX-05).** `94-coverage-base.json` and `94-coverage-close.json` hold the audit total (at least 90) and
  the per-file figures of every touched file. The two folded targets are compared with the line-weighted sum of their
  sources (`COVERAGE_RENAMED` = `RENAMED`). Nothing falls. Unmeasured: `packages/audit/src/index.ts`, a barrel no Stryker
  configuration mutates, which this phase does not edit.
- **D-29: Surface and changeset (WX-03).** No public name is added, removed or retyped.
  - `spec/overview.md` is unchanged.
  - `packages/audit/src/index.ts` is byte-identical to the base (`94-check.mjs unchanged`).
  - api-surface stays 943, and `surface-diff` compare is equal after each fold and at the close (`94-surface-base.json`).
  - Gate 14 is unchanged.
  - **One changeset,** `.changeset/audit-cycle-dodge-files-folded.md`: `"@qadi/audit": patch`, reading "No export
    changes." followed by one sentence saying that two package-private modules were folded into the modules that own
    their concepts. Decided autonomously, over WX-03's "none for package-private moves", for two reasons:
    - The packed tarball changes. `lib/CodecMade.*` and `lib/UnwrittenRow.*` disappear, and `AuditEntry.d.ts` and
      `AuditWriteOutcome.d.ts` gain declarations.
    - It matches the wave's precedent: Phases 91, 92 and 93 each added a patch reading "No export changes" for internal
      moves.

### Area 6: Records (AFOLD-05, WX-02)
- **D-30: ADR-QD-207 new, and four ADRs noted (AFOLD-05).** Decided autonomously.
  - **ADR-QD-207, "The audit files that dodge a cycle fold into their owners"**, with Document ID 207, gate 10, an
    `index.yaml` row and Status "Accepted — amends ADR-QD-161, ADR-QD-190, ADR-QD-202 and ADR-QD-204; keeps ADR-QD-037
    and ADR-QD-099". It records:
    - the three folds and their order (D-23);
    - the madge verdict table, with scratch and tree counts (D-25, D-24);
    - the record's module-private home, with no `let` and no global, and the `WeakSet<object>` measurement (D-14);
    - the `effect` hash-set measurement (D-14);
    - the one guard and D-09's claim (D-15);
    - the deletion of `markCodecMade`, `isCodecMadeRow` and `UnwrittenTag`;
    - the identity pin and why row 1 was the tautology (D-22);
    - the hand kill of the static mutants (D-27);
    - every rejected option above.
  - **The notes,** each in D-07's shape and each with its `index.yaml` status line appended:
    - **ADR-QD-161** at D3: the row now lives in `AuditWriteOutcome.ts`, typed by `UnwrittenStaging`.
    - **ADR-QD-190:**
      - under decision 1 (274-276): the record is in `AuditEntry.ts`, and `madeByCodec` adds inline;
      - at the one-copy limit (352): the limit is stated beside the `WeakSet`;
      - at 403-411 and 432-465: `RowsRefusalCases` is in `HostBatch.ts`, and `isCodecMade` is `AuditEntry.ts`'s.
    - **ADR-QD-202** at D1: "`CodecMade.ts` stays a leaf" is superseded. The guard is the record's, and `HostBatch.ts`
      imports `isCodecMade` from `AuditEntry.ts`. It also gets a note on its record line (227-228): the static-mutant
      kill moved to `AuditEntry.ts` (D-27).
    - **ADR-QD-204:** a note under the fold verdict table adds three rows in its own columns (candidate, what it folds,
      madge, `tsc`, verdict, commit): the rows fragment (246), the mark (245) and the unwritten row (244), each with its
      commit.
  - ADR-QD-037 gets no note. It states the gate, not these files. The planner greps `spec/decisions/` for any other
    record naming a deleted file or symbol and notes it.
  - Rejected: amendments only, with 207 named unused. The fold reverses ADR-QD-202 D1's recorded rationale, so a reader
    needs one decision to find by its own number.
- **D-31: INV, BEH and traceability (AFOLD-05, WX-02).**
  - **Restated in place (D-07 shape):**
    - INV-QD-106 Source (3413): the unwritten row is in `AuditWriteOutcome.ts`.
    - INV-QD-341 Source (4073): `unwrittenRow` in `AuditWriteOutcome.ts`, read by `durabilityOf`, `lostLabel` and
      `unwrittenLine`. Its Enforcement (4077) is unchanged in files, and names the identity pin.
    - INV-QD-400 Source (4691): `codecMade` and `isCodecMade` in `AuditEntry.ts`, asked by `admitRows`. Its Enforcement
      is restated per D-13 and names the type pin of D-16.
    - INV-QD-424 Source (5006), re-read: `isCodecMade` there names `AuditEntry.ts`'s guard.
    - BEH-QD-578 (669-670): the row lives in `AuditWriteOutcome.ts`, package-private.
    - BEH-QD-722: its ` ```ts ` listing (1219-1231) declares `RowsRefusalCases` in the `HostBatch.ts` block, and the
      `// CodecMade.ts` comment goes. Its prose at 1291 and 1329 names `AuditEntry.ts`'s record and `isCodecMade`.
  - **Reserved ids, for new statements only.** A suggested allocation; the planner allocates, and every unused id is named
    in CCR-QD-486:
    - BEH-QD-806: a row's prototype imitation (bare or with its fields) and its structured clone are refused by
      `admitRows` and by every function that takes rows, at their index (D-11);
    - BEH-QD-807: the unwritten row's reader takes exactly `UnwrittenStaging`, and a fourth variant is a compile error in
      the reader itself (D-20, D-22);
    - BEH-QD-808..810: unused unless a statement above splits;
    - INV-QD-433: the record of codec-made rows is module-private to `AuditEntry.ts`. Only `madeByCodec` writes it and
      only `isCodecMade` reads it, it is a `const` with no global registry, and it is one per loaded copy of the module;
    - INV-QD-434: the only predicate in `packages/audit/src` that narrows to `AuditEntry` is `isCodecMade`, so no module
      reads a host's value as a row except through the record.
  - **Traceability.** `spec/traceability.md`:
    - 292 (INV-QD-341) re-read;
    - 340 (INV-QD-399) and 341 (INV-QD-400) re-pointed off `CodecMade.ts`;
    - 954 keeps its file names and adds BEH-QD-807;
    - new rows for BEH-QD-806/807 and INV-QD-433/434, naming `ForeignRows.test.ts`, `AuditEntry.tst.ts`,
      `UnwrittenRow.tst.ts` and `94-check.mjs`'s standing equivalents. If INV-QD-434 needs a standing check rather than a
      phase check, the planner says so, but the default is the phase check plus the type pin.
  - **README.** The `spec/README.md` CCR-QD-486 row says "changeset: patch, No export changes" and names the unused
    reservations.
  - **Fences.** BEH-QD-722's listing is ` ```ts ` (not compiled), so it is hand-checked. Any ` ```typescript ` fence in
    `spec/` naming a deleted symbol is updated with `check-doc-examples.mjs` green.
  - One `spec-revise` pass per document.
- **D-32: The names stay out of the public records.** `spec/overview.md`, `AGENTS.md` and the
  `NOT_CALLABLE_PIN_BUDGET`/`MODULE_STATE_BUDGET` tables are unchanged. `94-check.mjs` asserts all four byte-identical
  to the base. If a budget had to move, it would move with its table in one commit (WX-04), and none
  does.

### Area 7: The phase check
- **D-33: `94-check.mjs`, the Phase 93 pattern adapted, with a `--self-test`, and every kept mode seen failing once (WX-01,
  WX-06, WX-07).** The modes below; the planner may trim, and each kept mode plants its defect class in the self-test.
  Line ranges are always taken from `git diff <phase_base>`, never from absolute numbers.
  - **Commit and hygiene:** `base`, `commit`, `unchanged`, `trailers`, `scratch`, `scratch-clean`, `variant` and
    `seen-failing` (vitest `--project audit`; `.tst.ts` titles parsed).
  - `scan-ids` (D-04).
  - `scan-forbidden`: WX-04's list on added lines, plus `instanceof`, `globalThis` and `Symbol.for` in the audit `src`
    files (D-17).
  - `foreign-held` (D-11).
  - **`shape`** (D-14 to D-22):
    - `CodecMade.ts` and `UnwrittenRow.ts` are absent;
    - no `markCodecMade`, `isCodecMadeRow` or `UnwrittenTag` in `packages/audit`;
    - the D-17 counts hold;
    - `isCodecMade` is declared once, in `AuditEntry.ts`, with `entry is AuditEntry`, and is called only in
      `HostBatch.ts`;
    - `RowsRefusalCases` is declared once, in `HostBatch.ts`, and imported only from there;
    - `unwrittenRow` is typed `(self: UnwrittenStaging) => UnwrittenRow` over `Match.type<UnwrittenStaging>()`, and
      `LostWord` and `UnwrittenRow` are declared once, in `AuditWriteOutcome.ts`;
    - none of the moved names is in `index.ts`, and no type re-export of them exists (INV-QD-427).
  - `comments`: no line in `packages/audit/src` or `packages/audit/test`, and no non-history spec cell, names a deleted
    file or symbol.
  - `fold` (D-24) and `circular` (`--record`, per commit, with the count).
  - `barrel`: `index.ts` byte-identical, `surface-diff` equal, api-surface 943.
  - `stryker`: `stryker.audit.mjs` unchanged, and its glob covers both fold targets.
  - `rows` (D-10).
  - `changesets` (exactly D-29's since the base).
  - `records [--close]` (D-07's shapes, D-30/D-31's ids, the unused ids named).
  - `close`.
- **D-34: `94-earlier-checks.mjs`** per D-06, with its own `--self-test`, its ledger measured on a planted clone at
  `phase_base`, and a rehearsal in which each `computed` row is seen moving on a clone with its commit applied.
- **D-35: Phase artefacts.** All live in the phase directory, and none in `src`:
  - `94-ROWS.md`, `94-RED-EVIDENCE.md` and `94-FOLDS.md`;
  - `94-surface-base.json`;
  - `94-mutation-base.json` and `94-mutation-close.json`;
  - `94-coverage-base.json` and `94-coverage-close.json`.

### Claude's Discretion
- The plan count and wave split, within this order:
  1. Baselines: `phase_base`, mutation and coverage bases, the surface snapshot, the title inventory of the touched test
     files, and the madge verdict at 246.
  2. `94-check.mjs` with its self-test.
  3. `94-earlier-checks.mjs`, its ledger and the planted-clone rehearsal.
  4. The base rows (D-11), green, seen failing on variant A (D-12).
  5. Fold 1, the rows fragment (D-19), with its proof.
  6. Fold 2, the mark (D-14 to D-18), with its proof, the type pin and variant B.
  7. Fold 3, the unwritten row (D-20 to D-22), with its proof and the widening and narrowing variants.
  8. The changeset (D-29).
  9. Records (D-30, D-31).
  10. The close: the mutation close and hand run (D-26, D-27), coverage, and `pnpm check:pr`.

  Each code commit leaves `--project audit` tests, `pnpm circular`, `pnpm build` and gate 14 green.
- The new block's exact titles, within D-04, and whether its rows loop over a five-reader table or are written out (a
  table of readers is the test's own literal list, never the code's).
- Exact doc wording of the folded declarations, within D-14's list of what the `WeakSet` doc must carry.
- BEH and INV allocation, within D-31.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md`, "Phase 94": the goal, the five success criteria and the planning notes (constraints that are
  findings).
- `.planning/REQUIREMENTS.md`: AFOLD-01..05 and WX-01..07.
- `.planning/phases/_WAVE17-CONTEXT.md`: the decisions D1-D6, the reserved numbering and the Phase 94 evidence. Its line
  numbers are against `866622ef`.
- `.planning/phases/_SHARED-CONTEXT.md`: house rules, verify-command hygiene and the XC-05 mutation procedure.
- `.planning/phases/QD-93-hydration-is-tested-through-its-plan/93-CONTEXT.md`, with its `93-check.mjs`,
  `93-earlier-checks.mjs`, `93-mutation.mjs`, `93-ROWS.md`, `93-RED-EVIDENCE.md` and `93-REVIEW-DISPOSITION.md`: the
  pattern this phase copies.
- `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-CONTEXT.md`: D-08 to D-10's origin (WR-01,
  WR-02, IN-01).
- `.planning/milestones/v1.11-phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-mutation.mjs`: the
  `RENAMED` fold map, `EXAMINED` and `COVERAGE_RENAMED` that D-26 to D-28 adopt.
- `.planning/milestones/v1.11-phases/QD-89-one-admission-step-for-a-host-s-audit-batch/89-check.mjs`,
  `89-pinned-check.mjs` and `89-mutation-close.json`: the earlier checks this phase moves (D-06) and the base figures
  (D-26).

### Research
- `.planning/research/SUMMARY.md`: "Phase 94", the madge row for 94, "Stryker coverage per touched file" (the
  `stryker.audit.mjs` row) and corrections 9-10.
- `.planning/research/PITFALLS.md`: 94-A, 94-B, X-1.6 (the tautological pin), X-2 (type-only imports are cycles), the
  `MODULE_STATE_BUDGET` and `NOT_CALLABLE_PIN_BUDGET` rows, and the Stryker table.
- `.planning/research/ARCHITECTURE.md`: "Phase 94 (ARCH-141, audit)", with its build order and the before and after
  import graph.
- `.planning/research/FEATURES.md`: "Phase 94", with its preserve list and anti-features (no `globalThis` registry, no
  merging `HostBatch.ts` with `AuditEntry.ts`).

### Spec
- `spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md` (D3),
  `spec/decisions/190-an-audit-row-is-a-value-only-its-codec-makes.md` (decision 1, the one-copy limit, the
  `RowsRefusalCases` amendments), `spec/decisions/202-one-admission-step-for-a-hosts-audit-batch.md` (D1 and its
  mutation record) and `spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md` (the fold verdict
  table).
- `spec/decisions/037-circular-imports-and-type-level-tests-are-gates.md` and
  `spec/decisions/099-entry-points-are-a-closed-list.md` (both kept).
- `spec/decisions/206-hydration-is-tested-through-its-plan.md`: the format of a new ADR in this wave.
- `spec/invariants.md`: INV-QD-106, INV-QD-341, INV-QD-399, INV-QD-400, INV-QD-424 and INV-QD-427.
- `spec/behaviors/33-audit-pipeline.md`: BEH-QD-578, BEH-QD-722, BEH-QD-781 and BEH-QD-784.
- `spec/traceability.md` rows 292, 340, 341 and 954.
- `AGENTS.md`:
  - §2-§3 (ports and layers live beside their service);
  - §6 (`MODULE_STATE_BUDGET`: a `const` `WeakSet` is not counted; `NOT_CALLABLE_PIN_BUDGET`);
  - §8 (`is…` guards);
  - §9 (named barrels, ADR-QD-099, TS2883);
  - §11-§12 (spec is normative; ` ```ts ` is not compiled).

### Code
- `packages/audit/src/CodecMade.ts`, `UnwrittenRow.ts` (both deleted), `AuditEntry.ts`, `HostBatch.ts`,
  `AuditWriteOutcome.ts`, `AuditWriteReport.ts`, `ArchiveFacts.ts`, `Retention.ts` (comments and import),
  `AuditArchive.ts` (comment at 154) and `index.ts` (read only).
- `packages/audit/test/ForeignRows.test.ts`, `hostBatchFaults.ts` (read only), `HostBatch.tst.ts`,
  `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts`, `AuditEntry.tst.ts`, `AuditWriteOutcome.tst.ts` (read only; 3 callable
  pins), `RowListAdmission.test.ts` and `HostBatch.test.ts` (read only; variant C reaches them).
- `stryker.audit.mjs`, `scripts/surface-diff.mjs`, `scripts/check-api-surface.mjs`, `scripts/check-package-install.mjs`,
  `scripts/check-house-style.mjs` (`[module-state]`, `[not-callable-pin]`) and `scripts/run-tstyche.mjs`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ForeignRows.test.ts`'s `good`, `codecRow`, `fromStore`, `writerFailure`, `verifyFailure`, `planFailure`,
  `archiveInvalid` and `notMade` helpers, and its `retentionInvalid`/`rowRefused` pair. The new block (D-11) reuses them,
  so its refusals read the way the file's other rows do.
- The existing imitation row (100-106) is the template for the bare prototype and for the imitation given to the other
  four readers.
- `91-mutation.mjs`'s `RENAMED`, `baseSide`, `EXAMINED`, `STATIC_PROVEN` and `COVERAGE_RENAMED`, and
  `93-mutation.mjs`'s `CLOSE_CLEAN`, `EQUIVALENT` and `landed` modes.
- `93-check.mjs`'s `circular --record`, `barrel`, `rows`, `records` and `seen-failing` machinery. `93-earlier-checks.mjs`
  is the ledger skeleton.
- `scripts/surface-diff.mjs snapshot|compare`, run by hand per fold (it reads the built `lib/`, so `pnpm build` comes
  first).

### Established Patterns
- A part-public module's other exports are package-private under the named barrel. `ArchiveFacts.ts` already exports
  `verifiedArchiveFacts` that way. `isCodecMade`, `unwrittenRow`, `UnwrittenRow` and `LostWord` follow it.
- Hoisted `Match.type<Union>().pipe(Match.tagsExhaustive(…))` readers whose arms return module-private builders
  ("builders, not literals: a `Match` arm returning an object literal infers `string`").
- `Data.TaggedEnum` fragments as plain `…Cases` types intersected into public unions (`NowRefusalCases`).
- Value and type imports on separate lines (`verbatimModuleSyntax`). Relative imports carry `.ts`.
- Each fold is its own commit, with its structural block and a madge count that falls by one per deleted file
  (ADR-QD-204).

### Integration Points
- `AuditEntry.ts`: `effect/Predicate` import, the `WeakSet` after `export type { AuditEntry }`, `madeByCodec`'s last
  lines, and `isCodecMade` after it.
- `HostBatch.ts`: its imports, `RowsRefusalCases` after `NowRefusalCases`, the deleted `isCodecMadeRow`, and
  `admitRows`'s call at 99.
- `ArchiveFacts.ts`, `Retention.ts` and `test/HostBatch.tst.ts`: one import line each.
- `AuditWriteOutcome.ts`: the declarations after `UnwrittenStaging`, and `durabilityOf`'s doc. `AuditWriteReport.ts`:
  its import lines.
- `test/AuditEntry.tst.ts` (one pin), `test/UnwrittenRow.tst.ts` (imports and row 1), `test/UnwrittenRow.test.ts`
  (import) and `test/ForeignRows.test.ts` (one block, on the base).
- `.changeset/`, and the `spec/` records listed in D-30 and D-31.

</code_context>

<specifics>
## Specific Ideas

- The owner's standing instruction is why:
  - D-14 deletes `markCodecMade` rather than keeping a private wrapper;
  - D-20 types the row by the real `UnwrittenStaging` and keeps `UnwrittenRow` a spelled-out closed union, not an
    `Extract` of `Durability`;
  - D-22 replaces the tautological row instead of adding a callable pin;
  - D-26 and D-27 measure every touched file and hand-run the moved static mutants;
  - D-30 takes a new ADR over amendments only.
- Facts measured for this context on a scratch clone of `fcd195f5` (2026-11-27). None was run on the tree, except
  `pnpm circular` at the base:
  - **Base:** `pnpm circular` reads 246 files with no cycle.
  - **Madge per fold:** the rows fragment 246, the mark 245, the unwritten row 244, all acyclic. Audit `tsc -b` exits 0
    after each, and the full audit vitest is 734/734 (plus 4 scratch probe rows) after the
    last.
  - **The record's type:** `WeakSet<AuditEntry>` fails TS2345 at `has`, so the set stays `WeakSet<object>`.
  - **The `instanceof` variant** turns exactly one existing test red: `ForeignRows.test.ts` "an object with a real
    row's prototype and fields is not a row the codec made". A structured clone passes `instanceof`'s refusal (its
    prototype is `Object.prototype`), so the clone row guards against a structural check (variant C, 7 existing rows
    red), not against `instanceof`.
  - **Widening the reader to `{ readonly _tag: string }`** turns red the existing row 2 ("a fourth variant is refused")
    and an identity `toBe` row. The existing row 1 stays green.
  - **`effect/MutableHashSet`** admits a row's imitation (`Equal.equals(good, imitation)` is `true`), so the `WeakSet`
    is required.
- **Facts that differ from the roadmap or research text** (the planner uses these):
  1. **Spec line numbers have drifted since `866622ef`.** Invariants 3391, 4046, 4629/4641 and 4956 are now 3413,
     4073/4077, 4679/4691 and 5006. Traceability 273, 321, 322 and 925 are now 292, 340, 341 and 954. The behaviors
     lines (669, 1225, 1291, 1329) are unchanged.
  2. **INV-QD-400's Enforcement overclaims today.** It says the prototype imitation, `null` and a string are refused by
     all four entry points, but `ForeignRows.test.ts` gives them only to `archiveAuditTrail`. A `structuredClone` row
     does not exist. D-11 and D-13 close this.
  3. **The roadmap's `instanceof` variant cannot be written on the base.** The class is a type-only export, and
     `CodecMade.ts` cannot name it. It is run after the mark fold (D-12). On the base, variant A stands in.
  4. **The `UnwrittenRow` pin already fails** on a widening to `{ _tag: string }` through row 2. The tautology to fix is
     row 1 (D-22).
  5. **Fold order:** the roadmap lists the mark first. D-23 moves the rows fragment first, so that `CodecMade.ts` is
     never left holding only a type.
  6. **Changeset:** WX-03's "none for package-private moves" conflicts with the roadmap's "expected a patch" and with
     the 91/92/93 precedent. D-29 takes the patch.
  7. **Phase 89's checks move.** Phase 89's pinned check and its `entry-points-first`/`records` modes, which the earlier
     checks ledger runs, read `CodecMade.ts`, `ForeignRows.test.ts` and `HostBatch.tst.ts`. Three Phase 94 commits move
     them (D-06).

</specifics>

<deferred>
## Deferred Ideas

- A standing house-style rule that only `admitRows` may call `isCodecMade`. D-15 keeps this a phase-check assertion. A
  future change that adds a second reader of the record can propose a budget, with its AGENTS.md table.
- Lifting the one-copy-per-loaded-module limit. It is refused, because any lifting mechanism lets a host record a row.
- Refusing a `planPurge` `archive` that is not a `VerifiedArchive` (ADR-QD-202's deferred Breaking item). Out of scope.
- `AuditWriteReport.ts`, the circuit breaker's `step` and `HostBatch` admission order are on the wave's "earns its keep,
  do not reopen" list. This phase touches only `AuditWriteReport.ts`'s import lines.

</deferred>
