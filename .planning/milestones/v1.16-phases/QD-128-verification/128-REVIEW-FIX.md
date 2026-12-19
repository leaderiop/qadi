---
phase: 128
fixed_at: 2026-12-16
review_path: .planning/phases/QD-128-verification/128-REVIEW.md
iteration: 1
findings_in_scope: 17
fixed: 16
skipped: 1
status: all_fixed
---

# Phase 128 review fixes

Three fixers (Sonnet), run one after another on `devtools`. Owner approvals used: 11 (Log policy track), 12 (Next servers bind 127.0.0.1), 13 (pause toggle), recorded in 128-CONTEXT.md.

| Finding | Outcome | Commit |
|---|---|---|
| P-WR-01 resource cell's description id with no span | fixed | d3309aa15 |
| P-WR-02 header columns out of line (owner approval 11, security T-128-36) | fixed: `minmax(calc(var(--qd-font-size-label) * 4.1), 0.6fr)` on every row; W-LOG asserts each header within 1 px of its column at 720/800/900/1280 px | e20662520 |
| P-WR-03 renderer decided the waiting line; wrong after Clear view | fixed: `logWaiting` in state/, `dockText.views.log.waitingCleared` | 15743406b |
| P-WR-04 Mount imported from dock/ | fixed: `src/Focus.ts` | 302ac2ee0 |
| P-IN-01 dead `plural` | fixed | 6183941f5 |
| P-IN-02 duplicate focus-in-view helper | fixed | f56269b98 |
| P-IN-03 render wrapper not Effect.fn | fixed | 12f396628 |
| P-IN-04 pause toggle name and aria-pressed (owner approval 13) | fixed: one name `Pause`, `aria-pressed` | ed5041e68 |
| P-IN-05 Diff remedy sentence lost | fixed: second description id, `dockText.diff.unavailable.remedy` | 0e8401d6d |
| H-WR-01 dock-panel-words skipped the const form in .ts | fixed | d58a90c1a |
| H-WR-02 newsroom axe widened the Log-row row | fixed | a2fe51bf8 |
| H-WR-03 too-short rows bypassed the measurement (approval 4) | fixed: wholly clear in-view nodes are measured; only obscured Log cells accepted (`obscuredIn`); no colour needed changing | a2fe51bf8 |
| H-IN-01 house-style header comments | fixed | 1ac607933 |
| H-IN-02 unused `runFinished` | fixed | 9b2854957 |
| H-IN-03 F5 counts focus changes | skipped: the criteria are pre-registered (ADR-QD-251/252/253); the limit stays recorded in 128-REVIEW.md | — |
| H-IN-04 e2e-waits plants | fixed | 1ac607933 |
| H-IN-05 two Axe.ts copies drift | fixed: `axe-judge-copies` rule, CCR-QD-628 | ac368802d |

Also from the close-out: the security audit's T-128-02 (ledger rows `fixed` with no commit) — 2afd67378; the residual credential-on-argv risk — new `credential-on-argv` rule, CCR-QD-627 (7af8f5f5a); owner approval 12 — 6fa24f4d0.

Checks after the last fix: typecheck, lint, house-style, tstyche clean; vitest devtools + devtools-ui 5,911 passed; gate 13 (`node scripts/check-api-surface.mjs`) clean; plain page e2e 146 passed; Effect UI newsroom e2e 79 passed; Next e2e 50 passed (throwaway 3299/3298 config); gate 11 (`node scripts/check-dod-table.mjs`), spec-revise, strict traceability pass.
