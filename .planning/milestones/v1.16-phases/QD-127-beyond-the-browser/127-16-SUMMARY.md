---
phase: QD-127-beyond-the-browser
plan: 16
subsystem: devtools-ui
tags: [status-strip, upstreams, mount-options, cliText, gate-14-consumer]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: cliText.upstreamsStrip and cliText.upstreamsDescription (plan 02), the CLI's upstream labels (plans 11 to 15)
provides:
  - "MountDevtoolsOptions.upstreams (the eighteenth option): the labels of the upstreams a CLI-served dock reads, validated, at most MAX_UPSTREAMS (16)"
  - "StripItemId 'upstreams' directly after source, Muted, words and description from cliText, drawn only from two labels"
  - "StripItem.description, painted by the dock as a visually hidden span and mirrored in title, for any item that has one"
  - "IslandSessions.upstreams, a mount store set by configure, so the labels never reach the model"
affects: [plan 19 (the served page hands upstreams from /qadi-cli/config), the spec plan that moves BEH-QD-963 to eighteen options]

requirements-completed: [DVCLI-03]

actuals:
  tokens: 18000
  tasks: 3
  commits: 3
plan_head_before: bcdfdc440c9e72b4ea960b7ff3ee5d5bfdb25f56
plan_head_after: 7b9322fb84743e45dfa8ebb25cea36f6c3db1d19

tech-stack:
  added: []
  patterns:
    - "a presentation-only option goes through a mount-owned external store (like onInvalidate and testExport), is stripped from modelInputsOf, and reaches a panel through IslandSessions"
    - "an item's description is a StripItem field painted as a visually hidden span and mirrored in title, so a component paints and decides nothing"

key-files:
  created: []
  modified:
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/state/StatusStrip.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/test/Mount.test.ts
    - packages/devtools-ui/test/Options.test.ts
    - packages/devtools-ui/test/state/StatusStrip.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - packages/devtools-ui/README.md
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md

key-decisions:
  - "The mount's upstream bound is 16 (MAX_UPSTREAMS in Options.ts): the CLI sets no bound of its own on its upstreams (no limit exists in packages/cli/src), so the island states one and records it in ADR-QD-249 section i"
  - "The labels are held in a mount store and never reach the model: they change what the strip says and nothing else, and a configure replaces them without rebuilding the dock"
  - "The item is built in stripItems from StripInput.upstreams; Shell.tsx adds no word and no condition beyond painting an item's description, so the renderer decides nothing (INV-QD-478)"

requirements-completed-note: "DVCLI-03 is not marked complete here; the orchestrator marks it at phase close"

duration: 15min
completed: 2026-12-11
---

# Phase 127 Plan 16: The upstreams strip item Summary

**A CLI-served dock reading two or more upstreams now says so on its status strip: an `upstreams` item after `source`, muted, reading `{n} upstreams · grants from upstream 1 of {n}` with the labels as a hidden description mirrored in `title`, fed by a new validated `MountDevtoolsOptions.upstreams`.**

## Performance

- **Duration:** about 15 min
- **Started:** 2026-12-11T04:05:00Z
- **Completed:** 2026-12-11T04:20:00Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments

- `MountDevtoolsOptions.upstreams?: ReadonlyArray<string>`: validated (a non-array, a non-string label, or more than `MAX_UPSTREAMS` = 16 labels is refused with an `Error` naming the field), kept out of `modelInputsOf`, held in a mount store that `configure` rewrites, and passed to the strip through `IslandSessions.upstreams`.
- `StripItemId` gains `upstreams`, directly after `source`, `Muted`, words and description from `cliText.upstreamsStrip` and `cliText.upstreamsDescription`; it is absent for no labels, an empty list and one label, so every host page and a one-upstream dock keep today's strip and every existing strip assertion is untouched.
- The dock paints an item's `description` as a `qd-visually-hidden` span and as `title` for any item that has one (only this item does); no word was written in `packages/devtools-ui/src`.
- Pins: `surface.tst.ts` names the eighteenth key and its type; gate 14's island consumer (`node scripts/check-package-install.mjs`) compiles an `upstreams` option against the packed types; the overview row, the README option table and ADR-QD-249's planner's choices name the option and its bound.

## Task Commits

1. **Task 1: the tracer, two labels end to end** - `762552ae0` (feat)
2. **Task 2: presence, validation, existing strip expectations untouched** - `876bd29d4` (test)
3. **Task 3: the type pin, the gate-14 consumer line and the overview row** - `7b9322fb8` (test)

**Plan metadata:** the docs commit that follows this file (docs: complete plan).

The tracer's own verify (`Mount.test.ts`, `tsc -b packages/devtools-ui`, `node scripts/check-house-style.mjs`) was re-run end to end before Task 2 and passed; the gate was `end-of-phase` with an automated-only verify, so no checkpoint was raised.

## Files Created/Modified

- `packages/devtools-ui/src/Options.ts` - the `upstreams` option, `MAX_UPSTREAMS`, its validation; "seventeen" became "eighteen"
- `packages/devtools-ui/src/Mount.ts` - the `upstreams` store, `IslandSessions.upstreams`, `modelInputsOf` drops it, `configure` rewrites it
- `packages/devtools-ui/src/state/StatusStrip.ts` - `upstreams` in `StripItemId`, `StripItem.description`, `StripInput.upstreams`, `StripSources.upstreams`, `upstreamsItem`
- `packages/devtools-ui/src/dock/Shell.tsx` - reads `sessions.upstreams`; paints an item's description and `title`
- `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` - the Effect UI wrapper's one arg per option gains `upstreams`
- `packages/devtools-ui/test/Mount.test.ts`, `test/state/StatusStrip.test.ts`, `test/Options.test.ts` - new cases beside the existing ones
- `packages/devtools-ui/test/surface.tst.ts` - the key list and the option's type
- `scripts/check-package-install.mjs` - `islandUpstreams` in gate 14's island consumer
- `spec/overview.md` (1.280), `spec/decisions/249-...md` (1.4), `packages/devtools-ui/README.md` - the option and its bound

## Decisions Made

- The upstream bound is 16, stated in `MAX_UPSTREAMS` and recorded in ADR-QD-249, because the CLI has no bound of its own to reuse (the plan's flagged assumption).
- The labels bypass the model: they are mount-owned presentation state like `onInvalidate` and `testExport`, so a `configure` that changes them rebuilds nothing.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Effect UI wrapper's per-option args**
- **Found during:** Task 1
- **Issue:** `devtoolsMount`'s `optionArgs` is a mapped type over `keyof MountDevtoolsOptions`, so the new option was a compile error there (the plan's files list omitted it).
- **Fix:** added `upstreams: arg<"upstreams">(Array.isArray)`.
- **Files modified:** `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts`
- **Verification:** `tsc -b packages/devtools-ui`, `pnpm typecheck`, `pnpm test:tstyche` (whole repo) exit 0.
- **Committed in:** `762552ae0`

**2. [Rule 2 - Missing critical] The option's documentation outside the plan's files**
- **Found during:** Task 3
- **Issue:** the README's option table and the ADR's planner's choice (the flagged assumption said the bound is recorded in ADR-QD-249) still said seventeen options and named no bound.
- **Fix:** README row and count, ADR-QD-249 bullet; `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` and `node scripts/check-api-surface.mjs` pass.
- **Files modified:** `packages/devtools-ui/README.md`, `spec/decisions/249-...md`
- **Committed in:** `7b9322fb8`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing documentation)
**Impact on plan:** both necessary for a coherent change; no scope creep.

### Owner-approved expectation change, standing item (8)

`packages/devtools-ui/test/surface.tst.ts` (created at `26fe45da2`, present at the phase base): the two pins that list `MountDevtoolsOptions`' keys and `devtoolsMount`'s args gained `"upstreams"`, and their titles say "eighteen" instead of "seventeen" and cite ADR-QD-249. Each adds one planned member to a closed union and weakens nothing.

## Issues Encountered

None.

## Known Stubs

None.

## Carry for later plans

- **The behavior docs still count seventeen.** `spec/behaviors/37-devtools-presets.md` (BEH-QD-963's title, anchor, code fence and "exactly the seventeen options" requirement, and BEH-QD-964's neighbour at line 444, "take the seventeen options"), `36-devtools-island.md` line 104 and `40-devtools-exploring.md` lines 177 to 203 name seventeen options, with anchors that other documents link to. Plan 16 moved the overview, README and ADR only, because renaming a BEH title and its anchors is wider than this plan's files; the spec plan should move BEH-QD-963, BEH-QD-1059's mount sentence (the strip item and `upstreams`) and the traceability rows together.
- **Plan 19:** the served page hands `upstreams` from `/qadi-cli/config`'s labels (`UpstreamUrl.label` only, T-127-70); pass them as `upstreams` to `mountDevtools`.
- A change to the strip's items must also move the "is one ordered list" tests only when `upstreams` is handed; today's order is unchanged.

## Threat Flags

None. The option carries labels the host (the CLI) supplies; validation refuses non-strings and more than 16, and the strip paints them as text nodes and a `title`.

## Self-Check: PASSED

- Files modified exist and the three commits are in `git log` (`762552ae0`, `876bd29d4`, `7b9322fb8`).
- `grep -n '"upstreams"' packages/devtools-ui/src/state/StatusStrip.ts` prints the union member; `grep -n upstreams scripts/check-package-install.mjs` prints the consumer lines.
- `git diff --numstat <phase base> -- packages/devtools-ui/test/state/StatusStrip.test.ts` shows 69 added and 0 deleted.
- Task verifies, the whole devtools-ui suite (160 files, 2223 tests), `pnpm test:tstyche packages/devtools-ui`, `pnpm build`, `pnpm spec:api` (gate 13, `node scripts/check-api-surface.mjs`) and `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`) pass; `pnpm typecheck` and `pnpm test:tstyche` over the whole repo exit 0.
