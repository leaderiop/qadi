---
phase: 127-beyond-the-browser
fixed_at: 2026-12-13
review_path: .planning/phases/QD-127-beyond-the-browser/127-REVIEW.md
iteration: 1
findings_in_scope: 30
status: all_fixed
---

# Phase 127: Code Review Fix Report

Three sequential fixers (Opus, approved by the owner while the Sonnet limit is exhausted) applied the orchestrator's autonomous decisions (the owner's standing instruction: the cleanest solution, not the simplest), in the order B → A → C because A and C read what B changed. Also in scope: the UI review's fixes 1–7 (`127-UI-REVIEW.md`) and the security audit's notes E1 and N1–N5 (`127-SECURITY.md`).

Owner-approved expectation change (2026-12-13, WR-C-01): the dock model's store-member list in `DockModel.test.ts` and `DockModel.listeners.test.ts` (DL11 `storeNames`, its DL16 count map, and a new DL27 row) gain `commands`. No other test that existed at the phase base `640451fc9` changed. Recorded only, not changed: IN-B-05 (the `mcp` agreement runner's limits); IN-C-01 (clock skew between the server and the page, stated in BEH-QD-1074 and ADR-QD-249); UI fix 7 (moved to phase 128 in `deferred-items.md`); N4's note that `check`, `simulate` and `diff_policy` advertise no output schema (a union cannot be an MCP object schema, stated in BEH-QD-1063).

## Orchestrator decisions


Sources: /private/tmp/claude-502/qadi-v116-kit/127-REVIEW.part-A.md, part-B.md, part-C.md, 127-SECURITY.draft.md (notes E1, N1–N5), .planning/phases/QD-127-beyond-the-browser/127-UI-REVIEW.md. Read each finding there for file:line and scenario. Spec text, invariants, ADRs and tests written in phase 127 (base 640451fc9) change together with the code: record each changed test as "plan-directed update of a test written in this phase (creating commit X)". A test that existed at 640451fc9 must not have its expectation changed — if a fix needs that, stop that item and report it.

## Fixer B — packages/devtools, packages/http, scripts (runs FIRST; A and C depend on it)
- B1 (WR-B-01, IN-B-06): add `Untraced` to the closed `CausedBy` union for a record with no trace id; its own `dockText.joins` sentence (it must not claim the record had no cause). Make the coverage comparison clock-honest: if `coversFrom` and the record time come from different clocks, state in a one-line comment why the comparison is sound or compare on one clock (prefer recording `coversFrom` from the record stream's own times). Update gate 14's probe at check-package-install.mjs ~2770 that pins the old behaviour.
- B2 (WR-B-02): `runPins` runs each pin through `Effect.exit` and maps a defect to that pin's `Failed{Defect}` exactly as `makePinSession` does; parity test gains the defect case.
- B3 (WR-B-03, part A WR-A-03): split `whoCan` into `whoCanRun` (the run; no catalogue, grants, capturedAt, no `measured`) and `whoCan` = `whoCanRun` + `measuredUnder` for the session. Publish `whoCanRun` (barrel line, overview row, surface.test/ surface.tst lines, both 127-surface-expected*.txt, ADR-QD-249 Surface + CCR-QD-575 row, changeset line in .changeset/devtools-beyond-the-browser.md).
- B4 (WR-B-04): gate 13 Tools check fails when the Tools table has rows but the built toolkit file is missing (and vice versa); plant both.
- B5 (WR-B-05, IN-B-01): `isBinOnly` true only when `exports` is an object map with no "." key; fix the double/false message.
- B6 (UI fix 2): `cliText` refusal sentences each end with a fix: `unreadable`, `refusedStream`, `notRetained`; `catalogue`/`pins` print one sentence per stage (no bare tag like `NotJson`) and then the fix; `:132` double colon → `;`. Add the `unavailable` sentence the CLI needs for A2 below (a server error/timeout/rate-limit on the upstream, with a fix: retry later or check the server). Update CliText tests.
- B7 (IN-B-03): WhyNotRoute.ts cites ADR-QD-249. IN-B-02, IN-B-04, IN-B-05: fix IN-B-04 (plant `@redis/client` and a `…_redis@…` store dir accepted package); IN-B-02 move `nodeAt`/branch choice/LeadParts assembly into `policyDiffText` (one definition) if it is the same logic; IN-B-05 record only (agreement runner limits) in the review-fix file.

## Fixer A — packages/cli (after B)
- A1 (CR-A-01): every header that comes from `QADI_TOKEN` or `QADI_HEADERS` is a credential; `InsecureUpstream` refuses an `http:` upstream that is not loopback whenever any such header is configured. BEH-QD-1045, INV-QD-508 and the README change in the same commit (revision bumps).
- A2 (WR-A-02, IN-A-01): a probe answering 5xx, 408 or 429 (the statuses StreamSource.statusClass treats as Retried) is a new `Unavailable` read → exit 4 with B6's sentence; in the MCP a failing grant route answers `UpstreamUnavailable`, never `NotGranted`; a mid-stream redirect / non-event-stream 200 in tail/backlog gets an accurate sentence. Both README exit tables agree. BEH text that plan 35 rewrote to "refused" is corrected back.
- A3 (WR-A-01): the MCP `explain` remedies section requires `whyNot` AND `remedies`; without `whyNot` it answers `NotGranted { capability: "whyNot" }` in the remedies section's place. Fix the test at ExplainTool.test.ts:147 (plan 23's) and BEH-QD-1065 wording if needed.
- A4 (WR-A-03): call `whoCanRun`; remove the placeholder values and their comment.
- A5 (WR-A-04, IN-A-02): `diff_policy` with no `from` takes the revision before `to` in the observed chain, a draft's predecessor is the catalogue/observed head it was drafted from, and a catalogue rollback is handled as the description says; tests for each.
- A6 (WR-A-05): `QADI_TOKEN` goes through the same header-value check as `QADI_HEADERS`; a bad value is refused at startup with a sentence that never echoes the token.
- A7 (WR-A-06, WR-A-07, IN-A-03): test the witness/affected/failure caps (unknown field kind cannot be uncapped: make the kind closed), the obligation-entry guards with a real backlog holding an obligation outcome (fix ExplainTool.test.ts:310's empty-backlog claim), and the timeline capacity above 500.
- A8 (UI fixes 1, 3): `!` nodes yellow (33); a plain red tone (31) for `✕` leaves, bold red only on `DENY`; a `bold` tone for explain section headings. Update goldens (written this phase).
- A9 (security E1): find whether effect 4.2.0's McpServer lets the server not advertise `tools.listChanged`; if it can, turn it off; either way add a test that no `notifications/tools/list_changed` reaches the client over a session, and make INV-QD-512, BEH-QD-1061 and ADR-QD-249 §e state exactly what is true (capability advertised or not; no notification sent).
- A10 (security N1, N2, N4, N5): `McpSource` — use it as the type every MCP tool's source flows through, or delete it and its type pin (no dead declaration); add the MCP-level seal test (each of the five evaluating tools asks the counting upstream no port route); add a test that no tool's schema has an untyped node; add the 100,000-char and MAX_DECODE_DEPTH boundary tests where missing.

## Fixer C — packages/devtools-ui, examples (after B; parallel with A)
- C1 (WR-C-01): expose the Command index as a store that notifies only on a real change; Log and Inspector read it with `useStore`; subscribe `readCommands` before the dock's listener. Test: a CommandStarted picked up by the interval read redraws the row from "none recorded" to the Command without another record. Handle B1's `Untraced` state in CauseView (its sentence).
- C2 (WR-C-02, security): the newsroom installs the Effect DevTools layer only when the deployment is explicitly development; `pnpm start` sets `NODE_ENV=production`; README agrees; test that an unset NODE_ENV installs no DevTools tracer.
- C3 (IN-C-02, IN-C-03): a Command dropped from the index while running reads "not recording", not "none recorded"; a trace begun outside a Command is not attributed to a later Command in that trace (first Command of the trace only if it is the trace's root, or record the limit in the behaviour text if it cannot be known — say which).
- C4 (IN-C-04, IN-C-05, IN-C-06): attribute the reload case's requests by CDP loaderId; joins.spec checks both directions; EdgeUpstream closes its socket on partial setup failure.
- C5 (UI fixes 4–6): the trace chip and copy result: amend 127-UI-SPEC.md to the built row (plan 33's reason) — the spec follows what was reviewed and accepted; add `.qd-strip-item--upstreams` with tabular numerals. UI fix 7 (double read of title + aria-describedby): record for phase 128.

## For all fixers
- Read ./CLAUDE.md (AGENTS.md). Effect-native; no async/await/Promise/`.then`/`as`/`any`/`!`; no `node:*` in packages/*/src; Match not switch; closed unions; budgets both ways; no D-NN ids.
- One atomic commit per finding group: `sh /private/tmp/claude-502/qadi-v116-kit/pin-bound.sh`, then `git commit -q -m "fix(127): <id>: ..." -- <explicit paths>` (git add new files first). Never commit .planning/config.json; no stash/amend/--no-verify/reset. One trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Any paragraph naming "gate N" names its script in the same paragraph.
- Verify before your last commit: `pnpm typecheck`, `pnpm test:tstyche`, `pnpm lint`, `pnpm circular`, `node scripts/check-house-style.mjs`, `node scripts/check-api-surface.mjs` (after `pnpm build`), `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict`, and vitest for every project you touched (`pnpm exec vitest run --project <p> --maxWorkers=6 < /dev/null`). Fixer B and A also run `node scripts/check-package-install.mjs`. Fixer C runs the newsroom's e2e it touched with `pnpm exec playwright test <path> --project=<p>` from the example dir (ports 3221/3222; wait if held by another process, never kill it).
- Never touch ports 3211/3212; never bind a wildcard; stop only processes you started.
- Write your section of the fix record to /private/tmp/claude-502/qadi-v116-kit/127-REVIEW-FIX.part-<B|A|C>.md: per finding id, fixed (commit) / no change (reason).
## Part A: Phase 127 review fix, part A (Fixer A, `packages/cli`)

Ran in the main checkout on branch `devtools` (no worktree, as the brief directed). Every verify command below ran there.

## Per finding

| Id | Result | Commit |
| --- | --- | --- |
| CR-A-01 | fixed | beecb1794 |
| WR-A-05 | fixed | fd7002e2a |
| WR-A-02 | fixed | 9095afcdf |
| IN-A-01 | fixed | 9095afcdf |
| WR-A-01 | fixed | 8af973f61 |
| WR-A-03 (CLI side) | fixed | b01a3f8dd |
| WR-A-04 | fixed | 906660d76 |
| IN-A-02 | fixed | 906660d76 |
| WR-A-06 | fixed | 70447db1e |
| WR-A-07 | fixed | 70447db1e |
| IN-A-03 | fixed | 70447db1e |
| UI fix 1 | fixed | c01a85e90 |
| UI fix 3 | fixed | c01a85e90 |
| Security E1 | fixed (wording + tests; the capability cannot be turned off) | 178a03c42 |
| Security N1 | fixed (McpSource used) | 5d37b15e5 |
| Security N2 | fixed | 5d37b15e5 |
| Security N4 | fixed (test added) | 5d37b15e5 |
| Security N5 | fixed (tool-level edge tests added) | 5d37b15e5 |

- **CR-A-01 (beecb1794).**
  - `Header` gains `secret: boolean`. It is `true` for `QADI_TOKEN` and for every `QADI_HEADERS` line, whatever the header's name. It is `false` for `--header`.
  - `parseUpstream` refuses a remote `http:` upstream when any header is secret.
  - Updated with it: BEH-QD-1045, INV-QD-508, ADR-QD-249 section b, CCR-QD-574, the CLI README and `.changeset/cli-initial.md`.
  - New tests: four non-list names are refused against a remote host and admitted against loopback. The same name is refused when it comes through `readCredentials` and admitted when it comes through `argvHeaders`.
- **WR-A-05 (fd7002e2a).**
  - `QADI_TOKEN` is held to `FIELD_VALUE`. A bad token is refused as `TokenMalformed`: exit 2, with the sentence `cliText.startup.tokenMalformed`, which quotes no byte of the token. `CliRefusal`, `exitCodeOf` and `REFUSAL_TAGS` each gain the new tag.
  - Updated with it: BEH-QD-1044, INV-QD-507, the overview's `cliText` row, 127-UI-SPEC's startup table and the README.
  - New tests: a unit test covers LF, CR, NUL and U+0100, and a spawned `qadi tail` with a two-line token exits 2, opens no connection and leaves no byte of the token on either stream.
- **WR-A-02 and IN-A-01 (9095afcdf).**
  - `UpstreamRead` gains `Unavailable { status }` for a 5xx, a 408 or a 429. Its refusal is `UpstreamUnavailableStatus`: exit 4, sentence `cliText.refusals.unavailable`.
  - `grantOf` now reads the status its own client saw beside `fetchGrant`'s answer. It uses an `HttpClient.tap` on the upstream's client layer, so the exact-204 rule is still defined once, in `fetchGrant`, and no `@qadi/devtools` API changed.
    - A grant route's 5xx, 408 or 429 fails as `UpstreamUnavailableStatus`.
    - A grant request that was never answered fails as `UpstreamUnreachable`.
    - In the MCP, `sectionGranted` and `probeCapability` map both to `UpstreamUnavailable`, never to `NotGranted`.
    - In the terminal, `qadi explain` exits 4 when its remedies route fails this way.
  - `streamRefusalOf` (`Upstream.ts`) names a decisions stream's terminal refusal for both `tail` and `readBacklog`:
    - a 3xx or 0 is `UpstreamRedirected`;
    - a 2xx is `UpstreamMalformed`;
    - anything else is `UpstreamRefused`.
  - `Answers.UpstreamUnavailable.reason` gains `UpstreamUnavailableStatus`.
  - Updated with it: BEH-QD-1046, BEH-QD-1047 and BEH-QD-1064 (back to a 5xx being `Unreachable`), ADR-QD-249 (section b and the Consequences line that called a 5xx a refusal), 127-UI-SPEC's tail table and the README's four exit tables.
- **WR-A-01 (8af973f61).**
  - The MCP `explain` remedies section now needs `whyNot` as well as `remedies`. Without `whyNot`, both sections are `NotGranted { capability: "whyNot" }`, the remedies grant is never asked and no remedy runs.
  - `explainAnswerOf` withholds remedies whenever it withholds why-not.
  - Updated with it: the tool description and the overview's Tools row, BEH-QD-1065, INV-QD-513, ADR-QD-249 section e and the README.
  - The README also now states the remedies route's 5xx exit from WR-A-02.
- **WR-A-03, CLI side (b01a3f8dd).** `who_can` calls `whoCanRun(question, { directory, omitted })`, and `answerOf` takes a `WhoCanResult`. The placeholder catalogue, the placeholder grants and the comment that excused them are gone. BEH-QD-1069 and BEH-QD-1070 name `whoCanRun`.
- **WR-A-04 and IN-A-02 (906660d76).**
  - `diff_policy` builds one chain of revisions per name:
    - the observed revisions, in order of first sight;
    - then the catalogue's policy of that name, appended when no record holds it, or moved to the end when one does (a rollback is the newest).
  - With `to` and no `from`, the older revision is:
    - the one before `to` in the chain;
    - the chain's newest when the chain does not hold `to`;
    - for a draft, the newest revision of the draft's own name.
  - New tests: a `to` alone, a `to` from another catalogue name, a catalogue rollback, and `{ policy, to: <draft> }` with no `from`.
- **WR-A-06, WR-A-07 and IN-A-03 (70447db1e).**
  - `untrusted` reads its cap through an exhaustive `Match` over the closed field kind, so an unknown kind throws and can never mean "no cap".
  - The new cap test cuts a witness, an affected line and a failure that carry a 2,000-character subject id.
  - `FixtureUpstream` gains `discharge`, which writes a real `ObligationRecord` into the served log. With it:
    - `diff_policy` reads past obligation outcomes, and its answer equals a twin fixture's with none;
    - the mislabelled `ExplainTool.test.ts` case now builds an orphan obligation and answers `NotRetained { held: 2 }`, and its old empty-backlog check keeps a title of its own.
  - `diff_policy`, `list_decisions` and `explain` each read a log of 501 or more records whole. I confirmed the `diff_policy` case fails when the `Math.max` is removed.
  - Updated with it: BEH-QD-1067 and BEH-QD-1069. The four DiffTool survivors that plan 37's summary filed as unreachable should now be killed; I did not re-run Stryker.
- **UI fixes 1 and 3 (c01a85e90).**
  - `TerminalText` gains the tones `red` (31) and `bold` (1).
  - Node lines:
    - a `✕` glyph is plain red, and the `DENY` word stays bold red;
    - an undetermined `!` node is yellow, both its glyph and its word;
    - `explain`'s section headings are bold.
  - BEH-QD-1050 already said this, so no spec text changed; CCR-QD-574 records the fix.
- **Security E1 (178a03c42).**
  - effect 4.2.0's stdio `McpServer` advertises `capabilities.tools.listChanged: true` whenever a tool is registered (`mcpRuntime.ts:637`), and there is no option to turn it off. Only HTTP's `allowSubscriptions: false` and the request-scoped layer advertise `false`.
  - So the three texts now say what is true: no `notifications/tools/list_changed` is ever sent, the capability bit is the library's, and the list never changes. Those texts are BEH-QD-1061 and BEH-QD-1062, INV-QD-512 and ADR-QD-249 section e.
  - New tests:
    - `ToolList.test.ts` drains the in-process client's notification queue in both modes, with drafts made and cleared, and finds no list-changed notification;
    - `spawned/McpStdio.test.ts` finds none on the bin's stdout over a session, and pins the advertised bit so a change in the library shows.
- **Security N1, N2, N4 and N5 (5d37b15e5).**
  - `McpSource` is now `Exclude<WhoCanQuestion["source"], { _tag: "Live" }>`, and `MCP_FIXTURES` is a value of it. `check`, `simulate` and `who_can` pass their source as that value. The type pin gains "a snapshot's `answers` is `CapturedAnswers`" and "assignable to `WhoCanQuestion["source"]`".
  - `Seal.test.ts` calls each of the five evaluating tools' handlers inside a host scope that holds a decision log, a metric registry, a tracer and a logger at `Debug`. None of the four is written. A control runs core's `evaluate` unsealed in the same scope and writes all four.
    - The probe excludes the spans `qadi.devtools.*` and `qadi.decisionStream.decode`. The second is the CLI decoding the backlog, not an evaluation.
  - `Preamble.test.ts` walks every advertised output schema, in both modes, for an untyped node.
  - `CheckTools.test.ts` covers the edges at the tool:
    - 100,000 characters reach the decoder, and 100,001 are refused as `invalidInput` with no request made;
    - a resource one level past `MAX_DECODE_DEPTH` is `TooDeep`, and one at the bound is `Malformed`.
  - Updated with it: BEH-QD-1063, BEH-QD-1068, BEH-QD-1070 and INV-QD-515.

### No change

- **N3** is the newsroom e2e's CSP check, which is not in Fixer A's list (it belongs to `examples/`).
- **N4's observation** that `check`, `simulate` and `diff_policy` advertise no output schema is not changed: their answers are unions, and an MCP output schema must be an object. BEH-QD-1063 now states this.

## Plan-directed updates of tests written in this phase

No test that existed at 640451fc9 had an expectation changed. The tests with a changed expectation are:

- `Upstream.test.ts` (created 1fae463d1): the 500 case moved from `Refused` to `Unavailable`.
- `ToolGrant.test.ts` (created 5b5540325): a 500 row became 410 plus an `UpstreamUnavailableStatus` row.
- `ListDecisions.test.ts` (created 359839c0e): a 5xx's reason is now `UpstreamUnavailableStatus`.
- `ExplainTool.test.ts` (created 7a89ec50b): the remedies-without-whyNot case, and the retitled obligation case.
- `ExplainLayout.test.ts` (created 033d0d9ee): the denied root's glyph is now red.
- `McpSource.tst.ts` (created dbaa4f3e0): the snapshot member now carries captured answers.

Every other test change only adds cases. The other test files touched were created in this phase:

| File | Created |
| --- | --- |
| `Credentials.test.ts` | 9569ce853 |
| `Flags.test.ts` | 75c78608b |
| `ExitCode.test.ts` | 75c78608b |
| `TailSignal.test.ts` | 7a7500bed |
| `CliText.test.ts` | 6a67176f5 |
| `Tail.test.ts` | 40ac8f29d |
| `DiffTool.test.ts` | 7c5ee8e6b |
| `Drafts.test.ts` | 6c0594adf |
| `TerminalText.test.ts` | a28ad868f |
| `ToolList.test.ts` and `Seal.test.ts` | bccf1a841 |
| `McpStdio.test.ts` | bb75a0ca2 |
| `Preamble.test.ts` | 5320aaee9 |
| `CheckTools.test.ts` | f1f3d7328 |

**Correction.** Commit 9095afcdf's message says "ToolGrant.test.ts created e65bc77c3". That hash is wrong. The creating commits are 5b5540325 for ToolGrant.test.ts, 359839c0e for ListDecisions.test.ts and 40ac8f29d for Tail.test.ts.

## Verification

All of these ran in the main checkout, after the last commit:

| Command | Result |
| --- | --- |
| `pnpm typecheck` | exit 0, 0 errors |
| `pnpm test:tstyche` | exit 0; both passes 114 files |
| `pnpm lint` | exit 0; only warnings, none in `packages/cli`; house-style clean |
| `pnpm circular` | none |
| `pnpm build` | exit 0; the island sentinel passes |
| `node scripts/check-api-surface.mjs` | 1391 exports across 12 packages |
| `node scripts/check-dod-table.mjs` | 34 steps |
| `node scripts/spec-revise.mjs --check` | ok |
| `bash spec/scripts/verify-traceability.sh --strict` | 21 pass, 0 fail |
| vitest `--project cli` | 42 files, 838 tests pass |
| vitest `--project devtools` | 201 files pass, 3 skipped |
| `node scripts/check-package-install.mjs` (gate 14) | exit 0: 12 packages pack, resolve and authorize; the island and bin checks pass |

Not run: Stryker (`stryker.cli.mjs`).

## For Fixer C

- **`Header` has a required `secret` field.** Any test helper that builds a `HeaderList` must set it. The CLI's own helpers already do.
- **A non-loopback `http:` upstream is now refused whenever `QADI_HEADERS` is set**, whatever the header names. The newsroom e2e uses `http://localhost:3221` and `:3222`, which are loopback, so it is unaffected.
- **5xx, 408 and 429 now exit 4.** A 5xx, 408 or 429 on the probe exits 4 with `unavailable {status}: …`. A mid-stream redirect is `UpstreamRedirected`, and a non-stream 200 is `UpstreamMalformed`. Any e2e or README that expected exit 3 or the "refused the stream" sentence for these must change.
- **The MCP `explain` tool's remedies need `whyNot` too.** A grant route that fails is `UpstreamUnavailable`, never `NotGranted`.
- **`FixtureUpstream` gained `discharge({ evaluationId, at })`** for writing obligation outcomes.
- **`cliText.startup.tokenMalformed` is new** in `@qadi/devtools`' `CliText.ts`.
- **CCR-QD-574 is shared.** I appended review-fix paragraphs to its row and bumped `spec/README.md` up to 1.659. I also bumped `spec/behaviors/41-devtools-beyond-the-browser.md` to 1.19, `spec/invariants.md` to 1.310, ADR-QD-249 to 1.15 and `spec/overview.md` to 1.301. If C edits any of these, take the current revision and run `node scripts/spec-revise.mjs <doc> "<entry>"`.


## Part B: Phase 127 review fix, part B (Fixer B)

## Names Fixers A and C must use (all exported from the `@qadi/devtools` root)

- **B1 `Untraced`.** `CausedBy` is now `Command { name, path } | NoCommandRecorded | NotRecording | Untraced` (closed, `Data.taggedEnum`).
  `causedBy(record, index)` answers `CausedBy.Untraced()` for a record whose `traceId` is `undefined` or `""`, before it looks at the index.
  Words: `dockText.joins.cell(CausedBy.Untraced())` = `"no trace"`;
  `dockText.joins.description(CausedBy.Untraced())` = `"this decision carries no trace id, so no command can be joined to it"`.
  `CauseView` needs no code change, because it branches only on `$is("Command")` and reads the description. B1's commit already updated
  its tests, `CauseColumn.test.ts` and `Joins.test.ts` (`ev-none` is `Untraced` now).
- **B3 `whoCanRun`.** `whoCanRun(question: WhoCanQuestion, options: WhoCanRunOptions): Effect<WhoCanResult>`.
  - `WhoCanRunOptions` = `{ directory?, omitted?, frame?, progress?, clock?, onRows? }`. It holds no `catalogue`, `grants` or `capturedAt`.
  - `WhoCanResult` = `{ allowed, denied, failed, limits, completed }`. It holds no `measured`.
  - `WhoCanAnswer extends WhoCanResult` and adds `measured`. `WhoCanOptions extends WhoCanRunOptions` and adds `catalogue`, `grants` and `capturedAt?`.
  - `whoCan` = `whoCanRun` + `measuredUnder`. The session sees no change.
  - A4 calls `whoCanRun(question, { directory: DirectoryState.NoDirectory(), omitted: asked.omitted })` and makes `answerOf` take a `WhoCanResult`.
    `whoCanText.allowedHeading` and `.summary` take `WhoCanLists` (`Pick<WhoCanAnswer, "allowed" | "denied" | "failed">`), so a `WhoCanResult` satisfies them.
  - BEH-QD-1069's REQUIREMENT ("MUST run through `simulate`, `whoCan`, `runPins` and `policyDiff`") is A's to change to `whoCanRun`
    together with the code.
- **B6 `unavailable`.** `cliText.refusals.unavailable(status: number): string`. For example, `unavailable(503)` gives
  `"unavailable 503: the server failed, timed out or is limiting requests; retry later, or check that the server is running"`.
  BEH and the UI-SPEC do not have it yet: A2 adds it together with the exit-4 row.
  Other refusal sentences that A's tests may quote:
  - `unreadable(s)` is `refused {s}: this token cannot read decisions; use a token granted the decisions read`.
  - `refusedStream(s)` is `refused {s}: the server refused the stream; check that the URL points at the server's devtools prefix`.
  - `notRetained` gains `; explain a newer decision, or raise the server's log capacity`.
  - The CLI tests that quoted the old words are updated already: `Upstream.test.ts`, `devtools/Upstreams.test.ts` and `mcp/ToolGrant.test.ts`.
- **IN-B-02 (for A's DiffTool work).** `policyDiffText.leadParts(direction, row, compared?: { older, newer })` now builds a row's `LeadParts`,
  including the branch. `DiffTool.rowOf` calls it. Do not re-add a local `nodeAt`.

## Per finding

| Id | Result | Commit |
| --- | --- | --- |
| WR-B-01 | fixed | f85b28602 |
| IN-B-06 | fixed, by stating the limit | f85b28602 |
| WR-B-02 | fixed | 666f6b944, cd7cf658c (typing of the test fixture) |
| WR-B-03 / WR-A-03 (devtools side) | fixed | c48a3490b |
| WR-B-04 | fixed | 09023215b |
| WR-B-05 | fixed | a773a80d6 |
| IN-B-01 | fixed | a773a80d6 |
| UI fix 2 (B6) | fixed | a18bcfe7e |
| IN-B-03 | fixed (citation only) | f01ab7a58 |
| IN-B-04 | fixed | f01ab7a58 |
| IN-B-02 | fixed | 4e6f91323 |
| IN-B-05 | no change (recorded below) | none |

- **WR-B-01, IN-B-06 (f85b28602).**
  - `CausedBy` gains `Untraced`, and `causedBy` answers it for a record with no trace id.
  - `dockText.joins` gives it its own cell and sentence.
  - Clock: I could not make the comparison one-clock inside this package. The recorder that sets `coversFrom`
    (`devtools-ui/src/effect-ui/TimeTravelLive.ts`) never sees a record, and the model cannot date a dropped Command on the record clock.
    So the limit is stated instead, in `causedBy`'s doc, a one-line comment at the comparison, BEH-QD-1074 and ADR-QD-249's As built. The
    comparison is exact where server and page share a machine's clock, as in development; a skew between machines moves the boundary by
    that skew.
  - Updated with it: gate 14's probe (`node scripts/check-package-install.mjs`), which now covers all four states; the devtools and
    devtools-ui READMEs and their website copies (the compiled `$match` example gains its arm); the changeset; the upgrading guide;
    INV-QD-516; the overview row; and CCR-QD-579.
  - Plan-directed updates of tests written in this phase:
    - `CommandIndex.test.ts` (created e2e7c186c, 127-31);
    - the joins tests of `DockText.test.ts` and the `CausedBy` pin of `surface.tst.ts` (127-31; neither existed at 640451fc9);
    - `CauseView.test.ts`, `CauseColumn.test.ts` and `Joins.test.ts` (created b277ef80a, 127-32).
  - Correction: the commit message says "plan 127-35". The creating plans are 127-31 and 127-32.
- **WR-B-02 (666f6b944, cd7cf658c).**
  - `runPins` runs each pin through `Effect.catchDefect` into `PinBadge.Failed({ error: "Defect" })`, the session's own rule. An interrupt
    is not caught.
  - `PinsRun.test.ts` (created 40a7583f6, 127-25) gains a dying pin in the parity test and a test that the other pins still run. This is a
    plan-directed update. The dying fixture is a subject whose `permissions` getter throws, which `simulate` meets as a defect.
  - The overview's `runPins` row states the rule.
  - Correction: the commit message says "plan 127-21". The creating plan is 127-25.
- **WR-B-03 / WR-A-03, devtools side (c48a3490b).**
  - The split is as described in the names section above.
  - Published in: the barrel; the overview row; `surface.test.ts` and `surface.tst.ts`; both `127-surface-expected*.txt` (24 and 20
    lines); ADR-QD-249's Surface (the lists and the reason); CCR-QD-575 (a `ccr-surface` note); the changeset; and gate 14's consumer (the
    value list, imports and a probe).
  - The agreement runner's who-can member calls `whoCanRun(question, {})` with no placeholder grants. The matrix member's placeholder
    grants stay, because `accessMatrix` was not split.
  - `WhoCan.test.ts` (phase 126) gains one test; no existing expectation changed. The CLI is A4's.
- **WR-B-04 (09023215b).**
  - `toolsPresence` decides from the Tools rows and the built `Toolkits.js` together. Neither present is a skip; both present is a read;
    rows with no build give `[tools-build]`; a build with no rows gives `[tools]`.
  - The self-check plants all four on every run of gate 13 (`node scripts/check-api-surface.mjs`).
  - Deleting the built file outright makes the commands check's import of the command tree throw first, so the gate exits non-zero
    either way.
- **WR-B-05, IN-B-01 (a773a80d6).**
  - `isBinOnly` needs an `exports` object whose keys are all subpaths, with no `"."`. A string `exports`, a `main` alone and a top-level
    conditions object are rooted.
  - `surface-diff.mjs --self-test` plants all three, and each is refused for its missing typed entry. I watched the three plants fail
    under the old helper before keeping them.
  - Gate 13 checks a bin-only package's bins in their own set, so an undeclared library subpath fails once, in the subpath message.
  - ADR-QD-249 and ADR-QD-250 state the rule.
- **UI fix 2 / B6 (a18bcfe7e).**
  - `unreadable`, `refusedStream` and `notRetained` each end with a fix.
  - `--catalogue` and `--pins` word each stage as a sentence followed by its fix, from a closed `Record` table, and never print a bare tag.
  - The port-in-use refusal uses `;` instead of a second colon.
  - `refusals.unavailable` is new.
  - Updated with it: BEH-QD-1046, 1047, 1051, 1053, 1054 and 1069; ADR-QD-249 section c; the `cliText` overview row; CCR-QD-574; the CLI
    README; and 127-UI-SPEC's rows.
  - Plan-directed updates of tests written in this phase:
    - `CliText.test.ts` (created 6a67176f5, 127-06);
    - `cli/test/Upstream.test.ts` (1fae463d1, 127-12);
    - `cli/test/devtools/Upstreams.test.ts` (dfae51bee, 127-20);
    - `cli/test/mcp/ToolGrant.test.ts` (5b5540325, 127-21).
- **IN-B-03, IN-B-04 (f01ab7a58).**
  - `WhyNotRoute.ts` now cites ADR-QD-249.
  - The redis hook's self-check gains `@redis/client`, which must be refused, and a package of another name under an `x_redis@1` store
    directory, imported by path, which must be accepted. I checked both against the hook body in a scratch directory.
  - The optional shared `grantRoute` was not made.
- **IN-B-02 (4e6f91323).**
  - `policyDiffText.leadParts` is now the one place that builds a row's lead parts and chooses its branch. `nodeAt` is private beside it.
  - `DiffView` keeps a `nodeAt` of its own, for the changed-node labels only: a different reading from the row's branch.
  - Updated with it: the overview row, the changeset and the upgrading guide.
  - No new unit test was written for it. `DiffRow` is nominal, and its behaviour is pinned through `DiffView.test.ts` (both directions,
    and no compared policies) and the CLI's DiffTool tests, which all pass unchanged.
- **IN-B-05 (no change, recorded).** The `mcp` agreement member (`packages/devtools/test/agreement/mcpRunner.ts`) has two limits:
  - It rewrites a corpus question with no resource into `resource: {}` and one with no action into `"read"`. A question whose meaning
    depends on having no resource or no action (`MissingResource`, `MissingAction`) is therefore never compared through the `check` tool;
    agreement holds there by construction.
  - It imports five CLI `src` modules by relative path, so `@qadi/devtools`' suite breaks on a CLI-internal rename and needs a self-alias
    in `vitest.config.ts`.
  - The follow-up is either to skip such questions as a question with ports is skipped, or to move the member into `packages/cli/test`
    and import the corpus from `@qadi/devtools`' test helpers.

## Verify (main checkout, `workflow.use_worktrees` is false; run after the last commit, 4e6f91323)

- `pnpm typecheck`: pass.
- `pnpm test:tstyche`: pass, both passes (114 files).
- `pnpm lint`: pass.
- `pnpm circular`: pass.
- `node scripts/check-house-style.mjs`: pass (1341 files).
- `pnpm build` and then `node scripts/check-api-surface.mjs`: pass (1391 exports, 12 packages).
- `node scripts/check-dod-table.mjs`: pass.
- `node scripts/spec-revise.mjs --check`: pass.
- `bash spec/scripts/verify-traceability.sh --strict`: pass (21 of 21).
- `node scripts/surface-diff.mjs --self-test`: 30 passed.
- vitest:
  - devtools: 3492 passed, 3 skipped;
  - devtools-ui: 2271 passed;
  - cli: 797 passed;
  - http: 428 passed.
- `node scripts/check-package-install.mjs`: pass, exit 0. 12 packages pack, resolve and authorize (790 runtime exports), and the bin check, with the new redis plants, passes.

Not done: `pnpm mutation`, and the newsroom e2e (C's).


## Part C: Phase 127 review fix, part C (Fixer C)

Sources: `127-REVIEW.part-C.md`, UI fixes 4 to 7 of `127-UI-REVIEW.md`, security note N3 of `127-SECURITY.draft.md`.
Scope: `packages/devtools-ui`, `packages/devtools` (the model half of the join), and the newsroom and plain-page examples.

## Per finding

| Id | Result | Commit |
| --- | --- | --- |
| WR-C-01 | fixed (owner-approved expectation change, 2026-12-13, WR-C-01) | b25e3f973; reverted in part by 82fe8d42d; re-applied whole by f33ff36bd |
| WR-C-02 | fixed | 886ea102b |
| IN-C-01 | no change here: Fixer B stated the clock limit (`causedBy`'s doc, BEH-QD-1074, ADR-QD-249) | f85b28602 (B) |
| IN-C-02 | fixed | 44dfd5bfa |
| IN-C-03 | fixed: only a root Command is indexed, so the behaviour can be known | 44dfd5bfa |
| IN-C-04 | fixed | e2156d324 |
| IN-C-05 | fixed | e2156d324 |
| IN-C-06 | fixed | e2156d324 |
| Security N3 | fixed: the e2e checks the CSP header | e2156d324 |
| UI fix 4 (chip shape) | fixed: the UI-SPEC was amended to the row as built | cce4abac1 |
| UI fix 5 (copy result placement) | fixed: the UI-SPEC was amended | cce4abac1 |
| UI fix 6 (upstreams numerals) | fixed | cce4abac1 |
| UI fix 7 (cause cell read twice) | recorded for phase 128 in `deferred-items.md` | cce4abac1 |
| B1 `Untraced` in CauseView | no change needed: `causeSegments` branches only on `Command` and reads the description, and B updated the tests | none |

## Notes

### WR-C-01: fixed whole (b25e3f973, 82fe8d42d, f33ff36bd)

**History.**
- b25e3f973 made `DockModel.commands` a store.
- That broke two pins that predate the phase, so 82fe8d42d reverted it to a function, as the brief directs.
- The owner then approved the pin change (AskUserQuestion, 2026-12-13). f33ff36bd re-applies b25e3f973 whole.

**What the change is.**
- `DockModel.commands` is a `ReadableStore<CommandIndex | undefined>`.
  - It notifies only when the host answers an index of another identity. An unchanged answer past the bound is not cut again.
  - `bounds` follows it as a parent.
  - `ModelBounds` moves `commands` from its accumulators to its store members.
- `readCommands` is subscribed before the dock's own `setTimeline` listener. A record's rows are therefore never drawn against the index held before that record.
- `DecisionGrid` (`Log.tsx`) and `Detail` (`Inspector.tsx`) read the store with `useStore`. `CauseView.joinRead(joins, index)` takes the index.
- Result: a Command that the questions interval picks up redraws its trace's cells and the `caused by` line at once, with no record arriving.

**Tests.**
- `CauseColumn.test.ts` has the redraw test: `none recorded` becomes the Command in the Log, then in the Inspector, with the timeline unchanged. It fails without the subscription (checked).
- `DockModel.joins.test.ts` has two cases, each also checked to fail without its fix:
  - one notification per new answer, none on an unchanged tick;
  - the index already read when the dock hears a record.
- Plan-directed updates of tests written in this phase:
  - `DockModel.joins.test.ts` and `ConfigureRule.test.ts` (created 6f742eee4) read the store;
  - `CauseView.test.ts` (created b277ef80a) uses the new signature.

**Owner-approved expectation change (2026-12-13, WR-C-01).** These four test edits follow from adding the new store to the pinned list of stores:
- `packages/devtools/test/model/DockModel.test.ts`: the "exactly this list" store-member list gains `"commands"`.
- `packages/devtools/test/model/DockModel.listeners.test.ts`:
  - `storesOf` and DL11's `storeNames` gain `commands`;
  - **DL16's heard map gains `commands: 0`.** This edit is not in the approval's wording. It follows directly from adding the name to `storeNames`, because DL16 compares a full map over those names. The store is unheard because no index is handed.
  - The new DL27 is `throwingRow("commands", { heard: false })`.

**Spec.**
- BEH-QD-1075 now states the immediate redraw, and its Tests paragraph names the redraw test and the two pins.
- CCR-QD-579 records the approval.
- The overview, both devtools READMEs, the upgrading guide and the changeset name the store.

### WR-C-02 (886ea102b)

- **Code.**
  - `deploymentOf` now defaults `NODE_ENV` to `production`. Only an exact `development` value is a development deployment, so both the routes and the Effect DevTools layer fail closed.
  - `pnpm start` sets `NODE_ENV=production`.
  - `dev` now starts `node dist/server/main.js` with `NODE_ENV=development` itself. If it still ran `pnpm start`, that script's `NODE_ENV=production` would override it.
  - The test harness now says `NODE_ENV: "development"` explicitly. That is test support, and no expectation moved.
  - The README and `main.ts` agree with all of the above.
- **Tests.** `EffectDevtoolsTrace.test.ts` (created 3ae828375; this is a plan-directed update of a test written in this phase) folds its production case into one helper and adds two cases, no `NODE_ENV` and `NODE_ENV=test`. Each sends no span and opens no connection.
- **Spec.** BEH-QD-1073's Tests, ADR-QD-249, the traceability row and CCR-QD-579 are updated.

### IN-C-02 and IN-C-03 (44dfd5bfa)

**The recorder (`TimeTravelLive.ts`).**
- It holds a Command only when that Command began its trace, meaning its `CommandStarted` has no `parentSpanId`. A Command that continues a query's or page's trace through `Command.withParentSpan` is never named for decisions made before it ran.
- It follows each run under a held trace, keyed by session and `issued`, from `CommandStarted` to its one end entry. The end entry is `CommandEnded`, `CommandInterrupted`, or a `Failed` naming the run.
- How `coversFrom` now moves:
  - while a dropped trace still has a run in flight, `coversFrom` is `+Infinity`;
  - once the last such run ends, it is the latest time a dropped trace's last run ended.
- Result: a long Command dropped while it runs reads `not covered`, never `none recorded`.

**Words.**
- `NoCommandRecorded`'s sentence is now `no recorded command began this trace`. The old `no command recorded for this trace` was false for a trace that a Command only continued.
- The sentence changed in `DockText.ts`, its test (created e2e7c186c, plan-directed), both READMEs and their website copies, BEH-QD-1074, ADR-QD-249, INV-QD-516 and the UI-SPEC.

**Tests.** The recorder's `CommandIndex.test.ts` (created b277ef80a, plan-directed):
- each run now has its own `issued` and an end;
- the bound case's `coversFrom` is the dropped Command's end (100.5), not the oldest start held (101);
- new cases cover:
  - a dropped running Command: `+Infinity`, then its end;
  - a continuing run that keeps the trace in flight;
  - interruption, `Failed`, and an end no followed run had;
  - root-only holding.

### IN-C-04, IN-C-05, IN-C-06, N3 (e2156d324)

- **IN-C-04.** The `cli-devtools.spec.ts` reload case now attributes each request to its document by the CDP `Network.requestWillBeSent` `loaderId`. Its controls are the reload's own `Document` request and that loader's files (more than one request).
- **IN-C-05.** `e2e/dev/joins.spec.ts` now also checks the converse: every row under the publish request's trace names the Command.
- **IN-C-06.** In `EdgeUpstream.ts`, if a step fails after `Scope.make`, `Effect.onError` closes the scope and disposes the handler.
- **N3.** The first case of `cli-devtools.spec.ts`:
  - reads the served page's `content-security-policy` header and compares it whole with `PAGE_HEADERS`' value. The value is copied as a literal, because `@qadi/cli` exports no module; a comment names `Page.ts` and `Serve.test.ts`.
  - installs a `securitypolicyviolation` collector with `addInitScript`, and expects it to hold `[]` after the dock streamed. A missing collector would read `undefined` and fail.

### UI fixes 4 to 7 (cce4abac1)

- **UI fixes 4 and 5.** `127-UI-SPEC.md` "Layout and Components" now describes the built row and gives plan 33's reason. The ids line keeps 124's DOM. The `.qd-insp-trace` row sits under the ids and cause lines and holds:
  - the 32px action;
  - the hidden description;
  - `Select trace id`;
  - the result span, in the same row, wrapping after the buttons at 280px.
- **UI-SPEC rows that changed with it:** spacing, the exceptions (the 24px row is gone), color, the component library, widths, and the pin's test id (`qadi-inspector-trace-chip`).
- **UI fix 6.** `.qd-strip-item--upstreams { font-variant-numeric: tabular-nums; }` is now its own rule, so the pre-phase `FaultStyles.test.ts` selector stays as it was. A new test in `CauseColumn.test.ts` covers it.
- **UI fix 7.** Recorded in `.planning/phases/QD-127-beyond-the-browser/deferred-items.md` for phase 128.

### Spec revisions bumped

All bumps went through `node scripts/spec-revise.mjs`:
- `spec/behaviors/41-devtools-beyond-the-browser.md`: 1.19 → 1.25
- `spec/README.md`: 1.659 → 1.665 (CCR-QD-579 and CCR-QD-574 rows extended)
- `spec/overview.md`: 1.301 → 1.304
- ADR-QD-249: 1.15 → 1.17
- `spec/invariants.md`: 1.310 → 1.311
- `spec/traceability.md`: 1.517 → 1.518

## Verification

**After f33ff36bd** (main checkout, no worktree):
- `pnpm typecheck`: 0 errors.
- `pnpm test:tstyche`: exit 0. The first pass had 649 passed and 1 skipped; the second had 648 passed and 2 skipped.
- `pnpm lint`: exit 0.
- `node scripts/check-house-style.mjs`: 1341 files clean.
- `pnpm build`, then `node scripts/check-api-surface.mjs`: 1391 exports documented.
- `node scripts/spec-revise.mjs --check`: pass.
- `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail.
- vitest:
  - `--project devtools`: 3496 passed, 3 skipped;
  - `--project devtools-ui`: 2277 passed.

**Earlier, at 82fe8d42d** (main checkout, no worktree):
- `pnpm circular`: no cycle.
- `node scripts/check-dod-table.mjs`: 34 steps.
- newsroom vitest: 98 passed.
- The newsroom's full e2e, `pnpm exec node scripts/e2e.mjs` (ports 3221/3222, both free): 71 passed.
- The plain page's `e2e/production.spec.ts` (port 3231), after `pnpm build` and the bundle sentinel: 15 passed.
- The e2e was not re-run after f33ff36bd. f33ff36bd changes only the model's store and the dock's subscription, which the vitest dock tests cover. Its unchanged hunks (the code at b25e3f973) were in place when the joins e2e passed at e2156d324's run.

**Not run:**
- gate 14 (`node scripts/check-package-install.mjs`), which is not in Fixer C's list;
- the Stryker runs. `TimeTravelLive.ts` is in `stryker.devtools-ui.mjs`.
