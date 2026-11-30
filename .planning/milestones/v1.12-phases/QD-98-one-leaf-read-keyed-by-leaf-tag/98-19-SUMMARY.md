---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 19
subsystem: phase-close
tags: [coverage-close, earlier-checks, check:pr, close, LEAF_READS, MissingResourceId]
status: complete
requires:
  - 98-02 (the coverage base `98-coverage-base.json`)
  - 98-06 (the earlier-phase ledger `98-earlier-checks.mjs`)
  - 98-18 (the mutation close `98-mutation-close.json`)
provides:
  - "`98-coverage-close.json`: core and http coverage at 5618f2ce, judged against the base"
  - "`98-earlier-checks.mjs` reconciled with the landed commits: 139 runs match their rows"
  - "the phase's closing record (this file)"
affects:
  - the phase code review and the verifier, which read this record
actuals:
  tokens: 21000
  tasks: 3
  commits: 2
plan_head_before: 5618f2cebe68d900711a3905c78cc138a92df078
plan_head_after: 51c24b347ae4fa87226e719cc03ba7afab0697b6
tech-stack:
  added: []
  patterns:
    - "A ledger row a commit moves only on the keyed branch is keyed on both subjects, never widened"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-coverage-close.json
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-earlier-checks.mjs
key-decisions:
  - "13 earlier-phase rows were reconciled with the landed commits. Each correction states what the keyed commit or the behaviours commit actually printed. No expectation was widened and no row was dropped. Phase 97's base-pins-held became a computed row"
  - "The behaviours commit's dated notes were split by what they say. The three that state the name and its totality are keyed on that commit alone. The nine that restate a deleted read name, plus BEH-QD-824's Decided-by line, are keyed on the behaviours and keyed subjects together"
  - "The three review rows were not written. Their condition (a review fix) does not exist yet, because the code review runs after this plan"
requirements-completed: []
duration: about 21 min
completed: 2026-11-29
---

# Phase 98 Plan 19: The phase close Summary

**The coverage close holds both floors and every touched file's base. 13 earlier-phase ledger rows were reconciled with what the keyed and behaviours commits actually print, and all 139 runs now match their rows. `pnpm check:pr` exits 0, and `98-check.mjs close` passes 27 checks on one HEAD.**

## Task 1 (tracer): the coverage close

I ran `node <D>98-mutation.mjs coverage close < /dev/null` alone, in the background, at HEAD `5618f2ce`. It runs path-filtered vitest coverage and does not use `--project`. It exited 0 and wrote `98-coverage-close.json` with `head: 5618f2ce…`, which is the parent of the close commit.

| Package | Files | Base (lines / functions / branches / statements) | Close | Floor |
| ------- | ----- | ------------------------------------------------ | ----- | ----- |
| core | 92 | 99.89 / 99.78 / 98.40 / 99.64 | 99.89 / 99.78 / 98.41 / 99.64 | 95 |
| `@qadi/http` | 22 | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | 90 |

Touched files, covered over total (lines, functions, branches, statements), base and then close. Each close is at or above its base by cross-multiplication:

| File | Base | Close |
| ---- | ---- | ----- |
| `PortAccess.ts` | 59/59, 29/29, 12/12, 64/64 | 57/57, 31/31, 12/12, 62/62 |
| `ScopedLeaf.ts` | 4/4, 3/3, 6/6, 5/5 | 8/8, 3/3, 8/8, 9/9 |
| `PortDescription.ts` | 13/13, 9/9, 2/2, 14/14 | 13/13, 9/9, 2/2, 14/14 |
| `Errors.ts` | 12/12, 3/3, 0/0, 12/12 | 12/12, 3/3, 0/0, 12/12 |
| `DecisionHistory.ts` | 58/58, 35/35, 11/12, 60/60 | 60/60, 36/36, 11/12, 62/62 |
| `SignatureHistory.ts` | 65/65, 39/39, 28/28, 69/69 | 66/66, 40/40, 28/28, 70/70 |
| `RelationshipResolver.ts` | 32/32, 18/18, 6/6, 37/37 | 33/33, 19/19, 6/6, 38/38 |
| `Walk.ts` | 167/167, 46/46, 104/107, 182/182 | unchanged |
| `Predicate.ts` | 178/178, 92/92, 67/67, 207/207 | unchanged |

- **Commit:** `b2ce269d` `docs(98-19): record the coverage close`. It holds exactly the record, with one trailer, which I read back.
- **Checks:** `98-check.mjs commit "docs(98-19): record the coverage close" <D>98-coverage-close.json` exits 0, and `98-mutation.mjs landed coverage-close` prints `landed coverage-close: ok`.
- **Failing direction:** in a scratch clone at `5618f2ce` holding the same record, `landed coverage-close` exits 1 with "exactly one commit must be "docs(98-19): record the coverage close", found 0".
- **Leftovers:** the run left no `.vitest/`. The scorer's run directories were under the scratch root, and `scratch-clean` removed them. The root `coverage/` and `packages/*/coverage/` directories are older than this run (2026-08 to 2026-11-28) and gitignored, so I left them alone.

## Task 2: the ledger, the merge gate, the scratch clean and the close

### The earlier-phase ledger

`node <D>98-earlier-checks.mjs` first exited 1 on 13 rows. Plan 14 had seen 10 of them. The three `records` rows were moved later, by the plan 16 commits.

I measured every row's full output with `--measure`, a read-only run. I compared it with the ledger resolved at the landed subjects, as a multiset under the script's own `sameReason`. Then I read the commit that moved each file: `git log phase_base..HEAD -- <file>` and `git show --numstat`.

These are the reconciled rows, all in `chore(98-19): reconcile the earlier-phase ledger with the landed commits` (`51c24b34`):

| Row(s) | What the landed commit prints | Moved by | Correction |
| ------ | ----------------------------- | -------- | ---------- |
| `90-pinned-check.mjs`, `90-pinned-check.mjs --all-applied`, `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied` | `packages/core/test/PortAccess.test.ts: differs from its base text at line 16` (the import line) | `refactor(98-14): read every port leaf through one table keyed by its tag` | the line added to the `keyed` move of `MOVES.pinned90` and `MOVES.pinned91` |
| `97-check.mjs net-held` | `packages/core/test/PortAccess.test.ts differs from phase_base (M)` | the keyed commit | a `keyed` move added to `MOVES.netHeld97` |
| `97-check.mjs base-pins-held` | exit 1, `packages/core/test/LeafRowAgreement.test.ts differs from its birth commit beyond its imports and its adapters`. This is the spike's finding: the two `…ThroughSpan` adapters change | the keyed commit | the fixed exit-0 row became the computed row `basePins97`, which passes at the base and is moved by `keyed` |
| `96-check.mjs rule`, `96-check.mjs unchanged`, `97-check.mjs rule`, `97-check.mjs unchanged` | AGENTS.md loses 7 and adds 10 (96) or 9 (97); `scripts/check-house-style.mjs` loses 3 (the commits' numstat against `phase_base`: AGENTS.md +8/−7, check-house-style +3/−3) | `test(98-08): pin each port read's call types` and the keyed commit together | the existing two-subject move's counts corrected from the plant's 2/2/4 (96) or 2/2/3 (97) |
| `94-check.mjs records`, `96-check.mjs records`, `97-check.mjs records --close` | 12 `Amended in CCR-QD-490` notes, three in each of `06-services.md`, `30-port-calls.md` and `invariants.md` beyond the plant (06-services.md:497/552/665/798, 30-port-calls.md:117/324/412/692, invariants.md:3535/4204/4717/5105); in 97, also `BEH-QD-824 does not name askSignature, the declaration that decides it, in its Decided by sentence` | `docs(98-16): state the missing-resource name and its totality` | see the next paragraph |

For the `records` rows, the behaviours commit's move alone now holds the three notes that state the name and its totality. Those are `06-services.md:497`, `30-port-calls.md:324` and `invariants.md:5105`. The plant had counted two notes in `06-services.md`, and that was corrected to one. A new move keyed on `[SUBJECT.behaviours, SUBJECT.keyed]` holds the other nine notes and, in 97, the BEH-QD-824 line. Each of those restates a deleted read name (`askSignature`, `askActed`, `readAttribute`, or the custom and signature reads), so it is written only where the keyed read lands.

The self-test's subject lists gained Phase 97's `net-held` and `base-pins-held` under `keyed`, and `COMPUTED_LABELS` gained `base-pins-held`. The header comment now states the reconcile. `--self-test` passes 71 of 71, the same count as the committed version. The real run then printed `earlier-checks: 139 runs, all match their rows`, and `98-check.mjs commit` passes for the reconcile.

Computed rows at the close: 16 (the 15 that plan 06 made, plus `basePins97`). Each one reads its moved lines at HEAD.

### The merge gate

`pnpm check:pr < /dev/null` ran alone, in the background, and **exited 0** at `51c24b34`. It printed `run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it)`. Figures from the run:

- vitest: 320 files and 7431 tests, then 34 files and 568 tests, both passing
- `check-api-surface`: 946 exports across 9 packages
- the remaining steps: green

The stale doc-comment mentions of the five deleted read names (98-14-SUMMARY lists them) did not fail any step. They are left for the code review, as the orchestrator directed.

### Scratch clean and the close

`scratch-clean` removed the scratch root, and `scratch-clean --check` passes. No `.vitest/`, `.stryker-tmp/` or `.website-doc-examples` remains. The judged-path clean test prints nothing.

`node <D>98-check.mjs close < /dev/null` printed **`close: 27 checks pass on one HEAD`**. The checks it ran:

- scratch-clean --check, base (37 rows: 28 required, 9 optional), trailers (50 commits), stray (50, each explained)
- unchanged, net-held, scan-ids, scan-forbidden (1507 added lines judged)
- circular (6 code commits, 244 files, no cycle), rows --close (682 base titles of 12 files)
- shape (keyed stage), names, typing on `PortAccess.tst.ts`, bench (2 runs of record)
- landed slice, landed keyed, proof (6 code commits)
- records --close, with all six parts including `sweep`
- evidence for plans 05, 06, 09, 10, 12 and 14
- the two mutation `landed` checks, and the earlier checks

### The review rows

None was written. `docs(98-19): record the review fixes' madge verdicts`, `docs(98-19): record the measures re-taken after the review` and `chore(98-19): correct a phase judge after the review` each depend on a review fix, and the review runs after this plan.

## The phase's commits (`git log --format='%h %s' 1e791b03..HEAD`)

| Plan | Commits |
| ---- | ------- |
| 01 | `91b58752` docs(98-01): record the mutation base; `d48d9ede` docs(98-01): complete the mutation base plan |
| 02 | `4645648c` docs(98-02): record the coverage base; `ad67250d` docs(98-02): record the surface base; `e4b87ee0` docs(98-02): complete the coverage and surface bases plan |
| 03 | `23ab0e11` chore(98-03): add the phase check's shared modes; `c067ce1a` docs(98-03): complete the phase check's shared modes plan |
| 04 | `dfc90c39` chore(98-04): add the phase check's bench, landed, typing, names, rows, shape, proof, records and close modes; `2ee3352f` docs(98-04): complete the phase check's late modes plan |
| 05 | `ac98aca1` docs(98-05): record the base titles of the edited test files; `ac9668bb` docs(98-05): record the phase check's modes seen failing; `49be269e` docs(98-05): complete the rows ledger and modes seen failing plan |
| 06 | `61f67dcd` chore(98-06): add the earlier-phase checks; `1b2139ab` docs(98-06): record the earlier-phase checks seen failing; `a0266fc3` docs(98-06): complete the earlier-phase checks plan |
| 07 | `df2e5436` test(98-07): add the custom, acted, attribute-hit and translator bench workloads; `99786c11` docs(98-07): complete the base bench workloads plan |
| 08 | `8434de02` test(98-08): pin each port read's call types; `f03d6e25` test(98-08): pin what a scoped read and its judgement do with the leaf's name; `eedb5526` docs(98-08): record the base commits' proof; `b3c12397` docs(98-08): complete the base pins and leaf-name table plan |
| 09 | `8c8f30e2` docs(98-09): record the base pins and rows seen failing; `b377328f` docs(98-09): complete the base pins and rows seen failing plan |
| 10 | `cf3940bc` docs(98-10): record the spike's build and typing gate; `8e666210` docs(98-10): pre-register the slice and keyed-read bench; `88d4c464` docs(98-10): complete the spike's build and pre-registration plan |
| 11 | `6d6b6948` docs(98-11): record the slice bench of record; `79afe0e2` docs(98-11): complete the slice bench of record plan |
| 12 | `09ba95fc` refactor(98-12): state the missing-resource name once on each scoped port's description; `7889cf8c` fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds; `2fdf2769` docs(98-12): record the slice's proof; `bb8a5d4c` docs(98-12): complete the name slice plan |
| 13 | `733a2371` docs(98-13): record the keyed-read bench of record and the verdict; `ed3286c7` docs(98-13): complete the keyed-read bench of record plan |
| 14 | `ca6c3270` refactor(98-14): read every port leaf through one table keyed by its tag; `4720fbd0` docs(98-14): record the keyed read's proof; `8e717bdf` docs(98-14): complete the keyed read plan |
| 15 | `cfd53cef` chore(98-15): add the breaking core and http changesets; `622aa004` docs(98-15): complete the breaking changesets plan |
| 16 | `71e25af6` docs(98-16): record the keyed-read decision; `7f769cdb` docs(98-16): note the decisions the phase amends; `b66c2e37` docs(98-16): state the missing-resource name and its totality; `db1b373f` docs(98-16): complete the keyed-read records plan |
| 17 | `950f7306` docs(98-17): add the 0.13 upgrade-guide entry; `5afede3c` docs(98-17): complete the 0.13 upgrade-guide entry plan |
| 18 | `6b198ae1` chore(98-18): correct the phase judges before the mutation close (landed by the orchestrator; see below); `c33d8cc9` docs(98-18): record the mutation close; `5618f2ce` docs(98-18): complete the mutation close plan |
| 19 | `b2ce269d` docs(98-19): record the coverage close; `51c24b34` chore(98-19): reconcile the earlier-phase ledger with the landed commits; and this plan's metadata commit |

## The verdict and the branch

From `98-BENCH.md` at `733a2371` `docs(98-13): record the keyed-read bench of record and the verdict`:

```text
verdict: lands
```

The branch taken was **lands**. Plan 14 landed the keyed read as `ca6c3270`, and plans 15 to 19 ran the lands branch. The typing gate's last line is `typing: pass`, and its obstacle is "No obstacle: every allowed form compiled" (22 pins, all equal).

Both runs' gate lines:

- Run 1, slice against base (`bench/analysis-slice.txt`): `# gate: pass`. 41 workloads, 0 slower, geomean −0.05%, worst +3.4% (`evaluate :: deep — 10 levels`).
- Run 2, keyed against the landed slice (`bench/analysis-keyed.txt`): `# gate: pass`. 41 workloads, 0 slower, geomean +0.52%, worst +4.7% (`evaluate :: one node`).

## The surface

The surface is **946** at every code commit (`check-api-surface`), and `surface-diff compare` finds no difference from `98-surface-base.json` at every code commit (`proof`: 6 code commits, each with one passing block). `pnpm check:pr` at HEAD also prints 946.

## Mutation, base and close

From `98-mutation-close.json` (plan 18, measured at `6b198ae1`, judged by `compare`, exit 0). A score is detected over valid.

`normal`, per file (base → close):

- `PortAccess.ts` 51/51 → 44/44: equal. 7 killed mutants moved to module scope.
- `ScopedLeaf.ts` 11/11 → 12/12
- `PortDescription.ts` 16/16 → 16/16
- `Errors.ts` 1/1 → 1/1
- `DecisionHistory.ts` 74/74 → 74/74
- `SignatureHistory.ts` 109/110 → 109/110
- `RelationshipResolver.ts` 29/29 → 29/29
- `Walk.ts` 260/273 → 263/276: above (71799 vs 71760). The 13 open mutants are the base's own.
- `Predicate.ts` 282/282 → 282/282

`static`, compared as the committed verdict reads (`lands`):

- **Pooled** over `PortAccess.ts`, `Walk.ts` and `Predicate.ts`: 665/678 → 668/681 (452904 vs 452865, above).
- **Per file elsewhere:**
  - `ScopedLeaf.ts` 13/13 → 14/14
  - `PortDescription.ts` 27/27 → 27/27
  - `Errors.ts` 36/36 → 36/36
  - `DecisionHistory.ts` 119/119 → 120/120
  - `SignatureHistory.ts` 143/143 → 144/144
  - `RelationshipResolver.ts` 63/64 → 64/65 (above; the survivor is the base's `:130` tag literal)

No open mutant sits on a line changed since `phase_base`. The twelve normal-Ignored mutants that empty a scoped description at module scope are closed by their static RuntimeError "An error occurred outside of a test run". That rule came from `6b198ae1`.

`EQUIVALENT` entries, each with its reason:

1. `packages/core/src/SignatureHistory.ts`, `ConditionalExpression -> false` on `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),`. `makeResourceId` is `Brand.nominal<ResourceId>()`, which is the identity function at run time, so both arms of the ternary give the same value for every row. The base held the same survivor.
2. `packages/core/src/PortAccess.ts`, `StringLiteral -> ""` on `need: "Always",`. `need` is read in one place, `call.need === "ByScope"` in `readScoped`. Any value other than that literal takes the same branch, so no input can tell `"Always"` and `""` apart. The literal is a type-level discriminant (`AlwaysCall`). The base measured it as a timeout.

## Madge verdict per code commit

Each line reads 244 files, no cycle, from `98-RED-EVIDENCE.md`:

- `df2e5436` the bench workloads
- `8434de02` the call-type pins
- `f03d6e25` the name rows
- `09ba95fc` the refactor
- `7889cf8c` the fix
- `ca6c3270` the keyed read

`circular` passes at the close (6 commits).

## Cases reported to the owner

- **Orchestrator scorer correction:** `6b198ae1` `chore(98-18): correct the phase judges before the mutation close`. It was decided autonomously and has its own table row (37 rows). It made three changes:
  - a static RuntimeError outside a test run counts as detected for a normal-Ignored mutant on a changed line;
  - `proof --record` reads the existing ledger;
  - `LAYOUT_ROOTS` gains `features/`.
- **The earlier-phase ledger (this plan):** 13 rows corrected to what the landed commits print, listed above. No gate, floor or judge was edited to pass. The ledger is a judge, and its predictions were corrected to the landed truth as D-24 requires, with no expectation widened.
- **Stale doc-comment mentions of the five deleted read names** in `packages/*/src` (98-14-SUMMARY lists them): left for the code review. They did not fail `check:pr`.
- **One re-measured static run in plan 18:** a Timeout on an unchanged line (`DecisionHistory.ts:151`) was run again on the same HEAD and Killed. Nothing was edited.
- **No literal expectation was changed** outside the one allowed `SinkCodec.test.ts` move. No gate failure needed a fix at its cause in this plan.
- **Unmeasured, with reasons (unchanged from the base):**
  - `packages/http/src`: no source edit;
  - test files: no Stryker configuration mutates them;
  - `Evaluate.bench.ts`: a bench, outside `mutate`;
  - `scripts/*`: their evidence is the planted variants;
  - AGENTS.md, spec, changesets and the upgrade guide: not code.

## Flagged assumptions

- **LREAD-05** (ADR-QD-211 records the verdict; ADR-QD-203, ADR-QD-109 and ADR-QD-134 amended where touched; a changeset only if code lands).
  - **Held by:** `records --close` (all six parts, the read-name `sweep` included), `bench` (the verdict follows from the two records), and the earlier-phase `records` rows, which match the notes and ids as landed.
  - **Remaining for the review and the verifier:** whether each amendment note's wording is right, and the stale doc-comment mentions in `packages/*/src`. Not auto-resolved.
- **WX-07** (no stray ids, one trailer, nothing outside the table, nothing pushed or published).
  - **Held by:**
    - `scan-ids`: no decision, plan, requirement or phase id, and no id outside the reserved list, in the lines added outside `.planning/`;
    - `trailers`: 50 commits, each with the one trailer;
    - `stray`: 50 commits, each explained.
  - **Nothing pushed:** no push, merge, tag, publish or `changeset version`, and nothing under `.planning/milestones/` was staged. Every commit staged explicit paths only.
  - **Remaining for the review and the verifier:** this plan's metadata commit, which comes after these judges ran and should be read again by `stray` and `trailers`; and whether any review fix moves a row. Not auto-resolved.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The earlier-phase ledger's plant predictions did not match the landed commits**
- **Found during:** Task 2
- **Issue:** 13 rows mismatched, as listed above. Plan 06 measured its computed rows from stand-in plants, not from the real commits.
- **Fix:** each computation was corrected to what the landed commit prints, keyed on its exact subject, with a two-subject key where a line needs both. No row was dropped or widened.
- **Files modified:** `98-earlier-checks.mjs`
- **Commit:** `51c24b34`

## Self-Check: PASSED

- FOUND: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-coverage-close.json (tracked at b2ce269d)
- FOUND: b2ce269d (ancestor of HEAD)
- FOUND: 51c24b34 (ancestor of HEAD)

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*
