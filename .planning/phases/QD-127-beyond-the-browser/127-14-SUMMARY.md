---
phase: QD-127-beyond-the-browser
plan: 14
subsystem: cli
tags: [tail, sse, terminal, drops, filters, ndjson, mutation-floor]

requires:
  - phase: QD-127-beyond-the-browser
    provides: the upstream client and probe (plan 11), the fixture upstream and secret search (plan 12), terminalSafe and the hostile corpus (plan 13), cliText, logLine and the dock's filters (earlier plans)
provides:
  - "qadi tail <url>: the backlog's tail, then the live stream, one terminal-safe line per record"
  - "tailLine, stateLineOf, TailState, clockText: the pure layout of a row and of a state line"
  - "styled(tone, text, canColor): the CLI's one SGR table"
  - "sourceFromStream's onRetry option"
  - "FixtureUpstream.decide, cutStreams and capacity; stdioCapture; CliTestServices"
affects: [127-15 explain, the MCP plans, the devtools proxy plan]

actuals:
  tokens: 56000
  tasks: 3
  commits: 5
plan_head_before: b762a2e06656d8dafcc36515d9698f133db103ee
plan_head_after: 785bf20af8223a5d52505f0d6526be1cd071ffd5

tech-stack:
  added: []
  patterns:
    - "state lines on stderr through one queue and one printer fiber, so a retry never interleaves mid-line with a record"
    - "a record that reaches the reader twice prints once, by a bounded set of (tag, environment, evaluation id, at)"
    - "a closed tone table indexed by Tone; colour only when canColor is true, read once per run"

key-files:
  created:
    - packages/cli/src/Tail.ts
    - packages/cli/src/TailLine.ts
    - packages/cli/test/Tail.test.ts
    - packages/cli/test/TailLine.test.ts
  modified:
    - packages/cli/src/Program.ts
    - packages/cli/src/TerminalText.ts
    - packages/cli/src/Bounds.ts
    - packages/cli/bin/qadi.ts
    - packages/cli/README.md
    - packages/cli/test/CliTestLayer.ts
    - packages/cli/test/Program.test.ts
    - packages/cli/test/support/FixtureUpstream.ts
    - packages/cli/test/support/SecretSearch.ts
    - packages/devtools/src/model/StreamSource.ts
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/test/model/StreamSource.test.ts
    - packages/devtools/test/model/CliText.test.ts
    - spec/overview.md
    - spec/behaviors/27-devtools-timeline.md
    - spec/behaviors/41-devtools-beyond-the-browser.md
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "tail runs source.read itself and folds records into its own timeline (ingestAll, a seen-key set) instead of makeTimelineFeed, so each entry prints once as it appears and the backlog is the source's own prelude."
  - "The drop ledger is built in Tail.ts (ledgerOf): fromSource's is package-private. serverQueue Exact, disconnectGap as the source reports it, clientRing and backgrounded Exact 0; a drops line prints only when describeDrops' text changes."
  - "sourceFromStream gains an optional onRetry({ delay, lastEventId }), called once per retry before the wait and never for a refusal, because neither the delay nor the resume id is observable from outside the source and the line must state them truthfully."
  - "In --json mode each record is judged as its own one-row timeline by the dock's filters, because a line is one record; in human mode the filters judge timeline entries, so an obligation outcome pairs with its decision first."
  - "--backlog is bounded 0 to 10000 (MAX_BACKLOG, the most a devtoolsServer log retains); the timeline is as deep as the backlog asked for."
  - "A write failure on stdout or stderr (a closed pipe) is a defect, Effect.catch(Effect.die), because no designed exit code says the reader went away; Effect.orDie is refused by the house rule on evaluation paths."
  - "The retry line states whole milliseconds: CliText rounds the source's jittered delay."

requirements-completed: [DVCLI-01]

coverage:
  - id: D1
    description: "qadi tail prints a real denial's line on stdout in the UI-SPEC layout and the read and backlog states on stderr, then stops with 'stopped' on an interrupt"
    requirement: DVCLI-01
    verification:
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#qadi tail prints one denial's line on stdout and its states on stderr, then stops on an interrupt"
        status: pass
    human_judgment: false
  - id: D2
    description: "The three backlog sentences, the last-n rule, --backlog 0, and the usage bound on --backlog"
    requirement: DVCLI-01
    verification:
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#the backlog"
        status: pass
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#usage"
        status: pass
    human_judgment: false
  - id: D3
    description: "Exit 3 for 401, 403, a 302, no diagnostics route and a stream refused after a granted read; exit 4 for a closed socket; exit 5 for a 200 that is not the wire"
    requirement: DVCLI-01
    verification:
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#refusals and their exit codes"
        status: pass
    human_judgment: false
  - id: D4
    description: "A cut stream states the retry and the resume point in whole milliseconds, reconnects, prints no record twice, and a gap is worded by describeDrops and never reads 0 dropped"
    requirement: DVCLI-01
    verification:
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#a connection that drops"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/StreamSource.test.ts#onRetry hears the wait and the resume id before the wait starts"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/CliText.test.ts (disconnected rounds to whole milliseconds)"
        status: pass
    human_judgment: false
  - id: D5
    description: "--verdict, --environment and --text hide lines in the backlog and live; --json writes one stored record per line that decodes through the sink codec, with no escape byte, and keeps states on stderr"
    requirement: DVCLI-01
    verification:
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#filters"
        status: pass
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#--json"
        status: pass
    human_judgment: false
  - id: D6
    description: "Every HOSTILE_STRINGS entry prints with no control byte on one line within the cell cap; colour on writes no escape but the CLI's own; a 64-point subject is whole and a 65-point one ends in an ellipsis; a run with a token writes it nowhere"
    requirement: DVCLI-01
    verification:
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#hostile record text"
        status: pass
      - kind: integration
        ref: "packages/cli/test/Tail.test.ts#secrets"
        status: pass
    human_judgment: false
  - id: D7
    description: "tailLine's layout byte for byte, blank cell, a NO DECISION row that shifts only itself, the erased mark within the cap, the evaluation id whole, colour per verdict, and every state line"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/TailLine.test.ts"
        status: pass
    human_judgment: false
  - id: D8
    description: "TailLine.ts is held at the per-file mutation floor and the Commands table, gate 13 and gate 14's check 3l list qadi tail"
    requirement: DVCLI-01
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.cli.mjs --mutate packages/cli/src/TailLine.ts: 100.00, 45 killed, 0 survived"
        status: pass
      - kind: other
        ref: "node scripts/check-api-surface.mjs (pnpm spec:api): 1378 exports documented; node scripts/check-package-install.mjs: exit 0, 2 commands answer --help offline"
        status: pass
    human_judgment: false

duration: 85min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 14: qadi tail Summary

**`qadi tail <url>` prints the server's last held records and then follows the stream through the dock's own source, filters and wording: one terminal-safe line per record on stdout, every state and every drop on stderr, and a closed set of exit codes.**

## Performance

- **Duration:** about 85 min
- **Tasks:** 3
- **Files modified:** 22

## Accomplishments

- `Tail.ts`: the command. It probes read first (`connecting`, `read: granted · environment …`), reads `sourceFromStream` over the upstream's client and headers, prints the last `--backlog` records and the backlog sentence, then each live record. Retry and reconnect lines go through one queue and one printer fiber. When the stream ends because the connection was refused, it fails with `UpstreamRefused` (exit 3). SIGINT writes `stopped`.
- `TailLine.ts`: `tailLine` lays out `logLine`'s cells (time in the current zone, the verdict padded to 11, each cell through `terminalSafe` at 64, the resource's ` (erased)` mark kept inside the cap, the evaluation id whole), and `stateLineOf` words each `TailState` in `cliText` and `describeDrops`.
- `TerminalText.ts` gained `styled` and the four-tone SGR table; colour is written only when `canColor` is true, read once per run, and never into `--json`.
- `StreamSource.ts` gained `onRetry`, so the retry line states the delay the source drew and the id it will send as `Last-Event-ID`, before the wait. BEH-QD-916 (Rev 1.28) states the option.
- The bin provides `DateTime.layerCurrentZoneLocal`; tests provide UTC.
- `FixtureUpstream` gained `decide` (a real decision through core's `evaluate` into the served log), `cutStreams` and `capacity`, and records an event stream as it is read instead of awaiting it. `SecretSearch` gained `stdioCapture`. `CliTestLayer` was split into `CliTestServices` and `CliTestLayer`.
- `spec/overview.md` Rev 1.277 lists `qadi tail` in the Commands table; BEH-QD-1048 and BEH-QD-1049 follow the code (Rev 1.3 and 1.4 of `41-devtools-beyond-the-browser.md`).
- The README has a `qadi tail` section with the flags, the two filter modes, the exit codes and the wide-character limit.

## Task Commits

1. **Task 1 (tracer)** - `dd1e060d8` (feat, `onRetry` in `sourceFromStream`, with its test and BEH-QD-916) and `40ac8f29d` (feat, the command, layout, colour helper, fixture additions, Commands row). The tracer's end-to-end test (one denial's line on stdout, the states on stderr, `stopped` on interrupt) passed, and the verify chain (`vitest`, `pnpm build`, `pnpm spec:api`) was re-run before expanding.
2. **Task 2 (TDD)** - RED `e8bc36f16` (test), GREEN `acd561ff4` (feat)
3. **Task 3** - `785bf20af` (feat: README, mutation floor, test typing)

**Plan metadata:** the docs commit that follows this file.

## TDD Gate Compliance (Task 2)

The plan is `type: execute`, so `gsd_run check tdd-red-evidence` was not required. The tracer had already written most of the behaviour, so most Task 2 cases passed when first written (the three backlog sentences, the five exit codes, the filters, `--json`, hostile text, the cap, the secret search). One case failed for the intended reason, and it is the RED commit's evidence: the retry line printed the source's jittered delay as `12.142423 ms`, where BEH-QD-1048 says `{n} ms`. `Tail.test.ts` (the reconnect case) and `CliText.test.ts` failed against `CliText.ts`; the GREEN commit rounds the delay to whole milliseconds, and both pass. Semantic assessment: the failing tests executed and failed on the missing rounding, not on a syntax, import or fixture fault.

## Files Created/Modified

See `key-files`. Test support extended, not replaced: `FixtureUpstream.ts`, `SecretSearch.ts`, `CliTestLayer.ts` and `Program.test.ts`.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `sourceFromStream` did not expose its backoff or `Last-Event-ID`**
- **Found during:** Task 1
- **Issue:** the plan words `disconnected: retrying in {d}, from record {id}`, but neither value is observable from outside the source, and the source's own connection states carry only a cause.
- **Fix:** an optional `onRetry` callback on `StreamSourceOptions`, called once per retry before the sleep and never for a refusal. Additive; no export added or changed (gate 13: 1378 exports unchanged). This touches `packages/devtools/src`, which the plan's `files_modified` does not list.
- **Files modified:** `packages/devtools/src/model/StreamSource.ts`, its test, `spec/behaviors/27-devtools-timeline.md`
- **Commit:** `dd1e060d8`

**2. [Rule 1 - Bug] The retry line printed a fractional millisecond**
- **Found during:** Task 2 (RED)
- **Issue:** the source draws a full-jitter delay, so the line read `retrying in 12.142423 ms`.
- **Fix:** `CliText.ts` rounds the delay to whole milliseconds before wording it.
- **Commit:** `acd561ff4`

**3. [Rule 1 - Bug] `Effect.orDie` on a stdout write is refused by the house rule `no-effect-ordie`**
- **Found during:** Task 1 (`node scripts/check-house-style.mjs`)
- **Fix:** `Effect.catch(Effect.die)` with a comment that a closed pipe is no designed exit. Same behaviour.
- **Commit:** `40ac8f29d`

**4. [Rule 2 - Missing] A bound and a duplicate guard**
- **Issue:** `--backlog` had no upper bound, and a backlog the server sent again after a reconnect could print a record twice in `--json` mode.
- **Fix:** `MAX_BACKLOG` (10,000, the largest log a `devtoolsServer` retains) in `Bounds.ts`; a bounded seen-key set (`isNew`) covers both modes; the timeline capacity follows the backlog asked for.
- **Commit:** `40ac8f29d`

**5. [Rule 3 - Blocking] The bin and two existing tests needed a time zone**
- **Issue:** `tail` reads `DateTime`'s current zone; `pnpm typecheck` flagged `ExitCode.test.ts` and `Program.test.ts`, whose layers did not provide one.
- **Fix:** the bin provides `DateTime.layerCurrentZoneLocal`; `CliTestServices` and `Program.test.ts`'s layer provide UTC.
- **Commit:** `40ac8f29d`

### Plan wording that differs from the code

- The plan says "sink wire version 4". `WIRE_VERSION` in core is 1. `--json` writes `encodeStoredRecordString`'s envelope at whatever the current version is, and BEH-QD-1049 (Rev 1.4) no longer names a version.
- The plan says `ingestMany` and "feeds ... the drop ledger". `ingestMany` is not public (`ingestAll` is), and `fromSource`'s ledger is package-private, so `Tail.ts` builds the ledger itself from `read.dropped`. The words are `describeDrops`' either way.
- The Commands row is `qadi tail`, not `qadi tail <url>`: gate 13 and gate 14's check 3l read the path of the built command tree.
- A refusal's sentence is rendered by effect's own failure formatter, so it is not styled yellow.

### Plan-directed updates of tests written in this phase

`packages/cli/test/CliTestLayer.ts` (created `75c78608b`), `support/FixtureUpstream.ts` (`1fae463d1`), `support/SecretSearch.ts` (`77e794bee`) and `Program.test.ts` (`1568f263f`) were extended, with no existing expectation changed: `CliTestLayer` was split so a test can capture the streams itself, the fixture records an event stream incrementally (its old `response.clone().text()` would hang on one), and the zone layer was added where `tail` needs it.

## Issues Encountered

- `it.live.each([["-1"], ...])` passed an array, not a string, to the callback (a `TypeError: arg.startsWith`). The cases use a flat array.
- A state line is dim under colour, so a test waits with `includes("live: following")`, not `startsWith`.

## Verification

- `pnpm typecheck` (whole repo): exit 0, run after the last source and test edit.
- `pnpm exec vitest run --project cli --maxWorkers=6`: 11 files, 253 tests passed (43 in `Tail.test.ts`, 30 in `TailLine.test.ts`); `Tail.test.ts` passed on four consecutive runs. `--project devtools`: 197 files, 3442 tests passed.
- `node scripts/check-house-style.mjs`: clean (1250 files). `pnpm circular`: none. `pnpm lint`: no warning in `packages/cli`.
- `pnpm spec:gates` (`node scripts/check-dod-table.mjs`): 34 steps match. `node scripts/spec-revise.mjs --check`: clean. `pnpm build` then `pnpm spec:api` (gate 13, `node scripts/check-api-surface.mjs`): 1378 exports, no change.
- `node scripts/check-package-install.mjs` (gate 14): exit 0, including check 3l: "2 command(s) answer --help offline with their table descriptions".
- `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail, 0 skip.
- Scoped mutation run, `stryker.cli.mjs --mutate packages/cli/src/TailLine.ts`: 100.00 (45 killed, 0 survived). That run overwrote `reports/mutation-cli/`, so `node scripts/check-mutation-files.mjs` reads a report that holds only TailLine.ts until the full `stryker.cli.mjs` run is repeated (the report already lacked `ExitCode.ts`, `Credentials.ts`, `Flags.ts` and `Upstream.ts` before this plan, so it was not complete then either).
- Acceptance greps: `grep -n "^| \`qadi tail" spec/overview.md` prints the one row; `git grep -n -e EventSource -e text/event-stream -- packages/cli/src` prints nothing.
- Not run: `pnpm check`, `pnpm example`, the Next package's `check` and `test:e2e` (forbidden by the brief), and a spawned-bin SIGINT test (the in-process interrupt case is covered).

## Known Stubs

None.

## Threat Flags

None new. Every record-derived string goes through `terminalSafe` (T-127-65), and the secret search covers the human, refused and served streams.

## Next Phase Readiness

- Plan 15 (`explain`) can reuse `styled`, `stdioCapture`, `CliTestServices`, `FixtureUpstream.decide`, `cutStreams` and `capacity`, `TailLine`'s `evaluationCell` rule (an id whole when it has an id's format) and the `Tail.test.ts` harness (`startTail`, `withFixture`).
- `spec/traceability.md`'s rows for BEH-QD-1048 and BEH-QD-1049 still say "planned", like every row of this behaviour file since plan 02 (strict traceability passes); the orchestrator's phase-close pass can fill them.
- The README states the wide-character limit; no later plan needs to repeat it.

## Self-Check: PASSED

- Files exist: `packages/cli/src/Tail.ts`, `packages/cli/src/TailLine.ts`, `packages/cli/test/Tail.test.ts`, `packages/cli/test/TailLine.test.ts`.
- Commits are ancestors of HEAD: `dd1e060d8`, `40ac8f29d`, `e8bc36f16`, `acd561ff4`, `785bf20af`.
