---
phase: QD-121-model
plan: 07
subsystem: devtools
tags: [gate-registry, devtools, join, key, collision, panel]

requires:
  - phase: QD-121-model
    provides: "plan 06's devtools tests on core's GateInstance and GateRegistry, and core's gateKeyOf and GatePolicy (plan 02)"
provides:
  - "gateGroups groups through one Map over gateKeyOf; GateGroup gains key (Option, none = unkeyable) and collided"
  - "an asked row joins by gateKeyOf(GatePolicy.Body({ policy }), resource) through a Map; instancesAsking(groups, key)"
  - "QuestionsSnapshot.groups, the declared policies reaching a Body group's label, and the panel's two flag markers"
affects: [QD-121 plan 20 (the BEH and the prose that restate the join and the snapshot)]

requirements-completed: [DVMOD-05]

actuals:
  tokens: 21000
  tasks: 2
  commits: 2

plan_head_before: ff085d02f0c76b5b34b7d8135cb0c0a00aa4dc83
plan_head_after: 2f10fd82e844458167ebd3b88a3afbab2983ec89

tech-stack:
  added: []
  patterns:
    - "A derived store's key holds only what its compute reads, and a field that cannot matter yet (declared names with no guard listed) is held as undefined so it moves nothing"
    - "A flag is a field on the group the join already builds, shown by the panel in a block of its own; a plain group renders nothing extra"

key-files:
  created:
    - packages/devtools/test/react/QuestionsPanel.key.test.tsx
    - .planning/phases/QD-121-model/121-07-base.sha
  modified:
    - packages/devtools/src/model/Gates.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/react/QuestionsPanel.tsx
    - packages/devtools/test/model/Gates.test.ts
    - packages/devtools/test/model/GatesKey.test.ts
    - packages/devtools/test/react/QuestionsPanel.gates.test.tsx
    - packages/devtools/test/react/questionsPanelInput.ts

key-decisions:
  - "QuestionsSnapshot carries `groups`, so the panel can show an unkeyable or collided group; an unkeyable guard joins no asked row and would otherwise be listed nowhere"
  - "joinQuestions and gateGroups take the declared policies (Catalogue.policies) as a trailing optional argument, so the one-argument call and its type pins are unchanged"
  - "The questions store's key holds the declared policies only while a guard is listed, so a catalogue change with no guard notifies nothing (DL16 keeps questions: 0)"

duration: 38 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 07: Key-based guard join Summary

**The dock joins every guard to its asked question by core's `gateKeyOf` through one `Map`; an unkeyable guard stands alone, a hash collision is flagged, labels follow the declared catalogue, and the panel shows both flags.**

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `2bb368d4` | `gateGroups` over `gateKeyOf`, the asked-row join through a `Map`, `GateGroup.key` and `collided`, `QuestionsSnapshot.groups`, the catalogue plumbed in `DockModel.ts`; `GatesKey.test.ts` tracer: a react `Body` guard and an effect-ui `Ref` guard on one question are one group joining one asked row through the dock model's questions store |
| 2 | `2f10fd82` | the unkeyable, collided and label rules tested, `instancesAsking(groups, key)`, row 2's edits, the panel's markers and `QuestionsPanel.key.test.tsx` |

The tracer's verify (`GatesKey`, the 48-row join characterisation, `GatesFeed`) passed before task 2.

## Expectation changes

Row 1 (the 48 join rows): `Gates.join.characterisation.test.ts` has an empty diff against the plan base (`git diff 121-07-base.sha -- ...` prints nothing). All 48 rows decide the same under key grouping.

**Row 2** (`packages/devtools/test/model/Gates.test.ts`):
- title: old "GROUPS A POLICY BUILT TWICE, because equality is structural", new "GROUPS A POLICY BUILT TWICE, because the key is the policy's reference identity". The comment gained "The key is the policy's hash, so a policy built twice is one key." The assertion (`groups.length === 1`) is unchanged.
- "finds the guards asking one question": old `instancesAsking(groups, readPolicy, undefined)`, new `instancesAsking(groups, keyOf(readPolicy, undefined))`. Expected `["a"]` unchanged.
- "distinguishes the resource-scoped question": old `instancesAsking(groups, readPolicy, { id: "x" })`, new `instancesAsking(groups, keyOf(readPolicy, { id: "x" }))`. Expected `["b"]` unchanged.
- "is empty for a question nothing is mounted for": old `instancesAsking(groups, isAdmin, undefined)`, new `instancesAsking(groups, keyOf(isAdmin, undefined))`. Expected `[]` unchanged.
- `keyOf` is one new local helper in that file, `Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy }), resource))`, so each call states `gateKeyOf` once. The file's header comment now says the group is keyed by the policy's hash.

**Shape adaptations to the snapshot decision** (`QuestionsSnapshot` gained a required `groups`; every compared value kept):
- `test/react/questionsPanelInput.ts`: the readout it writes by hand gains `groups: gateGroups(gates ?? [])`; its doc says so.
- `test/react/QuestionsPanel.gates.test.tsx`: the two hand-built `QuestionsSnapshot` literals gain `groups: []` (neither renders a group).

No other existing assertion changed. `Gates.tst.ts`'s `joinQuestions` pins are untouched and still hold, because the new parameter is a trailing optional one.

## The pinned colliding pair

Found by a one-off search over `hasPermission(permission("doc", "p-<n>"))` for `n` below 3 million (scratch test, deleted); the first collision is:

| Policy | `n` |
| ------ | --- |
| `hasPermission(permission("doc", "p-59829"))` | 59829 |
| `hasPermission(permission("doc", "p-1204976"))` | 1204976 |

Both hash to `3f3b5ebf`. `GatesKey.test.ts` and `QuestionsPanel.key.test.tsx` pin them as literals with a comment saying they were found by search, and `GatesKey.test.ts` asserts the pair is two policies (`Equal.equals` false) with equal `policyHashOf`, so a change to the hash fails there and not as a missing flag.

## Acceptance criteria

- `grep -c gateKeyOf Gates.ts`: 6 (at least 2). `grep -c collided Gates.ts`: 4 (at least 2).
- `.find(` / `.findIndex(` lines in `Gates.ts`, comments excluded: 2 at the plan base, 1 now (the one in `instancesAsking`).
- Characterisation diff against the base: 0 lines. "because the key is the policy's reference identity" in `Gates.test.ts`: 1.
- `git diff <base> -- pnpm-lock.yaml`: empty.

## Deviations from Plan

**1. [Rule 2 - Missing functionality] `QuestionsSnapshot` carries `groups`.** The panel renders asked rows with their guards underneath and no group, so an unkeyable guard (which joins no row) and a collided group had nowhere to show; the plan's "the panel shows the flags" and D-03's "the view says so" need the groups in the readout. Added `groups: ReadonlyArray<GateGroup>`, required, built by the join from the same list as `instances`. Files: `Gates.ts`, and the two fixtures listed above. The panel lists a flagged group in its own block (`qadi-flagged-groups`) with its guards, each marked "not keyable" or "hash collision" (accessible label the full sentence); plain groups render nothing.

**2. [Rule 1 - Bug avoided] The catalogue is in the questions store's key only while a guard is listed.** With the catalogue unconditionally in the key, `DockModel.listeners.test.ts` "DL16" (a configure that moves the catalogue) saw `questions: 1` where it expects `0`. Labels cannot move with no guard listed, so the key holds the declared policies only when the registry read lists at least one guard. DL16 is unchanged and passes. `DockModel.ts` also gains one `questions.refresh()` step in `configure` after the gates feed, so a catalogue that moves alone relabels the groups.

**3. `GatesFeed.ts` is not touched.** The plan lists it, but the join runs in `Gates.ts` over the feed's snapshot and nothing in the feed needed to change.

**4. Note: `pnpm check:pr` failed once at `pnpm example` on `examples/effect-ui-newsroom/test/Concurrency.test.ts`** ("50 interleaved renders ..."), the known flake. It passed alone, and a second full `pnpm check:pr` exited 0 (19 of 20 steps, mutation skipped by design).

**Total deviations:** 2 auto-fixed, 1 file not needed, 1 note. **Impact:** none on scope beyond the snapshot field, which plan 20's BEH must name.

## Verification

All pass at `2f10fd82`: `pnpm vitest run --project devtools` (123 files, 2293 tests), `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck`, `pnpm lint` (house style 761 files clean), `pnpm spec:api` (1067 exports documented, no public name added or removed), and `pnpm check:pr` (exit 0 on the second run, including `spec:package`, `spec:examples`, `spec:website-examples`, traceability and coverage).

## For plan 20

`spec/invariants.md` line ~5823 still says the questions store holds `joinQuestions(feed.getSnapshot())` and nothing else with the snapshot as its key. It is now `joinQuestions(feed, declaredPolicies)`, the key being the feed's snapshot and the declared policies while a guard is listed. No gate reads that sentence, so it is left for the prose pass. `QuestionsPanel.tsx`'s keying note still says "Atoms are keyed structurally"; no test pins it and the claim about atoms is still true.

## Known Stubs

None.

## Threat Flags

None. T-121-10 is mitigated: a group whose `Body` members are not `Equal.equals` is flagged `collided`, shown by the panel, and pinned with a real colliding pair. T-121-11 is mitigated: a `none` key joins no asked row and is shown alone, even when the asked row is on the same unkeyable resource. T-121-SC: nothing installed, lockfile unchanged.

## Self-Check: PASSED

- `packages/devtools/test/model/GatesKey.test.ts`, `packages/devtools/test/react/QuestionsPanel.key.test.tsx` and `.planning/phases/QD-121-model/121-07-base.sha` exist.
- Commits `2bb368d4` and `2f10fd82` are ancestors of HEAD; `git rev-list --count <plan_head_before>..HEAD` is 2.
