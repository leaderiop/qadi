---
phase: QD-127-beyond-the-browser
plan: 12
subsystem: cli
tags: [cli, upstream, fetch, devtools, credentials, redirects, grants, mutation, secret-search]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 11's Credentials.ts (header list, Redacted values), ExitCode.ts (closed table, CliRefusal) and CliTestLayer; plan 06's cliText; plan 09's cli-imports rule"
provides:
  - "packages/cli/src/Upstream.ts: UpstreamUrl, parseUpstream, makeUpstream, probeRead, grantOf, routeUrl, refusalOf, UpstreamRead, and the refusals CredentialInUrl, InsecureUpstream, UsageRefused, UpstreamRefused, UpstreamRedirected, NoDiagnosticsRoute, UpstreamUnreachable, UpstreamMalformed"
  - "packages/cli/test/support/FixtureUpstream.ts: a real devtoolsServer behind a FetchHttpClient.Fetch stub, with scripted replies, request and body recorders and a revocable viewer"
  - "packages/cli/test/support/SecretSearch.ts: withCapturedOutput and assertNoSecret, the search every command test runs"
  - "DuplicateCredential, and cliText.startup.headerFlag, duplicateCredential, upstreamNotUrl, upstreamScheme"
affects: [127-13, 127-14, 127-15, 127-18, 127-19, 127-20, 127-26, 127-27, 127-29, cli, devtools]

plan_head_before: c43094e887120c808c3b9358970f076d27f32bb6
plan_head_after: 77e794beea33f17ced4e4801c3f63044db06cf07

actuals:
  tokens: 19200
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "A fixture upstream opens no socket: the real devtoolsServer is a web handler reached through a FetchHttpClient.Fetch layer, so no port is bound"
    - "A refusal joins CliRefusal, exitCodeOf and REFUSAL_TAGS together and carries a [CliError.userMessage] getter naming no value"
    - "An answer that is no grant maps to one refusal with the exit code of its own answer (refusalOf)"

key-files:
  created:
    - packages/cli/src/Upstream.ts
    - packages/cli/test/Upstream.test.ts
    - packages/cli/test/SecretSearch.test.ts
    - packages/cli/test/support/FixtureUpstream.ts
    - packages/cli/test/support/SecretSearch.ts
  modified:
    - packages/cli/src/Credentials.ts
    - packages/cli/src/ExitCode.ts
    - packages/cli/test/Credentials.test.ts
    - packages/cli/test/ExitCode.test.ts
    - packages/cli/vitest.config.ts
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/test/model/CliText.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-house-style.mjs
    - scripts/check-mutation-files.mjs
    - stryker.cli.mjs
    - tsconfig.base.json
    - AGENTS.md

key-decisions:
  - "UpstreamRead.Granted carries the server's Deployment beside the reading (the plan named only reading), because plan 27's decideMode reads it from RemoteDiagnostics.Read.deployment"
  - "The client layer overlays redirect manual on whatever RequestInit a request already runs under, by an HttpClient.transform, because FetchHttpClient reads RequestInit from the fiber's context and a layer cannot carry it; the devtools probes keep their own cache no-store"
  - "Headers are sent as a list of pairs: a repeated non-credential name reaches the server comma-joined, and a repeated credential name never reaches a request because readCredentials refuses it"
  - "UsageRefused carries a closed reason (NotAUrl, Scheme) and never the text or the scheme: user:secret@host parses as a URL of scheme user, so echoing the scheme would echo a credential"
  - "refusalOf and five answer refusals (Refused, Redirected, NoDiagnostics 3; Unreachable 4; Malformed 5) live in Upstream.ts, so every command that fails on a probe answer already holds its sentence and exit code"
  - "A CLI test may reach the one Qadi subpath @qadi/devtools/server (CLI_TEST_QADI_SUBPATHS), src stays on the three roots"
  - "A credential header repeated, or QADI_TOKEN beside an Authorization line, is refused at startup as DuplicateCredential naming the header and never a value"

patterns-established:
  - "FixtureUpstream: fixtureUpstream({ environment, prefix, production, whyNot, respond }) answers text, fetchLayer, requests, bodies and setPermissions; a case scripts a status the preset never sends through respond"
  - "SecretSearch: withCapturedOutput(effect, fixture) then assertNoSecret([...captured, ...renderings], secrets), failing by stream and offset and never by the secret"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03]

coverage:
  - id: D1
    description: "parseUpstream admits https and loopback http, refuses userinfo (CredentialInUrl), another scheme or no URL (UsageRefused), and http to another host when a credential is configured (InsecureUpstream), labelling by scheme, host and prefix with no query or credential"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/Upstream.test.ts#parseUpstream"
        status: pass
    human_judgment: false
  - id: D2
    description: "makeUpstream sends every header from its Redacted at send time through a client that leaves every redirect manual, resolving routes through devtoolsPath"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/Upstream.test.ts#makeUpstream and probeRead"
        status: pass
    human_judgment: false
  - id: D3
    description: "probeRead answers the closed UpstreamRead (Granted, Refused, Redirected, NoDiagnostics, Unreachable, Malformed) through fetchDiagnostics only, a 302 making exactly one request"
    requirement: DVCLI-02
    verification:
      - kind: unit
        ref: "packages/cli/test/Upstream.test.ts#probeRead"
        status: pass
    human_judgment: false
  - id: D4
    description: "grantOf asks fetchGrant on every call and a revocation between two calls flips the second answer"
    requirement: DVCLI-02
    verification:
      - kind: unit
        ref: "packages/cli/test/Upstream.test.ts#grantOf"
        status: pass
    human_judgment: false
  - id: D5
    description: "Every non-grant answer maps to one refusal with its UI-SPEC sentence and exit code (3, 3, 3, 4, 5), and every startup refusal to exit 2"
    requirement: DVCLI-03
    verification:
      - kind: unit
        ref: "packages/cli/test/ExitCode.test.ts#exitCodeOf and packages/cli/test/Upstream.test.ts#refusalOf"
        status: pass
    human_judgment: false
  - id: D6
    description: "The fixture upstream and the secret search let a test prove a token and a cookie appear in no captured stream, served body or rendering"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/Upstream.test.ts#no credential leaves the process and packages/cli/test/SecretSearch.test.ts"
        status: pass
    human_judgment: false
  - id: D7
    description: "A credential header set twice is refused at startup naming the header, and HeaderFlagMalformed's sentence lives in cliText.startup"
    requirement: DVCLI-01
    verification:
      - kind: unit
        ref: "packages/cli/test/Credentials.test.ts#readCredentials and packages/devtools/test/model/CliText.test.ts#startup refusals"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 12: The upstream client Summary

**One header-carrying client that never follows a redirect, a URL rule that refuses userinfo and clear-text credentials, a closed probe answer with the exit code of each, grants asked on every call, and a fixture upstream plus a secret search every command test now shares**

## Performance

- **Duration:** about 20 min
- **Started:** about 2026-12-11T01:35:00Z (not recorded at launch; estimated from the first read)
- **Completed:** 2026-12-11T01:56:00Z
- **Tasks:** 3 (task 2 as a RED commit and a GREEN commit)
- **Files modified:** 18 (5 created)

## Accomplishments

- `makeUpstream` builds the one client: `FetchHttpClient` with `redirect: "manual"` overlaid on each request's `RequestInit`, headers read from their `Redacted` at send time, routes resolved through `devtoolsPath`. `probeRead` asks the diagnostics route once through `fetchDiagnostics` and answers `Granted { reading, deployment } | Refused | Redirected | NoDiagnostics | Unreachable | Malformed`; `grantOf` asks `fetchGrant` on every call and keeps nothing.
- `parseUpstream` is the one URL rule: userinfo is `CredentialInUrl`, a scheme other than `https:`/`http:` or no URL is `UsageRefused` (closed reason, nothing quoted), and `http:` to a non-loopback host with a credential configured is `InsecureUpstream`. The label is scheme, host and prefix; query and fragment are dropped.
- Every refusal carries its `userMessage` and exit code: usage 2 for the startup ones, `Refused` 3 for a 401/403/other status, a redirect and an absent route, `Unreachable` 4, `Malformed` 5. `refusalOf(read, label)` maps a probe answer to its refusal.
- The fixture upstream serves a real `devtoolsServer` through `HttpRouter.toWebHandler` behind a `FetchHttpClient.Fetch` stub (no socket, no port), records every request and body, scripts replies the preset never sends, and revokes the viewer's permissions mid-test. `SecretSearch.ts` captures stdout, stderr, every console method and the served bodies and fails by stream and offset, never naming the secret.
- Both carry notes for this plan are done: `HeaderFlagMalformed`'s sentence moved into `cliText.startup.headerFlag` with its pin, and `readCredentials` refuses a credential header set twice (including `QADI_TOKEN` beside an `Authorization` line) as `DuplicateCredential`, with a pin.

## Task Commits

1. **Task 1: tracer, makeUpstream against a fixture devtoolsServer** - `1fae463d1` (feat)
2. **Task 2: the URL rule, probe answers, per-call grants** - RED `39a5489b2` (test), GREEN `7c531479d` (feat)
3. **Task 3: secret search harness and the mutation scope** - `77e794bee` (feat)

**Plan metadata:** the docs commit that carries this file, STATE.md and ROADMAP.md follows.

## Files Created/Modified

- `packages/cli/src/Upstream.ts` - the client, URL rule, probe, grants and the eight refusals
- `packages/cli/src/ExitCode.ts` - `CliRefusal`, `exitCodeOf` and `REFUSAL_TAGS` gain the nine new refusals
- `packages/cli/src/Credentials.ts` - `DuplicateCredential`; `HeaderFlagMalformed` reads `cliText.startup.headerFlag`
- `packages/cli/test/support/FixtureUpstream.ts`, `SecretSearch.ts` - the shared harness
- `packages/cli/test/Upstream.test.ts`, `SecretSearch.test.ts` (new), `Credentials.test.ts`, `ExitCode.test.ts` - the cases
- `packages/devtools/src/model/CliText.ts` (+ its test and `surface.tst.ts`) - four startup members
- `scripts/check-house-style.mjs`, `AGENTS.md` section 13c, `packages/cli/vitest.config.ts`, `tsconfig.base.json` - the test-only `@qadi/devtools/server` reach
- `stryker.cli.mjs`, `scripts/check-mutation-files.mjs` - `Upstream.ts` held at the per-file floor

## Decisions Made

See `key-decisions` above. Autonomous choices worth restating: the grant is never cached anywhere (no memo, no atom), a non-401/403 refusal reads "the server refused the stream" (the nearest row UI-SPEC gives a 4xx or a 5xx on the probe), and `Unreachable.cause` is always `TransportError` because `fetchDiagnostics` collapses every cause to `Unreachable`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The CLI's tests could not reach `@qadi/devtools/server`**
- **Found during:** Task 1
- **Issue:** the fixture serves a real `devtoolsServer`, exported only at `@qadi/devtools/server`; the `cli-imports` test row allowed the three roots only (127-09's summary said a plan that needs the subpath adds it), and neither the cli's vitest alias nor `tsconfig.base.json` `paths` resolved it.
- **Fix:** `CLI_TEST_QADI_SUBPATHS` in `check-house-style.mjs` (test row only, `src/` still refuses it, with three planted cases: the subpath accepted in a test, a deeper path and `@qadi/devtools/react` refused), AGENTS.md section 13c's sentence, a vitest alias (subpath before the root alias) and a `paths` entry.
- **Files modified:** scripts/check-house-style.mjs, AGENTS.md, packages/cli/vitest.config.ts, tsconfig.base.json
- **Verification:** `node scripts/check-house-style.mjs` clean (1238 files); `tsc -p tsconfig.test.json` clean
- **Committed in:** 1fae463d1

**2. [Rule 2 - Missing critical] The two carry notes for this plan, and the answer refusals**
- **Found during:** Task 2
- **Issue:** the carry notes name plan 12 for `HeaderFlagMalformed`'s sentence (words live in the `*Text` modules) and for an ambiguous duplicate credential, and the plan's own Task 2 text asks for the refusals that carry exit codes 3, 4 and 5.
- **Fix:** `cliText.startup.headerFlag`, `duplicateCredential`, `upstreamNotUrl`, `upstreamScheme`; `DuplicateCredential`; `UpstreamRefused`, `UpstreamRedirected`, `NoDiagnosticsRoute`, `UpstreamUnreachable`, `UpstreamMalformed` and `refusalOf`.
- **Files modified:** packages/devtools/src/model/CliText.ts, packages/cli/src/Credentials.ts, Upstream.ts, ExitCode.ts
- **Committed in:** 7c531479d

**3. [Rule 3 - Blocking] A house rule read ` as ` inside a sentence**
- **Found during:** Task 2
- **Issue:** `[no-type-assertion]` flagged the string "such as https://api.example.test/__qadi" in `CliText.ts` and its test.
- **Fix:** worded "for example"; the RED test's expected text was updated with it (a test written in this plan).
- **Committed in:** 7c531479d

---

**Total deviations:** 3 auto-fixed (1 Rule 2, 2 Rule 3)
**Impact on plan:** none beyond the files named; every edit outside the plan's file list is a consequence of the fixture needing a real `devtoolsServer` or of a carry note.

### Test expectation changes

- **Plan-directed update of a test written in this phase:** `packages/cli/test/ExitCode.test.ts` (created by `75c78608b`, plan 11) gains nine rows in its `refusals` table, each a planned new member of the closed `CliRefusal` union (additive, nothing weakened). `packages/cli/test/Credentials.test.ts` (created by `9569ce853`) gains `DuplicateCredential` cases and one sentence row. `packages/devtools/test/model/CliText.test.ts` and `surface.tst.ts` (plan 06) gain additive cases and pins for the four new startup members; the existing arity pin is untouched. No pre-phase expectation was changed.

### TDD gate

Task 2 followed RED then GREEN: `39a5489b2` (test) then `7c531479d` (feat). RED evidence, semantic assessment: the new cases failed because the symbols under test did not exist (`parseUpstream`, `grantOf`, the refusal classes and the cliText members were undefined, so each case ended in "is not a function" or "not a constructor", and `DuplicateCredential`'s cases failed their assertions); no case failed for a fixture or import fault, the tracer's own case and every pre-existing case stayed green.

## Issues Encountered

- `fetchDiagnostics` already sets `redirect: "manual"` and `cache: "no-store"` through `withRequestInit`, so a layer-level `RequestInit` would have replaced them. The client layer overlays `redirect` instead of providing a `RequestInit`, and a test pins `redirect: "manual"` and `cache: "no-store"` on the recorded request.
- A test pinned `not.toContain("pass")` on a sentence that says "passed"; the userinfo cases now use distinctive secret strings.

## Verification

- `pnpm exec vitest run --project cli --maxWorkers=6`: 82 cases pass in 6 files; the CliText file in the devtools project: 32 pass.
- `pnpm exec tsc -b packages/devtools packages/cli` and `tsc -p tsconfig.test.json --noEmit`: clean. `pnpm exec tstyche --config tstyche.json packages/devtools/test/surface.tst.ts`: 54 tests, 250 assertions pass.
- `node scripts/check-house-style.mjs`: 1238 files clean; `oxlint packages/cli`: clean. `pnpm circular`: no cycle. `node scripts/check-dod-table.mjs` (gate 11) and `node scripts/spec-revise.mjs --check`: pass.
- `pnpm exec stryker run stryker.cli.mjs --concurrency 4` then `node scripts/check-mutation-files.mjs`: Upstream.ts 91.38, Credentials.ts 97.10, ExitCode.ts 92.31, Flags.ts 100; 38 files in 5 suites at 80 or more.
- `node scripts/check-package-install.mjs` (gate 14): 12 packages pack, resolve and authorize (781 runtime exports); the bin answers `--help` offline.
- Not run: `node scripts/surface-diff.mjs compare` (no public export of any package changed: `@qadi/cli` declares none, and `@qadi/devtools` gained members of the existing `cliText` object only), `pnpm spec:api`, the traceability gate and the BDD suite (no spec or feature text was written), and the full `pnpm check`.

## Known Stubs

None.

## Threat Flags

None: the upstream boundary is the one T-127-60 to T-127-62 cover, mitigated by the URL rule, the manual-redirect client with a one-request test, the never-cached grant with a revocation test and the existing strict decoders only.

## Next Phase Readiness

Ready for the command plans. For them:

- A command builds `parseUpstream(url, credentials)`, `makeUpstream(url, headers)`, then `probeRead` and fails with `refusalOf(read, url.label)`, which already carries the sentence and exit code. `grantOf(upstream, capability)` is asked at each use, never kept.
- `UpstreamRead.Granted` carries `deployment` (plan 27 reads it there). `routeUrl(url, route)` is exported for the stream and backlog routes.
- `fixtureUpstream({ respond })` scripts any status; a streaming reply is a `Response` over a `ReadableStream`. Provide `fixture.fetchLayer` around the program under test, and wrap a command in `withCapturedOutput(effect, fixture)` then `assertNoSecret`.
- `readCredentials` now fails with `HeadersMalformed | DuplicateCredential`; a command's error channel must carry both.
- The `Unreachable.cause` the probe names is always `TransportError`; a stream's own transport failure can name a finer tag.

## Self-Check: PASSED

All created files exist, the four commits `1fae463d1`, `39a5489b2`, `7c531479d` and `77e794bee` are on HEAD, and the plan's `commits` count (4) is measured from the plan's own ledger.
