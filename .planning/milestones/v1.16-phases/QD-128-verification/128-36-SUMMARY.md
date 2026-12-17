---
phase: QD-128-verification
plan: 36
subsystem: spec
tags: [spec, devtools, reconciliation, claims-ledger, adr-247, adr-248, adr-249, adr-250, adr-251]
requires:
  - phase: QD-128-verification
    provides: "plan 35's claims ledger (to C-668), plan 27's fix wave A to E (the code the records are read against), ADR-QD-251 at Rev 1.7"
provides:
  - "128-claims-ledger.md C-669 to C-842: every section of ADR-QD-247 to ADR-QD-251 read against the code"
  - "ADR-QD-247 Rev 1.12, ADR-QD-248 Rev 1.13, ADR-QD-249 Rev 1.19, ADR-QD-250 Rev 1.4, ADR-QD-251 Rev 1.9, README Rev 1.715 (CCR-QD-623)"
  - "spec/decisions/index.yaml status entries of ADR-QD-247 to ADR-QD-251 equal their documents' Status cells"
affects: [128-37]
actuals:
  tokens: 52000
  tasks: 3
  commits: 3
plan_head_before: 7985b0e087cdbebbd6470927cd0166d28cd4ee63
plan_head_after: be8805a1b96eeb9c6ebd27689d6625f9db31470e
tech-stack:
  added: []
  patterns:
    - "A false sentence stays in the record as a quoted `Superseded in part` blockquote with the code as built under it; a shape that only grew gets one dated As built note"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-36-base.sha
  modified:
    - .planning/phases/QD-128-verification/128-claims-ledger.md
    - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
    - spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md
    - spec/decisions/250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md
    - spec/decisions/index.yaml
    - spec/README.md
key-decisions:
  - "CCR-QD-623 (role ccr-reconcile-g) is plan 36's one CCR"
  - "ADR-QD-251's section n (the planner's choices) is the tracer: read, corrected and gated end to end in its own commit before the other four records"
  - "Notes in the records cite no planning file: the ledger rows L-112 and L-116 are described, not named, because spec/ is normative"
  - "The redis probe, the Node-floor skip and the island sentinel are stated as the code does them (every table command as --help; an outright skip; two markers), not as the records promised; the stronger probe the records implied is reported, not built"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every section of ADR-QD-247 to ADR-QD-251"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "script over C-669 to C-842: 174 rows; every ## heading of the five records (Context, Decision, Pre-registered criteria, Measured, Surface, Consequences, What enforces it, Amendments, Related) and every ### point has a row"
        status: pass
    human_judgment: true
    rationale: "Whether every claim was read, and read correctly, is a judgment a verifier makes by sampling rows; no gate proves completeness"
  - id: D2
    description: "The corrected documents pass gates 9 to 13 and the revision check, and nothing outside spec/ and the ledger changed"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "node scripts/check-devtools-claims.mjs (7); bash spec/scripts/verify-traceability.sh --strict (PASS 21 FAIL 0); node scripts/check-dod-table.mjs (34 steps, 363 references); node scripts/check-doc-examples.mjs (182 compile); pnpm build; node scripts/check-api-surface.mjs (1,391 exports); node scripts/spec-revise.mjs --check; git diff base -- packages examples scripts apps empty"
        status: pass
    human_judgment: false
duration: 24 min
completed: 2026-12-16
status: complete
---

# Phase 128 Plan 36: The spec reconciliation, part seven — ADR-QD-247 to ADR-QD-251 — Summary

**I checked the five newest devtools records, ADR-QD-247 to ADR-QD-251, against the code as it stands after the fix wave, one claim at a time. The ledger has 174 new rows (C-669 to C-842): 129 true, 30 corrected, 15 historical. Every correction keeps its old text as a quoted blockquote, under CCR-QD-623. No code changed. Four code gaps are reported, none fixed.**

## Performance

- **Duration:** 24 min (09:27 to 09:51, 2026-12-16)
- **Tasks:** 3 (task 1 a tracer)
- **Files modified:** 9 (one created)
- Host load average was 8 to 19 (1 min). No test suite ran, so there is no plain-page wall time to report; the task 3 gate chain (traceability, build, API surface) took about 6 minutes.

## Accomplishments

1. **Task 1, the tracer (commit 705992d7b).** ADR-QD-251 section n, the planner's choices, read end to end: ten rows (C-669 to C-678), a dated As built note, ADR-QD-251 Rev 1.8, README Rev 1.714, CCR-QD-623 opened, traceability strict green. Three of the ten choices were corrected: the fixture cookie's `mode` is one of four values (`silent`, `refused`, `sink-absent`, `foreign`) under a stated grammar; `e2e/support/Open.ts` and `Frames.ts` are two modules the list lacks; the pointer guard counts `pointerdown`, `mousedown` and `touchstart`, not only `pointerdown`.
2. **Task 2 (commit 9c0a84902).** The other four records and the rest of ADR-QD-251, 164 rows (C-679 to C-842), 20 corrections across the five documents, the index statuses aligned.
3. **Task 3 (commit be8805a1b).** Gate 11 caught two of my own notes that named gate 14 without its script; both fixed (ADR-QD-249 Rev 1.19, ADR-QD-250 Rev 1.4) and the README row names every revision.

### Rows per state, by record

| Record | Rows | True | Corrected | Historical |
| ------ | ---- | ---- | --------- | ---------- |
| ADR-QD-247 | 52 | 41 | 6 | 5 |
| ADR-QD-248 | 36 | 27 | 6 | 3 |
| ADR-QD-249 | 44 | 36 | 5 | 3 |
| ADR-QD-250 | 10 | 5 | 4 | 1 |
| ADR-QD-251 | 32 (10 of them the tracer's) | 20 | 9 | 3 |
| **Total** | **174** | **129** | **30** | **15** |

Every `## ` heading of the five records has at least one row, and every `### ` point has a row of its own or a grouped row that names it.

### What was corrected, by record

- **ADR-QD-247 (Rev 1.12), one As built note of six items.** `PinStorage` has seven members (`changed`, `hold` and `held` beside the four); there is no `PinDraftBadge` (a pin row carries an optional `draft` part and the snapshot a `draftTally`); the diff session has seven states (`Unavailable`, `Identical`, `Planned`, `Running`, `Cancelled`, `Done`, `RunFailed`); the diff chunks 50 questions (100 evaluations, which is what "ten chunks of 100" counts) and the replay 25 records; every `ReplayResult` carries its `evaluationId`; the mount's options are eighteen, not sixteen.
- **ADR-QD-248 (Rev 1.13), two Superseded blocks and one As built note of four items.** `DevtoolsCapability` and `DevtoolsRoute` gained `whyNot` (seven routes); `AgreementFeature` has fourteen members, not thirteen; the matrix's verdict cells hold their `decision`; `WhoCanLimit.DirectoryNotRead` carries `why`; the Access views are the island's `AccessViewId`. Its Status cell now names ADR-QD-249's amendment.
- **ADR-QD-249 (Rev 1.18 and 1.19), five Superseded blocks.** Gate 14's `redis` probe runs every command of the Commands table as `--help` and starts neither `qadi mcp` nor `qadi devtools`; the Node-floor skip is outright below the floor; the island sentinel refuses `qadi-sandbox-live` and `qadi-joins-live` and says nothing of time travel; the bin budget's row is AGENTS.md section 13c's, not section 6's; the proxy forwards `Content-Type` and `Vary` only and sets its own `Cache-Control` (a 405 also carries `Allow: GET`).
- **ADR-QD-250 (Rev 1.3 and 1.4), four Superseded blocks:** the same four corrections beside its own sentences.
- **ADR-QD-251 (Rev 1.8 and 1.9).** Section n (above); the Next newsroom got one added case in its existing `e2e/dev/sandbox.spec.ts`, not a new spec; the `e2e-waits` rule also refuses timer sleeps (`setTimeout`, `setInterval`); the plain page's development dock refuses `Start sandbox` by design, and the started half of the sandbox journey runs in the Effect UI newsroom's development project; the axe acceptance rule has three measured rules besides `INCOMPLETE_ACCEPTED` (scroll edge, ancestor edge, text over a gradient measured from drawn pixels); the measure vocabulary has fourteen names, six of them ADR-QD-252's and ADR-QD-253's.
- **Index.** `spec/decisions/index.yaml` status entries of ADR-QD-247 to ADR-QD-251 are the documents' Status cells verbatim (plan 35's carry note).

## Deferred items stated as deferred

The prohibition on stating a deferred item as shipped was checked, not assumed: no `McpServer.layerHttp` in `packages/cli/src`, no `open` flag, no view-as route in `packages/http/src`, `SlowNeedsAnAnswer` still refuses `Slow` under `Live`, `McpSource` has no `Live` member, and the pins file has no write path. ADR-QD-248's and ADR-QD-249's "Deferred" lists are ledgered as true (C-764 and C-804).

## Task Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1 | `705992d7b` | `128-36-base.sha`, ledger C-669 to C-678, ADR-QD-251 Rev 1.8, README Rev 1.714 |
| 2 | `9c0a84902` | ledger C-679 to C-842, ADR-QD-247 to ADR-QD-251, `index.yaml`, README Rev 1.715 |
| 3 | `be8805a1b` | ADR-QD-249 Rev 1.19, ADR-QD-250 Rev 1.4, README row |

## Deviations from Plan

None - plan executed exactly as written. Two small additions: the 248 Status cell gained ADR-QD-249's amendment (so the index and the cell stay equal, which the carry note asked for), and ADR-QD-249 and ADR-QD-250 took one more revision each when gate 11 refused a note that named gate 14 without its script.

## Code gaps reported, not fixed

1. **The `redis` never-loaded property is asserted for `--help` only.** ADR-QD-249 and ADR-QD-250 said the probe covers `qadi mcp` startup and `qadi devtools` startup. Check 3l of `scripts/check-package-install.mjs` runs each table command as `<command> --help` under the resolve hook; the spawned suites under `packages/cli/test/spawned/` start `mcp` and `devtools` for real but install no hook. The records now say what the code does. A startup probe would make the stronger claim true; it is a gate change, so it is not made here.
2. **Plan 37's owner approval 10 will make a quoted sentence stale.** ADR-QD-249 section b quotes `cliText.refusals.redirected` ("the server redirected; the CLI does not follow redirects with credentials"); `packages/devtools/src/model/CliText.ts:182-183` still reads that today, so the record is true now. When plan 37 makes the three refusals end with their fix, ADR-QD-249 (and BEH-QD-1047, which the carry note says plan 37 revises) must quote the new words in the same change.
3. **`state/Pill.ts`'s own name sentence** (reported by plan 35, ADR-QD-246) stays open; plan 37's carry note covers it.
4. **No other claim revealed a defect.** Every correction above is the record being behind the code, not the code being behind the record.

## Carry notes for later plans

- **Plan 37:** ADR-QD-249 section b's quoted `redirected` sentence and `startup.headersLine` / `startup.headerFlag` wording (above). Plan 37's `dock-panel-words` extension and the dock words moved into `dockText` do not touch ADR-QD-247 to ADR-QD-251, except ADR-QD-248's "dock-panel-words holds the Access panel's words" (section i, the closed `PANEL_WORDS_FILES` list now grows to every `src/dock/` file): that sentence will need one dated note.
- **Plan 38 or 39:** the verifier re-runs read ADR-QD-251 Rev 1.9; its Measured section is history and was not changed.
- Wall time of the plain-page check is unchanged by this plan (no code ran).

## Known Stubs

None. No source file was created or changed.

## Threat Flags

None. The plan touched no network endpoint, auth path, file access or schema.

## Self-Check: PASSED

- `128-36-base.sha`, the ledger and the five records exist; C-669 to C-842 are present (174 rows).
- Commits `705992d7b`, `9c0a84902` and `be8805a1b` are ancestors of HEAD.
- `git diff --name-only 7985b0e08 -- packages examples scripts apps` is empty.
- Gates 9 to 13, `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` pass on HEAD.
