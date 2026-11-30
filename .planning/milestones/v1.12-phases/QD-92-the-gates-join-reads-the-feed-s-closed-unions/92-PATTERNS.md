# Phase 92: The gates join reads the feed's closed unions - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 20 groups (all paths verified tracked via `git ls-files` for Gates.ts / Gates.test.ts; others read directly)
**Analogs found:** 17 / 20 (spec/record files are edited in place, no code analog)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/devtools/src/model/Gates.ts` | model (pure join + vocabulary) | transform | itself (`gatesViewOf`/`questionsViewOf`) + `isUnsampled` in `DiagnosticsFeed.ts:87` for the matcher shape | exact |
| `packages/devtools/src/model/GatesFeed.ts` (head only) | service/feed | event-driven | its own import block lines 24-35 | exact |
| `packages/devtools/src/model/DockModel.ts` | store wiring | derived store | its own `registryInput`/`askedInput` (264-284), key at ~400-412 | exact |
| `packages/devtools/src/index.ts` | barrel | n/a | its own lines 51-53; `audit` named barrel | exact |
| `test/model/Gates.join.characterisation.test.ts` (NEW) | test | table golden | `test/react/Lens.questions.characterisation.test.tsx` (header: "held byte for byte"), `DiagnosticsFeed.characterisation.test.ts` | role-match |
| `test/model/Gates.tst.ts` (NEW) | type test | n/a | `test/model/Diagnostics.tst.ts` | exact |
| `test/model/Gates.test.ts`, `DockModel.test.ts`, `Lens.adapter.test.tsx`, `Lens.questions.characterisation.test.tsx`, `surface.tst.ts` | tests | edit | themselves | exact |
| `scripts/check-house-style.mjs`, `AGENTS.md` §6 | config/doc | table row | line 772 / AGENTS.md:567 | exact |
| `.changeset/*.md` | changeset | n/a | `.changeset/audit-named-barrel.md` | exact |
| `92-check.mjs` (NEW) | script | batch | `.planning/milestones/v1.11-phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-check.mjs` (2720 lines) | exact |
| spec/ADR 205, 162, 169, index.yaml, invariants, behaviors, traceability, overview, README | records | n/a | ADR 204 (`spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md`) | role-match |

## Pattern Assignments

### `Gates.ts` — receives unions, new input type, fold, two matchers

**Matcher shape** (`DiagnosticsFeed.ts:87-95`, annotated const, hoisted):
```typescript
export const isUnsampled: (status: DiagnosticsStatus) => boolean = Match.type<DiagnosticsStatus>().pipe(
  Match.tagsExhaustive({
    Off: () => false,
    Starting: () => true,
    Live: () => false,
    Stopped: (stopped) => !stopped.sampled,
  }),
);
```
Same form at `DockModel.ts:264-284` (`registryInput`, `askedInput`) — these are what get deleted; their arms (`Unwatched`/`Read`/`Failed`, `Unhanded`/`Read`/`Failed`) are the template for the two new matchers. Arms may return closures over per-call state (D-17).

**Unions to move verbatim** (`GatesFeed.ts:37-72`): `RegistryRead` and `AskedRead` are `type X = Data.TaggedEnum<{...}>` plus `export const X = Data.taggedEnum<X>()`, then `interface GatesSnapshot { registry; asked }`. Gates.ts will need `import * as Data from "effect/Data"` (it already uses `Data.taggedEnum` for `GatesView`/`QuestionsView`) and `import * as Match from "effect/Match"`.

**Current precedence to preserve** (`Gates.ts:325-344`, replaced): questions-read, then questionsFailed, then unsampled, then absent; registry `failed` first. Constants to reuse unchanged (`Gates.ts:316-322`): `NO_INSTANCES`, `GATES_ABSENT/EMPTY/LISTED`, `QUESTIONS_UNSAMPLED/ABSENT/EMPTY`. Reuse `gateGroups(instances)` and `instancesAsking(groups, policy, resource)` as in `joinQuestions` (358-372).

**Input type (D-15), all fields required:**
```typescript
export type JoinSources =
  | { readonly feed: GatesSnapshot; readonly supplied: ReadonlyArray<AskedQuestionLike>; readonly unsampled: false }
  | { readonly feed: GatesSnapshot; readonly supplied: undefined; readonly unsampled: boolean };
```
Fold: `(feed, supplied, pollUnsampled: boolean) => JoinSources`; takes a boolean so no `DiagnosticsFeed.ts` import (madge cycle). Doc-comment shape per AGENTS.md: one-line summary first, rationale after.

### `GatesFeed.ts` head (lines 24-35)
Current: `import type { AskedQuestionLike, GateInstanceLike, GateRegistryLike } from "./Gates.ts";`. Becomes a value+type import: `import { AskedRead, RegistryRead, type … GatesSnapshot } from "./Gates.ts"` — house rule: no inline `type` in barrels, but in imports `verbatimModuleSyntax` allows inline `type`; check sibling files for the preferred style (this file used a split `import type`, so use two import lines: one value `{ AskedRead, RegistryRead }`, one `import type {…, GatesSnapshot}`). Body from line 75 byte-identical. `Data` import likely becomes unused in the head — verify before removing.

### `DockModel.ts` (~400-412)
Current key/compute to replace:
```typescript
const questions = yield* makeDerivedStore({
  parents: [gatesFeed, shownReading],
  key: (): JoinKey => { const supplied = held.reading?.questions; const { status } = shownReading.getSnapshot();
    return { feed: gatesFeed.getSnapshot(), supplied, unsampled: supplied === undefined && isUnsampled(status) }; },
  compute: (key) => joinQuestions(joinInputOf(key)),
});
```
Becomes `key: () => foldSources(gatesFeed.getSnapshot(), held.reading?.questions, isUnsampled(shownReading.getSnapshot().status))`, `compute: joinQuestions`. A fresh key object each call is fine: `sameFields` compares fields by identity (`ExternalStore.ts:197-212`). Delete `registryInput`, `askedInput`, `JoinKey`, `joinInputOf`; drop now-unused `Match`, `RegistryRead`, `AskedRead`, `AskedQuestionLike`, `JoinInput` imports if unused (`isUnsampled` still used by `shownInputOf`).

### `index.ts` (lines 51-53) — target text per D-14
```typescript
export { AskedRead, RegistryRead } from "./model/Gates.ts";
export type { AskedQuestionLike, GateInstanceLike, GateRegistryLike, GatesSnapshot } from "./model/Gates.ts";
export { makeGatesFeed } from "./model/GatesFeed.ts";
export type { GatesFeed, GatesFeedInputs } from "./model/GatesFeed.ts";
```
Hand-edit `spec/overview.md` lines 923-924 Source cells (`model/GatesFeed.ts` -> `model/Gates.ts` for `RegistryRead`, `AskedRead` row 924 and `GatesSnapshot` inside row 923; split `GatesSnapshot` out of that row's `makeGatesFeed, GatesFeed, GatesFeedInputs, GatesSnapshot` cell).

### `Gates.join.characterisation.test.ts` (NEW)
Analog header convention (`Lens.questions.characterisation.test.tsx:1-9`): doc comment "held byte for byte from its first commit"; imports `import { assert, describe, it } from "@effect/vitest";` and `.ts` relative imports from `../../src/model/Gates.ts`. Test-title rule: titles name properties, no phase/plan ids. Expected values are literals; one serializer reports tag/reason/row count/`asking` ids/`instances` identity. Only the adapter (copy of `joinInputOf` + `supplied === undefined && pollUnsampled`, citing DockModel lines) may change post-move. Build the 96 cells with nested loops over four arrays; cell id = four coordinates in the assert message.

### `Gates.tst.ts` (NEW) — analog `Diagnostics.tst.ts`
```typescript
import { expect, test } from "tstyche";
import { joinQuestions, … } from "../../src/model/Gates.ts";
```
Use bare `toBeCallableWith` (plain-return subjects, AGENTS.md §6). Each negative has a positive twin with the same form and subject (`expect(RegistryRead.Failed).type.not.toBeCallableWith({ reason: "x", instances: [] })` / `.type.toBeCallableWith({ reason: "x" })`; `expect(joinQuestions).type.not.toBeCallableWith({ feed, supplied: [], unsampled: true })` / `…toBeCallableWith({ feed, supplied: [], unsampled: false })`). `declare const feed: GatesSnapshot;` as `Diagnostics.tst.ts` declares fixtures. No `.skip/.only/.todo`.

### Budget rows
`scripts/check-house-style.mjs:772`: `"packages/devtools/test/model/Diagnostics.tst.ts": { callable: 3, constructable: 0 },` — add after it `"packages/devtools/test/model/Gates.tst.ts": { callable: 2, constructable: 0 },`. `AGENTS.md:567` table row format: ``| `packages/devtools/test/model/Gates.tst.ts` | 2 | 0 | `RegistryRead.Failed`, `joinQuestions`: plain return |`` inserted right after line 567.

### `DockModel.test.ts` questionsQuiet row (~1464-1480)
Match the existing row literally:
```typescript
{
  field: "the wiring",
  heard: Effect.gen(function* () {
    const diagnostics = {};
    const model = yield* dockModelOf({ diagnostics, reading: { wiring: wiringNamed("one") } });
    const heard = heardOn(model.questions);
    model.configure({ diagnostics, reading: { wiring: wiringNamed("two") } });
    return heard.calls;
  }),
},
```
New row "the poll's status while questions are supplied": `reading: { questions: [...] }`, flip Starting -> Live, assert 0 calls and same `getSnapshot()` reference. Loop asserts `strictEqual(yield* row.heard, 0, row.field)`.

### `surface.tst.ts:175-176`
Existing pin: `// @ts-expect-error no exported member` over the `joinQuestions` import; add two siblings (fold, input type) in the same shape.

### Changeset
Copy `.changeset/audit-named-barrel.md` form:
```
---
"@qadi/devtools": patch
---

No export changes. <one sentence: the module that declares RegistryRead, AskedRead and GatesSnapshot moved>.
```

### `92-check.mjs`
Analog `91-check.mjs`: header comment listing modes (lines 1-40), `--self-test` driving every judge with planted text (line 39), pure judges plus thin readers, helpers `git`, `fail`, `done`, `sha256`, `scratchRoot` (`join(realpathSync(TMPDIR), "qd91")` -> use `qd92`), `PHASE_COMMITS` table of `{plan, subject, paths}` (line 112), `commitsSince(base)` (1270), `scratch/variant` modes for seen-failing evidence (appends to evidence file). Trim to D-27 modes; older `90-pinned-check.mjs`/`91-pinned-check.mjs` exist as the "earlier checks" analog.

## Shared Patterns

- **Imports:** `import * as X from "effect/X"`, relative `.ts` extension, `import type` for type-only (AGENTS.md §1).
- **Dispatch:** `Match.type<T>()` once at module scope + `Match.tagsExhaustive`; annotate const type; no `switch`, `as`, `!`, `any`.
- **Doc comments:** one-line summary first, rationale after.
- **Named barrel (§9):** one value group then one type group per module, module-path order, names ASCII-sorted, no inline `type` in value groups.
- **Spec edits:** use `scripts/spec-revise.mjs --date 2026-11-27`; ADR 205 file name follows phase name; reserved ids only (ADR-QD-205, CCR-QD-484, BEH-QD-796..800, INV-QD-429..430). Model ADR on `spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md`.
- **Commands:** run from repo root; `bash -c`/`/usr/bin/grep` (zsh grep aliased).

## No Analog Found

| File | Reason |
|---|---|
| `JoinSources` two-member union input | No existing union-of-records-with-literal-`false` key; designed by D-15. |
| Fold function `foldSources` | New; closest is `DockModel.ts:400-412` inline reduction it replaces. |

## Metadata

**Analog search scope:** `packages/devtools/src/model`, `packages/devtools/test/{model,react}`, `.changeset`, `scripts/check-house-style.mjs`, `AGENTS.md`, v1.11 phase scripts.
**Not read in detail:** `ExternalStore.ts`, spec/ADR bodies (162/169/204), 91-check.mjs beyond header and helper index, Gates.test.ts bodies.
**Pattern extraction date:** 2026-11-27
