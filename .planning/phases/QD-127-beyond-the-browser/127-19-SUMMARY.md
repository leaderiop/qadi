---
phase: QD-127-beyond-the-browser
plan: 19
subsystem: cli
tags: [qadi-devtools, proxy, effect-http, header-allowlist, streaming, loopback]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 18's devtoolsApp (guards, page, config route, secret), plan 12's Upstream (makeUpstream, routeUrl), @qadi/http devtoolsPath"
provides:
  - "devtools/Proxy.ts: PROXY_ROUTES, proxyRoutes, FORWARDED_REQUEST_HEADERS, FORWARDED_RESPONSE_HEADERS, forwardedRequestHeaders, forwardedResponseHeaders, upstreamIndexOf, rawPathOf"
  - "devtoolsApp now takes upstreams and mounts GET /u/<index>/<route> for the seven devtools routes"
  - "TooManyUpstreams (exit 2) and ListenFailed (exit 4) refusals, MAX_UPSTREAMS in Bounds.ts"
  - "cliText.startup.tooManyUpstreams and cliText.startup.listenFailed"
affects: [127-20, 127-30, 127-35, 127-36]

actuals:
  tokens: 18400
  tasks: 3
  commits: 7
plan_head_before: 623e61288f80c55f2d6996078c9744a91318834c
plan_head_after: 9b4270c9dea597f3bfc3af87909a67cf7e3076b5

tech-stack:
  added: []
  patterns:
    - "A route table indexed by the closed DevtoolsRoute union, each path read from devtoolsPath"
    - "Two closed header allowlists, one per direction, picked by name from the incoming record"
    - "An upstream body is streamed, never read; an empty body is told from a failing one by its error reason"

key-files:
  created:
    - packages/cli/src/devtools/Proxy.ts
    - packages/cli/test/devtools/Proxy.test.ts
    - packages/cli/test/support/RunningDevtools.ts
    - packages/cli/test/Bounds.test.ts
  modified:
    - packages/cli/src/devtools/Serve.ts
    - packages/cli/src/ExitCode.ts
    - packages/cli/src/Bounds.ts
    - packages/cli/test/devtools/Serve.test.ts
    - packages/cli/test/support/ServedApp.ts
    - packages/cli/test/ExitCode.test.ts
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/test/model/CliText.test.ts
    - packages/devtools/test/surface.tst.ts
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs
    - AGENTS.md

key-decisions:
  - "The path as written must equal /u/<index><route path> whole, checked against the raw request target in the handler, so a router that decodes or merges what it matches cannot widen the route set"
  - "The secret is judged before the index, so a page without it learns nothing of the upstream count (403, not 404)"
  - "The proxy turns off trace propagation on its upstream request: the client would otherwise add traceparent and b3, headers outside the two allowed plus the configured list"
  - "An upstream that cannot be reached is a bodiless 502; the cause is never the page's to read"
  - "No HttpClient.withScope: a mutation of the plan's own interruption cases (abort, cancelled reader, real-socket disconnect, abort before the upstream answers) passed without it, so it was removed rather than kept untested"
  - "The MAX_UPSTREAMS drift test reads the dock's constant from packages/devtools-ui/src/Options.ts as text: the root of @qadi/devtools-ui does not export it, and widening a public barrel for a test was not worth it"
  - "The two new sentences live in cliText.startup, not at the top level, so the closed keyof CliText pin stays as it was"

patterns-established:
  - "test/support/RunningDevtools.ts: startDevtools (the real command over a fixture on 127.0.0.1 port 0, closed by the test's scope), with an optional Listener layer a case swaps in"
  - "Streaming cases drive a ReadableStream the fixture writes to and a Deferred its cancel callback completes"

requirements-completed: [DVCLI-03]

duration: 21min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 19: The qadi devtools proxy Summary

**The served dock reads an upstream through `GET /u/<index>/<route>`: a route table closed over the seven `DevtoolsRoute`s, a canonical-decimal index and exact-path rule, two header allowlists, a live body with no inspection, and nothing followed; plus typed refusals for more than 16 upstreams and for a listen failure that is no port in use.**

## Performance

- **Duration:** 21 min
- **Started:** 2026-12-11T03:57:22Z
- **Completed:** 2026-12-11T04:19Z
- **Tasks:** 3 (plus the carry-note work below)
- **Files modified:** 16

## Accomplishments

- `devtools/Proxy.ts` forwards each of the seven devtools routes to `origin + devtoolsPath(route, prefix)` of the named upstream with the CLI's credentials. The request carries the page's `accept` and `last-event-id` and the configured headers; the answer carries `content-type` and `vary` under the proxy's own `cache-control: private, no-store`. A 302 answers 302 with no `Location`; the client keeps `redirect: manual`.
- A path outside the closed set, a non-canonical index (`01`, `+1`, `-1`, `a`, `%31`, an Arabic-Indic digit, the count itself), `..`, `%2e%2e`, `%2f`, a doubled slash, a trailing slash and a suffix all answer 404 with zero upstream requests, pinned per path. Every route answers 403 without the secret, also before the index is judged.
- The body streams as the upstream writes it: two frames reach the page before the fixture ends its stream; an abort, a cancelled reader, a real-socket disconnect and an abort before the upstream answers each reach the fixture's cancel. Hostile record text and non-UTF-8 bytes arrive byte for byte. A body that errors midway fails the page's read.
- A command run over a fixture with a token passes `assertNoSecret` for the token across every served body and header, stdout, stderr and the console; the run's own secret is in the serving line and no other stream.
- `devtools/Proxy.ts` is in the cli mutation scope and floor (`mutate`, `perFileFloor`, `EXPECTED_FLOOR`). A targeted Stryker run of that file scores 96.55 (floor 80); the two survivors are equivalent mutants (`index === undefined` guarding `upstreams[index]`, `text === undefined` guarding a regex that fails on it anyway).

## Carry notes acted on

- **127-16 / 127-17, "refuse more than 16 upstreams, share the bound":** `MAX_UPSTREAMS = 16` is in `packages/cli/src/Bounds.ts`. `qadi devtools` refuses more urls before it parses, probes or listens, with `TooManyUpstreams` (exit 2) joined to `CliRefusal`, `exitCodeOf` and `REFUSAL_TAGS`, its sentence `cliText.startup.tooManyUpstreams` and a test at 17 (nothing printed, no upstream request) and at 16 (served, all 16 labels in the config). The CLI cannot import `@qadi/devtools-ui` and the root does not export the constant, so `packages/cli/test/Bounds.test.ts` reads `export const MAX_UPSTREAMS` from `packages/devtools-ui/src/Options.ts` and asserts equality. No test-only import reach was added, so section 13c's import rows are unchanged.
- **Orchestrator, after 127-18, "a listen failure other than EADDRINUSE is a defect":** it is now `ListenFailed { port, cause }` (cause is the system's `code`, or the server error's `_tag` when none), exit 4 like `PortInUse`, sentence `cliText.startup.listenFailed`, joined to the three places, with tests for `EACCES`, `EADDRNOTAVAIL`, an error with no code and a non-object cause.
- **127-18, "extend devtoolsApp":** `devtoolsApp({ port, root, config, upstreams, holdsSecret })` mounts the proxy; `ServedApp.runningApp` takes the upstreams and a fetch layer; `startDevtools` moved to `test/support/RunningDevtools.ts` and takes an optional `Listener` layer.
- **Any plan:** the CLI's src and tests import only `@qadi/core`, `@qadi/http`, `@qadi/devtools` roots (and `@qadi/devtools/server` in tests); cli tests ran with `pnpm exec vitest run --project cli --maxWorkers=6 < /dev/null`; the flow `makeUpstream` and `routeUrl` is reused; `pnpm test:tstyche` (both passes) and `pnpm typecheck` ran before the final commit and exit 0; `it.live.each` takes flat values or objects, not row arrays.
- **Left to later plans, per the notes:** plan 30's browser proof (one stream request per upstream, the Sandbox tab sentence, nothing in storage) and plans 35/36's records and changesets were not touched.

## Task Commits

1. **Task 1 (tracer): one proxied route end to end** - `e0392a1e9` (feat)
2. **Task 2: every route, the index boundary, traversal, header hygiene both ways, redirects** - `5d5be2dbb` (feat)
3. **Task 3: streaming with interruption, no record inspection, a token search, the mutation scope** - `f22e78f72` (test), `ea1469a08` (chore)
4. **Carry-note refusals (TooManyUpstreams, ListenFailed) and cliText** - `3174b5ca0` (feat); typed reader fix `12a22e1a9` (test); mutation-driven cases `9b4270c9d` (test)

**Plan metadata:** the `docs(127-19)` commit that holds this file.

## Files Created/Modified

- `packages/cli/src/devtools/Proxy.ts` - the route table, the two allowlists, the index and path rules, the forwarding handler
- `packages/cli/src/devtools/Serve.ts` - the proxy is mounted; `TooManyUpstreams`, `ListenFailed`, the upstream bound check
- `packages/cli/src/ExitCode.ts`, `packages/cli/src/Bounds.ts` - the two refusals' codes; `MAX_UPSTREAMS`
- `packages/cli/test/devtools/Proxy.test.ts` - 92 cases over the web handler and one real socket
- `packages/cli/test/support/RunningDevtools.ts`, `ServedApp.ts` - shared command harness; the app with upstreams and a fetch layer
- `packages/devtools/src/model/CliText.ts` (+ tests, `surface.tst.ts`) - the two sentences and their pins
- `stryker.cli.mjs`, `scripts/check-mutation-files.mjs`, `AGENTS.md` - mutation scope and floor; section 13c's proxy bullet

## Decisions Made

See `key-decisions` above. The notable one a later plan must know: the proxy attaches the upstream request to nothing but the request fiber and the body's cancel, and the abort cases in `Proxy.test.ts` hold that.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] An upstream answer with no body failed the page's stream**
- **Found during:** Task 2 (the `whoCan` route, which the fixture does not mount, answers a 404 with an empty body)
- **Issue:** `HttpClientResponse.stream` reports an empty body as a failure, so the proxied response broke mid-answer instead of being empty
- **Fix:** `Stream.catchIf` on the empty-body error reason only; a mid-stream failure still fails the page (pinned by a case that errors a body after one chunk)
- **Files modified:** `packages/cli/src/devtools/Proxy.ts`, `packages/cli/test/devtools/Proxy.test.ts`
- **Committed in:** `5d5be2dbb`, `9b4270c9d`

**2. [Rule 1 - Bug] The upstream request carried trace headers**
- **Found during:** Task 2 (the exact request-header set failed: `traceparent` and `b3`)
- **Issue:** the HTTP client's tracer propagation added two headers outside the allowed set
- **Fix:** `Effect.provideService(HttpClient.TracerPropagationEnabled, false)` around the request
- **Files modified:** `packages/cli/src/devtools/Proxy.ts`
- **Committed in:** `5d5be2dbb`

**3. [Rule 3 - Blocking] The command harness lived inside `Serve.test.ts`**
- **Found during:** Task 3 (the token search and the real-socket stream case need `startDevtools`)
- **Fix:** moved `startDevtools`, `LoopbackListener`, `codeOf`, `linesOf` to `test/support/RunningDevtools.ts`; `Serve.test.ts` imports them, expectations unchanged. This is a test written earlier in this phase (plan 18, `71158ae30`), moved and not changed in what it asserts
- **Files modified:** `packages/cli/test/devtools/Serve.test.ts`, `packages/cli/test/support/RunningDevtools.ts`
- **Committed in:** `f22e78f72`

**4. [Plan-directed addition] `HttpClient.withScope` dropped**
- The plan text did not name it, but the first draft attached the upstream request to the request scope. Four interruption cases passed with it removed, so it went; the cases remain and prove the interruption without it.

---

**Total deviations:** 2 auto-fixed bugs (Rule 1), 1 blocking (Rule 3), 1 simplification. **Impact on plan:** none on scope; each was needed for a plan truth to hold.

**Owner-approved expectation change, standing item (8):** none were needed. `cliText.startup` gained two members, which the closed `keyof CliText` pin does not cover, so that pin is unchanged; `surface.tst.ts` gained two member-type pins and `ExitCode.test.ts` two rows of its refusal table (additions only).

## Issues Encountered

- A node server writes a response's head with its first body byte, so a real-socket stream case must have a frame written before the page's `fetch` can resolve. The real stream sends its prelude at once, so this is a property of the test's scripted stream, not of the proxy; the case states it in a comment.
- `Layer.fail` does not exist in this effect; a failing `Listener` is `Layer.effectContext(Effect.fail(...))`.

## Known Stubs

None.

## Threat Flags

None. The proxy is the surface T-127-79 to T-127-82 name, and each is mitigated and pinned: T-127-79 by the closed table, the strict index and the 404 cases with zero upstream requests; T-127-80 by both allowlists and their cases; T-127-81 by the interruption cases; T-127-82 by the byte-for-byte cases.

## Notes for later plans

- Plan 35 (records) and 36 (changesets): `cliText.startup` gained `tooManyUpstreams` and `listenFailed`, so the `@qadi/devtools` changeset names them beside `cliText.page`; BEH-QD-1059's mount sentence and the "seventeen options" lines in the note for plan 35 still stand. The proxy's rules (closed routes, allowlists, 404 and 403 behaviour, 502) have no behaviour entry yet.
- Plan 10 (gate 14, `node scripts/check-package-install.mjs`): not run here. `Proxy.ts` is not exported from `@qadi/cli`, so check 3l's start-up probe is unaffected unless it fetches `/u/0/...`; a probe of the packed bin serving a proxied route would be new coverage.
- The island's page was not rebuilt (`island-dist` is a git-ignored build product); the page calls the proxy through plan 20's client work, not this plan.
- Not run: gate 14 (`node scripts/check-package-install.mjs`), `bash spec/scripts/verify-traceability.sh --strict` (no spec text changed), the full `pnpm mutation` (a targeted run of `Proxy.ts` only, 96.55).

## Next Phase Readiness

Ready for the plan that adds the page's proxy client and the next command plans; the app serves `/u/<index>/<route>` for as many upstreams as `devtoolsApp` is given.

## Self-Check: PASSED

- Files exist: `Proxy.ts`, `Proxy.test.ts`, `RunningDevtools.ts`, `Bounds.test.ts` found.
- Commits `e0392a1e9`, `5d5be2dbb`, `f22e78f72`, `ea1469a08`, `12a22e1a9`, `3174b5ca0`, `9b4270c9d` are ancestors of HEAD.
- `git grep -n -e "__decisions" -e "__who-can" -e "__why-not" -e "__remedies" -- packages/cli/src` prints nothing.
- `pnpm exec vitest run --project cli --maxWorkers=6` 480 passed; `pnpm typecheck` exit 0; `pnpm test:tstyche` (both passes) exit 0; `node scripts/check-dod-table.mjs` (gate 11) and `node scripts/check-house-style.mjs` clean; `node scripts/check-api-surface.mjs` (gate 13) clean.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
