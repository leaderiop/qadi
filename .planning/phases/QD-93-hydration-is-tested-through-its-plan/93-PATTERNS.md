# Phase 93: Hydration is tested through its plan - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 17 groups (CONTEXT only, no RESEARCH.md)
**Analogs found:** 16 / 17 (all analog paths are git-tracked; `HydrationEngine.ts`, `check-house-style.mjs`, `stryker.react.mjs` confirmed via `git ls-files`)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/react/src/HydrationEvent.ts` (3 unions, 3 hooks, 3 projections, 3 emitters) | model/service (count + announce) | event-driven | itself, lines 105-225 (`HydrationEvent`, `HydrationHooks`, `project`, `emitHydration`) | exact |
| `packages/react/src/HydrationEngine.ts` (export planners, `DehydrationPlan`, delete `dehydrateWith`/`emitAll`) | service (pure planner + entry point) | transform | itself, lines 418-501, 587-718, 727-740 | exact |
| `packages/react/src/SeededQuestion.ts` (import + line ~231 only) | service | event-driven | itself, line 231 | exact |
| `packages/react/test/HydrationPlan.test.ts` (NEW) | test | table golden, transform | `HydrationDropEvents.test.ts` (builders and pair/triple rows) | role-match |
| `packages/react/test/HydrationConformance.test.ts` (NEW) | test | event-driven | `HydrationEvent.test.ts` (`snapshot`/`moved` delta harness), `HydrationEngine.test.ts:225-245` (`boom`, `said` console.warn spy) | role-match |
| `packages/react/test/HydrationEvent.tst.ts` (NEW) | type test | n/a | `packages/react/test/HydrationTarget.tst.ts` (`not.toBeAssignableTo` with twins, no budget row) | exact |
| `packages/react/test/HydrationEvent.test.ts`, `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` | tests | retarget | themselves | exact |
| `packages/react/test/HydrationDropEvents.test.ts` | test | deleted after rows move | itself | exact |
| `scripts/check-house-style.mjs` (`HYDRATION_SEAM_BUDGET`) | config/gate | batch | `UNTRUSTED_DECODE_BUDGET` (657-690, 1322-1331, 1757-1817) | exact |
| `AGENTS.md` §13 bullet + table | doc | table | §7a table (`\| Location \| Count \| Why \|`), `DECISION_READ_BUDGET` bullet (~832-846) | exact |
| `stryker.react.mjs` | config | n/a | itself (`mutate` list line 60-67, header) | exact |
| `.changeset/*.md` | changeset | n/a | Phase 92's `.changeset/` patch with "No export changes." (see 92-PATTERNS "Changeset") | exact |
| `93-check.mjs` | script | batch | `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-check.mjs` (2524 lines) | exact |
| `93-earlier-checks.mjs` | script | batch | `.../QD-92-.../92-earlier-checks.mjs` (708 lines) | exact |
| `93-mutation.mjs` | script | batch | `.../QD-92-.../92-mutation.mjs` (950 lines) | exact |
| `93-ROWS.md`, `93-RED-EVIDENCE.md`, `93-*-base.json` | records | n/a | `92-ROWS.md`, `92-RED-EVIDENCE.md`, `92-mutation-base.json`, `92-coverage-base.json`, `92-surface-base.json` | exact |
| spec: ADR-QD-206, 078/052 notes, INV/BEH, traceability, README, DoD row 22 | records | n/a | `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md` | role-match |

## Pattern Assignments

### `HydrationEvent.ts` (event-driven, count then announce)

**Analog:** itself. The three sides are the current six-tag enum cut along its existing tag boundaries; the arm bodies move unchanged.

**Union + same-named constructor (current, 113-137)** is the shape to repeat three times:
```typescript
export type HydrationEvent = Data.TaggedEnum<{
  Dehydrated: { readonly count: number };
  LeftOut: { readonly reason: DehydrationDropReason; readonly entries: ReadonlyArray<DecisionEntry> };
  PayloadRefused: { readonly reason: PayloadRefusalReason; readonly entries: ReadonlyArray<unknown> };
  EntriesDropped: { readonly reason: EntryDropReason; readonly entries: ReadonlyArray<unknown> };
  Seeded: { readonly count: number };
  Rechecked: { readonly mismatch: HydrationMismatch | undefined };
}>;
export const HydrationEvent = Data.taggedEnum<HydrationEvent>();
```
Target (D-11): `DehydrateEvent` = Dehydrated|LeftOut, `HydrateEvent` = PayloadRefused|EntriesDropped|Seeded, `RecheckEvent` = Rechecked, each `type X = Data.TaggedEnum<{...}>` plus `export const X = Data.taggedEnum<X>()`. `export type HydrationEvent = DehydrateEvent | HydrateEvent | RecheckEvent;` (type only, value deleted). Doc-comment: one-line summary first, rationale after (AGENTS.md).

**Hooks (current 148-152)**: replace the optional-slot interface with three one-required-slot interfaces:
```typescript
export interface DehydrateHooks { readonly leftOut: HydrationDropReporter<DecisionEntry, DehydrationDropReason> | undefined }
export interface HydrateHooks { readonly dropped: HydrationDropReporter<unknown> | undefined }
export interface RecheckHooks { readonly mismatch: HydrationMismatchReporter | undefined }
```

**Projection (current 183-222)**, hoisted, annotated const, `Match.tagsExhaustive`, arms return closures over hooks. Keep `registry` (155) and `drop` (165-169) shared. Copy each arm verbatim into its side's matcher:
```typescript
const projectHydrate: (event: HydrateEvent) => (hooks: HydrateHooks) => void = Match.type<HydrateEvent>().pipe(
  Match.tagsExhaustive({
    PayloadRefused:
      ({ reason, entries }) =>
      (hooks: HydrateHooks) => {
        drop(reason, Math.max(1, entries.length));
        hooks.dropped?.({ reason, entries, wholePayload: true });
      },
    // EntriesDropped (wholePayload: false) and Seeded ({ count }) -> hydrationSeededTotal.updateUnsafe(count, registry)
  }),
);
```
`Rechecked` arm: `hydrationRechecksTotal.updateUnsafe(1, registry); if (mismatch === undefined) return; hydrationMismatchesTotal.updateUnsafe(1, registry); hooks.mismatch?.(mismatch);`

**Emitters (D-13)**: replace `emitHydration` (225, `project(event)(hooks)`) with:
`emitDehydrate(events: ReadonlyArray<DehydrateEvent>, hooks: DehydrateHooks)`, `emitHydrate(events: ReadonlyArray<HydrateEvent>, hooks: HydrateHooks)` (both loop in order, replacing the engine's `emitAll` at 418-421: `for (const event of events) emitHydration(event, hooks);`) and `emitRecheck(event: RecheckEvent, hooks: RecheckHooks)`.

**Imports** (house style, stay): `import * as Context from "effect/Context"`, `Data`, `Match`; types from `./DeveloperSignals.ts` via `import type`. Keep the `Context.empty()` paragraphs word for word.

---

### `HydrationEngine.ts` (transform, pure planners)

**Export-only commit (D-16)**: `const planDehydration = (` (437) -> `export const planDehydration = (`; same for `planHydration` (593); inline return type (`{ readonly payload: DehydratedDecisions; readonly events: ReadonlyArray<HydrationEvent> }`) becomes a named `export interface DehydrationPlan`, declared beside `interface HydrationPlan` (587-591) which becomes `export`. Both must be nameable for `.d.ts` (TS4060).

**Replace `dehydrateWith` (477-501)** body into `dehydrateDecisions` (727-740, currently `=> dehydrateWith(entries, options)`):
```typescript
const plan = planDehydration(entries, options?.includeTrace ?? false);
emitDehydrate(plan.events, {
  leftOut: reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", options?.onDropped),
});
return plan.payload;
```
**`hydrateWith` (681-718)**: swap the `emitAll(plan.events, { dropped: reporterFor(SIGNALS.HydrationDropped, "hydrateDecisions", options?.onDropped) })` line to `emitHydrate(...)`. Keep the "Emitted after the whole plan, never interleaved with it." comment. `QadiAtoms.ts:333-340` still calls `hydrateWith`, untouched.

**Event construction in planners**: `dropEvents(drops, (reason, dropped) => HydrationEvent.LeftOut({ reason, entries: dropped }))` and `HydrationEvent.Dehydrated({ count })` become `DehydrateEvent.LeftOut/Dehydrated`; hydrate-side events go through `HydrateEvent.*`. `HydrationBuckets.ts` `dropEvents<R, T, E>` is generic and unchanged.

**Doc to amend (D-18)**: replace the "Private on purpose: were it exported, a second caller could build a payload that skipped ..." sentence (423-436) with the three statements in D-18 (pure; one caller in package, by the house-style rule; consumers cannot reach it, ADR-QD-099).

---

### `SeededQuestion.ts` (event-driven)

Only two lines change (D-13). Current line 37-38 imports and 231:
```typescript
emitHydration(HydrationEvent.Rechecked({ mismatch }), { mismatch: report });
```
becomes `emitRecheck(RecheckEvent.Rechecked({ mismatch }), { mismatch: report });` with `import { RecheckEvent, emitRecheck } from "./HydrationEvent.ts";`. Do not touch the two `AsyncResult` reads (`DECISION_READ_BUDGET` stays 2).

---

### `HydrationEvent.tst.ts` (NEW type test)

**Analog:** `packages/react/test/HydrationTarget.tst.ts` (header 10-14):
```typescript
import { expect, test } from "tstyche";
import type { AuthSubject } from "@qadi/core";
import type { DehydratedDecisions, HydrateOptions, InitialValues } from "../src/HydrationEngine.ts";
```
Use only `.type.toBe<...>()`, `.type.toBeAssignableTo<...>()` and `.type.not.toBeAssignableTo<...>()` (no callable pins, so no `NOT_CALLABLE_PIN_BUDGET` row). Every negative has a positive twin with the same subject form. No `.skip/.only/.todo`. Planner events: `expect<ReturnType<typeof planDehydration>["events"]>().type.toBe<ReadonlyArray<DehydrateEvent>>()`. A `declare const` for fixtures where needed (as `Diagnostics.tst.ts` does).

---

### `HydrationPlan.test.ts` (NEW, table golden)

**Analog:** `HydrationDropEvents.test.ts` payload builders (`good`, `malformed`, `undecodable`, `tooDeep`, `disagreeing`, `nested`, `deepPolicy`) and its pair/triple order rows; header convention "held byte for byte" from Phase 92's `Gates.join.characterisation.test.ts`. Calls only `planDehydration` and `planHydration`. No registry, no reporter. Expected table is literals; one serializer reports tag + every field, asserts each event's key set, checks entries by identity (`toBe`), and captures seeds with a recording `HydrationSeedLookup`. Only the serializer/imports/adapter lines may change after birth (`plan-golden-held`). Imports follow `@effect/vitest`/`vitest` conventions as the sibling tests: `import { describe, expect, it } from "vitest";`, `.ts` extensions, `import type` for types.

---

### `HydrationConformance.test.ts` (NEW, one table per side)

**Analog harness** (`HydrationEvent.test.ts:1-60`): read all five metrics off the default registry as deltas, never a fresh `MetricRegistry`:
```typescript
const registry = Context.empty();
const snapshot = () => ({
  dehydrated: hydrationDehydratedTotal.valueUnsafe(registry).count,
  seeded: hydrationSeededTotal.valueUnsafe(registry).count,
  rechecks: hydrationRechecksTotal.valueUnsafe(registry).count,
  mismatches: hydrationMismatchesTotal.valueUnsafe(registry).count,
  dropped: new Map(hydrationDropReasons.map((reason) => [reason, hydrationDroppedTotal.valueUnsafe(registry).occurrences.get(reason) ?? 0])),
});
```
plus its `moved(act)` delta function. Metrics are imported from `@qadi/core` (named import), never declared or id-literal'd. Throwing-reporter rows reuse `HydrationEngine.test.ts:225-245` (`boom`, `said` console.warn spy, literal `[qadi] the onDropped reporter you supplied threw ...` line). Each table typed `{ readonly [T in DehydrateEvent["_tag"]]: ... }` so a new tag fails to compile. No `it.concurrent`.

---

### `HYDRATION_SEAM_BUDGET` in `scripts/check-house-style.mjs` (batch gate)

**Analog:** `UNTRUSTED_DECODE_BUDGET` (the cleanest per-file token budget, `packages/*/src` scope). Five pieces to copy:

1. **Budget + names + token regex + lines map** (657-688):
```javascript
const UNTRUSTED_DECODE_BUDGET = {
  // reason comment per file
  "packages/core/src/UntrustedDecode.ts": 5,
};
const UNTRUSTED_DECODE_BUDGET_NAMES = {
  "packages/core/src/UntrustedDecode.ts": ["untrustedDecoder"],
};
const UNTRUSTED_DECODE_TOKEN = /\bonExcessProperty\b|\bexceedsJsonDepth\b|\bSchema\.decode\w*|\bJSON\.parse\b/g;
/** @type {Map<string, number[]>} */
const UNTRUSTED_DECODE_LINES = new Map();
```
Target: `HYDRATION_SEAM_TOKEN = /\b(?:planDehydration|planHydration|emitDehydrate|emitHydrate|emitRecheck)\b/g` (at the first landing: `planDehydration|planHydration|emitHydration`). Budget keys `HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts` with counts the planner computes by running the scan. Names: `HydrationEngine.ts` -> `["dehydrateDecisions", "hydrateWith"]`, `HydrationEvent.ts` -> the three emitters, `SeededQuestion.ts` -> `["makeSeededQuestion"]`.

2. **Per-line collection**, in the line loop (1322-1331), same `!isTestFile && rel.startsWith("packages/")` guard (the existing scan already runs on comment/string-blanked lines; verify before trusting doc `{@link planDehydration}` mentions do not count):
```javascript
if (!isTestFile && rel.startsWith("packages/")) {
  const matches = line.match(UNTRUSTED_DECODE_TOKEN) ?? [];
  if (matches.length > 0) {
    const found = UNTRUSTED_DECODE_LINES.get(rel) ?? [];
    for (let i = 0; i < matches.length; i += 1) found.push(index + 1);
    UNTRUSTED_DECODE_LINES.set(rel, found);
  }
}
```

3. **`[…]` both-direction check** (1757-1776):
```javascript
for (const [rel, budget] of Object.entries(UNTRUSTED_DECODE_BUDGET)) {
  const found = UNTRUSTED_DECODE_LINES.get(rel) ?? [];
  if (found.length !== budget) {
    failures += 1;
    console.error(`${rel}  [untrusted-decode] declares ${budget} ... found ${found.length}...\n    Update UNTRUSTED_DECODE_BUDGET in scripts/check-house-style.mjs and AGENTS.md section 7a's table, with the reason, so they agree.`);
  }
}
for (const [rel, found] of UNTRUSTED_DECODE_LINES) {
  if (rel in UNTRUSTED_DECODE_BUDGET) continue;
  failures += 1;
  console.error(`${rel}:${found.join(", ")}  [untrusted-decode] ...`);
}
```
Tags to use: `[hydration-seam]`, `[hydration-seam-names]`, `[hydration-seam-table]`.

4. **`-names` rename guard** (1778-1790): `new RegExp(\`\\b(?:const|function)\\s+${name}\\b\`).test(content)` per name, fails with `[untrusted-decode-names] ... renamed without updating the budget's names`.

5. **`-table` check** (1792-1817): reads AGENTS.md, finds `header = agents.findIndex((l) => /^\|\s*Location\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l))`, parses rows with ``/^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/``, compares both directions. PITFALL: that header regex matches the FIRST `Location | Count | Why` table, which is §7a's. A second table with the same header would be read by the wrong check. Give §13's table a different header (for example `| Hydration seam | Count | Why |`) and a matching new regex, or anchor the search after the `## 13.` heading.

**Also update:** the header comment listing the budgets (lines ~20-50, "The tenth, `UNTRUSTED_DECODE_BUDGET` ...", then eleventh, twelfth ...): add the next ordinal in the same sentence form (`packages/*\/src` only, test scope exempt because tests call the planners on purpose). `scripts/check-house-style.mjs` and AGENTS.md must change in the same commit (`scan-forbidden` pairs them).

**AGENTS.md §13 bullet** goes beside the "Read decisions through `outcomeOf`" bullet (~832-846), shaped like it: a bold lead sentence ("The hydration seam has one caller per side."), the rule, the budget name `HYDRATION_SEAM_BUDGET` and the both-directions statement, followed by the table:
```
| Hydration seam | Count | Why |
| -------------- | ----- | --- |
| `packages/react/src/HydrationEngine.ts` | N | the two planner declarations, their one call each in `dehydrateDecisions` and `hydrateWith`, and the emitter imports and calls |
```

---

### `stryker.react.mjs`

Add `"packages/react/src/HydrationEngine.ts",` to `mutate` (60-67) after `HydrationEvent.ts`. Update the header (1-37): the title sentence lists the files, add a sentence in its "X is the one place ..." style naming why the engine decides (which entry is trusted), and add `HydrationPlan.test.ts`, `HydrationConformance.test.ts`, `HydrationEngine.test.ts`, `HydrationPayload.test.ts` to the covering-tests sentence. `SeededQuestion.ts` stays out (D-23). Thresholds untouched (break 80).

---

### `93-check.mjs`, `93-earlier-checks.mjs`, `93-mutation.mjs`

**Analogs (tracked, in the Phase 92 directory, found by prefix):** `92-check.mjs`, `92-earlier-checks.mjs`, `92-mutation.mjs`.

`92-check.mjs` structure to copy (lines 1-170): header comment listing every mode with "pure judge + thin reader" ethos; imports `execFileSync, spawnSync`, `createHash`, `node:fs`, `node:os`, `node:path`, `node:url`; `SELF`, `D = relative(process.cwd(), dirname(SELF)) + "/"`, `PHASE_DIR`, `EVIDENCE`, `BASE_RECORD`, `SURFACE_BASE`, `ROWS_MD`, `PLAN_ONE` constants; `PHASE_COMMITS` table (line 133, `{plan, subject, paths, optional?, optionalPaths?}`, cross-checked against the plan table by `judgeCommit` 630); helpers `fail`, `git`, `gitIn`, `sorted`, `collapse`, `sha256`, `scratchRoot` (`join(realpathSync(TMPDIR), "qd92")` -> `qd93`), `commitsSince`, `titlesFrom` (266, the `describe`/`it`/`test` title parser used by `rows`), `isSrc`/`isTest`, `hoistedMatcherBad` (829, reuse for the three-`Match.type` shape check), `renameLines`. Renames required: 92 -> 93, `QD-92-` prefix -> `QD-93-`, `arch-wave-17` branch pin kept. Mode mapping to D-29: `golden-held` -> `plan-golden-held`; `shape` rewritten for D-29's list (hoisted matcher check reusable); `pins`/`barrel`/`rows`/`records`/`changesets`/`close`/`trailers`/`scan-ids`/`scan-forbidden`/`variant`/`scratch`/`seen-failing`/`circular` carry over; add `export-only`, `seam`, `stryker`. Self-test (`--self-test`) plants a defect per kept mode.

`92-mutation.mjs` (header lines 1-30): `record base|close [--restart]`, `compare`, `coverage base|close`, `landed ...`, `--self-test`; the removed-mutant rule and `EQUIVALENT`/`MOVED_STATIC`/`EXAMINED`/`STATIC_PROVEN` allowance lists with reasons (an entry matching no survivor fails). For 93: three files (`HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts`), config `stryker.react.mjs`, coverage run via `--project react`-style path-filtered vitest (never `--project` for measured coverage, per the 92 comment), react total >= 90. No `RENAMED`/`MOVED_STATIC` needed (no file moves). `dehydrateWith` mutants vanish under the removed-mutant rule.

`92-earlier-checks.mjs` (header 1-40): copies earlier scripts to `<scratch>/earlier/pNN/`, rewrites one `const BRANCH = "arch-wave-16";` line in 90/91's copy, ledger of `fixed`/`reasons`/`computed` rows on a clone at `phase_base`, and a "not run, and why" list. For 93: extend ranges to Phase 92 (92's tree-reading modes: `golden-held`, `gatesfeed-body-held`, `shape`, `circular`, `barrel`, `pins`) plus the three `--self-test`s; drop 92's history modes by name (D-06). Before copying, grep each copied script for `HydrationEngine`, `HydrationEvent`, `SeededQuestion`, `packages/react/test`, `stryker.react`, `AGENTS.md`, `check-house-style`.

---

## Shared Patterns

### Imports and style (AGENTS.md section 1, 5a, 6)
`import * as Match from "effect/Match"`; relative imports carry `.ts`; `import type` for types; no `as`, `!`, `any`, `switch`; hoisted annotated `Match.type<T>().pipe(Match.tagsExhaustive({...}))` at module scope. Hooks interfaces `readonly`; unions as `Data.TaggedEnum` plus `Data.taggedEnum<X>()`.

### Doc comments
One-line summary first, rationale (ADR/ARCH ids) after. Titles in tests name properties; no phase ids, plan ids, `D-nn`, `HPLAN-0n`, `WX-0n` in source, titles, scenarios (D-04).

### Metric reading in tests
`valueUnsafe(Context.empty())` through `@qadi/core` exports; read deltas; never a fresh registry (off-fiber writes ignore it), no declaration, no `qadi_*` id literal (`METRIC_ID_LITERAL_BUDGET`).

### Records
`scripts/spec-revise.mjs --date <real date>`; notes open exactly `> **Note (YYYY-MM-DD, ADR-QD-206, CCR-QD-485).**` and `> **Amended in CCR-QD-485 (ARCH-140, YYYY-MM-DD).**`; reserved ids only; new ADR modeled on `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md` plus an `index.yaml` row; never run `next-id.mjs`.

### Commands
Repo root, `< /dev/null`, `pnpm exec vitest run --project react`, `pnpm test:tstyche`, `pnpm circular` after each code commit, `bash -c`/`/usr/bin/grep` (zsh grep aliased).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| Three-side emitters with required single-slot hooks | service | event-driven | No existing per-side closed-union emitter; the template is the current `project`/`emitHydration` split along its own tag boundaries (D-13 designs it) |

## Metadata

**Analog search scope:** `packages/react/src`, `packages/react/test`, `scripts/check-house-style.mjs`, `stryker.react.mjs`, Phase 92 directory (`92-PATTERNS.md`, `92-check.mjs`, `92-mutation.mjs`, `92-earlier-checks.mjs`), `AGENTS.md`.
**Not read in detail:** test bodies of `HydrationDropEvents.test.ts`/`HydrationEngine.test.ts`, spec records, `92-check.mjs` beyond header and helper index, `AGENTS.md` §13 exact lines (bullet at ~832-846, confirm before editing).
**Pattern extraction date:** 2026-11-27
