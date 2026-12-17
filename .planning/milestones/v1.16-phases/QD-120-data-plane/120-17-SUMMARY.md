---
phase: QD-120-data-plane
plan: 17
subsystem: docs-and-gates
tags: [docs, changesets, upgrade-notes, gate-14, traceability, ccr]

requires:
  - phase: QD-120-data-plane
    provides: "every public name of the data plane (plans 01 to 16) and the wire renumbered to 1 (plan 18)"
provides:
  - "spec/overview.md rows for every new name, and gate-14 probes that call them from a packed consumer"
  - "seven minor changesets, three Breaking, and three `## 0.13:` upgrade sections"
  - "traceability rows for the nine test files the phase added, test paths for ADR-QD-234 to 238 and INV-QD-467 to 473"
  - "CCR-QD-530"
affects: []

requirements-completed: [DVDATA-02, DVDATA-06, DVDATA-08, DVDATA-09, DVDATA-10]

actuals:
  tokens: 60000
  tasks: 3
  commits: 4

plan_head_before: a6c72a5bf3d1a94f7ed66482db26dc175dd59c34
plan_head_after: a1c8caba6c0f9473923d6ef85bebb3d73542b17e

tech-stack:
  added: []
  patterns:
    - "A string-valued export is probed by a mention beyond its import, since a Proxy cannot wrap a primitive"

key-files:
  created:
    - .changeset/ (seven new changesets)
  modified:
    - spec/overview.md
    - scripts/check-package-install.mjs
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - spec/behaviors/25-inspection.md
    - spec/behaviors/27-devtools-timeline.md
    - AGENTS.md
    - spec/traceability.md
    - spec/README.md
  deleted:
    - .changeset/audit-wire-version-3.md

key-decisions:
  - "Gate 14 checks a string constant by a mention in the compiled consumer (VALUE_PROBES); a call check is stronger and is used for everything callable"
  - "Pending changesets that named wire version 3 or sourceFromEventSource were corrected to the final state"

status: complete
completed: 2026-12-05
---

# Phase QD-120 Plan 17: Docs, packed probes, changesets and traceability Summary

**One-liner:** Every name the data plane adds has an overview row and a packed-consumer probe that calls it, seven changesets (three Breaking) and three `## 0.13:` upgrade sections announce it, and traceability plus CCR-QD-530 record it; `pnpm check:pr` is green.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | `80cce967` | `spec/overview.md` rows, gate-14 probes in `scripts/check-package-install.mjs` |
| 2 | `e508d259` | seven changesets, three `## 0.13:` upgrade sections, the baseline fence fix |
| orchestrator items 2 to 4 | `f560278a` | BEH-QD-915 and BEH-QD-916 state the code's names; AGENTS.md `[sink-deliver-once]` paragraph and table |
| 3 | `a1c8caba` | traceability rows, test paths for the ADR and INV rows, CCR-QD-530 |

## Orchestrator items

1. `upgrading.md` baseline fence: fixed in `e508d259`.
2. BEH-QD-916 `onMalformed(frame, refusal)`: `f560278a`.
3. BEH-QD-915 names (`DiagnosticsReadOptions`, `UntrustedRefusal`): `f560278a`.
4. AGENTS.md `[sink-deliver-once]` paragraph and table: `f560278a`.
5. Overview rows: `80cce967`.

## Deviations from Plan

**1. [Rule 1/2 - documentation correctness] Stale pending changesets corrected.** Five pending changesets named wire version 3 or `sourceFromEventSource`, and `audit-wire-version-3.md` announced a version that never ships. They now state version 1 and `sourceFromStream`; the version-3 changeset is removed. `.changeset/devtools-malformed-frame-is-a-decode-refusal.md` still names `sourceFromEventSource` on purpose (a historical Breaking note).

**2. Gate-14 hook redesign (Rule 3).** The arrow wrapper could not observe classes, schemas or string values. The hook is now a Proxy with apply, construct and get traps for functions and objects, and `VALUE_PROBES` handles string constants by a mention beyond the import. A mention is weaker than a call, and I checked that the guard bites by removing a mention and seeing the gate fail.

**3. Commit attribution.** `git rm` of `audit-wire-version-3.md` was staged before the first commit, so the deletion landed in `80cce967`, not in the changesets commit `e508d259`.

**4. `.planning/config.json`** carries a pre-existing uncommitted change that is not this plan's; it was left alone.

## Expectation changes

None in this plan. No test expectation was edited.

## Verification

- `pnpm spec:api`, `pnpm spec:package`, `pnpm spec:website-examples`, `node scripts/check-house-style.mjs`, `scripts/spec-revise.mjs --check`: pass.
- `pnpm spec:verify:strict`: 21 pass, 0 fail, 0 skip (479 §4 files exist).
- `pnpm check:pr < /dev/null` (the merge gate without mutation): exit 0.
- `git diff --name-only a6c72a5b..HEAD` shows no `package.json` or `CHANGELOG` file: no version bump, no release command ran.

## Known Stubs

None.

## Threat Flags

None. Documentation, changesets and a gate script only; no new runtime surface.

## Self-Check: PASSED

Commits `80cce967`, `e508d259`, `f560278a` and `a1c8caba` are ancestors of HEAD; `.changeset/audit-wire-version-3.md` is gone; the nine new §4 test files exist (checked by `pnpm spec:verify:strict`).
