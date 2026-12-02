# Phase 109: The gates feed alone owns "what has been asked" - Pattern Map

**Mapped:** 2026-12-01
**Files analyzed:** ~30 (5 src, ~14 tests, ~8 spec/records, changeset, upgrade guide, RED evidence)
**Analogs found:** all have one; this phase is mostly deletion, so most "analogs" are the file's own current code or Phase 92 / 205 records.
All paths below are git-tracked. Line numbers read at HEAD on `arch-wave-18` (`packages/devtools/...` unless absolute).

## File Classification

| File | Role | Data flow | Analog | Match |
|------|------|-----------|--------|-------|
| `src/model/GatesFeed.ts` | store/feed | event-driven + timed poll | itself (`readAsked`/`cadence`/configure) | exact |
| `src/model/Gates.ts` | model (pure join) | transform | itself (`fromRegistry` for the delete-only shape) | exact |
| `src/model/DockModel.ts` | model wiring | derived stores | itself (`feedInputsOf`, services store key) | exact |
| `src/react/QuestionsPanel.tsx` | component | request-response render | itself (`questionsBlock` Match) | exact |
| `src/index.ts` | barrel | n/a | line 53 `export { makeGatesFeed }` group | exact |
| `test/model/GatesFeed.test.ts` (+ `.failures`, `.reentry`) | test | TestClock cadence | T5 (lines 245-266) | exact |
| `test/model/DockModel.test.ts` | test | store-row tables | `questionsMovers`/`questionsQuiet` (~1449, ~1775), M32 b (1213), J4 (1585) | exact |
| `test/model/Gates.test.ts`, `Gates.join.mutation.test.ts`, `Gates.join.characterisation.test.ts` | test | transform | themselves | exact |
| `test/react/{Lens.adapter,Lens.questions.characterisation,ConfigureFirstRender.characterisation,QuestionsPanel.feed.characterisation}.test.tsx`, helpers | test | render | themselves | exact |
| `test/surface.test.ts`, `test/surface.tst.ts` | test | surface pin | line 21 `"DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS"` | exact |
| `spec/decisions/222-...md` + `index.yaml` | ADR | n/a | `spec/decisions/221-a-port-request-key-walks-under-a-budget.md` (newest); `205-...` | exact |
| `.changeset/<name>.md` | release note | n/a | `.changeset/devtools-questions-is-a-dock-input.md` | exact |
| `apps/website/.../upgrading.md` | docs | n/a | `## 0.13: the questions are a dock input, beside the gates` (line 914) | exact |
| `109-RED-EVIDENCE.md` | evidence | n/a | `.planning/milestones/v1.12-phases/QD-92-.../92-RED-EVIDENCE.md` | exact |

## Blast radius (`joinSourcesOf`, `JoinSources`, `Unsampled`, `isUnsampled`, interval)

src (delete/edit):
- `Gates.ts`: 319-325 (doc + `Unsampled: {}`), 341-373 (`JoinSources`, `joinSourcesOf`), 379 `QUESTIONS_UNSAMPLED`, 428-436 `fromAsked`, 445-464 `joinQuestions`.
- `DockModel.ts`: 46 import `isUnsampled` (KEEP, services/hydration still use it at 281), 62 import `joinSourcesOf` (drop), 211 `intervalMillis: inputs.diagnostics?.intervalMillis`, 349-352 store key.
- `QuestionsPanel.tsx:179` `Unsampled: () => () => null,` (drop).
- `GatesFeed.ts`: 32 import `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS` (drop), 47 doc, 267 use.
- `Diagnostics.ts:175,205,250` own constant; `index.ts:28` exports it (unchanged).
- NOT touched (different "unsampled"): `DiagnosticsFeed.ts:99 isUnsampled`, `StoppedBox.tsx:80,99`, `StopNotices.characterisation.test.tsx:64,79`, `DiagnosticsFeed.test.ts:26,510-516`.

tests:
- `test/surface.tst.ts:179` `export { joinSourcesOf } from "../src/index.ts";` and `:182` `export type { JoinSources }` — these are NOT in the barrel per CONTEXT; verify whether they are in a comment/expected-fail block before touching (likely an "absent" pin; do not delete blindly).
- `test/model/Gates.test.ts`: 19, 28 imports; 278-284 `sourcesWith` helper (`pollUnsampled`); 318-320 title "no questions is Unsampled while the poll has not sampled, and Absent once it has" (rewrite: Absent); 399-401 `failedUnsampled`.
- `test/model/DockModel.test.ts`: 1213 "M32 b ... Unsampled" (asserts `"Unsampled"` at 1218); 1585 J4 (asserts `"Unsampled"`); ~1449/~1775 `questionsMovers` "the unsampled flag"; ~1579/1592 J4/J5.
- `test/model/Gates.join.characterisation.test.ts`: 17 import, 55 `pollUnsampled` field, 100, 110 adapter (`joinQuestions(joinSourcesOf({registry, asked}, cell.supplied, cell.pollUnsampled))`), and `questions: "Unsampled"` expected at 145,169,193,244,268,292,343,367,391,442,466,490 (= the 12 cells of D-17).
- `test/model/Gates.join.mutation.test.ts`: whole file (2, 7, 14-22) pins `joinSourcesOf(...).unsampled` -> delete or replace with a precedence pin through the feed.
- `test/react/Lens.adapter.test.tsx:19,51`; `Lens.questions.characterisation.test.tsx:18,46`: both `joinSourcesOf({ registry: RegistryRead.Read({ instances }), asked: AskedRead.Unhanded() }, [], false)` -> `joinQuestions({ registry: ..., asked: AskedRead.Unhanded() })` (supplied `[]` gave Empty; with feed alone `Unhanded` gives Absent, so check what the assertion needs: lens reads `instances`/`gates` only; if it reads `questions`, hand a feed with `AskedRead.Read({ questions: [] })`).
- `test/react/ConfigureFirstRender.characterisation.test.tsx:28,99,129-130` (`isUnsampled` import stays for the `unsampled=` log field; only `questions=Unsampled` -> `questions=Absent`).
- `DiagnosticsScreens.test.tsx`, `questionsPanelInput.ts`, `questionsProp.ts`, `GatesFeed*.test.ts`: no hit of the grep tokens; they only need touching if they configure `diagnostics.intervalMillis` to pace the thunk (grep `intervalMillis` there during planning).

spec (hits): `spec/invariants.md` 4369-4373, 4564-4569, 5220, 5417-5429; `spec/behaviors/28-devtools-screens.md` 2060, 2081, 2122, 3871, 4266, 4674-4685, 4733-4735; `spec/traceability.md` 145-146 (BEH-QD-798/799), 439-440 (INV-QD-429/430), 653 (ADR-QD-205); decisions 162, 168, 169, 173, 185, 198, 205; `spec/README.md`.

## Pattern Assignments

### `src/model/GatesFeed.ts` (feed, event-driven + cadence)

**Inputs + normaliser to extend** (lines 43-62):
```typescript
export interface GatesFeedInputs {
  readonly gates?: GateRegistryLike | undefined;
  readonly questions?: (() => ReadonlyArray<AskedQuestionLike>) | undefined;
  /** The thunk's cadence. Defaults to `DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS`. */
  readonly intervalMillis?: number | undefined;
}
export const completeGatesInputs = (inputs: GatesFeedInputs): Required<GatesFeedInputs> => ({
  gates: inputs.gates,
  questions: inputs.questions,
  intervalMillis: inputs.intervalMillis,
});
```
Add `supplied?: ReadonlyArray<AskedQuestionLike> | undefined` and `supplied: inputs.supplied`; replace line-32 import with a local `export const DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000;` (doc style: one-line summary, why after; copy the shape of `Diagnostics.ts:175`).

**Asked read to give precedence** (`askedOutcome`, 186-199): add the supplied branch FIRST, reusing the existing equality memo:
```typescript
const askedOutcome = (previous: AskedRead): Result.Result<AskedRead, Stated> => {
  const thunk = inputs.held().questions;
  if (thunk === undefined) return Result.succeed(UNHANDED);
  try {
    const questions = thunk();
    return Result.succeed(
      AskedRead.$is("Read")(previous) && Equal.equals(previous.questions, questions)
        ? previous : AskedRead.Read({ questions }));
  } catch (thrown) { return Result.fail(stated(thrown)); }
};
```
Plan: `const { supplied, questions: thunk } = inputs.held(); const source = supplied ?? thunk?.()` is NOT enough (must not call thunk when supplied) — branch: `if (supplied !== undefined) return Result.succeed(<same Read/Equal reuse over supplied>)`; factor the `Read`-reuse into a local `readOf(previous, questions)` used by both. Passes through `askedFailures` (makeFailureMemo, 125-137) unchanged.

**Cadence** (262-276): stop condition becomes `if (now.supplied !== undefined || now.questions === undefined) { runs.stop(); return; }`; `now.intervalMillis ?? DEFAULT_QUESTIONS_INTERVAL_MILLIS`. Existing body:
```typescript
runs.fork(runs.begin(), Effect.sleep(interval).pipe(
  Effect.andThen(Effect.repeat(Effect.sync(tick), Schedule.spaced(interval))), Effect.asVoid));
```
**Configure trigger** (278-300): the re-read condition `wanted.questions !== before.questions || wanted.intervalMillis !== before.intervalMillis` gains `|| wanted.supplied !== before.supplied`. A configure that removes `supplied` re-reads the thunk in the same step (this branch) and restarts the cadence. `makeConfigure(..., { initial: completeGatesInputs({}), complete, same: sameFields... })` compares `supplied` by identity automatically once listed. A DockModel host that passes a fresh `[]` each render will reconfigure each render: the dock maps `held.reading?.questions`, which is merge-stable (`mergeReading` keeps references), same as today's join key.

### `src/model/Gates.ts` (pure join)

**Target shapes** (delete 341-373 and `QUESTIONS_UNSAMPLED`; keep `NO_INSTANCES`, `QUESTIONS_ABSENT`, `QUESTIONS_EMPTY`, `rowsView`). `fromAsked` after the change, same module-scope matcher idiom as `fromRegistry` (409-421):
```typescript
const fromAsked: (read: AskedRead) => (rowOf: RowOf) => QuestionsView = Match.type<AskedRead>().pipe(
  Match.tagsExhaustive({
    Unhanded: () => () => QUESTIONS_ABSENT,
    Read: ({ questions }) => (rowOf) => rowsView(questions, rowOf),
    Failed: ({ reason }) => () => QuestionsView.Failed({ reason }),
  }));
export const joinQuestions = (feed: GatesSnapshot): QuestionsSnapshot => {
  const registry = fromRegistry(feed.registry);
  const rowOf: RowOf = (question) => ({ question, asking: registry.askingOf(question) });
  return { gates: registry.gates, questions: fromAsked(feed.asked)(rowOf), instances: registry.instances };
};
```
(Or direct `(read, rowOf)` per CONTEXT discretion; either keeps AGENTS.md section 5a.) Drop `Unsampled: {}` from the `QuestionsView` TaggedEnum and rewrite its doc: `Absent` = "no question source handed: neither a thunk nor a supplied list" (D-10). Gate: `joinSourcesOf`'s own comment says it kept `Gates.ts` free of `DiagnosticsFeed.ts` (cycle) — that reason disappears.

### `src/model/DockModel.ts`

**feedInputsOf** (204-212) to become:
```typescript
gates: { gates: inputs.gates, questions: inputs.questions,
         supplied: inputs.reading?.questions, intervalMillis: inputs.questionsIntervalMillis },
```
Add `questionsIntervalMillis` to `DockModelInputs` (after `questions`, doc: the thunk's cadence, defaults to `DEFAULT_QUESTIONS_INTERVAL_MILLIS`) and to `completeDockInputs` (177-186, `Required<DockModelInputs>` forces it). Fix docs at ~132-139 ("on the diagnostics cadence") and `feedInputsOf`'s "The poll's interval is one setting" paragraph (the ADR-QD-192 crossing). Note `reading.questions` already is the field the join read (`held.reading?.questions`); note `held.reading` is read from `held` (the dock's own `held`), so after the move it reaches the feed only via `configure`, which already runs at step "gatesFeed.configure(feedInputsOf(held).gates)".

**Questions store** (341-355) to become:
```typescript
const questions = yield* makeDerivedStore({
  parents: [gatesFeed],
  key: () => gatesFeed.getSnapshot(),
  compute: joinQuestions,
});
```
Keep `shownInputOf`/`isUnsampled` (273-282) for services (key at ~357) and hydration. Rewrite the 337-338 comment ("pure over the feed's snapshot, the supplied questions and the poll's status") and the configure comment at ~391-393 ("whose publish joins through them") per D-11. Analog for single-parent key store: the `services` store just below (`parents: [shownReading]`, `key: (): ServicesInput => ...`).

### `src/react/QuestionsPanel.tsx`
Delete only line 179 `Unsampled: () => () => null,` from the `Match.tagsExhaustive` in `questionsBlock` (175-186); the compiler then enforces exhaustiveness. `Absent` copy (`qadi-questions-absent`, "No atom set was handed to the dock...") unchanged.

### `src/index.ts`
Line 53-54 today:
```typescript
export { makeGatesFeed } from "./model/GatesFeed.ts";
export type { GatesFeed, GatesFeedInputs } from "./model/GatesFeed.ts";
```
Becomes `export { DEFAULT_QUESTIONS_INTERVAL_MILLIS, makeGatesFeed } from ...` (one value group, names in ASCII order; upper-case first). Plus: `test/surface.test.ts` value list (line 21 neighbour pattern `"DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS",`), and a `spec/overview.md` row (gate 13, `node scripts/check-api-surface.mjs`). `surface.tst.ts` is for types only (no new type name); `supplied` and `questionsIntervalMillis` are fields.

### Tests

**Feed cadence analog** (`test/model/GatesFeed.test.ts` T5, 245-266): uses `gatesFeedOf({ questions: quick.thunk, intervalMillis: 500 })`, `counting(() => [])` -> `{ thunk, seen.calls }`, `yield* settleTurns`, `TestClock.adjust("499 millis")`. New precedence test copies it: hand `{ questions: slow.thunk, supplied: [q] }`; assert `calls === 0` after build and after `TestClock.adjust("2000 millis")` + `settleTurns`; then `configure` without `supplied` and assert one read in that configure (`calls === 1`) and a tick one interval later. Also T6 (`Read` reference reuse for equal arrays) is the analog for "equal supplied list keeps the Read reference". Ordering pin (handed thunk read before publish): analog is `GatesFeed.reentry.test.ts`.

**RED base tests (D-15)**: put in `DockModel.test.ts` (or a new `DockModel.questions-poll.test.ts`), copying M32 b (line 1213) and J4 (~1585) construction: a thunk handed, diagnostics layer never builds -> assert `model.questions.getSnapshot().questions._tag === "Rows"` (base: `"Unsampled"`). Feed-level `supplied` test is a type-level RED on base (no such field): record the `tsc`/tstyche failing text.

**questionsMovers/questionsQuiet tables (D-16)**: remove the "unsampled flag" mover; add quiet row "the poll's status" (`Starting -> Live`, `Starting -> Stopped`) asserting reference-identical `getSnapshot()`; show it failing once against a scratch variant that keeps `parents: [gatesFeed, shownReading]`.

**Join characterisation (D-17/D-18)**: two commits. Commit 1: change the 12 `questions: "Unsampled"` expectations (lines listed above) to their sampled twins' literals (cells with nothing supplied: `Unhanded` -> `Absent`, `Read` -> Rows/Empty); a check shows the unsampled half equals the sampled half. Commit 2: drop `pollUnsampled` from the cell type (line 55) and line 100's axis, 96 -> 48 cells; the adapter (line 110) becomes: configure a `makeGatesFeed` with `{ gates: registryDouble, questions: thunk, supplied }`, read `getSnapshot()` once, `joinQuestions(snapshot)`. Use `makeGateRegistryDouble` from `test/gateRegistryDouble.ts` (tracked). Expected values stay literals.

### Records

**ADR-QD-222**: copy format from `spec/decisions/221-a-port-request-key-walks-under-a-budget.md` (Document Control table with `Document ID | QADI-ADR-222`, `Revision`, `Effective Date | 2026-12-01`, `Status | Accepted — amends ADR-QD-169, ADR-QD-205, ADR-QD-198, ADR-QD-192`, `Change History | 1.0 (2026-12-01): accepted (CCR-QD-502)`; sections Context / Decision / Consequences / Related). Index entry shape (`spec/decisions/index.yaml` tail):
```yaml
  - id: "ADR-QD-222"
    file: "222-the-gates-feed-alone-owns-what-has-been-asked.md"
    title: "The gates feed alone owns what has been asked"
    status: "Accepted — amends ADR-QD-169, ADR-QD-205, ADR-QD-198 and ADR-QD-192"
```
Amendment notes on 169/192/198/205: analog is ADR-QD-169's Change History `1.5 (2026-11-28): a dated note: ...` plus its Status suffix `amended 2026-11-28 (ADR-QD-208, CCR-QD-487)`. Mechanical revision bump: `node scripts/spec-revise.mjs spec/decisions/169-....md "<what changed>" --date 2026-12-01` (then `node scripts/spec-revise.mjs --check`, also run by `pnpm spec:verify`). Do the same for `spec/invariants.md`, `spec/behaviors/28-devtools-screens.md`, `spec/traceability.md`, `spec/overview.md`. BEH-QD-798/799 and INV-QD-429/430 (traceability 145-146, 439-440) are the "poll flag matters only with nothing supplied" rules this phase supersedes: restate in place (D-21), do not leave them describing `Unsampled`. Use only reserved ids (BEH-QD-848..852, INV-QD-451..452, CCR-QD-502); never `next-id.mjs`.

**Changeset**: copy `.changeset/devtools-questions-is-a-dock-input.md`: frontmatter `"@qadi/devtools": minor`, body starting `**Breaking.**`, closing line "See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`."

**Upgrade guide**: add `## 0.13: the questions have their own cadence, and a stopped poll no longer hides them` next to `## 0.13: the questions are a dock input, beside the gates` (line 914) / `## 0.13: Diagnostics has no questions field` (928); keep the heading-anchor style used by the existing links (line 12).

**RED evidence**: copy `92-RED-EVIDENCE.md` structure: title "Phase 109 red evidence", intro stating blocks are appended in run order, `## Plan NN` headings, per block `scratch:`, `edit:`, `expected:`, `observed:`, `verdict:`, quoted failing text.

## Shared Patterns

### Circular-dependency verdict
Command: `pnpm circular` (= `madge --circular --extensions ts,tsx packages/*/src`). Prior phases recorded: `"No circular dependency found" (246 files)` in the verification table (92-VERIFICATION.md rows GJOIN-04 and "No cycle"), and madge probes on scratch clones in RED-EVIDENCE with `edit / expected / observed / verdict / madge output`. This phase: `GatesFeed.ts` stops importing `Diagnostics.ts` (record clean), and `DockModel.ts` no longer imports `joinSourcesOf`.

### Gate commands
`pnpm check:pr < /dev/null` (= `node scripts/run-check.mjs --skip-mutation`); vitest `--project devtools` from root; mutation baseline via `stryker.devtools.mjs` over `src/model/**` (Gates, GatesFeed, DockModel in scope; QuestionsPanel is not).

### Style
Namespace `effect/*` imports, `.ts` extensions, `Match.type<...>().pipe(Match.tagsExhaustive(...))` at module scope, no `switch`, no `as`; doc comments lead with a one-line summary, rationale after (AGENTS.md). Do not put plan ids or D-numbers in source or test titles.

## No Analog Found
None. Note: no existing "supplied wins, thunk unread" feed test exists; compose it from T5 + T6 as above.

## Metadata
**Search scope:** `packages/devtools/{src,test}`, `spec/`, `.changeset/`, `apps/website` upgrade guide, `.planning/milestones/v1.12-phases/QD-92*`.
**Pattern extraction date:** 2026-12-01
