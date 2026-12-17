# Phase 128: Verification - Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 44 new or modified (from 128-CONTEXT.md D-01 to D-32 and the owner approvals, 128-UI-SPEC.md tables A/B/C, R1-R6, J-*)
**Analogs found:** 41 / 44 (no in-repo analog for the browser benchmark harness itself, the forced-colours closed table in both directions, and a renderer first-commit signal)

Every analog path below is git-tracked (checked with `git ls-files`; no `.gsd` mirror). Line numbers are as of commit `e6e9e6bf4`.
127-PATTERNS.md still holds for the CLI spec helpers (`QadiProcess.ts`, `EdgeUpstream.ts`), `*Text.ts` words and the gate-13 reading;
this map repeats only what 128 copies.

## Verified facts the plans must use

These correct or pin CONTEXT.md's wording:

1. **The 32 call sites (D-04), exact.** `grep -rn "networkidle\|waitForTimeout" examples/*/e2e` gives 33 lines; the 33rd is
   `examples/effect-ui-newsroom/e2e/decideQuiet.ts:4` (a doc comment). The 32:
   - `examples/effect-ui-newsroom/e2e/devtools.spec.ts`: `networkidle` at 128, 155, 240, 254, 274, 288, 304, 321, 341, 358, 398;
     `waitForTimeout(300)` at 161, 277, 308 (14).
   - `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts`: `networkidle` at 167 (on `reader`), 203; `waitForTimeout(1_000)` at 324 (3).
   - `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:114` `waitForTimeout(1_000)` (1).
   - `examples/nextjs-newsroom/e2e/production.spec.ts`: `networkidle` at 27, 101, 122, 145, 159, 178, 199, 227; `waitForTimeout(300)`
     at 107, 148, 182 (11).
   - `examples/nextjs-newsroom/e2e/island.spec.ts:82` `networkidle` (1).
   - `examples/nextjs-newsroom/e2e/ssr.spec.ts:353` `waitForTimeout(1_500)` (1).
   - `examples/plain-page/e2e/production.spec.ts:223` `waitForTimeout(300)` (1).
2. **`retries` today.** All three configs already say the literal `0`: `examples/plain-page/playwright.config.ts:15`,
   `examples/effect-ui-newsroom/playwright.config.ts:28`, `examples/nextjs-newsroom/playwright.config.ts:40`. No project sets
   `retries` and no spec calls `test.describe.configure`. The rule pins the current state; nothing migrates.
3. **`decideQuiet.ts` holds no `waitForTimeout`.** It waits with `setTimeout` inside a Promise
   (`examples/effect-ui-newsroom/e2e/decideQuiet.ts:16-56`). The `quietFor(page, millis, reason)` helper D-04 asks for is new in
   each example; `decideQuiet` stays the model for "quiet on a named request path".
4. **House style scans no example today.** `scripts/check-house-style.mjs:166-190` says `examples/*` and `apps/*` are
   "deliberately **not** scanned". `e2e-waits` is the first rule that reads `examples/*/e2e/**` and `examples/*/playwright*.config.ts`,
   so that doc comment is amended in the same commit (one sentence: the one rule that does, and why).
5. **The stream encoder a fixture can reach.** The real route frames with `@qadi/core`'s `encodeDecisionStream`
   (`packages/core/src/DecisionStream.ts:140-180`) and writes each frame with `sseText`
   (`packages/http/src/DecisionLogHttp.ts:128-129`, `Sse.encoder.write({ _tag: "Event", event, id, data })`) over
   `recordData` (110-115, `encodeStoredRecordString`). `sseText` and `recordData` are **not** exported from `@qadi/http`'s barrel,
   and the plain page does not depend on `@qadi/http`. The fixture uses what is public: `encodeStoredRecordString`
   (`@qadi/core`, `SinkCodec.ts:609-612`) for each frame's data and `effect/encoding/Sse`'s `Sse.encoder.write` for the frame
   text (the same call `sseText` makes), event `backlog` with an `id`, then one `synced` frame whose data is `{"backlog":N}`,
   then `message` frames for the bench's live phase. `encodeDecisionStream` itself needs a `DecisionLog`; building one in the
   preview middleware is possible but heavier. Planner's choice; both use the real encoding.
6. **The 5,000-record generator is not importable as is.** `packages/devtools/bench/Backlog.bench.ts:13-17` builds records with
   `decisionRecord`/`obligationRecord`/`allow` from `../test/helpers.ts`, a test file of `@qadi/devtools`. The example copies the
   **shape** (mulberry32 `seeded` 37-46, `isCopy` 62, `evaluationOf`/`environmentOf` 63-64, 2% obligations 21-23, 85-92) and builds
   records from `@qadi/core`'s public constructors. Evaluation ids carry the namespace (`ev-<ns>-<i>`, CONTEXT `<specifics>`).
7. **The development build needs explicit conditions.** No plain-page config sets `resolve.conditions`. The analog is
   `examples/effect-ui-newsroom/test/Bundle.test.ts:18`: `resolve: { conditions: ["module", "browser", mode === "e2e" ? "production" : mode] }`.
   Use `["module", "browser", "development"]` under `--mode development`.
8. **The bundle sentinel refuses the live marker everywhere.** `scripts/check-bundle-sentinel.mjs:25`
   `ABSENT_EVERYWHERE = ["qadi-sandbox-live", "qadi-joins-live"]`, and `problemsOf` (40-58) requires the renderer behind a dynamic
   import, which the eager development mount does not do. D-02's "the development bundle must carry the sandbox's live marker" is a
   second mode of this script (for example `--development`: marker **present** in some chunk, no lazy-renderer requirement), with
   its own planted cases in `selfCheck` (68-95). Not a second script.
9. **Plain-page typecheck scope.** `examples/plain-page/tsconfig.json` includes `["src", "e2e", "*.config.ts"]`; a `bench/` directory
   must be added to `include` or it is never type-checked. `.gitignore` of the root ignores `dist/` (line 8) only: `dist-dev/` and any
   bench run-file directory need a line (the example's `.gitignore` holds `test-results/`, `playwright-report/`).
10. **Pins the owner approved changing.**
    - D-15: `packages/devtools-ui/test/OnDemand.subject.test.ts:450-459` declares its own `FOCUS_FRAMES = 10` and waits
      `FOCUS_FRAMES + 2` frames (owner approval 2). `src/mount/Eager.ts:19-20` is the `shortcut:` comment and constant; 46-55 the loop.
    - D-13: `packages/devtools-ui/test/dock/CauseColumn.test.ts:69`
      `expect(cell?.getAttribute("title")).toBe(dockText.joins.description(state))` (owner approval 1). Other `title` readers to
      check: `test/Mount.test.ts`, `test/ported/{DecisionLog,Dock,Simulator,QuestionsPanel.gates}.test.ts`, `test/dock/Shell.test.ts`,
      `test/state/{Shell,MatrixGrid,WhyNotView}.test.ts`, `test/effect-ui/CommandJoin.test.ts` (grep hits; most pin `title`s that
      stay).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `examples/plain-page/vite.config.ts` (fixture + bench modes, 3232/3233 previews, dev conditions) | config / example server | streaming (SSE) | itself, `routes` 42-69, `devtoolsRoutes` 79-97 | exact |
| `examples/plain-page/e2e/support/Fixture.ts` (new, `test.extend` namespace cookie) | test support | request-response | `examples/plain-page/e2e/dock.ts:29-35` `allowProbe`/`allowWhoCan` | role-match |
| `examples/plain-page/e2e/support/Waits.ts` (named states + `quietFor`) | test support | event-driven | `examples/effect-ui-newsroom/e2e/decideQuiet.ts` | exact |
| `examples/plain-page/e2e/support/Axe.ts` (scan helper moved out of a11y.spec) | test support | request-response | `examples/plain-page/e2e/a11y.spec.ts:19-213` | exact (move) |
| `examples/plain-page/e2e/dock.ts` (re-export or split) | test support | - | itself | exact |
| `examples/plain-page/e2e/journeys/*.spec.ts` (new, 3-4 tabs each) | test (e2e) | event-driven | `examples/plain-page/e2e/keyboard.spec.ts` | exact |
| `examples/plain-page/e2e/{a11y,production,...}.spec.ts` (migration, helper import) | test (e2e) | - | itself | exact |
| `examples/plain-page/playwright.config.ts` (`production` + `development` projects, two `webServer`s) | config | - | `examples/effect-ui-newsroom/playwright.config.ts:24-62` | exact |
| `examples/plain-page/package.json` (`build:dev`, `check`, `bench`) | config | - | `examples/effect-ui-newsroom/package.json` `build:dev`, `check` | exact |
| `examples/plain-page/tsconfig.json`, `.gitignore` | config | - | itself | exact |
| `examples/plain-page/playwright.bench.config.ts` (new) | config | - | `examples/plain-page/playwright.config.ts` | role-match |
| `examples/plain-page/bench/feed.criteria.json` (new, committed first) | data | - | `.planning/phases/QD-122-dock-island/spike/criteria.json` | exact |
| `examples/plain-page/bench/*.bench.spec.ts` harness (new) | benchmark | streaming + CDP | none in tree (spike deleted); shape in ADR-QD-242 §2 and Measured | no analog |
| `examples/effect-ui-newsroom/e2e/support/Waits.ts` (+ `quietFor`) | test support | event-driven | `examples/effect-ui-newsroom/e2e/decideQuiet.ts` | exact |
| `examples/effect-ui-newsroom/e2e/{devtools,cli-devtools}.spec.ts`, `dev/page-pause.spec.ts` (migration; D-07 keyboard + axe) | test (e2e) | - | `examples/plain-page/e2e/a11y.spec.ts`, `keyboard.spec.ts` | role-match |
| `examples/effect-ui-newsroom/e2e/dev/*` new journeys (time travel, joins, cross-host) | test (e2e) | event-driven | `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts`, `joins.spec.ts` | exact |
| `examples/nextjs-newsroom/e2e/{production,island,ssr}.spec.ts` (migration only) | test (e2e) | - | itself + `Waits.ts` | exact |
| `examples/nextjs-newsroom/e2e/support/Waits.ts` (new) | test support | event-driven | `decideQuiet.ts` | exact |
| `scripts/check-house-style.mjs` (`e2e-waits`, `E2E_QUIET_BUDGET`, table check, plants) | gate rule | batch | `POLICY_WALK_*` block 5920-6087 | exact |
| `scripts/lib/e2e-waits-scan.mjs` (new) | gate scan child | transform | `scripts/lib/policy-walk-scan.mjs` | exact |
| `AGENTS.md` §6 table (`| E2E quiet window | Count | Why |`), §13b sentence | docs | - | §6 policy-walk table | exact |
| `scripts/check-bundle-sentinel.mjs` (development mode) | gate script | file-I/O | itself 40-95 | exact |
| `scripts/bench/criteria.mjs` (measures input, `atMost`/`equals`, self-test cases) | gate script | transform | itself + `.planning/phases/QD-122-dock-island/spike/verdict.mjs` 39-83 | exact |
| root `package.json` `bench` | config | - | `package.json:27` | exact |
| `spec/process/definitions-of-done.md` rows 16, 17, 34 + change history | docs/gate | - | rows 39-41, 58 and line 13 | exact |
| `packages/devtools-ui/src/styles/Stylesheet.ts` (Table A rules, tablist cue R5) | style | - | its own forced-colours lines 81, 383, 407, 490; `.qd-tablist` 121, `.qd-subtabs` 214 | exact |
| `packages/devtools-ui/test/styles/ForcedColours.test.ts` (new, closed table both ways) | test | transform | `test/styles/UiReviewFixes.test.ts` + `cssRule.ts` | role-match |
| `packages/devtools-ui/src/dock/Log.tsx` (drop `title` on id, cause, erased) | component | - | itself 245-318 | exact |
| `packages/devtools-ui/src/dock/panels/Inspector.tsx:371`, `PolicyExplorer.tsx:84`, `Shell.tsx:280-292` (lens) | component | - | `Log.tsx` after the change | exact |
| `packages/devtools-ui/src/dock/panels/PolicyRail` / explorer rail (`aria-current`) | component | - | existing `aria-selected` buttons | role-match |
| `packages/devtools-ui/test/dock/DescriptionCarrier.test.ts` (new) | test | - | `test/dock/CauseColumn.test.ts` | role-match |
| `packages/devtools-ui/src/mount/Eager.ts` + `src/dock/Renderer.tsx` (first-commit signal) | mount / renderer | event-driven | `Eager.ts:37-58`, `Renderer.tsx:103-110` | partial (no signal exists) |
| `packages/devtools-ui/test/OnDemand.subject.test.ts` (pin changed, owner item 2) | test | - | itself 450-459 | exact |
| `spec/decisions/251-*.md` + `index.yaml` | ADR | - | `spec/decisions/242-*.md` (§2 criteria, Measured) and `250-*.md` header | exact |
| `spec/decisions/242-*.md`, `034-*.md` revisions | ADR | - | Document Control blocks | exact |
| `spec/behaviors/36-devtools-island.md` (BEH-QD-1076..1079) | spec | - | its BEH-QD-933.. sections, change history line 13 | exact |
| `spec/invariants.md` (INV-QD-517..519), `spec/traceability.md` | spec | - | INV-QD-516 rows | exact |
| `spec/devtools-spec/*`, `spec/behaviors/28-devtools-screens.md`, 37-41 (reconciliation) | spec | - | `>` blockquote superseded-claim rule (AGENTS §15) | exact |
| `apps/website/src/content/docs/docs/packages/{devtools,devtools-ui}.md` | docs | - | `devtools-ui.md` 1-15 | exact |
| `apps/website/src/content/docs/docs/packages/cli.md` (new) | docs | - | `devtools-ui.md` | role-match |
| `apps/website/astro.config.mjs` (one sidebar line) | config | - | lines 57-58 | exact |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | docs | - | itself | exact |
| `.changeset/*.md` (patch, `@qadi/devtools-ui`) | release note | - | `.changeset/devtools-beyond-the-browser.md` | exact |

## Pattern Assignments

### `examples/plain-page/vite.config.ts` (example server, SSE)

**Analog:** itself. Cookie switch pattern (29-40), route dispatch (42-69), preview middleware that sets the strict policy on every
response (79-97).

Cookie switch (copy for `qadi-fixture=ns:…;backlog:…;seed:…` and the bench cookie):
```ts
const WHO_CAN_ALLOW = /(?:^|;\s*)qadi-who-can=allow(?:;|$)/;
...
} else if (path === "/api/__who-can" && WHO_CAN_ALLOW.test(req.headers.cookie ?? "")) {
```
The decisions route today (62-67) is the no-cookie branch and must stay byte-identical (D-03 "without the cookie the route
answers exactly as today"):
```ts
} else if (path === "/api/__decisions") {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
  res.write('event: synced\ndata: {"backlog":0}\n\n');
}
```
Ports: `const PORT = 3231` (20) and `preview: { host: "127.0.0.1", port: PORT, strictPort: true }` (102). The 3232 and 3233
previews take `--port` on the command line (`vite preview --outDir dist-dev --port 3232 --strictPort`) rather than a second config.
The parse of the fixture cookie is example code under Node; it chooses only which deterministic records are served (CONTEXT "No
threat model"). A malformed value falls back to the no-cookie branch.

---

### `examples/plain-page/playwright.config.ts` (two projects)

**Analog:** `examples/effect-ui-newsroom/playwright.config.ts:24-62`.
```ts
projects: [
  { name: "chromium", testIgnore: "**/dev/**", use: { ...devices["Desktop Chrome"] } },
  {
    name: "development",
    testMatch: "dev/**/*.spec.ts",
    use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3222" },
  },
],
webServer: [
  { command: "node dist-e2e/server/main.js", url: "http://localhost:3221", reuseExistingServer: false, timeout: 60_000 },
  { command: "node dist-dev/server/main.js", url: "http://localhost:3222", ... },
],
```
Plain page differences: names `production` and `development` (D-02), the journeys `testMatch` shared by both, the existing
production-only specs kept on `production` by `testIgnore`/`testMatch`; `127.0.0.1` stays (plain-page 19, 25). Keep `retries: 0`,
`workers: 1`, `fullyParallel: false` (11-15).

`playwright.bench.config.ts`: same file shape, one `webServer` on 3233, one project, `testDir: "./bench"`, a timeout large enough
for two 10 s phases at two throttles.

---

### `examples/plain-page/package.json`

**Analog:** `examples/effect-ui-newsroom/package.json` scripts `build:dev` and `check`:
```json
"check": "pnpm typecheck && pnpm test && pnpm build:e2e && pnpm build:dev && node ../../scripts/check-bundle-sentinel.mjs dist-e2e/client && node scripts/e2e.mjs"
```
Plain page today:
```json
"check": "pnpm typecheck && pnpm build && node ../../scripts/check-bundle-sentinel.mjs dist && playwright install --with-deps chromium && playwright test"
```
Insert `pnpm build:dev && node ../../scripts/check-bundle-sentinel.mjs --development dist-dev` before `playwright install`. Add
`"build:dev": "vite build --mode development --outDir dist-dev"` and `"bench": "pnpm build && playwright test -c playwright.bench.config.ts && node ../../scripts/bench/criteria.mjs …"`.
Root `package.json:27` `"bench": "vitest bench --run"` becomes `vitest bench --run && pnpm --filter @qadi/example-plain-page bench`.
`pnpm example` (`package.json:55`) is unchanged: it already runs the plain page's `check` last.

---

### `examples/*/e2e/support/Waits.ts` (named states, `quietFor`)

**Analog:** `examples/effect-ui-newsroom/e2e/decideQuiet.ts` (whole file, 1-56): a doc comment saying why `networkidle` never
settles with the dock's stream open (3-11), listeners attached before reading `page.requests()`, cleanup in `finally`. Named states
are web-first assertions over a `Page`, in the shape of `openDock` (`examples/plain-page/e2e/dock.ts:43-47`):
```ts
export const openDock = async (page: Page): Promise<void> => {
  await allowProbe(page);
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(dock(page)).toBeVisible();
};
```
"Stream connected" already has a form in the newsroom: `await expect(dock.locator(".qd-strip-item--source")).toContainText("stream · connected", { timeout: 15_000 })`
(`cli-devtools.spec.ts:157`); the words come from `dockText` (D-04), not a literal. "Backlog loaded" reads `aria-rowcount` on
`grid(page)` (`dock.ts:26`). `quietFor(page, millis, reason)` is the one `page.waitForTimeout` per example, named in
`E2E_QUIET_BUDGET`.

---

### `examples/plain-page/e2e/support/Fixture.ts` (`test.extend`)

**Analog:** cookie helpers `examples/plain-page/e2e/dock.ts:29-35`:
```ts
export const allowProbe = (page: Page): Promise<void> =>
  page.context().addCookies([{ name: "qadi-probe", value: "allow", domain: "127.0.0.1", path: "/" }]);
```
The fixture derives `ns` from `testInfo.testId` and sets `qadi-fixture` the same way; every journey imports `test` from here, not
from `@playwright/test`. No in-tree `test.extend` exists to copy (grep); use Playwright 1.65's documented form.

---

### `examples/plain-page/e2e/support/Axe.ts` (shared scan)

**Analog (move):** `examples/plain-page/e2e/a11y.spec.ts`: `TAGS` (19), `INCOMPLETE_ACCEPTED` with reasons (29-69),
`SCROLL_EDGE_CUT` and `cutByScrollEdge` (82-~170), `violationsIn` (178-213). Core call (185-187):
```ts
const results = await new AxeBuilder({ page }).include({ fromShadowDom: [root[0], root[1]] }).withTags(TAGS).analyze();
// A scan that checked nothing would pass vacuously.
expect(results.passes.length, `axe checked rules in ${root.join(" >> ")}`).toBeGreaterThan(0);
```
The animation wait (179-184) reads `#dock-mount > div, .qd-lens-host`; add the banner host (`banner/BannerHost.ts`, on `body`) to
that list and to the roots scanned (D-11). Scheme loop pattern: `for (const colorScheme of ["light", "dark"] as const) { test.describe(…, () => { test.use({ colorScheme }); … }) }` (215-217).
The Effect UI newsroom and the CLI spec import the same shape (D-11): either a copy in their `e2e/support/` or a relative import is
the planner's call; examples do not share a package today.

---

### Journeys `examples/plain-page/e2e/journeys/*.spec.ts`

**Analog:** `examples/plain-page/e2e/keyboard.spec.ts:1-40` (doc comment that says what is read and why; `focusedInDock` after
every press):
```ts
await page.keyboard.press(TOGGLE_CHORD);
await expect(dock(page)).toBeVisible();
expect(await focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });
```
Per-step reads exist already in `dock.ts`: `focusedInDock` (68-80, through `host.shadowRoot.activeElement`), `expectRing` (113-119,
solid 2px accent), `watchPolicy` (135-162, `securitypolicyviolation` + console errors, installed by `addInitScript`), `tab`
(165), `computed` (122-123). Widths: `panelScrollsSideways` and the `scrollWidth` reads in
`examples/plain-page/e2e/access-widths.spec.ts:77-80, 112-124`; the 280px side dock via its `placeRight(page, 280)` helper
(used at 131). Forced colours: `page.emulateMedia({ forcedColors: "active" })` then `computed(...)`. Host modal:
`examples/plain-page/e2e/csp-and-modal.spec.ts`.

---

### `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts` (D-07)

**Analog:** its own served-page tests (155-210): `startDevtools([UPSTREAM], headers)` from `support/QadiProcess.ts:90`, the
`stream · connected` wait (157), CSP read `Reflect.get(globalThis, "__qadiCspViolations")` (176). The two `networkidle` sites
(167, 203) become a named state: 167 waits for the reader's own records (the following `expect.poll` already does), 203 for the
no-session sentence (already asserted at 202) plus a `quietFor` for "asks the proxy for nothing". 324's `waitForTimeout(1_000)`
becomes `quietFor`.

---

### `scripts/check-house-style.mjs` — `e2e-waits` and `E2E_QUIET_BUDGET`

**Analog:** the policy-walk block, `scripts/check-house-style.mjs:5920-6087`. Copy its parts in order:
- header comment naming the ADR and what is counted (5920-5931);
- scan path constant and the budget record with a reason comment per row (5932-5942):
  ```js
  /** @type {Readonly<Record<string, number>>} */
  const POLICY_WALK_BUDGET = {
    // Enumerating the candidate requirements of a policy: …
    "packages/devtools/src/model/Remedies.ts": 4,
  };
  ```
- `…_BUDGET_NAMES` (5949-5952): the declaration each row's count belongs to (`quietFor`), checked to exist;
- plants: `{ what, rel, text, name }`, one per refused form plus `name: null` controls (5953-5972). For `e2e-waits`: `networkidle`
  as a `waitForLoadState` argument, in a template, in a variable; `waitForTimeout` outside `quietFor`; a config with
  `retries: 1`, `retries: process.env.CI ? 2 : 0`, a per-project `retries`, `test.describe.configure({ retries: 1 })`; controls: a
  comment naming both, `waitForTimeout` inside `quietFor`, `retries: 0`;
- scratch dir + tsconfig + `runTypescriptChild(SCAN, [scratch, ...names], { timeoutMs })` (5974-5998);
- the per-file compare in both directions with a message naming the AGENTS.md table (5999-6027);
- each plant judged, failure tagged `[…-self-check]` (6028-6047);
- the `catch` that names the typescript version (6048-6056) and `finally rmSync`;
- the AGENTS.md table check (6059-6087), header regex `/^\|\s*Policy walk\s*\|\s*Count\s*\|\s*Why\s*\|/`.
The file walk: `listEffectUiFiles(join(ROOT, prefix))` is the existing walker; the prefixes are `examples/plain-page/e2e/`,
`examples/effect-ui-newsroom/e2e/`, `examples/nextjs-newsroom/e2e/` plus the `examples/*/playwright*.config.ts` files. A walk that
finds no file fails (5980-5982).

### `scripts/lib/e2e-waits-scan.mjs` (new)

**Analog:** `scripts/lib/policy-walk-scan.mjs` (1-88): `typescript/unstable/sync` `API`, `nameServerPids()`, one JSON line per
file `{ file, count, names, declared }`, `isStringy` for string and no-substitution template literals (37-38). Differences: count
every string literal or template part whose text contains `networkidle`; every `waitForTimeout` property access not inside a
function declared as `quietFor`; for a config file, the `retries` property values (refuse anything but numeric literal `0`, and any
`retries` under `projects` or inside a `describe.configure` call).

### `AGENTS.md`

**Analog:** §6 "Policy walk" paragraph and table (`| Policy walk | Count | Why |`). Add `| E2E quiet window | Count | Why |` with
one row per example's `Waits.ts` (count 1). §13b gets one sentence on the journeys (D-29 step 12).

---

### `scripts/check-bundle-sentinel.mjs` (development mode)

**Analog:** itself. `ABSENT_EVERYWHERE` (25), `absentProblemsOf` (61-64), the self-check with planted manifests (68-95), main
(97-114). The development mode inverts one list: `qadi-sandbox-live` must be in **some** chunk, and the lazy-renderer rule is
skipped (the eager mount loads it statically). Add planted cases: a development manifest without the marker fails, with it passes.

---

### `scripts/bench/criteria.mjs` (measures input)

**Analog A:** itself. `decide` (59-87) with `Refused` for an unknown kind and a workload not named; `render` TSV (89-93);
`status` exit 0/1/2 (115-125); the self-test writes temp files and spawns itself per case (127-218).
**Analog B (the measures form):** `.planning/phases/QD-122-dock-island/spike/verdict.mjs` (tracked): `read` validates `op` is
`<=` or `==` (39-53), `passes` (57-58):
```js
const passes = (op, value, bound) =>
  value !== undefined && (op === "<=" ? typeof value === "number" && Number.isFinite(value) && value <= bound : value === bound);
```
and the line format (78-83) `[criterion, measure, value, op, bound, verdict, scope].join("\t")`. A measure with no value is a
MISS (ADR-QD-242 §2). The run-file shape is `{ <scope>: { <measure>: value } }`, `results.json`'s shape. The existing `vitest`
input path must keep passing its eleven cases unchanged.

### `examples/plain-page/bench/feed.criteria.json`

**Analog:** `.planning/phases/QD-122-dock-island/spike/criteria.json`: `{ host, criteria: [{ id, title, inputs: { backlog, rates,
run_seconds, scroll_steps, scroll_px, arrow_down_presses }, measures: [{ name, op, bound, unit, scope }], records: [...] }] }`.
F1-F5 from D-18; records (`recorded_not_judged: true`) for F5's frame p95 and the development build.

### Harness (no in-tree analog)

The spike harness was deleted (ADR-QD-242 §4). Its shape is ADR-QD-242 §2 (C1 inputs) and Measured (294-330). Use CDP through
`page.context().newCDPSession(page)` as `cli-devtools.spec.ts:194-199` already does (`cdp.send("Network.enable")`); the bench
sends `Emulation.setCPUThrottlingRate`, `HeapProfiler.collectGarbage`, `Runtime.getHeapUsage`.

---

### `packages/devtools-ui/src/styles/Stylesheet.ts`

**Analog:** its existing forced-colours lines, one `@media` per feature:
```ts
`@media (forced-colors: active) { .qd-matrix-cell--selected { border-left: 3px solid Highlight; } }`,   // 383
`@media (forced-colors: active) { :host(.qd-banner-host) { background: Canvas; color: CanvasText; border: 3px solid CanvasText; } }`, // 490
```
Table A of 128-UI-SPEC gives every new rule's declarations. R5's cue goes on `.qd-tablist` (121) and `.qd-subtabs` (214), which
already carry `overflow-x: auto`.

### `packages/devtools-ui/test/styles/ForcedColours.test.ts` (new)

**Analog:** `test/styles/UiReviewFixes.test.ts:1-37` (`declarationsOf(ISLAND_CSS, selector)` from `test/styles/cssRule.ts`, which
reads one level of `@media`, cssRule.ts:1-11). Coverage-swatch precedent reading the forced lines by prefix:
`test/styles/Stylesheet.test.ts:312-313`
```ts
const forced = ISLAND_CSS.split("\n").filter((line) => line.startsWith("@media (forced-colors: active) { .qd-cov"));
```
"Both directions" (D-12): table A ∪ B ∪ C must equal the set of classes whose rules set a colour-only state property
(`background`, `box-shadow`, `border-*-color`, `color` on a state modifier), read from `ISLAND_CSS`; a new class in neither table
fails, and a table row naming no class in the sheet fails. Planted failure seen once (D-31).

---

### `packages/devtools-ui/src/dock/Log.tsx` and siblings (D-13)

**Analog:** `Log.tsx:300-317` today:
```tsx
<Cell column="id" describedBy={idDescribed} title={idText}>
  …
  {idText !== undefined && (<span className="qd-visually-hidden" id={idDescribed}>{idText}</span>)}
</Cell>
```
Drop `title` where `describedBy` is set: id (300), cause (311), erased mark (281). `Cell` (245-254) keeps its `title` prop for
`pair` (297), which has no description. Same edit at `panels/Inspector.tsx:371`, `panels/PolicyExplorer.tsx:84` and the lens
button `Shell.tsx:286-287` (`title` only when `aria-describedby` is undefined). Strip items `Shell.tsx:369` unchanged (UI-SPEC).
The new test copies `test/dock/CauseColumn.test.ts` rendering and asserts no element has both `title` and an `aria-describedby`
whose target's text equals it.

### `packages/devtools-ui/src/mount/Eager.ts` + `src/dock/Renderer.tsx` (D-15)

**Analog:** `Eager.ts:37-58` (the frame loop over `nextFrame`, `focusIf()`, `root?.querySelector(SELECTED_TAB)`), and the
renderer's `createRoot(...).render(<Dock …/>)` inside `Effect.acquireRelease` (`Renderer.tsx:103-110`). The `IslandRenderer`
contract is `render: (input) => Effect<void, never, Scope>` (`Mount.ts:134-136`); a first-commit signal is either a field on
`IslandInput` the renderer completes (a `Deferred`) or a callback `Dock` calls from its first `useEffect`. No in-tree precedent;
keep it inside `src/dock/` and `src/mount/` (13b import rows). The test that pinned the frame count:
`test/OnDemand.subject.test.ts:450-459` (owner-approved change, item 2).

---

### `spec/decisions/251-*.md`

**Analog:** header Document Control of `spec/decisions/250-*.md:1-12`; sections `## Context`, `## Decision` (lettered or numbered
subsections), `## Consequences`, `## What enforces it`, `## Related`; pre-registration wording and Measured section of
`242-*.md:61-73, 294-330` ("Git order is the proof", "Bounds are inclusive", "A measure with no value … is a miss"). Index row
`spec/decisions/index.yaml:825-826`:
```yaml
  - id: "ADR-QD-250"
    file: "250-the-cli-is-an-application-….md"
```

### `spec/process/definitions-of-done.md`

Rows 40-41 (16, 17) and 58 (34) are reworded; the command column is unchanged, so `check-dod-table.mjs` check 1 holds. Add a
change-history entry in the line-13 format (`1.36 (2026-12-14): Steps 16, 17 and 34 …`). Gate 11 also checks every "gate N" in
prose names its command (check-dod-table.mjs:19-28).

### Docs

- Website page frontmatter and opening: `apps/website/src/content/docs/docs/packages/devtools-ui.md:1-15` (`title`,
  `description`, an install `sh` fence). Every `typescript` fence is compiled by gate 29 (`node scripts/check-website-doc-examples.mjs`).
- Sidebar: `apps/website/astro.config.mjs:57-58` `{ label: "@qadi/devtools-ui", slug: "docs/packages/devtools-ui" }`; add one
  `@qadi/cli` line.
- BEH sections: `spec/behaviors/36-devtools-island.md` `## BEH-QD-NNN: <claim>` headings (43, 131, …), and its change-history line 13.

## Shared Patterns

### Waiting in e2e
**Source:** `examples/effect-ui-newsroom/e2e/decideQuiet.ts`. **Apply to:** every spec in all three examples. Named state or
web-first `expect`; an absence is `quietFor` only.

### Reading inside the shadow root
**Source:** `examples/plain-page/e2e/dock.ts:68-123` (`focusedInDock`, `focusRing`, `expectRing`, `computed`). **Apply to:** every
journey step (D-05 focus visible and never lost).

### CSP and console watch
**Source:** `examples/plain-page/e2e/dock.ts:135-162` `watchPolicy`. **Apply to:** every journey, both builds.

### Budget + table + plants house rule
**Source:** `scripts/check-house-style.mjs:5920-6087` with `scripts/lib/policy-walk-scan.mjs`. **Apply to:** `e2e-waits`.

### Pre-registered criteria, read by a script
**Source:** ADR-QD-242 §2, `spike/criteria.json`, `spike/verdict.mjs`, `scripts/bench/criteria.mjs`. **Apply to:** F1-F5, the
reader's measures form, ADR-QD-251.

### Self-checks that plant
**Source:** `scripts/check-bundle-sentinel.mjs:68-95`, `criteria.mjs:127-218`. **Apply to:** the sentinel's development mode,
the measures cases, `e2e-waits` (D-31: each seen failing once).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `examples/plain-page/bench/*` harness | benchmark | streaming + CDP | The ADR-QD-242 spike harness was deleted at its verdict; only its description, criteria, results and `verdict.mjs` survive |
| `packages/devtools-ui/test/styles/ForcedColours.test.ts` (the both-directions half) | test | transform | No stylesheet test enumerates classes by property today; `cssRule.ts` reads by selector only |
| Renderer first-commit signal | renderer | event-driven | Focus has only ever waited on frames (`Eager.ts`) |

## Metadata

**Analog search scope:** `examples/*/{e2e,playwright*.config.ts,vite.config.ts,package.json,scripts}`, `scripts/` (house style,
sentinel, DoD, bench), `scripts/lib/`, `packages/devtools-ui/{src,test}`, `packages/devtools/bench`, `packages/core/src`
(stream, codec), `packages/http/src`, `spec/decisions`, `spec/process`, `spec/behaviors`, `apps/website`,
`.planning/phases/QD-122-dock-island/spike`.
**Files scanned:** about 60.
**Pattern extraction date:** 2026-12-14.
