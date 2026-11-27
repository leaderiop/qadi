# Phase 92: The gates join reads the feed's closed unions - Context

**Gathered:** 2026-11-27 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-27
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Nothing here is Breaking: `joinQuestions` is not exported,
and `RegistryRead`, `AskedRead` and `GatesSnapshot` keep their names, kinds and shapes.)
**Status:** Ready for planning

<domain>
## Phase Boundary

The dock model's questions store joins two things: the gates feed's snapshot and the questions the host supplied. The
feed already states what it read as two closed unions. The join throws that away. `DockModel.ts` projects each union
into optional fields, and `Gates.ts` re-decides from those fields with a "failed wins" precedence. This phase makes
`joinQuestions` read the feed's unions directly, with two exhaustive module-scope matchers. The projection, the
optional-field `JoinInput` and its precedence are deleted. The state "registry guards and registry failure together"
becomes impossible to write. The rule "unsampled matters only with nothing supplied, and withholds the thunk's read but
not its failure" is stated once. The panel renders the same rows. Only where the join's input is decided moves.

Code read at HEAD `75a98d84` (the v1.12 roadmap commit, on `arch-wave-17` off `main` at `866622ef`). The phase base is
the parent of the first Phase 92 commit.

- **The unions.** `packages/devtools/src/model/GatesFeed.ts` (306 lines). `RegistryRead` at 37-51 (`Unwatched | Read
  { instances } | Failed { reason }`, a type plus a `Data.taggedEnum` value). `AskedRead` at 53-66 (`Unhanded | Read
  { questions } | Failed { reason }`, the same). `GatesSnapshot { registry, asked }` at 68-72. Line 34 imports
  `AskedQuestionLike`, `GateInstanceLike` and `GateRegistryLike` from `./Gates.ts` as types. The feed's body (75-306)
  builds the unions. Phase 95 owns that body.
- **The projection.** `packages/devtools/src/model/DockModel.ts` (481 lines).
  - `registryInput` (264-271) and `askedInput` (273-284) are two `Match.type` projections into optional fields.
  - `interface JoinKey { feed, supplied, unsampled }` (290-294).
  - `joinInputOf` (302-311) does `questions: key.supplied ?? (key.unsampled ? undefined : asked.read)`, spreads the
    registry fields, then `questionsFailed: asked.failed` and `unsampled`.
  - The questions derived store (≈400-412) has key `{ feed: gatesFeed.getSnapshot(), supplied: held.reading?.questions,
    unsampled: supplied === undefined && isUnsampled(status) }` and compute `joinQuestions(joinInputOf(key))`.
  - `isUnsampled` comes from `DiagnosticsFeed.ts:87` (`Off → false, Starting → true, Live → false, Stopped →
    !sampled`). It is imported at `DockModel.ts:47` and also read by `shownInputOf` (336) for the port cards.
- **The join.** `packages/devtools/src/model/Gates.ts` (372 lines).
  - `interface JoinInput` (304-314): `questions`, `gates?`, `failed?` ("when set it wins, and `gates` is ignored"),
    `questionsFailed` and `unsampled`.
  - Module-scope constants (316-322): `NO_INSTANCES`, the `GATES_*` views and the `QUESTIONS_*` views.
  - `questionsViewOf` (325-334): questions read, then `questionsFailed`, then `unsampled`, then absent.
  - `gatesViewOf` (337-344): `failed` first, then absent, empty or listed.
  - `joinQuestions` (358-372) re-checks `input.failed === undefined` twice, once for `instances` and once for each row's
    `asking`.
  - `instancesAsking` (228-235) returns a fresh `[]` when no group matches. So with no registry handed, each row's
    `asking` is `[]` ("asked by nobody"). With a failed registry it is `undefined` ("makes no claim").
- **The barrel.** `packages/devtools/src/index.ts`. Line 51 is `export type { AskedQuestionLike, GateInstanceLike,
  GateRegistryLike } from "./model/Gates.ts";` (Gates has no value group today). Line 52 is `export { AskedRead,
  RegistryRead, makeGatesFeed } from "./model/GatesFeed.ts";`. Line 53 is `export type { GatesFeed, GatesFeedInputs,
  GatesSnapshot } from "./model/GatesFeed.ts";`. `@qadi/devtools` is a named barrel (AGENTS.md §9, `named-barrel` rule).
- **Tests.** `packages/devtools/test/model/Gates.test.ts` has the `joinQuestions` block at 260-410: 19 calls and 21
  references. The "both set" row is at ≈402 (`gates: guards, failed: "no registry", questionsFailed: …`). Its sibling
  failure rows are at ≈349-363 and ≈365-368. `Lens.adapter.test.tsx:44` and `Lens.questions.characterisation.test.tsx:39`
  call `joinQuestions` (two references each). `questionsPanelInput.ts:9` and `DockModel.test.ts:1349` name it only in
  comments.
  - `surface.tst.ts:175-176` pins `joinQuestions` as not exported (`// @ts-expect-error no exported member`).
  - `DockModel.test.ts` has a key-row table pair. `questionsMovers` (≈1400-1460) holds one row per key field, including
    "the supplied questions" and "the unsampled flag". `questionsQuiet` (≈1464) has one row, "the wiring". There is no
    row for "a status flip with supplied questions publishes nothing".
  - The J1-J8 join suite starts at ≈1496. J4 is "a Starting poll withholds the thunk's rows but states its failure" and
    J5 is "a supplied list wins over the thunk, whose failure is then not stated".
- **Madge, measured by the research on scratch copies (`research/SUMMARY.md` "Madge verdicts", re-run in plan 1).**
  - `Gates.ts` importing anything from `GatesFeed.ts`, even `import type`, is a **CYCLE**. Two are reported: `Gates >
    GatesFeed` and `Diagnostics > Gates > GatesFeed`.
  - The three unions declared in `Gates.ts`, with `GatesFeed.ts` importing them, is **clean**.
  - `Gates.ts` calling `isUnsampled` from `DiagnosticsFeed.ts` is a **CYCLE** (`Gates > DiagnosticsFeed > Diagnostics >
    Gates`). This was read, not run (PITFALLS X-2); plan 1 runs it.
- **ADRs.** ADR-QD-162 (`162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md`) and ADR-QD-169
  (`169-the-questions-panels-two-host-inputs-are-one-feed.md`, D6-7). Neither decided the shape of the join's input.
  INV-QD-343, INV-QD-357 and INV-QD-358 describe the join and the feed.
- **Stryker.** `stryker.devtools.mjs` measures `packages/devtools/src/model/**`. `Gates.ts` and `DockModel.ts` have
  scored 1 since v1.8. `GatesFeed.ts` is measured too.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-16 and `_WAVE17-CONTEXT.md`; not re-decided)
- **D-01:** Work only on branch `arch-wave-17`, on the main tree, one phase at a time. No merge, push, tag, release,
  publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A`. Stage paths by name.
  - Never stage `.planning/config.json`, the root `README.md`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/`
    or any `*.iter*.md`. They are the owner's uncommitted work or tool state.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project devtools`.
  - Use `bash -c '…'` or `/usr/bin/grep` in verify commands, because zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-139, ADR-QD-205, CCR-QD-484, BEH-QD-796..800 and INV-QD-429..430.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-484 row ("Unused: …").
  - Pass `--date 2026-11-27`, or the real edit date, to `scripts/spec-revise.mjs`.
  - Make review-round spec fixes in place, within this phase's own unreleased revision, with no second bump.
- **D-03 (WX-06):** Every behaviour or type change is preceded by a test written on the phase base. It is RED there for a
  change and green for preserved behaviour.
  - Every new check is shown failing once. Record the scratch variant and the failing text in `92-RED-EVIDENCE.md`.
  - Every move records its `pnpm circular` verdict.
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04 (the wave's changeset policy):** one `.changeset/*.md` for `@qadi/devtools`, a `patch` reading "No export
  changes." (D-26).
- **D-05:** Every commit ends with exactly one trailer line, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  `gsd-tools query commit` writes no trailer, so amend and check `%(trailers)`. No D-number, plan-local id, requirement
  id or phase number may enter shipped source, a test title or a BDD scenario (WX-07). A title names a property.

### Area 1: The golden and the base tests (plan 1, on the phase base; GJOIN-01)
- **D-06 (golden size: 96 cells).** Decided autonomously. The golden covers the full product of four dimensions:
  - **registry read** (4): `Unwatched`, `Read` with an empty array, `Read` listing guards (at least two guards over two
    questions, so grouping and registry order show), and `Failed`;
  - **asked read** (4): `Unhanded`, `Read []`, `Read` non-empty (at least two questions, one asked by a listed guard and
    one by none), and `Failed`;
  - **supplied questions** (3): absent (`undefined`), `[]`, and non-empty (different from the thunk's, so "supplied
    wins" is visible);
  - **the poll has not sampled** (2): `true` and `false`.

  That is 4 × 4 × 3 × 2 = 96 cells. Rejected: the 36-cell table (3 × 3 × 2 × 2) of FEATURES and ARCHITECTURE. It cannot
  tell a `Read` that is empty from one that lists guards (`Empty` against `Listed`, and `instances` identity), nor
  supplied `[]` from absent (`Empty` against the thunk's view). Those are exactly the cells where the rewrite could go
  wrong silently.
- **D-07 (the fourth dimension is the poll's raw flag; the golden pins the composition).** Each cell takes the poll's
  own "not sampled" flag, not the folded one. The golden calls the composition the dock model performs:
  - **On the base**, the cell's call goes through one adapter function in the test. It is a line-for-line copy of
    `DockModel.ts`'s key reduction (`supplied === undefined && pollUnsampled`) and of `joinInputOf` (302-311), citing
    those lines. Then it calls `joinQuestions`.
  - **After the change**, the adapter calls D-16's fold and then `joinQuestions`. That is the exact path the dock model
    takes.

  So the golden pins the reduction and the precedence together. Its 24 "supplied + not sampled" cells pin that a supplied
  list makes the flag moot. The adapter is the only part of the file allowed to change. The expected table is held byte
  for byte from its birth commit to the close (D-27 `golden-held`).

  The base copy of `joinInputOf` is a characterisation risk. It could pin a replica that differs from the real code.
  Three things close that risk:
  - the J1-J8 suite and the key-row tables drive the real dock model on the base and after;
  - D-10's row drives it too;
  - after the change, the dock model calls exactly what the golden calls.
- **D-08 (literal expected values, never an oracle).** Each cell's expected value is written out as a literal. A
  re-derivation of the rule would be an oracle that mirrors the code. One serializer in the test turns a
  `QuestionsSnapshot` into a compact record. It reports what it sees and decides nothing. The record holds:
  - `gates`: the view's tag, plus the reason when `Failed`;
  - `questions`: the view's tag, plus the reason when `Failed`;
  - the row count;
  - for each row: that `row.question` is the input question by identity (`toBe`), and its `asking`, written as
    `undefined` or as the list of guard ids in order;
  - `instances`: `"registry"` when it is `toBe` the `Read` array. Otherwise `"none"`, which is asserted `toBe` one shared
    constant across every `Unwatched` and `Failed` cell, and equal to `[]`.

  The cell id is the four coordinates, so a failure names the cell.
- **D-09 (its own file).** The golden lives in `packages/devtools/test/model/Gates.join.characterisation.test.ts`. That
  follows the `Lens.questions.characterisation.test.tsx` and `DiagnosticsFeed.superseded.test.ts` naming. A separate
  file lets the phase script hold the table byte for byte while `Gates.test.ts` is rewritten. Its titles name
  properties, for example "every combination of the two reads, the supplied questions and the poll's flag decides the
  same two views and rows".
- **D-10 (the status-flip row, GJOIN-01's second test; PITFALLS 92-B).** Add a new `questionsQuiet` row to
  `DockModel.test.ts`: "the poll's status while questions are supplied".
  - Configure supplied questions (`reading: { questions: [...] }`) and a diagnostics layer that takes a second, so the
    poll goes `Starting → Live`.
  - Assert that the questions store is heard 0 times, and that `getSnapshot()` returns the same reference before and
    after the flip.
  - It must be green on the base.
  - Show it failing once on a scratch variant whose key carries the raw `isUnsampled(status)` without the `supplied ===
    undefined` fold. Record that in `92-RED-EVIDENCE.md`.
  - The existing `questionsMovers` row "the unsampled flag" must keep moving the store when nothing is supplied.
- **D-11 (madge before any move).** Plan 1 runs three probes on a scratch copy, never on the tree, and records each
  verdict with its madge output in `92-RED-EVIDENCE.md`:
  - (a) move the three unions into `Gates.ts` and import them in `GatesFeed.ts`. Expected clean.
  - (b) import `GatesSnapshot` from `GatesFeed.ts` into `Gates.ts` as `import type`. Expected CYCLE.
  - (c) import `isUnsampled` from `DiagnosticsFeed.ts` into `Gates.ts`. Expected CYCLE. This converts PITFALLS X-2 from
    read to run.

  If (a) is not clean, stop and re-open D-13 in the RED evidence before writing code.
- **D-12 (baselines first).** Plan 1 also does two things:
  - Take `92-mutation-base.json` and `92-coverage-base.json` (D-28, D-29).
  - Commit the phase script with its self-test (D-27).

  Then it commits the golden and the D-10 row, green on the base.

### Area 2: The unions' home, the join's input and the fold (plan 2; GJOIN-02, GJOIN-04)
- **D-13 (home: the unions move into `Gates.ts`).** Decided autonomously.
  - What moves: `RegistryRead` (type plus `Data.taggedEnum` value), `AskedRead` (the same) and `GatesSnapshot`, verbatim
    from `GatesFeed.ts` to `Gates.ts`, with their doc comments.
  - `GatesFeed.ts` changes only its head. Its `./Gates.ts` import gains `AskedRead` and `RegistryRead` as values, since
    the feed constructs them, and `GatesSnapshot` as a type. The three declarations are deleted.
  - No re-export is left in `GatesFeed.ts`.
  - Everything below the head is byte-identical to the base, because Phase 95 owns the body (D-27 `gatesfeed-body-held`).
  - The new layering: `Gates.ts` is the vocabulary and the pure join. `GatesFeed.ts` is the effectful producer and imports
    the vocabulary, which is the direction the `…Like` types already go.

  Rejected:
  - (b) A new join module that imports both. It exists only to dodge a cycle, which is the shape Phase 94 folds away, and
    it would be a file with no Stryker base.
  - (c) `Gates.ts` importing from `GatesFeed.ts`. It is a CYCLE even as `import type`.
  - (d) Moving the join into `GatesFeed.ts`. The feed is host code and the join is pure model (ADR-QD-162/169,
    INV-QD-343/357).
- **D-14 (the barrel regroup; gate 13, `named-barrel`).** `packages/devtools/src/index.ts` becomes:
  - `export { AskedRead, RegistryRead } from "./model/Gates.ts";`. This is a new value group, placed before the Gates
    type group.
  - `export type { AskedQuestionLike, GateInstanceLike, GateRegistryLike, GatesSnapshot } from "./model/Gates.ts";`.
    ASCII order: `GateI` < `GateR` < `Gates`.
  - `export { makeGatesFeed } from "./model/GatesFeed.ts";`.
  - `export type { GatesFeed, GatesFeedInputs } from "./model/GatesFeed.ts";`.

  Required checks:
  - The `named-barrel` rule passes.
  - `node scripts/surface-diff.mjs snapshot` at the base and `compare` at the close are clean: the same names with the
    same kinds.
  - `node scripts/check-api-surface.mjs` stays at 943.
  - The `spec/overview.md` `Source` cells of the three names are hand-edited to `model/Gates.ts`. Gate 13 does not check
    them.
- **D-15 (the join's input: a two-member union, so a second impossible state is unwritable).** Decided autonomously.
  - Declare one type in `Gates.ts` as a module export, not in the barrel:
    `{ readonly feed: GatesSnapshot; readonly supplied: ReadonlyArray<AskedQuestionLike>; readonly unsampled: false } |
    { readonly feed: GatesSnapshot; readonly supplied: undefined; readonly unsampled: boolean }`.
  - Every field is required (no `?:`) and comparable by identity. So it is the dock model's derived-store key as it
    stands, and `sameFields` keeps "the same snapshot reference when nothing moved".
  - `DockModel.ts`'s local `JoinKey` interface is deleted. The shape is declared once.
  - The planner names it, but not `JoinInput`, so GJOIN-02's deletion stays checkable. `JoinSources` is suggested.
  - The join reads `supplied` first in both members. `unsampled` is `boolean` in both, so no narrowing is needed.

  Rejected:
  - A flat `{ feed, supplied, unsampled: boolean }`. It can carry supplied questions with `unsampled: true`, a moot state
    the type can refuse for the reason the registry's guards plus failure is refused.
  - A tagged `QuestionsSource` field. A fresh object on every `key()` call makes `sameFields` see a change on every
    parent notification, so the store would recompute and publish each time.
  - A string sentinel mixed into the array field. It is not a closed union.
- **D-16 (the fold: one function in `Gates.ts`, taking a boolean).** Decided autonomously.
  - One module export in `Gates.ts`, not in the barrel, takes `(feed: GatesSnapshot, supplied, pollUnsampled: boolean)`
    and returns D-15's input. Its whole rule: the poll's lack of a sample matters only with nothing supplied.
  - It takes a boolean, never a `DiagnosticsStatus`. So `Gates.ts` imports nothing from `DiagnosticsFeed.ts`, which would
    be the CYCLE of D-11 (c).
  - The dock model's key becomes one call: the fold over `gatesFeed.getSnapshot()`, `held.reading?.questions` and
    `isUnsampled(shownReading.getSnapshot().status)`. `isUnsampled` stays in `DiagnosticsFeed.ts`. It is the poll's own
    rule, and `shownInputOf` reads it for the port cards.
  - The input type's doc comment states the whole rule once and points at the fold and at D-17's `AskedRead` matcher for
    its two clauses.

  Rejected:
  - Exporting the fold from `DiagnosticsFeed.ts`. The feed would then know the join's rule.
  - Leaving the reduction inline in `DockModel.ts`. That splits the rule's first clause from the join and its type.
  - Moving `isUnsampled`. Out of scope.
- **D-17 (two exhaustive module-scope matchers; no precedence re-checked).** `joinQuestions(sources)` decides
  `RegistryRead` with one hoisted `Match.type<RegistryRead>().pipe(Match.tagsExhaustive(...))` and `AskedRead` with
  another, each built once at module scope (AGENTS.md §5a's preferred shape). The registry matcher's arms decide three
  things:
  - the gates view;
  - `instances`: the registry's own array, or the one shared empty constant for `Unwatched` and `Failed`;
  - how a row's `asking` reads:
    - `Read`: the guards asking that question, through `gateGroups`/`instancesAsking`;
    - `Unwatched`: asked by nobody, the `[]` it is today;
    - `Failed`: `undefined` for every row. "A failed registry lists no guard and makes no claim" is that arm's alone.

  The asked matcher is consulted only when nothing is supplied. Its arms state the rule's second clause:
  - `Read`: `Unsampled` while unsampled, else rows or empty;
  - `Failed`: `Failed` with its reason, whatever unsampled is;
  - `Unhanded`: `Unsampled` while unsampled, else `Absent`.

  The supplied branch gives rows or empty from the supplied list, and supplied `[]` gives `Empty`.
  - Arms that return a closure over the per-call state (unsampled, the row builder) are the hoisted form §5a names. The
    join runs per questions-store recompute, not on the evaluation path.
  - No `input.failed === undefined` check, no optional field, no `switch`, no `as` and no `!` remain.
  - The view constants stay module-scope. The same references come back for the constant views (the golden asserts
    `instances` identity).
- **D-18 (the precedence is preserved exactly; PITFALLS 92-A).** The order:
  1. supplied questions, giving rows or empty;
  2. then the thunk's read, giving rows or empty, and withheld while unsampled;
  3. then the thunk's failure, stated whether or not unsampled;
  4. then unsampled;
  5. then absent.

  The registry's view is independent of the questions' view. A failed questions read leaves the registry's view alone,
  and the reverse also holds. No field is added to the public `Failed` members. The golden and J1-J8 hold all of this.

### Area 3: The tests that change (plan 2, in the commits that change the code; GJOIN-03)
- **D-19 (the impossible row becomes a type pin).** The `Gates.test.ts` "both set" runtime row (≈402) is deleted. It
  becomes a new `packages/devtools/test/model/Gates.tst.ts` with two pin pairs, each a negative with a positive twin of
  the same form and subject:
  - (1) `RegistryRead.Failed` is not callable with `{ reason, instances }`, and is callable with `{ reason }`: a registry
    read cannot carry guards and a failure together.
  - (2) `joinQuestions` is not callable with supplied questions and `unsampled: true`, and is callable with them and
    `unsampled: false`: the join's input cannot carry supplied questions and an unsampled flag together.

  Both subjects return a plain value, so bare `toBeCallableWith` pins are right (AGENTS.md §6). Bookkeeping in the same
  commit:
  - The two new negative callable pins add a `NOT_CALLABLE_PIN_BUDGET` row for `packages/devtools/test/model/Gates.tst.ts`
    (2 callable, 0 constructable, "`RegistryRead.Failed`, `joinQuestions`: plain return").
  - The AGENTS.md §6 table gets the same row, in path order after `Diagnostics.tst.ts`.
  - `[not-callable-control]` and `pnpm test:tstyche` both pass, and the new file is selected by `tstyche --listFiles`.
  - Each negative is seen failing once on a scratch variant that widens the type. Record it.
- **D-20 (the siblings keep their meaning).** The failure rows at ≈349-363 ("a registry that could not be read is Failed
  with its reason, lists no guard and makes no claim in any row") and ≈365-368 ("a failed read keeps the questions view
  as it is") become `RegistryRead.Failed` rows. Their titles and assertions stay. The "two failures are independent" row
  keeps its two valid halves, the registry failure and the thunk failure each alone, plus both failures without guards.
- **D-21 (the other call sites).** The 19 `Gates.test.ts` calls move to the new input through one test helper named for
  what it builds. The two `Lens.adapter.test.tsx` calls and the two `Lens.questions.characterisation.test.tsx` calls
  move to the fold or the new input. Titles and assertions are unchanged.
  - `questionsPanelInput.ts:9` and `DockModel.test.ts:1349` are re-read. Their comments name `joinQuestions`, which
    still exists, so they stay unless they name a deleted symbol.
  - `surface.tst.ts` gains `// @ts-expect-error no exported member` pins for the fold and the input type beside the
    `joinQuestions` one. All three stay package-private, and `surface.test.ts`'s value list is unchanged.

### Area 4: Records (plan 3; GJOIN-05, WX-02, WX-03)
- **D-22 (ADR-QD-205 new; 162 and 169 amended by pointer).** Decided autonomously.
  - ADR-QD-205 records the decision. Its file name follows the phase name and its Document ID equals 205 (gate 10).
  - It covers: the join reads the feed's closed unions through two matchers; the unions' home in `Gates.ts` with the
    three madge verdicts of D-11; D-15's input and its two impossible states; D-16's fold and why it takes a boolean; the
    precedence of D-18; and the rejected options of D-13, D-15 and D-16.
  - ADR-QD-162 and ADR-QD-169 get dated amendment notes pointing at 205 wherever their text names the optional-field
    `JoinInput`, `registryInput`/`askedInput`/`joinInputOf`, or `GatesFeed.ts` as the unions' home.
  - Add the `spec/decisions/index.yaml` row.

  Rejected: amending 162/169 only. Neither decided the input's shape, and a new decision belongs in a record a reader
  finds by its own number.
- **D-23 (INV and BEH).**
  - INV-QD-343, INV-QD-357 and INV-QD-358 are restated in place (dated, CCR-QD-484) wherever they name `JoinInput`, the
    precedence's old home, or `GatesFeed.ts` as the unions' module.
  - The reserved INV-QD-429..430 and BEH-QD-796..800 are used only for statements that are new, for example:
    - the two impossible states (D-19), held by `Gates.tst.ts`;
    - "a status flip with supplied questions publishes nothing" (D-10), unless INV-QD-358 already states it;
    - the rule stated once (D-16/D-17).
  - The planner allocates. Every unused id is named in CCR-QD-484.
- **D-24 (overview, traceability, README).**
  - The `spec/overview.md` `Source` cells (D-14): one `spec-revise` pass.
  - `spec/traceability.md` maps the new golden, `Gates.tst.ts` and the new `questionsQuiet` row to their BEH/INV.
  - The `spec/README.md` CCR-QD-484 row says "changeset: patch, No export changes" and names the unused reservations.
  - One `spec-revise` pass per document.
- **D-25 (spec fences).** Any ` ```typescript ` fence in `spec/` that names `JoinInput`, `registryInput`, `askedInput`
  or the unions' old module is updated in the same plan. `check-doc-examples.mjs` stays green. The planner greps for
  them on the base.
- **D-26 (the changeset).** One `.changeset/*.md`, `"@qadi/devtools": patch`, reading "No export changes." (the
  `audit-named-barrel.md` precedent). The names, kinds and import path from the package root are unchanged. Only the
  module that declares three of them moved.

### Area 5: Phase scripts and measurement
- **D-27 (`92-check.mjs`, the Phase 85-91 pattern; a `--self-test`; each kept mode seen failing once).** The modes,
  which the planner may trim, but each kept one is shown failing once:
  - `base`, `commit`, `trailers`;
  - `scan-ids`: no `GJOIN-0\d`, `92-\d{2}`, `QD-92` or `Phase 92` in shipped source, test titles or features;
  - `scan-forbidden`: WX-04's list, on the lines this phase adds (`git diff <base> -U0 | /usr/bin/grep '^+'`);
  - `golden-held`: the golden's expected table is byte-identical from its birth commit to HEAD, and only the adapter's
    lines may differ;
  - `gatesfeed-body-held`: `GatesFeed.ts` below its import block is byte-identical to the base;
  - `shape`:
    - no `registryInput`, `askedInput`, `joinInputOf`, `JoinInput` or `.failed === undefined` in `packages/devtools/src`;
    - `Gates.ts` imports nothing from `./GatesFeed.ts` or `./DiagnosticsFeed.ts`;
    - `Gates.ts` has one module-scope `Match.type<RegistryRead>()` and one `Match.type<AskedRead>()`;
    - `DockModel.ts` declares no `JoinKey` and no `Match.type<RegistryRead|AskedRead>`;
    - the derived-store key type has no `?:`;
  - `circular`;
  - `barrel`: surface-diff compare clean, and api-surface at 943;
  - `pins`: the `Gates.tst.ts` row in `NOT_CALLABLE_PIN_BUDGET` and in AGENTS.md;
  - `changesets`: exactly D-26 since the base;
  - `records [--close]`.

  A `92-earlier-checks.mjs` is not needed unless an earlier wave check covers these files. The planner greps the
  archived `85-`..`91-` checks for `Gates.ts`, `DockModel.ts`, `GatesFeed.ts` and `index.ts` (devtools). It runs any
  that do from scratch copies against a ledger keyed on exact commit subjects (the Phase 91 D-31 rule).
- **D-28 (mutation, WX-05).**
  - **Base.** `92-mutation-base.json` is taken on the phase base on a quiet host:
    `pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/Gates.ts,packages/devtools/src/model/DockModel.ts,packages/devtools/src/model/GatesFeed.ts`.
  - **Cross-check.** Compare it with the latest wave close records for these files (score 1 for `Gates.ts` and
    `DockModel.ts` since v1.8, `90-`/`91-mutation-close.json` if present). A re-take below its record is investigated
    before anything moves.
  - **Close.** The same invocation. No touched file's score falls. A drop is closed with a test, never re-baselined, and
    never by equivalence when a test can reach it.
  - **Moves.** No file is created or deleted in `src`, so there is no `RENAMED` map. The moved declarations are
    module-scope (`Data.taggedEnum`) and hidden by `ignoreStatic`. The hoisted matchers' arms run per call and are
    measured. The golden runs every arm.
- **D-29 (coverage).** `92-coverage-base.json` and `92-coverage-close.json` hold the devtools total (at least 90%) and
  the per-file figures of `Gates.ts`, `DockModel.ts` and `GatesFeed.ts`. Nothing falls.

### Claude's Discretion
- The exact names: the input type (not `JoinInput`), the fold, the two matchers, the golden's serializer and adapter, and
  the `Gates.test.ts` helper. They must fit the shapes fixed above.
- Whether the matchers' arms return closures or the join passes per-call state another way, within "module-scope,
  `Match.tagsExhaustive`, exhaustive, no optional field".
- The plan count and wave split, within this order:
  1. baselines, madge probes, the phase script, the golden and the D-10 row, all on the base;
  2. the code change: the unions move with the barrel regroup in one commit, then the join rewrite with its test
     conversions and type pins, each commit leaving `pnpm --filter`-scoped tests green;
  3. records;
  4. the close: mutation, coverage, `pnpm check:pr`.
- BEH/INV allocation within D-23.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md`, "Phase 92": the goal, the five success criteria and the planning notes.
- `.planning/REQUIREMENTS.md`, GJOIN-01..05 and WX-01..07.
- `.planning/phases/_WAVE17-CONTEXT.md`: the decisions D1-D6, the reserved numbering and the per-phase evidence.
- `.planning/phases/_SHARED-CONTEXT.md`: the house rules, verify-command hygiene and the XC-05 mutation procedure.

### Research
- `.planning/research/SUMMARY.md`: the "Madge verdicts" table, the "Public-surface and changeset table", "Stryker
  coverage per touched file", "Phase 92", "Where the researchers disagree" (rows 1 and 2) and "Corrections to
  _WAVE17-CONTEXT.md" (items 1, 2 and 19).
- `.planning/research/PITFALLS.md`: 92-A, 92-B and X-2 to X-5.
- `.planning/research/ARCHITECTURE.md`: the Phase 92 experiment(s).

### Spec
- `spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md`.
- `spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md` (D6-7).
- `spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md`: the named-barrel rule and the fold
  procedure.
- `spec/invariants.md`: INV-QD-343, INV-QD-357, INV-QD-358.
- `spec/overview.md`: the `Source` cells of `RegistryRead`, `AskedRead` and `GatesSnapshot`.
- `AGENTS.md` §5a (hoisted `Match`), §6 (`NOT_CALLABLE_PIN_BUDGET` and its table), §9 (named barrels) and §11-§12
  (spec is normative; compiled fences).

### Code
- `packages/devtools/src/model/Gates.ts`, `GatesFeed.ts`, `DockModel.ts`, `DiagnosticsFeed.ts` (`isUnsampled`, read
  only), `ExternalStore.ts` (`makeDerivedStore`, `sameFields`, read only), and `packages/devtools/src/index.ts`.
- `packages/devtools/test/model/Gates.test.ts`, `DockModel.test.ts` (key-row tables, J1-J8),
  `test/react/Lens.adapter.test.tsx`, `test/react/Lens.questions.characterisation.test.tsx`, `test/surface.tst.ts`,
  `test/surface.test.ts`.
- `scripts/check-house-style.mjs` (`NOT_CALLABLE_PIN_BUDGET`, `named-barrel`), `scripts/surface-diff.mjs`,
  `scripts/check-api-surface.mjs`, `stryker.devtools.mjs`.
- `.planning/milestones/v1.11-phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-CONTEXT.md` D-31 to
  D-33: the phase-script, mutation and coverage pattern this phase follows.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `makeDerivedStore` and `sameFields` (`ExternalStore.ts:153`, `:197-212`). The key is compared field by field by
  identity, so a fresh key object with the same fields publishes nothing. D-15's union satisfies this as written.
- The hoisted matcher pattern. `isUnsampled` (`DiagnosticsFeed.ts:87`) and today's `registryInput`/`askedInput` are
  module-scope `Match.type(...).pipe(Match.tagsExhaustive(...))`.
- `gateGroups` (`Gates.ts:183`) and `instancesAsking` (`:228`). The join's row builder reuses them unchanged.
- The view constants (`Gates.ts:316-322`) are reused as they are, so the constant views keep their identity.
- `scripts/surface-diff.mjs` (`snapshot`/`compare`) checks that the barrel regroup changes no name or kind.

### Established Patterns
- `Data.taggedEnum` unions with a same-named value: `RegistryRead`, `AskedRead`, `GatesView`, `QuestionsView`.
- Named barrel groups: one value group, then one type group, per module, in module-path order, with names in ASCII order
  (`named-barrel` rule).
- Key-row tables in `DockModel.test.ts`: `questionsMovers` holds one row per key field that moves the store, and
  `questionsQuiet` holds inputs that must not move it. D-10 adds a quiet row.
- Characterisation files beside their subject: `Lens.questions.characterisation.test.tsx`,
  `DiagnosticsFeed.superseded.test.ts`.
- Negative type pins with positive twins in `*.tst.ts`, counted in `NOT_CALLABLE_PIN_BUDGET`, for example
  `packages/devtools/test/model/Diagnostics.tst.ts`.

### Integration Points
- `DockModel.ts` ≈400-412: the questions derived store's `key` (becomes the fold) and `compute` (becomes
  `joinQuestions`).
- `packages/devtools/src/index.ts` lines 51-53: the barrel groups.
- `spec/overview.md`: three `Source` cells.
- `GatesFeed.ts` head (lines 24-35, and 36-72 removed). The body is untouched.
- `QuestionsPanel.tsx` re-exports `AskedQuestionLike` (`Gates.ts` header). The view types it reads are unchanged.

</code_context>

<specifics>
## Specific Ideas

- The owner's standing instruction: "always pick the most complete and clean solutions not the simplest … Qadi should be
  very clean". That is why D-06 takes 96 cells over 36, and why D-15 refuses the second moot state as well as the one the
  roadmap names.
- The roadmap's constraint list is binding and is restated in D-18:
  - the precedence is questions read, then the thunk's failure, then unsampled, then absent;
  - `AskedRead.Read` is withheld while unsampled, but `Failed` is not;
  - a supplied list makes both moot;
  - `JoinKey`'s three fields stay, with `unsampled` already reduced;
  - no field is added to a public `Failed` member;
  - the join does not move into `GatesFeed.ts`;
  - the moved names regroup barrel lines and need a hand edit of the overview.

</specifics>

<deferred>
## Deferred Ideas

- `GatesFeed.ts`'s body: the restated `held`/`hold` prologue, the hand-written "unchanged snapshot publishes nothing" and
  the two failure-key memos. These are Phase 95 (ARCH-142).
- `instancesAsking` returns a fresh `[]` for a question nothing asks. It is harmless, because the snapshot is recomputed
  only when the key moves. Not in this phase's scope.

</deferred>
