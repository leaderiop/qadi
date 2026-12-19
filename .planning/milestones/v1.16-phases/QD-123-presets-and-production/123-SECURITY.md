---
phase: "123"
slug: "presets-and-production"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on (high) severity (the blocking gate)
threats_open: 0
threats_total: 52
threats_closed: 52
threats_open_nonblocking: 0
block_on: high
asvs_level: 1
created: "2026-12-07"
---

# Phase 123 (presets and production) - Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register source: the `<threat_model>` blocks of `123-01-PLAN.md` to `123-21-PLAN.md` (72 register rows: 51 numbered threats, T-123-01 to T-123-51, plus the supply-chain threat T-123-SC that every plan repeats, merged into one row at its stated severity, high), cross-checked against `123-THREAT-MODEL.md` (phase-level T-123-01 to T-123-13, which rows T-123-26 to T-123-51 instantiate), and the `## Threat Flags` of 20 SUMMARYs (none unregistered; `123-10-SUMMARY.md` has no such section).
> Audited at HEAD c8577bf56, branch `devtools`, by `gsd-security-auditor` on 2026-12-07. ASVS level 1 (the mitigation is present in the cited file and, for tests, passes). E2e-held and gate-14-held mitigations rely on plan 21's recorded `pnpm check:pr` run (19 steps, exit 0) and `pnpm mutation` (9 runs green after the recorded fix).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| spec text to implementing plans (01, 19, 20) | the presets ADR, behaviours and house rules later executors and hosts copy | normative text, refusal rules, README fences |
| host server code to `devtoolsServer` options (05, 06, 14) | the compile-time and call-time halves of the production refusal | `deployment`, `allowInProduction`, `redact`, `permission`, `capacity` |
| browser to the mounted devtools routes (05, 16, 18) | the session; each route's guard decides | cookie or header token, decision log, diagnostics |
| network to `fetchDiagnostics` / the on-demand mount (02, 04, 07, 12) | status and body are untrusted; the answer decides whether dock code is fetched | diagnostics wire, status, `environment` label |
| page to `url`'s routes (07, 18, 20) | the session is sent to `url` | cookies, `headers` |
| host build config to `#mount` (12, 14, 20) | which mount the bundler resolves | `development` / default condition |
| page to dock chunk (12, 15, 17, 18) | dynamic import of same-origin script after the probe | renderer code |
| package source to the page's global scope (03, 15, 17, 18) | anything written to a global is readable by every script | registries, mount records |
| one subject to the next in one page (09, 10, 11, 13) | whatever the dock still holds | records, ring, selection, stream, poll |
| page style policy to island styles (15) | adopted sheet, nonce fallback, CSSOM | CSS |
| repository to npm registry (SC) | which packages enter the lockfile | lockfile, manifests |
| executor to host machine (17, 21) | long-running gates and a port the owner's tunnel holds | ports 3211, 3299 |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation (evidence found) | Status |
|-----------|----------|-----------|----------|-------------|-----------------------------|--------|
| T-123-01 | Information Disclosure | the ADR's server refusal rules | high | mitigate | `spec/decisions/245-...md:63-67` (closed `DevtoolsDeployment`, `allowInProduction?: never`, required `redact`/`permission`/`deployment`), `:86-90` (throw at the call); implemented and pinned by plans 05/06 (T-123-26, T-123-28) | closed |
| T-123-02 | Information Disclosure | the ADR's `#mount` condition | high | mitigate | `245-...md:168-183` fixes `development` as the only eager condition, default on-demand; implemented `packages/devtools-ui/package.json` `imports["#mount"]` (`types`, `bun`, `development` → `Eager.js`, `default` → `OnDemand.js`); checked by gate 14 (T-123-36) | closed |
| T-123-03 | Elevation of Privilege | a toolchain setting `development` in a production build | medium | mitigate (partial) | `packages/devtools-ui/README.md:203-208` states the host's duty, that the guarded routes stay the control, and the sentinel check to copy; `scripts/check-bundle-sentinel.mjs` runs in the plain-page and Effect UI `check`; residual accepted (AR-02) | closed (partial, residual accepted) |
| T-123-04 | Spoofing | a spoofed 200 | low | mitigate | `packages/devtools/src/model/RemoteDiagnostics.ts:177` (only status 200 proceeds), `:178-181` (strict `decodeDiagnostics`, else `Refused{200}`), `:186` `RequestInit { cache: "no-store", redirect: "manual" }` (read per request from the fiber context by `FetchHttpClient`); `test/model/RemoteDiagnostics.test.ts:101-118` (403, 500, 302, 0, 201, 204, undecodable 200 each `Refused`). See N1 | closed |
| T-123-05 | Spoofing | a stream or reading of the previous subject reused | medium | mitigate | `packages/devtools-ui/src/Mount.ts:302-325` the stream and poll live in the run's scope; `startPoll(previous, undefined)` stops the old poll; `test/SubjectRebuild.test.ts:85-99` (new request, headers effect run again) | closed |
| T-123-06 | Information Disclosure | chunk fetched before authorization | high | mitigate | `src/mount/OnDemand.ts:208` one string-literal `import("./Eager.ts")`, reached only from `attemptOf` after `refusalOf` maps `Read` (`:45-51`, `:107-124`); no static import of Eager, `Mount.ts` or `dock/` (`:15-30`); gate 14 `scripts/check-package-install.mjs:910-967` (static closure holds no sentinel, exactly one `import()`, its closure holds exactly one) and `:1010-1092` (a 403 resolves `Eager.js` zero times); network specs in plans 15/17/18; residual accepted (AR-03) | closed |
| T-123-07 | Information Disclosure | a subject switch showing the previous subject's records | medium | mitigate | `Mount.ts:302-325` previous scope closed before `parent.draw(self)`; `test/SubjectRebuild.test.ts:64-83` (empty log and Connecting card before the next record) | closed |
| T-123-08 | Information Disclosure | global leakage of a registry | high | mitigate | `scripts/check-house-style.mjs:5231-5345` `no-global-write` over `packages/*/src` via `scripts/lib/global-write-scan.mjs` (syntax tree), 34 form plants and 11 controls (`:5240-5284`); run at HEAD: clean; independent grep finds `Symbol.for` only in comments; e2e global diffs in plans 15, 17, 18 | closed |
| T-123-09 | Information Disclosure | headers sent to `url` | low | mitigate | `RemoteDiagnostics.ts:172-173` headers set on the request only, URL is `options.url`; `RemoteDiagnostics.test.ts:66,97,126-136` request URL equals the given URL | closed |
| T-123-10 | Denial of Service | chord flooding the probe | low | mitigate | `OnDemand.ts:153` only a Dormant mount reacts; `test/OnDemand.test.ts:241` (a 403 is not retried by itself), `test/OnDemand.subject.test.ts:127` (chord and `open()` during a held probe add no second probe) | closed |
| T-123-11 | Tampering | a style policy relaxed to pass | medium | mitigate | `examples/plain-page/vite.config.ts:23-24` the fixed `style-src 'self'` and `style-src 'nonce-…'` policies; no `unsafe-inline` anywhere in the example's code (only the README saying none is); `e2e/production.spec.ts:73,85,125,145` cases 1, 2 and 3 (case 3 pins one `style-src-elem` violation) | closed |
| T-123-12 | Repudiation | a silent refusal | low | mitigate | `OnDemand.ts:88-89,141-146` every outcome to `onLoad` after the state settles; no `console`/`Effect.log` in `src/mount`, `Preset.ts`, `RemoteDiagnostics.ts` or `src/server`; `OnDemand.test.ts:103,119,134,257` | closed |
| T-123-13 | Repudiation | spec id allocation | low | mitigate | `$(git rev-parse --git-common-dir)/qadi-reserved-ids.json` = CCR 554, ADR 245, BEH 971, INV 484, matching the 22-row ledger in `123-01-SUMMARY.md:84-113`; `[no-numbering-placeholder]` clean in `node scripts/check-house-style.mjs` | closed |
| T-123-14 | Tampering | `DiagnosticsWire` identity keys | low | mitigate | `packages/devtools/src/model/DiagnosticsWire.ts:117-118` `optionalKey(Schema.String)`, `optionalKey(Schema.Finite)`; `:262` `untrustedDecoder(DiagnosticsWire, { unknownKeys: "refuse" })`; `test/model/DiagnosticsWire.test.ts:292-315` (unknown key, wrong-typed `environment`/`epoch`, `null` → `Malformed`); `UNTRUSTED_DECODE_BUDGET` unchanged (house style clean) | closed |
| T-123-15 | Information Disclosure | the epoch on the wire | low | accept | Accepted in plan 02 (AR-01). Premise holds: `packages/core/src/DecisionLog.ts:136-146` every `LogCursor` carries `epoch` and is each frame's SSE `id` on the same guarded stream | closed (accepted) |
| T-123-16 | Tampering | the `no-global-write` rule going vacuous | medium | mitigate | `check-house-style.mjs:5293-5295` empty walk throws; `:5325-5333` a plant not answered exactly fails (`[no-global-write-self-test]`); `:5335-5340` scan failure fails (`[no-global-write-scan]`) | closed |
| T-123-17 | Tampering | the server's `environment` label | low | mitigate | `RemoteDiagnostics.ts:66,125` `WiringRead.Failed` takes the fixed `SERVER_WIRING_FAILED`, never body text; the label reaches the DOM as React text (`devtools-ui-renderer` clean at HEAD); `RemoteDiagnostics.test.ts:155` | closed |
| T-123-18 | Denial of Service | an unbounded `capacity` | medium | mitigate | `packages/devtools/src/server/DevtoolsServer.ts:101` `MAX_CAPACITY = 10_000`, `:140-143` refused outside 1..10,000 or non-integer; `test/server/DevtoolsServer.test.ts:197-212,241-245` | closed |
| T-123-19 | Tampering | a pin that passes for the wrong reason | medium | mitigate | `check-house-style.mjs:1153` `NOT_CALLABLE_PIN_BUDGET` row `{ callable: 7, constructable: 0 }` for `DevtoolsServer.tst.ts`, AGENTS.md table row; `[not-callable-control]` (`:3954-4007`) twins; house style clean; negative control recorded in `123-06-SUMMARY.md` | closed |
| T-123-20 | Tampering | a hostile stream or reading | low | mitigate | `packages/devtools-ui/src/Preset.ts:63-70` frames through `sourceFromStream`, `:104-116` readings through `fetchDiagnostics`; nothing decoded in `Preset.ts` | closed |
| T-123-21 | Tampering | a stale option reaching the model | low | mitigate | `packages/devtools-ui/test/surface.tst.ts:54-99` exact fourteen keys; `MountDevtoolsOptions` not assignable from `{ unknownParents }` or `{ reading }`; the mount fills them (`Mount.ts:174-175`, `Preset.ts` poll). See N2 | closed |
| T-123-22 | Elevation of Privilege | React leaking into framework-free directories | low | mitigate | `check-house-style.mjs:4884-4890` `underReact` includes `@qadi/react`; refused in every non-React row; plants `:5012-5015` (refused in `src/state`, `src/dock`; admitted in `src/react`, `test/react`) | closed |
| T-123-23 | Tampering | an Effect UI arg of the wrong kind | low | mitigate | `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts:38` `Schema.declare` per arg, `:47-65` narrowest guard per key; `:109-113` forwards to `configure`, where `validateMountOptions` still runs | closed |
| T-123-24 | Denial of Service | the owner's tunnel on 3211 (plan 17) | medium | mitigate | Plan 17 ran from 3299/3298 copies deleted afterwards; at HEAD no `playwright.3299.config.ts` or `e2e-3299` exists; committed config keeps `next start --port 3211`, `reuseExistingServer: false`. See N4 | closed |
| T-123-25 | Tampering | a stale house rule ("the wrappers only forward") | low | mitigate | `AGENTS.md:1120` "The wrappers read their framework's own values and decide nothing"; the only remaining "only forwards" is section 14's `@qadi/promise` (`:1140`), unrelated; `:410` `no-global-write` row, `:865` `@qadi/devtools/server`, `:979` `useProvidedDevtoolsFeed`, `:1115` `#mount` | closed |
| T-123-26 | Information Disclosure | accidental production exposure, server (phase T-123-01) | high | mitigate | `DevtoolsServer.ts:115-144` `validate` throws for `environment`, `redact`, `permission`, `deployment`, missing/empty/unknown `allowInProduction`, `capacity`; `:147-150` production mounts only named routes; `:194-203` each built with `permission` and `policy`; `DevtoolsServer.test.ts:165-195` (404 unnamed, 403 without permission, 200 with), `:214-245` (each refusal). See N3 | closed |
| T-123-27 | Information Disclosure | the log held on a global (phase T-123-08) | high | mitigate | `DevtoolsServer.ts:162-173` collector and memoised log held by the returned value; no `globalThis` in the module; `no-global-write` clean | closed |
| T-123-28 | Information Disclosure | accidental production exposure, server, compile time (phase T-123-01) | high | mitigate | `packages/devtools/test/server/DevtoolsServer.tst.ts:16-125` seven negative pins with twins (omitted `redact`, `permission`, `deployment`; production without and with empty `allowInProduction`; union-typed `deployment` both ways); run at HEAD: 7 tests, 14 assertions pass; both passes in plan 21's `test:tstyche` | closed |
| T-123-29 | Information Disclosure | an attacker-influenced `url` (phase T-123-09) | low | mitigate | `packages/devtools-ui/src/Options.ts:47-56` doc comment: a host constant, never read from the page; `Preset.ts:63-70,104-113` headers only on the two requests; `test/Preset.test.ts:119-128` exactly the two paths, empty query string | closed |
| T-123-30 | Information Disclosure | a provider subject switch (phase T-123-07) | medium | mitigate | `packages/devtools-ui/src/react/QadiDevtools.tsx:30-40` `subjectKey` from `useProvidedDevtoolsFeed` (`packages/react/src/DevtoolsFeed.ts:164-187`, `subjectKey: subject?.id`); `test/react/QadiDevtools.test.tsx:186` (switch empties the log before the next record) | closed |
| T-123-31 | Information Disclosure | an Effect UI subject switch (phase T-123-07) | medium | mitigate | `DevtoolsMount.ts:59` `subjectKey` arg, `:109-113` forwarded through `changes` to `configure`; `test/effect-ui/DevtoolsMount.test.ts:153` | closed |
| T-123-32 | Information Disclosure | accidental production exposure, client (phase T-123-02) | high | mitigate | `packages/devtools-ui/package.json` `imports["#mount"]` key order `types`, `bun`, `development`, `default`; `src/MountDevtools.ts:1,14` imports `#mount`; gate 14 resolutions (T-123-36). See N5 | closed |
| T-123-33 | Spoofing | a spoofed probe (phase T-123-04) | low | mitigate | `OnDemand.ts:109-116` the probe is `fetchDiagnostics`; only `Read` (exact decodable 200) proceeds (`:45-51`) | closed |
| T-123-34 | Spoofing / Tampering | a replayed 200 (phase T-123-05) | medium | mitigate | `OnDemand.ts:72-74,114,120,141` activation number checked after each await; nothing cached; `OnDemand.subject.test.ts:93,143,158,174` | closed |
| T-123-35 | Information Disclosure | a production subject switch (phase T-123-07) | medium | mitigate | `OnDemand.ts:165-180` `resubject` unmounts the loaded dock before re-probing; `OnDemand.subject.test.ts:210,223,241` (open dock torn down, refused leaves Dormant, collapsed pill removed at once) | closed |
| T-123-36 | Information Disclosure | accidental production exposure, client, packed (phase T-123-02) | high | mitigate | `scripts/check-package-install.mjs:968-1004` resolves the packed island under default (must load `OnDemand.js`, not `Eager.js`) and `--conditions=development` (must load `Eager.js`); plan 21 `pnpm spec:package` exit 0 | closed |
| T-123-37 | Information Disclosure | dock code in a static path (phase T-123-06) | high | mitigate | `check-package-install.mjs:944-967` static closure of every `exports` entry plus `#mount` default holds no `qadi-dock-renderer`; exactly one `import()` whose closure holds exactly one holder (not vacuous); scanner self-check `:888-908` | closed |
| T-123-38 | Information Disclosure | accidental production exposure, server, consumer view (phase T-123-01) | high | mitigate | `check-package-install.mjs:2535-2540` three `@ts-expect-error` calls (no `redact`, no `permission`, production without `allowInProduction`) in `consumer-server.ts`, compiled by the consumer (`:2567`), an unused directive is an error | closed |
| T-123-39 | Information Disclosure | dock code before authorization, plain page (phase T-123-06) | high | mitigate | `examples/plain-page/package.json` `check` runs `check-bundle-sentinel.mjs dist` (self-check of three planted manifests, fails when no lazy chunk holds it); `e2e/production.spec.ts:188-213` (none before the 200 with entry scripts read, exactly one after; none after a 403); auditor re-ran the sentinel script on the 13:12 build: exit 0 | closed |
| T-123-40 | Tampering | a global written by the load, plain page (phase T-123-08) | medium | mitigate | `examples/plain-page/e2e/production.spec.ts:216-232` names and symbols of `window` equal before the chord and after the load (non-empty baseline asserted) | closed |
| T-123-41 | Information Disclosure | production routes, Next example (phase T-123-01) | high | mitigate | `examples/nextjs-newsroom/src/server/layer.ts:39-58` production `allowInProduction: ["decisions", "diagnostics"]`, `permission: readDevtools`, `policy: canReadDevtools`; `test/devtools-routes.test.ts:37-46` 200 for hakim, 403 for yasmine | closed |
| T-123-42 | Information Disclosure | dock code before authorization, Next (phase T-123-06) | high | mitigate | `examples/nextjs-newsroom/e2e/production.spec.ts:109-130` (scripts before the 200 > 0, none holds the sentinel, at least one after), `:132-148` (yasmine: 403, never) | closed |
| T-123-43 | Information Disclosure | a global written by the probe or load, Next (phase T-123-08) | high | mitigate | `examples/nextjs-newsroom/e2e/production.spec.ts:150-183` names and symbols diff after hakim's load and after yasmine's 403; `instrument` development-only (`src/ui/Shell.tsx:59`) | closed |
| T-123-44 | Information Disclosure | production routes, Effect UI example (phase T-123-01) | high | mitigate | `examples/effect-ui-newsroom/src/server/app.ts:79-83,102` production names `decisions` and `diagnostics`, guarded by `devtools:read`; `test/devtools-routes.test.ts:69-78` (200 / 403); `playwright.config.ts:41` server `NODE_ENV: "production"` | closed |
| T-123-45 | Information Disclosure | dock code before authorization, Effect UI (phase T-123-06) | high | mitigate | `examples/effect-ui-newsroom/package.json` `check` runs the sentinel on `dist-e2e/client` (auditor re-ran: exit 0); `e2e/devtools.spec.ts:191-224` (non-vacuous before/after, reporter never) | closed |
| T-123-46 | Information Disclosure | a global written by the probe or load, Effect UI (phase T-123-08) | high | mitigate | `examples/effect-ui-newsroom/e2e/devtools.spec.ts:226-256` diffs for editor load and reporter refusal; registry made only under `import.meta.env.DEV` (`src/client/main.ts:77`) | closed |
| T-123-47 | Tampering | the dock's base URL, Effect UI (phase T-123-09) | low | mitigate | `examples/effect-ui-newsroom/src/client/devtools.ts:17` `url: "/"` literal; no `location` or query read in `src/client`, `src/ui` | closed |
| T-123-48 | Repudiation | a decision with no record (phase T-123-13) | low | mitigate | `bash spec/scripts/verify-traceability.sh --strict` at HEAD: PASS 21, FAIL 0; `spec/README.md:480-483` CCR-QD-551 to 554; `spec/invariants.md` 1.287 INV-QD-481 to 484; `node scripts/spec-revise.mjs --check` passes | closed |
| T-123-49 | Tampering | `url` read from the page in docs (phase T-123-09) | low | mitigate | `packages/devtools-ui/README.md:70` and website `devtools-ui.md:73` state `url` is a host constant never read from the page or a query string; every doc fence passes a literal or `devtoolsPath(..., literal)` | closed |
| T-123-50 | Denial of Service | the owner's tunnel on 3211, merge gate (phase T-123-24) | medium | mitigate | `123-21-SUMMARY.md` "Merge gate": `lsof -nP -iTCP:3211 -sTCP:LISTEN` empty, committed config path taken, no 3299 copy, nothing signalled; ports free afterwards | closed |
| T-123-51 | Repudiation | a gate recorded green that did not run (phase T-123-13) | low | mitigate | `123-21-SUMMARY.md` records each of the 19 `check:pr` steps with its exit, the nine mutation runs with scores, the repeated run 9 after the fix, and the path taken | closed |
| T-123-SC | Tampering | npm/pip/cargo installs (every plan) | high | mitigate | `git diff 7b9a77a7f..HEAD -- pnpm-lock.yaml` adds only three `link:` entries (`@qadi/http` twice, `@qadi/react` once), no `resolution: {integrity`; `pnpm-workspace.yaml`, root `package.json` and `apps/*/package.json` unchanged; example manifests change scripts only; `packages/devtools` and `devtools-ui` add only `workspace:^` entries | closed |

*Status: open, closed, open below high threshold (non-blocking).*
*Severity totals: high 19 (T-123-01, 02, 06, 08, 26, 27, 28, 32, 36, 37, 38, 39, 41, 42, 43, 44, 45, 46, SC), medium 14, low 19.*
*Dispositions: mitigate 51 (T-123-03 partial), accept 1, transfer 0.*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-123-15 | The epoch is the log's creation time, already carried by every record cursor (`LogCursor.epoch`, each frame's SSE `id`) that the same guarded stream sends to the same viewer | plan 02 threat model | 2026-12-07 |
| AR-02 | T-123-03 (residual) | A toolchain that sets `development` in a production build ships the eager mount; every byte the dock shows still comes through a guarded route and a production server refuses without `allowInProduction`. The README states the host's duty and the sentinel check that catches it; accepted beyond that | phase threat model (`123-THREAT-MODEL.md` section 3) and plan 20 threat model | 2026-12-07 |
| AR-03 | T-123-06 (residual) | The dock chunk is fetchable directly by URL once deployed: it is code, not data; the decision stream and diagnostics stay guarded server-side | phase threat model (`123-THREAT-MODEL.md` section 3) | 2026-12-07 |

*Accepted risks do not resurface in future audit runs.*

---

## Unregistered Flags

None. Twenty SUMMARYs carry `## Threat Flags`, each "None" or a restatement of registered threats; `123-10-SUMMARY.md` has no such section (its plan's register is T-123-30, T-123-22, T-123-SC, all closed). Informational, mapped, not new surface: plan 09's rebuild may start the next subject's stream request before the previous scope closes (T-123-07: no next-subject record is drawn before the close); plan 12's on-demand mount holds the host's options while Dormant (no record or decision); plan 13's in-flight probe keeps its original `url` (T-123-29, T-123-34); plan 15's preview plugin answers `/api/__diagnostics` by a test cookie (example fixture, T-123-11, T-123-39); plan 17's follow-up adds a `next dev` server on 3212 (T-123-24).

---

## Notes (non-blocking observations, no threat is open)

- N1. T-123-04: the `RequestInit` override (`cache: "no-store"`, `redirect: "manual"`, `RemoteDiagnostics.ts:186`) is present and effective (`FetchHttpClient` reads it from the fiber context per request), but no test pins it on a request: the scripted `HttpClient` in `RemoteDiagnostics.test.ts` never sees `RequestInit`. The 302 and 0 refusals are pinned. Low.
- N2. T-123-21: the refusal is type-level as declared. `IslandOptions` still carries `unknownParents` and `reading` and `mountDevtools` passes the object through, so an untyped caller handing either still reaches the model (`Mount.ts:174-175`, `:255-259`). Low.
- N3. T-123-26: `redact` is refused by shape (`resource` and `subjectAttributes`), not by brand, since `Redaction` has no runtime mark (recorded in `123-05-SUMMARY.md`); a development call carrying `allowInProduction` is refused by the type only and mounts the four development routes, which is the deployment the host declared. Neither widens production exposure.
- N4. T-123-24: the committed Next Playwright config changed after plan 17, by the owner decision recorded in `123-17-SUMMARY.md` (commit 1d491bb19): a `development` project on `next dev --port 3212`. The 3211 server line and `reuseExistingServer: false` are unchanged.
- N5. T-123-32: the `#mount` key order has no standing unit pin; it is held by gate 14's two resolutions, which Node evaluates in key order, and by the Vite examples' sentinel checks of their production builds.
- N6. T-123-04's phase-level scope note (a same-origin attacker script owns the page already) is out of scope, not an accepted risk.
- N7. Not audited at c8577bf56, since committed as the Nyquist gap fill f4cd45990 (test files and the example's test configuration only, no source): the changes under `examples/effect-ui-newsroom/` (a `build:dev` script, a second Playwright `development` project on 3222, `e2e/dev/guards.spec.ts`, `test/DevtoolsArgs.test.ts`). They keep `NODE_ENV: "production"` on the 3221 server and the sentinel step.

---

## Verification Run (read-only, at HEAD c8577bf56)

| Check | Result |
|-------|--------|
| `node scripts/check-house-style.mjs` | `893 file(s) clean`; includes `no-global-write` and its 45 plants, `devtools-ui-imports` (with the `@qadi/react` plants), `devtools-ui-renderer`, `[not-callable-control]`, `NOT_CALLABLE_PIN_BUDGET` |
| `pnpm exec vitest run` on 17 files (`DevtoolsServer`, `RemoteDiagnostics`, `DiagnosticsWire`, `Explanation`, `manifest`, `Preset`, `SubjectRebuild`, `OnDemand`, `OnDemand.subject`, `dock/Sentinel`, `react/QadiDevtools`, `effect-ui/DevtoolsMount`, `host-kinds/HostKinds`, `Options`, `RoleGraph`, core `DecisionLog`, react `DevtoolsFeed`) | 17 files, 282 tests passed |
| `pnpm test:tstyche packages/devtools/test/server` | `DevtoolsServer.tst.ts`: 7 tests, 14 assertions passed |
| `node scripts/check-bundle-sentinel.mjs` on `examples/plain-page/dist` and `examples/effect-ui-newsroom/dist-e2e/client` (built 13:12, after the last `packages/devtools-ui/src` commit at 11:41) | both exit 0: the renderer only behind a dynamic import |
| `bash spec/scripts/verify-traceability.sh --strict`, `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` | PASS 21, FAIL 0; every Revision matches; 32 steps match `pnpm check` |
| Lockfile and manifest diff `7b9a77a7f..HEAD` | three workspace `link:` entries only; no registry package |
| Not run by the auditor | gate 14 (`scripts/check-package-install.mjs`), the three examples' Playwright e2e, mutation, full `pnpm check`; verified by presence of the checks above and by plan 21's recorded `pnpm check:pr` (19 steps, exit 0) and `pnpm mutation` (9 runs green) |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-07 | 52 | 52 (51 mitigate, 1 accept) | 0 (0 blocking, 0 non-blocking) | gsd-security-auditor (ASVS L1, block_on high) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-07

## Security Audit 2026-12-07

| Metric | Count |
|---|---|
| Threats found | 52 |
| Closed | 52 |
| Open | 0 |
