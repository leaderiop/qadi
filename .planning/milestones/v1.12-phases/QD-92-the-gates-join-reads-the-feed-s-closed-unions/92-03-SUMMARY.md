---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 03
subsystem: testing
tags: [madge, circular-imports, evidence, phase-check, scratch-clone]

requires:
  - phase: QD-92 plan 02
    provides: "92-check.mjs (madge-probe, variant, scratch-clean) and the evidence file"
provides:
  - "The three madge verdicts of the unions' home, run on scratch clones: (a) clean, (b) and (c) cycle as read"
  - "Every kept mode of 92-check.mjs seen failing once, in 92-RED-EVIDENCE.md"
affects: [QD-92 plans 04-16]

actuals:
  tokens: 40000
  tasks: 2
  commits: 2
plan_head_before: f9e84c18d7fd377202e10a46ad0c07f28444e65e
plan_head_after: 533c104686dff4d37b9ab1557fd4408e821efab9

tech-stack:
  added: []
  patterns: ["a probe or variant edit lives only in a scratch clone and is recorded with its diff hash, its run and its failing text"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "Probe (a) uses the three-name `./Gates.ts` type import for the feed (AskedQuestionLike, GateRegistryLike, GatesSnapshot) with the two reads as values; GateInstanceLike is left out because nothing left in the feed reads it (decided autonomously, per the orchestrator's note from plan 02)"
  - "gatesfeed-body-held and circular each have a second variant block: the first edit of each failed on an anchor or on a header line, so a second edit puts the failing text on the body difference and on madge's two cycles (decided autonomously)"
  - "The base variant resets the scratch clone softly to the parent of the planning anchor, so the working tree keeps the phase records the check reads (decided autonomously)"

requirements-completed: []

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 03: The madge probes and the phase check seen failing Summary

**Probe (a), the three declarations in `Gates.ts` imported by `GatesFeed.ts`, is clean on the whole `packages/*/src`; probes (b) and (c) cycle exactly as the research read them; every kept mode of the phase check has a recorded failing run.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
commits: 5dcd72e0 (docs(92-03): record the madge verdicts of the three homes), 533c1046 (docs(92-03): record the phase check seen failing)

## The three madge verdicts

Each is under `## Madge verdicts of the three homes` in `92-RED-EVIDENCE.md`, with its edit and madge's output verbatim.

| Probe | Edit (scratch clone at the plan's head) | Expected | Observed |
| ----- | ---------------------------------------- | -------- | -------- |
| (a) `### probe (a): the three declarations move into Gates.ts and GatesFeed.ts imports them` | `RegistryRead`, `AskedRead`, `GatesSnapshot` moved into `Gates.ts`; the feed imports the two reads as values and the snapshot as a type; `DockModel.ts` imports its three types from `./Gates.ts` | no cycle | no cycle (246 files) |
| (b) `### probe (b): Gates.ts imports GatesSnapshot from GatesFeed.ts as a type` | one type import and one use in `Gates.ts` | a cycle through `Gates.ts` and `GatesFeed.ts` | two cycles: `Diagnostics > Gates > GatesFeed` and `Gates > GatesFeed` |
| (c) `### probe (c): Gates.ts imports isUnsampled from DiagnosticsFeed.ts` | one value import and one use in `Gates.ts` | a cycle through `Gates.ts`, `DiagnosticsFeed.ts` and `Diagnostics.ts` | one cycle: `Diagnostics > Gates > DiagnosticsFeed` |

Probe (a) is clean, so the unions' home (declared in `Gates.ts`, imported by the feed) and the fold's boolean parameter stand, and no blocker is raised. A `### probe (a) note` block records that the probe used the three-name import list.

## Every kept mode seen failing

Evidence headings under `## Each mode seen failing`:

| Mode | How | Heading |
| ---- | --- | ------- |
| `scan-ids` | variant | `scan-ids: a requirement id in a comment of Gates.ts` |
| `scan-forbidden` | variant | `scan-forbidden: an as cast in Gates.ts` |
| `gatesfeed-body-held` | variant (twice) | `gatesfeed-body-held: one character changed in GatesFeed.ts below its import block`; `gatesfeed-body-held: one character changed inside makeGatesFeed` |
| `circular` | variant (twice: script and circular kind) | `circular: Gates.ts imports GatesSnapshot from GatesFeed.ts`; `circular: the cycles madge names for the same edit` |
| `trailers` | variant with `--message` | `trailers: a message carrying two trailer lines` |
| `commit` | variant | `commit: a subject of the table that no commit carries yet` |
| `unchanged` | variant | `unchanged: one character changed in the devtools barrel` |
| `base` | variant (clone soft-reset to the parent of `1f7af93d`) | `base: a clone whose planning anchor is not an ancestor` |
| `shape` | real run at `5dcd72e040` | `shape: real run at 5dcd72e040` |
| `golden-held` | real run | `golden-held: real run at 5dcd72e040` |
| `barrel` | real run | `barrel: real run at 5dcd72e040` |
| `pins` | real run | `pins: real run at 5dcd72e040` |
| `rows` | real run | `rows: real run at 5dcd72e040` |
| `changesets` | real run | `changesets: real run at 5dcd72e040` |
| `records --close` | real run | `records --close: real run at 5dcd72e040` |

`node 92-check.mjs shape` exits 1 at this head, naming `JoinInput`, `registryInput`, `askedInput`, `joinInputOf` and `JoinKey` held in `DockModel.ts`, as the plan expects. The scratch directory is removed (`scratch-clean --check` exits 0) and `git status --porcelain -- packages spec scripts` prints nothing.

## Deviations from Plan

None - plan executed exactly as written. Where the plan left a choice the key-decisions above record it, decided autonomously.

## Issues Encountered

- The first `gatesfeed-body-held` edit changed the inputs doc line, which is the check's own anchor, and the first `circular` variant run as a `script` quoted madge's header instead of its cycles. Both were kept as recorded and a second block each puts the failing text on the real difference.
- The real-run loop was first written with an unquoted `records --close` in zsh, which passed it as one word; it was rerun under bash and the block records that run.

## Known Stubs

None.

## Threat Flags

None. Every probe and variant edit lived in a scratch clone under the temporary directory's `qd92`, which is gone; the tree's `packages`, `spec` and `scripts` are unchanged.

## Next

Ready for 92-04 (the earlier-phase checks).

## Self-Check: PASSED

- `92-RED-EVIDENCE.md` holds the `## Plan 03`, `## Madge verdicts of the three homes` and `## Each mode seen failing` sections; commits 5dcd72e0 and 533c1046 are ancestors of HEAD, each holds exactly the evidence file and the one trailer (`commit` and `trailers` modes pass); `madge-probe a` passed with no cycle when run; `scratch-clean --check` exits 0.
