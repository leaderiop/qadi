---
phase: QD-115-effect-4-2
verified: 2026-12-03T00:45:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/QD-115-effect-4-2/115-01-PLAN.md"
  - ".planning/phases/QD-115-effect-4-2/115-01-SUMMARY.md"
  - ".planning/phases/QD-115-effect-4-2/115-02-PLAN.md"
  - ".planning/phases/QD-115-effect-4-2/115-02-SUMMARY.md"
  - "AGENTS.md"
  - "packages/core/test/v4-api-smoke.test.ts"
  - "pnpm-lock.yaml"
  - "pnpm-workspace.yaml"
  - "spec/README.md"
covered_digest: "v4:sha256:0244eab56b565c40affb93c44a1a313584ecfd1fc84002af6b5cd01ba012c208"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 115: effect 4.2 Verification Report

**Phase Goal:** The workspace develops against `effect@4.2.0`, the only version that ships `effect/ui`, and the full gate is green on it before any later phase lands.
**Status:** passed. **Re-verification:** No.

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | The workspace resolves effect and the three `@effect/*` packages to 4.2.0 with no 4.1 line (EF42-01) | VERIFIED | `node_modules/effect/package.json` reads 4.2.0. `pnpm-lock.yaml` `catalogs.default` has effect, `@effect/vitest`, `@effect/atom-react` and `@effect/platform-node` all at `version: 4.2.0` with `specifier: latest`. A grep for `effect@4.1` or `@effect/*@4.1` in the lock finds nothing. The only other `effect` entry is `effect@3.20.0`, which the 18d5b348 lock already had. |
| 2 | The only `pnpm-workspace.yaml` change is the `peerUi` catalog (`effect: ~4.2.0`) plus a comment; the dev and `peer` catalogs are untouched (EF42-01) | VERIFIED | `git diff --numstat 18d5b348 -- pnpm-workspace.yaml` is `5 0`. `peer` still reads `^4.0.0` twice, and `catalogs.peerUi.effect` is `~4.2.0`. |
| 3 | No `package.json` and no `.changeset` file differs from 18d5b348 (EF42-01, EF42-03) | VERIFIED | `git diff --name-only 18d5b348 HEAD` outside `.planning` and `reports` lists only AGENTS.md, the smoke test, `pnpm-lock.yaml`, `pnpm-workspace.yaml` and `spec/README.md`. |
| 4 | The lock is reproducible (EF42-01) | VERIFIED | `pnpm install --frozen-lockfile --offline` exits 0, and `git status --porcelain` on the lock and workspace file is empty afterwards. I did not re-run the `--no-save` update itself, which needs the network. |
| 5 | `v4-api-smoke` has 16 passing tests: 11 existing canaries plus 5 new 4.2 pins (EF42-02) | VERIFIED | The vitest run for `--project core` on `packages/core/test/v4-api-smoke.test.ts` reports 16 of 16 passed. The file contains the `Cookies` pin (array shape, `get`/`getValue`, absent name is `None`), `Digest` on `layerWebCrypto` (SHA-256 of `abc` and of zero bytes `e3b0c442…`), `Mac` HMAC-SHA-256 (RFC 4231 vector, empty key refused with `reason._tag === "InvalidKey"`), `AsyncResult.success(_, { waiting: true })` and `Hash.string`. It imports no `node:*` module. |
| 6 | The full `pnpm check` is green on 4.2.0 before any later phase (EF42-03) | VERIFIED | `reports/115-check.log` first line is 03162400 and the last is `exit=0`. It covers typecheck, lint, circular, tstyche, coverage, BDD, `spec:examples`, `spec:verify:strict` (21 pass, 0 fail, 0 skip), the `check-dod-table`, `check-devtools-claims`, `check-api-surface` and `check-package-install` scripts, the example app typecheck, build and e2e, and mutation (score 97.82 against a break threshold of 80). `reports/115-check-pr.log` is also `exit=0`, 18 of 19 steps, mutation skipped. The `FAIL` strings in the log are stryker mutant output and test titles, not a failing gate. |
| 7 | AGENTS.md §4 names `effect@4.2.0` and the catchTags rule is unchanged (EF42-03) | VERIFIED | AGENTS.md line 226 reads "`effect@4.2.0` still ships `Effect.catchTags` with an object-form…". |
| 8 | One CCR row records the move and the revision is bumped (EF42-03) | VERIFIED | `spec/README.md` has a CCR-QD-508 row (line 445) mentioning `peerUi` and no changeset, and a Change History entry at revision 1.502. `node scripts/spec-revise.mjs --check` exits 0. The row names no phase, plan or requirement id. |

Score: 5/5 plan-level must-have groups, 8/8 truths (roadmap and plan combined).

## Post-gate change check

Commits after 03162400 touch only `.planning` files and `cde699c1`. That commit changes `packages/core/test/v4-api-smoke.test.ts` by 3 insertions and 2 deletions, all inside a `//` comment banner. It cannot change an assertion. I re-ran the cheap checks it touches:

- Smoke file: 16 of 16 pass.
- `oxlint` on the file: clean.
- `node scripts/check-house-style.mjs`: 684 files clean, exit 0.
- `node scripts/spec-revise.mjs --check`: exit 0.

The hour-long gate was not re-run. The gate logs are valid for the code that exists now.

## Prohibitions

All flagged prohibitions hold on inspection:

- **No published range moved:** no `package.json`, `peer` catalog or `.changeset` change.
- **One effect version:** no 4.1 resolution remains in the lock.
- **No Node built-in in the new pins:** the smoke file has no `node:` import.
- **No D-number, plan id or requirement id in the CCR row:** the only `D-508` match is the substring of "CCR-QD-508".
- **No push, merge, tag, publish or release:** I found no evidence of one in the git log.

The two `verification: backstop` truths (concurrency edges) have no automated evidence of their own. The new tests use per-test layers and declare no metric, so the claim is plausible, but it is not independently proven. This does not block the phase.

## Requirements Coverage

| ID | Status | Evidence |
|----|--------|----------|
| EF42-01 | SATISFIED | Truths 1-4. |
| EF42-02 | SATISFIED | Truth 5. |
| EF42-03 | SATISFIED | Truths 6-8. |

REQUIREMENTS.md lists all three as Phase 115 and Complete, and both plans declare all three IDs. There are no orphaned requirements.

## Anti-Patterns

None found. There are no TBD, FIXME or XXX markers in the modified source, and the review disposition records 0 open findings.

## Human Verification

None.

## Gaps

None.

---
_Verified: 2026-12-03T00:45:00Z_
_Verifier: Claude (gsd-verifier)_
