---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 10
subsystem: core
tags: [spike, PortAccess, LEAF_READS, readLeaf, MissingResourceId, ScopedName, typing-gate, span-probe, pre-registration]
status: complete
requires:
  - 98-07 (the four new bench workloads that workloads.txt keys)
  - 98-08/98-09 (the PortAccess.tst.ts base pins and the 94 RED rows, each seen failing)
provides:
  - "The name slice as two registered patches (spike/slice-refactor.patch, spike/slice-fix.patch) and its measured src diff bench/slice.patch"
  - "The keyed read as bench/keyed-read.patch (packages/core/src only) and bench/keyed-read-tests.patch (the rest), gated: typing: pass"
  - "98-SPIKE.md: both forms, the failing lists, the moved-test map, the typing verdict, the span comparison, the findings and the five SHA-256s"
  - "98-BENCH.md ## Pre-registration: both runs, their bases and commands, the gate, the no-repeat rule, the deviations from Phase 90, the machine notes"
  - "## Plan 10 of 98-RED-EVIDENCE.md: variants k (Effect.fnUntraced entry) and l (switch on the tag), each seen failing through pnpm lint"
affects:
  - 98-11 (run 1 measures bench/slice.patch on the pre-registration commit)
  - 98-12 (lands the slice from the spike's patches)
  - 98-13 (run 2 measures bench/keyed-read.patch; the verdict reads spike/typing.txt's last line)
  - 98-14/98-19 (the landing and the ledger: the LeafRowAgreement prediction is falsified, see Deviations)
tech-stack:
  added: []
  patterns:
    - "A per-port read table: `{ readonly [T in PortLeafTag]: LeafRead<T> }`, keyed by tags derived from the descriptions' `asks`, each entry an `Effect.fn(d.span)` made once by one builder"
    - "A correlated dispatch with no cast: one generic public signature over the leaf, and an implementation signature generic over the tag, indexing the mapped table with `const tag: T = leaf._tag`"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-SPIKE.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-BENCH.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/spike/ (13 files)
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/ (7 files)
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
key-decisions:
  - "The builder is named `leafRead(d, route)`; both acted tags share one entry, `actedLeafRead`"
  - "Per-tag interpreter admission is a type table, `LeafInterpreters`: the relationship, custom and signature reads admit \"evaluate\" alone, so a translator's read of them is a compile error, not a run-time check"
  - "`LeafReadError<L>` drops `MissingResourceId` for a `scope: \"Any\"` leaf, so the AnyActedLeaf pin holds without an overload"
  - "The keyed source patch keeps to PortAccess.ts, Walk.ts and Predicate.ts as the plan names; stale doc mentions of the five names elsewhere are recorded in 98-SPIKE.md for the landing's sweep, not edited here"
requirements: [LREAD-01, LREAD-02, LREAD-03, LREAD-04]
requirements-completed: []
estimate:
  tokens: 190000
actuals:
  tokens: 40000
  tasks: 4
  commits: 2
plan_head_before: b377328f7ca26b87ca5543e248fa811316fe8ce7
plan_head_after: 8e66621027bf22b41b00b05116eb6fe9a62281a9
coverage:
  - id: D1
    description: "The slice built as a refactor and a fix on a scratch clone; after the refactor exactly the 94 RED rows fail, after the fix none; the slice gate (--slice, gate 14 included) passes"
    requirement: LREAD-03
    verification:
      - kind: other
        ref: "spike/failing-slice.txt; 98-check.mjs typing --gate --slice on the fix commit: typing: pass"
        status: pass
    human_judgment: false
  - id: D2
    description: "The keyed read gated on a fresh clone holding exactly the two registered keyed patches, every base pin mapped"
    requirement: LREAD-02
    verification:
      - kind: other
        ref: "98-check.mjs typing --gate --variant packages/core/test/PortAccess.tst.ts --clone <it> --out spike/typing.txt: typing: pass; pins: pass (22 of 22 in spike/pins.tsv)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Variants k and l seen failing through pnpm lint's UNTRACED_BUDGET and SWITCH_BUDGET"
    requirement: LREAD-04
    verification:
      - kind: other
        ref: "98-check.mjs evidence --plan 10 k l"
        status: pass
    human_judgment: false
  - id: D4
    description: "Both runs pre-registered with frozen patches before any number"
    requirement: LREAD-01
    verification:
      - kind: other
        ref: "98-check.mjs bench --pre; 98-check.mjs commit for both subjects"
        status: pass
    human_judgment: false
duration: 41min
completed: 2026-11-29
---

# Phase 98 Plan 10: The spike's build, typing gate and pre-registration Summary

**The name slice (`ScopedName`/`leafName`, then `relation` optional) and the keyed read (`LEAF_READS` behind one `readLeaf`, the five
read exports deleted). Both were built on scratch clones, and their failing lists were measured there. The keyed read passed the typing
gate on exactly its two registered patches (`typing: pass`, 22 of 22 pins mapped). Both runs were pre-registered under three frozen
SHA-256s, and no timing number exists.**

## Performance

- **Duration:** about 41 min
- **Started:** 2026-11-29T14:12Z
- **Completed:** 2026-11-29T14:53Z
- **Tasks:** 4
- **Files:** 22 created and 1 modified under the phase directory; nothing under `packages/` or `scripts/` of the main tree

## Accomplishments

- **The slice** (`37f2becf` refactor, `6d7e41f5` fix, on the clone):
  - The refactor: `ScopedName<L>` is exported from `PortDescription.ts`, and `leafName` is added to the three scoped descriptions by an
    intersection. `requireResourceId(scoped, resourceId, named, leaf)` calls the namer only on failure, and `readScoped` has no
    `relation` parameter.
  - The fix: `MissingResourceId.relation` is `Schema.optional(Schema.String)`, built with `isName = Schema.is(Schema.String)`. The
    SinkCodec refused payload becomes a round-trip row, and gate 14 probes the optional member.
  - Measured: after the refactor exactly the 94 RED rows fail, after the fix none (3552 passed). The `--slice` gate passes.
- **The keyed read** (`ae7e88a9` on the clone):
  - `LEAF_READS` is a mapped table over the tags derived from `asks`. Each entry is `leafRead(d, route)`, an `Effect.fn(d.span)` made
    once at load.
  - `LeafReadTypes` is the per-tag table of interpreter, answer, service and error. `readLeaf` indexes the table by `leaf._tag`, with
    no `as`, `Match`, `switch` or run-time interpreter check.
  - `HasAttribute`'s subject check stays outside the traced call, and `servePortRead` keeps `withSpan`.
  - Before the test edits: 297 tests failed, and `PortAccess.test.ts` failed to load. After them: 3552 passed. The 69
    `PortAccess.test.ts` titles are unchanged, five of them now rows of one leaf-tag table.
- **Typing gate on the registered patches:** every step exits 0. That is `tsc -b` with emit, the test compile, both tstyche passes,
  lint, circular and the core and http suites, and `pins: pass`. The gated tree equals the keyed commit's.
- **Span probe:** span names, attribute maps and span counts are equal for all six tags. The defect error is equal for five; for
  `HasCustom` only its `Cause.pretty` `reason` differs. Every keyed entry's definition frame is the builder's `Effect.fn` line
  (`PortAccess.ts:435`), and its call-site frame is `readLeaf`'s dispatch line, not the interpreter's.
- **Variants:** `k`, an `Effect.fnUntraced` entry, fails `[untraced-budget]`. `l`, a `switch` on the tag, fails `[no-switch]`. Both
  clones compile clean.
- **Pre-registration:**
  - `workloads.txt` holds the bench file's 41 keys in file order, and the three sidecars are `shasum -a 256` lines.
  - `98-BENCH.md` states both runs, with their bases and commands verbatim, and the gate (+5% per workload, +2% geomean, the last
    `# gate:` line).
  - It also states that no run is repeated, what each run failing means, the deviations from Phase 90 and the machine notes
    (`v26.13.0`, Apple M3 Pro).

SHA-256 of the three bench patches:

- `bench/slice.patch`: `79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe`
- `bench/keyed-read.patch`: `d1eecbef5cbc73f75a8e039a3e4c598ad0bcd6c0c0f43827326aa2c48223ab58`
- `bench/keyed-read-tests.patch`: `203e6f0ca2e8e0cfd5bd2212533c4e3a4b9df39574ec0cc4c722fde35e760eeb`

No timing number exists: no bench, `ab.sh` or `analyze.mjs` was run, and no `*.meta.txt` or `analysis-*.txt` exists.

## Task Commits

1. **Task 1: the slice on a scratch clone, its failing lists and patches.** Recorded in Task 3's commit, as the plan's output table
   requires.
2. **Task 2: the slice gate.** Recorded in Task 3's commit (`98-SPIKE.md` quotes its last line).
3. **Task 3: the keyed read, its gate, the span probe and variants k and l.** `cf3940bc`, `docs(98-10): record the spike's build and
   typing gate`.
4. **Task 4: the pre-registration.** `8e666210`, `docs(98-10): pre-register the slice and keyed-read bench`.

**Plan metadata:** `docs(98-10): complete the spike and pre-registration plan`, which holds this summary, STATE.md and ROADMAP.md.

## Decisions Made

- The builder is `leafRead(d, route)`, typed `<D extends { span }, Args extends Array<unknown>, A, E, R>`. A `ReadonlyArray` `Args`
  failed TS2719, because a rest parameter in `Effect.fn`'s generator is mutable.
- Interpreter admission is a type table, not an overload set. The tstyche pins read the one public signature through `paramsOf`,
  which keeps the leaf's type parameter.
- The keyed source patch edits only the three files the plan names. Doc comments elsewhere that still name the five reads are listed
  in `98-SPIKE.md` for the landing's sweep.
- No Effect-native module replaces the table: `effect/Match` is what the plan forbids per call, and the table is AGENTS.md §5a's third
  dispatch form.

## Deviations from Plan

### Findings recorded, not fixed (falsified predictions)

**1. `LeafRowAgreement.test.ts` is not an import-line-only edit**
- **Found during:** Task 3
- **Issue:** the keyed landing must change four calls in this file, not only its import line:
  - two inside the adapters `readSignatureThroughPort` and `readActedThroughPort`, which the held-file rule admits;
  - two inside `readSignatureThroughSpan` and `readActedThroughSpan`, which it does not.

  The signature calls must gain `"evaluate"`, because `readLeaf` takes the interpreter for every tag. So the earlier-checks
  prediction (D-00b(10), D-31) is falsified by measurement.
- **Action:** the four calls are rewritten, and the finding is in `98-SPIKE.md` for plan 14/19 to correct the
  `97-check.mjs base-pins-held` row by a reviewed edit. An alias at the import, or a test helper keeping the old name, was rejected:
  it would keep a read name alive, which the plan forbids.
- **Files:** `bench/keyed-read-tests.patch`

**2. `MissingResourceName.test.ts` changes its call sites too, and `Evaluate.test.ts` needs no edit.** Both are recorded in
`98-SPIKE.md`. `Evaluate.test.ts` names three reads in comments only.

**3. No span expectation needed `encodeSpan`/`decodeSpan`.** The moved defect table carries no span assertion, and every span assertion
elsewhere in `PortAccess.test.ts` kept its existing form.

### Process

- The first typing-gate start waited on its own quiet-host poll. My shell's command line held the bench script's name, which the
  heavy-run pattern matched. I stopped my own gate process and started the gate again with nothing heavy in the command. No owner
  process was touched, and no record was written by the stopped run.

**Total deviations:** 3 recorded findings and 1 process note. **Impact:** none on scope. The patches stand as gated.

## Issues Encountered

- The span probe's frames held the scratch clone's absolute path. It was cut from both JSON records after extraction, so nothing
  committed names a temporary directory.

## Known Stubs

None. The phase directory holds only records and patches.

## User Setup Required

None.

## Next Phase Readiness

- Ready for 98-11, run 1. Its base is `8e666210`, and its command is the one pre-registered in `98-BENCH.md`.
- The scratch root is removed: `scratch-clean --check` passes. The tree is clean outside the owner's never-staged paths.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*
