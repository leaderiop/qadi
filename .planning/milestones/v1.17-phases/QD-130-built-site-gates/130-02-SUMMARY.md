---
phase: QD-130-built-site-gates
plan: 02
subsystem: infra
tags: [website, astro, node-floor, merge-gate, self-check]

requires:
  - phase: QD-130 plan 01
    provides: scripts/lib/website-runtime.mjs (readBuiltPages) and scripts/check-website-links.mjs
provides:
  - "astroFloor, compareVersions, satisfiesFloor, runtimeVersion: the one reader of astro's Node floor, lifted from the site build gate"
  - "belowFloorNotice: the stated skip, a pure function"
  - "RUNTIME_SELF_CHECK (6 boundary cases) and runRuntimeSelfCheck, run by the link gate on every invocation"
affects: [QD-130 plan 03 (claims gate imports the same reader), QD-130 plan 04 (wires the gates into check)]

plan_head_before: cba55b29a07b5a3a9695a405b006618a7a332f3c
plan_head_after: a39230b8bfab8ea18fa3748c92f23ff16b340d7e

actuals:
  tokens: 2500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "known read failures returned as { problem } so each caller prints them under its own prefix; only a parsed floor can yield a skip"

key-files:
  created: []
  modified:
    - scripts/lib/website-runtime.mjs
    - scripts/check-website-build.mjs
    - scripts/check-website-links.mjs

key-decisions:
  - "astroFloor returns { problem } for the three known failures (astro absent, no engines.node, a range other than a bare >=X.Y.Z) and throws on anything else, so the site build keeps its own die() output byte-for-byte"
  - "belowFloorNotice is pure, so the boundary is planted without running an old Node; the site build gate does not run the runtime self-check, keeping its output unchanged"

requirements-completed: []  # SGATE-01/02 are marked by plan 130-04 after the full pnpm check, by owner rule

coverage:
  - id: D1
    description: "The site build and the link gate read astro's floor through one reader; the site build's output is unchanged"
    requirement: SGATE-01
    verification:
      - kind: e2e
        ref: "node scripts/check-website-build.mjs --explain diffed against the pre-lift capture (empty diff); pnpm website ends Complete!"
        status: pass
    human_judgment: false
  - id: D2
    description: "Below the floor the link gate states the skip and exits 0; a skip on a satisfying runtime fails the self-check on every run"
    requirement: SGATE-02
    verification:
      - kind: e2e
        ref: "node scripts/check-website-links.mjs prints 'website-runtime: self-check passed (6 cases)'; the inverted comparison reports the 22.12.1 case"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-05
status: complete
---

# Phase QD-130 Plan 02: One astro-floor reader, planted skip boundary Summary

**Astro's Node floor is read once, in `scripts/lib/website-runtime.mjs`, by both the site build and the link gate; the link gate states the same skip below the floor and proves its boundary with six planted cases on every run.**

## Accomplishments

- Lifted the manifest resolution, the `engines.node` check, the bare `>=X.Y.Z` parse, `compareVersions`, `satisfiesFloor` and the runtime split out of `check-website-build.mjs` (moved, not copied: `grep -c "FLOOR_PATTERN\|createRequire\|no longer declares engines.node"` on it prints 0). Its doc comments, matrix parse, `--explain`, skip line and build stay.
- `--explain` diff against the capture taken before editing: empty. Both runs print the same four lines (`floor: >=22.12.0 (read from <…>/astro/package.json)`, legs `22.12.0` and `26` as build, `verdict: build`). `pnpm website` ends `[build] 46 page(s) built in 2.87s` / `[build] Complete!`.
- The link gate reads the floor from `apps/website`; a problem prints `website-links: <problem>` and exits 1, a below-floor runtime prints `website-links: Node X is below astro's floor (...); skipped.` and exits 0. On this Node 26 runtime it scans.
- Gate lines on the real run: `website-links: self-check passed (13 cases)`, `website-runtime: self-check passed (6 cases)`, then `website-links: 46 page(s), 3369 internal link(s) resolve, 915 fragment(s) found, 41 docs page(s) reached from the sidebar (floor 2500)`, exit 0.
- Six planted cases around floor 22.12.1: 22.12.1, 22.12.2 and 23.0.0 scan; 22.12.0, 22.11.9 and 21.99.99 skip. A table with no skip case reports `no planted case`.

## One-time bite proof

With `satisfiesFloor` changed from `>= 0` to `> 0` the link gate printed `website-links  [runtime-self-check] planted case "the floor itself" was not judged as planted (6 cases)` (the 22.12.1 case) and exited 1. The comparison was restored before the commit.

## TDD

Task 2 is `tdd="true"` but, as the plan states, the behaviour (`belowFloorNotice`) already existed from Task 1, so the table was written against working code and passed first. The RED evidence is the inverted-comparison run above (the target case failed on its planned assertion, none through a crash), and no `test(...)` commit exists for it. `workflow.tdd_mode` is not enabled, and the plan type is `execute`, so no gate-compliance violation applies.

## Task Commits

1. Task 1 (tracer): `499ec082` refactor(130-02): one astro-floor reader for the site build and the link gate
2. Task 2: `a39230b8` feat(130-02): planted boundary check for the built-site skip

Tracer feedback gate: `<verify>` re-run end to end after the lift (explain diff empty, `pnpm website` Complete!, link gate scans) before expanding to Task 2.

## Deviations from Plan

None - plan executed exactly as written. (The `// 1.`, `// 3.` section headings in `check-website-build.mjs` now skip a number because section 2 moved; left as is, the plan said to move only code.)

## Authentication Gates

None.

## Issues Encountered

None. `node scripts/check-dod-table.mjs` still prints `dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve`; oxlint is clean on the three scripts. No v1.16-owned file was edited.

## Known Stubs

None.

## Threat Flags

None. No new network, auth or file-access surface; the floor read opens one dependency manifest as before.

## Next Phase Readiness

Plan 03's claims gate can import `astroFloor`, `belowFloorNotice` and `runtimeVersion` from `scripts/lib/website-runtime.mjs`. SGATE-01/02 are not marked; plan 04 does that.

## Self-Check: PASSED

- Modified files exist: `scripts/lib/website-runtime.mjs`, `scripts/check-website-build.mjs`, `scripts/check-website-links.mjs`.
- Commits `499ec082`, `a39230b8` are ancestors of HEAD.
