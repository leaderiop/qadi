---
phase: QD-132-playground-core
verified: 2026-12-06T00:00:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/QD-132-playground-core/132-01-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-01-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-02-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-02-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-03-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-03-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-04-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-04-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-05-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-05-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-06-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-06-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-07-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-07-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-08-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-08-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-09-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-09-SUMMARY.md"
  - ".planning/phases/QD-132-playground-core/132-10-PLAN.md"
  - ".planning/phases/QD-132-playground-core/132-10-SUMMARY.md"
  - "apps/website/src/pages/playground.astro"
  - "apps/website/src/playground/engine.js"
  - "apps/website/src/playground/page.js"
  - "apps/website/src/playground/share.js"
  - "apps/website/src/playground/view.js"
  - "apps/website/src/playground/worker.js"
  - "scripts/check-website-claims.mjs"
  - "scripts/lib/website-bundle.mjs"
  - "scripts/lib/website-presets.mjs"
covered_digest: "v4:sha256:4b6b6c128e40bf3b1c13e84c9d83d5e648b03c71efa306caec3f0c046f6de8fb"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open /playground/ in Firefox and Safari (desktop), run each preset, press Ctrl+Enter / Cmd+Enter, then Copy link and open the copied URL in a fresh tab."
    expected: "Same verdicts as Chromium; a shared #v1. link reopens with the same four fields and verdict; Safari's refused clipboard shows the selected-link fallback."
    why_human: "The suite is Chromium-only by decision; module workers, CompressionStream/DecompressionStream deflate-raw and the clipboard API differ per engine."
  - test: "Load the deployed (or a throttled real-network) /playground/ cold and time the first decision."
    expected: "First decision well within the 1,500 ms budget; transfer under the 200 KB gzip budget."
    why_human: "Cold start was measured against localhost (median 128.7 ms unthrottled, 134.9 ms at 4x CPU); a real network and CDN were not exercised."
---

# Phase 132: Playground core Verification Report

**Phase Goal:** A visitor on `/playground` edits a policy, a subject and a resource and sees the decision, the trace and the explanation computed by the real `@qadi/core` build in the browser, with hostile input handled safely, the route loaded lazily within budget, and a state a visitor can share.
**Verified:** 2026-12-06
**Status:** passed, with the two human items deferred by the owner (2026-12-06). The verifier returned human_needed: all five success criteria verified in code and by tests it re-ran, two residual items need a human or a non-Chromium browser. The orchestrator then ran the phase's specs in Playwright's Firefox and WebKit (results in `132-UAT.md`), and the owner chose to complete the phase with both items kept pending in `132-UAT.md` for `/gsd-verify-work 132` (the network item after deployment).
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP success criterion) | Status | Evidence |
|---|---|---|---|
| 1 | Edit policy/subject/resource, run by button or Ctrl+Enter, see decision, trace and explanation; a test pins browser = Node for every preset (PLAY-01) | VERIFIED | `engine.js` (246 lines) runs core's `fromJson`, `untrustedDecoder(...).decodeText`, `decide`, `explain`, `renderTrace`, `renderExplanation`, with `EvaluationServicesNone` plus `currentSubjectLayer`; it decides nothing itself. `worker.js` calls `runPlayground`; `page.js:452` handles Ctrl/Cmd+Enter (`states.spec.ts:55,425` press `Control+Enter`). Re-ran `e2e/playground.spec.ts` "each preset's browser result equals the same run in Node": passes, comparing `#verdict`, `#explanation`, `#trace`, visible fields and reason character for character against `runPlayground` in Node, and the engine against core's reference in `test/engine.test.ts` (vitest 72/72 re-run). |
| 2 | Wrong field, 50,000-deep nesting and a multi-megabyte string each give a readable decode error; no hang, crash, raw RangeError or code execution; output as text nodes (PLAY-02) | VERIFIED | 65,536-char length bound runs before any decode; decoding only through core's guarded `fromJson`/`untrustedDecoder` (`PolicyDecodeTooDeep`, `TooDeep`, `Malformed` mapped to `Refused`). Re-ran `e2e/hostile.spec.ts`: excess property, 50,000 nested arrays, 50,000 nested `AllOf`, 5 MB string, non-JSON, `__proto__` keys all give a refused/deny/allow card, no page error, page still runs (10/10). `test/sinks.test.ts` AST scan and `[worker-sinks]` gate refuse code/HTML sinks; vitest `hostile.test.ts` times the vectors under 1,000 ms. |
| 3 | Four to six presets incl. the landing's editor and anonymous scenarios and an "unwired resolver denies" case; the claims gate evaluates each in Node and fails when the expected decision differs (PLAY-03) | VERIFIED | `src/data/playground-presets.json` holds six: editor reads a title (Allow), anonymous denied (Deny), unwired resolver denies (Deny), suspended editor denied, author edits own draft, publishing needs publish action. Ran `node scripts/check-website-claims.mjs`: `[presets] 6 preset(s) evaluated by @qadi/core, every expected decision holds`, plus `website-presets: self-check passed (24 cases)` (planted refusals, including the landing tie to the two architecture scenarios). |
| 4 | State shareable by URL; a shared URL decodes through the same guarded path; hostile/malformed fragment falls back to default with a readable error (PLAY-04) | VERIFIED | `share.js`: `#preset=<id>` or `#v1.` + base64url raw-deflate `URLSearchParams`; 32,768-char cap on `location.hash` with its `#`, 270,000-byte streaming unpack cap that cancels the reader (bomb), strict base64url, fatal UTF-8, key check; share.js never parses JSON, the four texts reach only the worker engine. Re-ran `e2e/share.spec.ts` (preset link, custom `#v1.` round trip, refused clipboard fallback, too-large, no CompressionStream/DecompressionStream, 8 hostile fragments incl. 32,769 chars and a 300,000-byte bomb, hashchange): 22/22 pass. `test/share.test.ts` 26 cases in vitest. |
| 5 | Lazy own-route load within 200 KB gzip, landing bundle contains no Effect (measured and recorded); trace labelled developer view; page says it evaluates `main`; PRODUCT.md no longer says no evaluator exists (PLAY-05) | VERIFIED | `node scripts/check-website-claims.mjs` on the current `dist/`: `[playground-budget] initial 6731 B, total 69921 B of 200,000 B gzip (worker 63190 B; recorded 2026-12-05: total 69698 B)`; `[effect-isolation] 2 fingerprints in 1 worker chunk(s), in none of 14 chunk(s) reached from 46 other page(s)`; `website-bundle: self-check passed (23 cases)`. `e2e/playground.spec.ts` "landing starts no worker and loads no script holding Effect" passes; "no worker starts before the first interaction" passes. `playground.astro:789` heading "Trace · developer view" and `:636` "evaluates `@qadi/core` built from `main`" (the notes-line test passes). `PRODUCT.md:36`: "static content except one page: `/playground/` evaluates policies with `@qadi/core` built from `main`". |

**Score:** 5/5 truths verified (0 present, behavior-unverified: each behavior-dependent truth has a passing behavioral test I re-ran)

### Required Artifacts

| Artifact | Status | Details |
|---|---|---|
| `apps/website/src/playground/engine.js` | VERIFIED | Substantive, wired from `worker.js` and the claims gate (`runPlaygroundPromise`), data flows from core |
| `apps/website/src/playground/worker.js` | VERIFIED | Module worker; request shape guarded; defects reported, not swallowed |
| `apps/website/src/playground/share.js`, `view.js`, `page.js` | VERIFIED | Wired into `playground.astro`; presets text shared by one `presetTexts` |
| `apps/website/src/pages/playground.astro` | VERIFIED | Built to `dist/playground/index.html`; no inline script (csp.spec) |
| `apps/website/src/data/playground-presets.json` | VERIFIED | Six presets, read by page, tests and gate |
| `scripts/lib/website-presets.mjs`, `website-bundle.mjs`, `scripts/check-website-claims.mjs` | VERIFIED | `[presets]`, `[playground-budget]`, `[effect-isolation]` live on real `dist/` with planted self-checks (24 and 23 cases) |

### Key Link Verification

| From | To | Status |
|---|---|---|
| website `prebuild`/`predev` | built `@qadi/core` `lib/` (`@qadi/core: workspace:*`, `pnpm --filter @qadi/core build`) | WIRED (no alias to `src`) |
| page.js | worker.js | WIRED, lazy: no worker before first interaction |
| playground.astro build-time default | live worker result | WIRED: pre-rendered default equals live run (e2e) |
| presets JSON | claims gate and the landing's two architecture scenarios | WIRED (gate output above) |
| site nav | `/playground/` | WIRED (nav.spec; link gate: 47 pages, 3,422 links resolve) |

### Behavioral Spot-Checks

| Behavior | Command | Result |
|---|---|---|
| Website unit suite | `pnpm --filter @qadi/website test` | 5 files, 72 tests pass |
| Claims gate on the built site | `node scripts/check-website-claims.mjs` | exit 0; presets, budget, isolation lines as above |
| E2E: playground, hostile, share, cold-start, csp | `pnpm exec playwright test ...` from `apps/website` | 39/39 pass; cold start median 128.7 ms (budget 1,500) |
| DoD table and link gate | `node scripts/check-dod-table.mjs`, `check-website-links.mjs` | both pass |
| Preview server cleanup | `pgrep -f "astro preview"` | none left running |

The full `pnpm check:pr` (exit 0, root 9192/9192, Playwright 75) and the mutation run (`MUTATION_EXIT=0`) are taken from the supplied evidence and were not rerun. I did not rerun `states`, `layout` and `nav` specs; the supplied full run covers them.

### Requirements Coverage

| Requirement | Status | Evidence |
|---|---|---|
| PLAY-01 | SATISFIED | Truth 1 |
| PLAY-02 | SATISFIED | Truth 2 |
| PLAY-03 | SATISFIED | Truth 3 |
| PLAY-04 | SATISFIED | Truth 4 |
| PLAY-05 | SATISFIED | Truth 5 |

No orphaned requirements: REQUIREMENTS.md maps only PLAY-01..05 to Phase 132; PLAY-06..09 belong to Phase 133.

### Anti-Patterns Found

None. No `TBD|FIXME|XXX|TODO|HACK` in any phase source or script file. All 15 review findings are `fixed` (`open: 0`), and `132-SECURITY.md` shows `threats_open: 0` (32 of 32 closed).

### Human Verification Required

1. **Non-Chromium browsers.** Test: open `/playground/` in Firefox and Safari, run each preset, use Cmd/Ctrl+Enter, copy a link and open it in a new tab. Expected: same verdicts, a round-tripping `#v1.` link, Safari clipboard takes the tested fallback. Why human: the suite is Chromium only.
2. **Real-network cold start.** Test: load the deployed page cold over a real or throttled network. Expected: first decision well within 1,500 ms and under 200 KB gzip. Why human: measured against localhost only.

### Gaps Summary

No gaps. Every success criterion is backed by code I read and tests or gates I re-ran against the current build. The status is `human_needed` solely because the two items above are, by the phase's own recorded decision, outside what the automated suite covers.

---

_Verified: 2026-12-06_
_Verifier: Claude (gsd-verifier)_
