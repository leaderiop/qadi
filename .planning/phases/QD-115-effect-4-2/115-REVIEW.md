---
phase: QD-115-effect-4-2
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - pnpm-workspace.yaml
  - pnpm-lock.yaml
  - packages/core/test/v4-api-smoke.test.ts
  - AGENTS.md
  - spec/README.md
findings:
  critical: 0
  warning: 0
  info: 1
  total: 1
  necessity: 1
status: issues_found
---

# Phase QD-115: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard (iteration 2, changed lines only)
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Iteration 2 re-review after the WR-01 fix (cde699c1). The comment in `v4-api-smoke.test.ts` now states that no @qadi package reads `effect/http/Cookies` yet, which is accurate.

Checks done:

- Every line-number citation in `v4-api-smoke.test.ts` was verified against `packages/core/node_modules/effect/src` (installed `effect` is 4.2.0). All match: Cookies.ts 62, 64, 243, 501, 634 and 676; WebCrypto.ts 37; Digest.ts 85, 135 and 159; Mac.ts 67, 152, 279 and 295; SecureRandom.ts 282; AsyncResult.ts 159, 216, 262 and 271; Hash.ts 449.
- `pnpm vitest run --project core packages/core/test/v4-api-smoke.test.ts` from the repo root passes, 16 of 16.
- `pnpm-lock.yaml`: `effect`, `@effect/vitest`, `@effect/platform-node`, `@effect/platform-node-shared` and `@effect/atom-react` all resolve to 4.2.0. No `4.1.x` copy of any Effect package remains. The only other `4.1.2` hits are unrelated packages (`@astrojs/prism`, `chalk`, `detective-typescript`, `proper-lockfile`).
- No new package name appears. `@babel/code-frame`, `@babel/runtime`, `@babel/helper-validator-identifier`, `undici` and `ws` gained a newer version entry, with the older entry still present for other dependents.
- `AGENTS.md` §4: the one-line `effect@4.1.2` to `effect@4.2.0` change is accurate for the installed build.
- `spec/README.md`: revision 1.501 to 1.502, the change-history line and the CCR-QD-508 row are consistent with the files changed.

No bugs, security issues or house-rule violations found. The test file uses namespace imports for `effect` submodules, `Effect.sync` for sync CPU work and no `as`, `any` or `!`.

## Info

### IN-01: `peerUi` catalog has no consumer yet

**File:** `pnpm-workspace.yaml:40-44`
**Category:** necessity
**Issue:** The `peerUi: effect: ~4.2.0` catalog is referenced by no `package.json`. A repo-wide grep finds it only in `pnpm-workspace.yaml` and `spec/README.md`. `@qadi/effect-ui` does not exist yet, so this is generality without instantiation. Mitigations: the comment names its future consumer, and the milestone is queued (design approved 2026-12-02). The cost is small and the tilde-range rationale (`effect/ui` is `@stability unstable`) is sound. The one risk is that the entry rots if the milestone is dropped or renamed.
**Fix:** Optional. Either keep it as is, or move the catalog into the commit that adds `@qadi/effect-ui`, so the catalog and its first consumer land together.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
