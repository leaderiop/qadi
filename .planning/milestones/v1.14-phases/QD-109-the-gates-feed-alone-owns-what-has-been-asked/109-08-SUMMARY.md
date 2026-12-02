---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 08
subsystem: devtools
tags: [changeset, upgrade-guide, gate-14, cadence]
requires: ["109-07"]
provides:
  - "gate 14 proves the packed DEFAULT_QUESTIONS_INTERVAL_MILLIS, the eleventh dock prop and the supplied-list precedence"
  - "a Breaking @qadi/devtools minor changeset and a last 0.13 upgrade-guide section for the cadence move"
affects: [109-09, 109-10, 109-12]
status: complete
plan_head_before: 196f2d9f115c42e0b990a9020a190aa3802c3626
plan_head_after: 8fbfa107302aea6423df3fd43db5b2ccd4aff951
commits: 2
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["a probe in the packed consumer pins a source behaviour through the closed exports map"]
key-files:
  created:
    - .changeset/devtools-questions-own-cadence.md
  modified:
    - scripts/check-package-install.mjs
    - examples/nextjs-newsroom/src/client/Dock.tsx
    - .changeset/devtools-questions-is-a-dock-input.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - apps/website/src/content/docs/docs/packages/devtools.md
key-decisions:
  - "The supplied-list probe builds its policy outside the generator, because the probe's own `read` shadows the consumer's permission"
requirements-completed: []
duration: 15min
completed: 2026-12-01
---

# Phase 109 Plan 08: The cadence move reaches the packed artifact and the docs Summary

Gate 14 now proves the packed constant, the eleventh dock prop and the feed's supplied-list precedence, and a Breaking `@qadi/devtools` minor changeset plus a last 0.13 upgrade-guide section tell a host to set `questionsIntervalMillis`.

## Commits

- `228c308c` test(109-08): the packed dock carries the questions' own cadence and the feed's precedence
- `8fbfa107` docs(109-08): the questions' own cadence is a Breaking change, with its upgrade section

## What changed

- `scripts/check-package-install.mjs`: the consumer imports `DEFAULT_QUESTIONS_INTERVAL_MILLIS` and expects 2000; `dockProps` names all eleven props with `questionsIntervalMillis: 2_000`; a third feed in the `gated` probe is given a supplied list and a counting thunk and must report `Read` with the thunk called zero times.
- `examples/nextjs-newsroom/src/client/Dock.tsx`: comments only (eleven optional fields; the questions' own two-second schedule).
- `.changeset/devtools-questions-own-cadence.md` (new): `**Breaking.**` minor, the fix, the additive names, the upgrade-guide line.
- `upgrading.md`: the earlier 0.13 questions section's one false sentence corrected; new last section `## 0.13: the questions have their own cadence, and a stopped poll no longer hides them` with a compiling Before/After `tsx` pair and the ADR-QD-222 link (the file plan 109-09 writes).
- `devtools.md` and the pending `devtools-questions-is-a-dock-input.md`: no longer say the diagnostics cadence.

## Verification

- `node scripts/check-package-install.mjs`: 9 packages pack, resolve and authorize.
- `pnpm example`: 30 passed. `pnpm spec:website-examples`: 91 blocks compile. `pnpm website`: 45 pages built.
- `git grep` for "diagnostics cadence" / "diagnostics schedule" in the website, changesets and example: 0. Phase-internal ids added there: 0.
- `.changeset/config.json` untouched; no version, publish, push or PR command run.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The supplied-list probe's policy was built from a shadowed name**
- **Found during:** Task 1
- **Issue:** inside the `gated` generator a local `read` (the feed's snapshot) shadows the consumer's `read` permission, so `hasPermission(read)` failed to type-check.
- **Fix:** build `suppliedPolicy` before the generator.
- **Files modified:** scripts/check-package-install.mjs
- **Commit:** 228c308c

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- FOUND: .changeset/devtools-questions-own-cadence.md
- FOUND: 228c308c, 8fbfa107 (ancestors of HEAD)
