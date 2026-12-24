# Milestones

## v1.17 Website — Value and Truth (Completed: 2026-12-24)

**Delivered:** a website that says in its hero which problem Qadi removes, lets a visitor run a real decision in the browser, teaches from a runnable quickstart, and is held to its facts by gates on the built site. Branch `website`; not released, and the site is not deployed.

**Phases completed:** 9 phases (129–137), 95 plans. About 750 commits (2026-12-05 → 2026-12-24); 414 files, +50,571 / −7,070 outside `.planning`.

**Key accomplishments:**
- One reader of the repository's facts (`scripts/lib/website-facts.mjs`) renders every version, package list, Node floor and count; a links gate and a claims gate read the built site in `pnpm check` (Phases 129–130).
- Docs versus npm: a "docs track main" banner on every page, a notice on what is not on npm yet, and every website example compiled against the packed tarballs (Phase 131).
- `/playground/`: the real `@qadi/core` in a worker, with presets, share links, a JSON editor, assertions, a trace diff, who can, and the compiled SQL, inside a 200,000 B gzip budget (Phases 132–133).
- The landing leads with the reader's problem; `/compare/` puts seven sourced alternatives beside Qadi, the rows Qadi loses included; a Part 11 table says what the reader still provides (Phase 134).
- One header everywhere, no overlap at any width, a joined Arabic wordmark, icons and previews on every page (Phase 135).
- Docs that teach: a runnable quickstart, the example app's walkthrough, ordered concepts and the missing guides (Phase 136).
- The devtools showcase: debugging stories told with real captures of the dock, and the product fixes they led to in devtools, its dock, the CLI and core (Phase 137).

**Quality:**
- The audit (`milestones/v1.17-MILESTONE-AUDIT.md`): 47/47 requirements, 9/9 phases, integration 6/6, flows 4/4, status `tech_debt` with no blocker. Its two half-held facts were fixed before the close (58c8b402f).
- Last full regression: 14,229 tests; browser tests Next 57, Effect UI newsroom 79, plain page 146, website 941; mutation core 96.14, devtools 92.16, devtools-ui 92.29, cli 97.74.

**Closeout:** override_closeout: every phase verification `passed` when written; phases 129–136 read stale because later phases edited files they cover, and the audit's independent check of all 47 requirements on the built site stands in for re-running them.

**Known verification overrides:** 13 newly acknowledged (see STATE.md Deferred Items): 4 test records holding 9 checks that need a person, a shipped browser or the deployed site, still open, and 9 deferred items, resolved or accepted.

**Carried forward:** the nine open checks of 132, 133, 134 and 135-UAT.md; the landing's one-line code samples are not compiled; a Firefox 360 px diagram label; `Mount.ts` and `AdvancingClock.ts` not rescored for mutation after their new tests.

---

## v1.16 Devtools Enhancement (Shipped: 2026-12-17)

**Delivered:** Qadi's devtools as a tool a team adopts in two calls, trusts in production-like builds, uses from any host (React, Effect UI, a plain page, a terminal, an agent), and that answers why not, who can, what a draft changes and what is not tested. Branch `devtools`; merged to `main` in #180, not released.

**Phases completed:** 9 phases (120–128), 272 plans, 511 tasks. 1,889 commits (2026-12-04 → 2026-12-17); 1,296 files, +203,276 / −19,698 outside `.planning`.

**Key accomplishments:**
- Data plane: records carry decision, trace and span ids and the policy's `name#hash` ref; redaction is declared once per sink and applied in `SinkEmit` before any sink (`deliverRecord`, the one delivery path); streams re-authorize by default; lost records are counted by stage, never "0"; a fetch-based `sourceFromStream`; CORS and diagnostics on guarded routes (Phase 120).
- Model: incremental pairing flat to 5,000 entries, per-frame batching, a bounded store set with `bounds`, a public `makeDockModel`, and the gate registry contract moved to `@qadi/core` and implemented by both bindings (Phase 121).
- `@qadi/devtools-ui`: the dock as one mount into an open shadow root (React renderer, chosen by a pre-registered spike), with `devtoolsServer` and the on-demand production mount behind the devtools permission (Phases 122–123).
- Explaining and policy work: why not with verified remedies, the trace waterfall and sequence view, Changes between two log points, Effect UI time travel, pins, exported `@effect/vitest` tests, a semantic diff, impact replay and a coverage overlay (Phases 124–125).
- Exploring: the permissions matrix, who-can, and a development-only sandbox (view-as and port faults through `#sandbox`, a banner on `body`) (Phase 126).
- `@qadi/cli`: `qadi tail`, `explain`, `devtools` (a loopback dock over a closed proxy) and `mcp` (seven read tools, read-only by construction, redaction and call bounds), plus caused-by joins to Effect UI Commands (Phase 127).
- Verification: keyboard journeys and axe in every tab on a 5,000-record backlog in both builds of three hosts, a pre-registered large-feed benchmark, two UI review passes, every dock word in `dockText`, website docs (Phase 128).

**Quality:**
- The audit (`milestones/v1.16-MILESTONE-AUDIT.md`): 63/63 requirements, 9/9 phases, integration 6/6, flows 4/4, Nyquist compliant, status `tech_debt` with no blocker. Its two integration warnings were fixed before close (CCR-QD-630).
- Final regression at `d9b1c5339`: every `pnpm check` step green (14,075 tests; coverage 98.7% statements), the three examples' e2e (plain page 146 three runs in a row, Effect UI newsroom 79, Next 50), mutation devtools-ui 91.27 and devtools 92.38, public surface unchanged at 1,396 exports.
- Every phase reviewed, secured (0 open threats) and verified; phases 122, 123, 124, 127 and 128 re-verified after the audit fixes.

**Closeout:** override_closeout: all nine phases verified `passed`; 8 deferred items acknowledged, each already resolved by a recorded commit.

**Known verification overrides:** 8 newly acknowledged, 2 carried forward from a prior close (see STATE.md Deferred Items).

**Carried forward:** the benchmark's F3 and F6 recorded gaps (owner approvals 5, 6); review H-IN-03 and H-IN-05; the `backlog: 0` Access and Guards journeys; the screen-reader checks accepted on automated coverage; two mutation files between 80 and 85; Effect UI gates not outlined by the lens (ADR-QD-243).

---

## v1.15 Effect UI Binding (Shipped: 2026-12-04)

**Delivered:** a first-class `@qadi/effect-ui` binding for Effect UI (`effect/ui`, `effect@4.2.0`) beside `@qadi/react`, on branch `effect-ui` (off `main` at `9c85c380`). A decision is an Effect UI query, server-rendered without its trace, re-checked by the browser at once, and never shown as an allow while it is re-checked. Not merged, not released.

**Phases completed:** 6 phases (115–119, with 119.1 inserted), 55 plans, 78 tasks. 370 commits (2026-12-02 → 2026-12-04); 345 files, +23,894 / −1,402 outside `.planning`.

**Key accomplishments:**
- The workspace develops against `effect@4.2.0`, with a `peerUi: ~4.2.0` catalog and five new `v4-api-smoke` pins; full `pnpm check` green with no fix (Phase 115, CCR-QD-508).
- Core owns the decision readers and seed records (`outcomeOf`, `currentDecision`, `DecisionOutcome<E>`, `SeededAllow`/`SeededDeny`, moved from `@qadi/react`, Breaking); a waiting seed reads as its verdict only for its own `SubjectKey`. New: `definePolicies` (`name#hash` refs), `subjectKeyOf` (SHA-256 or HMAC), `resourceKeyProjection`, `decideEach`, the `ResourceWire`/`AuthSubjectWire`/`ClientDecisionWire` codecs and the decisions envelope `answerDecisions` (Phase 116, ADR-QD-228).
- `@qadi/http`'s `decisionsRoute` serves `POST /__decide` for the session's own subject only, with `private, no-store` and `Vary: Cookie` on every status and a typed refusal for every bad body (Phase 117, ADR-QD-229).
- `@qadi/effect-ui`, built spec first with five prototypes: `QadiSubject`/`SetSubject`, the `QadiDecision` query and `decisionLayer` with a required role and batched remote evaluation, `decision`/`decisions`, readers through `outcomeOf`, headless `Can`/`Cannot`, `RecheckOnAdoption`, `readPageState` through `untrustedDecoder`, and a canary that no subject attribute or trace reaches page state (Phase 118, ADR-QD-230/231).
- The Effect UI newsroom example: server render, the subject cookie, hydration without a flash, a 200-row desk in two requests, a hidden denied action, a guarded route a forged projection cannot pass, 18 Chromium specs, and step 16 of `pnpm check` (Phase 119).
- All 21 of the audit's tech_debt rows closed: content-type check on `/__decide`, core's `thrownName` in every defect log line, the batcher keyed on the pair under `Equal`, the e2e hook compiled out of production, the example's UI contract met, and `[no-planning-id]` refuses a `D-NN` id in a test title (Phase 119.1).

**Quality:**
- The audit (`milestones/v1.15-MILESTONE-AUDIT.md`) found 38/38 requirements, 5/5 phases, integration 5/5, flows 4/4, Nyquist compliant, status `tech_debt`; Phase 119.1 then closed every row (disposition table in `119.1-11-SUMMARY.md`).
- Every phase was reviewed, secured and verified as passed when it closed; `pnpm check:pr` green on the final tree.
- Changesets: `@qadi/core` and `@qadi/react` minor (Breaking, unreleased 0.13), `@qadi/http` and `@qadi/testing` minor, `@qadi/effect-ui` new, `@qadi/devtools` patch.

**Closeout:** override_closeout. Phases 115–119 read verification `stale` only because Phase 119.1's fixes edited files their reports covered (e.g. `DecisionsWire.ts`, `DecisionBatcher.ts`, the newsroom example, `AGENTS.md`); they were not re-verified. Phase 119.1 passed. Chosen by the owner at the close.

**Known verification overrides:** 5 phases stale-but-not-re-run (115, 116, 117, 118, 119); 0 newly acknowledged artifacts, 2 carried forward from a prior close (see STATE.md Deferred Items).

**Carried forward:** the port routes (`/__ports/...`) parse a body with no content-type check (owner observation); AR-118-01, a host must place `RecheckOnAdoption`.

---

## v1.14 Arch Wave 18 (Shipped: 2026-12-02)

**Delivered:** all six candidates of the 2026-11-30 architecture review, on branch `arch-wave-18` (off `main` at `184fcf26`), four by a change and two by a recorded decision. Not merged, not released.

**Phases completed:** 6 phases (109–114), 55 plans. 295 commits; 115 files, +7,628 / −2,258 outside `.planning`.

**Key accomplishments:**
- The gates feed alone owns "what has been asked": precedence, read state and cadence. `JoinSources`, `joinSourcesOf` and `QuestionsView.Unsampled` are deleted, so a dying diagnostics collector no longer blanks the Questions tab (Phase 109, ADR-QD-222; owner-approved characterisation amendments).
- One package-private guarded store call (permit, deadline inside the attempt, probe bound equal to its deadline, closed `Shed`/`Failed`/`Ok` answer), held three times; the audit sink states only stage → write → commit, and a mismatched probe bound no longer compiles (Phase 110, ADR-QD-223).
- A leaf's judgement is stated once (`judgementOf`) and `evaluate` and `toPredicate` only translate it; `denyFor` and `LEAF_UNDETERMINED` are gone, with a 65-row golden over every leaf and outcome (Phase 111, ADR-QD-224; +4.8% geomean bench cost accepted by the owner).
- `planHydration` takes no lookup and returns `[question, seed]` values; `hydrateWith` alone opens, holds and emits (Phase 112, ADR-QD-225; opened with a RED test).
- The two seed records stay two: a probe on the unchanged source found them disagree after a reset (Phase 113, ADR-QD-226, recorded decision; SADM-02/03 superseded).
- The resource-scoped read stays where it is: three of four facts already had one home, and gathering would close an import cycle (Phase 114, ADR-QD-227, recorded rejection; SCOPE-02 superseded).

**Quality:**
- Every phase was code-reviewed to clean (113 and 114 in three iterations), secured with 0 open threats, Nyquist-validated and verified as passed.
- No touched file's mutation score fell; every mutant on an added line is killed. Coverage lost no covered line or branch.
- The audit passed: 30/30 requirements, 6/6 phases, integration 6/6, flows 2/2, no tech debt carried.
- Post-merge gate after Phase 114: build exit 0, `pnpm test` 337 files / 8,694 tests; `check:pr` exit 0. Api-surface: 949 exports.
- 4 changesets: `@qadi/devtools` minor, `@qadi/audit`, `@qadi/core` and `@qadi/react` patch.

**Closeout:** verified_closeout. The audit's own fix to a `Predicate.ts` comment made Phase 111's verification read stale; it was re-verified at `4b0218f7` and passed 4/4 (6 files, 375 tests).

**Known verification overrides:** 0 newly acknowledged, 2 carried forward from a prior close (see STATE.md Deferred Items).

**Tech debt carried:** none. See `milestones/v1.14-MILESTONE-AUDIT.md` for the items resolved during the audit and the scope-fence future work.

---

## v1.13 Audit Fixes (Shipped: 2026-11-29)

**Delivered:** fixes for all eight findings of the 2026-11-27 whole-repo audit, on branch `audit-fixes` (off `origin/main` at `d2cc3e06`), each opened by a regression test red on the phase base. Not merged, not released, not pushed.

**Phases completed:** 10 phases (100–108, with 101.1 inserted), 120 plans. 673 commits; 237 files, +21,182 / −1,690 outside `.planning`.

**Key accomplishments:**
- An effect outside `"Permit"` is Deny and a scope outside `"Any"` is Resource, read once by evaluate, toPredicate, explain and Remedies (Phase 100, ADR-QD-213).
- A Deny row that cannot get an answer applies and refuses, marked on the trace, through evaluate, toPredicate (PGlite, SQLite and Prisma agree), explain and sink wire v3. `not(...)` and composite matchers keep the mark (Phases 101 and 101.1, ADR-QD-214 and 215). Breaking.
- The decision cache and its in-flight table key on a bounded string snapshot of the question, so an object changed in place is a new question and colliding hashes stay O(1). The measured cost was accepted by the owner (Phase 102, ADR-QD-216).
- `@qadi/react` never serves a hydration seed to another subject, and children see `Rechecking` while a subject change is pending (Phases 103 and 104, ADR-QD-217 and 218).
- The audit breaker keeps a claimed probe for its own bound, and stage and commit each get their own breaker (Phases 105 and 106, ADR-QD-158 amended and ADR-QD-219).
- `decodeDecisionStream` bounds its live half through one forked collector, the same rule as the devtools feed (Phase 107, ADR-QD-220).
- Every port request key walks under one budget and refuses, typed, a host value it cannot walk: claimed lengths, lying `Set`/`Map` sizes, disagreeing `Date`s, and huge bigints measured before they are written (Phase 108, ADR-QD-221).

**Quality:**
- Every phase was code-reviewed with fix rounds and had mutation re-taken; no touched file's score fell, and 108's six files are at 100.
- Every phase was secured (0 open threats), Nyquist-validated and verified as passed. 108 passed with one override: a proxy's fabricated `ownKeys` list (AR-108-02).
- The audit is `tech_debt`: 50/50 requirements, 6/6 integration seams, 5/5 flows, no blockers.
- `check:pr` was last green at `b1a9272c` (8,056 tests).
- 15 changesets: `@qadi/core` 3 minor and 3 patch, `@qadi/audit` 1 minor and 2 patch, `@qadi/react` 4 patch, `@qadi/devtools` 4 patch. Api-surface: 945 exports.

**Closeout:** verified_closeout. At the close, the verifications of Phases 100, 101, 102, 103, 105, 106 and 107 read stale, because a later v1.13 phase edited files they cover:
- 100 by 101/101.1 (the walk);
- 102 by 108 (`PortKey.ts`, `Question.ts`);
- 103 by 104 (`SubjectAtom.ts`);
- 105 by 106 (`CircuitBreaker.ts`);
- 101, 106 and 107 by shared spec, docs and gate-14 files.

All seven were re-verified in parallel at `f45e938a` and passed: 4/4, 13/13, 5/5, 5/5, 4/4, 14/14 and 8/8. Their phase test files ran green, and gate 14 ran for 106. No truth broke. Two statements were superseded on purpose, and recorded as such: 101's "`not(...)` unchanged" (by 101.1, ADR-QD-215) and 105's two-call probe bound (by 106, ADR-QD-219).

**Known verification overrides:** 0 newly acknowledged, 2 carried forward from a prior close (see STATE.md Deferred Items). Separately: the 108 `ownKeys` verifier override (AR-108-02).

**Tech debt carried:** see `milestones/v1.13-MILESTONE-AUDIT.md` (14 items, including 106 UF-1, 107 UF-2, the 0.13 heading, and 108's accepted residuals).
## v1.12 Arch Wave 17 (Shipped: 2026-11-30)

**Delivered:** all eight candidates of the 2026-11-27 architecture review, on branch `arch-wave-17` (off `main` at `866622ef`). Not merged, not released.

**Phases completed:** 8 phases (92–99), 148 plans, 161 tasks. 592 commits; 208 files, +14,307 / −3,115 outside `.planning`.

**Key accomplishments:**
- 92: the gates join reads the feed's closed unions. `joinQuestions` takes a two-member `JoinSources` read through two exhaustive module-scope matchers, so `JoinInput` and its "failed wins" precedence go and supplied questions beside an unsampled flag cannot be written; a 96-cell golden held unchanged (`@qadi/devtools` patch; ADR-QD-205).
- 93: hydration is tested through its plan. Three closed per-side event unions (`DehydrateEvent`, `HydrateEvent`, `RecheckEvent`), each with a required reporter slot and one emitter; the planners are exported but package-private, held by `HYDRATION_SEAM_BUDGET`; `dehydrateWith` gone (`@qadi/react` patch; ADR-QD-206).
- 94: the audit files that only dodged an import cycle fold into their owners; the codec's record of the rows it made is one module-private `WeakSet` with one writer and one reader, held by `AUDIT_ROW_RECORD_BUDGET` (`@qadi/audit` patch; ADR-QD-207).
- 95: the configure prologue owns the held input and the closed guard; one pair writer states "an unchanged two-field snapshot publishes nothing"; `GatesFeed`'s failure memos are one (`@qadi/devtools` patch; ADR-QD-208).
- 96: gate-kind facts are one closed React-free `KIND_FACTS` record beside `GateKind`; `GateIdentity.wraps` is derived, never stored or compared (`@qadi/react` patch; ADR-QD-209).
- 97: the signature answer goes into the one verdict row; `SignatureAnswer` removed, and devtools' `Remedies` reads "held" only through core's row outcome (Breaking `@qadi/core` minor; `@qadi/devtools` patch; ADR-QD-210).
- 98: a pre-registered benchmark spike (verdict `lands`, read not chosen) replaced the five per-port reads with one `LEAF_READS` table read through `readLeaf`, each port's span kept; the missing-resource name is stated once per port and `MissingResourceId.relation` is optional (Breaking `@qadi/core` and `@qadi/http` minors; ADR-QD-211).
- 99: the review's small finds: pre-build snapshots stated once through `idleStore`, the hydration vocabulary in `HydrationEvent.ts`, `SIGNALS`' unread `resolved` deleted, `StoppedBox`'s copy in its `FEEDS` table, and the fixture asks narrowed to a `Pick` of what they read (Breaking `@qadi/core` minor; react and devtools patches; ADR-QD-212).

**Quality:** every phase was code-reviewed with up to three fix rounds, mutation re-taken (no touched file's score fell), secured (0 open threats) and Nyquist-validated. The audit is `passed` (47/47 requirements, 5/5 integration seams, 7/7 flows); it re-verified Phases 92, 93, 95, 96, 97 and 98, which later phases had made stale. `check:pr` was last green at `cec9e4eb`. Thirteen changesets: four Breaking minors (`@qadi/core` ×3, `@qadi/http`), each with a 0.13 upgrade-guide section, and nine patches; api-surface 943 → 946 exports.

**Known verification overrides:** none newly acknowledged. The audit-open scan was clear, with 2 items acknowledged in an earlier milestone and still suppressed.

---

## v1.11 Arch Wave 16 (Shipped: 2026-11-27)

**Delivered:** all seven candidates of the 2026-11-25 architecture review, on branch `arch-wave-16` (off `main` at `ac7578f3`). Not merged, not released.

**Phases completed:** 7 phases (85–91), 88 plans, 115 tasks. 455 commits; 221 files, +16,071 / −2,160 outside `.planning`.

**Key accomplishments:**
- 85: the dock's hydration block is a model row. A pure, package-private `hydrationView` (a closed `Pending | Unwired | Counts` union) is served as `DockModel.hydration`, the fifth derived store; `DockFrame` reads only the poll's status, so a counts-only poll commits nothing under the dock (`@qadi/devtools` patch; ADR-QD-198).
- 86: `QadiProvider`'s registry lifetime has a React-free owner. `makeRegistryOwner` builds, seeds, writes the subject and recycles through the unchanged lease (19/19 mutants killed); the provider only forwards, commit first and hold last (`@qadi/react` patch; ADR-QD-199).
- 87: one scoped run that states its stop. `makeStatedRun` owns publish-then-fork and one stop rule (a current run's non-success exit is stated with `causeMessage`) for the timeline, diagnostics and simulation feeds; `makeConfigure` is the one configure prologue, shared with the gates feed; `ForkHooks.onFailure` removed (`@qadi/devtools` and `@qadi/core` patches; ADR-QD-200).
- 88: `StoppedBox` keys itself and owns announce-once through a pure `StopLedger` and one `useReducer` per feed; no stop-path file reads a ref during render (`@qadi/devtools` patch; ADR-QD-201).
- 89: one admission step for a host's audit batch: `now`, rows and key material are each read once and refused in one order before `archiveAuditTrail`, `planRetention`, `verifiedArchiveFacts` or `planPurge` uses them (`@qadi/audit` patch; ADR-QD-202).
- 90: each port's span name and fixture live on its description and `ScopedPort` is derived from the leaf rows; `readScoped` routes off its row; a sixth port fails to compile without its facts (Breaking `@qadi/core` minor with an upgrade guide; `@qadi/http` patch; ADR-QD-203).
- 91: `@qadi/core`, `@qadi/react` and `@qadi/audit` take named barrels under a parser-based `named-barrel` rule, and five visibility-only files fold into the modules that own their concepts, each proven acyclic by madge; `surface-diff.mjs` (merge step 27) holds the public surface identical; gate 14 refuses a declaration that escapes its package (patches to core, react, audit and devtools; ADR-QD-204).

**Quality:** every phase was code-reviewed with one fix round, mutation re-taken (no touched file's score fell; drops were closed by tests, never labelled EQUIVALENT), secured (0 open threats) and Nyquist-validated. The audit is `passed` (41/41 requirements, 6/6 integration seams, 4/4 flows); it re-verified Phases 86, 87, 89 and 90, which later phases had made stale. `check:pr` was last green at `32f9c3ff` (6981 tests). Thirteen changesets: one Breaking `@qadi/core` minor and twelve patches; api-surface 942 → 943 exports.

**Known verification overrides:** none newly acknowledged. The audit-open scan was clear, with 2 items acknowledged in an earlier milestone and still suppressed. Phase 90 truth 3 carries a verifier override accepted autonomously (recorded in `90-VERIFICATION.md`).

---

## v1.10 Arch Wave 15 (Shipped: 2026-11-25)

**Delivered:** all four candidates of the 2026-11-24 architecture review, on branch `arch-wave-15` (stacked on `arch-wave-14`). Not merged, not released.

**Phases completed:** 4 phases (81–84), 45 plans. 226 commits; 91 files, +5,870 / −723 outside `.planning`.

**Key accomplishments:**
- 81: the dock model applies every input whatever a listener throws. One package-private `callAll` collects and rethrows once (one error as itself, two or more as one `AggregateError`); the sightings rail is a derived store that moves once; announced work starts whatever its listener throws (live defect, regression RED on the base; ADR-QD-194).
- 82: `QadiProvider`'s registry has one owner for its lifetime. A headless, mutation-gated `RegistryLease` (28/28) recycles it in place a macrotask after the last cleanup, so a provider hidden in `<Activity>` and shown again never reaches a disposed registry; seeds are not re-applied (live defect, RED on the base; `@qadi/react` patch; ADR-QD-195).
- 83: the diagnostics feed holds its reading only in its snapshot, folded by a pure per-field `foldReading`; the package-private store is gone, `runDiagnostics` takes a one-member sink, and the never-sampled `Diagnostics.questions` is removed (Breaking `@qadi/devtools` minor; ADR-QD-196).
- 84: `useConfigured` takes a value with its own `configure` (three adapters deleted, four refusals pinned); `LensSession` publishes through `ExternalStore.set`; `useLens` reads each fact once; one `useStopNotice` ledger per feed; `useTimeline`'s inputs memo recorded as a rejection (`@qadi/devtools` patch; ADR-QD-197).

**Quality:** each phase was code-reviewed in three iterations, mutation re-taken, secured (0 open threats; 2 low accepted in Phase 83) and Nyquist-validated. The audit is `passed` (27/27 requirements, 4/4 integration seams, 4/4 flows); it re-verified Phases 81 and 83, which later phases had made stale. `check:pr` was last green at `ce02fbc7` (6638 tests). Four changesets: one Breaking `@qadi/devtools` minor and three patches (`@qadi/devtools` ×2, `@qadi/react`); api-surface 942 exports throughout.

**Known verification overrides:** none. The audit-open scan was clear, with 2 items acknowledged in an earlier milestone and still suppressed.

---

## v1.9 Arch Wave 14 (Shipped: 2026-11-24)

**Delivered:** all four candidates of the 2026-11-23 architecture review, on branch `arch-wave-14`. Not merged, not released.

**Phases completed:** 4 phases (77–80), 48 plans. 285 commits; 98 files, +9,623 / −1,278 outside `.planning`.

**Key accomplishments:**
- 77: an audit row is a value only its codec makes. `AuditEntry` is a module-local nominal class exported as a type, the row decodes envelope-first, and `archiveAuditTrail` refuses a row the codec did not make, so an archive the package writes is one its own reader reads back (Breaking; ADR-QD-190).
- 78: `TimelineStore` owns its capacity through `resize`; `TimelineFeed`'s forwarder, mirror store and abandoned subscription are deleted (Breaking; ADR-QD-191).
- 79: every feed and the dock model are built bare and take inputs only through `configure`, under one per-field identity rule; one package-private hook does "scope, then configure", and the dock's input type is stated once (Breaking; ADR-QD-192).
- 80: the highlight lens is a headless `LensSession`, the dock model's tenth store, under the mutation gate (52/52); `useLens` is only the document adapter; `QadiContextValue` drops the unread `instrument` (Breaking `@qadi/react` minor; ADR-QD-193).

**Quality:** each phase was code-reviewed in three iterations, mutation re-closed, secured (0 open threats) and Nyquist-validated. The audit is `passed` (28/28 requirements, 9/9 integration points, 4/4 flows); it re-verified Phases 78 and 79, which later phases had made stale. `check:pr` was last green at `2eff29ae` (6550 tests). Five changesets: four Breaking minors (`@qadi/audit`, `@qadi/devtools` ×2, `@qadi/react`) and one `@qadi/devtools` patch, with 0.13 upgrade-guide sections.

**Known verification overrides:** none. The audit-open scan was clear, with 2 items acknowledged in an earlier milestone and still suppressed.

---

## v1.8 Arch Wave 13 (Shipped: 2026-11-23)

**Delivered:** all eight candidates of the 2026-11-22 architecture review, on branch `arch-wave-13`. Not merged, not released.

**Phases completed:** 8 phases (69–76), 63 plans. 630 commits; 198 files, +17,915 / −2,874 outside `.planning`.

**Key accomplishments:**
- 69: one total thrown-value-to-message rule exported by `@qadi/core` (`thrownMessage`, `causeMessage`). Every "never throws" copy uses it, closing the four throw-throughs in `JsonHazard`, `PortKey`, `PortDerivation` and `PortWireEncode` (ADR-QD-182).
- 70: hydration's drop events come from its reason-keyed buckets on both sides, so a bucket no event reports no longer compiles (ADR-QD-183).
- 71: every developer-signal reporter is resolved through one table (where it runs, how often, what it is named), and the `onGateIdCollision` naming drift is fixed (ADR-QD-184).
- 72: the dock model's three computed stores are derived stores built by `makeDerivedStore` (ADR-QD-185).
- 73: gate registration is one pure, id-keyed `reconcile`; `useGate` lost its state-diff effect and the parallel-array contract (ADR-QD-186).
- 74: the simulation session's policy choice is a pure seeded choice beside `HeldChoice`, and the session keeps only runs (ADR-QD-187).
- 75: the evaluate family's spans are declared once. A failed span carries its question, and the outcome has one key, `qadi.outcome` (Breaking; ADR-QD-188).
- 76: whether a fixture row meets a signature or acted leaf is core's answer (`signatureAnswerFromSignatures`, `actedAnswerFromEvents`). Remedies asks core, a refused value fails typed wherever it is read, and three unused classes are removed (Breaking; ADR-QD-189).

**Quality:** each phase was code-reviewed in three iterations, mutation re-closed, secured (0 open threats) and Nyquist-validated. The audit is `passed` (47/47 requirements, 14/14 integration points, 4/4 flows). `check:pr` was last green at `5640572d`.

**Known verification overrides:** none. The audit-open scan was clear, with 2 items acknowledged in an earlier milestone and still suppressed.

---

## v1.7 Arch Wave 12 (Shipped: 2026-11-22)

**Phases completed:** 8 phases, 60 plans, 30 tasks

**Key accomplishments:**
- `makeExternalStore`'s `notify` now calls every listener of the live set and then rethrows what they threw, decided by count (none, the thrown value itself, or one `AggregateError` of all), with each part of that contract shown pinned by a one-edit variant.
- Every listener text in `@qadi/devtools` now says a throwing listener no longer silences the others and what still happens to the publishing call, and one `@qadi/devtools` patch changeset records the change.
- ADR-QD-177, BEH-QD-656, INV-QD-373, the amended BEH-QD-638 rule, the ADR-QD-173 amendment and the CCR-QD-455 register row state the every-listener-is-called contract the code holds since plan 02, with the begin-to-fork window left as out of scope.
- The Stryker close run, the 24-check close scan and a hand review of the phase's diff show the seam, the texts and the records say what the code holds and nothing else, with no touched file's mutation score lower than at the base.
- The mutation base of the three admission files is recorded before any test of the phase exists, and both halves of ARCH-112 (the private constructor and nominal brand refusals, and the single read of the question's resource and action, E7 to E9) are seen failing on the base for the one reason each names.
- `Admitted` has a private constructor and a declared private `nominal` member, and `admit` is its static method exported detached as `admit`, so neither a constructor call nor a same-shape object literal compiles outside `admit` while both call sites stay as they were.
- `Admitted.admit` builds one `MatcherContext` after the depth check and passes it to `SUPPLIED[rowSource](context)`, which stores the same object as the matcher context, so the question's resource and action are each read once and the `"asked"` flags cannot disagree with what the matchers see.
- The committed `packages/core/src` (head `6843e25e54d4bee5d1af1c5e2ba94cd88d95b3af`) is no slower than the phase base on any of the 35 `Evaluate.bench.ts` workloads, beyond its band: Phase 59's harness, 3 + 3 interleaved, gate pass.
- The phase is closed on one tree: the Stryker close run shows no file's score fell (`Admission.ts` rose from 18/18 to 20/20), the 30-check close scan is green over `phase_base..HEAD`, and `pnpm check:pr` ran once and alone on that tree; ADMT-01 to ADMT-04 are ticked and WX-01 to WX-07 stay Pending.
- The ignore projection's reading of an undeclared accessor is pinned by eight cases that fail on the phase base for the reason each names, behind a mutation base of the three untrusted-decode files recorded before any test of the phase existed.
- The `ignore` projection takes `Object.keys`, keeps the keys `keysOf` names and reads each kept value once into an `Object.fromEntries` copy, so an undeclared accessor is never invoked and the eight RED cases from 66-01 are green.
- The committed `ignore` projection against the phase base on six decode workloads, 3 + 3 interleaved: no workload slower, geometric mean -2.13%, gate pass, measured on a loaded host and under a harness shown able to fail.
- ADR-QD-170 amended (D-19 scoped, D-09 closed), INV-QD-377 and BEH-QD-666 added under reserved ids, the register shown red then green, and one `@qadi/core` patch changeset.
- The Stryker close shows no touched file's score fell and no survivor on a line the phase wrote, the 12-check close scan and a single `pnpm check:pr` are green on one tree, and DECL-01 to DECL-04 are ticked.
- The Stryker base of DecisionCache, Lifecycle and SharedComputation is recorded on the phase base by a line-mapping, multiset scorer, and the I5 race test now sweeps each budget until it has seen both orderings, with a cap of 512 that fails loudly and a margin of 3.
- The arm table beat the Match form on the fixed gate: Match slowed both miss workloads by 7.2% and 7.7%, the table passed with a geometric mean of -4.15% and no workload slower, so 67-04 applies the table.
- DecisionCache's eviction loop and its `Option.isSome` guard, whose mutant could not be killed, became `Chunk.splitAt` plus `HashMap.removeMany`, with every test unedited and the split's count shown to fail a test when its `-` becomes `+`.
- `SharedComputation.run` now joins its one synchronous claim step to a row-typed arm table with `Effect.flatMap`; the owner's former 70 lines are the local function `answerOwned`, and all ten hand-applied tag mutants fail tests.
- The final committed source (`Chunk.splitAt` and `HashMap.removeMany` eviction, claim dispatched through the arm table) was measured once, 3 + 3 interleaved, against `phase_base` and passes the fixed gate: no workload slower, geometric mean of the five deltas -2.51%.
- INV-QD-379 for the bound and the FIFO order of the split eviction, BEH-QD-166's reasons rewritten for it, and CCR-QD-458 recording the arm-table dispatch choice, all under reserved ids and traced.
- The Stryker close of the three single-flight files is 38/38, 42/42 and 71/71 with nothing open, both named survivors are gone, and the close scan and `pnpm check:pr` are green on one tree.
- OI-18 fixed (spec-revise kept its first argument only when `--date` was given), OI-24 fixed forward with one shared A/B bench harness that alternates the arm order by round, and the phase's mutation scorer, compiler comparison and staleness check committed, each shown failing on planted defects.
- Fourteen tests added on the unchanged tree: TF26, TF27, TF29 and E11 to E13 fail for the reason named, and the other eight each fail under a plant of the source they read.
- CCR-QD-459 written after every document it cites was bumped (11 at their current Revision, README 1.273), the phase's one `@qadi/devtools` patch changeset, and Phase 61's two settled items confirmed in a new archive file with re-runnable evidence; `verify-traceability.sh --strict` is green again at 21 passes.
- Phases 66 and 67 re-verified against the tree Phase 68 leaves, `pnpm check:pr` green once on it, HYGN-01 to HYGN-07 ticked, and OI-01 to OI-29 each mapped to the commit that fixed it or the CCR-QD-459 line that records it.
- All five Phase 68 defects (odd bench rounds, a failing gate that exits 0, staleness blind spots, a type-blind comparison, an unbounded TypeScript parse) are recorded failing on 0e3f3438, with the base parity answers pinned for the gate fix.
- `analyze.mjs` now exits 1 on a failed gate and 2 on any input it cannot analyze, `pnpm check` runs its end-to-end self-test as tabled step 26, and `ab.sh` refuses an odd round count.
- `68.1-stale.mjs` sees renames, deletions and dotfile paths, `68.1-compare.mjs` compares TypeScript tokens with their types, and every verdict Phase 68 recorded with its comparison held when re-run under both.
- Gate 14's probe guard now runs its TypeScript parse in `scripts/lib/probe-guard-parse.mjs` under `execFileSync(…, { timeout: CHILD_TIMEOUT_MS })`, so a TypeScript server that stops answering fails the gate at the bound every other child has, and every answer the guard gives is byte-identical to before.

---

## v1.6 Arch Wave 11 (Phases 53-61) (Completed: 2026-11-19; not released)

**Phases completed:** 9 phases, 83 plans
**Closeout:** verified_closeout. All 9 phases `passed`, Nyquist-compliant and secured; every code review converged
within three iterations. The three human checkpoints (59 benchmark gate, 60, 61) were all decided "pursue". Milestone
audit: `tech_debt`, accepted by the user (49/49 requirements, 9/9 phases, 5/5 integration seams, 4/4 flows, Nyquist
9/9 after correcting three stale `nyquist_compliant` seeds). Archived as `milestones/v1.6-MILESTONE-AUDIT.md`.
**Known verification overrides:** 0 (2 items acknowledged at an earlier close still suppressed).
**Git range:** `44510112` (v1.5 merged as #162) → this archive commit on `arch-wave-11` (436 commits before the
archive, 2026-11-18 → 2026-11-19); 190 files changed outside `.planning`, +12,895 / −3,178.
**Merge gate:** `pnpm check:pr` exit 0 at the end of every phase and after every review round; each phase's scoped
Stryker compare held (no touched file's score fell).
**Records:** ARCH-100..108, ADR-QD-166..174, CCR-QD-444..452.
**Release:** none. The branch is not merged and nothing was published. Changesets are pending, unconsumed:
`@qadi/core` minor (**Breaking**: Phases 57, 58, 61) and patch (53, 54), `@qadi/devtools` minor (**Breaking**:
Phases 55, 56, 58, 60), `@qadi/http` minor (**Breaking**: Phase 58), `@qadi/react` minor (**Breaking**: Phase 56),
`@qadi/audit` patch (Phase 57).

**Key accomplishments:**
- **ARCH-100 (Phase 53):** one package-private `Operand.ts` owns the own-property read, closing the predicate
  reference interpreter's fail-open (a row `evaluate` denies was allowed through `row[p.column]`) (ADR-QD-166).
- **ARCH-101 (Phase 54):** `LeafNeeds` turns every leaf's answer into a verdict, finishing ADR-QD-163 (ADR-QD-167).
- **ARCH-102/103 (Phases 55, 56):** a port card is a model row keyed by one `PortName`; the gate-registry watch is
  the dock model's third scoped feed (ADR-QD-168, 169).
- **ARCH-104/105 (Phases 57, 58):** `untrustedDecoder` takes a required unknown-key policy, and a stored record is
  its envelope in memory too, one `StoredRecord` (ADR-QD-170, 171).
- **ARCH-106 (Phase 59):** admission produces the one walk environment both interpreters read, typed by its row
  source; the benchmark gate passed (0 of 35 workloads slower beyond their band) (ADR-QD-172).
- **ARCH-107/108 (Phases 60, 61):** devtools' headless interface is its three feeds; a `DecisionCache` is asked
  only the question and core's layer runs the matching walk (ADR-QD-173, 174).

---

## v1.5 Arch Wave 10 (Phases 43-52) (Completed: 2026-11-16; not released)

**Phases completed:** 10 phases, 71 plans
**Closeout:** verified_closeout. All 10 phases `passed`. Phases 43, 44, 45, 46 and 48 were re-verified at the
final head on 2026-11-16, because later phases (and the audit's own fixes) edited files their reports covered;
each goal still held. Milestone audit: `tech_debt`, accepted by the user (52/52 requirements, 10/10 phases, 6/6
integration seams, 3/3 flows, Nyquist 10/10). Archived as `milestones/v1.5-MILESTONE-AUDIT.md`.
**Known verification overrides:** 0 (2 items acknowledged at an earlier close still suppressed).
**Git range:** `dfac377c` → this archive commit on `arch-wave-10` (510 commits before the archive, 2026-11-15 →
2026-11-16); 198 files changed outside `.planning`, +14,406 / −1,559.
**Merge gate:** `pnpm check:pr` exit 0 at the end of every phase; full `pnpm check` (with mutation) exit 0 at the
final head, every Stryker run above the break threshold of 80.
**Records:** ARCH-90..99, ADR-QD-156..165, CCR-QD-434..443.
**Release:** none. The branch is not merged and nothing was published. Changesets are pending, unconsumed:
`@qadi/core` minor (**Breaking**: Phase 43's handover options) and patch, `@qadi/audit` minor (**Breaking**:
Phases 45, 48) and patch, `@qadi/react` minor (**Breaking**: Phases 44, 49), `@qadi/devtools` minor
(**Breaking**: Phase 49) and patch, `@qadi/promise` minor (**Breaking**: Phase 43), `@qadi/predicate-sql` and
`@qadi/predicate-prisma` patch.

**Key accomplishments:**
- **ARCH-90 (Phase 43):** one package-private `Handover.ts` owns ask → discharge → release behind every
  enforcement entry point; `guard` and `filter*` refuse a caller's second `resource` at the type level
  (ADR-QD-156).
- **ARCH-91 (Phase 44):** the hydration seed's fields are stated once, derived from core's wire form, so a field
  the wire gains reaches the seed with no edit in `@qadi/react` (ADR-QD-157).
- **ARCH-92 (Phase 45):** the audit circuit breaker is one pure `step(state, event, now)`; a `NaN`, zero or
  negative threshold, cooldown or store-call timeout is refused at construction with `InvalidAuditSinkOption`
  (ADR-QD-158).
- **ARCH-93 (Phase 46):** `sinkEmitter` contains and reports a failing or dying sink with exactly one warning
  naming it (ADR-QD-159).
- **ARCH-94/95 (Phases 47, 48):** port defaultedness is a mark carried through every wrapper, not a display
  name; audit reports core's `SinkRecordNotEncodable` and derives "lost" from durability (ADR-QD-160, 161).
- **ARCH-96..99 (Phases 49-52):** one gate-state vocabulary in core and gates as the dock model's eighth store;
  what a leaf needs from the request stated once (benchmarked within noise); policy tag arity stated once; core's
  `compilePredicate` owns the compile shell for both SQL dialects (ADR-QD-162..165).

---

## v1.4 Arch Wave 9 (Phases 37-42) (Completed: 2026-11-14; not released)

**Phases completed:** 6 phases, 38 plans
**Closeout:** verified_closeout. All 6 phases `passed`. Phases 38, 39 and 40 were re-verified at the final
head on 2026-11-14, because later phases edited files their reports covered; each goal still held. Milestone
audit: `passed` (41/41 requirements, 6/6 phases, 7/7 integration seams, 5/5 flows, Nyquist 5/6 with Phase 40
partial on recorded plan-verify defects), minor tech debt recorded. Archived as `milestones/v1.4-MILESTONE-AUDIT.md`.
**Known verification overrides:** 0.
**Git range:** `637c0601` → this archive commit on `arch-wave-9` (228 commits before the archive, 2026-11-13 →
2026-11-14); 95 files changed outside `.planning`, +6,124 / −1,115.
**Merge gate:** `pnpm check:pr` exit 0 at the end of every phase and at the final head; `pnpm example` 30/30.
Mutation is run per touched file under WX-05 and never re-baselined. The final milestone re-check has all 15
touched files at their latest recorded score.
**Records:** ARCH-84..89, ADR-QD-150..155, CCR-QD-428..433.
**Release:** none. The branch is not merged and nothing was published. Changesets are pending, unconsumed:
`@qadi/core` minor, `@qadi/devtools` **Breaking** (Phase 40) and patch, `@qadi/audit` patch, `@qadi/react` patch.

**Key accomplishments:**
- **ARCH-84 (Phase 37):** one package-private devtools module, `SupersedingRun.ts`, owns the scoped-run
  protocol (generation, close, finalizer order, stop, land only while current). The timeline feed,
  simulation session and diagnostics feed had each restated it by hand (ADR-QD-150).
- **ARCH-85 (Phase 38):** the sink wire version is stated once (`WIRE_VERSION`). The schema literals, the
  encoder, the decoder's check, `WIRE_VERSIONS` and `WireVersion` derive from it (ADR-QD-151).
- **ARCH-86 (Phase 39):** each hydration drop reason is stated once, in core's `HYDRATION_DROP_TABLE`, with
  its kind. The unions, the value list, the meanings and react's payload and entry groups derive from it
  (ADR-QD-152).
- **ARCH-87 (Phase 40):** core owns describing a decode refusal (`describeDecodeRefusal`, tag-only
  annotations, one `UntrustedValueRefusal` → `DecodeRefusal` mapping). Devtools passes the refusal through,
  which is **Breaking**: `MalformedReason` is removed. Audit decodes a row's record once
  (`decodeSinkRecordWithJson`) (ADR-QD-153).
- **ARCH-88 (Phase 41):** one guarded value-to-text function and one label rule in core (`valueText`,
  `valueLabel`). They are read by `explain` and by devtools' Remedies, Filters and SimulationForm. A bigint
  or circular value no longer throws (ADR-QD-154; user choice: one primitive in core).
- **ARCH-89 (Phase 42):** a seeded question builds its own computing atom in react's package-private
  `SeededQuestion.ts`. The callback-that-takes-a-callback is gone and the fakes are replaced by real-runtime
  tests (ADR-QD-155; user choice: option 1b).

---

## v1.3 Arch Wave 8 (Phases 30-36) (Completed: 2026-11-13; not released)

**Phases completed:** 7 phases, 54 plans, 56 tasks
**Closeout:** verified_closeout. All 7 phases `passed`. Phases 30–35 were re-verified at HEAD on
2026-11-13 because later phases edited files their reports covered; every moved file was an expected
change. Milestone audit: `tech_debt` (45/45 requirements, 7/7 phases, 7/7 integration seams, 4/4
flows, Nyquist 7/7), with the debt accepted by the user. Archived as `milestones/v1.3-MILESTONE-AUDIT.md`.
**Known verification overrides:** 1. DEBT-02 is met by deleting the stale `Sources.ts` token rather
than naming `model/Source.ts` (user decision D-17, recorded in CCR-QD-427).
**Git range:** `aab87576` → this archive commit on `arch-wave-8` (333 commits, 2026-11-12 → 2026-11-13);
220 files changed outside `.planning`, +12,836 / −1,914.
**Merge gate:** `pnpm check:pr` exit 0 at the end of every phase (Playwright e2e 30 passed); mutation
runs per touched file under WX-05, never re-baselined.
**Records:** ARCH-78..83, ADR-QD-143..149 (144, 145 and 147 unused), CCR-QD-421..427.
**Release:** none. The branch is not merged and nothing was published.

**Key accomplishments:**
- **ARCH-78 (Phase 30):** `untrustedDecoder` is the one way to strict-decode untrusted JSON (parse,
  depth guard, optional `prepare`, strict decode, closed `NotJson | TooDeep | Malformed`). The nine
  seams keep only their refusal mapping, and `PolicyFromJson`'s unguarded `RangeError` is gone
  (ADR-QD-143).
- **ARCH-79/80 (Phases 31–32):** `SharedComputation` owns staleness through a closed claim `standing`,
  so `DecisionCache` drops its generation counter. `EvaluateOptions` and `EvaluationServices` are
  each declared once, and `LifecycleOptions` is deleted.
- **ARCH-81 (Phase 33):** one sealed builder, `evaluationEnvironment`, with a closed
  `EvaluationShadowing` and one `EvaluationClock`, serves `@qadi/testing` and devtools' Simulation
  (ADR-QD-146).
- **ARCH-82 (Phase 34):** diagnostics is the dock model's seventh store, polled in the model's scope
  with a closed `DiagnosticsStatus`, and the dock merges nothing.
- **ARCH-83 (Phase 35):** the atom set owns an edge-triggered, deferred, once-per-episode eviction
  sweep, so `maxTrackedQuestions` holds on a bare registry; the provider forks nothing (ADR-QD-148).
- **Carried debt (Phase 36):** two live defects fixed. A server seed is now held by its question
  behind a registry's `SeedGrant` (ADR-QD-149), and a dying timeline feed reads as Stopped with a
  restart. The v1.2 spec debt and every open info finding were closed, resolved or refuted with
  evidence (CCR-QD-427).

---

## v1.2 Arch Wave 7 (Phases 21-29) (Completed: 2026-11-12; not released)

**Phases completed:** 9 phases, 38 plans, 75 tasks
**Closeout:** override_closeout. All 9 phases `passed`. Phases 21–23 were re-verified at HEAD on
2026-11-12 because later phases edited files their reports covered. Milestone audit: `tech_debt`
(44/44 requirements, 9/9 phases, 5/5 integration seams, 5/5 flows, Nyquist 9/9), with the debt
accepted by the user. Archived as `milestones/v1.2-MILESTONE-AUDIT.md`.
**Known verification overrides:** 2 newly acknowledged, 0 carried forward. Both are pre-existing Phase 24
deferred spec items: the duplicate BEH-QD-219..221 blocks in `spec/behaviors/29-devtools-simulator.md`,
and `spec/traceability.md` behaviour 29 naming `model/Sources.ts`, which should be `Source.ts`.
**Git range:** `965ff14c` → `250dbca0` on `arch-wave-7` (272 commits, 2026-11-11 → 2026-11-12);
170 files changed outside `.planning`, +9,900 / −3,457.
**Merge gate:** `pnpm check:pr` exit 0 at the end of every phase (16 of 17 steps; mutation runs
per touched file under WX-05, never re-baselined).
**Records:** ARCH-69..77, ADR-QD-133..140 (136, 138, 139 and 141 unused), CCR-QD-411..419.
**Release:** none. The branch is not merged and nothing was published.

**Key accomplishments:**
- **ARCH-69/70 (Phases 21–22):** each port's request key is derived from its wire question, and the
  request every policy leaf asks is stated once on its description (`asks`). One `readScoped`, with
  a single span, serves the three resource-scoped ports, and `requireScopedResourceId` is gone
  (ADR-QD-133, ADR-QD-134).
- **ARCH-71 (Phase 23):** each sink record's fields are one `Schema.Struct`. Records, v2 wire structs,
  `project` and `rebuild` derive from it with byte-identical wire, and an emitted record equals its
  own round trip (ADR-QD-135).
- **ARCH-72/73/74 (Phases 24–26):** `prepareSource` owns the simulation source rule. The Simulator is
  a scoped session that owns its runs through a `FiberHandle`, and takes `{ session }` only. The
  dock is one headless `makeDockModel` over six stores (ADR-QD-137, ADR-QD-047 amended).
- **ARCH-75 (Phase 27):** `guardRoute` is deleted, so `addGuardedRoute` is the one bare guarded route
  constructor. The `/__permissions` routes moved to `PermissionRegistryRoute.ts`, with no export,
  path, status or log line changed.
- **ARCH-76 (Phase 28):** `GateWriter.ts` is a React-free leaf with a pure `reconcile`, the hooks moved
  into `useGate.ts`, and the test-only `useGateRegistration` is deleted (ADR-QD-140).
- **ARCH-77 (Phase 29):** three facts are each stated once now:
  - the port name and span live in the `PortName.ts` leaf, and `span` is `PortSpanOf<N>`;
  - hydration's withheld fields are `ALLOW_WITHHELD`/`DENY_WITHHELD`;
  - devtools' failure sentence is `FAILURE_IS_NOT_A_DENIAL`.

---

## v1.0 Arch Wave 5 (Shipped: 2026-11-09)

**Phases completed:** 9 phases, 33 plans, 40 tasks
**Closeout:** verified_closeout. All 9 phases `passed` against the final tree; phases 01, 02, 04
and 07 were re-verified at close because later phases had edited files their reports covered.
Open-artifact audit clean. 45/45 requirements checked off.
**Git range:** `8960dae` → `fb45b26` on `arch-wave-5` (240 commits, 2026-11-08 → 2026-11-09);
134 files changed outside `.planning`, +7,660 / −1,815.
**Merge gate:** full `pnpm check` green on Node 22.12.0 (CI run 42676403473 at 127d6fa).
**Records:** ARCH-46..54, ADR-QD-108..116 (112, 113, 115 unused), CCR-QD-385..393.

**Key accomplishments:**
- **ARCH-46:** every `@qadi/http` request path enforces and logs through one package-private
  module (`AuthorizeRequest.ts`), and unguarded port routes now log `SubjectExtractionFailed`.
  That log was missing before (the ENF-03 bug).
- **ARCH-47:** a port's span projection is stated once on its description (`pose`/`disclose`), and
  every local and served read runs through one `readPort` body, so local and served spans of
  one request are equal.
- **ARCH-48:** the audit archive's order, claim and sequence break live in one pure
  `archiveFacts` function shared by writer and reader; the writer refuses sequence numbers the
  reader cannot decode (`SequenceNumberInvalid`, `@qadi/audit` minor).
- **ARCH-49/50/51/52:** single owners for gate instrumentation (`useGates` over a writer resolved
  once), decision-log HTTP encoding and refusal (`DecisionLogHttp.ts`), both directions of
  hydration (`dehydrateWith`), and the remote-port route address (`PortRouteAddress.ts`).
- **ARCH-53:** port serving tables are derived from a serving facet on each port description
  (ADR-QD-114 amends ADR-QD-094); `tabulatePorts` is one body; `mapPorts` removed (**Breaking**,
  shipped in 0.10.0).
- **ARCH-54:** `SinkEmit` owns every sink record projection, and the JSON refusal vocabulary moved to
  the public leaf `JsonRefusal.ts`, so the port wire no longer depends on the sink wire.

**Known verification overrides:** 0 newly acknowledged, 0 carried forward.

**Carried forward:** Node 26 CI leg times out in mutation (60-minute limit); ~~devtools replay
fail-open on four ports' `none` answers needs a decision~~ (closed in v1.1 by ADR-QD-129 /
CCR-QD-407; corrected 2026-11-12); open warning/info review findings
(see PROJECT.md "Known Issues").

---
