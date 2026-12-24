---
phase: "130"
slug: "built-site-gates"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 130 — Validation Strategy

> Reconstructed from the four PLAN/SUMMARY pairs and the three review iterations after execution (validate-phase
> state B). Script checks in this repo are planted-input self-checks inside the gate scripts that `pnpm check` runs,
> not vitest files (vitest's projects are `packages/*` only), so "persistent" below means "re-run by a `pnpm check`
> step on every invocation, before the real scan".

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Gate scripts with planted-input self-checks (`scripts/lib/website-links.mjs`, `website-claims.mjs`, `website-runtime.mjs`) |
| **Config file** | `package.json` `check` (steps 30-31); `spec/process/definitions-of-done.md` Rev 1.31 (31 steps) |
| **Quick run command** | `node scripts/check-website-links.mjs && node scripts/check-website-claims.mjs` (reads the existing `dist/`) |
| **Full suite command** | `pnpm check` (`pnpm check:pr` green at 130-04; mutation run separately and green 2026-12-05, see Manual-Only) |
| **Estimated runtime** | quick ~3 s; `pnpm website` ~60 s; `check:pr` ~330 s; mutation tens of minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` commands (every task has one, with a stated failure signal)
- **After every plan wave:** `pnpm build` and `pnpm test` (369 files, 9192 tests, green after waves 1-3; wave 4's `check:pr` is the superset)
- **Before `/gsd-verify-work`:** `pnpm check:pr` green (130-04)
- **Max feedback latency:** ~3 s for both gates on an existing `dist/`

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 130-01-01 | 01 | 1 | SGATE-01 | T-130-01 | a broken internal link fails naming page and target | gate output | `node scripts/check-website-links.mjs` (3369 links) | ✅ | ✅ green |
| 130-01-02 | 01 | 1 | SGATE-01 | T-130-02 | real findings fixed in source, no allow-list | gate output + build | `pnpm website`, then the link gate (0 broken) | ✅ | ✅ green |
| 130-01-03 | 01 | 1 | SGATE-01 | T-130-01, T-130-04 | missing fragment, orphan page, empty input, sub-floor scan refused | self-check (13 cases) | `runLinksSelfCheck()` via `check-website-links.mjs` | ✅ | ✅ green |
| 130-02-01 | 02 | 2 | SGATE-01, SGATE-02 | T-130-06, T-130-07 | one floor reader; gate 26 output unchanged | gate output | `node scripts/check-website-build.mjs --explain` (diff empty vs baseline) | ✅ | ✅ green |
| 130-02-02 | 02 | 2 | SGATE-01, SGATE-02 | T-130-05 | skip only below the floor | self-check (6 cases) | `runRuntimeSelfCheck()` via both gates | ✅ | ✅ green |
| 130-03-01 | 03 | 3 | SGATE-02 | T-130-10 | a wrong merge-gate figure fails | gate output | `node scripts/check-website-claims.mjs` | ✅ | ✅ green |
| 130-03-02 | 03 | 3 | SGATE-02 | T-130-08, T-130-09 | every fact family and banned phrase refused; allow-list exact-sentence only | self-check (53 cases after review iterations 1-3) | `runClaimsSelfCheck()` via `check-website-claims.mjs` | ✅ | ✅ green |
| 130-03-03 | 03 | 3 | SGATE-02 | — | every landing API name is a root export; presets notice stated | self-check (9 cases) + gate | `checkLandingNames` via `check-website-claims.mjs` (36 names) | ✅ | ✅ green |
| 130-04-01 | 04 | 4 | SGATE-03 | T-130-12, T-130-14..16 | both gates are steps 30-31, DoD rows and README agree | gate output | `node scripts/check-dod-table.mjs` (31 steps, 229 refs) | ✅ | ✅ green |
| 130-04-02 | 04 | 4 | SGATE-03 | T-130-13 | one owner for landing names; CCR and revision lines | gate output | `check-dod-table.mjs`, `spec-revise.mjs --check`, `check-website-doc-examples.mjs` (106 blocks) | ✅ | ✅ green |
| 130-04-03 | 04 | 4 | SGATE-03 | — | a full `pnpm check` is green with both gates in the chain | full run | `pnpm check:pr` (exit 0) + `pnpm mutation` | ✅ | ✅ green (`check:pr` exit 0; separate mutation run exit 0, scores 92.44–99.22) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement coverage (persistent, re-run by `pnpm check`)

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| SGATE-01 | COVERED | step 30 `spec:website-links`: 13 planted cases plus the real scan, every run |
| SGATE-02 | COVERED | step 31 `spec:website-claims`: 53 planted cases, the landing-names self-check and the real scan, every run; the runtime skip's 6 cases run in both gates |
| SGATE-03 | COVERED | gate 11 (`node scripts/check-dod-table.mjs`) holds `check`, the DoD rows and the README count together; the gates' self-checks run inside the chain |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The `pnpm mutation` leg of the full `pnpm check` on this worktree | SGATE-03 (Task 130-04-03) | Not a coverage gap: the step is automated. It failed here for two environmental reasons unrelated to the phase: Stryker copied the gitignored `.claude/` symlinks into the other checkout (a socket, `ENOTSUP`), then a 100,000-deep core test timed out at 5 s under load 170. A rerun excluding `/.claude` is queued until the machine quietens. **Resolved 2026-12-05 12:08: the rerun exited 0 (2286 s), all eight configs at or above 80.** | `bash` the eight `stryker run` configs with `--ignorePatterns /.claude` (log: `reports/130-04-mutation.log`) |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none missing)
- [x] No watch-mode flags
- [x] Feedback latency < 60s for the quick command
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-05 (decided autonomously under /gsd-autonomous)
