# Phase 126: Exploring - Threat Model

**Written:** 2026-12-09, before planning, as the roadmap's note requires. Three features this phase adds are dangerous
by nature:
- who-can and why-not are enumeration oracles;
- view-as is an impersonation feature;
- fault injection is an outage feature.

None of them may wrap the host's live layer, and view-as must honour the subject-key rule (INV-QD-463).

**Scope:**
- the permissions matrix;
- who-can and its grant route;
- the subject directory;
- port faults;
- the sandbox (the page decided by the dock), its holds, its lane and its banner;
- view-as;
- the completed seal.

**ASVS level:** 1 · **Blocks on:** high (`.planning/config.json`)

**How the rows close:**
- Each plan's `<threat_model>` cites the rows it mitigates.
- `126-SECURITY.md` closes each row with a test, a file:line or an accepted-risk entry.
- Decision ids (D-NN) are `126-CONTEXT.md`'s.
- Every row marked mitigate names a negative assertion, the way 125's review asked for (review class 26).
- Every new gate check is seen failing once before it is trusted (review class 29).

## 1. Assets

| Asset | Why it matters |
| ----- | -------------- |
| The host's subject directory | Real subjects with their grants. Listing them, or deciding over them, answers "who exists and who has access" |
| Who-can answers | "alice, bob and carol may delete doc-1" is the output of an enumeration oracle |
| Matrix cells over real subjects | A matrix with directory rows is who-can in another shape |
| The host's live ports and stores | Real attribute, relationship and history data. A read as subject X is a read of X's data |
| The host's sink, cache, metrics, spans and logs | The audit trail and the observability a deployment relies on. A fabricated row, count or span attributes an act to a subject who never acted |
| The host's evaluating layer, atom set, subject and decision route | What real users' guards and requests are decided by. A fault or a subject swap here is a real outage or a real impersonation |
| Server-seeded decisions (hydration) | Allows computed for the real user. Read for another subject, they show access that subject does not have |
| The page's guards, as the developer sees them | A sandboxed page that looks live leads a developer to ship the wrong policy |
| Grants (remedies, who-can) | Server answers that gate recipes and oracles. A stale grant held on the client outlives a revocation |

## 2. Trust boundaries

| Boundary | What crosses |
| -------- | ------------ |
| server → dock (grant probe) | an exact 204, or anything else, for `remedies` and `whoCan` |
| host → dock (`subjects`, `ports` mount options) | real subjects, and the live port layer. Host code, trusted as mount options are; what it returns is bounded by the dock |
| dock → host ports (`Live` matrix or who-can only) | real port calls, chosen per run, cost stated first |
| dock → sealed environment → core `evaluate` | candidates, fixtures, snapshots, faults, holds |
| sealed environment → host services | nothing (D-01): no sink, cache, metric, span or log line |
| dock (development module) → binding seam (`#sandbox`) | an override: subject, sealed layer, holds. Present only under `development` |
| sandbox → host subject, decision route, storage | nothing (D-16, D-20) |
| build condition → bundle | which of the live or off modules ships |

## 3. Threat register

| ID | Category | Threat | Severity | Disposition | Mitigation the plans must carry |
| -- | -------- | ------ | -------- | ----------- | ------------------------------- |
| T-126-01 | Information disclosure | **Who-can as an enumeration oracle.** A viewer with only the read permission, or anonymous, learns which real subjects may do what | high | mitigate | (1) Own permission: `devtoolsServer({ whoCan })`, a guarded `GET` answering an exact 204, default policy `allOf([read, whoCan])`, mounted in production only when `allowInProduction` names it (D-09). (2) Not granted means absent: no view, no text, the runner and the directory never called (D-09, INV-QD-498). Tests: a server test that read alone gives 403 and who-can alone gives 403; a model test that neither function is called; a DOM absence test for a refused viewer |
| T-126-02 | Information disclosure | **A server route computes who-can**, or lists subjects, and becomes a credentialed enumeration endpoint that 127's MCP inherits | high | mitigate | No such route exists: the grant route answers 204 with no body, and the answer is computed in the dock over candidates the dock holds (D-09). A test lists every route the preset and `devtoolsRoutes` mount and finds none that takes a subject, policy or resource and answers subjects |
| T-126-03 | Information disclosure | **The matrix as a side door to who-can.** A reader without the who-can grant puts directory subjects in matrix rows | high | mitigate | Directory candidates exist only under the who-can grant, in the matrix and in view-as as well (D-02, D-23, INV-QD-498). Without it, the matrix rows are declared roles and typed subjects, which reveal only the catalogue and what the viewer typed. A model test runs the matrix without the grant and finds `subjects.list` never called |
| T-126-04 | Information disclosure | **A stale grant.** Results computed under a grant stay on screen after a revocation, a poll restart or a server change (review WR-02, WR-11) | medium | mitigate | One grant concept (D-10). Each result records its grants in `measuredUnder`, and a withdrawal or target change clears it before the model hears the new input (INV-QD-504). Tests: withdraw the grant with a held who-can result and a directory-row matrix; both are gone in the same model update. Residual accepted (as T-124-02): a revocation takes effect at the next poll |
| T-126-05 | Information disclosure | **The directory is read for viewers who never asked**, or read unbounded | medium | mitigate | Read lazily, only under the grant and on the viewer's request. `limit = CANDIDATE_BOUND + 1`; entries past it are dropped and counted. A failure is `DirectoryFailed`, never an empty list (D-03). Tests: no read at mount; a directory returning ten thousand subjects yields the bound and "at least" wording |
| T-126-06 | Information disclosure | **Live reads of other subjects' data.** A `Live` matrix or who-can over directory subjects reads X's attributes and relationships from real stores | medium | mitigate (accepted under the grant) | `Live` is chosen per run, never remembered, offered only when the host gave `ports`, and its cost and reach are stated before the run in words that name the real data (D-06). Directory subjects require the who-can grant, so the host's who-can permission is the boundary. Accepted: a granted viewer who chooses `Live` causes those reads, which is what the permission grants |
| T-126-07 | Repudiation / Tampering (integrity of records) | **Dock runs pollute host telemetry.** A matrix, who-can sweep, faulted simulation or sandboxed page writes audit rows, counts `qadi_decisions_total`, opens `qadi.evaluate` spans or emits denial log lines attributed to a subject who never acted (PITFALLS C4 point 3) | high | mitigate | The seal is completed (D-01, INV-QD-497): `"sealed"` shadows sink, cache, metric registry, tracer and log level. A test per feature (the matrix, who-can, faulted `simulate`, the sandbox) runs with a real sink, cache, `MetricRegistry`, collecting tracer and collecting logger in the outer scope, and finds all five untouched (D-26). Off-fiber metric writes are not produced by `evaluate` (`EvaluationMetrics.ts`: all on-fiber) |
| T-126-08 | Elevation of privilege / Denial of service | **A fault reaches the live runtime.** "Fail AttributeResolver" wraps the host's port layer or a global, and real users are denied (fail-closed), a self-inflicted outage (PITFALLS M8) | high | mitigate | A fault is only a `scriptedPort` double built inside the sealed environment for the dock's own runs and the sandbox (D-13, D-14, INV-QD-500). Under `Live` the faulted port is replaced, never wrapped, and `Slow` is refused there. Tests: with every fault armed, (a) a host evaluation in the outer runtime answers exactly as before, and (b) a counting live port layer sees no call from a faulted port |
| T-126-09 | Tampering (integrity of evidence) | **A fault forges evidence.** An armed fault changes a pin's badge, an exported test's expectation, the diff's widenings, replay's flips or why-not's remedy verification | high | mitigate | Those entry points take no fault set, by type (D-14). A test arms every fault and finds each of those runs' answers unchanged |
| T-126-10 | Repudiation (misreading) | **A faulted or sandboxed answer read as real.** A matrix under faults, or a page under the sandbox, is taken for production behaviour | medium | mitigate | Every result carries and shows `measuredUnder` (source, faults, grants). The status strip lists the armed faults and is never green while any is armed (D-15). The banner is persistent while sandboxed (D-20). An `InjectedFault` says "injected by devtools" (D-13). Tests on each header sentence, and the strip's state |
| T-126-11 | Elevation of privilege (impersonation) | **View-as evaluates as X for real.** It reuses the host's layer or `makeSubjectDecisions`, so X's real data is read, the real cache is filled as X, or the real sink records X (PITFALLS C4 points 2 and 3) | high | mitigate | The sandbox decides only through `evaluationEnvironment(..., "sealed")` over `Fixtures` or `Snapshot`. Its source type has no `Live` member (D-16, D-17). The override atom set or service is built by the seam from the sealed layer, never from the host's. Tests: with a counting live port layer, a real sink, cache and metrics in scope, a view-as session calls no port and writes nothing |
| T-126-12 | Elevation of privilege | **View-as reaches the server.** A sandboxed Effect UI page sends the chosen subject's key to the decisions route, or any request carries the view-as subject (PITFALLS C4 point 1) | high | mitigate | The sandbox answers entries by local sealed evaluation whatever `evaluate` the host configured, and never writes the subject atom or dispatches `SetSubject` (D-16). No server route exists for view-as (D-23; DVV2-02 deferred). The newsroom e2e counts zero requests to the decisions route while sandboxed, and a route-list test finds no view-as route |
| T-126-13 | Information disclosure (seed leakage) | **A seeded allow for the real user is read for the view-as subject**, or the reverse (PITFALLS C4 point 4, INV-QD-463) | high | mitigate | React: the override lives in its own `AtomRegistry`, which holds no seed. Effect UI: the sandbox key is `subjectKeyOf(subject, freshHmacKey)` per activation, so `covers` never holds for a server-keyed seed, even for identical grants (D-24, INV-QD-503). A test in each binding hydrates a seeded allow for the real user, enters a sandbox as an identical subject, and finds `Pending`, then the sandbox's own verdict, never the seed |
| T-126-14 | Elevation of privilege | **The sandbox or its seam ships to production.** A production page, or a script on it, sets the override and shows another subject's view, or arms faults | high | mitigate | `#sandbox` conditions in `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` resolve to off modules under every non-development condition (D-22, INV-QD-501). Checks: gate 14 resolves the packed packages under both conditions; a sentinel string is absent from the three examples' production builds; the `sandbox-dev-only` house rule refuses a direct import of a live module and plants its own violation on every run. The production e2e finds the Sandbox tab's one sentence and no control |
| T-126-15 | Elevation of privilege | **The development decision is made from an ambient value.** A `NODE_ENV` read or a host flag decides, defaulting to whatever was guessed (PITFALLS C3, ARCHITECTURE anti-pattern 4) | medium | mitigate | A package `imports` condition only. No `process.env` (AGENTS.md section 6), no host flag. `DeveloperSignals.ts` is not reused for this (D-22) |
| T-126-16 | Tampering (integrity of the page) | **The sandbox writes the host's subject or live results.** Leaving it leaves the page as another subject, or forced states are written into the live `AsyncResult` | high | mitigate | Never written: the subject atom, `SetSubject`, any `AsyncResult` (D-16, D-18). `DECISION_READ_BUDGET` does not move. A test leaves the sandbox and finds the live page's guards with the same results objects as before entry, and no re-ask of the live atoms |
| T-126-17 | Information disclosure | **The sandbox persists**, so a reload or the next user of the browser lands on another subject's view, with faults still armed | medium | mitigate | It writes no storage key at all (D-20, INV-QD-502). It ends on Reset, unmount, a `subjectKey` change, reload and the scope finalizer, and each path releases latches and drops the override. Tests: both storages are byte-identical after a session; each end path is driven |
| T-126-18 | Repudiation (log integrity) | **Sandbox records mixed into traffic.** Lane records counted as coverage, replayed, diffed, shown in Changes, or sent to the CLI or MCP as if real users decided them | high | mitigate | A separate bounded store (`sandboxLane`), never the host timeline, so traffic consumers cannot read it by construction (D-19). Each entry is tagged with the subject phrase, faults, holds and the real operator. Never sent to a server, stream or storage. Tests: a sandbox session leaves coverage, replay's Y, the diff's recorded questions and the timeline unchanged |
| T-126-19 | Repudiation (misreading) | **The banner is hidden.** A host stylesheet, a modal or a collapsed dock hides it, and the developer forgets the page is sandboxed | medium | mitigate | Its own shadow root, on the top layer, visible with the dock collapsed. Text from `SandboxText`, with Reset (D-20). The CSP-safe styling rules hold (AGENTS.md section 13b). Tests: a host `* { display: none !important }` stylesheet and an open host modal leave the banner visible in the e2e |
| T-126-20 | Denial of service (the tool on itself) | **The sandbox or a fault disables the dock.** The banner's Reset or the dock's own controls stop working (review WR-10) | medium | mitigate | The island is never subject to the sandbox or to faults (D-20). A test arms every fault and hold and finds the banner's Reset and the dock operable |
| T-126-21 | Tampering (integrity of the answer) | **A second evaluator.** The matrix, who-can, the granting path or the closest path computes a verdict from policy tags (PITFALLS C5) | high | mitigate | Cells are `decideEach` rows and who-can rows are `decideSubjects` decisions (D-04, D-08). Paths read `inspect`'s tree (`wayIn`, `whyNotOf`) with no `POLICY_WALK_BUDGET` identifier. New agreement members `matrix`, `whoCan`, `faults` and `sandbox` (D-26) |
| T-126-22 | Tampering (integrity of the answer) | **A failure or an uncaptured answer shown as a verdict.** A failed port reads as Deny, or a snapshot miss reads as Allow (INV-QD-006) | high | mitigate | `MatrixCell` and `WhoCan` keep `Failed` and `NotCaptured` apart, with their own sentences and the error treatment. A matrix with any unanswered cell never reads complete (D-05, D-11, INV-QD-499). Tests over a failing port and a snapshot miss |
| T-126-23 | Repudiation (scope) | **"Who can" read as a total.** "Allowed: alice, bob" is read as "only alice and bob" | medium | mitigate | "Allowed among N candidates", the closed `WhoCanLimit` list always shown, and the words "nobody else", "only these" and "everyone" refused by a sentence test (D-11) |
| T-126-24 | Information disclosure | **The closest path as a recipe.** Denied rows' closest paths and remedies tell a viewer how to gain access (PITFALLS M9) | medium | mitigate (partial) | Remedies on who-can rows exist only with the remedies grant, verified (D-08, 124 D-07). Accepted, as T-124-22: the closest branch reads the trace and policy the who-can and read permissions already disclose |
| T-126-25 | Denial of service | **A large matrix or who-can run freezes the page, or fans out live reads** | medium | mitigate | Cells and candidates are bounded and a matrix past the bound is refused with its size (D-02, D-04). Runs are chunked at the injected frame, sequential and cancellable through `runChunked`, with partial counts labelled. `Live` cost is stated before the run (D-06) |
| T-126-26 | Spoofing | **A lane entry or injected failure is presented as real.** A copied lane record or a screenshot of a faulted guard is taken as production evidence | low | mitigate | Lane records carry their tag in "Copy raw JSON". `InjectedFault` names devtools in its message (D-13, D-19) |
| T-126-27 | Tampering | **The host's `subjects` directory returns hostile values** (deep attributes, huge lists, throwing) | low | mitigate | Host code, trusted as mount options are. Still bounded by `limit`, read in `Effect.try` or as a failing `Effect` into `DirectoryFailed`, and painted only as text nodes (AGENTS.md section 13b) |
| T-126-28 | Information disclosure | **A who-can list or a matrix is exported** and leaves the page as oracle output | low | mitigate | No copy or export action for either this phase (126 deferred). Accepted: a viewer can read the screen they are granted |
| T-126-29 | Tampering (test integrity) | **The sandbox's hold or fault is the reason a test passes.** A check "works" only because a fault was never applied (review WR-04) | medium | mitigate | For each fault, source and hold, a test whose answer differs only when it is applied (D-14) |
| T-126-30 | Information disclosure | **The view-as operator's identity in lane records** | low | accept | The lane is in-page memory of the developer's own session in development. The operator is the host's `subjectKey` id part or "this page". Never sent anywhere (D-19, D-23) |

## 4. What must be asserted, and where

| Claim | Where |
| ----- | ----- |
| A sealed evaluation touches no host sink, cache, metric, span or log line | `@qadi/core` `EvaluationEnvironment` test; `@qadi/devtools` per-feature seal tests (the matrix, who-can, faulted `simulate`, the sandbox) |
| The who-can route answers 204 only to `allOf([read, whoCan])`, and mounts only when given | `@qadi/http` route tests; `@qadi/devtools` server preset tests (development, and production with and without `allowInProduction`) |
| Without the who-can grant: no view, no directory read, no runner call, no directory row in the matrix | `@qadi/devtools` model tests with spies; `@qadi/devtools-ui` DOM absence test; newsroom e2e with a reader-only viewer |
| A grant withdrawal clears what it allowed | `@qadi/devtools` session tests for who-can, the matrix's directory rows, remedies and the diff's strengthenings |
| No route answers subjects, and none exists for view-as | a route-list test over `devtoolsRoutes` and `devtoolsServer` |
| Matrix cells are `decideEach` rows; who-can rows are `decideSubjects` decisions | agreement members `matrix` and `whoCan` |
| A failure or snapshot miss is never a verdict, and a matrix with one never reads complete | `@qadi/devtools` `Matrix` and `WhoCan` tests; sentence tests |
| A fault never reaches or wraps the live layer, never applies to pins, diff, replay, export or why-not | `@qadi/devtools` tests with a counting live port layer and every fault armed; a host evaluation in the outer runtime unchanged |
| Each fault and hold changes an answer only when applied | `@qadi/devtools` fault and hold tests under `TestClock` |
| The status strip lists faults with Reset and is never green while armed | `@qadi/devtools-ui` strip tests |
| The sandbox reads no live port, writes no host service, subject or `AsyncResult`, and persists nothing | `@qadi/react` and `@qadi/effect-ui` seam tests; storage byte-identity test; `DECISION_READ_BUDGET` unchanged |
| A sandboxed guard never reads another subject's seed | a hydrated-seed test in each binding (React registry; Effect UI per-activation HMAC key) |
| Sandbox records stay in the lane, tagged | `@qadi/devtools` lane tests: coverage, replay, diff questions and the timeline unchanged after a session |
| The sandbox is absent outside development | gate 14 under both conditions for three packages; sentinel checks on three production builds; the `sandbox-dev-only` rule with its planted violation; production e2e |
| The banner is visible over host styles and modals, collapsed or open, and Reset works under every fault | `@qadi/devtools-ui` tests; e2e |
| Every end path (Reset, unmount, `subjectKey` change, reload, finalizer) releases latches and drops the override | `@qadi/devtools-ui` and binding tests, one per path |
| No sandbox request reaches the decisions route | Effect UI newsroom e2e, counting requests while sandboxed |
</content>
</invoke>
<invoke name="Bash">
<parameter name="command">cd /Users/mohammadalmechkor/Projects/Perso/qadi && sh /private/tmp/claude-502/s/148556760093/scratchpad/pin-bound.sh; echo "exit=$?"