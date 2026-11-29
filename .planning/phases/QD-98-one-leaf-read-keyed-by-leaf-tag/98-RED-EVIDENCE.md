# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone or a planted state,
the madge verdict of every code commit, and the measurements the phase states beside its decision. `98-check.mjs variant` and
`98-check.mjs seen-failing --plan NN` append a block under the `## Plan NN` heading for each run that failed; `98-check.mjs
circular --record` appends a madge line at the end of the file for each code commit; a plan's evidence commit inserts its own
`## Plan NN` heading above what its runs appended.

A block's heading is `### <token>: <what>`, where the token names the mode, rule or pin the block shows failing (letters, digits
and hyphens). A `variant` block's body holds an `- edit:` line (the edit applied to the clone, by hand, before the run), a
`- command:` line, an `- exit:` line (the command's non-zero exit code), the first three non-blank lines of the failing text in a
code fence, and a `- result: seen failing` line. A `seen-failing` block holds a `- selected:` line (the tests the run selected and
how many failed) in place of the edit line, and the same command, exit, failing text and result lines. `98-check.mjs evidence
--plan NN <token>...` reads only the `### <token>:` headings under `## Plan NN` and the first `- result:` line after each. A
result line inside a code fence, above the first `## Plan` heading or inside a `## Measurement:` block counts for nothing, so a
recorded run cannot satisfy a token by quoting one, and a measurement satisfies no token. A block that satisfies no passing run
is never a pass: `variant` and `seen-failing` write their result line only after the run failed as asked, and a run that exits 0,
selects no test, selects a passing test or selects another count than `--count` is refused and written nowhere.

A line `- circular: <subject> <sha> <n> files, no cycle` is the madge record of one code commit. It is never a block and it is no
evidence token: `98-check.mjs circular` judges the madge lines and `evidence` reads none of them.

## Measurement: the counts at the phase base

Measured in plan 02 on the unchanged tree and copied here from its summary. Each is the figure read at the phase base, and a
later plan that finds a different one says so beside it.

| Count | Command | Figure at the phase base |
| ----- | ------- | ------------------------ |
| api-surface | `node scripts/check-api-surface.mjs` | 946 exports documented across 9 packages |
| built surface snapshot | `node scripts/surface-diff.mjs` (the record of `98-surface-base.json`) | 951 names over 10 entry points |
| madge | `pnpm circular` | 244 files (68 warnings), no cycle |
| core vitest | `pnpm exec vitest run --project core` | 92 files, 2885 tests passed |
| http vitest | `pnpm exec vitest run --project http` | 15 files, 310 tests passed |
| house-style | `node scripts/check-house-style.mjs` | 659 files clean, 3 declared switches, 87 type-test files |
| tstyche, pass 1 (`tsconfig.tstyche.json`) | `node scripts/run-tstyche.mjs` | 87 files, 483 tests (482 passed, 1 skipped), 1068 assertions (1062 passed, 3 fixme, 3 skipped) |
| tstyche, pass 2 (`tsconfig.test.json`) | `node scripts/run-tstyche.mjs` | 87 files, 483 tests (481 passed, 2 skipped), 1068 assertions (1062 passed, 6 skipped) |
| bench workloads | `grep -c "bench(" packages/core/bench/Evaluate.bench.ts` | 37 |
| the RED phrase | `grep -rn "without a relation" packages features` | absent (grep exits 1) |

The api-surface figure (946) and the snapshot total (951) are two measures of one surface: gate 13 counts per package, and five
names that sit in both `@qadi/devtools` and `@qadi/devtools/react` are counted twice by the snapshot and once per package by the
gate. The two are kept apart, and neither stands in for the other.

## Plan 03

The modes born in this plan (`base`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `scratch-clean`, `variant`,
`seen-failing`, `evidence`, `circular`, `scan-ids`, `scan-forbidden`, `net-held`) are seen failing under `## Plan 05`.

Three probe counts at the phase base, read over code with comments and the text of strings blanked, which plan 04 turns into the
`names` mode. Each matches the count expected:

- `readScoped` is called three times in `packages/core/src`, all in `PortAccess.ts`, and the leaf member each call passes as its
  last argument is `leaf.event` (line 502), `leaf.relation` (line 556) and `leaf.meaning` (line 599).
- `requireResourceId` is called three times in `packages/core/src`, and its third argument is `relation` inside `readScoped`
  (`PortAccess.ts`, line 375), `leaf.event` in `DecisionHistory.ts` (line 448) and `leaf.meaning` in `SignatureHistory.ts`
  (line 478).
- The site refusal reads `isEvent(leaf.event)` once, in `DecisionHistory.ts` (line 444).

## Plan 05

Every mode of the phase check seen failing once, each on a scratch variant of the tree that differs from a state the mode passes on by
one planted edit. A mode that refuses rather than judges (`variant`, `seen-failing`, `evidence`, `scratch-clean --check`) is seen failing by
running its refusal as the variant's command.

### base: a clone without the local earlier-wave branch is refused
- edit: a plain git clone of the main tree, which copies no local arch-wave-16 ref (the equipped clone, which has it, passes the same command)
- command: env -u QD98_MAIN_TREE node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs base
- exit: 1
```
the local arch-wave-16 branch is gone
```
- result: seen failing

### commit: a table commit holding a path its row does not give is refused
- edit: a planted commit under the workloads subject holding the bench file and one extra path, packages/core/bench/extra.txt
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs commit test(98-07): add the custom, acted, attribute-hit and translator bench workloads packages/core/bench/Evaluate.bench.ts packages/core/bench/extra.txt
- exit: 1
```
the commit holds packages/core/bench/extra.txt, which the phase table does not give for the subject
```
- result: seen failing

### unchanged: a held file that differs from phase_base is refused
- edit: a planted commit appending a comment line to stryker.config.mjs
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs unchanged
- exit: 1
```
stryker.config.mjs differs from phase_base
```
- result: seen failing

### trailers: a commit with two trailer lines is refused
- edit: a planted commit whose message ends with the owner's trailer twice
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs trailers
- exit: 1
```
ff42b33b docs: planted two trailers: the message has 2 Co-Authored-By lines, not one
```
- result: seen failing

### stray: a commit that is no table row and touches a judge is refused
- edit: a planted commit, subject chore: tidy the phase check, appending a comment line to 98-check.mjs
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs stray
- exit: 1
```
ac29f948 chore: tidy the phase check touches .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs and has no explanation: its subject is no row of the phase table; it touches .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs, a judge or ledger, so it is no metadata commit; a review fix may touch no judge or ledger; no STRAY_EXPLAINED entry names its sha
```
- result: seen failing

### scan-ids: an added line naming a decision number is refused
- edit: a planted commit adding the comment line // The name is stated once on the description (D-09). above a requireResourceId signature in packages/core/src/ScopedLeaf.ts
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs scan-ids
- exit: 1
```
packages/core/src/ScopedLeaf.ts:63 names a decision number: // The name is stated once on the description (D-09).
```
- result: seen failing

### scan-forbidden: an added as cast is refused
- edit: a planted commit adding the line const width = 1 as number; inside requireResourceId's body in packages/core/src/ScopedLeaf.ts
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs scan-forbidden
- exit: 1
```
packages/core/src/ScopedLeaf.ts:73 uses an as cast: const width = 1 as number;
```
- result: seen failing

### circular: a code commit whose madge run finds a cycle is refused
- edit: a planted commit, subject chore: planted import cycle, adding import "./ScopedLeaf.ts"; to packages/core/src/Errors.ts, which ScopedLeaf.ts imports, so madge finds core/src/Errors.ts > core/src/ScopedLeaf.ts; the inner run's madge line goes to the clone's evidence file
- command: env QD98_MAIN_TREE=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/v-circular node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs circular --record chore: planted import cycle
- exit: 1
```
pnpm circular exited 1 and did not print No circular dependency found
```
- result: seen failing

### net-held: a test file of the net that differs from phase_base is refused
- edit: a planted commit retitling one it of packages/core/test/Errors.test.ts, every to each in assigns every tag its documented class
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs net-held
- exit: 1
```
packages/core/test/Errors.test.ts differs from phase_base (M)
```
- result: seen failing

### rows: a retitled test with no ledger fate is refused
- edit: a planted commit retitling one it.effect of packages/core/test/PortAccess.test.ts, an interruption is never converted to an interruption is never turned into an error, with 98-ROWS.md untouched
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs rows
- exit: 1
```
the row of PortAccess.test.ts: an interruption is never converted is open and its title changed in PortAccess.test.ts
.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md lists 0 of the 1 copies of the title PortAccess.test.ts gained: an interruption is never turned into an error
```
- result: seen failing

### rows-removed-assertion: a kept title that loses an assertion with no table-four row is refused
- edit: on a clone whose ledger marks a defect becomes the typed error carrying it kept (rows passes there), a planted commit removing its line assert.instanceOf(r.failure, AttributeResolveError); from packages/core/test/PortAccess.test.ts, with table four empty
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs rows
- exit: 1
```
the row of PortAccess.test.ts: a defect becomes the typed error carrying it lost 1 assertion(s) with no table-four row: 3 at phase_base, 2 now, 0 named in table four
the row of PortAccess.test.ts: a defect becomes the typed error carrying it says kept and lost the assertion: assert.instanceOf(r.failure, AttributeResolveError)
```
- result: seen failing

### shape: a refactor that keeps readScoped's relation parameter is refused
- edit: a planted commit under the refactor subject that exports ScopedName from PortDescription.ts and types the three scoped descriptions as an intersection with it, each stating leafName once, and keeps readScoped's relation parameter in PortAccess.ts
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs shape
- exit: 1
```
readScoped (packages/core/src/PortAccess.ts) keeps its relation parameter: the name is the description's from the refactor on
```
- result: seen failing

### names: a refactor whose DecisionHistory.ts still passes the leaf's name is refused
- edit: a planted commit under the refactor subject that drops the name argument from the three readScoped calls, readScoped's own requireResourceId call and SignatureHistory.ts's, and the isEvent(leaf.event) read, and keeps leaf.event as requireResourceId's third argument in DecisionHistory.ts
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs names
- exit: 1
```
packages/core/src/DecisionHistory.ts:448: requireResourceId passes leaf.event, the leaf's name, which only the port's description states
```
- result: seen failing

### typing: a variant pin whose expectation differs from the mapped base pin is refused
- edit: a planted commit under the pins subject whose PortAccess.tst.ts holds one pin, expect(askActed(leaf, resource)).type.toBe<Effect.Effect<boolean>>(), and an untracked variant file typing-variant.tst.ts whose one pin expects Effect.Effect<string> of readLeaf(leaf, resource); the same file expecting boolean passes
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs typing --variant typing-variant.tst.ts
- exit: 1
```
the base pin has 0 variant pin(s) of equal expectation, not 1: positive expect(readLeaf(leaf, resource)).type.toBe<Effect.Effect<boolean>>()
```
- result: seen failing

### bench: a pre-registration whose sidecar is not its patch's SHA-256 is refused
- edit: on a clone with a planted workloads commit (the four new titles, 41 bench calls) and a planted pre-registration commit holding the table's eight paths, which bench --pre passes, the pre-registration amended so bench/slice.patch.sha256 holds 64 zeros in place of the patch's SHA-256
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench --pre
- exit: 1
```
.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.patch.sha256 is not the SHA-256 of .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.patch
```
- result: seen failing

### landed: a refactor commit one byte off its recorded patch is refused
- edit: on a clone with a planted refactor commit, a planted fix commit and their recorded spike/slice-refactor.patch, spike/slice-fix.patch and bench/slice.patch, which landed slice passes, the last letter of the refactor patch's added line changed from r to R
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs landed slice
- exit: 1
```
the refactor commit's diff outside .planning/ differs from .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/spike/slice-refactor.patch
  first difference at line 9, under @@ -74,3 +74,4 @@ export function requireResourceId(:
  - recorded: +// planted refactoR
```
- result: seen failing

### proof: a code commit with no proof block is refused
- edit: a planted commit under the workloads subject appending a comment line to packages/core/bench/Evaluate.bench.ts, with no 98-COMMITS.md block for it
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs proof
- exit: 1
```
.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-COMMITS.md holds 0 blocks for 36371794 test(98-07): add the custom, acted, attribute-hit and translator bench workloads, not one
```
- result: seen failing

### records: an ADR-QD-211 whose Status is the other branch's is refused
- edit: on a clone with a planted verdict commit (98-BENCH.md: verdict: rejected (bench)) and a planted ADR-QD-211 document, index entry, CCR-QD-490 row and ARCH-145 traceability row of the rejected branch, which records --part decision passes, a planted commit setting the document's Status to the lands string
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs records --part decision
- exit: 1
```
spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md's Status is not: Accepted — amends ADR-QD-134, ADR-QD-189, ADR-QD-203 and INV-QD-425; keeps ADR-QD-060, ADR-QD-099 and ADR-QD-109
```
- result: seen failing

### records-decider-field: a record whose deciding field omits its decider is refused, though its section names it
- edit: on a clone with a planted verdict commit (verdict: rejected (bench)), the four passages restated and the six records of the rejected branch planted, which records --part behaviours passes, a planted commit dropping (ScopedName) from INV-QD-441's **Source**: paragraph while its statement still names ScopedName
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs records --part behaviours
- exit: 1
```
INV-QD-441 does not name ScopedName, the declaration that decides it, in its **Source**: paragraph
```
- result: seen failing

### records-sweep: a read name left in a requirement on the lands branch is refused
- edit: on a clone with a planted verdict commit (verdict: lands) and a planted commit replacing the 38 mentions of the five read names in the five sweep documents with readLeaf, which records --part sweep passes, a planted commit adding by `askActed` to the third REQUIREMENT of BEH-QD-445 in spec/behaviors/30-port-calls.md
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs records --part sweep
- exit: 1
```
spec/behaviors/30-port-calls.md:334 names askActed, a read the keyed table replaced
```
- result: seen failing

### close: close stops at the first judge that fails and prints it
- edit: on a clone with the 22 missing required table commits planted (empty but for the verdict commit's 98-BENCH.md: verdict: rejected (bench)), where close passes scratch-clean --check, base and trailers, the last planted commit amended to end with the owner's trailer twice; the inner run's TMPDIR is a fresh directory so its scratch-clean --check does not see the clones
- command: env TMPDIR=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/close-tmp node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs close
- exit: 1
```
98-check.mjs trailers exited 1
129d493c docs(98-19): record the coverage close: the message has 2 Co-Authored-By lines, not one
98-check.mjs scratch-clean --check: ok: scratch-clean: /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/close-tmp/qd98 does not exist and the repository holds no left run directory
```
- result: seen failing

### variant: a variant whose command passes is refused and written nowhere
- edit: none: the inner command is variant run on the unchanged clone with the command true, which exits 0
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs variant --plan 05 --label inner --what a command that passes --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/modes --edit none -- true
- exit: 1
```
the command passed: a run that passed is not evidence, and nothing is recorded
```
- result: seen failing

### seen-failing: a green title named with -t is refused and written nowhere
- edit: none: the inner command is seen-failing on the unchanged clone naming the green title a typed failure passes through as the same instance of packages/core/test/PortAccess.test.ts
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs seen-failing --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/modes -t a typed failure passes through as the same instance -- packages/core/test/PortAccess.test.ts
- exit: 1
```
the run exited 0: nothing failed
a selected test passed: catchPortDefect a typed failure passes through as the same instance
passed: catchPortDefect a typed failure passes through as the same instance
```
- result: seen failing

### evidence: a token with no block is refused
- edit: none: the inner command asks evidence under ## Plan 05 for the token no-such-token, which heads no block
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs evidence --plan 05 no-such-token
- exit: 1
```
the evidence holds no ### no-such-token: block reading seen failing under ## Plan 05
```
- result: seen failing

### scratch-clean: scratch-clean --check is refused while the scratch root exists
- edit: none: the inner command is scratch-clean --check while the scratch root holds this plan's clones
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs scratch-clean --check
- exit: 1
```
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98 still exists
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98 still has base-plain
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98 still has close-tmp
```
- result: seen failing

## Plan 06

The earlier-phase checks seen failing three ways, each on a scratch variant of HEAD that differs from a tree the ledger passes on by one
planted edit: a fixed row whose run prints another line, a computed row whose subject exists while its run still prints the base, and a
subject one character off the table it is read against.

### earlier-subject: a subject one character off the table of 98-01-PLAN.md is refused before any run
- edit: the clone's 98-01-PLAN.md row for the fix(98-12)! subject loses the last character of its last word (holds becomes hold), uncommitted
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-earlier-checks.mjs
- exit: 1
```
the subject is not in the table of 98-01-PLAN.md: fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds
```
- result: seen failing

### earlier-fixed-row: a fixed row whose check prints another line is refused
- edit: a commit under no subject of the table changes line 2 of the clone's stryker.react.mjs, which Phase 96's stryker row holds equal to its base
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-earlier-checks.mjs
- exit: 1
```
96-check.mjs unchanged: unexpected reason "stryker.react.mjs differs from phase_base"
96-check.mjs stryker: expected exit 0, got exit 1: stryker.react.mjs differs from phase_base
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
```
- result: seen failing

### earlier-computed-unkeyed: a computed row whose subject exists while its run still prints the base is refused
- edit: an empty commit carries the refactor(98-12) subject and leaves readScoped and every scoped port's description untouched, so Phase 97's unchanged still passes
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-earlier-checks.mjs
- exit: 1
```
97-check.mjs unchanged: expected exit 1, got exit 0: unchanged: 372 file(s) of 23 path(s) equal phase_base, 2 grown by the rule's commit only
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
```
- result: seen failing

## Plan 07

- circular: test(98-07): add the custom, acted, attribute-hit and translator bench workloads df2e54363b265492d39c82adfc965bf3277a2498 244 files, no cycle

## Plan 08

- circular: test(98-08): pin each port read's call types 8434de02d7ef09e56316fec6fd703fe1f95e1af1 244 files, no cycle
- circular: test(98-08): pin what a scoped read and its judgement do with the leaf's name f03d6e259b5b1c1f9a4357fce1d223149e414bb4 244 files, no cycle
- red-rows: core 93, http 1 (94 tests in all, counted by `vitest list --staticParse=false -t "without a relation"`; the default static list shows one templated call site in each file)
