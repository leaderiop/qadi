---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
verified: 2026-11-28T06:48:42Z
status: human_needed
score: 5/5 must-haves verified
covered_files:
  - .changeset/react-seed-read-only-by-its-own-subject.md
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
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-10-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-10-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-11-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-11-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-12-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-12-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-13-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-13-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-14-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-14-SUMMARY.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-15-PLAN.md
  - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-15-SUMMARY.md
  - apps/website/src/content/docs/docs/packages/react/hydration.md
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/RegistryOwner.ts
  - packages/react/src/SeedStanding.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/SubjectAtom.ts
  - packages/react/test/QadiAtoms.test.ts
  - packages/react/test/QadiProvider.seed.test.tsx
  - packages/react/test/RegistryOwner.test.ts
  - packages/react/test/SeedStanding.test.ts
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/SubjectAtom.test.ts
  - spec/README.md
  - spec/behaviors/19-hydration.md
  - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
covered_digest: "v4:sha256:006d84c73ea0af2ee17400dfc9dcb46ab674645c34e3d7cb1426202fdaf61610"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 4/5
  gaps_closed:
    - "X to Y to X never brings the seed back (SEED-02, roadmap success criterion 2), including a change made and undone while nothing reads the question"
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "An atom set whose grants a registry was built with, but which the provider had not yet committed, does not see a subject change made while another atom set was the provider's. Swapping to it later serves its seed for X after the registry held Y."
    category: other
    reason: "Found by a scratch probe at HEAD bc6b4e18: built with atoms=A and initialValues=hydrate(B), commit A X, A Y, A X, then B X; the B seed is served (P1 served: true). The record is per atom set and RegistryOwner carries only sets it was built from or committed (RegistryOwner.ts:84, :100). It needs two misuses together: initialValues hydrated through a different atom set than the provider's first `atoms`, then an `atoms` swap, which is already reported as `atomsReplaced`. Only the seed's own subject X can read it, so this is not a cross-subject leak. Routed to the owner as the human item below. Close it, or state it as a third residual next to the two already listed."
    evidence_status: "deterministic probe (scratchpad Probe.test.ts, P1); not a committed test"
human_verification:
  - test: "Decide on the uncarried-atom-set residual (advisory 1). The repro: a provider built with `atoms={A}` and `initialValues` hydrated through atom set B, then subject X to Y to X, then `atoms={B}`. Afterwards B's seed for X is served."
    expected: "Either accept it as a stated residual, by naming it beside the other two in ADR-QD-217's 1.5/1.6 note and BEH-QD-845's out-of-scope paragraph (an override is then valid), or ask for it to be closed. Closing it means a record per registry that does not depend on which atom set was carried."
    why_human: "BEH-QD-845's MUST ('a registry that has held a defined subject with another id ... MUST spend the seed') is literally broken on this path. The path needs a host misconfiguration plus a reported atoms swap, and only the seed's own subject can read the seed. Whether that is an acceptable residual under 'Make it literal' is the owner's call, not the verifier's."
---

# Phase 103: A hydration seed is never served to another subject (Verification Report)

**Phase Goal:** A server-rendered seed made for subject X is never shown to a provider whose subject is Y, nor to nobody after a logout, and once spent it never comes back.
**Verified:** 2026-11-28T06:48:42Z
**Status:** human_needed
**Re-verification:** Yes. This follows the gap closure (plans 103-10 to 103-15), the gap's code review fixes and the WR-01 follow-up (19fdeadb, b9c12de2, f002791b).

## Verdict

The gap is closed in the code, the tests and the spec. An unobserved X to Y to X, and an unobserved X to signed out to X, now spend the seed. This holds on a bare registry, through the provider, under StrictMode, across a recycle and across an atom-set swap and back. I traced it in the source and saw it in tests that pass at HEAD.

The narrowed rule is withdrawn everywhere it was stated as current. It survives only as dated history that is explicitly superseded.

All four previously verified must-haves still hold.

I found one new path, by a probe, that the record does not see: an atom set the provider had not yet committed, but whose grants the registry was built with. It needs two misuses together and reaches only the seed's own subject. It literally breaks BEH-QD-845's MUST, so I am routing it to the owner rather than calling `passed`. No BLOCKER.

## Gap closure: the failed truth and each `missing` item

| `missing` item | Status | Evidence |
| -------------- | ------ | -------- |
| A per-registry record of every subject held, kept eagerly from the registry, surviving a recycle, consulted by `read` | VERIFIED | `SeedStanding.ts:98-160`: `SubjectsHeld` is `None`/`One`/`Changed`. `holdSubject` treats a defined subject followed by `undefined` as `Changed`, and `Changed` absorbs everything. `spendsSeed` and `stepSeedIn` spend silently before the standing table. `SubjectAtom.ts:60-109`: a `WeakMap<AtomRegistry, SubjectsHeld>` per atom set, folded in the write (`:105`, every `set`/`update`/`modify`) and the build (`:98`). A write over a node emptied by a reset takes the record's one id as the previous subject (same line). `SeededQuestion.ts:223-237`: `read` reads `heldIn(get.registry)` after the subscribed `get(subject)` and calls `stepSeedIn`. Wiring: `QadiAtoms.ts:211` builds it and `:253` passes `heldIn` to every question. `RegistryOwner.ts:72-78` gives one initial entry for the subject atom. `RegistryOwner.ts:84, :100`: every commit writes the subject to every carried atom set. |
| Narrowed wording restored to the literal rule (ADR-QD-217, BEH-QD-845, BEH-QD-517, changeset, website, CCR-QD-496) | VERIFIED | ADR-QD-217 is Rev 1.6. Its 1.3 note states the literal rule and says "This note supersedes the one above, which stays as history". The 1.5/1.6 notes add one initial value, the sign-out after a reset, the pinned residual and the atom-set swap. BEH-QD-845's REQUIREMENT reads "... MUST spend the seed, whether or not a read of its question saw the change" (`19-hydration.md:463-469`), and its body states X to Y to X and X to signed out to X with no gate mounted (`:517-521`). BEH-QD-517's REQUIREMENT reads "... whether or not its question was read at the time" (`:420-428`). The changeset and the website (`hydration.md:134-138`) both say "whether or not a guard was reading that question at the time ... never comes back". The CCR-QD-496 row keeps the narrowed sentence in its first paragraph, but its "The gap: the literal rule" paragraph withdraws it explicitly; change history is exempt (AGENTS.md section 15). A grep of `spec`, `website`, `.changeset` and `packages/react` for the narrowed phrases finds nothing current outside the ADR's history note and that withdrawn CCR sentence. |
| Tests: unobserved X to Y to X and X to signed out to X spend; recycle and StrictMode keep it spent; mutation floor on the new code | VERIFIED | `SeededQuestion.test.ts:364-480`: the describe "a seed is spent by every subject its registry has held, whether or not its question was read at the time". The flipped row (`:372`) now ends `assert.isUndefined`. Other rows cover the sign-out and return (`:403`), the recycle (`:418`), the host read before a recycle, the refresh and the per-registry independence (`:463`). `QadiProvider.seed.test.tsx:313-362`: three provider rows, one under StrictMode. `SubjectAtom.test.ts`: 21 rows (set, update, modify, batch, reset, two initial values, two atom sets). `RegistryOwner.test.ts` RO17 to RO22. `103-RED-EVIDENCE.md` "## Gap" records 9 RED failures on the base, with both test commits before any src edit. Mutation: `103-mutation-floor-gap.json` (head 7f7c7dc0) has `SeedStanding.ts` 61 killed and `SubjectAtom.ts` 14 killed, 0 survived, 0 no-coverage. `git diff 7f7c7dc0 HEAD` on both files is empty. `103-mutation-gap-close.json` has `SeededQuestion.ts` at 93.55, tying its phase close, and `QadiAtoms.ts` at 100 against 89.47 at the gap base. `RegistryOwner.ts` at "30 killed, 0 survived" comes only from a commit message (b9c12de2) and the ADR, not a JSON record. All three files are in `stryker.react.mjs:72-74`. |

## Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Regressions RED on the base, green after (SEED-01) | VERIFIED (regression) | Unchanged since the first verification. The RED evidence and commit order still stand. `pnpm vitest run packages/react < /dev/null`, run by me at HEAD: 840 tests passed. |
| 2 | `read` spends on another id and on defined to `undefined`; `undefined` from mount serves; X to Y to X never brings the seed back (SEED-02) | VERIFIED | Previously PARTIAL. I traced every path a provider takes: built with one atom set, a commit on every change, and a swap and back. For X to Y to X with no reader, the commit of Y folds `One X` to `Changed`, and the next build of `read` sees `spendsSeed(Changed) = true` and spends. For X to `undefined` to X: `Changed`. For `undefined` from mount then X: `None` to `One X`, so the seed is served. For `undefined` from mount then Y: `One Y` spends. Pinned by the tests above. My scratch probe agreed: P2 (X, Y, X through `makeRegistryOwner`, nothing read) is not served, P4 (`undefined`, X, `undefined`, X) is not served, and the P3 control is served. One literal exception sits outside the provider's intended use (advisory 1, human item). |
| 3 | E2E through `QadiProvider`; `QadiProvider.test.tsx` render sequences unchanged (SEED-03) | VERIFIED (regression) | `git diff --stat 03fa8a9f^ HEAD -- packages/react/test/QadiProvider.test.tsx` is empty. `QadiProvider.seed.test.tsx` has three new provider rows for the unobserved change, all passing. |
| 4 | Spend rule in a mutation-gated file; touched files' scores do not fall (SEED-03) | VERIFIED (regression) | As above. No touched file's score fell, and the floor files have 0 survivors. |
| 5 | INV-QD-022 and BEH-QD-151 restated; `DECISION_READ_BUDGET` unchanged (SEED-04) | VERIFIED (regression) | `spec/invariants.md` Rev 1.244 states the literal rule for INV-QD-022 and INV-QD-317. `git diff --stat 03fa8a9f^ HEAD -- scripts/check-house-style.mjs AGENTS.md packages/react/src/index.ts spec/overview.md` is empty. `SeedStanding.ts` and `SubjectAtom.ts` contain no `AsyncResult.` token. |

**Score:** 5/5 truths verified (0 behavior-unverified).

## Required Artifacts

| Artifact | Status | Details |
| -------- | ------ | ------- |
| `packages/react/src/SubjectAtom.ts` | VERIFIED | 110 lines. Imported by `QadiAtoms.ts:36` and used at `:211`. Mutation-gated. |
| `packages/react/src/SeedStanding.ts` | VERIFIED | `SubjectsHeld`, `holdSubject`, `spendsSeed`, `stepSeedIn`. Dispatch is `Match.tagsExhaustive`, hoisted to module scope. No cast, no `switch`. |
| `packages/react/src/SeededQuestion.ts` | VERIFIED | `read` calls `stepSeedIn(held, ...)` (`:237`). |
| `packages/react/src/QadiAtoms.ts` | VERIFIED | Passes `heldIn` to every question (`:253`). |
| `packages/react/src/RegistryOwner.ts` | VERIFIED | One subject entry (`:72-78`). The `carried` set is written on every commit (`:84`, `:100`). A recycle writes back the latest only (`:87-92`). |
| `packages/react/test/SubjectAtom.test.ts` | VERIFIED | New. Passes. |

## Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `SubjectAtom.ts` write/build | `SeedStanding.ts` `holdSubject` | `fold` | WIRED |
| `SeededQuestion.ts` `read` | record | `heldIn(get.registry)` then `stepSeedIn` | WIRED |
| `QadiAtoms.ts` | `SeededQuestion.ts` | `heldIn` input | WIRED |
| `RegistryOwner.ts` commit | every carried atom set's subject atom | `registry.set(each.subject, subject)` | WIRED |
| `QadiProvider.tsx:273` | `RegistryOwner.commit` | effect on `[owner, atoms, subject]` | WIRED |

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| React suite at HEAD | `pnpm vitest run packages/react < /dev/null` (repo root) | 840 passed | PASS |
| Unobserved X to Y to X through the owner | scratch probe P2 (separate vitest config, nothing in the repo written) | not served | PASS |
| `undefined`, X, `undefined`, X through the owner | probe P4 | not served | PASS |
| Control: X only | probe P3 | served | PASS |
| Atom set B, never carried, with grants given at build; X, Y, X under A; then swap to B | probe P1 | **served** | see advisory 1 |
| Anti-pattern scan of `git diff 9f8c6ad0 HEAD -- packages/react/src` | grep for debt markers, `switch (`, casts, `!`, `any`, async/await, console, ambient clock, Stryker disable, phase ids | only namespace-import lines match | PASS |
| Forbidden paths | `git diff --name-only 9f8c6ad0 HEAD` for milestones/config/state | none | PASS |

Merge gate: per the orchestrator, `pnpm check:pr` exited 0 at bc6b4e18 (18/18 steps, 7737 tests). I did not re-run it, and I did not run Stryker.

## Probe Execution

Step 7c: SKIPPED. The phase declares no `probe-*.sh`. The scratch probe above is a verifier spot-check, not a phase probe.

## Requirements Coverage

| Requirement | Status | Evidence |
| ----------- | ------ | -------- |
| SEED-01 | SATISFIED | RED evidence for the base and for the gap |
| SEED-02 | SATISFIED | Every case named, including the unobserved change, on every intended provider path. Literal exception: advisory 1 |
| SEED-03 | SATISFIED | Provider rows; mutation floors |
| SEED-04 | SATISFIED | INV-QD-022 and BEH-QD-151 restated; no budget moved |
| AX-01 to AX-08 | SATISFIED | As in the first verification. Gate exit 0 is reported by the orchestrator. No ids in shipped files. One patch changeset. No export added. |

## Anti-Patterns and Info

| File | Line | Finding | Severity |
| ---- | ---- | ------- | -------- |
| `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md` | 307 | The text says each commit writes "the committed set first", but since b9c12de2 the code writes in the order the sets were first carried (`RegistryOwner.ts:84, :100`). This does not affect safety, because every write is synchronous and each set has its own record. | Info (doc drift) |
| `spec/README.md` | 425 | The CCR-QD-496 row's ADR parenthetical stops at 1.5, though the header says Rev 1.6. Its gap paragraph says "one residual is stated and not pinned", which the code-review paragraph later corrects. | Info |
| scratch probe P1 | n/a | An uncarried atom set does not see a subject change (advisory 1) | Warning, routed to human |

No debt markers (TBD/FIXME/XXX) appear in the phase's src diff.

## Accepted residuals (judged, not re-raised)

- **An initial subject on a hand-built registry that nothing reads or writes before a `reset`.** Pinned by `SubjectAtom.test.ts:34` and stated in BEH-QD-845. The provider never takes this path: it gives one entry, and every commit writes the subject. Acceptable.
- **Writing a derived copy of the subject atom spends seeds.** This fails closed. It is stated in ADR 1.5. Acceptable.
- **The one-frame window after a prop change.** Deferred to Phase 104 (SUBJ-02). Unchanged.

## Deferred Items

| # | Item | Addressed In | Evidence |
| - | ---- | ------------ | -------- |
| 1 | One-frame render window: the provider's subject prop is Y while the registry still holds X | Phase 104 | SUBJ-02: "While the provider's subject prop and the registry's subject differ, every surface reports Rechecking" |

## Human Verification Required

### 1. Accept or close the uncarried-atom-set residual

**Test:** Build a provider with `atoms={A}` and `initialValues={hydrateDecisions(B, payloadForX, X)}`. Commit X, then Y, then X with atoms A. Then commit X with `atoms={B}`.
**Expected:** Under the literal rule, B's seed for X is not served. At HEAD it is served, because B's record never saw Y.
**Why human:** This is a literal breach of BEH-QD-845's MUST. It is reachable only when a host passes initialValues from an atom set other than the provider's first `atoms` and then swaps `atoms`, which already raises `atomsReplaced`. Only X can read the seed. Whether it is a third stated residual or must be closed is the owner's call under "Make it literal".

To accept it, state it as a residual in ADR-QD-217's note and in BEH-QD-845's out-of-scope paragraph, then add:

```yaml
overrides:
  - must_have: "X to Y to X never brings the seed back (SEED-02), for an atom set the provider never committed whose grants its registry was built with"
    reason: "Needs initialValues hydrated through another atom set than the provider's first atoms plus an atoms swap (reported as atomsReplaced); only the seed's own subject can read it; stated as a residual in ADR-QD-217 and BEH-QD-845."
    accepted_by: "owner"
    accepted_at: "<ISO timestamp>"
```

## Gaps Summary

The carried-forward gap is closed: the literal rule is implemented, wired, pinned by RED-first tests, mutation-floored and stated in the spec, changeset and website.

There is no BLOCKER and no regression. One WARNING is open for an owner decision: the uncarried-atom-set path, a double-misuse that reaches only the same subject. There are also two Info doc drifts in the ADR and CCR text.

---

_Verified: 2026-11-28T06:48:42Z_
_Verifier: Claude (gsd-verifier)_
