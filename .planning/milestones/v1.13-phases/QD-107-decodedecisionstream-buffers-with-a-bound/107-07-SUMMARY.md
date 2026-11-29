---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 07
subsystem: docs
tags: [changeset, upgrade-guide, devtools, capacity]

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 05's bounded reader and the ADR file reserved in plan 01 (ADR-QD-220)
provides:
  - patch changeset for @qadi/core and @qadi/devtools
  - one 0.13 upgrade-guide entry with a compiled After fence and the ADR link
  - capacity named on the website devtools page and the devtools README
affects: [107-11]

actuals:
  tokens: 1500
  tasks: 2
  commits: 1

plan_head_before: 89e271fb23e57cec45dc9ddb230b41bfbf4cf88c
plan_head_after: 090843775e0c3b625450c4395838142fafb5c5fa

key-files:
  created:
    - .changeset/decision-stream-reader-bounds-its-live-half.md
  modified:
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - packages/devtools/README.md

key-decisions:
  - "The upgrade entry cites ADR-QD-220, the id recorded in 107-01-SUMMARY.md (the plan's placeholder was <a>); the ADR file exists at spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md"
  - "Frames, not records, in all four texts, matching the shipped doc comment on sourceFromEventSource"

requirements-completed: []

duration: 8min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 07: Release notes for the bounded reader Summary

**A patch changeset, one 0.13 upgrade entry and one sentence on each devtools page tell a consumer that a reader keeps at most `capacity` live frames and the backlog is never truncated.**

## Commits

- `09084377` docs(107-07): a decision stream reader keeps at most capacity live frames (four files)

## What shipped

- `.changeset/decision-stream-reader-bounds-its-live-half.md`: `"@qadi/core": patch`, `"@qadi/devtools": patch`; names the option, the `DEFAULT_LOG_CAPACITY` (500) default, the silent oldest-first drop, the whole backlog, and the throw on a non-positive-integer capacity; ends with the upgrade-guide line; no id.
- `upgrading.md`: `## 0.13: a decision stream reader keeps at most capacity live frames` appended after the last 0.13 entry, no new release heading; `ts` Before fence, compiled `typescript` After fence (`devtoolsPath` from `@qadi/http`, `sourceFromEventSource` from `@qadi/devtools`, `capacity: 1_000`), closing ADR-QD-220 link.
- `devtools.md` and `packages/devtools/README.md`: one sentence each (README as its own short paragraph).

## Why `packages/http/README.md` is unchanged

Its one call builds a source from a URL and lists no options; adding `capacity` there would make it the only option that page shows. `git diff --quiet HEAD -- packages/http/README.md` holds.

## Verification

- `pnpm spec:examples`: 125 blocks compile. `pnpm spec:website-examples`: 85 blocks compile.
- The entry heading occurs once; no `## 0.14+` or `# ` heading was added.
- The changeset names no id (grep count 0); no added line names a decision, requirement, plan or phase id (count 0).
- No vitest, Stryker, pack or build ran; no process of either kind was running before each `pnpm` command.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- Created: `.changeset/decision-stream-reader-bounds-its-live-half.md` exists.
- Commit `09084377` is an ancestor of HEAD and names exactly the four plan files.
