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

## Plan 09

Every base pin of plan 08 and the two behaviour variants, each seen failing on a scratch variant of HEAD that differs by one planted
edit, and the RED rows seen red on an unchanged clone of HEAD.

### pin-relationship: a relationship read that admits a translator fails its negative pin
- edit: askRelationship in packages/core/src/PortAccess.ts gains a leading interpreter: Interpreter parameter, its body unchanged, uncommitted
- command: node scripts/run-tstyche.mjs
- exit: 1
- failing: 3 of 492 type tests in each tstyche pass, all in packages/core/test/PortAccess.tst.ts: the negative pin "a relationship read admits no translator" (line 83, "Type is callable with the given arguments"), its positive twin "a relationship read is called with its leaf and the resource" (line 79) and the result pin's call (line 136, ts(2554)), each moved by the added parameter
```
Error: Type is not callable with the given arguments.
Expected 4 arguments, but got 3.
  77 |
```
- result: seen failing

### pin-custom: a custom read that admits a translator fails its negative pin
- edit: askCustom in packages/core/src/PortAccess.ts gains a leading interpreter: Interpreter parameter, its body unchanged, uncommitted
- command: node scripts/run-tstyche.mjs
- exit: 1
- failing: 3 of 492 type tests in each tstyche pass, all in packages/core/test/PortAccess.tst.ts: the negative pin "a custom read admits no translator" (line 114, "Type is callable with the given arguments"), its positive twin "a custom read is called with its leaf and the resource" (line 110) and the result pin's call (line 142, ts(2554)), each moved by the added parameter
```
Error: Type is not callable with the given arguments.
Expected 4 arguments, but got 3.
  108 |
```
- result: seen failing

### pin-signature: a signature read that admits a translator fails its negative pin
- edit: askSignature in packages/core/src/PortAccess.ts gains a leading interpreter: Interpreter parameter, its body unchanged, uncommitted
- command: node scripts/run-tstyche.mjs
- exit: 1
- failing: 3 of 492 type tests in each tstyche pass, all in packages/core/test/PortAccess.tst.ts: the negative pin "a signature read admits no translator" (line 71, "Type is callable with the given arguments"), its positive twin "a signature read is called with its leaf and the resource" (line 67) and the result pin's call (line 148, ts(2554)), each moved by the added parameter
```
Error: Type is not callable with the given arguments.
Expected 4 arguments, but got 3.
  65 |
```
- result: seen failing

### pin-any-acted: an acted read with no Any-scoped overload fails its Any-scoped result pin
- edit: askActed's first overload, the one over an AnyActedLeaf answering Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>, is deleted from packages/core/src/PortAccess.ts, so the call resolves to the general one, uncommitted
- command: node scripts/run-tstyche.mjs
- exit: 1
- failing: 1 of 492 type tests in each tstyche pass: "an acted read of an Any-scoped leaf cannot fail for a missing resource id" (packages/core/test/PortAccess.tst.ts line 119), whose call now carries MissingResourceId; every other pin passes
```
Error: Type 'Effect<"Unknown" | "Acted" | "NotActed", DecisionHistoryUnavailable | MissingResourceId, DecisionHistory>' is not the same as type 'Effect<"Unknown" | "Acted" | "NotActed", DecisionHistoryUnavailable, DecisionHistory>'.
  117 | test("an acted read of an Any-scoped leaf cannot fail for a missing resource id", () => {
  118 |   expect(askActed("toPredicate", subject, anyActedLeaf, undefined)).type.toBe<
```
- result: seen failing

### pin-results: each read whose result type moves fails its result pin
- edit: in packages/core/src/PortAccess.ts readAttribute is declared Effect<void, ...> and its two branches piped through Effect.asVoid, askRelationship, askCustom and askSignature pipe their read through Effect.asVoid, and askActed's general overload answers Effect<void, ...> (its implementation signature widened to ActedResult | void so the Any-scoped overload stays compatible), uncommitted
- command: node scripts/run-tstyche.mjs
- exit: 1
- failing: 5 of 492 type tests in each tstyche pass, the five result pins of packages/core/test/PortAccess.tst.ts: "an acted read of either scope can fail for a missing resource id" (line 125), "an attribute read answers the value and fails only as its resolver does" (line 131), "a relationship read answers the relation and can fail for a missing resource id" (line 137), "a custom read answers a boolean and cannot fail for a missing resource id" (line 143) and "a signature read answers the signatures and can fail for a missing resource id" (line 149); the Any-scoped acted pin passes
```
Error: Type 'Effect<void, DecisionHistoryUnavailable | MissingResourceId, DecisionHistory>' is not the same as type 'Effect<"Unknown" | "Acted" | "NotActed", DecisionHistoryUnavailable | MissingResourceId, DecisionHistory>'.
  123 | test("an acted read of either scope can fail for a missing resource id", () => {
  124 |   expect(askActed("evaluate", subject, actedLeaf, resource)).type.toBe<
```
- result: seen failing

### subject-hit-span: an attribute read that opens a span on a subject hit fails the spanless-subject-hit rows
- edit: readAttribute's subject-hit branch in packages/core/src/PortAccess.ts is piped through Effect.withSpan(attributeResolverPort.span), uncommitted (the clone's core src compiles clean); the run selects the two rows of that title, Evaluate.test.ts line 2942 and Predicate.test.ts line 1689
- command: pnpm exec vitest run --project core --project http -t (an attribute the subject carries emits no span) --reporter=json --outputFile=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/v-span-vitest-83255.json
- selected: 2, failed: 2
- exit: 1
```
observability an attribute the subject carries emits no span: AssertionError: expected NativeSpan{ _tag: 'Span', …(12) } to equal undefined
BEH-QD-267: translation's port reads are spans an attribute the subject carries emits no span: AssertionError: expected NativeSpan{ _tag: 'Span', …(12) } to equal undefined
```
- result: seen failing

### scope-ignored: a resource-id check that ignores the scope fails the green Any-scope rows
- edit: requireResourceId in packages/core/src/ScopedLeaf.ts fails whenever the id is absent, whatever the scope (its implementation's isResourceScoped(leaf) test dropped and the parameter renamed _leaf so the clone's core src compiles clean), uncommitted; the run excludes the RED rows and 64 rows fail, every one an Any-scope judgement row, 198 pass and 93 are skipped
- command: pnpm exec vitest run --project core packages/core/test/MissingResourceName.test.ts -t ^(?!.*without a relation)
- exit: 1
```
⎯⎯⎯⎯⎯⎯ Failed Tests 64 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/MissingResourceName.test.ts > a scoped read and its judgement, under each kind of leaf name > the judgement of a HasActed leaf at Any scope named "approved", at a site with no resource, answers "NotPerformed"
 FAIL  |core| test/MissingResourceName.test.ts > a scoped read and its judgement, under each kind of leaf name > the judgement of a HasActed leaf at Any scope named "approved", on a resource with no id, answers "NotPerformed"
```
- result: seen failing

### red: the RED rows on the base
- command: pnpm exec vitest run --project core --project http -t without a relation --reporter=json --outputFile=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/pins-vitest-85252.json
- selected: 94, failed: 94
- exit: 1
- counts: core 93, http 1, the two counts of the Plan 08 red-rows line, 94 selected and 94 failing, none passing
- a read (the die): "the read of a HasActed leaf at Resource scope named 5, at a site with no resource, fails typed with a MissingResourceId without a relation" answers Died, its cause "Error: Schema validation failed at new MissingResourceId (Errors.ts:108) at requireResourceId (ScopedLeaf.ts:74) at PortAccess.ts:375 at qadi.acted", a defect inside the read's span
- a judgement (the throw): "the judgement of a HasActed leaf at Resource scope named 5, at a site with no resource, fails typed with a MissingResourceId without a relation" answers Died, its cause "Error: Schema validation failed at new MissingResourceId (Errors.ts:108) at requireResourceId (ScopedLeaf.ts:74) at DecisionHistory.ts:448", thrown by the plain judgement call and read as a defect only because the row runs it under Effect.suspend
- the http decode (the decode refusal): "ENFORCEMENT_ERROR_WIRE a MissingResourceId body decodes to the error without a relation" fails with "SchemaError: Missing key at [\"relation\"]"
```
a scoped read and its judgement, under each kind of leaf name the read of a HasActed leaf at Resource scope named 5, at a site with no resource, fails typed with a MissingResourceId without a relation: AssertionError: expected { _tag: 'Died', …(1) } to deeply equal { _tag: 'MissingResourceId', …(1) }
a scoped read and its judgement, under each kind of leaf name the read of a HasActed leaf at Resource scope named a symbol, at a site with no resource, fails typed with a MissingResourceId without a relation: AssertionError: expected { _tag: 'Died', …(1) } to deeply equal { _tag: 'MissingResourceId', …(1) }
a scoped read and its judgement, under each kind of leaf name the read of a HasActed leaf at Resource scope named undefined, at a site with no resource, fails typed with a MissingResourceId without a relation: AssertionError: expected { _tag: 'Died', …(1) } to deeply equal { _tag: 'MissingResourceId', …(1) }
```
- result: seen failing

## Plan 10

The keyed read's two forbidden forms, each seen failing through `pnpm lint` on a scratch variant of the keyed build clone that differs
by one planted edit: an entry made with `Effect.fnUntraced` and an accessor dispatching with a `switch` on the leaf's tag.

### k: an entry of the keyed table made with Effect.fnUntraced fails the untraced budget
- edit: LEAF_READS.HasCustom in packages/core/src/PortAccess.ts made with Effect.fnUntraced instead of the builder, its body the same read, uncommitted; the clone's core src compiles clean
- command: pnpm lint
- exit: 1
```
packages/core/src/PortAccess.ts:626  [untraced-budget] New Effect.fnUntraced(...) usage.
    Add it to UNTRACED_BUDGET in scripts/check-house-style.mjs and AGENTS.md §5's table with a benchmark backing it — a conscious, reviewed opt-in, not a silent grep hit (ADR-QD-073).
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### l: an accessor dispatching with a switch on the leaf's tag fails the switch budget
- edit: readLeaf in packages/core/src/PortAccess.ts wraps its table read in a switch on leaf._tag with one default arm, uncommitted; the clone's core src compiles clean
- command: pnpm lint
- exit: 1
```
packages/core/src/PortAccess.ts:661  [no-switch] Dispatch with effect/Match, not switch — AGENTS.md §5a.
    A hot path that genuinely needs one is declared in SWITCH_BUDGET with its reason.
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

## Plan 12

- circular: refactor(98-12): state the missing-resource name once on each scoped port's description 09ba95fcb174daa8dfcffa93dbcd0773d001bdc0 244 files, no cycle

- circular: fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds 7889cf8c5f78f19c1a69bc09b39758063e3e347d 244 files, no cycle

### d: a relationship port whose leafName returns a constant fails the relationship rows' literal relation
- edit: relationshipResolverPort.leafName in packages/core/src/RelationshipResolver.ts returns the constant string "constant" instead of leaf.relation, uncommitted
- command: pnpm exec vitest run --project core packages/core/test/MissingResourceName.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯ Failed Tests 25 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/MissingResourceName.test.ts > a scoped read and its judgement, under each kind of leaf name > the read of a HasRelationship leaf named "approved", at a site with no resource, fails with a MissingResourceId naming it
 FAIL  |core| test/MissingResourceName.test.ts > a scoped read and its judgement, under each kind of leaf name > the read of a HasRelationship leaf named "approved", on a resource with no id, fails with a MissingResourceId naming it
```
- result: seen failing

### f: a resource-id check that invents a relation with String(name) fails the rows without a relation
- edit: requireResourceId in packages/core/src/ScopedLeaf.ts builds new MissingResourceId({ relation: String(name) }) instead of guarding the member with isName, uncommitted
- command: pnpm exec vitest run --project core packages/core/test/MissingResourceName.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯ Failed Tests 93 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/MissingResourceName.test.ts > a scoped read and its judgement, under each kind of leaf name > the read of a HasActed leaf at Resource scope named 5, at a site with no resource, fails typed with a MissingResourceId without a relation
 FAIL  |core| test/MissingResourceName.test.ts > a scoped read and its judgement, under each kind of leaf name > the read of a HasActed leaf at Resource scope named 5, on a resource with no id, fails typed with a MissingResourceId without a relation
```
- result: seen failing

### g: an acted judgement that passes leaf.event to requireResourceId again fails names
- edit: actedOutcomeFromEvents in packages/core/src/DecisionHistory.ts passes leaf.event instead of the leaf as requireResourceId's named leaf, committed in the clone as one planted commit on the fix commit
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs names
- exit: 1
```
packages/core/src/DecisionHistory.ts:455: requireResourceId passes leaf.event, the leaf's name, which only the port's description states
```
- result: seen failing

### h: a slice meta whose patch_sha256 differs from its sidecar fails bench
- edit: the last hex digit of patch_sha256 in bench/slice.meta.txt changed from e to f, committed in the clone as one planted commit on the fix commit
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench
- exit: 1
```
slice.meta.txt's patch_sha256 79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423ff, not the sidecar's 79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe
```
- result: seen failing

### j: a slice meta whose head precedes the pre-registration fails bench
- edit: head in bench/slice.meta.txt set to cf3940bc, the commit before the pre-registration commit 8e666210, committed in the clone as one planted commit on the fix commit
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench
- exit: 1
```
slice.meta.txt's head is cf3940bc2f403533330f61e321618b3eff8bb438, not 8e666210 (docs(98-10): pre-register the slice and keyed-read bench)
```
- result: seen failing

### i: a bench file edited after the workloads commit fails unchanged and bench
- edit: one comment line of packages/core/bench/Evaluate.bench.ts reworded ("as a key" to "as the key") in a planted history: the pre-registration commit rebuilt on cf3940bc with that edit, run 1's meta and 98-BENCH.md re-pointed at the rebuilt commit, and the later commits cherry-picked onto it. A commit planted on top of the fix commit instead fails unchanged and passes bench, which reads the bench file at each run of record's fixed head, not at HEAD
- command: bash -c node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs unchanged; u=$?; node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench; b=$?; echo "unchanged exit $u, bench exit $b"; [ $u -ne 0 ] && [ $b -ne 0 ] && exit 1; exit 0
- exit: 1
```
packages/core/bench/Evaluate.bench.ts is changed by 27f0fe88 docs(98-10): pre-register the slice and keyed-read bench, which may not change it
the pre-registration commit holds .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-BENCH.md, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/keyed-read-tests.patch, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/keyed-read-tests.patch.sha256, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/keyed-read.patch, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/keyed-read.patch.sha256, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.patch, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.patch.sha256, .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/workloads.txt, packages/core/bench/Evaluate.bench.ts, not exactly the table's paths
packages/core/bench/Evaluate.bench.ts at the pre-registration commit is not the workloads commit's blob
```
- result: seen failing

### m-slice: a refactor landing one byte off its recorded patch fails landed slice
- edit: a planted history on 79afe0e2: spike/slice-refactor.patch applied with one byte added (a full stop after the first added doc-comment line of readScoped in packages/core/src/PortAccess.ts) and committed under the refactor's subject, then spike/slice-fix.patch applied and committed under the fix's subject
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs landed slice
- exit: 1
```
the refactor commit's diff outside .planning/ differs from .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/spike/slice-refactor.patch
  first difference at line 134, under diff --git a/packages/core/src/PortAccess.ts b/packages/core/src/PortAccess.ts:
  - recorded: index 8fc6b01cfacc0ca87f567d91a2a9376de0bbce6a..76828fae9ab37de8479b3dd964dbee87f58311ab 100644
```
- result: seen failing

## Plan 14

- circular: refactor(98-14): read every port leaf through one table keyed by its tag ca6c3270b20f8c9569490cbcd454ff6c9169330b 244 files, no cycle

### m-keyed: a keyed landing differing from its patch by one byte
- edit: a planted history on ca6c3270: the keyed commit amended by one byte (a full stop after the first added doc-comment line of packages/core/src/PortAccess.ts, the one naming LEAF_READS) under the keyed commit's subject
- command: node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs landed keyed
- exit: 1
```
the keyed commit's packages/core/src diff differs from .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/keyed-read.patch
  first difference at line 2, under diff --git a/packages/core/src/PortAccess.ts b/packages/core/src/PortAccess.ts:
  - recorded: index 76828fae9ab37de8479b3dd964dbee87f58311ab..94c6636f175919d085286e04a6da777022537ca1 100644
```
- result: seen failing

- circular: fix(98): a read of a union-typed leaf admits only what every member admits cd2bc80cae7e7c36ca66a16c102c41c8acf991c0 244 files, no cycle

- circular: fix(98): state that the acted judgement's site refusal reads the leaf's name too 6fbd74923df904eb116dcfc396207af3dfe4bbe8 244 files, no cycle

- circular: fix(98): name the leaf reads that exist in doc comments, gate fixtures and the example 9f99a96160d0fdf831c73e50bd8f53e2031ff9a9 244 files, no cycle

- circular: fix(98): state that the attribute entry is a plain function and the id check is requireResourceId b75f88a82b4216832b566c4d0a58c4a4b4041d9c 244 files, no cycle

- circular: fix(98): pin that a union-typed leaf admits only the interpreters every member admits cfb3b4022703dee38033a9d288ceb67bf00b3135 244 files, no cycle

- circular: fix(98): give the four arity-blind negative pins readLeaf's arity f750cf1f4914ba783abaccb547d7ca45f3940181 244 files, no cycle

- circular: fix(98): name readLeaf in the remaining doc comments 74abd7c3cfa913969ab050ce313122f1836a297d 244 files, no cycle

- circular: fix(98): read an acted leaf's event once b49a354ccada9a2a4355675968d9217e9822d39a 244 files, no cycle

- circular: fix(98): pin the http body of a MissingResourceId without a relation 1a234e349b820d2ce9414a8521718123ccd58a61 244 files, no cycle

- circular: fix(98): refuse the translator for a leaf whose tag may be one that refuses it b1bd7a37795355d4d4190fef1918dbeab5709053 244 files, no cycle

- circular: fix(98): state that only the scoped and custom leaf reads are their port's own Effect.fn 19e1daf194e3b0af166d1e9034163adade3a005c 244 files, no cycle

- circular: fix(98): make the signature read's loose-string pin refuse the leaf's own tag 9d3cd2abd87bacebfcfed514aaf341b8623c501e 244 files, no cycle

- circular: fix(98): read each judgement's leaf members guarded before its site, naming the member that throws 57f07230e3c1ee8327293ecb957bb4c77a5b1ece 244 files, no cycle

- circular: fix(98): read a wire schema's status through one shared http test helper 876b7e6064702928426853343923cf9aca31b6ca 244 files, no cycle

- circular: fix(98): drop the defect table's unread tag field and call it the per-port table 6f6f7d88d8d1c56c5a202c6e0cd5ccf36db451a6 244 files, no cycle

- circular: fix(98): describe the acted judgement's read order, the leaf's members first and guarded, in the event test, its row and INV-QD-442 0a888e3cd18a7cd9b6f778629eb71fdd558e219a 244 files, no cycle

- circular: fix(98): throw from an acted leaf's event at all eight scope and site pairs, as the event test's title says 67e74693ec9d38a248941ceb04c17b29ad23570b 244 files, no cycle
