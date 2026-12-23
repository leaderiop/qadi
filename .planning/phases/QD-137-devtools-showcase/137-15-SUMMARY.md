---
phase: QD-137-devtools-showcase
plan: 15
subsystem: docs
status: complete
tags: [spec, changesets, why-not, remedies, calibration, verification]
requires: [137-12, 137-13, 137-14]
provides:
  - "Spec, package pages and changesets that state what plans 12 to 14 built (CCR-QD-643)"
  - "A @qadi/core changeset for AlignedNode.precedence"
affects: [137-16, 137-17]
key-files:
  created:
    - .changeset/core-aligned-node-precedence.md
  modified:
    - spec/behaviors/38-devtools-explaining.md
    - spec/invariants.md
    - spec/overview.md
    - spec/traceability.md
    - spec/README.md
    - apps/website/src/content/docs/docs/reference/upgrading.mdx
decisions:
  - "No new ADR: ADR-QD-246 and ADR-QD-101 are amended"
  - "One change-control row, CCR-QD-643, covers plans 12 to 15"
metrics:
  tasks: 2
  commits: 1
actuals:
  tokens: 9010
  tasks: 2
  commits: 1
commits: 1
plan_head_before: 385802a9e3cc6e7e14f804556909613ffbed2e78
plan_head_after: 3724c73c46234a0565ac3fcb5b9116b5f498c455
completed: 2026-12-23
---

# Phase 137 Plan 15: The words match the code, and the whole run is green Summary

`BASE` = `385802a9e3cc6e7e14f804556909613ffbed2e78`. Change-control row: **CCR-QD-643**.
`actuals.tokens` is chars/4 over the word diff, since the line diff is inflated by the spec's one-line history rows.

## Commit

- `3724c73c4` docs(137-15): the spec, the pages and the changesets say what why not, a remedy and a refusal now do

## Superseded sentences

| File | Old sentence | Replacement |
|------|--------------|-------------|
| `spec/behaviors/38` BEH-QD-972 | the summary names the first blocker first and states a distance only as what remains without it | a blocker leads only when it holds every listed branch; no distance beside it; each branch has `blockedBy` |
| `spec/behaviors/38` BEH-QD-972 | every matched `Deny` row is a blocker; ranking has no open-before-blocked | a deny row only where it can win over a permit row; open branches first |
| `spec/behaviors/38` BEH-QD-974 | a custom predicate is listed under fixtures only | under `Live` or `Snapshot` it needs roles, permissions and attributes |
| `spec/behaviors/38` BEH-QD-975 | `difference` is one string, only where verdicts are the same | `{ _tag: Differs \| NotCompared, sentence }`; a redacted record is `NotCompared` |
| `spec/behaviors/38` BEH-QD-976 | three results; any other non-allow is `DoesNotSuffice` | four; an answer over an unsupplied field is `RestsOnUnsupplied` (title and anchor changed) |
| `spec/behaviors/38` BEH-QD-989 | with a blocker and a branch the guard line reads "Blocked by:" | only where the closest branch (first open, else first) is held |
| `spec/behaviors/29` BEH-QD-710, INV-QD-394 | the callers of `clearRun` end at `setClock` | `chooseSource` too |
| `spec/behaviors/40` BEH-QD-1026 | who-can's closest path is the first ranked branch | first open, else first; a held one says what blocks it |
| `spec/behaviors/41` BEH-QD-1052 | verified, does-not-suffice and could-not-verify rows | adds not certain, `blocked by:`, the new JSON members |
| `spec/invariants.md` INV-QD-488 | a remedy is judged by its verdict after calibration | neither verified nor insufficient over an unsupplied field |

ADR-QD-246 and ADR-QD-101 are amended. BEH-QD-319 and INV-QD-103 gain `precedence`. The known limit (a negation that could
not be established still reads "A negated requirement held") is a "stated limit" under BEH-QD-972.

Outside `spec/`, the false sentences were rewritten in the devtools, devtools-ui and CLI READMEs and their three pages, in
`upgrading.mdx`, in seven changesets and in one comment in `packages/core/src/Policy.ts`.

## Verification

Task 1's verify command exited 0, with `spec-revise.mjs --check`. Task 2 ran on `3724c73c4`; logs are
`.scratch/v117-kit/137/15-*.log`.

| Step | Exit | Duration | Count |
|------|------|----------|-------|
| `pnpm build` | 0 | 4 s | |
| `pnpm typecheck` | 0 | 4 s | |
| `pnpm lint` | 0 | 6 s | |
| `pnpm circular` | 0 | 2 s | |
| `pnpm test:tstyche` | 0 | 44 s | 114 files, both passes |
| vitest core, devtools, devtools-ui, cli | 0 | 293 s | 11302 passed, 3 skipped |
| `pnpm test:bdd` | 0 | 11 s | 608 passed |
| gate 14 `node scripts/check-package-install.mjs` | 0 | 105 s | 12 packages |
| step 29 `node scripts/check-website-doc-examples.mjs` | 0 | 51 s | |
| step 16 `pnpm --filter @qadi/example-effect-ui check` | 0 | 194 s | 102 unit, 79 e2e |
| step 17 `pnpm --filter @qadi/example-plain-page check` | 0 | 287 s | 146 e2e |
| Next.js typecheck, build, vitest | 0 | 22 s | 84 passed |
| Next.js Playwright, both projects, ports 3299/3298 | 0 | 80 s | 56 passed |
| website build | 0 | 30 s | |
| step 36 `node scripts/check-website-claims.mjs` | 0 | 8 s | |

No mutation run and no `pnpm coverage`. The throwaway Playwright config is gone. `lsof` showed no listener on 3211 or 3212
after the run, and nothing was started on either. Step 36 passed, so plan 16 has no stale word from this gate.

## Expectations from before phase 137 that changed: eleven, all approved

- D-22 (plan 04): `packages/devtools-ui/test/dock/WhyNotPanel.test.ts:70` and `:71`,
  `examples/plain-page/e2e/journeys/inspector.spec.ts:158`.
- D-34 (plan 13): `packages/devtools/test/model/WhyNotRemedies.test.ts:117`, `:123`, `:161`, `:243`, `:244`, `:247`,
  `:248`, and `packages/devtools/test/surface.tst.ts:1227` (title on `:1226`).

Every other edit to an older test adds lines, or gives an input a new member (`precedence`, `blockedBy`, `unsupplied`), a
match a new arm, or an import a new name.

## Deviations from Plan

- Also corrected, in the devtools README and page, "a deny row that matched is a blocker": only where it can win.
- Added a website build and step 36 to the run, and a Next.js build before its vitest (`SandboxBundle.test.ts` scans it).
- LEARN-06 already reads Complete in REQUIREMENTS.md, so nothing was marked. DEVX-01 and DEVX-02 stay Pending: plans 16
  and 17 still own the showcase page and its captures.

## Self-Check: PASSED

The new changeset exists, `3724c73c4` is an ancestor of HEAD, and all fifteen `15-*.log` files end `exit 0`.
