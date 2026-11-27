# Phase 95: The configure prologue owns the held input - Pattern Map

**Mapped:** 2026-11-27 (read at HEAD `e3baa5d3`; src line numbers as of `52702b83`, planner re-reads at phase base)
**Files analyzed:** 20 (6 src edited, 2 test edited, 4 test new, 3 tooling new, 1 stryker read-only, 1 changeset, records)
**Analogs found:** 20 / 20 (the base files are their own analog for edits; the new ones copy siblings or Phase 94 tooling)

All analog paths below are git-tracked source (`git ls-files` confirmed for tests/helpers; Phase 94/92 tooling is tracked under `.planning/phases/`). No gitignored mirror is named.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/devtools/src/model/ConfigurePrologue.ts` (edit) | utility (factory + closure cell) | request-response (sync) | itself (49 lines) + `makeExternalStore` closure cell (`ExternalStore.ts` 94-118) | exact |
| `packages/devtools/src/model/ExternalStore.ts` (add `makePairWriter`) | utility | event-driven (store set) | `sameElements` / `sameFields` in same file (127-160) | exact |
| `packages/devtools/src/model/TimelineFeed.ts` (edit) | service (feed) | event-driven | itself 165-207 | exact |
| `packages/devtools/src/model/DiagnosticsFeed.ts` (edit) | service (feed) | event-driven | itself 163-233 | exact |
| `packages/devtools/src/model/GatesFeed.ts` (edit) | service (feed) | event-driven | itself 99-274 | exact |
| `test/model/ConfigurePrologue.test.ts` (rewrite, ids CP1-CP8 kept) | test | request-response | itself (recording rule, 161 lines) + `ExternalStore.callAll.test.ts` | role-match |
| `test/model/ConfigurePrologue.tst.ts` (new) | test (type) | n/a | `test/model/ConfigureInputs.tst.ts` + `ExternalStore.tst.ts` | exact |
| `test/model/ExternalStore.tst.ts` (edit) | test (type) | n/a | itself | exact |
| `test/model/ExternalStore.pairWriter.test.ts` (new) | test | event-driven | `test/model/ExternalStore.callAll.test.ts` | exact |
| `test/model/ConfigureHeld.characterisation.test.ts` (new) | test | event-driven | `GatesFeed.test.ts` fixtures, `DiagnosticsFeed.test.ts`, `TimelineFeed.test.ts` TF21/TF37, `StatedRun.characterisation.test.ts` SC12 | role-match |
| `test/model/GatesFeed.failures.test.ts` (new) | test | event-driven | `test/model/GatesFeed.test.ts` (G31-G49, T1-T10) | exact |
| `95-check.mjs`, `95-earlier-checks.mjs`, `95-mutation.mjs` (new) | tooling | batch | `94-check.mjs` (2955 l), `94-earlier-checks.mjs` (1011 l), `94-mutation.mjs` (1186 l) | exact |
| `95-ROWS.md`, `95-RED-EVIDENCE.md`, `95-COMMITS.md`, `*-base/close.json` | record | n/a | `94-ROWS.md`, `94-RED-EVIDENCE.md`, `94-mutation-base.json`, `94-coverage-*.json`, `94-surface-base.json` | exact |
| `.changeset/devtools-configure-prologue-owns-held-input.md` | config | n/a | `.changeset/audit-cycle-dodge-files-folded.md` (Phase 94) | exact |
| `stryker.devtools.mjs` | config | n/a | read only (glob `packages/devtools/src/model/**/*.ts`, ignoreStatic true, break 80); `95-check.mjs stryker` asserts it unchanged | n/a |

## Pattern Assignments

### `ConfigurePrologue.ts` (utility, closure cell)

**Analog (cell-behind-reader shape):** `ExternalStore.ts` `makeExternalStore` lines 94-118 (closure-local `let current`, only a reader escapes).

```ts
export const makeExternalStore = <A>(initial: A): ExternalStore<A> => {
  let current = initial;
  const listeners = new Set<() => void>();
  ...
    getSnapshot: () => current,
```

**Current body to replace** (`ConfigurePrologue.ts` 40-49), keep this exact order, only the cell moves in (D-16):

```ts
(raw: Raw): void => {
  if (rule.closed()) return;
  const wanted = rule.complete(raw);
  const before = rule.held();
  if (rule.same(before, wanted)) return;
  rule.hold(wanted);
  steps(wanted, before);
};
```

Target shape per D-15: `makeConfigure(owner, rule, steps)`; `let held = rule.initial`; return `{ configure, held: () => held }`. Keep the module's file header (lines 1-19) and extend it (D-19). The module imports nothing (`95-check.mjs shape` asserts); do not add imports. Keep the one-line `/** … */` doc per interface member, doc shape per AGENTS.md (summary first, why after).

### `ExternalStore.ts` — `makePairWriter` (after `sameElements`, line 128)

**Doc-comment analog** (`sameFields` 142-152): "Exported from this module only, not from a barrel". Use the same wording style. Core of the writer is `set`'s identity rule (108-112); D-23 gives the full signature. Add it to the header's list of mechanics. No `as`, `!`, `any`.

### `DiagnosticsFeed.ts` call site (D-25, commit 2)

Replace `show` (179-183):

```ts
const show = (status: DiagnosticsStatus, reading: Diagnostics) => {
  const current = view.getSnapshot();
  if (current.status === status && current.reading === reading) return;
  view.set({ status, reading });
};
```
with `const show = makePairWriter(view, "status", "reading", (status, reading) => ({ status, reading }))`, keeping the comment at 177-178. Note `show` is used in the `makeStatedRun` callback (173-175) before its declaration; it is a `const` arrow referenced lazily, so keep the declaration after `runs` as today (TDZ is safe only because the callback runs later).

### `DiagnosticsFeed.ts` / `TimelineFeed.ts` / `GatesFeed.ts` prologue adoption (D-17, commit 3)

Current rule literals to delete the `closed`, `held`, `hold` keys from: Timeline 190-205, Diagnostics 208-226, Gates 249-272. Excerpt of the three-fact target (Diagnostics), from D-17:

```ts
const { configure, held } = makeConfigure(runs, { initial: undefined, complete, same: sameFieldsOrAbsent }, steps)
```
with `complete` annotated `(next: DiagnosticsOptions | undefined): Required<DiagnosticsOptions> | undefined` (existing body at 211-212). `restart` (228-230) reads `held()` once into a local before testing it. Timeline: `plan` (176-180) reads `inputs.held().source`; steps keep `callAll([() => timeline.resize(inputs.held().capacity), restart], "More than one step of the timeline feed's configure threw.")` (the comment at 186-189 about nested configure stays true). Gates: keep the failed-watch comment and `same: (a, b) => sameFields(a, b) && watchFailure === undefined` (254-255); `registryNow` starts `undefined`; `readAsked` (172) and `cadence` (232, 236) read `inputs.held()`; steps keep order watch, then `readAsked()`+`cadence()`, then `publish(readRegistry(), asked)` (260-271). Pass the run whole: `reads` (timeline), `runs` (diagnostics, gates).

### `GatesFeed.ts` publish (D-25, commit 4)

Replace 191-195 with `const publish = makePairWriter(store, "registry", "asked", snapshotOf)`; `snapshotOf` is at line 111 (`(registry, asked) => ({ registry, asked })`), already the right `build`.

### `GatesFeed.ts` failure memo (D-28/D-29, commit 5)

Current two hand memos to fold (`readRegistry` 148-169, `readAsked` 171-189). Pieces that stay: `stated` (99-106, yields `{reason, key}` with `UNREADABLE_KEY` fallback), `UNWATCHED`/`UNHANDED` (108-109), the kept-`Read`-reference rules (`previous.instances === instances`, `Equal.equals(previous.questions, questions)`). Pieces that move into the memo: the `previousKey`/`key = undefined`/`key = failure.key` dance and `$is("Failed")(previous) && previousKey === failure.key ? previous : Failed({reason})`. D-28 gives the module-scope `makeFailureMemo<R>` verbatim; build instances in the feed body with explicit type args (`RegistryRead.$is("Failed")` is typed over `unknown`). New import: `import * as Result from "effect/Result"` (house rule: submodule namespace import; `Result.isSuccess/.success/.failure`, per AGENTS.md §6 `Effect.result`+`Result.isSuccess` is the house idiom). Delete `registryKey`/`askedKey` (130-131).

### `ConfigurePrologue.test.ts` (rewrite, D-20)

**Analog for imports/helpers:** itself (lines 8-12): `import { assert, describe, it } from "@effect/vitest"`, `import { thrownBy } from "../helpers.ts"`, `.ts` extensions. Drop the `log: Array<string>` recording rule (lines ~28-55); count calls instead of ordering. Keep titles `CP1`..`CP8` as ids in titles (existing ids are history). `thrownBy` pattern from `ExternalStore.callAll.test.ts` 17-30:

```ts
const outcome = thrownBy(() => callAll([...], message));
assert.isTrue(outcome.threw);
assert.strictEqual(outcome.thrown, only);
```

### `ConfigurePrologue.tst.ts` (new type pins, D-21)

**Analog:** `ConfigureInputs.tst.ts` (golden `toBe` on record types, lines 13-50) and `ExternalStore.tst.ts` (header explains the `@ts-expect-error` checked-twice convention; each refused call held in a `const` so no floating Effect; accepted twin beside each negative). Imports: `import { expect, test } from "tstyche"`, `import type … from "../../src/model/ConfigurePrologue.ts"`. Golden form: `expect<Required<X>>().type.toBe<Record>()`. Do not write `not.toBeCallableWith` (AGENTS.md §6 `NOT_CALLABLE_PIN_BUDGET`).

### `ExternalStore.pairWriter.test.ts` (new, rows PW1…)

**Analog:** `ExternalStore.callAll.test.ts` — file docblock stating the rule pinned, then `describe("callAll", …)` with plain `it`, `thrownBy`, and a heard-array pattern (lines 17-40). Build a store with `makeExternalStore`, count `subscribe` notifications as `GatesFeed.test.ts` `listen` does (lines 28-34: `const seen = { calls: 0 }; feed.subscribe(() => { seen.calls += 1; })`).

### `ConfigureHeld.characterisation.test.ts` and `GatesFeed.failures.test.ts` (new; copy fixtures, do NOT edit the net)

**Analog:** `GatesFeed.test.ts`. Reuse by copy (the net is unedited, so no shared-helper edits): imports at lines 10-31 (`gatesFeedOf` from `../builtFeeds.ts`, `makeGateRegistryDouble` from `../gateRegistryDouble.ts`, `guard, readPolicy, settleTurns, thrownBy, tick` from `../helpers.ts`), `listen` (28-34), `registryFailure`/`askedFailure` (45-58), `counting` thunk (60+). Shared test helper files exist and are importable: `test/builtFeeds.ts`, `test/gateRegistryDouble.ts`, `test/helpers.ts`. Timeline nested-configure rows: copy how `TimelineFeed.test.ts` TF21 (line 464) and TF37 (line 814) arrange a firing notification. Diagnostics: `DiagnosticsFeed.test.ts`/`.superseded.test.ts` fixtures. After-close row: `StatedRun.characterisation.test.ts` SC12. Titles name properties, no D-/plan ids (D-04). Failures table is the test's own literal list over two sources x four cases (D-30).

### Phase tooling (copy from Phase 94, with its review lessons)

**`95-check.mjs`** copy `94-check.mjs` structure. Anchors to reuse (line numbers in `94-check.mjs`):
- Constants block 61-184: `SELF`, `D`, `BRANCH`, `ANCHOR`, `TRAILER`, `PLAN_SUBJECT = /^[a-z]+[(]94-[0-9]{2}[)]!?: /` (change to 95), `NEVER_STAGED` (112), `STRAY_EXPLAINED` (160), `PHASE_COMMITS = tableOf(maybe(PLAN_ONE))` (349; table lives in `95-01-PLAN.md`). Bump `RESERVED_IDS` (1183) to ARCH-142, ADR-QD-208, CCR-QD-487, BEH-QD-811..815, INV-QD-435/436; `API_FIGURE` stays "943"; `MADGE_BASE` becomes 244 (94 had 246).
- **Fence-aware evidence (commit f10e13ae, WR-03):** `parseEvidence` / `judgeEvidence` at 845-890. Lines inside a ``` fence are never headings or results; a result is only a line of its own `- result: passed, not evidence` at/below first `## Plan NN`; `fenceSafe` (827) escapes fences in recorded text. Copy these verbatim from the start so a recorded run never poisons the evidence file. A D-24 measurement block must satisfy no seen-failing token.
- **Stray rule (6c3bd6fd/79bd974c, WR-04, IN-03):** `judgeStrayCommits` (410-430) and `judgeStrayAll` (1863). D-41 changes it: a review-fix commit named in `95-REVIEW-DISPOSITION.md`'s table needs no checker edit, while a commit touching a judge/ledger (`95-*.mjs`, `95-ROWS.md`, `95-RED-EVIDENCE.md`, `95-COMMITS.md`, mutation/coverage records) must be a table commit or a `STRAY_EXPLAINED` entry with exactly its paths. Keep the "explanation with no commit / shared by two commits" check (413-418).
- `circular --record … --clone` (CIRCULAR_LINE at 917, `- circular: <subject> <sha> none|cycles; <n> files`), `rows` (title scan with `TITLE_CALL` at 678), `seen-failing`/`variant` (`KINDS` at 1068), `foreign-held` (1371, the template for `base-pins-held`: files byte-identical from birth commit), `LINKED` node_modules link list (988) for scratch clones, `QD94_MAIN_TREE` env idea (1025 -> `QD95_MAIN_TREE`), `--self-test` (~2800 on; every kept mode seen failing once).
- New modes with no Phase 94 analog (write fresh in the same style): `net-held`, `shape`, `comments`, `proof`.

**`95-earlier-checks.mjs`** copy `94-earlier-checks.mjs` (header comment 1-40 explains copy-to-scratch, `COPIED`, branch rewrite, `computed` rows). Extend to Phase 94 as D-42 says, and add two `computed` rows keyed on exact commit subjects: `87-check.mjs prologue-shape` and `92-check.mjs gatesfeed-body-held` (92's script: `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-check.mjs`, which this phase's prologue commit turns red). `87-check.mjs` lives under `.planning/milestones/v1.11-phases/QD-87-one-scoped-run-that-states-its-stop/` (read only; milestone paths are never staged).

**`95-mutation.mjs`** copy `94-mutation.mjs`: `EXACT` (66), `RENAMED` (72, leave `{}`), `CROSS_CHECK` (81), `CLOSE_CLEAN` (93), `EQUIVALENT` (102), `EXAMINED` (109), `STATIC_PROVEN` (123). One group only: `pnpm exec stryker run stryker.devtools.mjs --mutate <the five files>` (D-34). Phase 92's `92-mutation.mjs` is the sibling that last drove the devtools config.

**Ledgers.** `95-ROWS.md` follows `94-ROWS.md`: intro defining fates (`open|kept|retargeted|renamed → |moved → file :: title|deleted — reason`), per-file section `## packages/devtools/test/model/<file>`, lines `- <base title> — <fate>`, a `### added` subsection for new titles, and a phase-base cross-check paragraph (vitest count vs inventory; the two files are `ConfigurePrologue.test.ts` and `ExternalStore.tst.ts`). `95-RED-EVIDENCE.md` follows `94-RED-EVIDENCE.md`: `## Plan NN` headings, `### <token>: <what>` blocks, `- result: seen failing`, failing text inside a fence. `95-REVIEW-DISPOSITION.md` follows `94-REVIEW-DISPOSITION.md` (YAML front matter: `phase`, `review`, `findings: [{id, iteration, severity, disposition, title}]`).

## Shared Patterns

### Imports (AGENTS.md §1)
`import * as Effect from "effect/Effect"` style, relative imports with `.ts`, `import type` for types; devtools tests import from `../../src/model/X.ts` or `../../src/index.ts`, helpers from `../helpers.ts`. Within `src/model` the prologue imports nothing.

### Package-private, never in a barrel
`sameFields`, `callAll`, `makeConfigure`, `makePairWriter` are exported from their module only. `packages/devtools/src/index.ts` and `src/react/index.ts` stay byte-identical (D-37); api-surface stays 943.

### Closure-local cells, no module state
Cells are `let` inside a function (`makeExternalStore` `current`, `makeDerivedStore` `held`). `MODULE_STATE_BUDGET` stays at `DeveloperSignals.ts` 1: `makeFailureMemo`'s `let key` is inside the function.

### Forbidden on added lines (AGENTS.md §6)
No `as`/`!`/`any`/`switch`/`Effect.fnUntraced`/`async`/`console`/`Date.now`/`Record<string, unknown>`; use `Match` or tables, not `switch`. `95-check.mjs scan-forbidden` enforces on added lines.

### Test conventions (AGENTS.md §10, house)
`@effect/vitest` `it`/`it.effect`; type tests via `tstyche` with `@ts-expect-error` beside accepted twins; run from repo root `pnpm exec vitest run --project devtools < /dev/null`; table-driven titles listed as written in the ROWS ledger.

### Commit hygiene
Stage by name only; every commit ends with exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer (D-04, per the phase plan, not this reminder's model name); no D-/CPRO-/WX-/`QD-95`/"Phase 95" in shipped source or titles; spec records use the D-06 note shapes.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `95-check.mjs` modes `net-held`, `shape`, `comments`, `proof`, `stryker` | tooling | No Phase 94 mode judges "every test file but two byte-identical" or "no `let held`/`hold`/`closed:` in three named feeds"; model them on `foreign-held` (1371) and `unchanged` of `94-check.mjs` |
| `makeFailureMemo` | utility | No existing keyed-failure memo helper in `src/model`; the two hand-written memos in `GatesFeed.ts` 148-189 are the only source (D-28 gives the exact code). `effect/Result` is used elsewhere in the repo (per AGENTS.md §6) but check `effect/Result` import form in a sibling `src` file before writing it |

## Metadata

**Analog search scope:** `packages/devtools/src/model`, `packages/devtools/test/model`, `packages/devtools/test/{helpers,builtFeeds,gateRegistryDouble}.ts`, `.planning/phases/QD-92-*` and `QD-94-*`, `stryker.devtools.mjs`.
**Files scanned:** about 25 read in part. The scratch `proto.diff` (412 lines) was not read; D-15 to D-29 in CONTEXT carry its shape.
**Not checked:** `.changeset/audit-cycle-dodge-files-folded.md` existence (named from 94's constants, may already be consumed); exact `Result` import usage elsewhere; `94-check.mjs` mode lines beyond those quoted.
