# Phase 103: A hydration seed is never served to another subject - Context

**Gathered:** 2026-11-28
**Status:** Ready for planning
**Mode:** `/gsd-autonomous` smart discuss. Every grey area below was **decided autonomously** on 2026-11-28 under the owner's standing rule (memory `feedback-autonomous-mode-decides`): take the most complete and clean design, breaking changes are fine, compatibility is never the tiebreaker, closed unions over widening. One existing test expectation moves under the chosen design (probed, see `<domain>`); it is listed under "Needs owner approval" and is not decided here. Requirements: SEED-01..04 plus AX-01..08 (`.planning/REQUIREMENTS.md`). Finding: F3 (`.planning/milestones/v1.13-CONTEXT.md`).

<domain>
## Phase Boundary

A hydration seed is a server decision made for one subject id (`SeededDecision.ts:111-122`, `subjectId` on each seed). `hydrate` checks the payload's subject id against the subject passed to `hydrate` (`HydrationEngine.ts:646`) and builds every seed with that id (`:676`). After that, nothing compares the seed with the subject the registry actually holds:

- `SeededQuestion.ts:201-240` (`read`) serves the seed whenever the computed result is `Initial` and this registry's client has not answered (`:236-239`). It reads `computed`, never `subject`.
- `computed` (`:167-190`) returns `Effect.never` when the subject is `undefined` (`:174`), so the result stays `Initial` for good.
- The per-registry state is one flag, `AnnounceState.announced` (`:88-95`, `:192-199`), set only by the client's first own answer (`:212-214`).

Probes run on HEAD `bb6aee3c`, through a real `Atom.runtime` whose `AttributeResolver` never answers, a seed for subject `x` (an allow) and the policy `hasAttribute("standing", eq(literal("good")))`. The probe file sat in `packages/react/test` to resolve imports and was deleted; `git status` showed only `.planning/config.json` and `.planning/state.json` afterwards.

- **X pending, then Y:** `read` gives the X seed before and after. Defect.
- **X pending, then `undefined`:** the X seed before, right after, and after a 30 ms turn. Defect: it stays up for good.
- **`undefined` from mount, then Y:** the X seed after Y arrives. Defect.
- **X, then Y, then X:** the X seed throughout. Defect (and nothing spends it, so "never comes back" is vacuous today).
- **Y from mount with an X seed:** the X seed. Defect. A registry never checks the seed against its own subject.
- **End to end:** `QadiProvider subject={y}` with `initialValues` from `hydrateDecisions(atoms, payloadForX, x)` renders `allowed`. Defect: the "hydrate against a differing provider" case of F3.

Two scratch variants of the fix were then applied to `SeededQuestion.ts`, the full React suite run (`pnpm vitest run --project react`, 714 tests), and the file restored with `git checkout`:

- **Variant A, a non-subscribing subject read (`get.once(subject)`):** every existing test passes, but it does **not** close X→Y while pending: `read` is not rebuilt, because `computed` rebuilds from `Initial` to an equal `Initial` and so does not notify it (`node_modules/effect/src/reactivity/AtomRegistry.ts:1007-1020`, `:1036-1050`). Only "Y from mount" and the provider case were closed.
- **Variant B, a subscribed read (`get(subject)`), placed before or after `get(computed)`:** every probe case closes (`Initial` after each change, the provider renders `pending`). 713 of 714 tests pass, and every render-sequence test in `QadiProvider.test.tsx` passes unchanged. One fails: `SeededQuestion.test.ts:59` "counts the question live before its computation reads the subject, once per computation". It expects `["live", "release", "live after subject"]` and now receives `["live", "release", "live after subject", "release", "live after subject"]`. `read` now depends on `subject` directly and through `computed`, and the registry rebuilds a valid child once per changed parent (`affectedBy`, `AtomRegistry.ts:1058-1063`, returns `true` for a valid node). The liveness count stays balanced, but the order and count the test pins move.

This phase makes `read` spend the seed in this registry on a subject change to another id, and on a subject going from defined to `undefined`, and keeps it spent.

Out of scope:
- the one render in which `QadiProvider`'s `subject` prop has changed and the registry still holds the old subject (`QadiProvider.tsx:272-274`), which is Phase 104's (see `<deferred>`);
- `hydrate`'s own checks (D-09);
- a same-id subject whose roles or attributes changed (D-02).

</domain>

<decisions>
## Implementation Decisions

### Area 1: The spend rule (SEED-02)
- **D-01: The rule is enforced in `read`, and only there.** `read` is where a seed becomes what a consumer sees, and the only place that holds both the registry's subject and this registry's seed. `hydrate` cannot see the provider's subject (D-09). The rule runs on every build of `read`, before the existing `isInitial` branch.
- **D-02: Subjects compare by id: `current.id === seeded.subjectId`. `subjectEquivalence` does not apply.**
  - A seed carries only `subjectId` (`SeededDecision.ts:114`, `:122`). The payload withholds the rest of the subject, so there is nothing to compare structurally against.
  - `hydrate`'s own check is by id (`HydrationEngine.ts:646`), and SEED-02 is worded by id. One rule, one comparison.
  - A same-id subject whose roles or attributes changed keeps the seed until its own first check answers. That is BEH-QD-151's "first-paint cover", and the subject atom's `subjectsEqual` (`QadiAtoms.ts:210-211`) already re-runs `computed` for it, so the client's answer supersedes the seed as soon as it exists (INV-QD-028).
  - `subjectEquivalence` stays the subject atom's equality. It decides whether `computed` re-runs, not whose seed this is.
- **D-03: The rule is a pure function over a closed state, in a new package-private file `packages/react/src/SeedStanding.ts`.**
  - `type SeedStanding = "Unclaimed" | "Held" | "Spent"`:
    - `Unclaimed`: no defined subject seen in this registry yet;
    - `Held`: the last defined subject seen is the seed's;
    - `Spent`: sticky.
  - Inputs: the standing, the registry's current subject id (or `undefined`), whether this registry holds a seed and its `subjectId`, and `answered` (the computed result is not `Initial`, the boolean `read` already derives at `:212`).
  - Output: the next standing and whether the step announces a re-check.
  - The table, with the subject checked **before** the answer (D-05):

    | Standing | Subject | Answered | Next | Announce |
    | -------- | ------- | -------- | ---- | -------- |
    | `Spent` | any | any | `Spent` | no |
    | `Unclaimed`/`Held` | defined, id differs from the seed's | any | `Spent` | no |
    | `Held` | `undefined` | any | `Spent` | no |
    | `Unclaimed`/`Held` | the seed's id, or `undefined` while `Unclaimed` | yes | `Spent` | yes |
    | `Unclaimed`/`Held` | the seed's id | no | `Held` | no |
    | `Unclaimed` | `undefined` | no | `Unclaimed` | no |

  - With no seed in this registry, the only move is `answered` → `Spent`, with no announcement. That keeps today's "a grant given after the client has answered is never read" (`SeededQuestion.test.ts:112`).
  - The seed is served exactly when the next standing is not `Spent` and the result is `Initial`.
  - It is dispatched by a table indexed by the standing (`Record<SeedStanding, …>`). That is AGENTS.md §5a's third form: a key the code itself wrote, so a missing row is a compile error and no fail-closed row is needed. No `switch` and no `Match.value` per call.
  - The file holds no `AsyncResult` token, so `DECISION_READ_BUDGET` (`scripts/check-house-style.mjs:642-652`) is unchanged: `SeededQuestion.ts` keeps its one `isInitial` and one `isSuccess`.
  - It imports only `import type { SubjectId } from "@qadi/core"`, and it is not exported from the barrel (AGENTS.md §9).
  - *Rejected:* a second boolean `spent` beside `announced`. Two booleans allow four states where three exist, and "announced" is today's "spent by an answer".
  - *Rejected:* `Data.TaggedEnum` for the standing. Nothing carries a payload, and a literal union is what `outcomeOf`'s siblings use.
- **D-04: `read` subscribes to the subject with `get(subject)`.** Variant A (`get.once`) is proven insufficient by probe: it leaves X→Y while pending open. `read` already rebuilds on every subject change in practice, through `computed`. The direct dependency only adds a second rebuild per change (the diamond). The render-sequence tests do not see it, but one liveness-order test does (see "Needs owner approval"). `get.addFinalizer(live())` stays the first statement, so "live before the subject is read" still holds.
- **D-05: The subject is checked before the answer.** A policy that needs no resolver answers synchronously. So a subject change from X to Y and Y's own answer arrive in the same build of `read`. Checking the answer first would announce a `Rechecked` comparing X's seed with Y's decision: a false mismatch, counted in `qadi_hydration_mismatches_total` and reported through `onHydrationMismatch`. On base it is announced, and that is a regression row (D-10 f).

### Area 2: Where the state lives, and a recycle (SEED-02)
- **D-06: The state stays per registry, in the existing `WeakMap<AtomRegistry, …>` (`:192-199`).** `AnnounceState { announced: boolean }` becomes `SeedState { standing: SeedStanding }`, starting `Unclaimed`.
  - The rename is deliberate: the record now says what this registry has done with its seed, not only whether it announced.
  - The doc comment keeps its "two providers each get their own first answer" paragraph.
  - INV-QD-317, which names `AnnounceState.announced`, is restated (D-17).
- **D-07: A registry recycle leaves the seed spent forever, and the code already gives that with no clearing code.**
  - A recycle is `registry.reset()` on the **same** registry object, followed by writing back the latest committed subject (`RegistryOwner.ts:68-74`; ADR-QD-195, ADR-QD-199).
  - `reset` clears every node and re-applies no `initialValues` (`AtomRegistry.ts:727-738`). So the grant node is gone and `seededIn` (`SeededQuestion.ts:161-166`) finds no seed after any recycle, spent or not. RO7 (`RegistryOwner.test.ts:178`) and BEH-QD-750 pin that.
  - The `WeakMap` key is the same registry object, so the standing survives the recycle: `Spent` stays `Spent`.
  - A **new** registry starts `Unclaimed` and holds only the grants it was built with (ADR-QD-149). A host passing an old X payload to a provider whose subject is Y is spent on the first read (D-10 d, D-12).
  - Nothing clears `Spent`. SEED-02's safe reading holds by construction, and no code path would make it otherwise.

### Area 3: Events and metrics (SEED-02, SEED-04)
- **D-08: A seed spent by a subject change is spent silently. No new `HydrationEvent` variant.**
  - `Rechecked` (`HydrationEvent.ts:133-134`) means "a seeded question this client answered for itself", and `qadi_hydration_rechecks_total` is "Seeded questions this client has re-answered for itself" (`packages/core/src/HydrationMetrics.ts:331-333`). Y's answer is not a re-answer of X's seed, so it is neither counted nor compared. D-05 makes the existing events true; on base they could lie.
  - `qadi_hydration_seeded_total` counting a seed that is never re-checked is already normal (a seeded question no gate mounts), so no metric reads wrongly.
  - A new variant would need a new `@qadi/core` metric, a `[metric-table]` row and a reporter, for an observation nobody asked for (see `<deferred>`).

### Area 4: `hydrate` (SEED-03)
- **D-09: `hydrate` does not change. The `read` rule alone closes the defect.**
  - `hydrate`'s signature takes a payload and a subject. It has no provider: `initialValues` are opaque by design (ADR-QD-039, ADR-QD-149) and the subject is not part of them.
  - The provider builds its registry with the subject seeded at construction (`RegistryOwner.ts:62-64`, from `QadiProvider.tsx:241`). So the first `read` of a seeded question already sees the provider's subject, and D-03 spends a foreign seed before anything renders it. The variant-B probe shows that: `pending`, never `allowed`.
  - F3's "hydrate against a provider whose subject differs is refused" becomes true through the `read` rule, and D-12 shows it end to end.
  - *Rejected:* binding a provider's subject into `hydrateDecisions`. It is a public signature change with no gain over D-03, and it would still need the `read` rule for every later subject change.

### Area 5: Tests, RED first (SEED-01, SEED-03, AX-06, AX-08)
- **D-10: Regressions at the atom-graph level, written on the phase base, run once, and each failing text recorded.**
  - They go in `SeededQuestion.test.ts`, through `makeSeededQuestion` with a real `Atom.runtime` whose `AttributeResolver` never answers. That is the pattern of `QadiProvider.seed.test.tsx:58-62`, `Layer.succeed(AttributeResolver, { resolve: () => Effect.never })`; it builds no port error, so `PORT_DOUBLE_BUDGET` is not touched.
  - Plain-language titles only, with no phase, plan, requirement or D-number (AX-08). AGENTS.md §13: test the graph, not the DOM.
  - The rows:
    - (a) A seed for X, subject X, check pending, then the subject becomes Y: `read` is not the seed. On base: the seed.
    - (b) X pending, then `undefined`: not the seed, and still not after a real turn. On base: the seed, for good.
    - (c) X, then Y, then X: never the seed again. On base: the seed throughout.
    - (d) Y from mount with an X seed: not the seed. On base: the seed.
    - (e) `undefined` from mount, then Y: not the seed. On base: the seed.
    - (f) `undefined` from mount with an X seed, a policy that answers synchronously, then subject Y: no mismatch reported and `Metric.value(hydrationRechecksTotal)` does not move. On base: a mismatch comparing X's seed with Y's denial, and one recheck.
  - Green on base, kept green:
    - `undefined` from mount serves the seed (SD1, `SeededQuestion.test.ts:91`);
    - `undefined`, then X, serves the seed until X answers;
    - a fresh object for the same subject id serves the seed;
    - X's own answer is announced once per registry (`:76`);
    - a late grant is ignored after an answer (`:112`).
- **D-11: The pure rule gets an exhaustive table test, `packages/react/test/SeedStanding.test.ts`.**
  - One row per cell: 3 standings × {`undefined`, the seed's id, another id} × answered {yes, no}, plus the no-seed rows.
  - Each row asserts both the next standing and the announcement.
  - A fast-check property: over any sequence of observations, once `Spent`, always `Spent`, and no announcement after `Spent`.
  - It renders nothing and needs no runtime, so it is the mutation gate's covering test.
- **D-12: One end-to-end test through `QadiProvider` (SEED-03).**
  - It goes in `QadiProvider.seed.test.tsx` beside SD1-SD5, with a resolver that never answers.
  - (i) A provider whose subject is Y, given `initialValues` hydrated for X, renders the pending node and never the allow.
  - (ii) A provider mounted for X shows the X seed. Its `subject` rerenders to Y and then back to X; after each `settle()` it never shows the allow again.
  - Both are RED on base (i is the probe's `allowed`).
  - What is asserted is the state after the provider's commit effect. The render in which the prop changes is Phase 104's (`<deferred>`).
- **D-13: Render-sequence and lifecycle suites run first and stay byte-identical.** `QadiProvider.test.tsx`, `QadiProvider.lifetime.test.tsx`, `QadiProvider.seed.test.tsx` (SD1-SD5), `Hydration.test.ts`, `HydrationRender.test.tsx` and `RegistryOwner.test.ts`. The variant-B probe already passed all of them with no change.
- **D-14: No other existing expectation changes.** If the full suite shows any assertion moving beyond the one named below, stop: see "Needs owner approval".

### Area 6: Mutation and bench (SEED-03, AX-05)
- **D-15: Mutation.**
  - `SeedStanding.ts` joins `stryker.react.mjs`'s `mutate` list. The file header gains a sentence, in the shape of the others: "`SeedStanding.ts` is the one place a seed is spent, so a surviving mutant there is a seed shown to another subject or brought back."
  - It is new, so it has no base. Its floor at close is no Survived and no NoCoverage mutant, each survivor killed with a table row, never accepted.
  - `SeededQuestion.ts` is touched and stays out of the permanent list: the gate mutates "what decides, not what renders" (`stryker.react.mjs:1-30`), and after this phase the deciding is in `SeedStanding.ts`.
  - It is measured at base and close through a phase-local `103-mutation.mjs`, modelled on `102-mutation.mjs` (`record base|close`, `compare`, base refused on a dirty `packages`), with the identical invocation:
    `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SeededQuestion.ts < /dev/null`, report `reports/mutation-react/mutation.json`.
  - Any other `src` file the plan touches with code joins that group at base.
  - Its score may not fall, and a drop is closed with a test, never re-baselined (AX-05).
- **D-16: No bench.**
  - `@qadi/react` has no bench (`packages/react/bench` does not exist), and none of `packages/core/bench` reaches `read`.
  - The added work per build of `read` is one registry read of a kept-alive atom, one `getNodes().get` and one table lookup: constant, not per policy node. The second rebuild happens per subject change, not per evaluation.
  - A React bench harness is not built for an O(1) change (see `<deferred>`).

### Area 7: Records, release, hygiene (SEED-04, AX-01..08)
- **D-17: The spec and record chain.**
  - Ids are reserved with `node scripts/next-id.mjs` at the phase's start, not now. The highest on disk at HEAD: ADR-QD-216, CCR-QD-495, INV-QD-448, BEH-QD-844. Needed: **one ADR, one CCR, one BEH**, no new INV. Reserve exactly these, and name any unused one in the CCR row.
  - **A new ADR**, "A seed is read only by its own subject". It holds D-01..D-09: the enforcement point, the id comparison and why not `subjectEquivalence`, the closed standing and its table, the subscribed read and the diamond's second rebuild, silent spend, the recycle reading and `hydrate` unchanged. It amends ADR-QD-039 (a seed is not an authority) and ADR-QD-149 (a seed is held by its question) with dated notes, and reads ADR-QD-155, ADR-QD-195 and ADR-QD-199.
  - **INV-QD-022 restated.** The title and body cover both halves: a seed enters a registry only when the payload's subject id is the hydrating subject's (unchanged), and a registry reads it only while its subject is that id or has never been defined, never again once spent. Its Source names `SeedStanding.ts` and `read`, and its Enforcement names D-10..D-12.
  - **INV-QD-317 restated:** `AnnounceState.announced` becomes the `SeedState` standing.
  - INV-QD-028's Source is checked; its rule does not move.
  - **`19-hydration.md`:**
    - BEH-QD-151 restated: a seed covers an `Initial` result only while the subject is the seed's or not yet known, and its 2026-11-12 amendment's "the `announced` guard" is corrected;
    - BEH-QD-517 restated: "until this client answers, its question is dropped, **or its registry's subject is another or leaves**";
    - BEH-QD-152: a mismatch is reported only against the seed's own subject;
    - **one new BEH:** "A seed is spent when its registry's subject is another, or leaves", with the table and X→Y→X;
    - the revision and Change History.

    The roadmap names `09-react.md`, but BEH-QD-151 and the seed behaviours live in `19-hydration.md`.
  - **`09-react.md` BEH-QD-750** gains one sentence: a recycle keeps a spent seed spent, and it removes the grant anyway. Plus a revision line.
  - `spec/traceability.md` rows for INV-QD-022, INV-QD-317, the new BEH and the ADR, naming `SeedStanding.test.ts`, `SeededQuestion.test.ts` and `QadiProvider.seed.test.tsx`.
  - A CCR row in `spec/README.md` and an `index.yaml` row for the ADR.
  - `SeededQuestion.ts`'s module and `read` comments state the rule, and the `:236-237` comment is rewritten.
- **D-18: One `@qadi/react` patch changeset:** a seed is never shown to another subject, nor after a logout, and once spent it never comes back. No export is added, so `spec/overview.md` and gate 13 (`check-api-surface.mjs`) are untouched, and no public signature changes for gate 14 (`check-package-install.mjs`). Nothing is released.
- **D-19: Hygiene and gates.**
  - Nothing from AX-04's list is added, and no budget table moves (`DECISION_READ_BUDGET`, `MODULE_STATE_BUDGET`, `SWITCH_BUDGET` unchanged).
  - Coverage: react at least 90%.
  - `pnpm check:pr < /dev/null` is green at close.
  - No D-numbers, `SEED-` ids or phase numbers enter `src`, test titles or BDD.
  - No push, merge or release, and no `git add -A` over `.planning/milestones`.
  - The `arch-wave-17` worktree is never touched.

### Needs owner approval
1. **`SeededQuestion.test.ts:59`, "counts the question live before its computation reads the subject, once per computation", moves under D-04.**
   - Its expected order `["live", "release", "live after subject"]` becomes `["live", "release", "live after subject", "release", "live after subject"]`. The second rebuild of `read` comes from the diamond, `read` depending on `subject` directly and through `computed` (AtomRegistry 4.1.2, `:1036-1050`, `:1058-1063`).
   - The count stays balanced (each `live` has its `release`), and no render sequence moves (probed: 713 of 714 green, this the one red).
   - Variant A keeps the test green but leaves X→Y while pending open (probed), and no third design was found that does both.
   - Ask once with `AskUserQuestion` before amending it (memory `feedback-red-test-amendment-needs-owner`). If the owner refuses, the phase stops: SEED-01 (a) cannot turn green under the test as written.
   - **Approved by the owner on 2026-11-28** ("Amend the test"): change this one expectation to the two-rebuild sequence, and record the amendment and its reason in the plan, the ADR and the summary. Item 2 still comes back to the owner.
2. **Any other existing assertion that moves when the full suite runs** (D-14). None is expected beyond item 1.

### Claude's Discretion
- The exact names in `SeedStanding.ts`: the step function, its observation record and its result. The type and the table in D-03 are fixed.
- How the step's result is applied in `read`, provided the seed check, the subject check and the announcement follow D-03 and D-05, and `SeededQuestion.ts` keeps exactly its two `AsyncResult` reads.
- Whether D-10's rows share a small local helper for "a question with a seed for X and a never-answering resolver".
- The plan split. Suggested:
  1. ids, the mutation base, the RED rows (D-10, D-12) and the failing text;
  2. `SeedStanding.ts` with its table test and `stryker.react.mjs`;
  3. `read` wired, RED turning green, and the owner question if item 1 fires;
  4. the ADR, the spec chain and the changeset;
  5. the mutation close and `pnpm check:pr`.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`SeededQuestion.ts`:**
  - `seededIn` (`:161-166`): a non-subscribing read of this registry's seed through `getNodes()`, which creates no node;
  - `announceStateFor` (`:192-199`): the per-registry `WeakMap` lookup, kept, with the value type changed.
- **`SharedComputation.ts`'s `afterReset`/`afterLastLeave`:** the precedent for a `Record<Tag, …>` table indexed by a tag the code wrote (AGENTS.md §5a, CCR-QD-458).
- **`DecisionOutcome.test.ts`:** the shape of a pure, render-free table test that `stryker.react.mjs` runs.
- **`QadiProvider.seed.test.tsx:58-69`:** `atomsResolvingBy(() => Effect.never)`, `seededAllow` and `settle()`. These are the e2e harness, and Phase 104 reuses it.
- **`.planning/phases/QD-102-*/102-mutation.mjs`:** the model mutation record.

### Established Patterns
- **A seed is not an authority (ADR-QD-039):** it covers `Initial` only, and every doubt spends it.
- **Per-registry state in a `WeakMap` keyed by the registry:** a recycle keeps the object, so it keeps the state.
- **Two `AsyncResult` reads in `SeededQuestion.ts`, budgeted:** no new one anywhere in `src`.
- **The subject is seeded at registry construction (`RegistryOwner.ts:62-64`):** the first read already has it.

### Integration Points
- **`packages/react/src/SeededQuestion.ts`:**
  - `:76-95` (`AnnounceState` and its doc);
  - `:144-155` (the input, which already carries `subject`);
  - `:192-240` (state, `read`).
- **`packages/react/src/SeedStanding.ts`:** new, package-private.
- **`stryker.react.mjs`:** `:1-30` (the header), `:60-67` (`mutate`).
- **Unchanged and read:**
  - `QadiAtoms.ts:228-231` (the subject atom), `:334-339` (`hydrate`);
  - `HydrationEngine.ts:611-676`;
  - `RegistryOwner.ts:61-85`;
  - `HydrationEvent.ts:113-135`.
- **Tests:**
  - `SeededQuestion.test.ts` (new rows; `:59` per "Needs owner approval");
  - `SeedStanding.test.ts` (new);
  - `QadiProvider.seed.test.tsx` (new e2e cases).
- **Spec:**
  - `spec/invariants.md` (INV-QD-022 `:838`, INV-QD-028 `:1134`, INV-QD-317 `:3980`);
  - `spec/behaviors/19-hydration.md` (BEH-QD-151 `:339`, BEH-QD-517 `:399`, BEH-QD-152 `:451`);
  - `spec/behaviors/09-react.md` (BEH-QD-750 `:1217`);
  - `spec/traceability.md`, `spec/README.md`, `spec/decisions/index.yaml`;
  - ADR-QD-039, ADR-QD-149.

</code_context>

<specifics>
## Specific Ideas

- **Effect-native check (AX-03).** None fits:
  - `effect/reactivity/Hydration` (`node_modules/effect/src/reactivity/Hydration.ts:94` `dehydrate`, `:166` `hydrate`) carries no subject and does no untrusted decode, so it cannot hold the rule (ADR-QD-039).
  - The rule is a three-state transition over plain values. A `Record` table is the house form (§5a); `Match` would rebuild per call or add a hoisted closure for six rows.
  - `get.once` (`Atom.ts:183`) is the effect-native non-subscribing read, and the probe shows it misses the pending case (D-04).
- **Why the naive rule breaks the first frame:** "spend when the subject is `undefined`" would spend every seed under `subject={undefined}` from mount (SD1, `SeededQuestion.test.ts:91`). Hence `Unclaimed` versus `Held`: only a defined-to-`undefined` move spends.
- **The probe recipe** for D-10 and D-12: the policy `hasAttribute("standing", eq(literal("good")))`, an `AttributeResolver` that never answers, `makeSubject({ id: "x" })` and `makeSubject({ id: "y" })`, and a `SeededAllow` with `subjectId: makeSubjectId("x")`.
- **Phase 104 reuses** D-12's harness, and the rule it depends on: once the registry holds Y the seed is spent, so Phase 104's pending-window mapping cannot re-serve it.

</specifics>

<deferred>
## Deferred Ideas

- **The render in which the `subject` prop changes** while the registry still holds the old subject (`QadiProvider.tsx:272-274`). A not-yet-spent X seed is visible for that render. Phase 104 (SUBJ-01..04) maps every surface to `Rechecking` there.
- **A `HydrationEvent` and a metric for a seed withdrawn by a subject change** (D-08). Not asked for, and it would be a `@qadi/core` metric and table change.
- **A React bench harness** (D-16).
- **`SeededQuestion.ts` in the permanent `stryker.react.mjs` list.** It is measured per phase instead (D-15). Revisit if more deciding logic lands there.
- **A same-id subject whose grants changed** sees the seed until its own first check answers (D-02). Narrowing that needs the seed to carry more than the id, which the payload withholds on purpose.

</deferred>

## Owner decision after verification (2026-11-28)

The code review found the standing is stepped only when a question's reader is built, so a subject change made and undone while nothing reads the question (X → Y → X, or X → signed out → X) went unseen and X's own seed could cover X again. Asked whether to accept the narrower rule or make it literal, the owner answered **"Make it literal"**: an unobserved X → Y → X must also spend the seed, through a per-registry record of the subjects the registry has held, kept eagerly and consulted by `read`.

This approval covers flipping the one test the review fixes added to pin the narrower rule as a stated limit (the `SeededQuestion.test.ts` describe "a subject change made and undone while nothing reads the question is not seen: its own seed covers again"): it now asserts the seed is spent. No other existing expectation is covered; any other that moves comes back to the owner. The narrowed wording (ADR-QD-217's 2026-11-28 amendment, BEH-QD-845, BEH-QD-517, the changeset, the website, the CCR-QD-496 row) is restored to the literal rule.
