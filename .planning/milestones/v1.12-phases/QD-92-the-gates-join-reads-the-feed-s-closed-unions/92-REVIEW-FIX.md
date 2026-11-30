---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
fixed_at: 2026-11-27T00:00:00Z
review_path: .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase QD-92: Code Review Fix Report

**Fixed at:** 2026-11-27
**Source review:** .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 4
- Fixed: 4
- Skipped: 0

Edits were made in the main checkout on `arch-wave-17` (`workflow.use_worktrees` is `false`), so no worktree, temp branch or
recovery sentinel exists.

## Fixed Issues

### WR-01: The spec says the fold is the precedence's first clause and that the rule is stated in three places; the code decides "supplied wins" in `joinQuestions`

**Files modified:** `packages/devtools/src/model/Gates.ts`, `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md`, `spec/invariants.md`, `spec/behaviors/28-devtools-screens.md`, `spec/traceability.md`
**Commit:** bec99a42
**Status:** fixed: requires human verification (a statement of a rule, not code)
**Applied fix:** every record now agrees with the code. Supplied-wins is `joinQuestions`' own branch on `supplied`; `joinSourcesOf`
only fixes the flag so the store's key stays stable; `Read`, `Failed` and `Unhanded` are exclusive variants with no order
among them. ADR-QD-205 (the fold, the precedence list, the consequences bullet), INV-QD-430 (body, Source, Implication),
the INV-QD-358 amendment and Source, BEH-QD-797 (requirement and prose) and the INV-QD-430 row of the traceability matrix were
edited, and the `JoinSources` comment lead sentence was corrected. INV-QD-430 keeps its title and anchor ("stated once", now
read as "each clause has one home"), because the anchor is linked from a dozen records; the body says four clauses, each with
one home. No revision was bumped: every one of these documents was already bumped in this phase, and the CCR-QD-484 row of
`spec/README.md` names each of them already, so it stays accurate.

### WR-02: "Cannot be written / does not compile" is stronger than the type pin delivers for `RegistryRead.Failed`

**Files modified:** `packages/devtools/test/model/Gates.test.ts`, `packages/devtools/test/model/Gates.tst.ts` (comment only), `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md`, `spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md`, `spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md`, `spec/invariants.md`, `spec/behaviors/28-devtools-screens.md`, `spec/traceability.md`
**Commit:** 9acde650 (evidence: b040bbb3)
**Status:** fixed: requires human verification (the claim's wording)
**Applied fix:** both halves of the finding.
- The claim is stated precisely: a fresh object literal of `Failed` with `instances` is refused at compile time (excess
  property), the union holds no member with both, and a non-fresh value carrying `instances` is assignable and still fails
  closed. ADR-QD-205 "The input", "What enforces it" and "Consequences", INV-QD-429 (body, Implication, Enforcement), the
  ADR-QD-162 and ADR-QD-169 notes, BEH-QD-796's Pinned by and the traceability rows were corrected. The `Gates.tst.ts` header
  says the pin is of a fresh literal and points to the runtime row. The pin titles and the pin budget are untouched.
- A runtime row was added to the join's describe in `Gates.test.ts`: "a failed registry read forged to carry guards still lists
  none and makes no claim in any row". It builds `const forged = { reason, instances: guards }` (no cast; `pnpm typecheck`
  confirms the value compiles), asserts the read really carries `instances`, then asserts the `Failed` gates view with its
  reason, `instances` empty and every row's `asking` `undefined`.
- Seen failing: scratch clone `v92r1` at 9acde650ba, with `fromRegistry`'s `Failed` arm made to list the guards a forged read
  carries (`Reflect.get(read, "instances")` through `listing`). The new row fails (`expected [ { kind: 'Can', …(3) } ] to
  deeply equal []`, and the `asking` assertion), as does the older "a registry that could not be read" row. Recorded under
  "Review fix 1" in `92-RED-EVIDENCE.md` by `92-check.mjs variant`, committed in b040bbb3. The scratch root was removed.

### IN-01: A test title no longer describes its body

**Files modified:** `packages/devtools/test/model/Gates.test.ts`, `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-ROWS.md`, `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-check.mjs`
**Commit:** 82380447
**Applied fix:** renamed "a failed read keeps the questions view as it is" to "a failed registry read leaves the questions view
alone" and "questions read win over a thunk's failure" to "supplied questions win over a thunk's failure, which is then not
stated". `92-check.mjs rows` had no fate for a base title that is gone but not removed or split, so a `renamed` fate was
added to `judgeRows` (the base title absent at HEAD, the note naming `renamed to \`<title>\``, that title present at HEAD),
with four self-test rows (`--self-test`: 468 passed). `92-ROWS.md` records both renames, lists the new forged-failure row
under "Additions at HEAD", and states `head titles: 13`. `92-check.mjs rows` prints 12 base titles each with its fate, 13 at HEAD.

### IN-02: The `JoinSources` doc comment lists a precedence between two cases that cannot coexist

**Files modified:** `packages/devtools/src/model/Gates.ts`
**Commit:** 301bfc16
**Applied fix:** the ordered sentence is replaced by `fromAsked`'s own form: a failure is stated whether or not the poll has
sampled, and the rows, or the lack of a source, are withheld until it has. The lead (supplied wins, the poll's flag matters
only with nothing supplied) was already in place from WR-01.

## Verification

All run in the main checkout (not a worktree), after the last fix commit, from `arch-wave-17`:

| Command | Result |
| ------- | ------ |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0; `house-style: 650 file(s) clean`; the warnings printed are in untracked `.codex/` hooks, none in the phase's files |
| `pnpm exec vitest run --project devtools` | 111 files, 2092 tests passed |
| `node scripts/run-tstyche.mjs packages/devtools/test/model/Gates.tst.ts` | 2 tests, 4 assertions passed |
| `pnpm spec:verify:strict` | PASS 21, FAIL 0, SKIP 0 |
| `pnpm spec:gates` | 27 steps match `pnpm check`, 192 references resolve |
| `pnpm spec:examples` | 122 blocks compile |
| `node 92-check.mjs close` | 43 checks and the no-release facts pass; no sub-check tripped |

Also green after the fixes: `92-check.mjs` modes `scan-ids`, `scan-forbidden`, `pins`, `rows`, `records --close`; the budget,
the 96-cell golden, and `GatesFeed.ts` were not touched.

**Mutation picture:** one runtime row was added to `Gates.test.ts` and no source line of `Gates.ts` changed (comment edits
only), so no mutant was created or removed; the row kills a mutant that would make `fromRegistry`'s `Failed` arm read
`instances` off a forged read, which the 96-cell golden does not build. Stryker was not re-run.

## Commits

- bec99a42 fix(92): state where the join decides that supplied questions win
- 301bfc16 fix(92): describe the thunk's read in JoinSources without an order it lacks
- 9acde650 fix(92): state the registry's failure pin as a fresh literal and pin a forged one
- 82380447 fix(92): name the two join rows for what they now exercise
- b040bbb3 docs(92): record the forged registry failure row seen failing

---

_Fixed: 2026-11-27_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
