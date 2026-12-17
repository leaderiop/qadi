---
phase: "128"
slug: "verification"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on (high) severity (the blocking gate)
threats_open: 0
threats_total: 55
threats_closed: 55
threats_open_nonblocking: 0
block_on: high
asvs_level: 1
register_authored_at_plan_time: true
created: "2026-12-16"
---

# Phase 128 (verification) - Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register source: the `<threat_model>` blocks of `128-01-PLAN.md` to `128-40-PLAN.md`: T-128-01 to T-128-54 (each in exactly one plan) and T-128-SC, which every one of the 40 plans declares and which is one row here. 55 threats.
> Audited by `gsd-security-auditor` on 2026-12-16 at HEAD `471e2a25b` (plan 40's close), re-read at `bc397b2d6`, whose three later commits add and drop `packages/devtools/test/model/Phase128Records.test.ts` and add `128-VALIDATION.md` and change no source. Branch `devtools`, ASVS level 1 (the mitigation is present in the cited file and, for a test or script, it runs green), `block_on: high`. Phase base `7931441274f9` (`128-01-base.sha`).
> Path shorthand in the register: `pp/` is `examples/plain-page/`, `nr/` is `examples/effect-ui-newsroom/`, `ui/` is `packages/devtools-ui/`, `dt/` is `packages/devtools/`, `cli/` is `packages/cli/`, `hs` is `scripts/check-house-style.mjs`, `sentinel` is `scripts/check-bundle-sentinel.mjs`, `P/` is `.planning/phases/QD-128-verification/`.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| spec text to later plans (plans 01, 02) | the ADR, the criteria and the invariants are what executors implement and judge against | bounds, invariants, behaviours |
| e2e to the owner's machine (plans 03, 27, 40) | servers the suites start share the machine with the owner's tunnel on 3211/3212 and other worktrees | ports, processes |
| e2e code to the merge gate (plans 03, 04, 07, 09, 13) | a wait, a retry, a vacuous judge or a narrowed scan turns a failing claim into a passing one | test verdicts |
| build condition to bundle and dock (plans 05, 08, 10, 11, 12, 21, 22) | `#sandbox`, `#joins`, `#timeTravel` and `#mount` must give a production build only their off modules | development-only code |
| test or bench cookie to example preview (plans 06, 08, 14, 24) | a cookie value chooses the records, mode and feed the example preview serves (example code under Node, never packed, bound to 127.0.0.1) | `qadi-fixture`, `qadi-bench` cookie text |
| journey to page storage (plan 10) | Pins writes page storage; each Playwright context starts empty | pins |
| stylesheet to the user's forced palette and to page policy (plans 15, 16, 19) | a state carried by an author colour or a style attribute string disappears or is refused | CSS |
| dock to assistive technology and host focus (plans 17, 18, 20) | a description read twice, or focus taken from a host field | accessibility tree, focus |
| browser page to CLI proxy (plan 22) | the served page reaches upstreams only through the proxy's closed table | per-run secret, records |
| run file and measurement to verdict and record (plans 23, 24, 25) | a number becomes PASS or MISS only through the pre-registered reader, against bounds fixed first | benchmark measures |
| reviewer and review finding to record and change (plans 26, 27) | a finding left out of the ledger, or a fix that silently changes a pinned expectation | ledger rows, test expectations |
| docs to integrators and operators (plans 28, 29) | an operator copies a command line, credentials included; an integrator ships a weaker option | option text, command lines |
| spec to readers and later phases (plans 30 to 36) | a false claim, or history rewritten to hide a drift | normative text |
| gate description to contributors (plan 37) | a definition of done that says less or more than `pnpm check` does | DoD table, package versions |
| this phase to earlier phases' proofs (plans 38, 39) | an edit here can invalidate a truth an earlier verification recorded | `*-VERIFICATION.md` |
| the phase to the merge gate and the public surface (plan 40) | every check `pnpm check` runs; the published names | public exports |
| npm registry to the workspace (every plan, T-128-SC) | a package install brings third-party code into the tree | tarballs, lockfile |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-128-01 | Tampering | a benchmark bound moved after a measurement (plan 01) | medium | mitigate | `pp/bench/feed.criteria.json` and ADR-QD-251 land in one commit, `f606771c7`, which holds no harness file (`git ls-tree f606771c7` has no `feed.measure.ts` or `playwright.bench.config.ts`) and is an ancestor of the first harness commit `a27bd7375` (`git merge-base --is-ancestor`); `git diff f606771c7 HEAD` on the criteria file only adds F6 and F7 and changes no F1 to F5 bound | closed |
| T-128-02 | Repudiation | an earlier finding silently dropped from the review (plan 01) | low | mitigate | Mapping holds: `P/128-ui-ledger.md:164-187` maps all 19 carried items, every review finding names an L-id (NEW-01 to NEW-09 are L-119 to L-126), and no row is `open`. Not held: "`fixed` needs a named commit". 12 rows are `fixed` with no commit, citing a review observation or a plan instead: L-18, L-20, L-22, L-23, L-32, L-44, L-61, L-63, L-65, L-80, L-82, L-94. That contradicts the ledger's own rule at `P/128-ui-ledger.md:14-15` ("with no such evidence the row stays `open`")  Closed at close-out (2afd67378): seven rows now name their commit (L-23, L-32, L-44, L-63, L-65, L-82, L-94); five closed only by screenshots the 128-26 review viewed are `resolved` with that evidence (L-18, L-20, L-22, L-61, L-80) | CLOSED |
| T-128-03 | Repudiation | an invariant with no enforcement (plan 02) | low | mitigate | INV-QD-517, 518 and 519 (`spec/invariants.md:6690,6723,6750`) each name their command (gate 16 `pnpm --filter @qadi/example-effect-ui check`, gate 17 `pnpm --filter @qadi/example-plain-page check`); `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0 | closed |
| T-128-04 | Denial of service | the owner's tunnel on 3211 and 3212 (plan 03) | high | mitigate | `P/128-03-SUMMARY.md:79,185`: Next e2e ran only from `playwright.3299.config.ts`, which is gone afterwards. `git log` shows the throwaway config was never committed and is not on disk. `examples/nextjs-newsroom/playwright.config.ts` is unchanged since the phase base and keeps 3211/3212 | closed |
| T-128-05 | Repudiation | an assertion silently weakened by a "wait" edit (plan 03) | medium | mitigate | `git diff 128-03-base..128-04-base -- 'examples/*/e2e/**'`: 0 removed lines containing `expect(` (10 added) | closed |
| T-128-06 | Repudiation | a `retries` above 0 hiding a flaky journey (plan 04) | medium | mitigate | `hs:6192-6283` refuses any `retries` not the literal `0`, per project and in `test.describe.configure`, over every `examples/*/playwright*.config.ts` (`hs:6213-6221`, which takes in `playwright.bench.config.ts`). It plants four violations each run (`hs:6246-6249`). `node scripts/check-house-style.mjs`: exit 0 | closed |
| T-128-07 | Elevation of privilege | a production bundle carrying the live sandbox (plan 05) | high | mitigate | The production rules of `sentinel` (`SENTINEL`, `ABSENT_EVERYWHERE` = `qadi-sandbox-live`, `qadi-joins-live`) are unchanged since the phase base. `pp/package.json:15` runs `sentinel dist` straight after `pnpm build` and before `build:dev`. `pp/e2e/journeys/build.spec.ts:39-43` reads every script the production page loaded and requires that none holds `qadi-sandbox-live`. Re-run here: `sentinel` passes on `pp/dist`, `nr/dist-e2e/client` and `cli/island-dist` | closed |
| T-128-08 | Repudiation | a development project silently serving the production modules (plan 05) | medium | mitigate | `sentinel --development` (`DEVELOPMENT_MARKER`, `developmentProblemsOf`) requires a chunk holding `qadi-sandbox-live`. The self-check plants a pass and a fail each run. `pp/package.json:15` runs it on `dist-dev`, and `build.spec.ts:34-38` checks the same in the browser. Re-run: `--development pp/dist-dev` passes | closed |
| T-128-09 | Tampering | `parseFixture` reading a hostile cookie value (plan 06) | low | mitigate | `pp/fixture/Backlog.ts:77` `GRAMMAR` anchors `ns:[a-z0-9-]{1,32}`, `backlog:\d{1,5}`, `seed:-?\d{1,10}` and an optional `mode`. At `:94-104` anything else gives `undefined`, and `pp/vite.config.ts:123-128` then serves the base empty log | closed |
| T-128-10 | Denial of service | a huge `backlog` value (plan 06) | low | mitigate | `Backlog.ts:75` `MAX_BACKLOG = 10_000`, enforced at `:101` (`parseFixture`) and `:403` (`parseBench`, which also caps `rate` at 1,000 and `seconds` at 99) | closed |
| T-128-11 | Repudiation | a step judge that passes vacuously (plan 07) | medium | mitigate | `pp/e2e/journeys/judges.spec.ts:52` (focus dropped to body), `:70` (ring removed, moved out of view), `:229` (inline `<style>`) and `:246` (trusted pointer) each require `rejects.toThrow` | closed |
| T-128-12 | Information disclosure | a development-only chip in a production dock (plan 08) | medium | mitigate | `pp/e2e/journeys/inspector.spec.ts:139,245`: `qadi-inspector-trace-chip` `toHaveCount(0)` in production | closed |
| T-128-13 | Repudiation | an enumerated journey with an empty list (plan 09) | low | mitigate | `pp/e2e/support/Open.ts:198-201` `walkStops` asserts at least one stop and that the first is the tabpanel before walking. Used by `roles-services.spec.ts:32,75` and `guards.spec.ts:59` | closed |
| T-128-14 | Tampering | pins leaking between tests through storage (plan 10) | low | accept | Playwright gives each test its own browser context. No `storageState`, `launchPersistentContext` or `userDataDir` appears in `pp/e2e` or `pp/playwright*.config.ts`. See Accepted Risks Log AR-128-01 | closed |
| T-128-15 | Elevation of privilege | a fault control in a production dock (plan 10) | medium | mitigate | `pp/e2e/journeys/simulator.spec.ts:107-109`: the faults toggle (by name and `qadi-faults-toggle`) `toHaveCount(0)` in production | closed |
| T-128-16 | Elevation of privilege | a sandbox or fault control drawn in a production dock (plan 11) | high | mitigate | `pp/e2e/journeys/sandbox.spec.ts:61-72` (J-SANDBOX-PROD, run at `:196`): the one sentence, `data-qd-sandbox-build="off"`, and none of Start sandbox, Reset sandbox, Reset faults, a fault group, the faults toggle or `body > .qd-banner-host` | closed |
| T-128-17 | Elevation of privilege | a sandbox hold button in a production popover (plan 12) | medium | mitigate | `pp/e2e/journeys/lens.spec.ts:184-189`: exact button order, the actions row exactly `Open in inspector`, `Pin question`, `Close guard details`, and each of `HOLDS` (`:45`) absent. Runs in both projects | closed |
| T-128-18 | Repudiation | a vacuous scan (plan 13) | low | mitigate | `pp/e2e/support/Axe.ts:675` `expect(results.passes.length, "axe checked rules in …").toBeGreaterThan(0)` in `violationsIn`; `:756` requires a root to scan | closed |
| T-128-19 | Tampering | an unknown `mode` value (plan 14) | low | mitigate | `Backlog.ts:60` closed `FIXTURE_MODES`, with `isMode` at `:79`. At `:103` an unknown mode gives `undefined`, so the base answer is served | closed |
| T-128-20 | Repudiation | an ERROR drawn like a DENY in forced colours (plan 15) | medium | mitigate | `ui/src/styles/Stylesheet.ts:216-217`: DENY is an inverted fill and ERROR a `1px dashed CanvasText` frame. Pinned in Table A, `ui/test/styles/ForcedColours.test.ts:48-51` (47 tests pass with `FocusOnCommit`) | closed |
| T-128-21 | Tampering | a style rule written as an attribute string (plan 15) | low | mitigate | `ui/src` holds no `setAttribute("style"`, `cssText` or `style="`. The four React `style` props hold only custom properties (`Log.tsx:408,449`, `Shell.tsx:423`, `PolicyTree.tsx:61`, `RoleViewer.tsx:149`), and the phase added none (`git diff` at base) | closed |
| T-128-22 | Repudiation | a forced-colours rule that passes text inspection but draws nothing (plan 16) | medium | mitigate | `pp/e2e/journeys/forced-colours.spec.ts:232-234` emulates `forcedColors: "active"` and asserts it matches. `:100` reads `getComputedStyle`, and `:191-192,265,287` require drawn elements | closed |
| T-128-23 | Repudiation | a pre-phase expectation changed outside the owner's approval (plan 17) | medium | mitigate | `git diff 128-17-base..128-18-base` removes two expectations, both `title` pins (owner approval 1) | closed |
| T-128-24 | Repudiation | an unapproved expectation change slipping in with the approved ones (plan 18) | medium | mitigate | `git diff 128-18-base..128-19-base` removes three `title` pins (approval 1). The three `doubleCarriers(logOf(dock))` lines become `doubleCarriers(dock.root)`, a widening of plan 17's own test (`c43a55b32`, `66f6faa07`), not a pre-phase expectation | closed |
| T-128-25 | Tampering | a cue built with a style attribute or a script (plan 19) | low | mitigate | `Stylesheet.ts:119` `OVERFLOW_CUE`, used at `:169,312` in `ISLAND_CSS`. `pp/e2e/support/Journey.ts:91,234`: `watchPolicy`, with `policy.violations()` `toEqual([])` at every journey's finish | closed |
| T-128-26 | Tampering | focus stolen from a host field after a slow probe (plan 20) | medium | mitigate | `ui/src/mount/Eager.ts:42-43`: `focusIf()` is read after `Deferred.await(committed)`. Pinned by `ui/test/FocusOnCommit.test.ts:72` and `pp/e2e/production.spec.ts:174-184` | closed |
| T-128-27 | Denial of service | a fiber left waiting on a renderer that never commits (plan 20) | low | mitigate | `Eager.ts:42` `Effect.forkScoped` in the render's scope. `FocusOnCommit.test.ts:112,178` shows no fiber waits once unmounted | closed |
| T-128-28 | Elevation of privilege | time travel or the cause column in a production build (plan 21) | medium | mitigate | `nr/e2e/crosshost.spec.ts:18-41`, in the `chromium` project (`nr/playwright.config.ts`: `testIgnore: "**/dev/**"`): 9 column headers, no `cause`, no `dockText.page.pause` | closed |
| T-128-29 | Denial of service | another worktree's server on 3221 or 3222 (plan 21) | medium | mitigate | Precondition `P/128-21-PLAN.md:80` (wait, never kill). `nr/playwright.config.ts` has `reuseExistingServer: false`, so a held port fails the run and nothing is evicted. The only signal in the e2e support is `nr/e2e/support/QadiProcess.ts:92-96`, to the test's own child, by its pid | closed |
| T-128-30 | Elevation of privilege | a development surface in the CLI-served dock (plan 22) | medium | mitigate | `nr/e2e/cli-devtools.spec.ts:305-357`: the production sentence with `data-qd-sandbox-build="off"`, no control in the panel, no pause or resume, no loaded script holding `qadi-sandbox-live`, no fault control on any tab, no secret in storage. Re-run: `sentinel cli/island-dist` passes | closed |
| T-128-31 | Tampering | a reader that passes a missing or renamed measure (plan 23) | medium | mitigate | `scripts/bench/criteria.mjs:118` closed `MEASURES`, refused at `:140`. A judged measure with no value prints `MISS` (`:192-200`; self-test case at `:285`). `node scripts/bench/criteria.mjs --self-test`: 30 passed | closed |
| T-128-32 | Tampering | a bound retuned after the first run (plan 24) | medium | mitigate | F1 to F5 are byte-identical from `f606771c7` to HEAD. The only later edits add F6 (`f4c827771`, before its harness commit `bbceb6526`) and F7 (`2ad6e9fbb`, before `bc86dc536`), each by a superseding ADR under owner approvals 5 and 6 | closed |
| T-128-33 | Denial of service | a live stream timer left running after a test (plan 24) | low | mitigate | `pp/vite.config.ts:106-109`: the response's `close` deletes the feed's start and calls `feed.stop()`. `Backlog.ts:431` `stop` is `clearInterval(timer)`, and `:446` also stops once the feed is sent | closed |
| T-128-34 | Repudiation | a miss recorded as a pass or a bound moved (plan 25) | medium | mitigate | `spec/decisions/251-…md:432-457` "Measured" quotes the reader's lines, a miss kept as `MISS` (`:454`, `33.40000000000009 <= 33.4 MISS`). The criteria for F1 to F5 are unchanged (T-128-32) | closed |
| T-128-35 | Repudiation | a review finding not carried to the fix wave (plan 26) | low | mitigate | Every 128-UI-REVIEW finding names its ledger id (NEW-01..07 → L-11, L-119..L-124; NEW-08/09 → L-125/L-126). `P/128-26-SUMMARY.md:102` counts the 42 open rows for plan 27 | closed |
| T-128-36 | Repudiation | an expectation changed without the owner (plan 27) | medium | mitigate | Held for NEW-18 (`P/128-27-SUMMARY.md:217`, left recorded and reported). Not held for owner approval 7. The approval reads `minmax(0, 0.6fr)`, but the pre-phase pin `ui/test/dock/LogColumns.test.ts:177` now pins `minmax(auto, 0.6fr)` with a `min-width: max-content` header floor (`94e3e36cd`). `P/128-27-SUMMARY.md:141,155-160` records the difference as "the owner should know", and 128-CONTEXT's approvals 1 to 10 hold no approval of that value  Closed at close-out: the owner decided the track (owner approval 11, 2026-12-16, recorded in 128-CONTEXT.md): one floor on every row, `minmax(calc(var(--qd-font-size-label) * 4.1), 0.6fr)`, the header-only floor removed (e20662520) | CLOSED |
| T-128-37 | Denial of service | the owner's tunnel on 3211 and 3212 (plan 27) | high | mitigate | `P/128-27-SUMMARY.md:133`: the throwaway `playwright.3299.config.ts` (3299/3298, `--hostname`) was deleted in the same command. It was never committed and is not on disk, and the canonical Next config is unchanged | closed |
| T-128-38 | Information disclosure | docs implying `redact` or `permission` is optional, or a development surface shipping in production (plan 28) | medium | mitigate | `apps/website/src/content/docs/docs/packages/devtools.md:65-68,81-82` mark `redact` and `permission` required, with reasons. `devtools-ui.md:169-243` gives the per-condition table of what a production dock goes without, and why | closed |
| T-128-39 | Information disclosure | a token on a command line or in an MCP client's `args` (plan 29) | medium | mitigate | `apps/website/.../packages/cli.md:44-78`: credentials come from the environment only, with the why (process listing, history) and `read -rs QADI_TOKEN && export QADI_TOKEN`; `:286-297` keeps the token in the client's `env`, never in `args`. Same in `cli/README.md:67,118,168,234,251` and `upgrading.md:2770-2774`. A grep finds no `QADI_TOKEN=` assignment and no credential `--header` in any README, website page or e2e. The e2e spawns the bin with the cookie in `QADI_HEADERS` (`nr/e2e/support/QadiProcess.ts:49-52`) | closed |
| T-128-40 | Elevation of privilege | `--dev-writes` documented against a production server (plan 29) | medium | mitigate | `cli.md:375-401`: refused with exit 2 against a production or undeclared deployment, read from the server's answer and never from its address, with the loopback-tunnel reason. No fallback | closed |
| T-128-41 | Repudiation | history rewritten to hide a drift (plan 30) | low | mitigate | `git diff 128-30-base..128-31-base -- spec`: 31 added blockquote lines cite a CCR (e.g. `> Superseded 2026-12-15 (CCR-QD-617): "holding ten …"` in `36-devtools-island.md`) | closed |
| T-128-42 | Repudiation | history rewritten to hide a drift (plan 31) | low | mitigate | Same check on plan 31's range: 46 CCR-citing blockquote lines | closed |
| T-128-43 | Repudiation | history rewritten to hide a drift (plan 32) | low | mitigate | Same check on plan 32's range: 76 CCR-citing blockquote lines | closed |
| T-128-44 | Repudiation | history rewritten to hide a drift (plan 33) | low | mitigate | Same check on plan 33's range: 26 CCR-citing blockquote lines | closed |
| T-128-45 | Repudiation | history rewritten to hide a drift (plan 34) | low | mitigate | Same check on plan 34's range: 15 CCR-citing blockquote lines | closed |
| T-128-46 | Repudiation | history rewritten to hide a drift (plan 35) | low | mitigate | Same check on plan 35's range: 19 CCR-citing blockquote lines | closed |
| T-128-47 | Repudiation | history rewritten to hide a drift (plan 36) | low | mitigate | Same check on plan 36's range (`128-36-base..05dde8444`): 26 CCR-citing blockquote lines (e.g. ADR-QD-249's proxy-header correction, CCR-QD-623, which matches `cli/src/devtools/Proxy.ts:43`) | closed |
| T-128-48 | Repudiation | the gate growing a step silently (plan 37) | low | mitigate | The root `check` script is unchanged since the phase base (0 diff lines). The plain page's `check` gained `build:dev` and `sentinel --development`, and DoD row 17 says so (`spec/process/definitions-of-done.md:41,149-150`). Gate 11 (`node scripts/check-dod-table.mjs`): 34 steps match `pnpm check`, 366 references resolve | closed |
| T-128-49 | Tampering | an accidental release (plan 37) | medium | mitigate | No `"version"` line of any `package.json` changed since the phase base, no `CHANGELOG.md` changed, and `.changeset/` only gained three files (none consumed). No tag | closed |
| T-128-50 | Repudiation | a stale verification marked passed without a verifier run (plan 38) | medium | mitigate | Plan 38's commits (`2b30745b8`, `07aa2e244`, `2b6f73ed2`, `fe8db0945`) touch only `P/` files and ROADMAP/STATE. The eight `*-VERIFICATION.md` changed only in the orchestrator's verifier commit `413f37554` | closed |
| T-128-51 | Elevation of privilege | a public name added by a fix (plan 40) | high | mitigate | `node scripts/surface-diff.mjs compare P/128-surface-base.json P/128-surface-after.json`: equal, 1396 exports over 15 entries, exit 0. A fresh snapshot of the built `lib/` taken in this audit also compares equal. No `packages/*/src` change since the after snapshot (`0bfb60139`) | closed |
| T-128-52 | Denial of service | the owner's tunnel or another worktree disturbed (plan 40) | high | mitigate | `P/128-40-SUMMARY.md:86,94,164`: `pnpm example` not run. Next ran from the throwaway 3299/3298 config, deleted in the same command, and 3211/3212 were never touched. No listener was left on 3221/3222/3231/3232/3233/3298/3299. The throwaway config is absent from the tree and history | closed |
| T-128-53 | Tampering | an earlier phase's artifact edited under cover of the re-verification (plan 39) | medium | mitigate | `git diff kit base-39 (413f37554)..base-40 (4fe914371)` changes no file outside `P/` but ROADMAP/STATE. Since `128-38-base`, the only commit touching phases 120 to 127 is `413f37554`, and only in their `*-VERIFICATION.md` | closed |
| T-128-54 | Repudiation | a broken earlier truth closed over (plan 39) | medium | mitigate | `120-` to `127-VERIFICATION.md` each read `status: passed` and `regressions: []` | closed |
| T-128-SC | Tampering | npm installs (all 40 plans) | high | mitigate | Since the phase base, `pnpm-lock.yaml` changes in one hunk, 3 lines in `importers:` for `examples/effect-ui-newsroom`. Its `packages:` and `snapshots:` sections are unchanged, so no new package, version or integrity hash entered. `pnpm-workspace.yaml` is unchanged. Deviation (plan 21, `d0a774719`): `@axe-core/playwright` 4.14.1, already locked for the plain page, became a newsroom devDependency (`--offline --frozen-lockfile`). `P/128-21-SUMMARY.md:188-191` records it | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-128-01 | T-128-14 | Playwright isolates storage per browser context, and each journey's pins are its own. The plain page's e2e uses no `storageState`, persistent context or user data dir, so one test's pins cannot reach another's. Recorded at plan time in `128-10-PLAN.md`'s threat model. | plan 128-10 threat model (disposition `accept`), confirmed by audit | 2026-12-16 |

*Accepted risks do not resurface in future audit runs.*

---

## Unregistered Flags

| Flag | Source | Mapping | Assessment |
|------|--------|---------|------------|
| threat_flag: test-route, `/api/__remedies` | `P/128-10-SUMMARY.md:192` | none (plan 10 registers only T-128-14 and T-128-15) | **Warning, informational.** `pp/vite.config.ts:53,91-95` answers an exact 204 only to the cookie `qadi-remedies=allow` and falls through otherwise. The preview binds `127.0.0.1` (`:168`), and the package is `private: true`, never packed. It grants only the example page's own remedies view. |
| threat_flag: endpoint, `POST /api/__bench-live` | `P/128-24-SUMMARY.md:195` | plan 24's "bench cookie to example preview" boundary and T-128-33 | Informational. `pp/vite.config.ts:65-70` answers 204 only under a cookie `parseBench` accepts (closed grammar, `Backlog.ts:387-404`). It starts only feeds already streaming from that server, and a feed's timer ends when its response closes. Served on `127.0.0.1:3233` (`pp/playwright.bench.config.ts:28-34`). |

---

## Notes

1. **Production builds carry no development-only module.** In the production path, `sentinel`'s rules are byte-identical to the phase base. Each of the three production builds on disk passes it here: `pp/dist`, `nr/dist-e2e/client` and `cli/island-dist`. The plain page's `dist-dev` passes `--development`. The `#mount`, `#sandbox`, `#joins` and `#timeTravel` maps in `ui/package.json` are unchanged since the phase base. `ui/src` reaches the live modules only through those conditions and the one string-literal `import("./Eager.ts")` (`ui/src/mount/OnDemand.ts:243`, held lazy by `sentinel`), and `sandbox-dev-only` passes in `node scripts/check-house-style.mjs`. `sentinel` has no time-travel marker, so `#timeTravel` is held by gate 14 (`node scripts/check-package-install.mjs`, `:1234-1280`: default conditions load `TimeTravelOff.js` alone) and by T-128-28's cross-host spec. The phase did not change either.
2. **CLI refusals (owner approval 10) can print no header text or credential.** `cliText.refusals.redirected(status)`, `startup.headersLine(line)` and `startup.headerFlag(position)` take only a number (`dt/src/model/CliText.ts:62,78,80,182-183,199-200`). Their callers pass `this.status`, `this.line` and `this.position` (`cli/src/Upstream.ts:252`, `cli/src/Credentials.ts:44,58`). `cli/test/Credentials.test.ts:160-172` renders every refusal and finds no secret byte, and `Upstream.test.ts` and `SecretSearch.test.ts` pass too (75 tests). `headerFlag`'s fix suggests `--header 'Name: value'`, which does not invite a credential into argv, because `--header` refuses a credential header by its name (`cli.md:65-67`).
3. **Every e2e, fixture and bench server binds loopback.** The plain page's preview is `host: "127.0.0.1"`, `strictPort` (`pp/vite.config.ts:168`), on 3231, 3232 and 3233. The newsroom server is `127.0.0.1` (`nr/src/server/main.ts:68`) and is browsed as `localhost` for its `Secure` cookies. The edge upstream is `127.0.0.1:0` (`nr/e2e/support/EdgeUpstream.ts:64`). The fixture cookie is scoped to `domain: "127.0.0.1"` (`pp/e2e/support/Fixture.ts:42`), and so is the bench cookie (`pp/bench/feed.measure.ts:373`). No `0.0.0.0`, `host: true` or `--host` appears in the examples' e2e, configs or bench.
4. **No standing check stops a credential returning to argv in the docs.** `P/128-40-SUMMARY.md` ("Negative assertions") records a gap: "no website example puts a credential in argv" is held only by a one-time grep. The audit's grep is clean today (T-128-39), but a `QADI_TOKEN=…` added to a README or website page later would pass every gate. Proposed, not added, by plan 40.
5. **HEAD moved during the audit.** `b8ff4b460`, `10a68b31c` and `bc397b2d6` landed after `471e2a25b`. Their net change is `P/128-VALIDATION.md` only.

---

## Verification Run (read-only)

| Command | Result |
|---------|--------|
| `node scripts/check-house-style.mjs` | exit 0, 1353 files clean (e2e-waits, sandbox-dev-only, dock-panel-words and their self-checks) |
| `node scripts/check-bundle-sentinel.mjs` (self-check), then `pp/dist`, `nr/dist-e2e/client`, `cli/island-dist`, `--development pp/dist-dev` | self-check passes, then every build passes |
| `node scripts/bench/criteria.mjs --self-test` | 30 passed |
| `node scripts/surface-diff.mjs compare` (base against after, and base against a fresh snapshot) | equal, 1396 exports over 15 entries |
| `bash spec/scripts/verify-traceability.sh --strict` | PASS 21, FAIL 0 |
| Gate 11, `node scripts/check-dod-table.mjs` | 34 steps match `pnpm check`, 366 references resolve |
| `pnpm exec vitest run --project cli` on `Credentials`, `Upstream` and `SecretSearch` | 75 passed |
| `pnpm exec vitest run --project devtools` on `CliText.test.ts` | 41 passed |
| `pnpm exec vitest run --project devtools-ui` on `FocusOnCommit.test.ts` and `styles/ForcedColours.test.ts` | 47 passed |

No `pnpm check`, `pnpm example`, Playwright run or server was started. No file other than this one was written.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed. The two threats below `high` the audit left open, T-128-02 (low) and T-128-36 (medium), were closed at close-out (2afd67378; owner approval 11, e20662520)
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-16 (nothing at or above `high` is open; at close-out all 55 are closed). Two items go to the owner: confirm owner approval 7's track as built, `minmax(auto, 0.6fr)` with the header floor, or have it reverted (T-128-36); and either give the 12 commit-less `fixed` ledger rows a commit or re-mark them `recorded` (T-128-02).

## Security Audit 2026-12-16

| Metric | Count |
|---|---|
| Threats found | 55 |
| Closed | 53 |
| Open | 2 (non-blocking, below `high`) |


## Close-out addendum (2026-12-16)

- T-128-02 and T-128-36 closed as recorded in their rows.
- The residual risk "nothing stops a credential-on-argv example returning to the docs" is now held by the `credential-on-argv` house-style rule (`node scripts/check-house-style.mjs`, CCR-QD-627, 7af8f5f5a), which reads the CLI's own credential header list.
- The Next.js newsroom's committed Playwright servers bind 127.0.0.1 (owner approval 12, 6fa24f4d0).
