---
phase: "137"
slug: "devtools-showcase"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-23"
---

# Phase 137 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time,
> in the `<threat_model>` blocks of 137-01..18-PLAN.md: T-137-01..T-137-52, plus each plan's T-137-SC, combined here into
> one row. T-137-53..T-137-55 were added by this audit.
> On 2026-12-23 the gsd-security-auditor checked each mitigation against the code at `fe95d26b7`, at ASVS L1 with a boundary
> check on the high rows, blocking on `high`. Three threats are open, one medium and two low, so none blocks.
> The auditor ran no gate, build, test suite, server or browser: a gate result quoted below is a plan summary's or its log's,
> and says so. It ran one in-memory script against the built packages (see T-137-53).
> Findings of 137-REVIEW and 137-REVIEW-2 are not repeated: their fixes were read in the code and are present.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| remedy result → a person or agent who grants access | "Verified" is read as advice. A wrong one gets a role granted that does not help, or that the policy still refuses. | verdicts, field names, reasons |
| decision record → agent, through MCP | The new difference, `beyond`, `blockedBy` and `blocked` fields reach a model. | policy labels, counts, tree paths |
| decision record → terminal | `qadi explain` prints labels another process wrote. | policy labels |
| sealed simulation → host ports (`Live`) | An edited run and a virtual clock can change what a real port is seen to answer. | port questions and answers |
| server → browser, guarded diagnostics route | The reading now names the example's ports. | port names and wrappers |
| this machine → a published image | A capture can carry a path, a token, an id or an address. | dock text |
| manifest → file reads in the gate | A row's `source` chooses a file step 36 opens. | a repository path |
| public docs → a reader's machine and judgement | A reader runs the example's server and reads a denial the way the page teaches. | shell commands, explanations |
| this run → the owner's machine | Servers and ports share the host with the owner's own. | loopback ports |

---

## Threat Register

"Held by" names what fails if the mitigation is removed. "None" means that nothing does. Package suites run in step 7
(`pnpm coverage`), the Next.js example's in step 15 (`pnpm --filter @qadi/example-nextjs check`), the Effect UI example's in
step 16 (`pnpm --filter @qadi/example-effect-ui check`), and the website's unit and browser suites in step 30
(`node scripts/check-website-build.mjs`).

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence | Held by |
|-----------|----------|-----------|----------|-------------|--------|----------|---------|
| T-137-01 | Spoofing | virtual time under a `Live` source | high | mitigate | closed | `packages/devtools/src/model/AdvancingClock.ts:21-46`: only a sleep inside the marker jumps; any other waits its real time (`withLive`), then moves the clock. The marker is provided in one place, around the scripted double (`PortFaults.ts:185`). | `AdvancingClock.test.ts:213`, "a host port's own timer waits in real time" |
| T-137-02 | DoS | a run that never ends, `Run` disabled | medium | mitigate | closed | The delay moves its own clock (`AdvancingClock.ts:33-46`). A clock, fault or source change clears a run in flight (`SimulationSession.ts:690`, `:698`, `:705`). | `AdvancingClock.test.ts:59`, `:107` (all five ports through `simulate`), `:148` (matrix and who-can, attribute port only); `SimulationSession.test.ts:307` |
| T-137-03 | Tampering | the marker reaching a host layer | medium | mitigate | closed | `class VirtualTime` is not exported (`AdvancingClock.ts:21`). `inVirtualTime`, `advancingClockLayer` and `simulateEdit` are in no barrel. | `packages/devtools/test/surface.test.ts:252`; step 13 (`node scripts/check-api-surface.mjs`) |
| T-137-04 | Spoofing | `evaluateAllBranches` over a bare record | high | mitigate | closed | `WhyNotSupply.ts:82` (`needsOf`) states what each leaf kind reads and `:132` (`unsuppliedBy`) keeps an answer over an unsupplied field out of the count. | `WhyNotSupply.test.ts:143` (one row per leaf kind); `WhyNotRemedySound.test.ts:482` (property, three sources) |
| T-137-05 | Info disclosure | the MCP answer's new difference field | medium | mitigate | closed | `packages/cli/src/Explain.ts:132-139` fences the sentence; it is built from the record after `projected`; the schema requires `Untrusted` (`mcp/Answers.ts:143`). The plan's clause "the sentinel suite covers it" is false: see T-137-53. | `ExplainCalibration.test.ts:79` (fenced), `:107` (a planted value is absent under the default redaction) |
| T-137-06 | Tampering | terminal output of `qadi explain` | medium | mitigate | closed | `ExplainLayout.ts:220` puts the sentence through `safe`. | `ExplainCalibration.test.ts:122`, "is printed in the worded body, escaped" |
| T-137-07 | EoP | a second evaluator growing in the panel | medium | mitigate | closed | Every verdict comes from `simulate` or `simulateEdit`, which both run core's `evaluate` (`Simulation.ts`). `scripts/check-house-style.mjs` is unchanged since the base, so the policy-walk budget did not move. | `[policy-walk]`, step 4 (`node scripts/check-house-style.mjs`), within the limit under Observations |
| T-137-08 | Info disclosure | `/api/__diagnostics` with `services` | medium | mitigate | closed | `examples/nextjs-newsroom/src/server/layer.ts:55` adds `services: ports`; `permission: readDevtools` and `policy: canReadDevtools` are unchanged beside it. | `devtools-services.test.ts`: 403 for a reader, the port's name and wrappers for the editor. Nothing asserts that no value appears. |
| T-137-09 | Info disclosure | client log in the dock | low | accept | closed | AR-137-01 | Not applicable |
| T-137-10 | EoP | the review row's label change | low | accept | closed | AR-137-02. The diff changes one label string and one comment (`src/domain/policies.ts:95-98`). | Not applicable |
| T-137-11 | Repudiation | a gate claimed green with no evidence | medium | mitigate | closed | Process. The 12 step logs of plan 06 start with their commit and end `exit 0`; its spec-gate logs carry neither. | None (one-off) |
| T-137-12 | DoS | a server on the owner's ports | high | mitigate | closed | Process. `137-06-SUMMARY.md`: step 15 was not run and no server was left. | None (one-off) |
| T-137-13 | Info disclosure | the PNG files | high | mitigate | closed | `e2e/support/Captures.ts:183-191` forbids a path, an email, a phone number and a full evaluation, trace or span id; asserted at `:205`, before the screenshot. The auditor opened all 20 files: only the example's invented people, and 8-character id prefixes. The files hold no metadata chunk (only IHDR, IDAT, IEND). | None for the list or the assertion. The walk applies them on every step 15 run, and no test shows a planted value refused. |
| T-137-14 | Tampering | the write mode in a merge-gate step | medium | mitigate | closed | `Captures.ts:48` (off unless `QADI_CAPTURES=write`), `:61-65` (refuses a dirty `packages`, `examples` or capture folder), `:212` (returns before writing). No workflow or script sets the variable. | None. The plain run that wrote nothing is recorded in 137-16-SUMMARY. |
| T-137-15 | DoS | the owner's ports 3211 and 3212 | high | mitigate | closed | Process. `07-run.sh` rewrites both ports to 3299 and 3298, exits if either is not rewritten, and deletes the config in a trap. No such config is tracked or left. | None (one-off) |
| T-137-16 | Repudiation | an image that no longer matches the app | medium | mitigate | closed | `Captures.ts:203` asserts each row's words inside the live crop on every run; each row carries its commit and date. | `showcase.spec.ts` (step 15) and `[capture-words]` in step 36 (`node scripts/check-website-claims.mjs`) for the words. Nothing compares pixels. |
| T-137-17 | Tampering | a manifest `source` that leaves the repository | low | mitigate | closed | `scripts/lib/website-captures.mjs:44` (`isRepositorySource`), used at `:56` and `:170`. The test is textual: a symlink inside the repository is not resolved. | Planted cases `:761` and `:762`, step 36 |
| T-137-18 | Repudiation | a rule that passes with nothing to read | medium | mitigate | closed | `website-captures.mjs:743` and `:776`: an empty table is a failure. `check-website-claims.mjs` exits 1 on an absent manifest or folder, and when no docs image is read. | The planted cases, on every run of step 36 |
| T-137-19 | EoP | a verified remedy read as advice to grant | medium | mitigate | closed | `devtools-showcase.mdx:99`: "says what would allow, not whether you should grant it". | None (prose) |
| T-137-20 | Info disclosure | a reader exposes development routes | medium | mitigate | closed | `devtools-showcase.mdx:265`, "What needs a development build". Its claim about this example's production routes matches `layer.ts:41`. | None for the sentences. Step 36 holds the quoted words, step 35 (`node scripts/check-website-links.mjs`) the links. |
| T-137-21 | Spoofing | an injected fault read as a real outage | medium | mitigate | closed | `Capture.astro:36` draws "Injected fault" above the image from the manifest's flag; the caption says "A rehearsal" (`devtools-showcase.mdx:125`). | `apps/website/e2e/docs.spec.ts:899` (step 30) for the label. None for the word "rehearsal". |
| T-137-22 | Tampering | a gate rule that reads nothing and passes | medium | mitigate | closed | As T-137-18. `137-10-SUMMARY.md` records six hand-made violations, each refused. | The planted cases, step 36 |
| T-137-23 | Repudiation | landing height claimed without a measure | low | mitigate | closed | `137-10-SUMMARY.md`; the dated record in `apps/website/src/data/landing-budget.js`. | `landing-budget.test.ts:48` holds the record 100 px under its ceiling. None for the measuring. |
| T-137-24 | DoS | step 15's e2e binding 3211 and 3212 | high | mitigate | closed | Process. Plan 11 has not run that e2e yet. `11-held.sh` sends it through `07-run.sh`, as plans 15 and 18 did. | None (one-off) |
| T-137-25 | Repudiation | "green" claimed without evidence | medium | mitigate | closed | The 28 logs of plan 11 start with `ad449e280` and end `exit 0`. `137-11-SUMMARY.md` is marked incomplete and lists what was not run: coverage, browser and mutation. | None (one-off) |
| T-137-26 | Tampering | a floor lowered to pass | medium | mitigate | closed | Since `09e9d1213` the only test or mutation config that changed is `packages/http/vitest.config.ts`, by one alias. No threshold and no `stryker*.mjs` changed. | None (diff read at audit) |
| T-137-27 | Info disclosure | the eighteen PNG files | high | mitigate | closed | As T-137-13. They were retaken as twenty. | As T-137-13 |
| T-137-28 | Repudiation | an image from another commit than its row says | medium | mitigate | closed | `showcase.spec.ts:267` reads the stamp once per run. All ten rows carry `2a3e958e9` and 2026-12-23. | `apps/website/test/captures.test.ts:28` (step 30) |
| T-137-29 | DoS | the owner's ports 3211 and 3212 | high | mitigate | closed | Process. `137-08-SUMMARY.md`: run on 3299 and 3298, the config deleted. | None (one-off) |
| T-137-30 | Spoofing | a blocker presented as holding a branch it does not hold | high | mitigate | closed | `WhyNot.ts:170-182` (which deny rows win over a way), `:241-253` (what holds a node), `:310` (`routes`), `:339` (`branchOf`), `:412` (`closestBranch`). The stated limit: a deny row may share a requirement with the branch. | `WhyNotReachable.test.ts:131` (property against the evaluator); `WhyNotBlocked.test.ts` |
| T-137-31 | Tampering | a second copy of core's combining rule in devtools | medium | mitigate | closed | Core computes `precedence` (`Explanation.ts:256`, `:310`) and devtools copies it (`Inspect.ts:137`). A grep finds no combining function in either devtools package or the CLI. | `TraceAlignment.test.ts:241` for core's value. None for the absence of a second copy. |
| T-137-32 | Info disclosure | `blockedBy` without the grant | medium | mitigate | closed | `Explain.ts:210-211`: without the `whyNot` grant both sections are `NotGranted`. For `who_can`, see T-137-54. | `ExplainBlocked.test.ts:100`; `ExplainTool.test.ts:147` |
| T-137-33 | Tampering | a label with terminal escapes in the new lines | medium | mitigate | closed | `ExplainLayout.ts:156-173` puts each branch, leaf, summary and blocker line through `safe`. | `ExplainBlocked.test.ts:67` |
| T-137-34 | EoP | "verified" over data nobody has | high | mitigate | closed | `WhyNotSupply.ts:240` (`restsOn`) and `WhyNotRun.ts:347` (`resultOf`): an answer that something unsupplied could turn is `RestsOnUnsupplied`. | `WhyNotRemedySound.test.ts:133`, `:482`; `WhyNotCertain.test.ts` |
| T-137-35 | Repudiation | "does not suffice" for the right role | medium | mitigate | closed | As T-137-34: the same rule covers both verdicts. | `WhyNotRemedySound.test.ts:144` and the property at `:482` |
| T-137-36 | Info disclosure | the new sentence without the remedies grant | medium | mitigate | closed | It is drawn only in the remedies section, which is withheld (`Explain.ts:120`, `:287`). | `ExplainTool.test.ts:202`; "not certain" in the absence list of `examples/effect-ui-newsroom/e2e/remedyStrings.ts:12` (step 16) |
| T-137-37 | Tampering | an expectation changed to make the fix pass | medium | mitigate | closed | The diff of older tests matches D-34: seven values in `WhyNotRemedies.test.ts`, one pin and its title in `surface.tst.ts`. The owner's approval is recorded in 137-CONTEXT.md. | None (diff read at audit) |
| T-137-38 | Info disclosure | the not-compared sentence naming what was erased | medium | mitigate | closed | `Replay.ts:119` (`erasedInputOf`) gives counts and the words "the resource id" only; `WhyNotRun.ts:122-128`. | `WhyNotCalibration.test.ts:193`; `ExplainCalibration.test.ts:107` |
| T-137-39 | Tampering | a label with escapes inside the difference | medium | mitigate | closed | As T-137-05 and T-137-06. | `ExplainCalibration.test.ts:122` |
| T-137-40 | DoS | a run left in flight on a source switch | low | mitigate | closed | `SimulationSession.ts`, `chooseSource` clears a running run. | `SimulationSession.test.ts:293` |
| T-137-41 | Repudiation | a record that still states the superseded rule | medium | mitigate | closed | `137-15-SUMMARY.md` lists ten superseded statements; the ones read in behaviours 40 and 41 are quoted as superseded. | None for the wording. Step 10 (`bash spec/scripts/verify-traceability.sh --strict`) holds ids and revisions. |
| T-137-42 | DoS | an example's e2e binding the owner's ports | high | mitigate | closed | Process. `137-15-SUMMARY.md`: ports 3299 and 3298, no listener on 3211 or 3212 after. | None (one-off) |
| T-137-43 | Info disclosure | `dock-log` showing full ids, a path or a phone number | high | mitigate | closed | As T-137-13. Both files were looked at: tabs, filters and four rows of `yasmine`, ids cut to 8 characters. | As T-137-13 |
| T-137-44 | Spoofing | an image of an older dock beside new words | medium | mitigate | closed | `git diff 2a3e958e9..fe95d26b7 -- packages examples` is empty. | None. `captures.test.ts` holds one commit over all rows, not that the code stayed at it. |
| T-137-45 | DoS | the walk binding the owner's ports | high | mitigate | closed | Process. `137-16-SUMMARY.md`. | None (one-off) |
| T-137-46 | Spoofing | prose that promises more than a remedy knows | medium | mitigate | closed | `devtools-showcase.mdx:99-103` states what `not certain` means and that an added role adds its name only. | Step 36's `[showcase-code]` for the quoted words. None for the sentences. |
| T-137-47 | DoS | the tenth image making the page heavy | low | mitigate | closed | Budgets at `website-captures.mjs:35-39`; `loading="lazy"` at `Capture.astro:40`. | `[image-budget]` and its planted cases, step 36. None for lazy loading. |
| T-137-48 | Spoofing | a remedy called verified while its role brings what refuses | high | mitigate | closed | `WhyNotSupply.ts:214` (`beyondForm`) names `RoleGrants`, `DerivedRelationships` and `PredicateInputs`. | `WhyNotCertain.test.ts:186`, `:216`; the property at `WhyNotRemedySound.test.ts:482` |
| T-137-49 | Spoofing | a fix called useless under live answers | high | mitigate | closed | `SimulationSource.ts:116` (`answeredFirst` over `addedRows`); remedies and what-if both run `simulateEdit` (`WhyNotRun.ts:510`, `WhatIf.ts:247`). | `WhyNotCertain.test.ts:117-131`; the property |
| T-137-50 | EoP | an added row answered for another resource or meaning | high | mitigate | closed | The added rows are asked through the fixture ports and only a yes is taken (`SimulationSource.ts:144-163`); a signature counts only when core's own disclosure says it matched (`:150`). | `WhyNotCertain.test.ts:132`, `:143`; the property. No hand-made case asks about another resource id. |
| T-137-51 | Tampering | the edited run writes to the host's store or sink | medium | mitigate | closed | Both run functions build the same sealed layer (`Simulation.ts`, `simulationLayer`, `shadow: "sealed"`); a port has one read method. | `WhyNotRun.sealed.test.ts:76`; `WhatIf.test.ts:452` |
| T-137-52 | Info disclosure | a reason that quotes a value the server withheld | medium | mitigate | closed | `fields` are the form's captions, `beyond` is a closed set (`Answers.ts:122`), and the words are fixed (`WhyNotText.ts`). `McpRedaction.test.ts` did stay unchanged, but it never reaches this section: see T-137-53. | `ExplainUncertain.test.ts:82` |
| T-137-SC | Tampering | npm, pip or cargo installs, plans 01 to 18 | high | accept (01 to 05, 07 to 10); mitigate (06, 11 to 18) | closed | AR-137-03. Since the base no `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` changed. Gate 14 (`node scripts/check-package-install.mjs`) installs this repository's tarballs. | None. The lockfile diff was read at audit. |
| T-137-53 | Info disclosure | the MCP sentinel suite and the new why-not and remedy fields | medium | mitigate | open (non-blocking) | `packages/cli/test/mcp/McpRedaction.test.ts` builds its server with `fixtureUpstream()` and no `whyNot`, `remedies` or `whoCan`, so `explain` answers both sections `NotGranted` in every sentinel run, and `who_can` is refused before it has a row. A later change that quotes an erased value there would pass. The gap is older than this phase, but plans 05 and 18 rely on it. No leak was found: with both grants, 175 `explain` calls over the suite's own 12 record sets and all its redaction forms held no value the form does not admit. | None. Fix: pass `{ whyNot: true, remedies: true, whoCan: true }` in `fixtureOf`, and ask `who_can` about a policy that exists. |
| T-137-54 | Info disclosure | `who_can` says what blocks a branch without the `whyNot` grant | low | mitigate | open (non-blocking) | `packages/cli/src/mcp/WhoCanTool.ts`, `rowOf`: the new `blocked` field shows a deny row's label under `read` and `whoCan`. BEH-QD-1069 requires it. BEH-QD-1065 says the MCP must require `whyNot` for "every why-not answer" and "never a closest branch" without it. Low, because `explain` already shows the policy's labels under `read`. The closest branch was shown this way before the phase. | `WhoCanTool.test.ts:391` holds the field. Nothing settles which rule wins. Fix: one sentence in BEH-QD-1065 that exempts `who_can`, or withhold the field. |
| T-137-55 | Info disclosure | the example's development server on the reader's network | low | mitigate | open (non-blocking) | `devtools-showcase.mdx:22` tells readers to run `next dev --port 3210`. Next's default host is 0.0.0.0, so others on the network can open the app, choose to be the chief editor and read the unredacted log. The data is invented. The scripts are older than this phase; the public instruction is new. | None. Fix: `--hostname localhost` in the example's `dev` and `start` scripts, or one sentence on the page. |

*Status: open, closed, open (non-blocking). Only open threats at or above `high` count toward `threats_open`.*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-137-01 | T-137-09 | The client log holds only decisions this browser made for its own subject. | plan 137-02 threat model (decided autonomously; no owner acceptance is recorded) | 2026-12-23 |
| AR-137-02 | T-137-10 | A label is prose: the condition, the combining and the verdicts are unchanged. | plan 137-02 threat model (decided autonomously; no owner acceptance is recorded) | 2026-12-23 |
| AR-137-03 | T-137-SC | Plans 01 to 05 and 07 to 10 install nothing. Checked: no manifest or lockfile changed since the phase base. | those plans' threat models (decided autonomously; no owner acceptance is recorded) | 2026-12-23 |

T-137-53, T-137-54 and T-137-55 are not accepted: each was fixed after the audit, see below.

---

## Fixed after the audit (2026-12-23, by the orchestrator, CCR-QD-645)

The register above is the auditor's reading at `fe95d26b7`. Since then:

| Threat | Fix | Held by |
|--------|-----|---------|
| T-137-53 | `McpRedaction.test.ts` holds all three grants and asks `who_can` about each record's own policy. No leak was found. | The same test, which now fails on a `NotGranted` section or an unknown `who_can` policy |
| T-137-54 | BEH-QD-1065 says a `who_can` row needs `whoCan` and not `whyNot` (decided autonomously: the row is about a candidate the agent gave, not a recorded decision). The code is unchanged. | `WhoCanTool.test.ts`, "says what blocks a denied row under the whoCan grant alone" |
| T-137-55 | The Next.js example's `dev` and `start` pass `--hostname localhost`. | None |
| T-137-13, 27, 43 | The list of forbidden text is `e2e/support/Forbidden.ts`. | `captures-forbidden.test.ts` plants each kind. Nothing but the walk holds the call in `Captures.ts`. |

---

## Mitigations with no test

- **High, in code:** the list of what a capture may never show, and its assertion (T-137-13, 27, 43). Deleting either fails nothing. One planted path or id that must be refused would hold it.
- **Other, in code:** the capture write switch and the refusal of a dirty tree (T-137-14), no second combining rule in devtools (T-137-31), images still showing the current dock (T-137-44), and lazy loading (T-137-47).
- **Partly held:** no value in the diagnostics reading (T-137-08), an added row asked about another resource id (T-137-50), and the matrix and who-can on ports other than the attribute port (T-137-02).
- **In prose:** T-137-19, 20, 41 and 46, and the word "rehearsal" (T-137-21).
- **One-off process, recorded in a summary or read at audit:** T-137-11, 12, 15, 24, 25, 26, 29, 37, 42, 45 and SC.

---

## Observations (informational, no threat ID, non-blocking)

- **No unregistered flags.** Plans 01, 02, 04, 05 and 06 have a Threat Flags section and each says none. The other thirteen summaries have no such section.
- **What the capture code starts and binds.** Neither the walk nor `Captures.ts` starts a server. The example's Playwright config starts two, both with `--hostname 127.0.0.1`, on 3211 and 3212, and that config did not change. `Captures.ts` runs `git status` and `git rev-parse` without a shell, and writes only the PNGs and `captures.json`. `website-captures.mjs` parses in a child process with a two-minute limit, in a temporary folder it removes.
- **What the capture check cannot see.** It has no pattern for a token, an IP address, a host name or a temporary path. It skips text cut by an ellipsis, a select's options, and anything drawn outside the dock's own root. No gate reads the PNGs themselves, so looking at each file stays necessary.
- **Unfenced strings in the MCP answer.** `fields` and `blockedBy` are plain strings. They are the form's captions and tree paths, so no record or policy text reaches them, but the schema (`Answers.ts:90`) would accept any string.
- **`who_can`'s blocker has no hostile-label case.** It is fenced and length-capped like every other string (`WhoCanTool.ts`, `rowOf`), and its one test uses an ordinary label.
- **The policy-walk scan does not see `needsOf`.** `WhyNotSupply.ts:82` matches over policy tags with `Match.tagsExhaustive`, a form that scan says it does not read. The function states what a leaf reads and gives no verdict.
- **Coverage, browser and mutation runs are missing for the final tree.** `137-11-SUMMARY.md` says so. The package suites last passed at `635123aba`, and nothing under `packages` changed between it and `fe95d26b7`. The final website text has had no browser run.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-23 | 56 rows (52 ids + T-137-SC, 3 from this audit) | 53 | 3 (T-137-53 medium, T-137-54 and T-137-55 low; all below the `high` threshold) | gsd-security-auditor. Run here: one in-memory script on the built packages (175 `explain` calls with both grants, no unadmitted value found), kept outside the repository; all 20 images opened and their PNG chunks listed; manifests, lockfile and test configs compared with the phase base. Everything else by reading, grep or git. Not run: any gate, build, test suite, server, browser, coverage or mutation. HEAD moved from `b785403c6` to `fe95d26b7` during the audit, and that commit was read. Uncommitted test edits by others were not counted. |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed (three open threats, one medium and two low, are below the blocking severity)
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-23 by the gsd-security-auditor. No owner approval is recorded.
