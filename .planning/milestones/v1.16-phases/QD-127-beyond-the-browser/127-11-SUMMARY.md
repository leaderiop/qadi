---
phase: QD-127-beyond-the-browser
plan: 11
subsystem: cli
tags: [cli, credentials, exit-codes, config-redacted, effect-cli, stryker, definitions-of-done]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 07's cliText.startup sentences, plan 08's @qadi/cli package, plan 09's cli-imports rows and plan 10's bin that reads its own version"
provides:
  - "ExitCode (Ok 0, Usage 2, Refused 3, Unreachable 4, Malformed 5, Interrupted 130), EXIT_NUMBERS indexed by tag, CliRefusal, exitCodeOf and exitTeardown, wired into the bin's runMain"
  - "readCredentials over Config.Redacted (QADI_TOKEN, QADI_HEADERS) answering a HeaderList whose every value is Redacted; CREDENTIAL_HEADERS, isCredentialHeader, splitHeader"
  - "CredentialOnArgv, HeaderFlagMalformed and HeadersMalformed: refusals carrying a name, a position or a line number and never a value, each with its sentence as the CliError.userMessage"
  - "headerFlag (--header, repeatable) and argvHeaders, refusing the five credential names on argv"
  - "stryker.cli.mjs with a three-file perFileFloor, its EXPECTED_FLOOR row, the mutation chain entry and DoD step 27 (later steps renumbered 28 to 34)"
affects: [127-12, 127-13, 127-14, 127-15, 127-18, 127-37]

actuals:
  tokens: 67765
  tasks: 3
  commits: 6
plan_head_before: 555c5071b4dad30abcb4427f07facae14533e9bf
plan_head_after: d630c2d33581b6da062d4093df1008bb2e922a61

tech-stack:
  added: []
  patterns:
    - "A refusal is a Data.TaggedError whose [CliError.userMessage] is the cliText sentence: Command.run prints it on stderr, sets errorReported false and rethrows the original error, so exitTeardown reads its tag"
    - "The exit table is a Record indexed by its own tag, and the refusal guard is a second Record keyed by the refusal tags, so a new refusal is a compile error in both until it is added"
    - "A header value is held Redacted from the moment it is read and is validated against the fetch ByteString set first, so a bad value is refused by line and never quoted back by the platform's own error"

key-files:
  created:
    - packages/cli/src/ExitCode.ts
    - packages/cli/src/Credentials.ts
    - packages/cli/src/Flags.ts
    - packages/cli/test/ExitCode.test.ts
    - packages/cli/test/Credentials.test.ts
    - packages/cli/test/Flags.test.ts
    - packages/cli/test/CliTestLayer.ts
    - stryker.cli.mjs
  modified:
    - packages/cli/bin/qadi.ts
    - package.json
    - scripts/check-mutation-files.mjs
    - scripts/check-house-style.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md
    - spec/roadmap.md
    - spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md
    - README.md
    - CONTRIBUTING.md
    - apps/website/PRODUCT.md
    - apps/website/src/data/landing-content.js
    - .github/workflows/check.yml

key-decisions:
  - "A defect has no ExitCode row: exitTeardown sends everything it does not design (an interrupt, a defect, a UserError, a foreign failure) to Runtime.defaultTeardown, which gives an interrupt 130 (or the code a shutdown annotated, which the stdio server will need) and a defect 1 with its report on stderr"
  - "Help asked for with nothing wrong (qadi alone, a ShowHelp with no errors) exits 0 and every other effect/cli error exits 2, read from the real command tree in a test"
  - "A header value outside tab, printable ASCII and Latin-1 is refused by line number, because fetch refuses it with an error that quotes the value (T-127-58)"
  - "readCredentials turns a ConfigError into a defect: the environment provider cannot fail to read, and no outcome names it, so the plan's Effect<HeaderList, HeadersMalformed> signature holds"

patterns-established:
  - "CliTestLayer.ts: the services Command.runWith needs under test, shared by the CLI's command tests"
  - "A test that renders a secret-bearing value checks String, JSON.stringify, util.inspect, message, userMessage and Cause.pretty"

requirements-completed: [DVCLI-01, DVCLI-04]

coverage:
  - id: D1
    description: "A credential name on --header is refused with exit 2 through the bin's own exitTeardown, the refusal sentence is on stderr and the value is in no output"
    requirement: "DVCLI-01"
    verification:
      - kind: unit
        ref: "packages/cli/test/Flags.test.ts#a credential on argv is refused with exit 2, its sentence on stderr and no value anywhere"
        status: pass
      - kind: other
        ref: "node packages/cli/lib/bin/qadi.js --bogus exits 2 (built bin)"
        status: pass
    human_judgment: false
  - id: D2
    description: "readCredentials reads QADI_TOKEN and QADI_HEADERS only through Config.Redacted into a list of Redacted values, and no rendering of the list or of a refusal holds a secret byte"
    requirement: "DVCLI-01"
    verification:
      - kind: unit
        ref: "packages/cli/test/Credentials.test.ts#readCredentials renders neither the list nor any refusal with a secret byte"
        status: pass
    human_judgment: false
  - id: D3
    description: "One closed exit-code table maps every designed outcome through exitTeardown: success 0, interrupt 130, each refusal and usage error 2, help with nothing wrong 0"
    requirement: "DVCLI-04"
    verification:
      - kind: unit
        ref: "packages/cli/test/ExitCode.test.ts#exitTeardown"
        status: pass
    human_judgment: false
  - id: D4
    description: "stryker.cli.mjs, its floor row, the mutation chain entry and DoD step 27 are in place and consistent"
    requirement: "DVCLI-04"
    verification:
      - kind: other
        ref: "node scripts/check-dod-table.mjs && node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: false
  - id: D5
    description: "The mutation score of the three CLI modules is at or above 80 each"
    verification: []
    human_judgment: true
    rationale: "Stryker is not run in this plan by the plan's own prohibition; plan 37 runs the mutation scopes and reads the per-file floor from the JSON report"

duration: 13min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 11: Credentials and exit codes Summary

**The CLI's one credential path (Config.Redacted reads of QADI_TOKEN and QADI_HEADERS, a refusal of the five credential names on --header, no value in any rendering) and one closed exit-code table wired into the bin's runMain, with stryker.cli.mjs and DoD step 27 holding both under mutation**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-11T01:25:00Z
- **Completed:** 2026-12-11T01:38:00Z
- **Tasks:** 3
- **Files modified:** 21

## Accomplishments

- `exitTeardown` maps success to 0, a CLI refusal or an `effect/cli` usage error to its code (2 today), help with nothing wrong to 0, and leaves an interrupt (130, or an annotated shutdown code) and a defect (1) to the runtime's own teardown. The built bin exits 2 for an unknown flag and 0 for no arguments.
- `readCredentials` reads the token as `authorization: Bearer <token>` and parses `QADI_HEADERS` once, each value `Redacted` at once; a malformed line is `HeadersMalformed { line }`. A test renders the list and every refusal five ways and finds no secret byte.
- `--header` is repeatable and refuses `authorization`, `proxy-authorization`, `cookie`, `x-api-key` and `x-auth-token` case-insensitively as `CredentialOnArgv`, exit 2, through a real `Command.runWith`; there is no flag that takes a token.
- `stryker.cli.mjs` is added to the `mutation` chain before the per-file floor check, with its three-file list in `EXPECTED_FLOOR`; DoD step 27 is new and steps 28 to 34 are renumbered with every live reference and count. Stryker was not run.

## Task Commits

1. **Task 1: tracer, a credential on argv exits 2 through exitTeardown** - `75c78608b` (feat)
2. **Task 2: readCredentials over Config.Redacted** - RED `9569ce853` (test), GREEN `c89e85fad` (feat)
3. **Task 3: stryker.cli.mjs, floor row, chain entry, DoD step 27** - `f7d10fbb0` (feat)
4. Comment rewordings so the acceptance grep for the forbidden tokens prints nothing - `2780c33b8`, `d630c2d33` (docs)

**Plan metadata:** the docs commit after this SUMMARY.

## Files Created/Modified

- `packages/cli/src/ExitCode.ts` - `ExitCode`, `EXIT_NUMBERS`, `CliRefusal`, `exitCodeOf`, `exitTeardown`
- `packages/cli/src/Credentials.ts` - `CREDENTIAL_HEADERS`, `isCredentialHeader`, `splitHeader`, `readCredentials`, the three refusals
- `packages/cli/src/Flags.ts` - `headerFlag`, `argvHeaders`
- `packages/cli/bin/qadi.ts` - `{ teardown: exitTeardown }` on `runMain`
- `packages/cli/test/*` - `ExitCode`, `Credentials`, `Flags` tests and `CliTestLayer.ts`
- `stryker.cli.mjs`, `package.json`, `scripts/check-mutation-files.mjs` - the CLI's mutation scope, chain entry and floor row
- `spec/process/definitions-of-done.md` Rev 1.35 and the live step and gate references and counts in the roadmap (Rev 1.43), decision 059 (Rev 1.6), `README.md`, `CONTRIBUTING.md`, `apps/website/PRODUCT.md`, `apps/website/src/data/landing-content.js`, `.github/workflows/check.yml`, `scripts/check-house-style.mjs`; `spec/README.md` Rev 1.642 and the CCR-QD-574 row

## Decisions Made

See key-decisions. The plan's flagged assumption (a defect has no row and keeps exit 1) holds: no designed outcome reaches `Runtime.defaultTeardown`'s defect branch.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A `--header` with no colon needed a refusal that does not echo it**
- **Found during:** Task 1
- **Issue:** the plan names only `CredentialOnArgv` and `HeadersMalformed`. `HeadersMalformed` is worded for a `QADI_HEADERS` line, and `effect/cli`'s own `InvalidValue` quotes the value, so a secret mistyped as `--header 'Bearer abc'` would be printed back.
- **Fix:** `HeaderFlagMalformed { position }`, with its sentence written in `Credentials.ts` because `cliText.startup` has no row for the flag (adding one edits `@qadi/devtools`' public `CliText` type, outside this plan). It is in `CliRefusal`, mapped to `Usage`.
- **Files modified:** `packages/cli/src/Credentials.ts`, `packages/cli/src/ExitCode.ts`
- **Verification:** `Flags.test.ts` (position only, the value absent from output)
- **Committed in:** `75c78608b`

**2. [Rule 2 - Missing critical] Header values are validated before they are held**
- **Found during:** Task 2
- **Issue:** `fetch` refuses a value outside tab, printable ASCII and Latin-1 with an error that quotes the value, so a bad `QADI_HEADERS` value would be printed by the runtime, defeating T-127-58.
- **Fix:** `splitHeader` refuses such a value and a name that is not an HTTP token, and both callers report a position or a line number.
- **Files modified:** `packages/cli/src/Credentials.ts`
- **Verification:** `Credentials.test.ts` (refusal by line, the secret absent)
- **Committed in:** `75c78608b` (the parse), `c89e85fad` (the reader)

**3. [Rule 3 - Blocking] The acceptance greps match prose**
- **Found during:** Task 3 verification
- **Issue:** `git grep -e --token -e process.env` printed three comment lines, and `grep exitTeardown` in the bin prints two lines (the import and the use), not one.
- **Fix:** the two comments were reworded (`2780c33b8`, `d630c2d33`). The bin's two lines are the import and the one use; an import cannot share a line with its use, so that criterion reads as "one use".
- **Committed in:** `2780c33b8`, `d630c2d33`

### Test-expectation changes

None. No existing test was changed; `Program.test.ts` was left as it was, and `CliTestLayer.ts` repeats its layer for the new tests instead of editing it.

---

**Total deviations:** 3 (2 missing critical, 1 blocking)
**Impact on plan:** the two additions keep T-127-58 true for malformed input; no scope creep.

## Issues Encountered

- `spec/roadmap.md` already named three steps wrongly (the surface tool's self-test and the criteria reader were both "step 31/32" after the last renumbering). They are now the table's 33 and 34, and `node scripts/check-dod-table.mjs` reads all 321 references.
- `node scripts/check-mutation-files.mjs` cannot complete until a Stryker run writes `reports/mutation-cli/mutation.json`. Its list check passes with the new row; the report read is plan 37's.

## User Setup Required

None - no external service configuration required.

## Threat Flags

None. The refusals and the credential reader add no endpoint, file access or schema.

## Known Stubs

None.

## Next Phase Readiness

For the plans that follow:

- **Plan 12 (upstream client):** `readCredentials` answers token first, then `QADI_HEADERS` lines in order, and does not de-duplicate: a `QADI_HEADERS` `Authorization` line sits beside the token's. Decide there which wins. `argvHeaders` answers the same `HeaderList`, names lowercased.
- **Any command plan:** a new refusal joins `CliRefusal`, `exitCodeOf` and `REFUSAL_TAGS` together (a compile error until it does), carries a `[CliError.userMessage]` getter and no value, and `Refused`, `Unreachable` and `Malformed` have numbers but no refusal yet. Each command test can reuse `test/CliTestLayer.ts`.
- **Plan 21+ (stdio server):** its shutdown can annotate `Runtime.InterruptExitCode`; `exitTeardown` already honours it through `defaultTeardown`.
- **Plan 37:** run `stryker run stryker.cli.mjs` once, then `node scripts/check-mutation-files.mjs`. Each later plan adds its pure modules to `mutate`, `perFileFloor` and `EXPECTED_FLOOR` together.
- **`HeaderFlagMalformed`'s sentence** lives in `Credentials.ts`; move it to `cliText.startup` with the next edit to that table.

## Self-Check: PASSED

- Files exist: `ExitCode.ts`, `Credentials.ts`, `Flags.ts`, the four test files, `stryker.cli.mjs`.
- Commits reachable from HEAD: `75c78608b`, `9569ce853`, `c89e85fad`, `f7d10fbb0`, `2780c33b8`, `d630c2d33`.
- Verification run: the `cli` project (40 tests), `tsc -b packages/cli`, `tsc -p tsconfig.test.json` (no `packages/cli` diagnostics), `node scripts/check-house-style.mjs`, `madge` on `packages/cli/src`, `pnpm spec:gates` (`node scripts/check-dod-table.mjs`), `node scripts/spec-revise.mjs --check` and the `stryker.cli.mjs` list-length check.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
