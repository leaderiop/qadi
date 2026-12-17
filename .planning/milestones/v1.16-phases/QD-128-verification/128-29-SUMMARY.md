---
phase: QD-128-verification
plan: 29
subsystem: docs
tags: [website, astro, starlight, cli, mcp, upgrade-guide]

requires:
  - phase: 127-beyond-the-browser
    provides: "@qadi/cli as shipped after its review fixes: the four commands, the seven MCP tools, the call bounds, --redact, --dev-writes, the credential rules"
  - phase: QD-128-verification
    provides: "plan 128-28's devtools and devtools-ui pages, which this page links"
provides:
  - "apps/website docs/packages/cli.md: the CLI and MCP server page"
  - "one sidebar line for it in astro.config.mjs"
  - "the upgrade guide's missing v1.16 section (a gate instance's decision id)"
  - "ledger row L-96 closed; no ledger row is open"
affects: [website milestone v1.17 merge, phase 128 verification]

actuals:
  tokens: 7320
  tasks: 3
  commits: 4
plan_head_before: 368c125c472dcf93209539ec75aac1b6806c216a
plan_head_after: 5a35b5c8db2fd644f1d42fc99c568dc97475464a

tech-stack:
  added: []
  patterns:
    - "A website example sets QADI_TOKEN with `read -rs` and `export`, never as a command-line assignment, so no example puts a credential in argv or shell history"

key-files:
  created:
    - apps/website/src/content/docs/docs/packages/cli.md
    - .planning/phases/QD-128-verification/128-29-base.sha
  modified:
    - apps/website/astro.config.mjs
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - .planning/phases/QD-128-verification/128-ui-ledger.md

key-decisions:
  - "The CLI page's flags are checked against the built command tree (packages/cli/src), because spec/overview.md's Commands table lists commands and their descriptions and no flags"
  - "30 of the milestone's 31 Breaking paragraphs already had their 0.13 upgrade sections; two pairs of paragraphs (the model half and the dock half of explaining, and of policy work) share one section that covers both, and only GateInstance.decisionId lacked one"
  - "The upgrade guide's existing @qadi/cli section showed QADI_TOKEN=… on a command line; it now sets the token with read -rs and links the CLI page, so no website example shows a credential on a command line"

patterns-established:
  - "A CLI website page reads packages/cli/README.md and the source, and every name it uses is listed against its overview row or source definition in the plan SUMMARY"

requirements-completed: [DVVER-05]

coverage:
  - id: D1
    description: "docs/packages/cli.md documents install and the Node floor, credentials through QADI_TOKEN and QADI_HEADERS only, the exit codes, qadi tail, qadi explain, qadi devtools and qadi mcp (the seven tools and their grants, --redact, --dev-writes, client registration), and the site builds and links it"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "pnpm spec:website-examples (node scripts/check-website-doc-examples.mjs): 171 block(s) compile"
        status: pass
      - kind: other
        ref: "pnpm website (node scripts/check-website-build.mjs): /docs/packages/cli/index.html built, 48 pages"
        status: pass
    human_judgment: true
    rationale: "That each sentence matches the shipped CLI was checked by reading the README and source; no test reads the page's prose against the code"
  - id: D2
    description: "astro.config.mjs gains exactly one line, the @qadi/cli sidebar entry after @qadi/devtools-ui's"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "git diff 128-29-base.sha -- apps/website/astro.config.mjs: one added line, no removed line"
        status: pass
    human_judgment: false
  - id: D3
    description: "every Breaking paragraph of the milestone's changesets has a 0.13 section in the upgrade guide"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "pnpm spec:website-examples && pnpm website && pnpm exec changeset status"
        status: pass
    human_judgment: true
    rationale: "The pairing of paragraphs to sections was made by reading; the table below is the evidence"

duration: 7min
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 29: The CLI and MCP Website Page Summary

**A new `@qadi/cli` website page that documents the four commands, the seven read-only MCP tools with the grant each asks, `--redact`, `--dev-writes` against a development deployment only, the exit codes and the environment-only credentials, as phase 127's review fixes left them; one sidebar line; and the one v1.16 breaking change the upgrade guide lacked.**

## Performance

- **Duration:** about 7 min (host load average 52 to 74 during the run)
- **Started:** 2026-12-15T16:08:14Z
- **Completed:** 2026-12-15T16:15Z
- **Tasks:** 3
- **Files modified:** 5 (two created, three modified)

## Accomplishments

- `apps/website/src/content/docs/docs/packages/cli.md` (new): install (`npx @qadi/cli --help`, or a pinned development
  dependency), Node `>=22.19.0` from `engines.node`, the upstream URL, `QADI_TOKEN` and `QADI_HEADERS` (never argv, and why),
  every credential refusal (a `--header` credential, a userinfo URL, a credential set twice, a `QADI_TOKEN` a header cannot carry,
  a remote `http:` upstream when any credential is set, every `QADI_HEADERS` line counting as one), one exit-code table (2, 3, 4 for
  a 5xx, a 408 or a 429, 5, 130), `qadi tail`, `qadi explain` (why-not from the read; remedies behind the exact `204` of the
  `remedies` grant, verified by re-evaluation), `qadi devtools` (`127.0.0.1` only, the per-run secret in the link's fragment dropped
  on load, the link is the key, the proxy's closed table, up to 16 upstreams), and `qadi mcp` (stdout carries only JSON-RPC, a
  registration JSON with the token in `env` and never in `args`, the seven tools and their grants with remedies needing `whyNot`
  too, `--redact`'s three forms, the typed refusals, the call bounds of 10 s, 60 a minute and 4 at once, `listChanged` advertised
  by the library and never sent, `--dev-writes` refused with exit 2 against a server that does not declare a development deployment).
- `apps/website/astro.config.mjs`: one line, `{ label: "@qadi/cli", slug: "docs/packages/cli" }`, after `@qadi/devtools-ui`'s.
- `apps/website/src/content/docs/docs/reference/upgrading.md`: `## 0.13: a gate instance carries its decision's id`, with a compiled
  `GateInstance` built through `decisionIdOf`; the `@qadi/cli` section's example no longer assigns the token on a command line, and
  it links the new page.
- `128-ui-ledger.md`: L-96 is fixed (its website half by `ab2abf7df` and `f4ff33c3e`); the Counts section gains a block with no
  open row.

## Task Commits

1. **Task 1: The CLI page end to end: its opening and `qadi tail`, reachable from the sidebar** - `ab2abf7df` (docs)
2. **Task 2: `qadi explain`, `qadi devtools` and `qadi mcp`** - `f4ff33c3e` (docs)
3. **Task 3: The v1.16 breaking changes in the upgrade guide** - `27b9d412c` (docs)
4. **Ledger: L-96 closed** - `5a35b5c8d` (docs)

Tracer gate after Task 1: interactive run, `end-of-phase`, automated-only verify; re-run passed, so expansion continued.

## Name-to-row check

Commands, against `spec/overview.md`'s `@qadi/cli` Commands table:

| Name on the page | Row |
| --- | --- |
| `qadi` (as `npx @qadi/cli --help`) | `qadi` |
| `qadi tail` | `qadi tail` |
| `qadi explain` | `qadi explain` |
| `qadi devtools` | `qadi devtools` |
| `qadi mcp` | `qadi mcp` (its "read-only unless --dev-writes" wording matches the page) |

Tools, against the Tools table (name and mode):

| Name on the page | Row | Mode |
| --- | --- | --- |
| `list_decisions` | `list_decisions` | read-only |
| `explain` | `explain` (whyNot; remedies with whyNot) | read-only |
| `check` | `check` | read-only |
| `simulate` | `simulate` | read-only |
| `who_can` | `who_can` (the server's whoCan permission) | read-only |
| `run_assertions` | `run_assertions` | read-only |
| `diff_policy` | `diff_policy` | read-only |
| `draft_policy` | `draft_policy` | dev-writes |
| `draft_fixtures` | `draft_fixtures` | dev-writes |
| `draft_clear` | `draft_clear` | dev-writes |

Flags: the Commands table holds no flags, so each flag was checked against the command tree the table is read from:

| Flag on the page | Defined at |
| --- | --- |
| `--backlog`, `--verdict`, `--environment`, `--text`, `--json` (tail) | `packages/cli/src/Tail.ts:71-92` |
| `--json` (explain) | `packages/cli/src/Explain.ts:294` |
| `--header` (all four) | `packages/cli/src/Flags.ts:11`, used by `Tail.ts:70`, `Explain.ts:293`, `devtools/Serve.ts:126`, `mcp/Server.ts:118` |
| `--port` | `packages/cli/src/devtools/Serve.ts:128` |
| `--catalogue` (devtools, mcp) | `packages/cli/src/Files.ts:14` |
| `--pins` | `packages/cli/src/Files.ts:87` |
| `--redact` | `packages/cli/src/mcp/McpRedaction.ts:52` |
| `--dev-writes` | `packages/cli/src/mcp/Mode.ts:30` |
| `--help` | the command library's built-in |

Grants, against `packages/cli/src/mcp/ToolGrant.ts`'s `toolGrant`: every row of the page's tools table equals the table's row.
Bounds, against `packages/cli/src/Bounds.ts`: 16 upstreams, backlog 20 and 10,000, cells 64 and 256, 32 paths of 128, input
100,000, 16 drafts, 10,000 ms, 60 a minute, 4 at once. The refusal words (`tokenMalformed`, `insecureUpstream`) were read from
`packages/devtools/src/model/CliText.ts`.

No `typescript` fence is on the CLI page (it has no import surface); its `sh` and `json` fences are not compiled. No `args` array
holds a credential, and no example assigns a credential on a command line.

## Breaking paragraphs and their upgrade sections

The milestone's changesets are the 42 files added to `.changeset/` since `e57a2e7d2` (the start of v1.16); 20 of them hold 31
`**Breaking.**` paragraphs.

| Changeset, paragraph | Upgrade section (`## 0.13: …`) |
| --- | --- |
| `core-gate-instance-decision-id` #1 | a gate instance carries its decision's id (**added by this plan**) |
| `core-sealed-evaluation` #1 | a sealed evaluation also seals metrics, spans and log lines |
| `core-wire-version-1` #1 | the decision wire is version 1, and records written before this release are not readable |
| `devtools-beyond-the-browser` #1 | a third grant, why-not |
| `devtools-beyond-the-browser` #2 | the diagnostics answer declares its deployment |
| `devtools-beyond-the-browser` #3 | `MeasuredUnder` names the draft it measured |
| `devtools-beyond-the-browser` #4 | the dock model gains the command index |
| `devtools-beyond-the-browser` #5 | the words a dock and a terminal share |
| `devtools-dock-moves-to-island` #1 | the React dock is replaced by the island |
| `devtools-explaining` #1 | the dock explains a decision, and remedies need a grant |
| `devtools-exploring` #1 | one grant concept replaces the remedies grant |
| `devtools-exploring` #2 | the dock model gains the matrix |
| `devtools-exploring` #3 | the dock model gains who-can |
| `devtools-exploring` #4 | the dock model gains port faults |
| `devtools-exploring` #5 | the dock model gains the sandbox's lane |
| `devtools-exploring` #6 | the Sandbox tab, the banner and the `#sandbox` condition |
| `devtools-model-is-public-and-counts-its-drops` #1 | the dock model is public, and states what it lost and how full it is |
| `devtools-policy-work` #1 | the dock does policy work |
| `devtools-source-from-stream` #1 | `sourceFromStream` replaces `sourceFromEventSource` |
| `devtools-ui-beyond-the-browser` #1 | the mount's `upstreams` option |
| `devtools-ui-beyond-the-browser` #2 | the joins, and `DevtoolsTimeTravel` gains `commands` |
| `devtools-ui-explaining` #1 | the dock explains a decision, and remedies need a grant (one section for the model and the dock) |
| `devtools-ui-exploring` #1 | the dock's Access tab and the subjects option |
| `devtools-ui-exploring` #2 | the Sandbox tab, the banner and the `#sandbox` condition |
| `devtools-ui-policy-work` #1 | the dock does policy work (one section for the model and the dock) |
| `devtools-ui-presets-and-on-demand` #1 | devtools in two calls, and the dock loads on demand in production |
| `http-reauth-on-by-default` #1 | the decision stream re-checks its reader every minute |
| `http-remedies-route` #1 | the dock explains a decision, and remedies need a grant (its "What a host adds" part: `/__remedies`, the `DevtoolsRoute` member) |
| `http-who-can-route` #1 | who-can has its own grant route |
| `http-why-not-route` #1 | why-not has its own grant route |
| `react-gate-registry-is-cores` #1 | the gate registry contract is `@qadi/core`'s |

## Decisions Made

- Flags are checked against the source command tree, since the overview's Commands table names commands only.
- Paragraphs whose model half and dock half are one feature share the section that already covers both, rather than gaining a
  duplicate; only a paragraph with no section gained one.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] The upgrade guide's `@qadi/cli` example put the token on a command line**
- **Found during:** Task 3
- **Issue:** `QADI_TOKEN=… npx @qadi/cli tail …` in `upgrading.md` puts a credential into shell history, against the plan's
  prohibition and threat T-128-39 (the page claims credentials never land in history when set its way).
- **Fix:** the example sets the token with `read -rs QADI_TOKEN && export QADI_TOKEN`, and the section links the CLI page.
- **Files modified:** `apps/website/src/content/docs/docs/reference/upgrading.md`
- **Verification:** `grep -rn "QADI_TOKEN=" apps/website/src/content/docs` finds nothing; gates 29 and 30 pass.
- **Committed in:** `27b9d412c`

**2. [Scope note] The ledger edit is outside `files_modified`**
- The brief assigned L-96's website half to this plan; the ledger row and a Counts block were edited in their own commit
  `5a35b5c8d`, as plan 128-28 did for L-34.

**Total deviations:** 1 auto-fixed (missing critical), 1 scope note.
**Impact on plan:** none on scope; the fix keeps the website consistent with the page's own credential rule.

## Issues Encountered

- Not every README example avoided a command-line token (`QADI_TOKEN=… qadi tail …` in `packages/cli/README.md`). The website
  page does not copy that form; the README is outside this plan's files and was left as it is (see Next Phase Readiness).
- The build prints a pre-existing `[content] The collection "i18n" does not exist or is empty` warning, unrelated to this plan.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ledger: no row is open after this plan.
- For a later plan or the owner: `packages/cli/README.md`'s four examples write `QADI_TOKEN=… qadi …`, which puts a placeholder
  credential on a command line; the website page uses `read -rs` and `export` instead. Aligning the README is a one-line change per
  example and was not in this plan's files.
- D-26: expect a merge conflict in `astro.config.mjs` (one line) and in `upgrading.md` when `devtools` merges into `website`.
- `docs/packages/devtools.md` mentions `qadi mcp` without linking the new page; a link is optional and was not in this plan's files.

---
*Phase: QD-128-verification*
*Completed: 2026-12-15*

## Self-Check: PASSED
