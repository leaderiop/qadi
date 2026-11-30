# Phase 94: The audit files that dodge a cycle fold into their owners - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 22 (4 source folds, 3 import re-points, 5 test edits, 6 phase tools/evidence, changeset, spec records)
**Analogs found:** 22 / 22 (all tracked in git; no `.gsd` mirror paths used)

Line numbers are at HEAD `fcd195f5`. This phase is a fold, so most "patterns" are the exact text being moved
(quoted below from the source) plus the Phase 93/92/91 tooling it copies.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/audit/src/AuditEntry.ts` (gains `codecMade`, `isCodecMade`) | model / codec | request-response | itself + `CodecMade.ts` (source being folded) | exact |
| `packages/audit/src/CodecMade.ts` (deleted) | utility | n/a | source of the move | n/a |
| `packages/audit/src/HostBatch.ts` (gains `RowsRefusalCases`; loses `isCodecMadeRow`) | utility (admission step) | transform | `NowRefusalCases` in the same file, lines 17-26 | exact |
| `packages/audit/src/ArchiveFacts.ts`, `Retention.ts` (import re-point, comments) | service | transform | their own `import type { NowRefusalCases } from "./HostBatch.ts"` | exact |
| `packages/audit/src/AuditWriteOutcome.ts` (gains `LostWord`, `UnwrittenRow`, `unwrittenRow`) | model | transform | `durabilityOf` Match reader, same file 103-117 | exact |
| `packages/audit/src/UnwrittenRow.ts` (deleted) | utility | n/a | source of the move | n/a |
| `packages/audit/src/AuditWriteReport.ts` (import re-point) | service | transform | itself lines 25-26 | exact |
| `packages/audit/test/ForeignRows.test.ts` (new block, base commit) | test | request-response | its own imitation row (100-106) and helpers | exact |
| `packages/audit/test/HostBatch.tst.ts`, `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts`, `AuditEntry.tst.ts` | test | n/a | themselves | exact |
| `94-check.mjs`, `94-earlier-checks.mjs`, `94-mutation.mjs` | phase tooling | batch | `93-*.mjs` (and `91-mutation.mjs` for `RENAMED`) | exact |
| `94-ROWS.md`, `94-RED-EVIDENCE.md`, `94-FOLDS.md`, `*-base/close.json` | evidence | file-I/O | `93-ROWS.md`, `93-RED-EVIDENCE.md`, `93-*.json`; `94-FOLDS.md` has no analog but follows ADR-204's table | role-match |
| `.changeset/audit-cycle-dodge-files-folded.md` | config | n/a | Phase 93's patch changeset ("No export changes.") | exact |
| `spec/decisions/207-*.md`, notes on 161/190/202/204, INV/BEH/traceability | spec | n/a | `spec/decisions/206-hydration-is-tested-through-its-plan.md`; ADR-204 fold table | exact |

## Pattern Assignments

### `packages/audit/src/AuditEntry.ts` (fold 2: the mark)

**Analog / source:** `packages/audit/src/CodecMade.ts` (59 lines, deleted by this fold).

**Imports** (add `effect/Predicate`, drop the `./CodecMade.ts` import at line 46):
```typescript
import * as Predicate from "effect/Predicate";
```
Existing import block is `effect/Data`, `Effect`, `Result`, `Schema`, `@qadi/core` (34-45). Keep submodule-namespace style.

**Record, module-private, directly after `export type { AuditEntry };` (line 105).** Move the header rationale from `CodecMade.ts` 1-23 here once: identity not `instanceof` (`Object.create` gives any object a row's prototype), `WeakSet` holds nothing alive, only `madeByCodec` writes and only `isCodecMade` reads, not exported (ADR-QD-099), one copy per loaded module, `globalThis` registry refused. Source declaration to copy:
```typescript
const codecMade = new WeakSet<object>();   // CodecMade.ts:27 — keep `object`; WeakSet<AuditEntry> fails TS2345 at has()
```

**madeByCodec tail** (AuditEntry.ts 107-126). Replace `return markCodecMade(row);` with inline add, order unchanged (freeze, then record):
```typescript
  Object.freeze(record);
  Object.freeze(row);
  codecMade.add(row);
  return row;
```
Re-point the doc at 109 ("({@link markCodecMade})") and the class doc at 68 ("recorded in `CodecMade.ts`").

**Guard** (body byte-for-byte from `CodecMade.ts:58-59`, only the return type changes). Expression-bodied arrow, as every audit function:
```typescript
export const isCodecMade = (entry: unknown): entry is AuditEntry =>
  Predicate.isObjectKeyword(entry) && codecMade.has(entry);
```
Doc: lead with one line, then D-09's claim: `true` means `madeByCodec` recorded it; the codec makes only `AuditEntry`s, so membership is the evidence for the narrowing (not a structural claim). Package-private because the named barrel lists only `decodeAuditEntry`, `encodeAuditEntry` and the type.

---

### `packages/audit/src/HostBatch.ts` (folds 1 and 2)

**Fold 1: `RowsRefusalCases`** moves from `CodecMade.ts:35-47` verbatim, directly after `NowRefusalCases` (17-26), exported as a type. Source text:
```typescript
export type RowsRefusalCases = {
  /** `entries` is not a list; `value` is what was given. */
  readonly EntriesNotAList: { readonly value: unknown };
  /** The entry at `index` is not a row the codec made. */
  readonly EntryNotMadeByCodec: { readonly index: number };
};
```
Merge the two fragment docs into one ("the step states both fragments every function that takes a batch shares"); rewrite `NowRefusalCases`'s "as `RowsRefusalCases` is" line.

**Imports after fold 2** (value and type split, `verbatimModuleSyntax`; currently lines 11-15):
```typescript
import * as Data from "effect/Data";
import * as Result from "effect/Result";
import { isCodecMade } from "./AuditEntry.ts";
import type { AuditEntry } from "./AuditEntry.ts";
```
Delete `isCodecMadeRow` and its doc (68-75); `admitRows` line 99 becomes `if (!isCodecMade(entry))`. `taken.push(entry)` still narrows via the guard.

**ArchiveFacts.ts:36, Retention.ts:29, test/HostBatch.tst.ts:16** join their existing type import from `./HostBatch.ts` (`import type { …, NowRefusalCases, RowsRefusalCases } from "./HostBatch.ts"`). Re-point comments naming `CodecMade.ts`: ArchiveFacts 27/137/144, Retention 47/51, AuditArchive 154, AuditEntry 68/109, HostBatch 71. No type re-export (INV-QD-427).

---

### `packages/audit/src/AuditWriteOutcome.ts` (fold 3: the unwritten row)

**Analog:** its own hoisted Match reader `durabilityOf` (103-117), and `UnwrittenRow.ts` as the source. Place after `UnwrittenStaging`'s constructor value (~line 63), before `Durability`. Add `import * as Match from "effect/Match"` only if not already imported (it is used by `durabilityOf`, so it is). Delete the `./UnwrittenRow.ts` import (line 24).

Text to move (from `UnwrittenRow.ts` 15-40), with `UnwrittenTag` deleted and the matcher typed by the real union:
```typescript
export type LostWord = "not_wired" | "failed";
export type UnwrittenRow =
  | { readonly durability: "StagingOnly" }
  | { readonly durability: "Lost"; readonly lost: LostWord };

// Builders, not literals: a `Match` arm returning an object literal infers `string`.
const lostRow = (lost: LostWord): UnwrittenRow => ({ durability: "Lost", lost });
const STAGING_ONLY: UnwrittenRow = { durability: "StagingOnly" };

export const unwrittenRow: (self: UnwrittenStaging) => UnwrittenRow = Match.type<UnwrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => lostRow("not_wired"),
    Staged: () => STAGING_ONLY,
    StageFailed: () => lostRow("failed"),
  }),
);
```
`UnwrittenStaging` is a `Data.TaggedEnum` type, so `Match.type<UnwrittenStaging>()` and `tagsExhaustive` accept it unchanged. Keep the "Package-private (ADR-QD-099)" note in the docs. Re-point `durabilityOf`'s doc (line 106, "`UnwrittenRow.ts`") to name `unwrittenRow`. Drop the header's cycle sentence.

**AuditWriteReport.ts** lines 25-26: fold into its existing `./AuditWriteOutcome.ts` imports (value `unwrittenRow`; type `LostWord`, kept on a separate `import type` line).

---

### `packages/audit/test/ForeignRows.test.ts` (base commit, before any fold)

**Analog:** its own imitation row at 100-106, given only to `archiveAuditTrail`:
```typescript
Object.create(Object.getPrototypeOf(good), Object.getOwnPropertyDescriptors(good))
```
Reuse helpers `good`, `codecRow`, `fromStore`, `writerFailure`, `verifyFailure`, `planFailure`, `archiveInvalid`, `notMade`, `retentionInvalid`/`rowRefused`. Add one new block (existing 47 titles untouched): three foreign rows (`Object.create(Object.getPrototypeOf(good))`, the imitation, `structuredClone(good)`) times five readers (`admitRows`, `archiveAuditTrail`, `verifySequenceIntegrity`, `planRetention`, `planPurge`), alone (`index: 0`) and after `good` (`index: 1`), literal `EntryNotMadeByCodec` answers. Agreement tables in `hostBatchFaults.ts` are not enough (they compare, do not pin).

### `packages/audit/test/UnwrittenRow.tst.ts` / `UnwrittenRow.test.ts` / `AuditEntry.tst.ts`

- `UnwrittenRow.test.ts:14` and `.tst.ts`: import `unwrittenRow`, `LostWord`, `UnwrittenStaging` from `../src/AuditWriteOutcome.ts`; titles stay (`retargeted`).
- `.tst.ts` row 1 becomes the identity pin: `expect<Reader>().type.toBe<UnwrittenStaging>()` (`Reader = Parameters<typeof unwrittenRow>[0]`), retitled by property. Rows 2-4 unchanged. No callable pin (`NOT_CALLABLE_PIN_BUDGET` untouched).
- `AuditEntry.tst.ts` (imports `* as Row from "../src/AuditEntry.ts"`): add `expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>()`.

---

### Phase tooling (`94-check.mjs`, `94-earlier-checks.mjs`, `94-mutation.mjs`)

**Analogs** (all under `.planning/phases/QD-93-hydration-is-tested-through-its-plan/`, tracked):

| New | Copy from | Notes |
|---|---|---|
| `94-check.mjs` | `93-check.mjs` (2585 lines) | Header doc lists each mode (`base`, `commit`, `unchanged`, `trailers`, `scratch`, `scratch-clean`, `variant`, `seen-failing`, `scan-ids`, `scan-forbidden`, `circular --record`, `barrel`, `stryker`, `rows`, `changesets`, `records`, `close`); constants at 44-52 (`SELF`, `D`, `ANCHOR`, `TRAILER`, `PLAN_SUBJECT`). Swap `93`->`94`, `react`->`audit`, drop `export-only`, `plan-golden-held`, `seam`; add `foreign-held`, `shape` (D-14..D-22 assertions), `comments`, `fold`. Keep `--self-test` planting each defect class. Note: the D-04 trailer text is `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (as 93's `TRAILER`). |
| `94-mutation.mjs` | `93-mutation.mjs` (977 lines), adopting `RENAMED`, `baseSide`, `EXAMINED`, `STATIC_PROVEN`, `COVERAGE_RENAMED` from `.planning/milestones/v1.11-phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-mutation.mjs` (lines 67, 73, 320) | Constants block at 93's lines 44-126: set `CONFIG = "stryker.audit.mjs"`, `GROUP = "audit"`, `PACKAGE = { name: "audit", floor: 90, touched }`, `EXACT_INVOCATION` over the nine base files, `CLOSE_CLEAN = [AuditEntry, AuditWriteOutcome, HostBatch]`, `CROSS_CHECK` from `89-mutation-close.json` and `91-mutation-close.json`, `SUBJECTS` rewritten `94-NN`. |
| `94-earlier-checks.mjs` | `93-earlier-checks.mjs` (806 lines) | Same copy-to-`<scratch>/earlier/pNN/` design and branch-pin rewrite (90/91 only); extend the ledger to Phases 85-93; add `computed` rows keyed on exact Phase 94 commit subjects (moved `89-pinned-check.mjs` regions of `CodecMade.ts`, `ForeignRows.test.ts`, `HostBatch.tst.ts`). Grep copies for `CodecMade`, `UnwrittenRow`, `HostBatch`, `AuditEntry`, `AuditWriteOutcome`, `ForeignRows`. |

### Evidence files

- `94-ROWS.md`: copy `93-ROWS.md` shape: `| File | Base title | Fate | Detail |`, fates `open/kept/retargeted/renamed/moved/deleted`, one section per file (`ForeignRows.test.ts`, `HostBatch.tst.ts`, `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts`, `AuditEntry.tst.ts`).
- `94-RED-EVIDENCE.md`: copy `93-RED-EVIDENCE.md` block format (`### mode: description`, then `- scratch:`, `- edit:`, `- diff:`, `- run:`, `- exit:`, `- result: seen failing`, `- failing text:`), written by `94-check.mjs variant`. Variants A, B, C (D-12), widening and narrowing (D-22), `: boolean` and `object` (D-16).
- `94-FOLDS.md`: no analog; model on the ADR-QD-204 fold table (`spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md:80-91`: `| Candidate | What it folds | madge | tsc | Verdict | Commit |`) with the D-24 step list per SHA; madge 246/245/244.
- Visibility-only fold precedent (Phase 91): `SequenceIntegrity`->`ArchiveFacts` commit `8eadbc55`, `GateRegistry`->`GateWriter` `45e366ac`; archived under `.planning/milestones/v1.11-phases/QD-91-*` (read only).

### Changeset and spec

- Changeset: copy the Phase 93 patch changeset: `"@qadi/audit": patch`, "No export changes." plus one sentence.
- ADR-QD-207: format from `spec/decisions/206-*.md`; notes use exactly `> **Note (YYYY-MM-DD, ADR-QD-207, CCR-QD-486).**`; INV/BEH restatements use `> **Amended in CCR-QD-486 (ARCH-141, YYYY-MM-DD).**`. ADR-204 note adds three rows to its fold table.

## Shared Patterns

### Imports
**Source:** AGENTS.md §1. Submodule namespace imports for `effect/*`, `.ts` extensions on relative imports, `import type` split from value imports (`verbatimModuleSyntax`). Apply to every edited source and test file.

### Match dispatch
**Source:** `AuditWriteOutcome.ts:103-117` (`durabilityOf`) — `Match.type<T>().pipe(Match.tagsExhaustive({...}))` hoisted at module scope, const annotated `: (self: X) => Y`. Apply to `unwrittenRow`.

### Part-public module visibility
**Source:** `ArchiveFacts.ts` exports `verifiedArchiveFacts` as package-private under the named barrel (ADR-QD-204). Apply to `isCodecMade`, `unwrittenRow`, `UnwrittenRow`, `LostWord`, `RowsRefusalCases`: exported from the module, absent from `packages/audit/src/index.ts` (must stay byte-identical).

### Module state
`const codecMade = new WeakSet<object>()` is a `const`, so `MODULE_STATE_BUDGET` is unchanged. No `let`, `globalThis`, `Symbol.for`, `instanceof`.

### Per-commit proof
Each fold commit records: `pnpm circular` (246/245/244 files, no cycle), `pnpm build`, `pnpm typecheck`, `node scripts/check-house-style.mjs`, `pnpm spec:package`, `node scripts/surface-diff.mjs compare` equal, `node scripts/check-api-surface.mjs` 943, `vitest run --project audit`, `pnpm test:tstyche packages/audit`.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `94-FOLDS.md` | evidence | No per-commit proof ledger exists in 92/93; model on ADR-204's table. |
| `94-check.mjs` modes `foreign-held`, `shape`, `comments`, `fold` | tooling | New modes; copy the surrounding mode skeleton (pure judge + thin reader + self-test plant) from `93-check.mjs`. |

## Metadata

**Analog search scope:** `packages/audit/src`, `.planning/phases/QD-93-*`, `QD-92-*`, `.planning/milestones/v1.11-phases`, `spec/decisions`.
**Files scanned:** about 12 read (CONTEXT 1-800, CodecMade, UnwrittenRow, HostBatch, AuditWriteOutcome, AuditEntry excerpts, 93 tooling headers).
**Pattern extraction date:** 2026-11-27
