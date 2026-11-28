---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
verified: 2026-11-28T06:00:00Z
status: gaps_found
score: 4/5 must-haves verified
covered_files:
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-01-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-01-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-02-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-02-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-03-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-03-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-04-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-04-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-05-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-05-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-06-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-06-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-07-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-07-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-08-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-08-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-09-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-09-SUMMARY.md
  - packages/react/src/SeedStanding.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/test/QadiProvider.seed.test.tsx
  - packages/react/test/SeedStanding.test.ts
  - packages/react/test/SeededQuestion.test.ts
covered_digest: "v4:sha256:f34c83fbe3ab06d15ca302692978a02b3e1d80ca08f87502582d58fa9ce60945"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "X to Y to X never brings the seed back (SEED-02, roadmap success criterion 2), including a change made and undone while nothing reads the question"
    status: partial
    reason: "The standing is stepped only when the question reader is built; an unobserved X to Y to X (or X to signed out to X) leaves it Held, so X own seed covers X first frames again. Owner decision 2026-11-28: make the rule literal (runtime closure), not an override."
    artifacts:
      - path: "packages/react/src/SeededQuestion.ts"
        issue: "read steps the standing from the subject it sees at build time only; no record of subjects the registry held while the reader was not built"
      - path: "packages/react/test/SeededQuestion.test.ts"
        issue: "the describe pinning the unobserved X to Y to X as a stated limit must flip to: the seed is spent"
    missing:
      - "a per-registry record of every subject the registry has held (ids seen and whether a defined subject left), kept eagerly from the registry and surviving a recycle, which read consults so an unobserved change spends the seed"
      - "the narrowed wording (ADR-QD-217 amendment, BEH-QD-845, BEH-QD-517, changeset, website, CCR-QD-496) restored to the literal rule"
      - "tests: unobserved X to Y to X and X to signed out to X spend the seed; recycle and StrictMode keep it spent; mutation floor on the new rule code"
---

# Phase 103: A hydration seed is never served to another subject — Verification Report

**Phase Goal:** A server-rendered seed made for subject X is never shown to a provider whose subject is Y, nor to nobody after a logout, and once spent it never comes back.
**Verified:** 2026-11-28
**Status:** human_needed
**Re-verification:** No — initial verification

## Verdict on the goal

The two security claims of the goal are met in the code: no subject other than the seed's own can read the seed, and a sign-out spends it. The third claim, "once spent it never comes back", is met for every seed a read of its question has spent. It is not met for one narrow path: a subject change made and undone while nothing reads the question (X to Y to X, or X to signed out to X, with no gate mounted). There the seed is never spent, and X's own seed can cover X's first frames again. No other subject can ever read it, and X's own first answer supersedes it. I consider the goal met as the phase now states it (ADR-QD-217, BEH-QD-845, changeset, website). I do not consider the roadmap's literal wording "X to Y to X never brings the seed back" met without an owner decision, because the weakening of that clause was chosen autonomously. Hence `human_needed`, not `passed`.

One more fact belongs to the plain reading of the goal. For one frame after the provider's `subject` prop changes X to Y, the registry still holds X (the provider writes the subject in an effect, `QadiProvider.tsx` effect with the long comment on ticket 34), so a not-yet-spent seed for X can render in that frame. This is not a Phase 103 gap: it is the "accepted one-frame window" that Phase 104 (SUBJ-01, SUBJ-02) exists to close, and Phase 103's own roadmap entry ties the enforcement point to `read`, not to the prop.

## Goal Achievement

### Observable Truths (ROADMAP success criteria are the contract)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Regressions written on the base are RED and green after: a seed for X served after the subject becomes Y while X's check is pending, and indefinitely after the subject becomes `undefined` (SEED-01) | VERIFIED | `103-RED-EVIDENCE.md` records the failing text on the unchanged source: 6 failed in `SeededQuestion.test.ts`, 2 failed in `QadiProvider.seed.test.tsx`, the kept rows green. `git log` shows both `test(103-02)` commits (`472dfaf2`, `09097eac`) before the one src commit `b63cfc1b`. The red window script self-tested. After the fix `pnpm vitest run packages/react < /dev/null`: 46 files, 757 tests pass (run by me). |
| 2 | `read` spends the seed when the subject is defined and its id differs, and when it goes defined to `undefined`; `undefined` from mount still serves the seed; X to Y to X never brings the seed back (SEED-02) | PARTIAL — see human item | Rule in `SeedStanding.ts` (`open`, standing table `Unclaimed`/`Held`/`Spent`) and wired in `SeededQuestion.ts` `read` (`get(subject)`, `stepSeed`, `step.next !== "Spent"`). Another id spends before the answer is looked at; `Held` plus `undefined` spends; `Unclaimed` plus `undefined` serves. `Spent` is a per-registry `WeakMap` entry and `fromStanding.Spent` returns `Spent` for every observation, so an observed X to Y to X, a sign-out and return, and a registry `reset` with a re-given grant never bring it back (tests: "a seed spent by another subject does not come back...", "a registry reset and given its grant again still does not read the seed", provider sign-out row). Not met literally: the standing is stepped only when the reader is built, and the reader is removed a macrotask after its last gate unmounts. An unobserved X to Y to X leaves the standing `Held`, and the next mount serves X's own seed. This is pinned as the stated limit by the test "a subject change made and undone while nothing reads the question is not seen: its own seed covers again", and the other order by "a subject change seen only by the next read spends the seed for good". |
| 3 | An end-to-end test through `QadiProvider` shows a seed hydrated for one subject is never shown to a provider whose subject differs; `QadiProvider.test.tsx` render-sequence tests unchanged (SEED-03) | VERIFIED | `QadiProvider.seed.test.tsx` adds rows: another subject from mount renders pending, change to another and back never shows the seed, sign-out, two StrictMode rows. `QadiProvider.test.tsx` is not in `git diff --stat` of `packages/react/test` (only 3 test files changed: the seed provider test, `SeedStanding.test.ts` new, `SeededQuestion.test.ts`). The one expectation change (liveness order array in `SeededQuestion.test.ts`) is the owner-approved one (103-CONTEXT.md, 2026-11-28); the removed-line scan in `103-CLOSE.md` shows 3 removed lines and I found no other changed assertion. |
| 4 | The pure spend rule sits in a file the React mutation gate measures, and the touched files' Stryker scores do not fall (SEED-03) | VERIFIED | The rule is the new `packages/react/src/SeedStanding.ts`; `stryker.react.mjs` lists it (line 70). `103-mutation-base.json`: `SeededQuestion.ts` 91.94. `103-mutation-close.json`: 93.55 (higher). `103-mutation-floor.json` (re-measured after the review's IN-01 rewrite): `SeedStanding.ts` 30 killed, 0 survived, 0 open, score 100. Not re-run by me (Stryker is out of scope of `check:pr`); relied on the committed JSON, whose heads and counts are consistent with the later diffs (only comments changed in `SeededQuestion.ts` after the close head). |
| 5 | INV-QD-022 and BEH-QD-151 restated, `DECISION_READ_BUDGET` unchanged (SEED-04) | VERIFIED | `spec/invariants.md` Rev 1.243: INV-QD-022 retitled "...and is read only by that subject" with the read half stated. BEH-QD-151 restated in `spec/behaviors/19-hydration.md` Rev 1.33, BEH-QD-845 new, BEH-QD-517 restated. `git diff` of `scripts/check-house-style.mjs`, `AGENTS.md` is empty, so no budget moved; `SeededQuestion.ts` stays at its budgeted count of 2 and `SeedStanding.ts` touches no `AsyncResult` token. |

**Score:** 4/5 truths verified (truth 2 held for a human decision; 0 behavior-unverified).

### Cross-subject safety, traced independently of the SUMMARYs

I traced `stepSeed` over every cell. The reader reads `get(subject)` on each build, and the subject check happens before the answer check, so:

- subject Y from mount, seed for X, standing `Unclaimed`: spent, never served.
- X seen (`Held`), then Y or `undefined`, observed or not at the time of the change: the next build that sees Y, or the signed-out state, spends it. A hidden gate does not help another subject, because the first build after a change compares the current id with the seed's id.
- X seen, unobserved sign-out and sign-in as Y: first build sees Y, spent.
- `Unclaimed` with the subject `undefined`: the seed is served (the first frame it exists for), as SEED-02 requires.
- A late grant after the registry saw another subject (`open` keeps `Unclaimed` when no seed is held) is the one theoretical hole; grants are given only at registry creation (`RegistryOwner.ts:62-64`) and `reset` clears the node, so it is unreachable in production. Confirmed by reading `RegistryOwner.ts`, `QadiProvider.tsx` and `seededIn`.

So the only way a seed is read again after the reader missed a transition is the same-id return, never another subject.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/react/src/SeedStanding.ts` | pure closed standing table | VERIFIED | 81 lines, table-indexed dispatch (AGENTS.md section 5a third form), no `switch`, no cast |
| `packages/react/src/SeededQuestion.ts` | `read` applies it | VERIFIED | imports `stepSeed`; `read` subscribes the subject and applies `step.next`/`step.announce` |
| `packages/react/test/SeedStanding.test.ts` | every cell | VERIFIED | new file, passes |
| `packages/react/test/SeededQuestion.test.ts`, `QadiProvider.seed.test.tsx` | RED rows, kept rows, provider rows | VERIFIED | pass |
| `.changeset/react-seed-read-only-by-its-own-subject.md` | `@qadi/react` patch | VERIFIED | one file, front matter exactly `"@qadi/react": patch`, wording carries the narrowed rule |
| `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md` | ADR with AX-03 table | VERIFIED | table names `Hydration.dehydrate` and `Hydration.hydrate` with `effect/reactivity/Hydration.ts:94` and `:166` and says why they do not fit; dated 2026-11-28 amendment states the narrowing |
| `stryker.react.mjs` | lists the new module | VERIFIED | line 70 |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `SeededQuestion.ts` `read` | `SeedStanding.ts` `stepSeed` | import and call per build | WIRED |
| `read` | registry subject atom | `get(subject)`, subscribed | WIRED |
| `seedState` | registry | `WeakMap<AtomRegistry, SeedState>` | WIRED (survives reader removal and `reset`, pinned by the recycle row) |

### Data-Flow Trace (Level 4)

`current?.id` flows from the registry's subject atom, `seeded?.subjectId` from the grant node, `answered` from the freshly computed `AsyncResult`. No hardcoded or static source. FLOWING.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| React suite incl. new rows | `pnpm vitest run packages/react < /dev/null` (repo root) | 46 files, 757 tests passed | PASS |
| Structural scan of added src lines | grep for `switch (`, `fnUntraced`, `!`, `any`, `async`/`await`, `console.`, `process.env`, ambient clock, `Record<string, unknown>`, `Stryker disable`, module `let`/`var`, ` as ` | one hit, line 20 of the added lines, doc-comment prose ("answers in the same build as a subject change") | PASS (no code hit) |
| Plan/phase/requirement ids in shipped src, tests, changeset, website | grep over the diff of added lines | no hits | PASS |
| Commit order | `git log --reverse` on `packages/react/{src,test}` | both RED test commits precede `fix(103-04)` | PASS |
| Forbidden paths | `git diff --name-only` for `milestones`, `config.json`, `state.json` | none | PASS |

I did not re-run `pnpm check:pr`; the orchestrator reports exit 0 (18 of 19 steps) after the review fixes, and `103-CLOSE.md` lists the steps. I did not re-run Stryker.

### Probe Execution

Step 7c: SKIPPED. No probe-based verification is declared by the phase.

### Requirements Coverage

Every requirement ID of the phase appears in at least one PLAN's `requirements:` frontmatter and in REQUIREMENTS.md; none is orphaned.

| Requirement | Source plan | Status | Evidence |
| ----------- | ----------- | ------ | -------- |
| SEED-01 | 103-02, 103-04 | SATISFIED | RED evidence recorded; rows green |
| SEED-02 | 103-04, 103-05 | SATISFIED WITH LIMIT | All named cases hold; the "X to Y to X never brings the seed back" bullet holds only when a read observed the leave (human item) |
| SEED-03 | 103-05, 103-08 | SATISFIED | provider rows, rule in a mutation-gated file, scores not lower |
| SEED-04 | 103-06 | SATISFIED | INV-QD-022, BEH-QD-151 restated; budget unchanged |
| AX-01 | 103-09 | SATISFIED (orchestrator-reported) | `check:pr` exit 0 after the review fixes; not re-run by me |
| AX-02 | 103-01, 103-03, 103-06, 103-08 | SATISFIED | ADR-QD-217, CCR-QD-496, BEH-QD-845 reserved and written; no INV reserved (INV-QD-022 restated in place) |
| AX-03 | 103-03, 103-04 | SATISFIED | ADR table with `file:line` |
| AX-04 | 103-04, 103-09 | SATISFIED | my own scan matches `103-CLOSE.md` |
| AX-05 | 103-01, 103-05, 103-08 | SATISFIED | scores as above; coverage per `103-CLOSE.md` (react 99.55 statements) |
| AX-06 | 103-02, 103-04 | SATISFIED | RED first, text recorded |
| AX-07 | 103-07, 103-09 | SATISFIED | one patch changeset; `index.ts`, `spec/overview.md` unchanged (no export added) |
| AX-08 | 103-02, 103-07, 103-09 | SATISFIED | no ids in shipped files; nothing pushed, released or merged; no milestone path touched |

### Anti-Patterns Found

None blocking. The one grep hit is prose in a doc comment. No TBD/FIXME/XXX debt markers in the phase's src diff.

### Prior-phase regression check (Phase 102)

`102-VERIFICATION.md` is `passed` with one owner override (CKEY-04). Phase 103's src diff touches only `packages/react/src/SeedStanding.ts` and `SeededQuestion.ts`; no `@qadi/core` file changed, so the cache key work of Phase 102 cannot regress from this phase. The full react suite and (per the orchestrator) `check:pr` pass.

### Deferred Items

| # | Item | Addressed In | Evidence |
| - | ---- | ------------ | -------- |
| 1 | One-frame render window where the provider's subject prop is Y but the registry still holds X, so a not-yet-spent seed for X can render in that frame | Phase 104 | Roadmap Phase 104 SUBJ-02: "While the provider's subject prop and the registry's subject differ, every surface reports Rechecking, for every outcome other than Pending" |

### Owner Decision (2026-11-28)

The owner chose to make the rule literal: an unobserved X to Y to X must also spend the seed. The item below is now a gap for gap-closure plans, not an override.

### Former Human Verification Item

#### 1. Accept or reject the narrowed "never comes back" rule

**Test:** Read ADR-QD-217's 2026-11-28 amendment and the "stepped when its question is read" describe in `SeededQuestion.test.ts`, then decide.
**Expected:** Either accept, in which case record it as an override, or ask for the runtime closure.
**Why human:** The roadmap and SEED-02 say "X to Y to X never brings the seed back". The shipped rule is "a spend is what a read of the question sees". The difference is a same-id stale cover of X's own first frames, which can occur only when no gate reads the question during the change; no other subject is reachable. The weakening was decided autonomously (103-REVIEW-DISPOSITION.md WR-01), so it carries no owner acceptance.

If accepted, add to this file's frontmatter:

```yaml
overrides:
  - must_have: "X to Y to X never brings the seed back (SEED-02, roadmap success criterion 2), read as: a spend is what a read of the question sees"
    reason: "An unobserved subject change made and undone leaves X's own seed readable by X only; no other subject can read it, and X's own first answer supersedes it. Closing it needs a per-question subscription or a registry-side event, judged not worth the machinery (ADR-QD-217 amendment 2026-11-28, CCR-QD-496)."
    accepted_by: "owner"
    accepted_at: "<ISO timestamp>"
```

### Gaps Summary

No BLOCKER. One WARNING held for a human decision (the literal wording of SEED-02's third bullet versus the narrowed rule). Everything else in the roadmap contract, the 12 requirement IDs, the spec records and the gates checks out against the code, not the SUMMARYs.

---

_Verified: 2026-11-28_
_Verifier: Claude (gsd-verifier)_
