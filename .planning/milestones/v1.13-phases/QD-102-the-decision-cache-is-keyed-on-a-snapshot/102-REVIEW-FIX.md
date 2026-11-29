---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
fixed_at: 2026-11-28T00:00:00Z
review_path: .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 6
skipped: 1
status: partial
---

# Phase QD-102: Code Review Fix Report

**Fixed at:** 2026-11-28
**Source review:** .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 7
- Fixed: 6
- Skipped: 1 (IN-05, by the orchestrator's decision)

Edits and commits were made in the main checkout, because `workflow.use_worktrees` is `false`. Every gate below ran in that checkout, so the numbers are reproducible from it.

## Fixed Issues

### WR-01: A cache silently turns itself off for a large but legitimate subject, with no signal

**Files modified:** `packages/core/src/Question.ts`, `.changeset/core-decision-cache-snapshot-key.md`, `apps/website/src/content/docs/docs/packages/core/advanced.md`
**Commit:** d561c028
**Applied fix:** Documentation only, as decided. The `QUESTION_KEY_BOUND` and `questionKeyParts` doc comments, the changeset and the website section now state the bound (65,536 UTF-16 code units of key text for the whole question) and its consequence: a question over it is uncached, uncoalesced and reported as `miss`. A subject holding about two thousand permission strings of thirty characters is over it. No metric, log or export was added. `spec/behaviors/21-decision-cache.md` (BEH-QD-843, BEH-QD-844) and ADR-QD-216 (d) already state the bound and the uncached, unshared, `miss` behaviour, so no spec edit or revision bump was made.

### WR-02: The stale-answer defect this change removes for the subject and resource persists for the policy

**Files modified:** `.changeset/core-decision-cache-snapshot-key.md`, `apps/website/src/content/docs/docs/packages/core/advanced.md`
**Commit:** 5cc0e8ff
**Applied fix:** Documentation only, as decided. Next to the "changed in place is a new question" sentence, the changeset and the website section now say the policy is the exception: it is an immutable value whose key is remembered per policy object, so a policy changed in place keeps its first key. The memo was not changed and policies were not frozen. BEH-QD-842 and ADR-QD-216 (c) already carry this exception.

### IN-01: `questionKey` and `QuestionEncoder.value` are reachable only from tests

**Files modified:** `packages/core/src/Question.ts`
**Commit:** 0e9f3a8b
**Applied fix:** `questionKey` is now derived from `questionKeyParts`, so the rest-and-join assembly exists once. A plain `Result.map(questionKeyParts(q), (p) => p.key)` was not behaviour-identical: two existing tests pin that a remembered policy refusal is returned as the same object, and `questionKeyParts` builds a new failure. `questionKey` therefore returns the memoised policy refusal as is and maps the parts otherwise. No test expectation changed. `QuestionEncoder.value` is kept, because `Question.test.ts` calls it, and its doc comment now says it is the test seam.

### IN-02: `QuestionEncoder.rest`'s documented limit does not describe the text it returns

**Files modified:** `packages/core/src/Question.ts`
**Commit:** 4ecc7b25
**Applied fix:** The doc now says `limit` bounds the four tokens together, the three joining commas are not counted, and the returned text is up to three code units longer than `limit`.

### IN-03: Comments left stale by the move from `Hash`/`Equal` to a text key

**Files modified:** `packages/core/src/Question.ts`, `packages/core/src/SharedComputation.ts`
**Commit:** f91ca918
**Applied fix:** `questionOf`'s doc now says "key alike" and notes that `undefined` keys as `u` and an absent key as nothing. The `SharedComputation` header now reads "a string key (`K extends string`)".

### IN-04: `no-node-builtin-import` has no self-test, and its pattern has gaps and false positives

**Files modified:** `scripts/check-house-style.mjs`
**Commit:** c413f992
**Applied fix:**
- A new `isCommentOnlyLine` helper makes `skipLineComments` ignore `*` block-comment lines as well as `//` lines. The other `skipLineComments` rule shares it, which can only make it more lenient on comment text.
- `constants`, `domain`, `punycode`, `repl`, `sys`, `trace_events` and `wasi` are added to the bare-name list.
- A planted-violation self-check (`[no-node-builtin-import-self-test]`) runs inside the script. It refuses eight violating spellings (`node:` prefix, bare name, newly added names, `export … from`, dynamic import, `require`, side-effect import) and must pass four clean lines (a JSDoc line, a `//` line, `effect/Path`, `./path.ts`). I confirmed it fails when the `domain` entry or the `*` skip is removed, then restored both.
- A one-line comment records that a specifier on the line after `from` stays out of scope.
- `pnpm lint` and `check-house-style.mjs` are clean on 651 files.

## Skipped Issues

### IN-05: A throwing or stateful getter is read twice when the encoder falls back to the plain walk

**File:** `packages/core/src/Question.ts:442-450`
**Reason:** skipped by decision. The double read happens only when the encoder throws, the answer is still a correct refusal (the plain walk reproduces the throw with its path), and a getter with side effects is outside the question contract.
**Original issue:** `restKeyOf` runs the encoder inside `Result.try`, discards the throw, then runs `walkRest`, which reads the same value again from the start.

## Verification

Run in the main checkout, each with stdin closed. Results after the last code change:

| Gate | Result |
| ---- | ------ |
| `pnpm vitest run` on `DecisionCache`, `Question`, `PortKey`, `SharedComputation` tests | pass (264 tests) |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` (oxlint and `check-house-style.mjs`) | exit 0, 651 files clean |
| `node scripts/check-house-style.mjs` | exit 0 |
| `pnpm spec:verify:strict` | PASS 21, FAIL 0, SKIP 0 |
| `node scripts/spec-revise.mjs --check` | exit 0 |
| `pnpm spec:website-examples` | 83 blocks compile |

**Mutation close.** After the `Question.ts` change (IN-01), the phase's mutation close was re-run with the identical invocation: `pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate` over `DecisionCache.ts`, `SharedComputation.ts`, `Question.ts` and `PortKey.ts`. It was then re-recorded with `102-mutation.mjs record close`. All four files score 100 with 0 open mutants (base 100, close 100), and `102-mutation.mjs compare` exits 0. The re-recorded `102-mutation-close.json` is committed as 69543e63. No test was added or changed.

Not staged anywhere: `.planning/config.json` and `.planning/state.json`, which were already dirty.

---

_Fixed: 2026-11-28_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
