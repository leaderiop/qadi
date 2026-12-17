---
phase: QD-127-beyond-the-browser
plan: 34
subsystem: devtools-ui
tags: [e2e, playwright, joins, trace-chip, newsroom-example, plain-page-example, production-absence]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plans 31 to 33: the caused-by join, the cause column and Inspector line, the trace chip, and effect's DevTools layer in the newsroom's development server"
provides:
  - "examples/effect-ui-newsroom/e2e/dev/joins.spec.ts: the browser proof of both joins in the development build (three cases)"
  - "one production absence case each in the newsroom's devtools.spec.ts and the plain page's production.spec.ts"
  - "the newsroom's server listens on 127.0.0.1 only (main.ts, README)"
affects: [127-35, 127-36, 127-37, 127-38]

requirements-completed: [DVJOIN-01, DVJOIN-02]

actuals:
  tokens: 3900
  tasks: 3
  commits: 4

plan_head_before: 52f0c6daaafe21f9c3613055f6cee644b939d9c3
plan_head_after: e393798864fb41d122987e6f9fc6cf39af4c57c8

tech-stack:
  added: []
  patterns:
    - "a join is proved in a browser by reading the trace id off the Command's own request (the `traceparent` header) and finding the decision row by it, never by time or by what the page shows"

key-files:
  created:
    - examples/effect-ui-newsroom/e2e/dev/joins.spec.ts
  modified:
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/plain-page/e2e/production.spec.ts
    - examples/effect-ui-newsroom/src/server/main.ts
    - examples/effect-ui-newsroom/README.md

key-decisions:
  - "The publish row is found by the trace id the publish request carries in its `traceparent` header (the browser sets it from the Command's span), and its policy `publishArticle`; a row under the same trace is the server's decision made inside that request. The plan's wording `a none recorded publish row is a browser-path difference` did not occur: the header is on the request and the rows join."
  - "Each development case publishes a generated draft of its own (a-002, a-006, a-010) that no other spec reads, so the spec holds in any order and beside the others; no domain file changed."
  - "The newsroom's server now binds 127.0.0.1 only (`host: Config.succeed(\"127.0.0.1\")`): the owner's rule for every server this plan starts, and carry note 55 recommended it. A plain string host is read by `Config.Wrap` as a record and overflows the stack, so the value is a `Config`."

patterns-established:
  - "a miss is asserted as a set: every row after the publish row under another trace reads `none recorded`, at least one exists, no cause cell is blank and no text on the page matches `no cause`"

duration: about 15 min
completed: 2026-12-13
status: complete

coverage:
  - id: D1
    description: "In the newsroom's development build the editor's publish decision, made inside the PublishArticle Command's request, shows the Command's name and path in the Log's cause column and in the Inspector's caused-by line; every row naming the Command carries the request's trace"
    requirement: DVJOIN-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/joins.spec.ts#the editor's publish decision is caused by the PublishArticle Command"
        status: pass
    human_judgment: false
  - id: D2
    description: "A decision the page asked for after the publish, under a trace of its own, reads none recorded in the cell and the Inspector's line, no cause cell is blank and no text says no cause"
    requirement: DVJOIN-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/joins.spec.ts#a decision the page asked for after the publish"
        status: pass
    human_judgment: false
  - id: D3
    description: "Copy for Effect DevTools puts the row's trace id, which is the one the publish request carried, on the page's clipboard and announces Copied in the status region"
    requirement: DVJOIN-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/joins.spec.ts#Copy for Effect DevTools puts the row's trace id on the clipboard"
        status: pass
    human_judgment: false
  - id: D4
    description: "In the newsroom's and the plain page's production builds the Log has nine columns, the Inspector has no caused-by line and no chip, and no loaded script holds qadi-joins-live"
    requirement: DVJOIN-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/devtools.spec.ts#the production build holds no joins"
        status: pass
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#a production build holds no joins"
        status: pass
    human_judgment: false
---

# Phase 127 Plan 34: the joins, part four (browser proof) Summary

**Both joins proved in a real development browser by the trace id on the publish request itself, and proved absent from the newsroom's and the plain page's production builds by column count, missing lines and a marker scan; the newsroom's server now binds 127.0.0.1 only.**

## Performance

- **Duration:** about 15 min
- **Started:** 2026-12-13T05:23:00Z
- **Completed:** 2026-12-13T05:39:00Z
- **Tasks:** 3
- **Files modified:** 5 (1 created, 4 modified)

## Accomplishments

- **The development proof.** `joins.spec.ts` signs the editor in, opens a draft and the dock, presses `Publish article` and reads the trace id from the `traceparent` header of the `POST /api/articles/:id/publish` the `PublishArticle` Command sent. The server's publish decision (the row under that trace whose policy is `publishArticle`) shows `newsroom/PublishArticle (/App/ArticlePage[/articles/a-002])` in its `cause` cell, with the hidden description `dockText.joins.description` says, and the Inspector's `caused by` line repeats it with the name and the path as code. Every row whose cell names the Command carries that trace, which is the join by trace and by nothing else.
- **The miss.** After the publish the invalidated queries ask again under traces of their own; every such later row reads `none recorded` (cell and Inspector line), no cause cell is blank and no text on the page matches `no cause`.
- **The chip.** With `clipboard-read` and `clipboard-write` granted, `Copy for Effect DevTools` puts the Inspector's trace id on the clipboard; the test reads it back and finds it equal to the id the publish request carried; `Copied` shows in the chip's result and in the dock's status region; `Select trace id` is absent.
- **Production absence.** One case each beside the existing production cases: the Log header has nine columns and none named `cause`, a selected row's Inspector has its ids line but no `caused by` line, no chip row and no `Copy for Effect DevTools` button, and no loaded script response holds `qadi-joins-live` (the dock's own chunk is read as the control). The marker is present in `dist-dev/client` and in no production build.
- **Loopback only.** `main.ts` passes `host: Config.succeed("127.0.0.1")`, so a developer or an e2e run does not serve the development routes on every interface (carry note, 127-30 and 127-33).

## Task Commits

1. **Task 1: publish in the development newsroom, the dock names `PublishArticle` (tracer)** - `ab0d99af7` (test)
2. **Task 2: the chip's copy and the honest miss** - `7d673872e` (test)
3. **Task 3: absent in two production builds** - `e39379886` (test)
4. **The loopback bind** - `4d23eb2a3` (fix), made first because every server this plan started needed it

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `examples/effect-ui-newsroom/e2e/dev/joins.spec.ts` - the three development cases
- `examples/effect-ui-newsroom/e2e/devtools.spec.ts` - the production absence case (additive: the `dockText` import, `JOINS_LIVE` and one `describe`)
- `examples/plain-page/e2e/production.spec.ts` - the same case for the plain page (additive)
- `examples/effect-ui-newsroom/src/server/main.ts`, `README.md` - the 127.0.0.1 bind

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The plan's verify command cannot select a spec under `--project`**
- **Found during:** Task 1
- **Issue:** `playwright test --project development e2e/dev/joins.spec.ts` reads the path as a second project name (`--project` is variadic) and fails with `Project(s) "e2e/dev/joins.spec.ts" not found`.
- **Fix:** the spec path comes first: `playwright test e2e/dev/joins.spec.ts --project development`. The same for the production specs.
- **Files modified:** none (a command form).

**2. [Rule 2 - Missing critical] The newsroom's server bound every interface**
- **Found during:** Task 1 (starting the e2e servers)
- **Issue:** the owner's rule for this run is that every server binds 127.0.0.1 only; `main.ts` gave `NodeHttpServer.layerConfig` no host, so the example's committed e2e bound a wildcard on 3221 and 3222 (carry notes for plan 30 and plan 33). A plain `host: "127.0.0.1"` in the `Config.Wrap` options overflows the stack in `Config.unwrap`, so the value is `Config.succeed("127.0.0.1")`.
- **Fix:** `host: Config.succeed("127.0.0.1")`, a doc line in `main.ts` and one sentence in the README. Playwright's `localhost` URL and the cli spec's `localhost` upstream still reach it.
- **Files modified:** `examples/effect-ui-newsroom/src/server/main.ts`, `examples/effect-ui-newsroom/README.md`
- **Committed in:** `4d23eb2a3`

**3. [Rule 3 - Blocking] `D-35` in two comments**
- **Found during:** Task 3 (`node scripts/check-house-style.mjs`, `[no-planning-id]`)
- **Fix:** the two `JOINS_LIVE` comments cite `INV-QD-516` only.
- **Committed in:** `e39379886`

**4. The plan's draft article.** The plan says the editor opens "the draft article"; the dev specs share one server and `page-pause.spec.ts` and the Access specs read the two named drafts, so each case here publishes a generated draft (`a-002`, `a-006`, `a-010`) that no other spec touches. No domain file changed.

**Total deviations:** 3 auto-fixed (1 missing critical, 2 blocking) and 1 note. **Impact on plan:** none on scope; every must-have is built.

## Authentication Gates

None.

## Issues Encountered

- **`e2e/cli-devtools.spec.ts:163` ("the secret leaves the address bar, a reload shows the no-session sentence ...") failed in 3 of 4 runs here and passed in 1, and in the full-suite run.** It asserts that nothing under `/u/` or `/qadi-cli/` is requested after the reload's document request, and the failing runs saw `/u/0/__why-not`: a probe of the previous document still in flight, which the spec's own comment says it expects to filter. It passed when the host was slower (5.4 s against 1.6 to 2.2 s), so it reads as a race of that spec (plan 127-30), and it never touches the newsroom server's bind, which the spec reaches over `localhost`. I could not run it against the previous wildcard bind (the owner's rule forbids starting one), so "pre-existing" is an inference, not a measurement. I did not change the spec: its expectation is an existing one. The plan's own verification does not run it. The phase review or plan 38 should look at it (a settle before the reload, or a filter on the old document's requests).
- No server is left: `lsof` shows nothing on 3221, 3222, 3231, 3298 or 3299, and no playwright, `vite preview` or `qadi devtools` process of mine remains. No throwaway config was made.

## Owner-approved expectation changes and test updates

None. No existing expectation changed; the two production specs gained only added lines (`git diff -U0` shows no removed line).

## Known Stubs

None.

## Threat Flags

None. T-127-119 is mitigated by the two production absence cases and the marker scan (a positive control: `qadi-joins-live` is in `dist-dev/client` and in neither production build); T-127-120 by the trace-only join, read off the request's `traceparent`, and the refetch's `none recorded` case.

## Carry-notes acted on

- "Phase review / Close-out regression: set host 127.0.0.1 in examples/effect-ui-newsroom src/server/main.ts ... and run its e2e with it": done, and the newsroom's full Playwright suite ran with it (70 of 71 passed; the one failure is the `cli-devtools.spec.ts` race above).
- "Any plan that changes a published signature: run pnpm test:tstyche": no published signature changed; `pnpm test:tstyche` (both passes, 114 files, 648 tests) exits 0 anyway.
- "Any plan running cli tests ... pnpm exec vitest run --project cli": no cli unit test run here; the cli's e2e is the one above.
- Every other line names a different plan or a command or MCP plan and does not apply. For a later plan: `CausedBy`'s `NoCommandRecorded` for a refetch the Command itself invalidated is the honest answer the index gives (a refetch runs under a trace of its own), and plan 35's behaviour text may say so.

## Verification

- `pnpm build`, `pnpm --filter @qadi/example-effect-ui build:dev`, `build:e2e` and `pnpm --filter @qadi/example-plain-page build` exit 0.
- `playwright test e2e/dev/joins.spec.ts --project development`: 3 passed, three runs in a row.
- `playwright test e2e/devtools.spec.ts --project chromium`: 15 passed. `pnpm --filter @qadi/example-plain-page exec playwright test e2e/production.spec.ts`: 15 passed.
- The newsroom's full suite (`playwright test`, both projects, 3221 and 3222): 70 passed, 1 failed (`cli-devtools.spec.ts:163`, above).
- `git grep -n -e "3211" -e "3212" -- examples/effect-ui-newsroom/e2e` prints nothing; `git diff -U0` of the two production specs shows only added lines.
- `pnpm typecheck` exit 0; `pnpm test:tstyche` (both passes) exit 0; `node scripts/check-house-style.mjs` clean. Gate 14 (`node scripts/check-package-install.mjs`) not run: nothing packed changed.
- Not run: the Next example's e2e (ports 3211/3212, the owner's tunnel).

## Next Phase Readiness

- The joins are proved end to end: plan 35 (records) can state that the Command's trace reaches the server decision through the browser's own fetch (the request carries a W3C `traceparent` and a `b3` header), and plan 38's regression run should include `e2e/dev/joins.spec.ts`.
- The `cli-devtools.spec.ts:163` race needs an owner or the phase review (above).

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*

## Self-Check: PASSED

- Created: `examples/effect-ui-newsroom/e2e/dev/joins.spec.ts` exists.
- Commits exist: `4d23eb2a3`, `ab0d99af7`, `7d673872e`, `e39379886`.
