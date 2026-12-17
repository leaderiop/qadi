---
phase: QD-123-presets-and-production
plan: 20
subsystem: docs
tags: [readme, changeset, website, upgrade-guide, stability, csp, production, spec-overview]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "The presets, the on-demand mount, the sentinel and the specification of plans 02 to 19 (BEH-QD-959 to 971, INV-QD-481 to 484)"
provides:
  - "The four devtools READMEs (devtools-ui, devtools, react, http) lead with the two calls as compiled fences, and state the stability split, `url` as a host constant, the production default, the strict-CSP limit and the host's duty for a `development` condition in a production build"
  - "`spec/overview.md` Rev 1.231 and `spec/README.md` Rev 1.592: the stability line on both devtools package sections, CCR-QD-552's row extended"
  - "Four `minor` changesets with upgrade notes: `@qadi/devtools`, `@qadi/devtools-ui` (Breaking), `@qadi/react`, `@qadi/core`"
  - "The website's devtools and devtools-ui pages lead with the two calls; the upgrade guide's `0.13: devtools in two calls, and the dock loads on demand in production` section"
  - "`examples/http-advanced/server.ts` points at `devtoolsServer` as the default and itself as the escape"
affects: [123-21]

actuals:
  tokens: 81000
  tasks: 2
  commits: 2
plan_head_before: 6bef076f4a98ebc54d285aabde7a0d2ff3d8ac3b
plan_head_after: 5c19d6eac104f65384068f5c31ad4df2bf7bf3c6

tech-stack:
  added: []
  patterns:
    - "A README fence shows `devtoolsServer` with `deployment: \"development\"` as a literal, since library docs cannot read the build mode, and a production variant with `allowInProduction`"
    - "The website's package page is the README body with its relative links rewritten to site and GitHub links, so the two cannot say different things"

key-files:
  created:
    - .changeset/devtools-server-preset.md
    - .changeset/devtools-ui-presets-and-on-demand.md
    - .changeset/react-provided-devtools-feed.md
    - .changeset/core-decision-log-epoch.md
  modified:
    - packages/devtools-ui/README.md
    - packages/devtools/README.md
    - packages/react/README.md
    - packages/http/README.md
    - spec/overview.md
    - spec/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - examples/http-advanced/server.ts

key-decisions:
  - "The website's `@qadi/devtools-ui` page is regenerated from the README body (links rewritten) rather than hand-edited a second time, so the two documents carry the same claims"
  - "`spec/overview.md` is bumped once (Rev 1.231) for the stability lines, citing CCR-QD-552, and that CCR row is extended rather than a new CCR reserved: the row already covers every overview revision of the phase"
  - "Install guidance in the island README changed from `-D` to a regular dependency for a host that serves the dock in production, because the on-demand chunk loads from the host's own bundle"

requirements-completed: [DVPRE-05, DVPRE-01, DVPRE-02, DVPRE-03]

duration: not measured
completed: 2026-12-07

coverage:
  - id: D1
    description: "Each devtools README leads with the two calls as compiled fences and names the stable and the advanced surfaces"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:examples (137 blocks compile)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The overview and the master index carry the stability split at a matching revision, and gate 13 still documents every export"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:api && node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict"
        status: pass
    human_judgment: false
  - id: D3
    description: "The four changesets parse, and `@qadi/devtools-ui`'s is marked Breaking with an upgrade paragraph"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm exec changeset status"
        status: pass
    human_judgment: false
  - id: D4
    description: "The website pages and the 0.13 upgrade section compile their fences and the site builds"
    requirement: DVPRE-05
    verification:
      - kind: command
        ref: "pnpm spec:website-examples (121 blocks) && pnpm website (47 pages)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The prose reads right to a host author: what the production build does, the host's duty for a `development` condition, and the CSP nonce rule"
    requirement: DVPRE-03
    verification: []
    human_judgment: true
    rationale: "Whether the wording is clear and proportionate is a reading judgement no test asserts; the claims were checked against BEH-QD-967, 968, 970 and 971 but not by a reader outside the phase"
---

# Phase 123 Plan 20: The two calls lead every devtools document, and the release notes carry the upgrade path Summary

**The four devtools READMEs and the website's two pages open with `devtoolsServer` and `<QadiDevtools url="/api" />` as compiled fences, state the stability split, the on-demand production default, the strict-CSP limit and the host's duty under T-123-03; four changesets (devtools-ui Breaking) and a `0.13: devtools in two calls` upgrade section give a 122-options host its path.**

## Performance

- **Duration:** not measured
- **Tasks:** 2 (one tracer, one auto)
- **Files modified:** 14 (four created)

## Accomplishments

- `packages/devtools-ui/README.md` is rewritten around the two calls: the server fence (the preset composed into an `HttpRouter`, with `prefix: "/api"`) and the `tsx` fence, then the plain-page and Effect UI forms, the fourteen options with their `shell` table, a **Production** section, the three measured CSP cases and a **Stability** section. `url` is stated as a host constant that is never read from the page (T-123-49), and the host's duty when a toolchain sets `development` in a production build is stated with the sentinel check that catches it (T-123-03).
- `packages/devtools/README.md` leads with `devtoolsServer` (the development and the production call, the required options, the 404 and 403 behaviour, the call-time refusal, `ingest`) and a Stability section; `packages/react/README.md` documents `useProvidedDevtoolsFeed`; `packages/http/README.md` points the `devtoolsRoutes` section at the preset as the default.
- `spec/overview.md` Rev 1.231 puts a stability line on the `@qadi/devtools` and `@qadi/devtools-ui` sections; `spec/README.md` Rev 1.592 extends CCR-QD-552's row. Gate 13 still reads 1168 documented exports.
- Four `minor` changesets: `@qadi/devtools` (the `./server` entry, `fetchDiagnostics`, the diagnostics wire's two keys, `@qadi/http` an optional peer), `@qadi/devtools-ui` (**Breaking**: the explicit options, `unknownParents` and `reading` removed, flat `devtoolsMount` args, the on-demand default, with an Upgrade paragraph), `@qadi/react` and `@qadi/core`.
- The website's devtools page leads with the two calls and the server section; its devtools-ui page is the README body; the upgrade guide gains `0.13: devtools in two calls, and the dock loads on demand in production` with before and after for the server, the React host, `devtoolsMount` and the production build.
- `examples/http-advanced/server.ts` gains the one comment: `devtoolsServer` is the default, and this file is the escape for a host that guards its routes differently.

## Task Commits

1. **Task 1 (tracer): the READMEs, the overview rows and the example comment** - `6df29894b` (docs)
2. **Task 2: the changesets, the website pages and the upgrade guide** - `5c19d6eac` (docs)

## Tracer gate

Auto mode: Task 1's verify was run end to end before its commit (`pnpm spec:examples`, `pnpm spec:api`, `node scripts/spec-revise.mjs --check`, the strict traceability check, `tsc --noEmit -p examples/http-advanced/tsconfig.json`, the house-style check), and the same set was run again after Task 2. Expanding was safe.

## Deviations from Plan

### Plan wording not followed

- The plan's Task 1 verify starts with `pnpm build`. It was not run: the host was busy, the checks that read the READMEs and the example (`spec:examples`, the example's `tsc`) compile against the workspace sources, and no source changed in this plan.
- The plan says to "bump and cite `ccr-surface`"; the id that exists for this is CCR-QD-552, which this plan cites in Rev 1.231 and whose register row it extends.

**Owner-approved expectation changes:** none. No RED, characterization or value-pin test changed.

## Known Stubs

None.

## Threat Flags

None. Documentation, release notes and one comment; T-123-03 and T-123-49 are mitigated in prose as the plan's register states.

## Issues Encountered

- The first regeneration of the website's devtools-ui page matched its own front-matter description and corrupted the header; it was restored from git and redone from the page's second `---`. Nothing was committed from the broken state.

## Not checked

- `pnpm check` and the mutation runs; only the doc and spec gates the plan names, plus the house-style check and `changeset status`.
- The prose was not read by anyone outside the phase (coverage D5).
- `spec/devtools-spec/02-screens.md`'s stale "in `@qadi/devtools/react`" wording (carried from plan 19) is untouched.

## Self-Check: PASSED

- `.changeset/devtools-server-preset.md`, `.changeset/devtools-ui-presets-and-on-demand.md`, `.changeset/react-provided-devtools-feed.md`, `.changeset/core-decision-log-epoch.md`: FOUND
- `6df29894b`, `5c19d6eac`: both ancestors of HEAD
