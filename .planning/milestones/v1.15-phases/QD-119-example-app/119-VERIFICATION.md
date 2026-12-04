---
phase: QD-119-example-app
verified: 2026-12-04T04:10:00Z
status: passed
score: 12/12 must-haves verified
covered_files:
  - ".planning/phases/QD-119-example-app/119-01-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-01-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-02-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-02-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-03-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-03-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-04-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-04-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-05-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-05-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-06-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-06-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-07-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-07-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-08-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-08-SUMMARY.md"
  - ".planning/phases/QD-119-example-app/119-09-PLAN.md"
  - ".planning/phases/QD-119-example-app/119-09-SUMMARY.md"
  - "examples/effect-ui-newsroom/README.md"
  - "examples/effect-ui-newsroom/e2e/hydration.spec.ts"
  - "examples/effect-ui-newsroom/e2e/layout.spec.ts"
  - "examples/effect-ui-newsroom/e2e/session.spec.ts"
  - "examples/effect-ui-newsroom/package.json"
  - "examples/effect-ui-newsroom/src/client/SubjectCookie.ts"
  - "examples/effect-ui-newsroom/src/client/main.ts"
  - "examples/effect-ui-newsroom/src/client/start.ts"
  - "examples/effect-ui-newsroom/src/domain/articles.ts"
  - "examples/effect-ui-newsroom/src/domain/listing.ts"
  - "examples/effect-ui-newsroom/src/domain/policies.ts"
  - "examples/effect-ui-newsroom/src/domain/users.ts"
  - "examples/effect-ui-newsroom/src/server/api.ts"
  - "examples/effect-ui-newsroom/src/server/app.ts"
  - "examples/effect-ui-newsroom/src/server/content.ts"
  - "examples/effect-ui-newsroom/src/server/main.ts"
  - "examples/effect-ui-newsroom/src/server/page.ts"
  - "examples/effect-ui-newsroom/src/server/session.ts"
  - "examples/effect-ui-newsroom/src/server/store.ts"
  - "examples/effect-ui-newsroom/src/ui/App.ts"
  - "examples/effect-ui-newsroom/src/ui/Article.ts"
  - "examples/effect-ui-newsroom/src/ui/ArticleContent.ts"
  - "examples/effect-ui-newsroom/src/ui/Commands.ts"
  - "examples/effect-ui-newsroom/src/ui/Desk.ts"
  - "examples/effect-ui-newsroom/src/ui/Live.ts"
  - "examples/effect-ui-newsroom/src/ui/Toolbar.ts"
  - "examples/effect-ui-newsroom/src/ui/Viewer.ts"
  - "examples/effect-ui-newsroom/src/ui/routes.ts"
  - "examples/effect-ui-newsroom/src/ui/styles.ts"
  - "examples/effect-ui-newsroom/test/Adoption.ssr.test.ts"
  - "examples/effect-ui-newsroom/test/Article.test.ts"
  - "examples/effect-ui-newsroom/test/Canary.test.ts"
  - "examples/effect-ui-newsroom/test/Catalog.test.ts"
  - "examples/effect-ui-newsroom/test/Concurrency.test.ts"
  - "examples/effect-ui-newsroom/test/Desk.test.ts"
  - "examples/effect-ui-newsroom/test/Enforcement.test.ts"
  - "examples/effect-ui-newsroom/test/Fresh.test.ts"
  - "examples/effect-ui-newsroom/test/Headers.test.ts"
  - "examples/effect-ui-newsroom/test/Hydration.test.ts"
  - "examples/effect-ui-newsroom/test/Session.test.ts"
  - "examples/effect-ui-newsroom/test/Switch.play.test.ts"
  - "examples/effect-ui-newsroom/test/support/Harness.ts"
  - "package.json"
  - "spec/process/definitions-of-done.md"
covered_digest: "v4:sha256:81ab3fc8fcf157fb1cef5d58d5e0b99313be220d8a2c325db28771eda24f96d6"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 11/12
  gaps_closed:
    - "Desk: one table with a sticky header, no pagination; under 641px it scrolls inside a focusable role=\"region\" (sticky header defeated by unconditional .table-wrap overflow-x: auto; fixed in 8105054a)"
  gaps_remaining: []
  regressions: []
---

# Phase QD-119: Example App Verification Report

**Phase Goal:** A working Effect UI app shows the whole feature end to end: server-rendered decisions hydrate without a flash, a denied action is hidden, and enforcement stays with `@qadi/http`.
**Verified:** 2026-12-04
**Status:** passed
**Re-verification:** Yes, after gap closure (commit 8105054a)

## Goal Achievement

The goal is met in the code. The example is a real Effect UI app with a per-request server render, hydration that asks nothing inside the adoption window, a publish button that is absent (not disabled) for a reporter and a reader, and two `addGuardedRoute` routes that refuse a forged projection which `/__decide` allows. I re-ran the example's typecheck (exit 0) and its Vitest suite (12 files, 71 tests, all pass) in this session. The Playwright run (18 specs) is taken from the recorded gate log, because I did not start a server. Nothing under `packages/` changed in the phase (`git diff --stat dded0deb..HEAD -- packages` is empty).

### Observable Truths (ROADMAP contract and plan must-haves, grouped)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | Server render through the example's own per-request handler: fresh registry, keyed subject key, server-role `decisionLayer` with `localEvaluation(EvaluationServicesNone)`, `Router.static`, `renderToHtml`, `serializeState` in `#state` (EXAPP-01) | VERIFIED | `src/server/page.ts` `pageHandler` builds `environment(...)` inside the request scope and embeds `serializeState` in `documentOf`; no per-request value at module scope. `Concurrency.test.ts` "two requests share no atom value" passes. |
| 2 | Cookies and headers: `qadi_session` (HttpOnly, Secure, SameSite=Lax) and `qadi_subject` (not HttpOnly), cleared with Max-Age=0 on sign-out; `private, no-store` + `Vary: Cookie` on 200/404/redirect/500 (EXAPP-01) | VERIFIED | `session.ts`, `pageRoute`/`withPrivateHeaders` in `page.ts`; `Session.test.ts`, `Headers.test.ts` pass; `e2e/session.spec.ts` asserts the attributes in Chromium (gate log: 18 e2e passed). |
| 3 | Two subjects' pages hold only their own decisions under concurrency: 50 interleaved A/B pairs with a held render (EXAPP-01) | VERIFIED | `Concurrency.test.ts:72` (uses `beforeRender` hold); passes in my run. |
| 4 | No flash: a seeded decision causes no client fetch inside the adoption window; first client frame equals the served markup; seeds re-checked once after the window (EXAPP-02) | VERIFIED | `Hydration.test.ts` tests 2 and 3 assert `fetches.every(!inWindow)`, `callsBeforeAdoption === 0`, `frames[1] deepEquals frames[0]`; `Adoption.ssr.test.ts` runs `Ssr.ssr`; `e2e/hydration.spec.ts:59-78` repeats the window claim in Chromium and `toHaveLength(2)` for the desk re-check. |
| 5 | A page for A loaded with B's cookie adopts no seed and starts Pending; first `/__decide` names B's key; a gate mounted later fetches (EXAPP-02) | VERIFIED | `Hydration.test.ts` test 1 (no `Allowed`/`Obligated` state and no "Publish article" in any client frame, first client frame `Pending`, every call under B's key) and the "late Show details gate" test. The plan's own assumption (no `Fresh` reading is produced; "no seed read" is the tested form) is honoured and recorded. |
| 6 | Hidden denied action: no publish button, placeholder or text for a reporter and a reader, in served HTML and hydrated DOM; editor sees it; obligated allow renders only the `Needs sign-off` chip (EXAPP-03) | VERIFIED | `Article.ts` `Can` for `publishArticle` has no `denied` arm; sign-off gate renders only through `obligated`. `Hydration.test.ts` sign-off test; `e2e/hydration.spec.ts:83-125` (JavaScript disabled and hydrated). |
| 7 | 200-row table served in two requests: desk asks `decisions(editArticle, ...)` per row with `decisionAt`; re-check is exactly two POSTs (100 + 100); each row a distinct question (D-16a) (EXAPP-03) | VERIFIED | `Desk.ts` reads each row with `decisionAt`; `policies.ts` `editArticle` holds `a-013/a-076/a-131/a-188` by id (`HELD_ARTICLE_IDS`) so rows are distinct; `Desk.test.ts:50` and `Switch.play.test.ts:88` assert two `/__decide` requests; Chromium spec asserts the same. |
| 8 | Enforcement stays with `@qadi/http`: a forged projection allowed by `/__decide` is still 403 from `GET /api/articles/:id` and `POST .../publish`; concurrent forged publishes both 403; loadResource reads only the server-held article (EXAPP-03) | VERIFIED | `src/server/api.ts` (`addGuardedRoute` with `loadArticle` from `ArticleStore` by path id only); `Enforcement.test.ts` first and third tests read the real routes; the honest resource is `SeededDeny`, the forged ones `SeededAllow`, and the routes answer 403 with no article field in the body. |
| 9 | A canary in a denied body never reaches HTML, page state, a content result, a `/__decide` reply or the client message log; control: an allowed reader receives it (EXAPP-03) | VERIFIED | `Canary.test.ts` (3 tests, including the control and a freshly mounted client); `e2e/hydration.spec.ts:248`. Content travels only as the closed `Readable \| Withheld` union (`ArticleContent.ts`). |
| 10 | Sign-out and back-after-switch show no previous `Allowed` frame; subject key read only from the `qadi_subject` cookie; `pageshow`/`visibilitychange`/`focus` re-read it (EXAPP-04) | VERIFIED | `Switch.play.test.ts` (switch, sign-out, back, failure cases, `pageshow`/`visibilitychange`/`focus` each, `Re-check access`); `SubjectCookie.ts`; `e2e/hydration.spec.ts:148-221` including `page.goBack()` and a dispatched `pageshow`. The fresh branch (`replaceChildren` then mount once) is covered by `Fresh.test.ts` and `e2e/hydration.spec.ts:223`. |
| 11 | The newsroom uses the core imports; `pnpm example` runs both examples inside `pnpm check`; DoD step 16 and renumbering; README and traceability and website link (EXAPP-04) | VERIFIED | `examples/` has no `@qadi/react` import of `outcomeOf`/`currentDecision`/`DecisionOutcome`/`DecisionResult`/`ClientDecision`/`Seeded*`/`permits`/`isSeeded` (the only text hit is a comment in the Next.js example); `Guards.tsx` and the newsroom import `outcomeOf` from `@qadi/core`. Root `package.json` `example` script runs both filters. `node scripts/check-dod-table.mjs` exit 0 (29 steps, 221 references), `verify-traceability.sh --strict` 21 pass / 0 fail, `spec-revise --check` ok. README says "twenty-nine gates", the website's `See it running` link exists once, `spec/traceability.md` lists the example's test files. `reports/119-09-check.log` ends `exit=0` with 18 Playwright specs passed. |
| 12 | Desk table has a sticky header, no pagination, and scrolls inside a focusable region under 641px (119-04) | VERIFIED (gap closed) | `styles.ts` no longer has a top-level `.table-wrap` rule (grep: the only `.table-wrap` rule is line 60, inside `@media (max-width: 640px)`), so at >= 641px the wrapper is not a scroll container and `th { position: sticky; top: 0 }` (line 52) pins to the viewport. `Desk.ts:110-114` keeps `role="region"`, `aria-label`, `tabindex="0"` on the wrapper; no pagination. New `e2e/layout.spec.ts:88` at 1280px scrolls row 150 into view, asserts `scrollY > 1000` and the first `th` at y within 1px of 0; the orchestrator saw it fail before the fix (y = 6257.7) and pass after (log: spec 18 passed). |

**Score:** 12/12 truths verified. `behavior_unverified`: 0. The behaviour-dependent truths (window, cancellation on switch, forged 403, canary) each have a named passing test.

### Judgement on the UI-REVIEW warnings (17/24, code-only)

| Warning | Breaks a must-have or the goal? | Disposition |
| ------- | ------------------------------- | ----------- |
| Sticky header defeated by `overflow-x:auto` | Yes, one literal must-have (119-04 Desk table "sticky header"); not the goal | Closed by 8105054a (see truth 12). |
| No visible "Published." after publish | No. The must-have is "after a successful publish the status reads `published` and the decisions are re-asked". `Commands.ts` `invalidates: () => [QadiDecision, ArticleContent]`, and `Article.test.ts:123` asserts the meta line reads `politics desk · published · by karim` after the publish. The review's "meta line not re-read" is incorrect. The live-region "Published." (`Article.test.ts:130`) is announced, not drawn as a sighted-only line. | Not a gap. Advisory. |
| Article gates have no `failed` arm / no "Checking…" on the sign-off gate | No. Must-haves say a Failed publish or sign-off gate "renders no button / neither chip nor button", and that the actions bar shows `Checking…` while Pending. The `publishArticle` gate has a `pending` arm showing `Checking…`, and both gates render nothing on Failed, which is what the plan states. The UI-SPEC's once-per-page alert is a spec nicety, not a plan truth. | Not a gap. Advisory. |

### Required Artifacts (levels 1-4)

| Artifact | Status | Details |
| -------- | ------ | ------- |
| `src/domain/policies.ts` (`definePolicies` catalog) | VERIFIED | four policies, no port leaf, held-article rule per D-16a; `Catalog.test.ts` evaluates every persona |
| `src/server/page.ts` / `app.ts` / `session.ts` / `api.ts` | VERIFIED | substantive, wired in `appLayer`, real data via `ArticleStore` |
| `src/ui/Desk.ts`, `Article.ts`, `ArticleContent.ts`, `Commands.ts`, `Toolbar.ts`, `App.ts` | VERIFIED | per-row `decisionAt`, `Can` gates, closed content union, `invalidates` as a function, `RecheckOnAdoption` under the root |
| `src/client/SubjectCookie.ts`, `start.ts`, `main.ts` | VERIFIED | cookie is the only key source; `readPageState` branch with `replaceChildren` |
| `src/server/main.ts`, `vite.config.ts`, `playwright.config.ts` | VERIFIED | Node entry, production build, e2e against `node dist/server/main.js` on 3221 |
| `test/*.test.ts` (12 files) and `e2e/*.spec.ts` (3 files) | VERIFIED | all named plan files exist; the 71 unit tests pass in this session |
| `README.md`, `spec/traceability.md`, `spec/process/definitions-of-done.md`, root `package.json` | VERIFIED | content checked above |

Data-flow trace: every rendered decision comes from the real decisions route or the server's `decisionLayer` over the shared catalog; every article field comes from `ArticleStore` through the guarded read or the server fetcher. No static or hardcoded fallback feeds a rendered gate.

### Key Link Verification

| From | To | Status |
| ---- | -- | ------ |
| `page.ts` server-role `decisionLayer` | `renderToHtml` | WIRED |
| `app.ts` `decisionsRoute(catalog, { key })` | same Mac key as `page.ts` | WIRED (one `makeKey`) |
| `App.ts` `RecheckOnAdoption` | root, once | WIRED |
| `api.ts` `loadResource` | `ArticleStore.find` | WIRED |
| `Commands.ts` `invalidates` | `QadiDecision`, `ArticleContent` | WIRED (function form) |
| `Toolbar.ts` `SetSubject` | cookie read-back after `SignIn` | WIRED |
| root `package.json` `example` | `@qadi/example-effect-ui check` | WIRED |
| DoD step 16 | `pnpm check` expansion | WIRED (`check-dod-table.mjs` exit 0) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Example typechecks | `pnpm typecheck` in `examples/effect-ui-newsroom` | exit 0 | PASS |
| Example unit and play tests | `pnpm test` (vitest run) | 12 files, 71 tests passed | PASS |
| DoD table matches `pnpm check` | `node scripts/check-dod-table.mjs` | 29 steps, 221 references | PASS |
| Traceability | `bash spec/scripts/verify-traceability.sh --strict` | 21 pass, 0 fail | PASS |
| Spec revisions | `node scripts/spec-revise.mjs --check` | ok | PASS |
| Library untouched | `git diff --stat dded0deb..HEAD -- packages` | empty | PASS |
| Browser specs | recorded `reports/119-gap-example-check.log` (`pnpm --filter @qadi/example-effect-ui check`, exit 0 per orchestrator; 19 Playwright specs passed, including `layout.spec.ts:29` 375px no-sideways-scroll and `:88` 1280px sticky header); earlier `reports/119-09-check.log` and `reports/119-regression-check-pr.log` | not re-run here: no server started | SKIP (relied on log) |
| Gap-fix scope | `git show 8105054a --stat` | only `src/ui/styles.ts` (+2/-1) and `e2e/layout.spec.ts` (+16); `git diff --stat 8105054a~1 HEAD -- packages` empty | PASS |

### Probe Execution

No `probe-*.sh` is declared by this phase. Not applicable.

### Requirements Coverage

Plan frontmatter declares EXAPP-01..04 across plans 01 to 09; REQUIREMENTS.md maps exactly those four to Phase 119 (all marked Complete). No orphaned requirement.

| Requirement | Source Plans | Status | Evidence |
| ----------- | ------------ | ------ | -------- |
| EXAPP-01 | 01, 03, 02, 07 | SATISFIED | Truths 1 to 3 |
| EXAPP-02 | 02, 04, 07, 08 | SATISFIED | Truths 4, 5 |
| EXAPP-03 | 01, 02, 04, 05, 07 | SATISFIED | Truths 6 to 9 |
| EXAPP-04 | 03, 06, 07, 08, 09 | SATISFIED | Truths 10, 11 |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| (examples `src/` and `e2e/`) | n/a | `TBD`/`FIXME`/`XXX`/`TODO`/`console.*`/`NODE_ENV` | none found | clean |
| `src/server/main.ts` | 16 | `import { createServer } from "node:http"` | Info | Contradicts the literal plan 07 wording "nothing under `src/` imports a Node built-in", but it is the Node entry itself, the one place plan 07 allows Node, and `NodeHttpServer.layer` needs it. Recorded in 119-07-SUMMARY. The `no-node-builtin-import` gate covers `packages/*/src` only. |
| `src/ui/styles.ts` | 59-60 | `.table-wrap { overflow-x: auto }` now only under `max-width: 640px` | Info | Gap closed. At <= 640px the wrapper is again the scroll container, so the sticky header does not stay on screen there; that is the plan's scoping (the region must scroll sideways under 641px) and the must-have's sticky claim is asserted at desktop width only. |
| UI-REVIEW minor items (no hover state, `#fff` literals, disabled publish contrast, article document title) | n/a | polish | Info | No must-have. |

Review state: 119-REVIEW-FIX shows CR-01 (open redirect) fixed, and the guard is present in `page.ts` (`/^\/(?![/\\])/`); 119-SECURITY reports `threats_open: 0`; five Info items remain open and none breaks a truth.

### Human Verification Required

None. Optional: a visual pass at 375px, where the header is not sticky because the wrapper scrolls sideways (intended).

### Gaps Summary

No gaps. The one gap from the previous report (sticky header defeated by an unconditional `overflow-x: auto` wrapper) is closed in code and pinned by a Chromium test that was red before the fix. Every other truth is carried forward unchanged: the fix touched only the stylesheet and one e2e file, and the 375px layout specs still pass in the gap-fix gate log.

---

_Verified: 2026-12-04 (re-verification)_
_Verifier: Claude (gsd-verifier)_
