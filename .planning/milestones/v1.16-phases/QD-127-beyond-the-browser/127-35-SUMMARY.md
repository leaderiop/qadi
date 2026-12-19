---
phase: QD-127-beyond-the-browser
plan: 35
subsystem: spec
tags: [spec, traceability, adr, devtools-spec, agents, cli, mcp, joins, records]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plans 02 to 34: the CLI, the served dock, the MCP server and the joins, each with its tests"
provides:
  - "BEH-QD-1043 to BEH-QD-1075 as built, each naming the test files that hold it (41-devtools-beyond-the-browser.md Rev 1.7)"
  - "INV-QD-506 to INV-QD-516 with their sources and enforcing tests (invariants.md Rev 1.304)"
  - "44 traceability rows with real sources and tests, and 65 new §4 test-file rows (traceability.md Rev 1.516)"
  - "ADR-QD-249 Rev 1.7 and ADR-QD-250 Rev 1.1: Consequences and What enforces it as built; RemedyRun and remedyRunOf on both surface lists"
  - "spec/overview.md Rev 1.293: the rows that changed shape without a name change, the CLI's two tables whole"
  - "devtools-spec: 01-shell.md's CLI shell, five retired claims, four new registered claims of absence (CCR-QD-576)"
  - "AGENTS.md sections 13b, 13c and 16 as built"
affects: [127-36, 127-37, 127-38]

actuals:
  tokens: 117000
  tasks: 3
  commits: 3

plan_head_before: 8b984498d28c124db7f85bbfe1e3fdf58ae9ec27
plan_head_after: a85ec4a764d98abf046d6c11d2765c05e7bc6f8c

tech-stack:
  added: []
  patterns:
    - "a behaviour written before its code is rewritten as built: the sentence follows the code, the Tests paragraph names files"
    - "a retired claim of absence keeps its sentence as a `>` blockquote under the correction, and its ledger row goes"

key-files:
  created:
    - .planning/phases/QD-127-beyond-the-browser/127-35-SUMMARY.md
  modified:
    - spec/behaviors/41-devtools-beyond-the-browser.md
    - spec/behaviors/36-devtools-island.md
    - spec/behaviors/37-devtools-presets.md
    - spec/behaviors/40-devtools-exploring.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/overview.md
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md
    - spec/decisions/250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md
    - spec/devtools-spec/README.md
    - spec/devtools-spec/00-overview.md
    - spec/devtools-spec/01-shell.md
    - AGENTS.md
    - .planning/phases/QD-127-beyond-the-browser/127-surface-expected.txt
    - .planning/phases/QD-127-beyond-the-browser/127-surface-expected-deferred.txt
    - .planning/ROADMAP.md

key-decisions:
  - "Where the built code differs from a sentence written before it, the sentence changes (revision bump), never the code: a query and fragment are dropped not refused, a 5xx probe is Refused exit 3, a catalogue over the bound is TooLong, the proxy forwards Content-Type and Vary under its own Cache-Control and passes a 3xx through with no Location, Host is compared exactly, the preamble is capitalised, NotGranted carries no sentence, an over-bound parameter is the protocol's invalid-params error"
  - "No Listener type test exists; BEH-QD-1055 now says the literal host type and the spawned socket test hold the bind, rather than inventing a test"
  - "The CLI's four exclusions (no MCP over HTTP, no Live source, no open-trace command, no React-host join) are one ledger row (01-shell.md, not built, 4) under CCR-QD-576"
  - "RemedyRun and remedyRunOf (plan 15) join both expected surface lists and ADR-QD-249's Surface under the plan's own rule (CCR-QD-575); the compare against the base snapshot now equals 127-surface-expected.txt line for line"
  - "The qadi mcp command description is left as built (\"read-only\"); changing it is a code change outside this records plan"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03, DVCLI-04, DVMCP-01, DVMCP-02, DVMCP-03, DVJOIN-01, DVJOIN-02]

coverage:
  - id: D1
    description: "BEH-QD-1043 to BEH-QD-1075 and INV-QD-506 to INV-QD-516 state the code as built and are traced to existing tests"
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); grep -oE BEH-QD-10(4[3-9]|[56][0-9]|7[0-2]) spec/traceability.md | sort -u | wc -l = 30; every cited packages/ and examples/ path exists"
        status: pass
    human_judgment: true
    rationale: "Fidelity of each rewritten sentence to the code is a reading; the gates prove only that every id is traced and every path exists"
  - id: D2
    description: "Both ADRs' enforcement, the overview's changed rows, the retired claims and the surface lists"
    verification:
      - kind: other
        ref: "node scripts/check-devtools-claims.mjs (7 claims, 6 files); node scripts/check-api-surface.mjs (1388 exports); surface-diff compare base vs now equals 127-surface-expected.txt"
        status: pass
    human_judgment: false
  - id: D3
    description: "AGENTS.md sections 13b, 13c and 16 state the phase's rules"
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs (1341 files clean); node scripts/check-dod-table.mjs (34 steps, 332 references); node scripts/check-doc-examples.mjs (177 blocks)"
        status: pass
    human_judgment: false

duration: about 1h20m
completed: 2026-12-13
---

# Phase 127 Plan 35: Records Summary

**The phase's thirty-three behaviours and eleven invariants rewritten as the code was built and traced to their tests, both ADRs' enforcement and the overview's changed rows made current, the five claims that no CLI shell exists retired with four new ones registered, and AGENTS.md's island, CLI and publishing sections stating the phase's rules.**

## Performance

- **Duration:** about 1h20m
- **Completed:** 2026-12-13T11:58Z
- **Tasks:** 3 (Task 1 a tracer)
- **Files modified:** 17

## Accomplishments

- `41-devtools-beyond-the-browser.md` Rev 1.7: every behaviour's `Tests` paragraph names its test files (the CLI's 43 test files, the devtools, devtools-ui and http tests, the newsroom and plain-page specs), and every sentence the code differs from was corrected to the code. The intro no longer says the behaviours are written before their code.
- `invariants.md` Rev 1.304: INV-QD-506 to INV-QD-516 name real sources and enforcing tests; no "planned" is left.
- `traceability.md` Rev 1.516: the 33 BEH and 11 INV rows name sources and tests; §4 gains 65 rows, one per new test file (the CLI's, the joins', the model's, `WhyNotRoute.test.ts`, two Phase 126 fix tests that landed after the base, and four newsroom tests and specs).
- Mount options counted eighteen in `37-devtools-presets.md` (BEH-QD-963's title, anchor, fence and both requirements), `36-devtools-island.md` and `40-devtools-exploring.md`, every link to the new anchor updated.
- ADR-QD-249 Rev 1.7 and ADR-QD-250 Rev 1.1: an "As built" consequences list and a What-enforces-it section naming the house rules, gates 12 to 14 (checks 3l, 3e, 3m), the bundle sentinel, the spawned suites, the newsroom specs, the agreement member `mcp` and the mutation runs.
- `spec/overview.md` Rev 1.293: `RemoteDiagnostics.Read`'s `deployment`, `MeasuredUnder.draft`, `sourceFromStream`'s `onRetry`, `CatalogueWireRead.Decoded`'s `Required<Catalogue>`, `cliText`'s `startup` and `page` groups; the Commands and Tools tables stated whole; the Untrusted preamble cites INV-QD-514 (was INV-QD-511).
- devtools-spec: `01-shell.md` Rev 0.10 gains "The CLI shell"; the README's Not built paragraph and the topology table describe the CLI, old text as blockquotes; five ledger rows retire and one registers the CLI's four exclusions.
- AGENTS.md: §13b the `joins/` row, a `#joins` bullet and the upstreams strip item; §13c the served page's two live markers and `open()`, read-only by construction, and the bounds; §16 `@qadi/cli` among the `workspace:^` dependents with its bin and check 3l.
- ROADMAP.md phase-127 criterion 5 now matches DVJOIN-01's amended wording ("copies and identifies … proven to be the same trace").

## Task Commits

1. **Task 1 (tracer): behaviours and invariants as built, with traceability** - `a1ce5d273` (docs)
2. **Task 2: ADRs' enforcement, overview rows, retired claims** - `70656e415` (docs)
3. **Task 3: AGENTS.md** - `a85ec4a76` (docs)

**Plan metadata:** the commit that adds this file, STATE.md and ROADMAP.md.

The tracer's own verify ran end to end before Task 2: `spec:examples` and `spec-revise --check` passed; strict traceability failed only on CCR-QD-576 being cited by Task 2's work-in-progress in the same tree before its register row existed, which Task 2 then added (strict PASS 21, FAIL 0 from then on). The committed Task 1 tree held no citation of it.

## Final gate run (before the metadata commit)

All exit 0: `pnpm typecheck`, `pnpm test:tstyche` (both passes), `node scripts/check-doc-examples.mjs` (177 blocks), `node scripts/check-api-surface.mjs` (1388 exports), `node scripts/check-devtools-claims.mjs` (7 claims), `node scripts/check-dod-table.mjs` (34 steps, 332 references), `node scripts/check-house-style.mjs` (1341 files), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass). `pnpm build` and `surface-diff.mjs compare` (no KIND, ENTRY or REMOVED line; the 21 ADDED lines equal `127-surface-expected.txt`) ran in Task 2.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Accuracy] Spec sentences corrected to the built code** (Task 1). The list is in key-decisions; each is a behaviour or requirement sentence, never code, under revision 1.7 of file 41.

**2. [Rule 2 - Missing] RemedyRun and remedyRunOf were on neither expected surface list** (Task 2, carry note 22). Added to both lists and ADR-QD-249's Surface under its own rule, with the CCR-QD-575 amendment; `surface-diff compare` now equals the list.

**3. [Rule 1 - Accuracy] The overview's Tools paragraph cited INV-QD-511 for the Untrusted preamble**; it is INV-QD-514 (Task 2).

**4. [Rule 3 - Blocking] `spec-revise.mjs` cannot bump a `(draft)` revision**, so `01-shell.md` (0.10) and `00-overview.md` (0.12) were bumped by hand in the same format; `spec-revise --check` passes.

**5. [Rule 2 - Missing] ROADMAP.md criterion 5** still said "opens the same trace" (carry note 54); aligned to DVJOIN-01.

**Total deviations:** 5 auto-fixed. **Impact:** records only; no file under `packages/`, `examples/` or `scripts/` changed.

## Carry-notes lines naming 35

| Line | Subject | What was done |
| ---- | ------- | ------------- |
| 18 | refusals are unstyled | BEH-QD-1050 says a terminal refusal is `effect/cli`'s unstyled formatter, and which state lines are yellow and dim as built |
| 20 | seventeen to eighteen mount options | 37 (BEH-QD-963 title, anchor, fence, both requirements), 36, 40, the traceability row and §4 row, and every link to the anchor; BEH-QD-1059 passes the labels as `upstreams` |
| 22 | RemedyRun, remedyRunOf on the surface lists | both lists, ADR-QD-249 Surface, CCR-QD-575 amendment |
| 26 | changeset mentions `cliText.page` | not applied: changeset text is plan 36's (`cliText.page` is in BEH-QD-1054 and the overview row) |
| 29 | changeset names; the proxy's behaviour text | proxy text done in BEH-QD-1058 (route, allowlists, no redirect followed, trace propagation off); the changeset part is plan 36's |
| 30 | `Required<Catalogue>`, the byte pre-limit | BEH-QD-1053 and the overview row; the changeset part is plan 36's |
| 34 | `--redact`, the preamble, the instructions | BEH-QD-1066, BEH-QD-1067, BEH-QD-1063, AGENTS §13c |
| 36 | `NotRetained { held }`, the projected trace, tree nodes | BEH-QD-1069 (`{ depth, glyph, label, state }`), BEH-QD-1066 |
| 40 | `--pins`, `PinsRefused`, `who_can`, `run_assertions`, `runPins` | BEH-QD-1069, BEH-QD-1047; README is plan 36's |
| 42 | the `qadi mcp` description says read-only; `--dev-writes` docs | documented (BEH-QD-1062, BEH-QD-1071, BEH-QD-1043 states the description as built); the description itself was **not** changed: it is code (`mcp/Server.ts`) plus the overview row, which gates 13 and 14 compare, and this plan writes spec to the code. Left for plan 36 or the phase review |
| 45 | `TimedOut`, `RateLimited`, the three bounds, the call line, restart | BEH-QD-1072, AGENTS §13c |
| 46 | the page opens the dock with no chord | BEH-QD-1054, AGENTS §13c; the changeset part is plan 36's |
| 50 | changeset names for the joins | not applied: changeset only, plan 36's |
| 51 | AGENTS §13b `#joins`, `joins/` row, `JoinsLive` refusal; BEH-QD-1074/1075 planned | all done |
| 54 | BEH-QD-1073 Tests planned; ROADMAP criterion 5 | both done |
| 56 | a refetch the Command invalidated reads none recorded | BEH-QD-1074 |

"Any plan" lines acted on: line 19 (`pnpm test:tstyche` both passes ran, exit 0); the others concern code plans and did not apply.

## For later plans

- Plan 36: the changeset items of lines 26, 29, 30, 46 and 50, and the `qadi mcp` description question of line 42. The README of `@qadi/cli` already documents the flags.
- Plan 38: compare against `127-surface-expected.txt`, which now holds 21 lines.
- Phase review: BEH-QD-1046 now states that a 5xx on the probe is `Refused` (exit 3, "the server refused the stream"), not `Unreachable` as first specified; whether a 5xx should be exit 4 is a code decision.

## Known Stubs

None. Records only.

## Threat Flags

None. No code, endpoint or file access changed.

## Self-Check: PASSED

- Files exist: `spec/behaviors/41-devtools-beyond-the-browser.md`, `spec/devtools-spec/01-shell.md`, `spec/traceability.md`, `AGENTS.md`, this file.
- Commits `a1ce5d273`, `70656e415` and `a85ec4a76` are ancestors of HEAD; `git rev-list --count 8b984498d..HEAD` = 3.
- `grep -n "| \`01-shell.md\` | is not written" spec/devtools-spec/README.md` prints nothing; `grep -n "#joins" AGENTS.md` prints lines in §13b; `grep -n "@qadi/cli" AGENTS.md` prints lines in §13c and §16.
