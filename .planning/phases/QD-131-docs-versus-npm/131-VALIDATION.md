---
phase: "131"
slug: "docs-versus-npm"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 131 — Validation Strategy

> Reconstructed from the seven PLAN/SUMMARY pairs and the three review iterations after execution (validate-phase
> state B). As in Phase 130, script checks here are planted-input self-checks inside the gate scripts that
> `pnpm check` runs (vitest's projects are `packages/*` only), so "persistent" means "re-run by a `pnpm check` step on
> every invocation, before the real scan".

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Gate scripts with planted-input self-checks (`scripts/lib/website-facts.mjs`, `website-claims.mjs`, `pack-sandbox.mjs`, `scripts/check-website-doc-examples.mjs`); vitest + tstyche for the effect-ui barrel change |
| **Config file** | `package.json` `check` (step 25 `spec:website-examples`, step 31 `spec:website-claims`); `spec/process/definitions-of-done.md` Rev 1.33 (31 steps) |
| **Quick run command** | `node scripts/check-website-claims.mjs` (reads the existing `dist/`, ~3 s); `node scripts/check-website-doc-examples.mjs` (packs the ten packages, ~8 s warm) |
| **Full suite command** | `pnpm check` (`pnpm check:pr` exit 0 at 131-06; separate mutation run exit 0 at 17:45, see Manual-Only) |
| **Estimated runtime** | quick ~3-8 s; `pnpm website` ~60 s; `check:pr` ~330 s; mutation tens of minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (every task has one, with a stated failure signal)
- **After every plan wave:** `pnpm build` and `pnpm test` (369 files, 9192 tests, green after waves 1-3); wave 4's `check:pr` is the superset
- **Before `/gsd-verify-work`:** `pnpm check:pr` green (131-06) plus the review fixes re-checked by their own gates
- **Max feedback latency:** ~8 s for step 25 on a warm build, ~3 s for step 31 on an existing `dist/`

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 131-01-01 | 01 | 1 | NPMD-01 | T-131-01, T-131-02 | the banner on every docs page comes from files, never the client bundle | build + grep | `pnpm website`; `dist/_astro` grep for the facts module is empty | ✅ | ✅ green |
| 131-01-02 | 01 | 1 | NPMD-01 | T-131-03 | missing folder fails, README not counted, zero hides the banner, a bad version throws | self-check (17 cases) | `runFactsSelfCheck()` via `check-website-doc-examples.mjs` | ✅ | ✅ green |
| 131-02-01 | 02 | 1 | NPMD-03 | T-131-04..07 | ten packages packed from this commit, offline, bounded children | trial | `packSandbox` trial (10 packed, 0 problems) | ✅ | ✅ green |
| 131-02-02 | 02 | 1 | NPMD-03 | T-131-06 | pack cost measured (7.11 s warm, no stamp); every fence compiled against the tarballs | trial | 101/106 then 106/106 after 131-07 | ✅ | ✅ green |
| 131-03-01 | 03 | 2 | NPMD-02 (package pages) | T-131-08, T-131-09 | notice derived from `released`; no install command on the page | build + claims rule | `[unreleased-notice]` in `check-website-claims.mjs` | ✅ | ✅ green |
| 131-03-02 | 03 | 2 | NPMD-01, NPMD-02 | — | the site's own look; contrast ≥ 7.45:1, link marked by underline | build + CSS | `pnpm website`; computed ratios in 131-REVIEW-FIX.md | ✅ | ✅ green |
| 131-04-01 | 04 | 2 | NPMD-01 | T-131-11 | the banner's figures agree with the facts on the real site | gate output | `node scripts/check-website-claims.mjs` (94 literals agree) | ✅ | ✅ green |
| 131-04-02 | 04 | 2 | NPMD-01 | T-131-11, T-131-12 | a disagreeing count, a missing banner, a banner at zero, a missing or stray notice, an unreleased package with no page all fail | self-check (62 cases after review) | `runClaimsSelfCheck()` via `check-website-claims.mjs` | ✅ | ✅ green |
| 131-07-01 | 07 | 2 | NPMD-03 | T-131-20, T-131-21 | barrel names the two types, type-only; 18 TS2883 → 0 against the tarballs | trial + vitest + tstyche | trial 106/106; effect-ui vitest 197 tests; tstyche 23 tests | ✅ | ✅ green |
| 131-07-02 | 07 | 2 | NPMD-03 | T-131-22, T-131-25 | overview rows, CCR-QD-541, NPMD-03 back on Phase 131 | gate output | `check-api-surface` (1031 exports), `spec-revise --check`, traceability `--strict` | ✅ | ✅ green |
| 131-05-01 | 05 | 3 | NPMD-03 | T-131-13, T-131-14 | step 25 resolves `@qadi/*` only from the tarballs; a pack problem fails the gate | gate output | `node scripts/check-website-doc-examples.mjs` (106 blocks compile) | ✅ | ✅ green |
| 131-05-02 | 05 | 3 | NPMD-03 | T-131-13 | a name in src but absent from the packed `.d.ts` must fail | self-check | src-only self-check (`makeQadiAtoms`, TS2724) via step 25 | ✅ | ✅ green |
| 131-05-03 | 05 | 3 | NPMD-03 | T-131-15, T-131-16 | DoD rows 25 and 31 match the gates; one CCR | gate output | `node scripts/check-dod-table.mjs` (31 steps, 237 refs), `spec-revise --check` | ✅ | ✅ green |
| 131-06-01 | 06 | 4 | NPMD-04 | T-131-17, T-131-18 | Getting Started against npm 0.12.0, measured once, read only | one-off measurement | recorded in 131-06-SUMMARY (2/2 compile; negative probe TS2305) | ✅ | ✅ recorded (manual-only by design, D-18) |
| 131-06-02 | 06 | 4 | NPMD-01, NPMD-03 | T-131-19 | a full `pnpm check` green with the phase's changes | full run | `pnpm check:pr` (exit 0) + `pnpm mutation` with `--ignorePatterns /.claude` | ✅ | ✅ green (`check:pr` exit 0; separate mutation run exit 0, scores 92.44–99.33) |
| review WR-03 | — | — | NPMD-03 | T-131-04, T-131-24 | the wipe admits only the sandbox | self-check (12 cases) | pack-sandbox self-check via step 25, against a non-existent root | ✅ | ✅ green |
| security T-131-05 | — | — | NPMD-03 | T-131-05 | a hung compiler fails the gate | gate output + probe | `node scripts/check-doc-examples.mjs` (126 blocks); `ETIMEDOUT` branch probed | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement coverage (persistent, re-run by `pnpm check`)

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| NPMD-01 | COVERED | step 25 runs the facts self-check (17 cases); step 31 checks the banner figure and its presence on every docs page, both directions, with planted cases |
| NPMD-02 (package pages) | COVERED | step 31 `[unreleased-notice]`: the notice on exactly the unreleased packages' pages, and each unreleased package has a page. The upgrade-notes part is Phase 136 (D-10) |
| NPMD-03 | COVERED | step 25 packs from the commit, compiles 106 fences with `paths: {}`, and runs the src-only and sandbox-guard self-checks before the real scan |
| NPMD-04 | MANUAL-ONLY (by design) | D-18: a one-off measurement against a published release, not a gate; recorded with commands, versions and date in 131-06-SUMMARY |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The docs-versus-0.12.0 gap | NPMD-04 | By decision (D-18): a published release does not change, so the gap is measured once and recorded rather than gated | Re-run the commands in 131-06-SUMMARY in a scratch dir outside the repo (`npm install --ignore-scripts @qadi/core@0.12.0`, then `tsc` over the Getting Started fences) |
| The `pnpm mutation` leg of the full `pnpm check` on this worktree | NPMD-01, NPMD-03 (Task 131-06-02) | Not a coverage gap: the step is automated. It fails here before any mutant runs because Stryker copies the gitignored `.claude/` symlinks (a socket, `ENOTSUP`), the same environmental blocker as Phase 130. **Resolved 2026-12-05 17:45: the rerun exited 0 (2300 s), all eight configs at or above 80.** | `bash` the eight `stryker run` configs with `--ignorePatterns /.claude` (log: `reports/131-06-mutation-ignore-claude.log`) |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none missing)
- [x] No watch-mode flags
- [x] Feedback latency < 60s for the quick command
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-05 (decided autonomously under /gsd-autonomous)
