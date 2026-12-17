---
phase: "124"
slug: "explaining"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on (high) severity (the blocking gate)
threats_open: 0
threats_total: 50
threats_closed: 50
threats_open_nonblocking: 0
block_on: high
asvs_level: 1
created: "2026-12-08"
---

# Phase 124 (explaining) - Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register source: the `<threat_model>` blocks of `124-01-PLAN.md` to `124-28-PLAN.md` (77 register rows: 49 numbered threats, T-124-01 to T-124-49, plus the supply-chain threat T-124-SC that all 28 plans repeat, merged into one row at its stated severity, high), cross-checked against `124-THREAT-MODEL.md` (phase-level T-124-01 to T-124-15, which rows T-124-20 to T-124-49 instantiate), and the `## Threat Flags` of 23 SUMMARYs (none unregistered; `124-01`, `-05`, `-19`, `-20` and `-25-SUMMARY.md` have no such section).
> Audited at HEAD 78d3fbed2, branch `devtools`, by `gsd-security-auditor` on 2026-12-08. ASVS level 1 (the mitigation is present in the cited file and, for tests, passes). E2e-held, gate-14-held and mutation-held mitigations rely on plan 27's recorded full gate (all 20 `pnpm check` steps exit 0, including `pnpm spec:package` and `pnpm example`; Effect UI e2e 37, Next e2e 39 chromium + 5 development, plain page 32 after 3f4798b09) and the nine green mutation runs.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| browser to remedies route (12, 13, 23) | the session; an exact 204 decides whether remedy text exists in the page | cookie or header token, status only (no body) |
| network to the client preset (13) | the remedies probe's status is untrusted | HTTP status |
| dock to host ports, `Live` source (09, 10, 14) | simulated questions, sequential, sealed from sink and cache | attribute, relationship and history answers; store load |
| remedies grant to the session and the DOM (14, 16, 18) | whether remedy runs may happen and whether any remedy text is rendered | `RemediesGrant`, remedy rows |
| dock to clipboard (07, 15) | the raw record text leaves the page on a click | one projected record, encoded |
| server to browser, diagnostics wire (03, 08, 17) | port-call outcomes and evaluate-span timings | closed outcome tags, timings, fields redacted by `redactPortRow` |
| projected records to the diff and grid (06, 19, 20) | records arrive redacted; the diff and rows must not undo an erasure | keys, erased counts and paths |
| a devtools module to a verdict shown to a reviewer (04, 05, 09, 10, 11) | every verdict must be `evaluate`'s, through `simulate` | policy, trace, sub-policy runs |
| package surface to consumers (11, 24, 27) | what a consumer can import and install | barrel names, packed tarballs |
| host build config to `#timeTravel` (21, 24, 28) | whether the time-travel layer is real or empty | `development` / default condition |
| painted copy to the page and the server (21, 22, 28) | a paused page must not act or ask | recorded Models, query results, props |
| spec and docs to readers and hosts (01, 25, 26) | normative text and README policies hosts copy | ADR, behaviours, README fences |
| repository to npm registry (SC) | which packages enter the lockfile | lockfile, manifests |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation (evidence found) | Status |
|-----------|----------|-----------|----------|-------------|-----------------------------|--------|
| T-124-01 | Information Disclosure | remedies shown without permission, server half (plan 12) | high | mitigate | `packages/http/src/RemediesRoute.ts:31-43` `remediesRoute` through `addGuardedRoute`, GET only, exact `204`; `packages/devtools/src/server/DevtoolsServer.ts:151-159` refuses a malformed `remedies.permission` and a production `allowInProduction` naming `remedies` without the option, `:172-177` mounts `remedies` only when given and, in production, only when named, `:227-230` guarded by its own permission and policy; `packages/devtools/test/server/DevtoolsServer.test.ts:199-255` (204 holder, 403 reader and anonymous, 404 absent, 404 production unnamed, own policy), `:304-310` (each refusal throws); `packages/http/test/RemediesRoute.test.ts:62-106`; client, DOM and e2e halves are T-124-30, 32, 36, 39, 46 | closed |
| T-124-02 | Spoofing / Tampering | a cached or replayed grant outlives a revocation (plan 12) | medium | mitigate (partial) | `RemediesRoute.ts:40` `cache-control: private, no-store`, `vary: Cookie`; `RemediesRoute.test.ts:62-69` pins both headers; client half T-124-31; residual accepted (AR-05) | closed (partial, residual accepted) |
| T-124-03 | Information Disclosure | the remedies permission read as a policy confidentiality boundary (plan 01) | medium | accept | Accepted (AR-01). `spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md:145-149` (ranking and evaluate-all stay under read; the remedies permission governs the recipe and its runs, not the policy text; a host hides structure by redacting or restricting read), `:349-350` ("What the permission does not do"). See N1 | closed (accepted) |
| T-124-04 | Elevation of Privilege | a why-not run writes a fabricated decision or cache entry (plan 09) | high | mitigate | `packages/devtools/src/model/WhyNotRun.ts:92,150` every run is `simulate`; `packages/devtools/src/model/Simulation.ts:74-78` `evaluationEnvironment({ shadow: "sinkAndCache" })` in every source mode; `packages/devtools/test/model/WhyNotRun.sealed.test.ts:38-71` (a `Live` run that reached the port: log snapshot 0, cache size 0) | closed |
| T-124-05 | Tampering | a second evaluator (plan 01) | high | mitigate | ADR-QD-246 `:95-111,354` names `POLICY_WALK_BUDGET` and the `whyNot` agreement member; `spec/invariants.md:6271` INV-QD-486; implemented by T-124-20, 24, 26 | closed |
| T-124-06 | Tampering | a result measured against other answers shown as true (plan 09) | high | mitigate | `WhyNotRun.ts:84-96` `calibrate` (`matchesBaseline(baselineDiff(...))`), `:140-143` `NotCalibrated` before any leaf runs, `:162-165` a failure is `Failed`; `packages/devtools/test/model/WhyNotRun.test.ts:214,248` (unreproduced record: `NotCalibrated`, no leaf run) | closed |
| T-124-07 | Denial of Service | evaluate-all floods the host's stores (plan 09) | medium | mitigate | `WhyNotRun.ts:108-114` `planEvaluateAll` states runs and `causesIO` before the run, `:162` `Effect.forEach` in its sequential default; `packages/devtools/src/model/WhyNot.ts:234-235` list bounded with `omitted`/`bound`; interruptible via T-124-34 | closed |
| T-124-08 | Information Disclosure | the raw JSON copy exports more than the sink's audience may see (plan 07) | high | mitigate | `packages/devtools/src/model/RawRecord.ts` `rawRecordJson(entry: TimelineEntry)` re-encodes the projected record with core's `encodeSinkRecordString`; `packages/devtools/test/model/RawRecord.bytes.test.ts:127,149` (byte-for-byte equal to the capturing sink's record under an erasing redaction, through the stream route and in process); `packages/devtools/test/surface.tst.ts:806-810` refuses a `Question` (run: 37 tests, 134 assertions) | closed |
| T-124-09 | Information Disclosure | the copied text lingers in the clipboard (plan 15) | low | accept | Accepted (AR-02). Premise holds: `packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx:53-61,73` copy only from the button's `onClick`; `packages/devtools-ui/src/Clipboard.ts:18-22` writes only the text it is given | closed (accepted) |
| T-124-10 | Information Disclosure | new diagnostics rows leak an error message or an attribute (plan 03) | medium | mitigate | `packages/devtools/src/model/PortCalls.ts:94-107,371-376` closed `PortCallOutcome` (`Answered`, `Failed { kind }` of three, no text); `packages/devtools/src/model/DiagnosticsWire.ts:89-91,107-116` strict wire schemas, `:253` rows through `redactPortRow`; `DevtoolsServer.ts:226` diagnostics route keeps the read guard; `packages/devtools/test/model/DiagnosticsWire.test.ts:311,369,378,394` (exact body; unknown kind, outcome text, evaluation row kind each `Malformed`), `:536` generative no-planted-value test over rows and evaluation rows | closed |
| T-124-11 | Elevation of Privilege | a paused copy runs a command, query or gate (plan 21) | high | mitigate | `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:32-33,83` the pause is Effect UI's inert paint; `test/effect-ui/TimeTravel.canary.test.ts:19,25` pins the API; `test/effect-ui/TimeTravel.test.ts:29` paints inert and restores; zero requests on a real host by T-124-48. See N2 | closed |
| T-124-12 | Information Disclosure | time travel ships to production or shows one subject's past page to the next (plan 21) | high | mitigate | `packages/devtools-ui/package.json` `imports["#timeTravel"]` (`types`, `bun`, `development` to `TimeTravelLive.js`, `default` to `TimeTravelOff.js`); `src/effect-ui/TimeTravelOff.ts:13` `Layer.empty`; gate 14 `scripts/check-package-install.mjs:1074-1129` check 3g (default loads `TimeTravelOff.js` alone, no service, off log; `--conditions=development` loads `TimeTravelLive.js`), `:971-997` the off file in the static closure; `test/dock/PagePause.test.ts:177` resumes on subject change; plan 27 recorded `pnpm spec:package` exit 0. See N2 | closed |
| T-124-13 | Denial of Service | an unbounded message log (plan 21) | low | mitigate | `TimeTravelLive.ts:33` `MessageLog.makeMemory({ size })`, `:83` default `TIME_TRAVEL_LOG_SIZE` (`TimeTravelService.ts:16`, 1000); `packages/devtools-ui/src/state/PageSession.ts:151-176` stamps only for entries the timeline holds, finalizers on the dock's scope | closed |
| T-124-14 | Repudiation | a refused probe leaves no trace (plan 12) | low | mitigate | `RemediesRoute.ts:36` `addGuardedRoute` (its guard logs the denial); `RemediesRoute.test.ts:82` one denial line for a refused probe, `:90` none for a granted one; `no-ambient-console` clean (house style exit 0) | closed |
| T-124-15 | Information Disclosure | two erased resources matched in the diff (plan 06) | medium | mitigate | `packages/devtools/src/model/TimelineDiff.ts:198-204` erased id, total erasure, or erased fields with no id is `Unkeyable`, `:376-384,429` counted and never matched; `packages/devtools/test/model/TimelineDiff.test.ts:337,351,363,376` | closed |
| T-124-16 | Denial of Service | an `After` with a huge duration stalls a Fixtures simulation (plan 02) | low | accept | Accepted (AR-03). Premise holds: `packages/core/src/PortDoubles.ts:77` `After`; runs go through `makeStatedRun` (`packages/devtools/src/model/StatedRun.ts:74`), whose scope interrupts the run | closed (accepted) |
| T-124-17 | Denial of Service | a page left paused (plan 22) | medium | mitigate | `PageSession.ts:173-176` scope finalizer resumes; `packages/devtools-ui/test/dock/PagePause.test.ts:81,95` Resume in strip and Inspector, `:116` one pause, `:164` collapse, `:177` subject change, `:191` unmount | closed |
| T-124-18 | Repudiation | a behaviour shipped without its spec or trace (plan 25) | medium | mitigate | `bash spec/scripts/verify-traceability.sh --strict` at HEAD: PASS 21, FAIL 0; `node scripts/spec-revise.mjs --check` passes; `spec/traceability.md:866` ADR-QD-246 to BEH-QD-972..993, INV-QD-485..489; `pnpm spec:examples` in plan 27's green gate | closed |
| T-124-19 | Repudiation | an unannounced surface change (plan 27) | medium | mitigate | `node scripts/surface-diff.mjs compare 124-surface-base.json 124-surface-after.json` re-run by the auditor: 42 differences, sorted lines identical to `124-surface-expected.txt` (42 lines); no `packages/*` or `scripts/` change since the snapshot commit 145f732db | closed |
| T-124-20 | Tampering | a second evaluator in devtools (plan 04) | high | mitigate | `scripts/check-house-style.mjs:5250-5257` `POLICY_WALK_BUDGET` (`Remedies.ts` 4, `WhyNot.ts` 2), `:5264-5267` names, plants from `:5270`, scratch `:5284`, self-check `:5344`, both directions `:5310-5326`; `AGENTS.md:673` table; `scripts/lib/policy-walk-scan.mjs`; run at HEAD: exit 0, 960 files clean | closed |
| T-124-21 | Tampering | `whyNot` as a second evaluator (plan 05) | high | mitigate | `WhyNot.ts:245-256` `whyNot` reads `inspect(record.policy, decision.trace)` only; its one walk identifier is `childrenOf` in `subPolicyAt` (`:13,287`), counted by `POLICY_WALK_BUDGET` (2). See N3 | closed |
| T-124-22 | Information Disclosure | the ranking reveals policy structure (plan 05) | medium | accept | Accepted (AR-04). ADR-QD-246 `:145-149` the ranking reads the policy and trace the read permission already discloses | closed (accepted) |
| T-124-23 | Information Disclosure | the trace shows error text (plan 08) | medium | mitigate | `packages/devtools/src/model/TraceView.ts:50-60` `TraceCall` holds port, offset, duration, closed `outcome`, attempts and the row's redacted `fields` only; no message field exists on the row | closed |
| T-124-24 | Tampering | evaluate-all as a second evaluator (plan 09) | high | mitigate | `WhyNotRun.ts:150` sub-runs are `simulate(part, ...)`; `WhyNot.ts:287` `subPolicyAt` the one budgeted walk; agreement member T-124-26 | closed |
| T-124-25 | Elevation of Privilege | a remedy run writes a decision or cache entry (plan 10) | high | mitigate | `WhyNotRun.ts:352` `simulate`, `:366` `whatIf` (which runs `simulate`); `WhyNotRun.sealed.test.ts:76` `verifyRemedies` reaching a live port leaves the log and cache empty | closed |
| T-124-26 | Tampering | remedy and sub-run results disagree with `evaluate` (plan 10) | high | mitigate | `packages/devtools/test/agreement/Agreement.test.ts:27` `whyNot` member with pinned `comparisons: 15`, `:63-69` blocker corpus; `test/agreement/runners.ts:219-231` compares each sub-run and verified remedy with `evaluate` | closed |
| T-124-27 | Tampering | a remedy measured against other answers shown as verified (plan 10) | high | mitigate | `WhyNotRun.ts:349` `NotCalibrated` before any remedy runs, `:222-233` a failed outcome is `CouldNotVerify`, never `DoesNotSuffice`; `packages/devtools/test/model/WhyNotRemedies.test.ts:184-194` (NotCalibrated, no remedy run), `:141` CouldNotVerify | closed |
| T-124-28 | Denial of Service | a remedy sweep floods the stores (plan 10) | medium | mitigate | `WhyNotRun.ts:299` `planRemedies` states runs and I/O first; `:351` sequential `Effect.forEach` (no `concurrency` option in `WhyNotRun.ts` or `WhatIf.ts`) | closed |
| T-124-29 | Tampering | a public runner computes a verdict outside `simulate` (plan 11) | high | mitigate | `packages/devtools/src/index.ts:249-263` exports `isChanged`, readings and result types only; no `simulate`, `whatIf`, `evaluateAllBranches`, `verifyRemedies` or `calibrate`; `exports` map is `.`, `./react`, `./server` only | closed |
| T-124-30 | Information Disclosure | remedies shown without permission, client half (plan 13) | high | mitigate | `packages/devtools/src/model/RemediesGrant.ts:29-37` `Granted` only for `status === 204`, everything else and every failure `NotGranted`; `packages/devtools/test/model/RemediesGrant.test.ts:45,64-108` (200, 403, 404, redirect 0, network failure, dying headers each NotGranted); `packages/devtools/src/model/DockModel.ts:451,618-622` store defaults `NotGranted`, `simulation.setRemedies` follows it; `test/model/DockModel.remedies.test.ts:87,99` (no remedy row, derivation never reached). See N4 | closed |
| T-124-31 | Spoofing | a grant replayed or outliving a revocation, client (plan 13) | medium | mitigate (partial) | `packages/devtools/src/model/RemoteDiagnostics.ts:220-221` `cache: "no-store"`, `redirect: "manual"` on the probe's one request; `packages/devtools-ui/src/Mount.ts:262-301` probe once per poll, a replaced poll's answer discarded, `startPoll` resets the grant; `test/Preset.remedies.test.ts:75,103,117` (one request; each refusal probed once; a new `subjectKey` starts NotGranted and probes again); residual accepted (AR-05) | closed (partial, residual accepted) |
| T-124-32 | Information Disclosure | remedies computed without the grant (plan 14) | high | mitigate | `packages/devtools/src/model/WhyNotSession.ts:188` `remedies` planned only when `Granted`, `:205-226` a withdrawn grant drops the report and interrupts the run, `:281`; `packages/devtools/test/model/WhyNotSession.test.ts:37-45` counting wrapper on `verifyRemedies`, `:343` G1 (runner never called), `:311` R2, `:379` G3 | closed |
| T-124-33 | Elevation of Privilege | a session run writes a decision or cache entry (plan 14) | high | mitigate | `WhyNotSession.ts:40,270` runs are `evaluateAllBranches`/`verifyRemedies` over `simulate`; sealed tests as T-124-04, T-124-25 (passed) | closed |
| T-124-34 | Denial of Service | session runs flood the stores (plan 14) | medium | mitigate | `WhyNotSession.ts:199` one run at a time through `makeStatedRun`; plans stated before the run (`WhyNotSession.ts:253`); stop and selection change interrupt (recorded in `124-14-SUMMARY.md`: `interrupted 1, finished 0`) | closed |
| T-124-35 | Information Disclosure | the dock's copy exports more than the record (plan 15) | high | mitigate | `RawJsonPanel.tsx:34` the block and `:53-56` the copy use only `rawRecordJson(entry).text`; `packages/devtools-ui/test/dock/InspectorViews.test.ts:34-48` stub clipboard receives exactly `raw.text` once | closed |
| T-124-36 | Information Disclosure | remedies in the DOM without permission (plan 16) | high | mitigate | `packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx:236` section rendered only when the layout holds `remedies`; `src/state/WhyNotView.ts:252-266` `undefined` without a plan; `test/dock/RemediesAbsent.test.ts:24-31` seven remedy strings, `:102` Why not, `:116` Simulator what-if, for a viewer answered 403 | closed |
| T-124-37 | Tampering | an unverified remedy shown as verified (plan 16) | high | mitigate | panel paints `RemedyResult` only; `packages/devtools/src/model/WhyNotText.ts:76` `could not verify ... A failure is not a denial.`; `test/state/WhyNotView.test.ts:241-247`, `test/dock/WhyNotPanel.test.ts:245` | closed |
| T-124-38 | Information Disclosure | the trace panel shows error text or erased values (plan 17) | medium | mitigate | `packages/devtools-ui/src/state/TraceLayout.ts:10` reads `traceView`/`traceText` only; `src/dock/panels/TracePanel.tsx:65` paints the closed outcome word | closed |
| T-124-39 | Information Disclosure | remedies in the popover (plan 18) | high | mitigate | `packages/devtools-ui/src/dock/Popover.tsx:148-150` only the `closest` line, no remedy path; `test/dock/Popover.test.ts:220-231` with the grant `Granted`, no `remed` substring and no remedies element | closed |
| T-124-40 | Information Disclosure | an erased requirement's value in the closest line (plan 18) | medium | mitigate | `packages/devtools-ui/src/state/GuardsView.ts:122-133` `closestLineOf` over `whyNot`'s labels only; `test/state/GuardsView.test.ts:175-178` `Undisclosed` gives no line | closed |
| T-124-41 | Information Disclosure | an erased value in a grid row (plan 19) | medium | mitigate | `RawRecord.ts` `erasedText` names classes, counts and paths only; `packages/devtools/test/model/RawRecord.test.ts:40-44` | closed |
| T-124-42 | Tampering | marking writes the timeline (plan 19) | low | mitigate | `packages/devtools-ui/test/state/PointsSession.test.ts:52,70`; `test/dock/LogColumns.test.ts:122-132` timeline snapshot identical after mark, compare and clear | closed |
| T-124-43 | Information Disclosure | an erased resource id matched or shown in the diff (plan 20) | medium | mitigate | `TimelineDiff.ts:198-215` `questionKeyOf` refuses erased identity (T-124-15 tests); the card renders redacted fields only | closed |
| T-124-44 | Tampering | comparing writes the timeline (plan 20) | low | mitigate | `packages/devtools-ui/test/dock/ChangesPanel.test.ts:193-202` timeline snapshot identical after compare, both explanations and clear | closed |
| T-124-45 | Elevation of Privilege | the lens acts on a paused copy (plan 22) | high | mitigate | `test/dock/PagePause.test.ts:217` lens toggle disabled while paused, `:234` a picking lens is left and the disabled toggle does nothing; inert copy as T-124-11; zero requests by T-124-48 | closed |
| T-124-46 | Information Disclosure | remedies for a refused viewer on a real host (plan 23) | high | mitigate | `examples/effect-ui-newsroom/src/server/app.ts:79-85,108` remedies guarded by `canReadRemedies`, production names only `decisions`, `diagnostics`; `test/devtools-routes.test.ts:90,107,115-135` (204 editor; 403 auditor, reporter, reader; production not served); `examples/nextjs-newsroom/src/server/layer.ts:40-42,57`, `test/devtools-routes.test.ts:94-101` (204 hakim; 403 leila, yasmine); `examples/effect-ui-newsroom/e2e/dev/explaining.spec.ts:73-97` seven-string scan in Why not and Simulator (in plan 27's Effect UI e2e run) | closed |
| T-124-47 | Information Disclosure | a host grants remedies too widely by following the docs (plan 26) | medium | mitigate | `packages/devtools/README.md:71-91`, `packages/devtools-ui/README.md:266-287`, `packages/http/README.md:156-165`, `apps/website/src/content/docs/docs/packages/devtools-ui.md:269-270`, `http.md:293` state the permission is separate and give `allOf([hasPermission(viewer), hasPermission(verifier)])`; examples' `canReadRemedies` (`examples/effect-ui-newsroom/src/domain/devtools.ts:29-31`, `examples/nextjs-newsroom/src/domain/policies.ts:173-175`) require both. See N5 | closed |
| T-124-48 | Tampering | a paused page acts on past state on a real host (plan 28) | high | mitigate | `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:79-106` records every page request (the dock's own `/__*` reads excluded, the page's `/__decide` kept) from pause to resume while clicking the painted publish control and article, asserts `[]`; `playwright.config.ts:40-41` development project; in plan 27's Effect UI e2e run (37 passed) | closed |
| T-124-49 | Information Disclosure | time travel in a production build of an example (plan 28) | high | mitigate | `examples/effect-ui-newsroom/src/client/main.ts:85-89` layer added only under `import.meta.env.DEV`; `#timeTravel` off by default (T-124-12); `e2e/devtools.spec.ts:206-222` production dock has no Pause, Resume or page-paused text | closed |
| T-124-SC | Tampering | npm/pip/cargo installs (every plan) | high | mitigate | `git diff a3fc681ab..HEAD -- pnpm-lock.yaml pnpm-workspace.yaml package.json packages/*/package.json examples/*/package.json apps/*/package.json`: only `packages/devtools-ui/package.json`'s `#timeTravel` import map; lockfile unchanged | closed |

*Status: open, closed, open below high threshold (non-blocking).*
*Severity totals: high 26 (T-124-01, 04, 05, 06, 08, 11, 12, 20, 21, 24, 25, 26, 27, 29, 30, 32, 33, 35, 36, 37, 39, 45, 46, 48, 49, SC), medium 18, low 6.*
*Dispositions: mitigate 46 (T-124-02 and T-124-31 partial), accept 4, transfer 0.*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-124-03 | The remedies permission governs the computed recipe and its verification runs, not the policy text: every record a read viewer receives already carries the policy (`SinkRecordFields.ts`). A host that must hide policy structure redacts or restricts the read permission | phase threat model (`124-THREAT-MODEL.md` section 3) and plan 01 threat model; ADR-QD-246 | 2026-12-08 |
| AR-02 | T-124-09 | The copied text stays in the system clipboard; the user chose to copy, the text is the record they could already read, and nothing copies without a click | phase threat model and plan 15 threat model | 2026-12-08 |
| AR-03 | T-124-16 | An `After` reply with a huge duration can stall a Fixtures simulation; fixtures are the reviewer's own data and every run is interruptible by Stop | plan 02 threat model | 2026-12-08 |
| AR-04 | T-124-22 | Why-not's ranking reads the policy and trace the read permission already discloses, so gating it protects nothing | plan 05 threat model; ADR-QD-246 | 2026-12-08 |
| AR-05 | T-124-02, T-124-31 (residual) | A revoked remedies permission takes effect at the next activation or `subjectKey` change, not mid-session; what the stale grant shows is derived from a policy the read permission already discloses | phase threat model and plans 12 and 13 threat models | 2026-12-08 |

*Accepted risks do not resurface in future audit runs.*

---

## Unregistered Flags

None from `## Threat Flags`. Twenty-three SUMMARYs carry the section, each "None" or a restatement of registered threats; `124-01`, `-05`, `-19`, `-20` and `-25-SUMMARY.md` have none (their plans' registers are T-124-03, 05, SC; T-124-21, 22, SC; T-124-41, 42, SC; T-124-43, 44, SC; T-124-18, SC; all closed).

Informational, not in any Threat Flags section and covered by no T-124 row: plan 27's merge gate first ran the Next e2e through a config copy alone, and `examples/nextjs-newsroom/e2e/ssr.spec.ts` (unchanged this phase; lines 21, 94-156) hard-codes `http://127.0.0.1:3211`, so 14 requests reached the owner's tunnel, each answered 401 (`124-27-SUMMARY.md:23,217`). The SUMMARY calls them read-only GETs; the spec also holds one `POST` to the port-question endpoint `/api/ports/AttributeResolver` (line 157), a question and not a write. The re-run used untracked 3299/3298 copies that were deleted; at HEAD no `playwright.3299.config.ts` exists. Phase 123 registered this class (T-123-24, T-123-50); phase 124's register did not.

---

## Notes (non-blocking observations, no threat is open)

- N1. T-124-03: the phase model says "the ADR and the README state it". ADR-QD-246 does (`:145-149`, `:349-350`); no README or website page says the remedies permission does not hide the policy text. The plan-01 row names the ADR only. Accepted risk, medium, non-blocking.
- N2. Register discrepancies, resolved fail-closed: plan 21 rates T-124-12 `medium` where the phase model rates it `high` (and plan 28's instantiation T-124-49 is `high`); recorded here at `high`. Plan 21 files T-124-11 under Elevation of Privilege where the phase model says Tampering; the plan row's category is kept.
- N3. T-124-21: plan 05's "imports no walk identifier" held when written; plan 09 then added `childrenOf` to `WhyNot.ts` for `subPolicyAt`, which `POLICY_WALK_BUDGET` counts (2). `whyNot` itself still reads only `inspect`.
- N4. T-124-30: a mount with no `url` reads `Granted` (`Mount.ts:262-267`, `test/Preset.remedies.test.ts:138`). This is ADR-QD-246's stated rule (`:137-139`: the development-only eager mount over an in-process source has no server permission system). A headless `makeDockModel` caller can also pass `remediesGrant` itself; it already holds the policy, so this is the same disclosure AR-01 accepts.
- N5. T-124-47: `devtoolsServer`'s `remedies.policy` defaults to `hasPermission(remedies.permission)` alone (`DevtoolsServer.ts:230`), which does not require the read permission; the docs and both examples pass a policy requiring both. A viewer granted remedies without read still reads no records, so the dock has nothing to compute a remedy from.

---

## Verification Run (read-only, at HEAD 78d3fbed2)

| Check | Result |
|-------|--------|
| `node scripts/check-house-style.mjs` | exit 0, `960 file(s) clean`; includes `[policy-walk]`, `[policy-walk-self-check]` plants, `[policy-walk-table]`, `no-ambient-console`, `UNTRUSTED_DECODE_BUDGET`, `SINK_DELIVER_BUDGET` |
| `pnpm exec vitest run --maxWorkers=6 --project devtools --project http` on 20 files (`RemediesGrant`, `DockModel.remedies`, `WhyNotRun.sealed`, `WhyNotRun`, `WhyNotRemedies`, `WhyNotSession`, `WhyNot`, `Agreement`, `RawRecord.bytes`, `RawRecord`, `DiagnosticsWire`, `PortCalls`, `TraceView`, `TraceText`, `TimelineDiff`, `TimelineDiffText`, `DevtoolsServer`, `surface`, `SimulationSession.stop`, http `RemediesRoute`) | 20 files, 312 tests passed |
| `pnpm exec vitest run --maxWorkers=6 --project devtools-ui` on 18 files (`RemediesAbsent`, `Popover`, `WhyNotPanel`, `WhyNotView`, `GuardsView`, `Preset.remedies`, `InspectorViews`, `TracePanel`, `TraceLayout`, `ChangesPanel`, `ChangesSession`, `PointsSession`, `LogColumns`, dock and effect-ui `PagePause`, `TimeTravel`, `TimeTravel.canary`, `surface`) | 18 files, 215 tests passed |
| `vitest run test/devtools-routes.test.ts` in `examples/effect-ui-newsroom` and `examples/nextjs-newsroom` | 6 and 4 tests passed |
| `pnpm test:tstyche packages/devtools/test/surface.tst.ts` | 37 tests, 134 assertions passed (both passes) |
| `bash spec/scripts/verify-traceability.sh --strict`, `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` | PASS 21, FAIL 0; every Revision matches; 32 steps match `pnpm check` |
| `node scripts/surface-diff.mjs compare 124-surface-base.json 124-surface-after.json` | 42 lines, identical to `124-surface-expected.txt` |
| Lockfile and manifest diff `a3fc681ab..HEAD` | lockfile unchanged; only the `#timeTravel` import map added |
| Not run by the auditor | gate 14 (`scripts/check-package-install.mjs`), the three examples' Playwright e2e, mutation, full `pnpm check`; verified by presence of the checks above and by plan 27's recorded gate (20 steps exit 0; Effect UI e2e 37, Next 39 + 5, plain page 32) and the nine green mutation runs |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-08

## Security Audit 2026-12-08

| Metric | Count |
|---|---|
| Threats found | 50 |
| Closed | 50 |
| Open | 0 |
