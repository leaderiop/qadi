---
phase: QD-120-data-plane
plan: 14
subsystem: devtools
tags: [devtools-source, examples, gate-14, docs, website]

requires:
  - phase: QD-120-data-plane
    provides: "sourceFromStream (plan 11), devtoolsCors (plan 12), the EventSource source's deletion (plan 13)"
provides:
  - "The Next.js newsroom example's dock reads the server log through sourceFromStream with FetchHttpClient.layer; its Playwright run passes"
  - "Gate 14's packed consumer probes sourceFromStream through a scripted HttpClient layer"
  - "The devtools and http READMEs and the website's devtools page show sourceFromStream"
affects: [QD-120 plan 17 (spec/overview.md rows, spec rows, changesets, the Breaking upgrade note)]

requirements-completed: [DVDATA-08]

actuals:
  tokens: 9000
  tasks: 3
  commits: 3

plan_head_before: 90f136753d5b59cc5505b7b6ef57416d476e02e9
plan_head_after: c6722245d4af5a40d9827df88c3a0f97af4ca69b

tech-stack:
  added: []
  patterns:
    - "A packed-consumer probe serves SSE through HttpClient.make over Layer.succeed(HttpClient.HttpClient, ...) with an absolute URL"

key-files:
  created: []
  modified:
    - examples/nextjs-newsroom/src/client/Dock.tsx
    - examples/nextjs-newsroom/src/client/DockMount.tsx
    - scripts/check-package-install.mjs
    - packages/devtools/README.md
    - packages/http/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "The newsroom dock is same-origin, so FetchHttpClient.layer alone carries the session cookie; no RequestInit was needed (the Playwright run passes, including the cookie-authorized stream tests)"
  - "Docs show the cross-origin cookie as FetchHttpClient.RequestInit with credentials: include, plus devtoolsCors with an exact origin on the server; no doc or example shows a token in a URL"

coverage:
  - id: D1
    description: "The example dock reads server decisions through sourceFromStream; the example's typecheck, unit tests, build and 30 Playwright tests pass"
    requirement: "DVDATA-08"
    verification:
      - kind: command
        ref: "pnpm --filter @qadi/example-nextjs check"
        status: pass
    human_judgment: false
  - id: D2
    description: "Gate 14's packed consumer calls sourceFromStream: newest capacity live frames kept, capacity zero refused with the sourceFromStream message, no request made before the refusal"
    requirement: "DVDATA-08"
    verification:
      - kind: command
        ref: "pnpm spec:package"
        status: pass
    human_judgment: false
  - id: D3
    description: "No compiled doc, README or website page names the removed source; every touched fence compiles"
    requirement: "DVDATA-08"
    verification:
      - kind: command
        ref: "pnpm spec:examples && pnpm spec:website-examples"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 14: Examples, gate 14 and docs move to sourceFromStream Summary

**The newsroom example's dock, gate 14's packed consumer and the devtools and http READMEs plus the website's devtools page now use `sourceFromStream` (host `HttpClient` layer, headers per attempt, `RequestInit` credentials for cross-origin cookies, connection states, dropped count); nothing a user copies or a gate runs names the removed source.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-05
- **Tasks:** 3 (one tracer)
- **Files:** 7 modified

## Accomplishments

- Task 1 (tracer): `Dock.tsx` builds `sourceFromStream({ url: "/api" + devtoolsPath("decisions"), httpClient: FetchHttpClient.layer, onMalformed })`; the doc comments say a refused stream ends in `Refused { status }` and that `DockMount`'s `ssr: false` is for measuring and opening a connection (the new source has no construction-time global check). `pnpm --filter @qadi/example-nextjs check` passes with all 30 Playwright tests, including the cookie-authorized stream tests, so same-origin default credentials suffice. The tracer was re-verified end to end before expansion.
- Task 2: `DEVTOOLS_RUNTIME_PROBES` is `["sourceFromStream"]`; the consumer serves the SSE frames from a scripted `HttpClient` layer and probes the newest-`capacity` rule, the zero-capacity refusal message and "no request before the refusal" (the client counts requests). `pnpm spec:package` passes: 10 packages, 615 runtime exports.
- Task 3: both READMEs and the website page show `sourceFromStream` with the option set (`url`, `httpClient`, `headers`, `syncTimeout`, `capacity`, `onMalformed`), the four states and which are terminal, `Last-Event-ID` resume, cross-origin cookies and the dropped count. `pnpm spec:examples` (126 blocks) and `pnpm spec:website-examples` (101) compile.

## Task Commits

1. **Task 1 (tracer): the example dock** - `91c9f07e` (feat)
2. **Task 2: gate 14's consumer** - `5b75b424` (test)
3. **Task 3: READMEs and website** - `c6722245` (docs)

## Expectation changes

| File | Assertion | Old | New |
|------|-----------|-----|-----|
| scripts/check-package-install.mjs | `expect("the sink wire writes version ...", WIRE_VERSION, ...)` | 3 | 4 |
| scripts/check-package-install.mjs | `expect("the sink wire reads versions ...", WIRE_VERSIONS.join(","), ...)` | "2,3" | "2,3,4" |

Both are version pins that moved to the exact value ADR-QD-234 locks (wire version 4, `WIRE_VERSIONS` `[2, 3, 4]`; plan 02's summary). Gate 14 had not been run since that change.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Gate 14's wire-version pins were stale**
- **Found during:** Task 2 (`pnpm spec:package`)
- **Issue:** the consumer asserted `WIRE_VERSION` 3 and `WIRE_VERSIONS` "2,3"; core ships 4 and "2,3,4" per ADR-QD-234, so the gate failed at runtime for a reason outside this plan's probes.
- **Fix:** the two pins read 4 and "2,3,4", listed under Expectation changes.
- **Commit:** `5b75b424`

**2. [Rule 3 - Blocking] A compiled upgrading.md fence that does not name the removed source broke the website gate**
- **Found during:** Task 3 (`pnpm spec:website-examples`)
- **Issue:** the "0.12: a checked baseline carries its own reading" After fence reads `baseline.reason` on `Baseline`, which plan 06 widened with a `NotCompared` arm, so it no longer compiled.
- **Fix:** its fence language changed from `typescript` to `ts` (reference, not compiled), text unchanged, the same treatment the plan prescribes for the two fences that name the removed source.
- **Commit:** `c6722245`

**3. [Plan wording] The consumer's stream URL is absolute.** An `HttpClient` resolves the request URL before `execute` runs, so a relative `/__decisions` fails with `ERR_INVALID_URL` and the source retries forever (the first run timed out for this reason); the probe uses `http://localhost/__decisions`.

**4. [Plan wording] Three upgrading.md fences became `ts`**, not only those naming the removed source: two name `sourceFromEventSource` (the 0.13 `onMalformed` After and the `capacity` After), plus the one in deviation 2. Only the fence language changed; no upgrade note's text was edited.

**Total deviations:** 4 (2 blocking fixes, 2 wording notes). **Impact:** none on behaviour or scope.

## Issues Encountered

None open. `git grep sourceFromEventSource` outside `.planning/` still hits CHANGELOGs, `.changeset/*`, `upgrading.md` (historical notes) and `spec/` (README, behaviors 26 and 27, ADRs 047, 049, 095, 097, 153, 220 and 237, invariants, overview, roadmap, traceability). The spec files are plan 17's (`spec/overview.md` rows, BEH-QD-916 text); the pending `.changeset/*` files that name it are also for plan 17's changesets.

## Threat Flags

None. T-120-39 mitigated: every doc and example sends credentials by headers or `RequestInit` and no URL carries a token. T-120-SC: nothing installed (`FetchHttpClient` is part of `effect`).

## Known Stubs

None.

## Self-Check: PASSED

- Commits `91c9f07e`, `5b75b424`, `c6722245` are on HEAD; `commits: 3` is `git rev-list --count 90f13675..HEAD`.
- Acceptance greps print 0: `Dock.tsx`, `DockMount.tsx`, both READMEs, the website devtools page and `scripts/check-package-install.mjs` (the last for `sourceFromEventSource|DecisionEventSource`).
- Green at the tip: `pnpm --filter @qadi/example-nextjs check` (30 Playwright tests), `pnpm spec:package`, `pnpm spec:examples`, `pnpm spec:website-examples`, `pnpm vitest run` (377 files, 9402 tests), `pnpm test:tstyche`, `pnpm test:bdd` (605), `pnpm typecheck`, `pnpm lint` (`house-style: 756 file(s) clean`).
