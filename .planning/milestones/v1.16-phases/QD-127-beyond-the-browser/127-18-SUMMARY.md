---
phase: QD-127-beyond-the-browser
plan: 18
subsystem: cli
tags: [cli, devtools, loopback, http, secret, guards]
requires:
  - phase: QD-127 plan 17
    provides: the island page, island-dist, Session.ts and the island row of cli-imports
provides:
  - "qadi devtools <url…>: loopback listener seam, per-run secret, request guards, served page, secret-guarded config route"
  - "src/IslandContract.ts: the one definition of SESSION_HEADER, CONFIG_PATH and the IslandConfig codec"
  - "CLI_BIN_BUDGET row for createServer in the bin"
affects: [127-19, 127-20]
tech-stack:
  added: []
  patterns: [global HttpRouter middleware as a request guard, secret compared as HMAC digests]
key-files:
  created:
    - packages/cli/src/Listener.ts
    - packages/cli/src/devtools/Serve.ts
    - packages/cli/src/devtools/Guards.ts
    - packages/cli/src/devtools/Secret.ts
    - packages/cli/src/devtools/Page.ts
    - packages/cli/src/devtools/ConfigRoute.ts
    - packages/cli/src/IslandContract.ts
    - packages/cli/test/devtools/Serve.test.ts
    - packages/cli/test/devtools/Guards.test.ts
    - packages/cli/test/devtools/Secret.test.ts
    - packages/cli/test/support/ServedApp.ts
  modified:
    - packages/cli/bin/qadi.ts
    - packages/cli/src/Program.ts
    - packages/cli/src/ExitCode.ts
    - scripts/check-house-style.mjs
    - scripts/check-mutation-files.mjs
    - stryker.cli.mjs
    - spec/overview.md
    - AGENTS.md
key-decisions:
  - "SESSION_HEADER and IslandConfig live once in src/IslandContract.ts; the island imports that one src file (cli-imports island row widened, with plants)"
  - "the guard is a global HttpRouter middleware, so unrouted paths, unregistered methods and preflights are judged before routing"
  - "the server uses toHttpEffect and serveEffect, so it keeps no request log"
  - "PortInUse maps only EADDRINUSE; any other listen failure is a defect"
requirements-completed: []
duration: about 2h
completed: 2026-12-11
status: complete
commits: 3
plan_head_before: f29f743e58e82ba1d49843d1df776c060b0cf890
plan_head_after: 18c868c0a40fb7603a65c7d1996a6ee6da264d41
actuals:
  tokens: 36000
  tasks: 3
  commits: 3
---

# Phase QD-127 Plan 18: qadi devtools, part one Summary

`qadi devtools <url…>` listens on 127.0.0.1 only, serves `island-dist` under four page headers, answers `/qadi-cli/config` only to the holder of a per-run 43-character secret, and prints the link with the secret in its fragment as the last stdout line.

## What was built

- **Listener seam** (`src/Listener.ts`): `host` is the literal `127.0.0.1`, `layer(port)` builds the HTTP server. The bin supplies it with `NodeHttpServer.layer(createServer, ...)`, its one `node:http` reach, budgeted as `CLI_BIN_BUDGET = { "packages/cli/bin/qadi.ts": 1 }` with its names row and the section 13c table row.
- **Guards** (`devtools/Guards.ts`): closed `GuardRefusal` (`WrongHost` 421, `WrongOrigin` 403, `WrongMethod` 405), empty bodies, `allow: GET` on 405, no `access-control-*` header anywhere in `src/`.
- **Secret** (`devtools/Secret.ts`): 32 bytes from `SecureRandom`, unpadded base64url; compared as HMAC-SHA256 digests under a per-run key with `Mac.timingSafeEqual`.
- **Page and config route**: static files with CSP, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, `nosniff`; config route `private, no-store`, 403 without the secret.
- **Command**: probes upstream 0, writes its status line to stderr, listens, prints `cliText.servingLine` last on stdout, runs until interrupted and prints `stopped` on stderr. A taken port is `PortInUse`, exit 4, with `cliText.portInUse`.
- **Contract module**: `src/IslandContract.ts` (moved from `island/IslandConfig.ts`) holds `SESSION_HEADER`, `CONFIG_PATH` and the config codec for both sides.
- **Gates**: `qadi devtools` row in the Commands table (`spec/overview.md` revision 1.281); `devtools/Guards.ts` and `devtools/Secret.ts` in `stryker.cli.mjs` (`mutate`, `perFileFloor`) and `EXPECTED_FLOOR`.

## Verification run

`pnpm typecheck` and `pnpm test:tstyche` exit 0 on the whole repo; `node scripts/check-house-style.mjs` clean; `pnpm build`; `pnpm circular` clean; the cli vitest project (381 tests); `pnpm spec:api` (gate 13, `node scripts/check-api-surface.mjs`); `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`, four commands answer `--help` offline); `pnpm spec:gates` (`node scripts/check-dod-table.mjs`); `node scripts/spec-revise.mjs --check`. Acceptance greps: one `qadi devtools` row; no `access-control` text in `packages/cli/src`; one `node:http` line in the bin. Every listener a test starts binds 127.0.0.1 port 0 and closes with the test scope.

## Deviations from Plan

**1. [Rule 3 - Blocking] The contract move.** The plan carry-notes asked for one definition of `SESSION_HEADER` and `IslandConfig`. They moved to `src/IslandContract.ts`; the island's `tsconfig.json` includes that one file with `rootDir: ".."` (a project reference failed with TS2878). The cli-imports island row allows exactly that file, with accepted and refused plants, and section 13c says so. Updated tests: `test/IslandContract.test.ts` and `test/island/Session.test.ts` import from the new path. Plan-directed update of tests written in this phase (created by plan 17, commit c4e3874b6).

**2. [Rule 3 - Blocking] Shared test layer.** `qadiCommand` now needs `Listener`, `Mac` and `SecureRandom`, so `CliTestLayer.ts` provides a refusing `Listener` and the web-crypto `Mac` and `SecureRandom`, plus `cliTestServicesWith(files)` for the one test that serves real files. `Program.test.ts` now uses `CliTestLayer` instead of its own copy of the same layers. Plan-directed update of tests written in this phase (commit 1568f263f; `CliTestLayer.ts` commit 75c78608b).

**3. [Rule 2 - Missing] `PortInUse` pin.** `ExitCode.test.ts` gained a `PortInUse` row in its refusal table (a new member added to a closed union; owner-approved expectation change, standing item (8)).

**4. Commit grouping.** The bin listener, the `CLI_BIN_BUDGET` row and the house-style and section 13c edits went in the Task 1 commit, because the bin change fails `node scripts/check-house-style.mjs` without the budget. Task 2 and Task 3 commits hold the guard and secret tests and the mutation scope.

**5. `orDie`.** The house rule `no-effect-ordie` refuses `Effect.orDie` in `packages/*/src`, so the three impossible failures (config encode, island-root lookup, HMAC key generation) use `Effect.catch(Effect.die)`, the form `Output.ts` and `Credentials.ts` already use.

## Notes for later plans

- Only upstream 0 is probed; plan 20 owns all upstreams, duplicate-environment, `prefixed` refusals and the catalogue.
- A listen failure other than `EADDRINUSE` is a defect: `cliText` has no sentence for it.
- `Secret.ts` re-exports `SESSION_HEADER` so the plan's artifact list holds; its definition is in `IslandContract.ts`.
- `devtoolsApp` takes `{ port, root, config, holdsSecret }`; plan 19 extends it.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model: the new listener (loopback, secret-guarded) is the surface it covers.

## Not run

The Stryker mutation run for `@qadi/cli` (`pnpm mutation`) was not run; the new files are registered in the scope and floor lists and the checker agrees, but their mutation scores are unmeasured.

## Self-Check: PASSED

All created files exist and the four commits (71158ae30, 94485bdb0, 18c868c0a, 00098cbd2) are ancestors of HEAD.
