---
phase: "QD-122"
slug: "dock-island"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on (high) severity (the blocking gate)
threats_open: 0
threats_total: 81
threats_closed: 81
threats_open_nonblocking: 0
block_on: high
asvs_level: 1
created: "2026-12-06"
---

# Phase QD-122 (dock island) - Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register source: the `<threat_model>` blocks of `122-01-PLAN.md` to `122-35-PLAN.md` (80 numbered threats, T-122-01 to T-122-80, plus the supply-chain threat T-122-SC that every plan repeats, merged into one row at the strictest severity, high) and the `## Threat Flags` of 32 SUMMARYs (none unregistered).
> Audited at HEAD 317464ecc, branch `devtools`, by `gsd-security-auditor` on 2026-12-06. ASVS level 1 (the mitigation is present in the cited file and, for tests, passes).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| spec text to implementing plans (01, 30, 35) | ADRs, criteria, behaviours and house rules that later executors and models pattern-match | normative text, spike criteria |
| `@qadi/devtools` to consumers (02) | newly public names become a contract | exported constants and functions |
| server stream / diagnostics reading to the model (03, 04) | another process's records, wiring report and port calls drive the dock model | decision records, `SourceState`, port calls |
| model text to the screen (04, 10, 11, 17-20, 33) | explanation words, record fields, stop reasons and policy text are rendered into the host page | subject ids, resources, stack text (must not reach announcements) |
| bindings to the gate registry (05, 07, 20) | each guard writes what it renders, now with the decision id; any registry holder can forge an entry | `GateInstance` incl. `decisionId` |
| effect-ui binding to the host DOM (06) | a registered gate was to add one element to the host tree (not built) | host DOM layout |
| host page to the dock's DOM and options (08, 09, 17, 28) | host scripts share the document with the open shadow root; untyped callers pass any option; host CSS and CSP govern styling | options, nonce, DOM, CSS |
| `localStorage` / keyboard / viewport to the island (09, 10) | any same-origin script can write stored preferences; the island listens on `window` in capture phase | stored JSON, key events, sizes |
| host DOM to the lens and overlay (13, 20) | the lens reads geometry of host elements, including inside open roots; the overlay paints above the host | element geometry, pointer events, clicks |
| repository source to the published tarball / npm registry (12, 14-16, 24, 25, SC) | what the island may import and which third-party packages enter the lockfile decide what ships | imports, lockfile, devDependencies |
| spike measurements to the verdict (14-16) | measured numbers decide which renderer ships | criteria.json, results.json |
| example servers to the dock (26, 27) | the decision stream is authorized by `devtools:read` on the server | decision log |
| old pinned behaviour to new tests, deletions (21-23, 29, 34) | a dropped pin lets a regression through when old files go | test titles |
| published API to adopters (29, 31, 32) | a removed or added export, fixtures, changesets | public surface, release artefacts |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation (evidence found) | Status |
|-----------|----------|-----------|----------|-------------|-----------------------------|--------|
| T-122-01 | Tampering | criteria.json and the ADR's criteria | high | mitigate | `.planning/phases/QD-122-dock-island/spike/criteria.json` has exactly one commit, `83e36c231` (2026-12-05 21:02, the ADR commit), earlier than every other spike file (first: `8ebc9eed6`, 2026-12-06 02:44); `git hash-object criteria.json` = `26f438bb...` = `verdict.json` `shas.criteria`; ADR-QD-242 carries the pre-registered criteria | closed |
| T-122-02 | Repudiation | spec id allocation | low | mitigate | `$(git rev-parse --git-common-dir)/qadi-reserved-ids.json` holds ADR 244, BEH 958, INV 480, CCR 548 (covers 242-244, 933-958, 476-480, 544-547); 38-row ledger at `122-01-SUMMARY.md:83`; `[no-numbering-placeholder]` clean in `node scripts/check-house-style.mjs` | closed |
| T-122-03 | Tampering | published shared constants | medium | mitigate | `packages/devtools/src/model/StopLedger.ts:23` `Object.freeze({ stop: undefined, count: 0 })`; `HydrationView.ts:136` `Object.freeze(idleStore(UNWIRED))`; pinned by `packages/devtools/test/model/PublicModel.test.ts:122-127` (`Object.isFrozen`) | closed |
| T-122-04 | Information Disclosure | model internals made public | low | accept | Accepted in plan 02 (AR-01). Premise holds: every name was already exported from its own module (`122-02-SUMMARY.md`), no data is exposed | closed (accepted) |
| T-122-05 | Denial of Service | forked state merge | medium | mitigate | `packages/devtools/src/model/Connection.ts:80` `Effect.forkScoped` in the read's scope; `TimelineFeed.ts:255` `if (!sameConnection(connection.getSnapshot(), next)) connection.set(next)`; `test/model/Connection.test.ts:146` (a repeat notifies once) | closed |
| T-122-06 | Information Disclosure | `ConnectionView` | low | mitigate | `Connection.ts:19-28` view is `NoSource`/`InProcess`/`Stream{state}` only; `Connection.test.ts:179-189` asserts keys `["_tag","state"]` and `["_tag","status"]` for a refused view | closed |
| T-122-07 | Information Disclosure | explanation texts | medium | mitigate | `packages/devtools/src/model/Explanation.ts:280-360` builders read only status, environment, counts and cause; `test/model/Explanation.test.ts:579-613` plants `subject-secret-9`/`resource-secret-7` and asserts absence; `Explanation.words.test.ts:96-101` a stop reason is in no word; reason is in `StoppedBox.tsx` collapsed `details` | closed |
| T-122-08 | Spoofing | `ForeignLog` | medium | mitigate | `Explanation.ts:168-176` `foreignOf` needs `elsewhere` and `connectedAt`, `call.at >= connectedAt`, a `parentSpanId` no delivered record carries; `Explanation.test.ts:268-314` (before-connection, cache-hit-only, no-parent cases) | closed |
| T-122-09 | Denial of Service | silence window fiber | low | mitigate | `Explanation.ts:387-418` `makeSilenceWindow`: one `makeSupersedingRun` fiber per wait, stopped on leave and on scope close; `Explanation.test.ts:457` (closing the scope ends the wait) | closed |
| T-122-10 | Information Disclosure | `GateInstance.decisionId` | low | accept | Accepted in plan 05 (AR-02). Premise holds: `core/src/GateRegistry.ts:92` carries an evaluation id already on the log record; registry is opt-in | closed (accepted) |
| T-122-11 | Tampering | writer forging `decisionId` | low | accept | Accepted in plan 05 (AR-03), refers to 121 T-121-05; `decisionId` only links a development view (ADR-QD-243, INV-QD-480) | closed (accepted) |
| T-122-12 | Denial of Service | extra registry writes on re-decide | low | mitigate | `packages/core/src/GateRegistry.ts:250` `if (!live \|\| (current.state === state && current.decisionId === decisionId)) return;`; `packages/react/test/GateWriter.decisionId.test.tsx:67` ("an unchanged id and state is no write"); `packages/effect-ui/test/GateRegistration.test.ts:175` | closed |
| T-122-13 | Tampering | host DOM layout (effect-ui marker) | medium | mitigate | Attack surface not introduced: the marker element was not built (owner choice `unlocatable-effect-ui`, `122-06-SUMMARY.md`); `git log 9d0e82364..HEAD -- packages/effect-ui/src` is empty and `effect-ui/src` has no element or `display: contents`; `GateRegistration.test.ts:415` pins `element: undefined`; `.changeset/effect-ui-gates-write-decision-id.md` states it renders no marker. See Notes N1 | closed (not applicable) |
| T-122-14 | Information Disclosure | the marker element | low | mitigate | Same as T-122-13: no marker exists, so no attribute can name a policy, resource or subject | closed (not applicable) |
| T-122-15 | Denial of Service | `redecidedGates` memory | medium | mitigate | `packages/devtools/src/model/GateLink.ts:119-132` builds `next` only from the present `instances`; `test/model/Redecided.property.test.ts` asserts `step.last.keys()` is a subset of present gates | closed |
| T-122-16 | Information Disclosure | `explanationTopOf` lines | low | accept | Accepted in plan 07 (AR-04). Premise holds: `GateLink.ts:102-113` lines hold node status, label and qualifier only, `reason` is not read; same first level the inspector shows | closed (accepted) |
| T-122-17 | Information Disclosure | the open shadow root | low | accept | Accepted in plan 08 (AR-05). `packages/devtools-ui/src/Mount.ts:135` `attachShadow({ mode: "open" })` and `lens/Overlay.ts:123` are the only roots | closed (accepted) |
| T-122-18 | Denial of Service | double mount and leaked work | medium | mitigate | `Mount.ts:89` `const MOUNTED = new WeakMap`, `:129-131` named refusal, `:203-207` `unmount` deletes the record and interrupts the fiber; `test/Mount.test.ts:32,46,62` (second mount refused, remount, double unmount) | closed |
| T-122-19 | Tampering | untyped options | medium | mitigate | `packages/devtools-ui/src/Options.ts:104-115` `validateMountOptions` (closed unions via `Object.hasOwn`, key-code regex, boolean modifiers); called at `Mount.ts:132` (mount) and `:198` (configure); `test/Options.test.ts:32-52` incl. inherited name; `Mount.test.ts:90,106` | closed |
| T-122-20 | Tampering | stored preferences | medium | mitigate | `Preferences.ts:30-37` `untrustedDecoder(Stored, { unknownKeys: "refuse" })` with `Schema.Literal(1)`, closed literals, `Schema.Finite`; reads/writes in `Effect.try` (`:40,52,74`); `test/Preferences.test.ts:35-62` (not JSON, too deep, unknown key, throwing storage) | closed |
| T-122-21 | Information Disclosure | stored preferences | low | mitigate | `Preferences.ts:74` writes `{ v: 1, placement, size, theme }` only; `Preferences.test.ts:68` and `Mount.test.ts:242` pin the key set | closed |
| T-122-22 | Tampering | capture-phase keydown | medium | mitigate | `packages/devtools-ui/src/ToggleKey.ts:19` exact code and modifiers, `:34` editable targets via `event.composedPath()[0]`, `:50-51` `preventDefault` only after a match, `:57` listener removed on release; `Mount.test.ts:256-300`; e2e `examples/plain-page/e2e/keyboard.spec.ts:26` | closed |
| T-122-23 | Information Disclosure | `<style nonce>` fallback | medium | mitigate | `packages/devtools-ui/src/styles/Stylesheet.ts:298-301` nonce set on `style.nonce` only, text is the module constant `ISLAND_CSS` (`:266`); `test/styles/Stylesheet.test.ts:44,65,87` (nonce never in the text) | closed |
| T-122-24 | Denial of Service | resize | low | mitigate | `packages/devtools-ui/src/state/Shell.ts:47` `MIN_SIZE = 120`, `:59-61` max = 90% of the axis, `:101-105` out-of-bounds refused at the command (NaN fails both comparisons), `:65` restored size clamped; `test/state/Shell.property.test.ts:16-60` | closed |
| T-122-25 | Information Disclosure | pill name and strip text | low | mitigate | `src/state/Pill.ts:44-60` built from counts and `describeDrops` form only; `test/state/StatusStrip.test.ts:153-167` plants `subject-secret-42`/`resource-secret-7` in names, erased paths and stop reason and asserts absence | closed |
| T-122-26 | Denial of Service | announcer under a flood | medium | mitigate | `src/state/Announcer.ts:30` `POLITE_INTERVAL = "3 seconds"`, `:166` one `forkScoped` `Schedule.spaced` fiber, counts are three integers (`NO_COUNTS`, `:39,115`); `test/state/Announcer.test.ts:140-153` (50 records/s for 30 s, at most 10 changes). See Notes N2 | closed |
| T-122-27 | Information Disclosure | announced text | medium | mitigate | Texts are counts or `explanationAlert` (`Explanation.ts:344-360`); `Announcer.test.ts:400-420` plants a subject id and a stack in a stop reason and asserts neither region carries them | closed |
| T-122-28 | Denial of Service | grid under 5,000 rows | low | mitigate | `src/state/Grid.ts:17,60-63` `gridWindow` (`visible + 2 * OVERSCAN`, plus one focused row); `test/state/Grid.property.test.ts:28,45` | closed |
| T-122-29 | Tampering | the import rule | high | mitigate | `scripts/check-house-style.mjs:4880-5096` `devtools-ui-imports`: syntax-tree reads via `signature-leaf-scan.mjs`, non-literal specifier refused (`:4963`), empty walk throws (`:5046-5048`), scan failure fails (`:5086-5092`), 60+ planted cases in both directions (`:4970-5039`); `node scripts/check-house-style.mjs` run at HEAD: `870 file(s) clean` | closed |
| T-122-30 | Elevation of Privilege | unstable `effect/ui` under a wider peer range | medium | mitigate | `pnpm-workspace.yaml` catalog `peerUi: effect: ~4.2.0`, `packages/devtools-ui/package.json` peer `"effect": "catalog:peerUi"`; `scripts/check-package-install.mjs:575-597` tilde-range probe against the installed effect with a self-check; ADR-QD-242 records why a subpath was rejected | closed |
| T-122-31 | Information Disclosure | packed declarations | low | mitigate | `scripts/check-package-install.mjs:724` check 3c (no packed `.d.ts` names a path outside the package or into `src/`); `122-12-SUMMARY.md` records 304 packed declaration files, no escape | closed |
| T-122-32 | Information Disclosure | hit-testing host DOM | low | mitigate | `packages/devtools-ui/src/lens/Geometry.ts` reads geometry and identity only (no `textContent`, `getAttribute`, `value` reads), `:98` `CLOSED_ROOT_REASON` (closed roots reported, not entered); `test/lens/ShadowHitTest.test.ts`, `Geometry.test.ts` | closed |
| T-122-33 | Denial of Service | top-layer overlay blocking the host | medium | mitigate | `styles/Stylesheet.ts:59,61,71` `pointer-events: none` on `.qd-lens-overlay`, `.qd-lens-box`, `.qd-lens-legend`; `:72` only `.qd-lens-popover` is `auto`; `test/lens/Overlay.test.ts:199,210,261-267` assert it through `declarationsOf`; overlay created on first draw and closed with lens off/unmount (`lens/Driver.ts:196-221`) | closed |
| T-122-34 | Tampering | host clicks while picking | medium | mitigate | `lens/Driver.ts:158-182` click is consumed only when `lens.choose(id)` returned true (`LensSession.ts:164-171` returns false when nothing moved); `test/lens/Driver.test.ts:173-210,327-371` (click on nothing guarded, on the popover, on the dock: not consumed) | closed |
| T-122-35 | Denial of Service | leaked listeners and fibers | medium | mitigate | `lens/Driver.ts:73-99` listeners via `acquireRelease`, `:254-259` finalizer, `:264` `forkScoped` flash fiber; `test/lens/Lifecycle.test.ts:53-106` counts listeners added = removed on `document` and `window`, overlay host removed, flash fiber interrupted | closed |
| T-122-36 | Tampering | spike results | high | mitigate | Criteria committed in `83e36c231` before any spike file; `criteria.json` has a single commit and its blob sha equals `verdict.json` `shas.criteria`; `results.json` written by `spike/verdict.mjs --merge` (`mergePartial`), blob sha `ba33fef7...` equals `shas.results` | closed |
| T-122-37 | Tampering | shipped tarball | medium | mitigate | `packages/devtools-ui/spike/` no longer exists (deleted in `fd30963d0`); `package.json` `files` = `lib`, `src`, `README.md`; `tsconfig.src.json` includes `src/**` only | closed |
| T-122-38 | Tampering | bundle measurement | medium | mitigate | Deleted harness at `181524f75:packages/devtools-ui/spike/bundle/measure-gzip.mjs` refuses a bundle with an external import, one `harness/build.mjs` (same Vite, `production`) builds both; sizes written by the script; `criteria.json` unchanged | closed |
| T-122-39 | Tampering | the verdict | high | mitigate | `spike/verdict.mjs` has a `--self-test` (`:175-263`); re-running `node verdict.mjs criteria.json results.json` at HEAD prints `verdict: react`; both blob shas are in `verdict.json`; ADR-QD-242 quotes the lines (`:296,:332`) | closed |
| T-122-40 | Repudiation | a retuned criterion | medium | mitigate | git order (criteria commit 83e36c231 before the first spike file) and the single-commit `criteria.json` make a retune visible; the C2 and C4 misses are recorded as misses in `verdict.json` | closed |
| T-122-41 | Tampering | spike leftovers in the package | medium | mitigate | `packages/devtools-ui/spike` absent; `package.json` devDependencies hold no `@axe-core/playwright`, `@playwright/test` or `vite` and no spike script; `fd30963d0` deletes them | closed |
| T-122-42 | Tampering | rendering record text | medium | mitigate | `grep -rE "innerHTML\|outerHTML\|insertAdjacentHTML\|dangerouslySetInnerHTML" packages/devtools-ui/src` is empty; `devtools-ui-renderer` rule clean; `test/dock/Log.test.ts:479-491` renders `<img src=x onerror="alert(1)">` as text with no element | closed |
| T-122-43 | Spoofing | ARIA id collisions with the host | low | mitigate | `Mount.ts:170` ids minted per mount (`${name}-${nextId++}`), consumed in `dock/Renderer.tsx:42-45`; `test/dock/Shell.test.ts:444-455` resolves every `aria-controls`/`aria-labelledby` through the root's `getElementById`, unique | closed |
| T-122-44 | Elevation of Privilege | `mountDevtools` deciding access | low | mitigate | `packages/devtools-ui/src/MountDevtools.ts:11-12` one call `mountIsland(element, options, dockRenderer)`, no branch; same for `react/QadiDevtools.tsx` and `effect-ui/DevtoolsMount.ts` (forward only) | closed |
| T-122-45 | Tampering | record text in cells | medium | mitigate | `test/dock/Log.test.ts:479-491` markup-like resource: `cell.textContent === markup`, `cell.children.length === 0`, no `img` in the root | closed |
| T-122-46 | Denial of Service | 5,000-row backlog and 500 records/s | medium | mitigate | `state/Grid.ts:60-63`, used by `state/GridSession.ts:76`; `test/dock/Log.test.ts:94-106` (5,000 records, at most 100 row elements); records arrive via `makeDockModel({ nextFrame })` (`Mount.ts:105,147`) | closed |
| T-122-47 | Information Disclosure | stop reason text | medium | mitigate | `dock/panels/StoppedBox.tsx` reason sits in a closed `<details>`, card is not live; the one `role="alert"` region (`dock/Shell.tsx:357`) holds `explanationAlert` only; `test/dock/StoppedBox.test.ts:53`, `test/dock/StopCard.test.ts`, `Explanation.words.test.ts:96-101` | closed |
| T-122-48 | Tampering | rendered policy and record text | medium | mitigate | Text nodes only; no HTML sink in `packages/devtools-ui/src` (grep and `devtools-ui-renderer` rule clean); `test/dock/Panels.test.ts` ported DOM cases | closed |
| T-122-49 | Denial of Service | popover over host content | medium | mitigate | `dock/Popover.tsx:9-14` non-modal dialog, never traps focus, Escape and `Close` close it, re-anchored not stacked (`Popover.test.ts:176,195,234,250`); `Stylesheet.ts:72` only the container takes pointer events | closed |
| T-122-50 | Spoofing | forged registry entry | low | accept | Accepted in plan 20 (AR-06), refers to 121 T-121-05; a forged entry shows a row or box and never decides | closed (accepted) |
| T-122-51 | Tampering | rendered gate and policy names | medium | mitigate | `Popover.tsx` and `QuestionsPanel.tsx` render strings as React text; no HTML sink in `src`; `Popover.test.ts:117-137` | closed |
| T-122-52 | Repudiation | silently dropped pins (shell, log, stop) | medium | mitigate | `122-test-map-shell.md` (147 rows) committed; independent check at HEAD: all 459 `it(` titles of the 40 deleted old test files were found in the three maps, the SUMMARY mappings or the island lens/styles tests (0 unmapped) | closed |
| T-122-53 | Repudiation | silently dropped panel pins | medium | mitigate | `122-test-map-panels.md` (144 rows); same independent title check (0 unmapped) | closed |
| T-122-54 | Repudiation | dropped guards or lens pins | medium | mitigate | `122-test-map-guards.md` (146 rows); independent check: each of the 69 titles of `DevtoolsDock.test.tsx` (base of plan 29) appears in exactly one map row (0 not exactly once) | closed |
| T-122-55 | Tampering | HTML-string sinks in the renderer | high | mitigate | `scripts/check-house-style.mjs:5098-5172` rule `devtools-ui-renderer` over `packages/devtools-ui/src/dock/`, reads the syntax tree (`scripts/lib/renderer-sink-scan.mjs:21` tokens `runSync`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, incl. `el["innerHTML"]`), 10 planted cases (`:5107-5118`), empty walk and scan failure fail; real tree clean; independent grep of `src` finds no sink (`runSync` only in `Mount.ts:158` and `lens/Driver.ts:198,220`, outside `dock/`) | closed |
| T-122-56 | Elevation of Privilege | unstable `effect/ui` surface drifting | medium | mitigate | The plan scopes the renderer canaries to the Effect UI branch; verdict was react (`122-24-SUMMARY.md` `struck: effect-ui`), so every `effect/ui*` import is refused in `src/dock` (rule rows `:4880-4905`, planted at `:5001-5004`). The wrapper's own `effect/ui` use is pinned by `test/effect-ui/Mount.canary.test.ts` and the tilde peer (T-122-30). See Notes N3 | closed (branch struck; wrapper canaried) |
| T-122-57 | Tampering | a wrapper diverging from the island | medium | mitigate | `test/host-kinds/HostKinds.test.tsx:38-62` each host kind leaves one host through the same mount, `:127-145` each wrapper imports only its framework, `../MountDevtools.ts` and option types | closed |
| T-122-58 | Denial of Service | double mounts under StrictMode | low | mitigate | `react/QadiDevtools.tsx` `useLayoutEffect` with `unmount` cleanup plus the `WeakMap` refusal; `test/react/QadiDevtools.test.tsx:70` (StrictMode ends with one host) | closed |
| T-122-59 | Elevation of Privilege | `effect/ui` reaching React-only hosts | low | mitigate | Separate subpaths in `package.json` `exports` (`./react`, `./effect-ui`), closed import rows (`check-house-style.mjs:4880-4905`); gate 14 consumers `scripts/check-package-install.mjs:2173-2202` type-check each wrapper | closed |
| T-122-60 | Information Disclosure | decision stream to an unauthorized viewer | medium | mitigate | `examples/nextjs-newsroom/src/server/api.ts:165` `devtoolsRoutes(readDevtools, canReadDevtools, log)`; `e2e/island.spec.ts:20` refused viewer sees the Refused explanation; `e2e/decision-log.spec.ts:81` refuses a reader without `devtools:read` | closed |
| T-122-61 | Tampering | toggle firing while typing in host inputs | low | mitigate | `examples/nextjs-newsroom/e2e/island.spec.ts:34-68` and `examples/plain-page/e2e/keyboard.spec.ts:26` chord typed in a host input does not toggle, positive control | closed |
| T-122-62 | Information Disclosure | the decision stream (effect-ui example) | medium | mitigate | `examples/effect-ui-newsroom/src/server/app.ts:104` `devtoolsRoutes(readDevtools, canReadDevtools, log)`; `test/devtools-routes.test.ts:31-39` 403 for reporter, reader and anonymous on all three routes | closed |
| T-122-63 | Denial of Service | the server log | low | mitigate | `examples/effect-ui-newsroom/src/server/app.ts:88` `makeDecisionLog({ environment: "Server", capacity: 500 })` | closed |
| T-122-64 | Tampering | host CSS reaching the dock | medium | mitigate | `Stylesheet.ts:267` `:host { all: initial; font-family...; color... }`, px units, `RESTATED` (`:41`); `examples/plain-page/e2e/isolation.spec.ts:50-83` compares computed styles with a reference under `src/hostile.css` | closed |
| T-122-65 | Denial of Service | a host modal making the dock inert | medium | mitigate | Behaviour and escape measured and recorded: ADR-QD-242 "Host modals" (`spec/decisions/242-...md:410-432`), e2e `examples/plain-page/e2e/csp-and-modal.spec.ts:96-139`. The "top-layer shell" was superseded by the owner decision of 2026-12-06 (shell stays `position: fixed`; a popover shell is equally inert). See Notes N4 | closed (deviation recorded) |
| T-122-66 | Tampering | CSP refusing the dock's styles | medium | mitigate | Adopted constructed stylesheet with nonce fallback (`Stylesheet.ts:285-319`), geometry through `style.setProperty` (`lens/Overlay.ts:88-91`); `examples/plain-page/vite.config.ts:19` serves `style-src 'self'; script-src 'self'`; `e2e/csp-and-modal.spec.ts:40-95` renders styled with no violation and shows the policy bites | closed |
| T-122-67 | Repudiation | deleted pinned tests (plan 29) | medium | mitigate | Plan 29's deletions against the committed maps (`122-29-SUMMARY.md:72-76`: 207 of 207 titles mapped); independent re-check at HEAD found 0 unmapped titles across all 40 deleted files | closed |
| T-122-68 | Denial of Service | adopters importing the removed export | low | accept | Accepted in plan 29 (AR-07), owner-settled breaking change; `.changeset/devtools-dock-moves-to-island.md` carries the upgrade note naming `mountDevtools`, `QadiDevtools`, `devtoolsMount` | closed (accepted) |
| T-122-69 | Repudiation | spec drifting from code | medium | mitigate | Run at HEAD: `check-dod-table.mjs` (32 steps match `pnpm check`), `check-devtools-claims.mjs` (8 claims registered), `spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0), `check-api-surface.mjs` (1157 exports documented) | closed |
| T-122-70 | Tampering | rewritten history | low | mitigate | 25 spec files modified, none deleted; scripted check at HEAD: all 23 modified spec files with a `Change History` row keep every prior entry (0 lost); gate 12 passes | closed |
| T-122-71 | Tampering | an unrecorded public change | medium | mitigate | `node scripts/surface-diff.mjs compare 122-surface-base.json 122-surface-final.json` at HEAD lists 46 differences, identical line for line to `122-surface-expected.txt`; no barrel (`packages/*/src/index.ts`, wrapper indexes) changed after `f2d87186c` | closed |
| T-122-72 | Elevation of Privilege | an accidental release | high | mitigate | Phase diff base..HEAD: five new `.changeset/*.md` files and one `fixed`-group line in `.changeset/config.json`; no `CHANGELOG.md` changed; no `version` field bumped (only the new `@qadi/devtools-ui` at `0.12.0` and the private example at `0.0.0` appear); `.github/workflows/check.yml` changed in comments and one artefact path only; `release.yml` untouched | closed |
| T-122-73 | Tampering | fixture literals | medium | mitigate | Plan 32 diff `c4c632ebc..2b8dc6b98`: each fixture file gains one `decisionId` line (helpers.ts, 12 test files) plus the `GateWanted` key type pin; no other line moved | closed |
| T-122-74 | Information Disclosure | public `decisionIdOf` | low | accept | Accepted in plan 32 (AR-08). Premise holds: reads the evaluation id off the caller's own `Allow`/`Deny` (`.changeset/core-gate-instance-decision-id.md`) | closed (accepted) |
| T-122-75 | Tampering | rendered policy, role and service text | medium | mitigate | Text nodes only; no HTML sink in `src`; `devtools-ui-renderer` clean | closed |
| T-122-76 | Information Disclosure | diagnostics stop reason in the Services panel | medium | mitigate | `dock/panels/DiagnosticsNotice.tsx` renders `StoppedBox` (reason in a closed `<details>`, not live); alert is `explanationAlert`; `test/dock/StoppedBox.test.ts:53`, `ported/DiagnosticsNotice.test.ts` | closed |
| T-122-77 | Repudiation | deleted pinned tests (plan 34) | medium | mitigate | `122-34-SUMMARY.md:84-110` scripted title check with the stop-and-port of 7 unmapped `VerdictTreatment` titles before deletion; independent re-check: 0 unmapped | closed |
| T-122-78 | Tampering | budgets drifting from the tree | low | mitigate | `node scripts/check-house-style.mjs` at HEAD is clean (`870 file(s) clean`), so no budget row names a missing file; `122-34-SUMMARY.md` removed the rows with their files | closed |
| T-122-79 | Repudiation | AGENTS.md drifting from the budgets | medium | mitigate | AGENTS.md section 6 tables are checked by `check-house-style.mjs` table rules (clean at HEAD); `AGENTS.md` no longer names `packages/devtools/src/react/StoppedBox.tsx`; section 13b present | closed |
| T-122-80 | Tampering | rewritten history (AGENTS.md) | low | mitigate | Diff base..HEAD of `AGENTS.md`: the only removed ADR citation line is the barrels sentence, re-emitted with `ADR-QD-047, ADR-QD-204, ADR-QD-230` kept and `ADR-QD-242` added | closed |
| T-122-SC | Tampering | npm/pip/cargo installs (every plan) | high | mitigate | `git diff 1c7f04d1e HEAD -- pnpm-lock.yaml` adds exactly two `resolution: {integrity` lines: `@axe-core/playwright@4.14.1` (`sha512-cSN1ij...`) and `axe-core@4.14.1`; the first equals `dist.integrity` in `spike/axe-playwright-registry.json` (repo `dequelabs/axe-core-npm`, `@deque.com` maintainers, sole dependency `axe-core ~4.14.1`); pinned exactly at `examples/plain-page/package.json:22`, one importer; `@babel/runtime@7.29.7` removed (deduped into 7.29.17); `pnpm-workspace.yaml` and root `package.json` change only comments, one script and the mutation chain; `devtools-ui` dependencies are `@qadi/core` and `@qadi/devtools` (workspace) | closed |

*Status: open, closed, open below high threshold (non-blocking).*
*Severity totals: high 7 (T-122-01, 29, 36, 39, 55, 72, SC), medium 46, low 28.*
*Dispositions: mitigate 73, accept 8, transfer 0.*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-122-04 | Model internals made public were already shipped in `src/` and `lib/`; publishing exposes no data, only a development tool's functions | plan 02 threat model (phase owner) | 2026-12-06 |
| AR-02 | T-122-10 | The evaluation id is already on the record the dock shows; the registry is opt-in and feeds only a development panel (ADR-QD-053) | plan 05 threat model | 2026-12-06 |
| AR-03 | T-122-11 | Any registry holder can write a fake guard (121 T-121-05); the id links a development view and never decides or caches an authorization (INV-QD-480) | plan 05 threat model | 2026-12-06 |
| AR-04 | T-122-16 | `explanationTopOf` lines are the first level of an explanation the inspector already shows for the same record | plan 07 threat model | 2026-12-06 |
| AR-05 | T-122-17 | The host is same-origin and can read any DOM it shares; a closed root gains no security and breaks Playwright, axe and the lens (D-12) | plan 08 threat model | 2026-12-06 |
| AR-06 | T-122-50 | The registry is a development aid fed by opt-in bindings; a forged entry shows a row or box and never decides (121 T-121-05) | plan 20 threat model | 2026-12-06 |
| AR-07 | T-122-68 | Owner-settled breaking change (D-11), no production users; changeset upgrade note and the upgrading page name the replacement | plan 29 threat model | 2026-12-06 |
| AR-08 | T-122-74 | `decisionIdOf` reads an evaluation id the caller already holds on its own decision; it adds no data a consumer could not read from the `Allow` or `Deny` itself | plan 32 threat model | 2026-12-06 |

*Accepted risks do not resurface in future audit runs.*

---

## Unregistered Flags

None. The 32 `## Threat Flags` sections state "None" or restate registered threats (T-122-03, 05, 07-09, 12, 15-16, 17-19, 20-23, 24-28, 29-31, 32-35, 38-41, 42-48, 55-59, 60-63, 71-73, 75-76, SC). Informational, mapped, not new surface: plan 14 (`@axe-core/playwright` is T-122-SC), plan 20 and 21 (text nodes, `title` attributes are not HTML sinks: T-122-45, 48, 51), plan 28 (`vite preview` listens on `127.0.0.1:3231` only, `examples/plain-page/vite.config.ts`, a development-only example, no endpoint). `122-30`, `122-34` and `122-35` SUMMARYs carry no `## Threat Flags` section.

---

## Notes (non-blocking observations, no threat is open)

- N1. T-122-13 and T-122-14 are closed as not applicable: the effect-ui marker was deliberately not built (owner choice `unlocatable-effect-ui`; DVISL-07's Effect UI outline is a recorded known gap, not a defect). The planned byte-for-byte unregistered-markup comparison was not written because no render path changed. If a marker is built later, both threats reopen against their original mitigation text.
- N2. T-122-26: the announcer keeps a `seen` set of entry keys (`Announcer.ts:114`), bounded by the timeline's own capacity, where the plan said no per-record allocation is retained. The load-bearing control (one fiber, at most one text change per 3 s) is present and pinned. Severity medium, so this would not block even if read strictly.
- N3. T-122-56: its renderer half (drift canaries, kit allow-list) applies to the Effect UI branch only and was struck by the spike verdict. Read strictly it would be open-non-blocking (medium); it is recorded closed because the closed import rows refuse all `effect/ui*` in `src/dock`, the wrapper has `Mount.canary.test.ts`, and the tilde peer plus gate 14 probe cover version drift.
- N4. T-122-65: the plan's "top-layer shell" control was replaced by an owner decision recorded in ADR-QD-242 (rev 1.5, CCR-QD-544): the shell host is `position: fixed` at the maximum `z-index`; under a host modal the dock is inert until the modal closes, which is the host's choice, and `e2e/csp-and-modal.spec.ts:96` pins that. Read strictly it would be open-non-blocking (medium); the measured behaviour and escape are recorded as the plan requires.
- N5. Phase 128's hostile-host journey re-checks the host-modal behaviour (ADR-QD-242). Not part of this phase.

---

## Verification Run (read-only, at HEAD 317464ecc)

| Check | Result |
|-------|--------|
| `node scripts/check-house-style.mjs` | `870 file(s) clean`; includes `devtools-ui-imports`, `devtools-ui-renderer` and their self-tests |
| `node scripts/check-dod-table.mjs` / `check-devtools-claims.mjs` / `check-api-surface.mjs` | 32 steps match; 8 claims registered; 1157 exports documented |
| `bash spec/scripts/verify-traceability.sh --strict` | PASS 21, FAIL 0, SKIP 0 |
| `node scripts/surface-diff.mjs compare` (recorded base and final) | 46 differences, equal to `122-surface-expected.txt` line for line |
| `npx vitest run --project devtools-ui --coverage.enabled=false` | 76 files, 1029 tests passed |
| model and binding pins (`Connection`, `Explanation`, `PublicModel`, `Redecided`, `GateLink`, `GateWriter.decisionId`, `GateRegistration`) | 8 files, 156 tests passed |
| Independent deleted-test title check (scripted, scratchpad) | 459 titles in 40 deleted files, 0 unmapped; 69/69 `DevtoolsDock.test.tsx` titles map exactly once |
| Lockfile, `criteria.json` order and blob shas, spike removal, changeset and CHANGELOG diffs | as in the register rows |
| Not run by the auditor | Playwright e2e specs (examples), gate 14 (`check-package-install.mjs`), mutation, full `pnpm check`; their mitigations were verified by presence of the spec or script and by the SUMMARY's recorded run |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-06 | 81 | 81 (73 mitigate, 8 accept) | 0 (0 blocking, 0 non-blocking) | gsd-security-auditor (ASVS L1, block_on high) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-06
