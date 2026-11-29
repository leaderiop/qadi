// Re-runs the tree-judging modes and the `--self-test` of Phase 85's to Phase 97's checks from scratch copies and compares each
// run with a ledger measured on a clone of the repository at this phase's `phase_base`.
//
// The earlier phases' directories are only read: the scripts they run (`NN-check.mjs`, `NN-pinned-check.mjs`, `NN-mutation.mjs`,
// `NN-earlier-checks.mjs` and the files each reads from its own directory, listed in `COPIED`) are copied to `<scratch>/earlier/p85/`
// to `<scratch>/earlier/p97/`, because each derives its own directory from its location and must neither write into, nor be run
// from, `.planning/milestones/` or the earlier phases' directories. No earlier file is edited, moved or staged, and no path
// constant of an earlier script is changed. A directory is found by its name prefix (`QD-85-` to `QD-97-`) under `.planning/phases/`
// or `.planning/milestones/*-phases/`, so the script keeps working when a phase is archived. The repository root is the working
// directory (refused unless it holds `.planning/phases`), and this phase's own directory is the one this script sits in, refused
// unless its name starts with `QD-98-`.
// `85-earlier-checks.mjs` to `92-earlier-checks.mjs` compute the repository root from their own location, which a copy breaks, so only
// their `--self-test` runs. Phase 93's to Phase 97's runs come last.
//
// Phase 90's, Phase 91's, Phase 92's, Phase 93's, Phase 94's, Phase 95's and Phase 96's scripts name their own directory in a repository path
// (`D`) and, for 90, 91, 95 and 96, import `scripts/lib` by a relative path, so each copy is a small repository of its own:
// `p9N/.planning/phases/QD-9N-earlier/` holds the copied files (and, for Phase 90, `bench/`, for Phase 91, `spike/`), `p9N/scripts/lib/`
// the one library module the scripts of 90, 91, 95 and 96 import (the scripts of 92, 93 and 94 import none, so their copies hold none),
// `p9N/node_modules` is a link to the repository's, and `p9N` is a `git init`. Phase 92's `92-check.mjs` also refuses unless its
// directory name starts with `QD-92-`, and reads its own `92-01-PLAN.md` (the subject table it checks itself against),
// `92-mutation-base.json` (its `phase_base`) and `92-ROWS.md` from that directory, so the copy keeps that prefix and holds those three
// beside the scripts. Phase 93's `93-check.mjs` refuses unless its directory name starts with `QD-93-` and reads beside itself its plan
// (`93-01-PLAN.md`, the subject table), its base record (`93-mutation-base.json`, whose `phase_base`, `a79258fa`, is an ancestor of
// this branch), its rows ledger and its evidence, and `93-mutation.mjs` its three mutation records and its surface base, so `P93_COPIED`
// lists those twelve files and the copy keeps the `QD-93-` prefix. Phase 94's `94-check.mjs` is the same shape: it refuses unless its
// directory name starts with `QD-94-` and reads beside itself its plan (`94-01-PLAN.md`), its base record (`94-mutation-base.json`, whose
// `phase_base`, `22967ce9`, is an ancestor of this branch: Phase 94 is not squashed), its rows ledger (`94-ROWS.md`), its folds ledger
// (`94-FOLDS.md`) and its evidence, and `94-mutation.mjs` its close, coverage and surface records, so `P94_COPIED` lists those twelve
// files and the copy keeps the `QD-94-` prefix. A copy that lacks one of them is refused before any run, naming the file, because a
// run from it would refuse or read nothing and its row would record that as a judgement; the other copies are checked the same way.
// Phase 95's `95-check.mjs` is the same shape: it refuses unless its directory name starts with `QD-95-`, and it imports
// `../../../scripts/lib/typescript-server-child.mjs` by a relative path, so its copy is a small repository of its own
// (`p95/.planning/phases/QD-95-earlier/` holds the copied files, `p95/scripts/lib/` that one library module, `p95/node_modules` is a
// link to the repository's, and `p95` is a `git init`). `P95_COPIED` lists the five files its kept modes and its three
// `--self-test`s read (the three scripts, `95-01-PLAN.md`, the subject table the self-tests check themselves against, and
// `95-mutation-base.json`, whose `phase_base`, `e32704f0`, is an ancestor of this branch): every other file of Phase 95's directory
// was taken out of a copy in turn on a clone of the base, and no run printed another line, so none is copied.
//
// Phase 96 is the first whose modes cannot run from a copy that sits outside the repository. Its `96-check.mjs` reads its own
// directory as `D`, the path from the working directory to the script, and when it starts it refuses a table path that climbs
// (`..`) or sits outside the repository's tracked layout, so a copy under the temporary directory, run from the repository root,
// is refused before any mode runs (`.../96-01-PLAN.md does not give the phase's commit table`). Phases 90 to 95 had no such check
// at start. The `--self-test`s of Phase 96's three scripts need no repository history and run from `p96`, the small repository of
// its own that 95's are run from. Its tree-reading modes run in `tree96`, a `git clone --shared` of this repository at its HEAD
// on the branch this phase works on, with the local `arch-wave-16` branch made, the repository's `node_modules` linked at the
// root, and the copied files in `tree96/.planning/phases/QD-96-earlier/` so `D` is a path of the layout. `P96_COPIED` lists the
// files Phase 96's scripts read beside themselves: its three scripts, `96-01-PLAN.md` (the subject table its self-tests check
// themselves against), `96-mutation-base.json` (its `phase_base`, `860c43e9`, is an ancestor of this branch), and the records its
// kept modes read, each found by taking it out of a copy in turn, on a clone of the base, and comparing every run.
//
// The runs that judge the real tree run from the repository root, with that copy's path, except the modes of Phase 96, which judge
// the clone's tree: the repository's HEAD, so a change not yet committed is not read by them. The `--self-test`s of 90, 91, 92, 93,
// 94, 95 and 96 run from their copy, where the script's directory is the one relative path its planted clone expects.
//
// One line of an earlier script is rewritten in its copy, and only one: Phase 90's and Phase 91's `check` script pin the branch
// they ran on (`const BRANCH = "arch-wave-16";`) and refuse every mode on any other. This phase runs on `arch-wave-17`, so the
// copy's pin is replaced by this script's `BRANCH`, exactly once per script (a script with none or two such lines is a finding).
// The pin states where the earlier phase worked and judges nothing the check reads, so rewriting it keeps every mode that reads
// the tree answerable. Phases 92, 93, 94, 95 and 96 worked on `arch-wave-17` too: `93-check.mjs`, `94-check.mjs`, `95-check.mjs` and
// `96-check.mjs` state `BRANCH = "arch-wave-17"` and check it in the modes that read their own base, which is why Phase 94's, Phase
// 95's and Phase 96's kept modes run on this branch and need no rewrite. Nothing else is rewritten.
//
// The paragraphs on Phases 85 to 96 below were written by Phase 97, which ported this script before this phase did: in them
// "this phase" is Phase 97 and "this phase's own check" is `97-check.mjs`. Every row Phase 97 computed is a fixed row here, measured
// at this phase's `phase_base`, after Phase 97's commits; what this phase moves is stated after the paragraph on Phase 97.
//
// What is not run, and why. The ledger would otherwise record a refusal, not a judgement.
//   History of Phases 85 to 91: every mode that reads `git log <phase_base>..HEAD` or demands the phase's `phase_base` as an
//     ancestor of HEAD. Milestone v1.11 reached `main` as one squash commit, so no phase 85 to 91 `phase_base`, and no planning
//     commit, is an ancestor of this branch, and each of those modes can only print `phase_base is not an ancestor of HEAD`. They
//     are `base`, `scan-ids`, `scan-forbidden` and `trailers` of every phase 85 to 91, `records --close` of 87 to 91,
//     `admission-step` (89), `port-facts` (90) and `homes` and `changesets` (91), and `85-pinned-check.mjs`, which asks
//     `85-check.mjs base` for its base. The `phase_base` of Phases 92, 93 and 94 IS an ancestor of this branch, so their modes that
//     read their own range answer, and each of their modes is chosen one by one below.
//   Scratch roots, `pnpm` and commit paths: `commit` and `unchanged` (they compare commit paths with the script's own directory,
//     which a copy cannot answer), `scratch`, `scratch-clean` and `variant` (they clone), `vitest`, `suite`, `circular`, `surface`,
//     `escape` and `escape-scan` (they run `pnpm`, a build or a packed install), `structural`, `folds` and `spike` (they clone and
//     compile in a scratch root of their own, or read a record of a clone), `seen-failing` (it runs vitest over a file), `close` (it
//     runs every mode), and `sixth-port`, `routing-landed`, `bench` and the mutation `landed` modes of 90.
//   Phase 92's modes that are not run: `base`, `commit`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `changesets`,
//     `records --close` and `close` (they would judge this phase's commits by Phase 92's rules: its subject table, its paths, its
//     ids, its trailers and its changeset; this phase's own `97-check.mjs` states those rules over this phase's commits, and `close`
//     runs them all), `rows` (the ledger of the join test's base titles, which only Phase 92's own commits change, so this
//     phase's commits cannot move it), `circular` and `barrel` (they run `pnpm` or a build, as Phase 92 drops its predecessors'
//     `circular` and `surface`; this phase's own `circular` and `barrel` state those checks) and `scratch`, `scratch-clean`,
//     `variant`, `madge-probe` and `seen-failing` (they clone, write or run vitest). Run: `golden-held`, `gatesfeed-body-held`,
//     `shape`, `pins`, `records` and the three `--self-test`s (`92-check.mjs`, `92-mutation.mjs`, `92-earlier-checks.mjs`).
//     `golden-held` and `pins` read `git log` and `git show` of Phase 92's own range (`73dc1a62..HEAD`); that range is an
//     ancestor of this branch, so both answer and both are kept.
//   Phase 93's modes that are not run: `base`, `commit`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `changesets`,
//     `records --close` and `close` (they would judge this phase's commits by Phase 93's rules), `rows` (the ledger of the four
//     hydration test files' base titles, which only Phase 93's own commits change), `circular` and `barrel` (they run `pnpm` or a
//     build), and `scratch`, `scratch-clean`, `variant` and `seen-failing` (they clone, write or run vitest). `pins` is not a mode
//     of Phase 93's check. Run: `plan-golden-held`, `shape`, `seam`, `stryker`, `records` (plain) and `export-only`, and the three
//     `--self-test`s (`93-check.mjs`, `93-mutation.mjs`, `93-earlier-checks.mjs`, the last from its copy as 85 to 92's are).
//   Phase 94's modes that are not run: `base`, `commit`, `unchanged`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`,
//     `changesets`, `rows`, `records --close`, `circular`, `fold`, `barrel`, `evidence` and `close`, with `scratch`, `scratch-clean`,
//     `variant` and `seen-failing`. They would judge this phase's commits by Phase 94's rules (its subject table, its paths, its
//     ids, its trailers, its changeset, its folds ledger and its evidence file), or run `pnpm`, a build or a clone; this phase's own
//     `97-check.mjs` states those rules over this phase's commits, and its `close` runs them all. `rows` is the ledger of the five
//     audit test files' base titles, which only Phase 94's own commits change, so this phase's commits cannot move it. Run:
//     `foreign-held`, `shape`, `comments`, `stryker`, `records` (plain) and the three `--self-test`s (`94-check.mjs`,
//     `94-mutation.mjs`, `94-earlier-checks.mjs`, the last from its copy as 93's is). Each was confirmed on a clone of the base,
//     from its copy, to answer and to read only the tree or Phase 94's own range (`22967ce9..HEAD`, an ancestor of this branch):
//       foreign-held  `git log` and `git show` of `packages/audit/test/ForeignRows.test.ts` since Phase 94's base: no commit of this
//                     phase touches it.
//       shape         the sources and tests of `packages/audit` against Phase 94's stage rules: this phase edits none of them.
//       comments      the sources and tests of `packages/audit` and the spec documents, for the names Phase 94 deleted: this phase
//                     adds no such name (its own scan, `97-check.mjs comments`, reads its own removed names).
//       stryker       `stryker.audit.mjs` against its text at Phase 94's base, and Phase 94's close record: untouched here.
//       records       the spec documents that differ from Phase 94's base: the one mode that this phase's records commits move.
//   Phase 95's modes that are not run: `base`, `commit`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `changesets`, `rows`,
//     `records --close`, `circular`, `barrel`, `evidence` and `close`, with `scratch`, `scratch-clean`, `variant` and `seen-failing`
//     (D-41). They would judge this phase's commits by Phase 95's rules (its subject table, its paths, its ids, its trailers, its
//     changeset, its rows ledger and its evidence file), or run `pnpm`, a build or a clone; this phase's own `97-check.mjs` states
//     those rules over this phase's commits, and its `close` runs them all. `proof` and `unchanged` are dropped too. `proof` reads
//     `95-COMMITS.md` against the code commits of Phase 95's table, so only Phase 95's own commits can move its row, as with the
//     `rows` of Phases 92 to 94. `unchanged` holds `AGENTS.md` and `scripts/check-house-style.mjs` equal to Phase 95's base, and
//     this phase edits both in its rule commit, so its row would move at a commit no prediction names. `records` (plain) is dropped
//     for the reason `records --close` is: it reads every dated note added since Phase 95's base, and the notes this phase adds name
//     ADR-QD-209 and CCR-QD-488, which are not Phase 95's two record shapes and not its reserved ids (a planted note of that shape on
//     a clone of the base is refused as `a dated note that is not exactly its record shape`), so it would judge this phase's own
//     records by Phase 95's rules. Run: `shape`, `comments`, `stryker`,
//     `net-held` and `base-pins-held`, and the three `--self-test`s (`95-check.mjs`, `95-mutation.mjs`, `95-earlier-checks.mjs`, the
//     last from its copy as 93's and 94's are). Each was confirmed on a clone of the base, from its copy, to answer, to print the
//     line it prints on the tree, and to read only the tree or Phase 95's own range (`e32704f0..HEAD`, an ancestor of this branch):
//       shape           the sources of `packages/devtools/src/model` against Phase 95's stage rules: this phase edits none of them.
//       comments        the sources and tests of `packages/devtools` for the names Phase 95 removed: this phase edits none of them.
//       stryker         `stryker.devtools.mjs` against its text at Phase 95's base: untouched here.
//       net-held        every file under `packages/devtools/test` against its text at Phase 95's base: this phase edits none.
//       base-pins-held  `git log` of the two base pins since Phase 95's base: no commit of this phase touches them.
//   Phase 96's modes that are not run: `commit`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `circular`, `barrel`, `close`
//     and `records --close`, with `scratch`, `scratch-clean`, `variant` and `seen-failing`. They would judge this phase's commits by
//     Phase 96's rules (its subject table, its paths, its ids, its trailers, its changeset), or run `pnpm`, a build or a clone; this
//     phase's own `97-check.mjs` states those rules over this phase's commits, and its `close` runs them all. `rows --close` and
//     `rows --inventory` are not run either: `rows` plain reads the same ledger and tree. The `--stage` flags of `shape` and `comments`
//     keep their default (`derived`, the last stage). Run: `base`, `shape`, `comments`, `rule`, `unchanged`, `records` (plain),
//     `proof`, `rows`, `net-held`, `base-pins-held`, `literals`, `stryker`, `changesets` and, for each plan of Phase 96's close, `evidence`,
//     and the three `--self-test`s (`96-check.mjs`, `96-mutation.mjs`, `96-earlier-checks.mjs`). Each was confirmed on a clone of the
//     base, from `tree96`, to answer and to print the line it prints on the tree, and to read only the tree or Phase 96's own range
//     (`860c43e9..HEAD`, an ancestor of this branch):
//       base            the branch, the local earlier-wave branch and the anchor, against Phase 96's own base record.
//       shape           the gate files of `packages/react/src` against Phase 96's stage rules: this phase edits none of them.
//       comments        the sources and tests of `packages/react` for the names Phase 96 removed: this phase edits none of them.
//       rule            the house-style script's `react-free-write-side` entry and its one sentence in `AGENTS.md`: it counts the
//                       script's entries and the lines `AGENTS.md` adds against Phase 96's base, so the entry and the sentence this
//                       phase's own rule commit adds move it, and this row is computed.
//       unchanged       `AGENTS.md`, the house-style script and five other paths against Phase 96's base, each equal "except what the
//                       rule's commit adds": this phase's own rule commit grows the first two again, so this row is computed.
//       records         the spec documents that differ from Phase 96's base, by Phase 96's two note shapes and reserved ids: the one
//                       mode this phase's records commits move, so it is computed.
//       proof           `96-COMMITS.md` against the code commits of Phase 96's table and `git`: only Phase 96's own commits change it.
//       rows            `96-ROWS.md` against the three react test files at Phase 96's base: this phase edits none of them.
//       net-held        every test file of `packages/react` at Phase 96's base: this phase edits none.
//       base-pins-held  the two kind-change pins of Phase 96's first code commit: this phase edits neither.
//       literals        the four react tests that never name the facts record, and the one golden that does: this phase edits none.
//       stryker         `stryker.react.mjs` and the definitions-of-done document against Phase 96's base: untouched here.
//       changesets      the changesets added since Phase 96's base: this phase adds and edits some, so this row is computed.
//       evidence        `96-RED-EVIDENCE.md` blocks, one run per plan of Phase 96's close: only Phase 96's own commits change it.
//   Phase 97's runs. `97-check.mjs` is the shape of Phase 96's: it reads its own directory as `D`, refuses at start a table path
//     that climbs or sits outside the repository's tracked layout, and imports `scripts/lib/typescript-server-child.mjs` by a relative
//     path, so its tree-reading modes run in `tree97`, a `git clone --shared` of this repository at its HEAD made as `tree96` is,
//     with the copied files in `tree97/.planning/phases/QD-97-earlier/`, and `p97` is the small repository its other two `--self-test`s
//     run from. Its own `--self-test` runs in `tree97` too: it reads `packages/` of its working directory, and from `p97` it stops
//     with `ENOENT: no such file or directory, scandir 'packages'` before its first case. The modes kept are the ones Phase 97's
//     `close` ran that read the tree: `base`, `unchanged`, `net-held`, `base-pins-held`, `rows --close`, `shape`, `rule` and
//     `records --close`, then `evidence` once for each plan of its close with the tokens that `close` asks of it (`EVIDENCE_97`: the
//     six of `EVIDENCE_LABELS` and plan 17's two kill tokens, read because the kill commit exists), and the three `--self-test`s.
//     Not run: `commit`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `circular`, `barrel` and `close` (they judge this phase's
//     commits by Phase 97's rules, or run `pnpm`, a build or a clone; `98-check.mjs` states those rules over this phase's commits),
//     `proof` (it reads `97-COMMITS.md` against Phase 97's own code commits only), `stryker`, `changesets` and `quotes` (not among the
//     modes this phase's plan names for the port), and `scratch`, `scratch-clean`, `variant` and `seen-failing` (they clone, write or
//     run vitest). `P97_COPIED` lists the files Phase 97's scripts read beside themselves, each found by taking it out of a copy in
//     turn, on a clone of this phase's `phase_base`, and keeping those whose absence changed a printed line of one of these runs:
//       97-check.mjs, 97-mutation.mjs, 97-earlier-checks.mjs  the scripts run (without one, its run cannot find its module).
//       97-01-PLAN.md          the subject table: without it every mode of the check refuses at start (`does not give the phase's
//                              commit table`).
//       97-mutation-base.json  `phase_base is not recorded`, from every mode that reads its own base.
//       97-ROWS.md             `rows --close`: `97-ROWS.md does not exist or is empty`.
//       97-RED-EVIDENCE.md     every `evidence` run: `the evidence holds no ### <token>: block`.
//     Taken out and found to print the same: `97-01-SUMMARY.md`, `97-02-PLAN.md`, `97-CONTEXT.md`, the mutation close, both
//     coverage records, the surface base, `97-COMMITS.md` and the two review records.
//
// A run removes its copies when it ends, and also when a refusal ends it before they are all made (an exit handler removes the
// copies, and the scratch root when they were all it held), so `98-check.mjs scratch-clean --check`, the last tree check of the
// phase's close, finds nothing this script left.
//
// The pinned checks still run, because each compares a file with its text at its own `phase_base` through `git show` and
// `git diff`, which answer for any commit the repository holds, ancestor or not. That makes them depend on the earlier bases staying
// in the repository (the local `arch-wave-16` branch holds them): a repository without those objects fails these rows with git's own
// error, and the rows are then not a finding about this phase.
//
// The ledger is not "every check exits 0". It is what each run printed on a clone at `phase_base` (a clone of the repository at
// that commit, this file copied into that clone's directory, uncommitted, `--measure`), and a changed exit status or a changed
// line is a finding to explain with a fixed commit subject of this phase, or a defect to fix, never a row to widen. `RUNS` lists
// what is run and `LEDGER` what each run must print, joined by the label, so a run with no row and a row with no run are findings
// of their own (and so is a run with nothing to judge it by, and a run whose printed line differs from its row). Rows print in the
// order `RUNS` lists them, so two runs on one tree print the same text. Three kinds of row:
//   fixed      the exit status and the one line the run is judged by (see below).
//   reasons    the whole set of stderr lines is the row, so an extra reason or a dropped one is a finding as much as a changed first
//              line, and so is a reason printed twice that the row holds once (the count is compared too). A reason that carries a
//              line number states it as `<n>`, which matches any run of digits, one that carries the hash of a commit that does not
//              exist yet states it as `<sha>`, which matches ten lowercase hex digits, one that carries a date as `<date>` (ten
//              characters, `2026-11-27`), and one that ends in the text of a line a later commit chooses as `<text>`, which matches
//              any tail: the row is keyed on the path and on the exact words before it, never on a line number, a hash or a line of
//              code a commit that does not exist yet will choose.
//   computed   the rows this phase moves, each keyed on the exact subject of the commit that moves it, copied byte for byte from
//              the subject table of `98-01-PLAN.md` (read when the script starts, so a paraphrase fails before any run), or, for a
//              review fix, from its commit (`REVIEW_SUBJECT`, which no table row may carry). A computed
//              row expects the unmoved lines while its subject does not exist, and the moved line once exactly one commit since
//              `phase_base` has that subject; a moved line before its subject exists, or an unmoved line after, is a finding. A
//              subject that two commits carry is a finding of its own.
//
// What this phase moves. A run is a computed row only if a plant shows a commit of this phase moves it: each commit was approximated
// in a scratch clone of HEAD (one commit per subject, in the order the phase lands them) and every run measured after each plant, so
// a run the table below does not name is one no plant moved. The files this phase edits, and what reads them:
//   packages/core/bench/Evaluate.bench.ts   Phase 91's pinned check, plain and with `--all-applied`: the bench workloads commit.
//   packages/core/test/PortAccess.tst.ts, packages/http/test/QadiHttpError.test.ts, packages/core/test/SinkCodec.test.ts,
//     features/features/port-calls/port-calls.steps.test.ts   Phase 90's and Phase 91's pinned checks, plain and with
//     `--all-applied`: the call-type pins, the name rows, the fix and the keyed read, one file each. `PortAccess.tst.ts` and
//     `SinkCodec.test.ts` are also under Phase 97's `net-held`.
//   AGENTS.md, scripts/check-house-style.mjs   the call-type pins grow a budget row and its count, and the keyed read renames the
//     reads a comment names: Phase 96's `rule` and `unchanged` and Phase 97's `rule` and `unchanged`, which count the lines each
//     adds and loses against its base. The keyed read's lines rewrite the pins' counts, so they are keyed on both subjects.
//   packages/core/src/PortDescription.ts, RelationshipResolver.ts, Errors.ts   Phase 97's `unchanged`: the refactor and the fix.
//   packages/core/src/PortAccess.ts   Phase 97's `shape` (it declares `askSignature` once): the keyed read.
//   .changeset/                       Phase 96's `changesets`: the changesets commit adds two files.
//   spec/README.md, spec/traceability.md, spec/invariants.md, spec/behaviors/, spec/decisions/   the records checks of Phases 93, 94
//     and 96 and Phase 97's `records --close`: the three records commits (each bump of a revision, each defined id, each dated note
//     and each row a commit adds is a line they print). The note the amendments commit adds to ADR-QD-109 is written only where the
//     keyed read lands, so its lines are keyed on both subjects.
//   packages/core/src/PortAccess.ts, ScopedLeaf.ts, DecisionHistory.ts, SignatureHistory.ts, Walk.ts, Predicate.ts,
//     scripts/check-package-install.mjs, packages/core/test/MissingResourceName.test.ts, the apps/website upgrade guide   no other
//     run moves: the pinned checks do not hold them, and Phase 97's `unchanged` does not judge them.
// The counts are those of the plants. A commit that adds more or fewer dated notes, ids or lines than its plan says is a finding of
// the rehearsal, which corrects this ledger in its own commit when it is; the restatements the lands branch makes of earlier records
// are not planted, and the phase's reconcile states them.
// The reconcile, read from the landed commits. The keyed read also rewrites `packages/core/test/PortAccess.test.ts`'s import line (Phase
// 90's and 91's pinned checks, plain and `--all-applied`, and Phase 97's `net-held`) and `packages/core/test/LeafRowAgreement.test.ts`'s
// adapters beyond its imports (Phase 97's `base-pins-held`, a computed row that passes at the base), and with the call-type pins it moves
// AGENTS.md by 8 added and 7 removed lines and `scripts/check-house-style.mjs` by 3 and 3 against `phase_base`. Of the behaviours commit's
// dated notes, one in `06-services.md`, one in `30-port-calls.md` and one in `invariants.md` state the name and its totality; the nine that
// restate a deleted read name (three in each) and BEH-QD-824's Decided-by sentence, which does not name `askSignature`, are written
// only where the keyed read lands, so they are keyed on both subjects.
// The review, read from its landed commits (each run's file at the commit against its parent). Four review fixes move a run: the
// union pin adds a line to AGENTS.md and section 5's rewrite loses three more and adds four more (Phase 96's and 97's `rule` and
// `unchanged`, keyed on the pins, the keyed read and the fix, and the last count on both fixes); the doc-comment sweep edits seven
// source files Phase 97's `unchanged` holds; and the Effect.fn fix adds an Amended block under BEH-QD-829, read by the records
// checks of Phases 94, 96 and 97 as the behaviours commit's blocks are (the same shape, so a reason of the same words). No review
// fix moves a line of `scripts/check-house-style.mjs` a run prints: it loses 3 against both bases before the review and after.
//
// The line compared is the last stdout line when the run exits 0, and otherwise the first stderr line that is not blank, not
// indented and does not begin `node:` (Node's own stack header); a `reasons` row compares every such stderr line.
//
// Prints `<check>: exit <n>: <line>` for each run and exits 0 only when every run matches its row. From the repository root:
//   node <this directory>/98-earlier-checks.mjs [--base <rev>]
//   node <this file> --measure     prints each run as a ledger row and judges nothing
//   node <this file> --self-test
// `--base <rev>` names the commit the subjects are counted from, for a clone where `98-mutation-base.json` does not exist yet.
//
// Shortcuts: the ledger is a few lines per row, written by hand from `--measure`'s output; a row that holds a count (`self-test:
// <n> passed`) is the count of the day the earlier script was archived, so editing an earlier script is a finding of its own.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory: the phase directory it reads its plan and its base record from, found from its own location. */
const HERE = dirname(SELF);
/** The scratch root of the phase (the one `98-check.mjs` calls <S>) and, under it, the directory the copies are made in. */
const OUT = join(realpathSync(process.env.TMPDIR ?? "/tmp"), "qd98", "earlier");
/** The branch this phase works on: what the branch pin of 90's and 91's check scripts is rewritten to in their copies. */
const BRANCH = "arch-wave-17";
const P85_COPIED = ["85-check.mjs", "85-pinned-check.mjs", "85-mutation.mjs", "85-earlier-checks.mjs", "85-01-SUMMARY.md", "85-RED-EVIDENCE.md"];
const P86_COPIED = ["86-check.mjs", "86-pinned-check.mjs", "86-mutation.mjs", "86-earlier-checks.mjs", "86-01-SUMMARY.md", "86-RED-EVIDENCE.md", "86-mutation-base.json", "86-mutation-close.json"];
const P87_COPIED = ["87-check.mjs", "87-pinned-check.mjs", "87-mutation.mjs", "87-earlier-checks.mjs", "87-01-SUMMARY.md", "87-RED-EVIDENCE.md", "87-mutation-base.json", "87-mutation-close.json"];
const P88_COPIED = ["88-check.mjs", "88-pinned-check.mjs", "88-mutation.mjs", "88-earlier-checks.mjs", "88-RED-EVIDENCE.md", "88-mutation-base.json", "88-mutation-close.json"];
const P89_COPIED = ["89-check.mjs", "89-pinned-check.mjs", "89-mutation.mjs", "89-earlier-checks.mjs", "89-RED-EVIDENCE.md", "89-mutation-base.json", "89-mutation-close.json"];
/** What `90-check.mjs`, `90-pinned-check.mjs`, `90-mutation.mjs` and `90-earlier-checks.mjs` read from their own directory. */
const P90_COPIED = ["90-check.mjs", "90-pinned-check.mjs", "90-mutation.mjs", "90-earlier-checks.mjs", "90-BENCH.md", "90-RED-EVIDENCE.md", "90-mutation-base.json", "90-mutation-close.json", "90-coverage-base.json", "90-coverage-close.json"];
/** What the four scripts of Phase 91 read from their own directory. */
const P91_COPIED = ["91-check.mjs", "91-pinned-check.mjs", "91-mutation.mjs", "91-earlier-checks.mjs", "91-BARRELS.md", "91-FOLDS.md", "91-SPIKE.md", "91-SURFACE.md", "91-SWEEP.md", "91-RED-EVIDENCE.md", "91-mutation-base.json", "91-mutation-close.json", "91-coverage-base.json", "91-coverage-close.json", "91-surface-base.json"];
/** What the scripts of Phase 92 read from their own directory: its plan (the subject table), its base record and its ledger. */
const P92_COPIED = ["92-check.mjs", "92-mutation.mjs", "92-earlier-checks.mjs", "92-01-PLAN.md", "92-mutation-base.json", "92-mutation-close.json", "92-coverage-base.json", "92-coverage-close.json", "92-surface-base.json", "92-ROWS.md", "92-RED-EVIDENCE.md"];
/** What the scripts of Phase 93 read from their own directory: its plan (the subject table), its base and close records, its coverage records, its surface base, its rows ledger and its evidence. */
const P93_COPIED = ["93-check.mjs", "93-mutation.mjs", "93-earlier-checks.mjs", "93-01-PLAN.md", "93-mutation-base.json", "93-mutation-close.json", "93-mutation-full.json", "93-coverage-base.json", "93-coverage-close.json", "93-surface-base.json", "93-ROWS.md", "93-RED-EVIDENCE.md"];
/** What the scripts of Phase 94 read from their own directory: its plan (the subject table), its base and close records, its coverage records, its surface base, its rows and folds ledgers and its evidence. */
const P94_COPIED = ["94-check.mjs", "94-mutation.mjs", "94-earlier-checks.mjs", "94-01-PLAN.md", "94-mutation-base.json", "94-mutation-close.json", "94-coverage-base.json", "94-coverage-close.json", "94-surface-base.json", "94-ROWS.md", "94-FOLDS.md", "94-RED-EVIDENCE.md"];
/** What the scripts of Phase 95 read from their own directory: the three scripts, its plan (the subject table) and its base record. */
const P95_COPIED = ["95-check.mjs", "95-mutation.mjs", "95-earlier-checks.mjs", "95-01-PLAN.md", "95-mutation-base.json"];
/**
 * What the scripts of Phase 96 read from their own directory: the three scripts, its plan (the subject table its self-tests check
 * themselves against) and its base record. Every other file of Phase 96's directory was taken out of a copy in turn on a clone of
 * the base, and no run printed another line (the three self-tests from `p96`, every kept mode from `tree96`), so none is copied.
 */
const P96_COPIED = ["96-check.mjs","96-mutation.mjs","96-earlier-checks.mjs","96-01-PLAN.md","96-mutation-base.json","96-ROWS.md","96-COMMITS.md","96-RED-EVIDENCE.md"];
/**
 * What the scripts of Phase 97 read from their own directory: the three scripts, its plan (the subject table every mode reads at
 * start), its base record, its rows ledger and its evidence. Every other file of Phase 97's directory was taken out of a copy in
 * turn on a clone of this phase's base, and no run printed another line (`97-COMMITS.md` included: `proof` is not run), so none is
 * copied.
 */
const P97_COPIED = ["97-check.mjs", "97-mutation.mjs", "97-earlier-checks.mjs", "97-01-PLAN.md", "97-mutation-base.json", "97-ROWS.md", "97-RED-EVIDENCE.md"];
const COPIED = { p85: P85_COPIED, p86: P86_COPIED, p87: P87_COPIED, p88: P88_COPIED, p89: P89_COPIED, p90: P90_COPIED, p91: P91_COPIED, p92: P92_COPIED, p93: P93_COPIED, p94: P94_COPIED, p95: P95_COPIED, p96: P96_COPIED, p97: P97_COPIED };
const PHASE_PREFIX = { p85: "QD-85-", p86: "QD-86-", p87: "QD-87-", p88: "QD-88-", p89: "QD-89-", p90: "QD-90-", p91: "QD-91-", p92: "QD-92-", p93: "QD-93-", p94: "QD-94-", p95: "QD-95-", p96: "QD-96-", p97: "QD-97-" };
/** Where in its copy a phase's scripts sit: the empty string is the copy root, Phases 90 and 91 sit in a repository-shaped tree. */
const SUBDIRECTORY = { p90: ".planning/phases/QD-90-earlier", p91: ".planning/phases/QD-91-earlier", p92: ".planning/phases/QD-92-earlier", p93: ".planning/phases/QD-93-earlier", p94: ".planning/phases/QD-94-earlier", p95: ".planning/phases/QD-95-earlier", p96: ".planning/phases/QD-96-earlier", p97: ".planning/phases/QD-97-earlier" };
/** The copies that are a repository of their own, and the check script of each that pins its branch. */
const REPOSITORY = ["p90", "p91", "p92", "p93", "p94", "p95", "p96", "p97"];
const BRANCH_PIN = { p90: "90-check.mjs", p91: "91-check.mjs" };
/** The directories of Phases 90 and 91 their modes read (the bench analyses of 90, the spike patches and outputs of 91). */
const DIRECTORIES = { p90: ["bench"], p91: ["spike"], p92: [], p93: [], p94: [], p95: [], p96: [], p97: [] };
/**
 * The library module the scripts of Phases 90, 91, 95 and 96 import by a relative path out of their own directory. `97-check.mjs`
 * imports it too, but no run of it is made from `p97` (its modes and its self-test run in `tree97`), so `p97` holds none.
 */
const LIBRARY = { p90: ["scripts/lib/typescript-server-child.mjs"], p91: ["scripts/lib/typescript-server-child.mjs"], p92: [], p93: [], p94: [], p95: ["scripts/lib/typescript-server-child.mjs"], p96: ["scripts/lib/typescript-server-child.mjs"], p97: [] };
/** The copies whose modes run in a shared clone of the repository, and each clone's directory name under `OUT`. */
const TREES = { p96: "tree96", p97: "tree97" };
/** The `--self-test`s that run in their phase's tree and not from the small repository: `97-check.mjs`'s reads `packages/` of its working directory. */
const TREE_SELF_TESTS = { p97: ["97-check.mjs"] };
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches, and a clone has none until it is made. */
const EARLIER_BRANCH = "arch-wave-16";


// ---- the subjects ----

/**
 * The commit subjects of this phase that this script keys on, each copied byte for byte from the subject table of `98-01-PLAN.md`:
 * `workloads` the bench workloads commit, `pins` and `nameRows` the two base characterisations, `refactor` and `fix` the name slice,
 * `keyed` the keyed read's landing (an optional row: it exists only when the committed verdict reads `verdict: lands`, so its absence
 * is a subject that does not exist yet, never a refusal), `changesets` the commit that adds the two changesets, `decision`,
 * `amendments` and `behaviours` the three records commits and `upgrade` the upgrade-guide commit.
 */
const SUBJECT = {
  workloads: "test(98-07): add the custom, acted, attribute-hit and translator bench workloads",
  pins: "test(98-08): pin each port read's call types",
  nameRows: "test(98-08): pin what a scoped read and its judgement do with the leaf's name",
  refactor: "refactor(98-12): state the missing-resource name once on each scoped port's description",
  fix: "fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds",
  keyed: "refactor(98-14): read every port leaf through one table keyed by its tag",
  changesets: "chore(98-15): add the breaking core and http changesets",
  decision: "docs(98-16): record the keyed-read decision",
  amendments: "docs(98-16): note the decisions the phase amends",
  behaviours: "docs(98-16): state the missing-resource name and its totality",
  upgrade: "docs(98-17): add the 0.13 upgrade-guide entry",
};
const USED_SUBJECTS = Object.values(SUBJECT);
/**
 * The review fixes that move a run, each the exact subject of its commit, which the review disposition names and the table does
 * not: so `judgeSubjects` does not read them and `judgeReviewSubjects` does. Each move was measured on the landed commits, the
 * run's file at the commit against its parent: `unionPin` (cfb3b402) adds one line to AGENTS.md, `agentsSection5` (1be3077c)
 * rewrites section 5 (four more added lines and three more lost), `readLeafComments` (74abd7c3) edits seven source files Phase 97's
 * `unchanged` holds, and `effectFn` (19e1daf1) adds an Amended block under BEH-QD-829 in the shape of the behaviours commit's.
 * The other review fixes moved no run, and no review fix moved a line of `scripts/check-house-style.mjs` that a run prints.
 */
const REVIEW_SUBJECT = {
  unionPin: "fix(98): pin that a union-typed leaf admits only the interpreters every member admits",
  agentsSection5: "fix(98): correct AGENTS.md section 5's account of the leaf reads",
  readLeafComments: "fix(98): name readLeaf in the remaining doc comments",
  effectFn: "fix(98): state that only the scoped and custom leaf reads are their port's own Effect.fn",
};
const REVIEW_SUBJECTS = Object.values(REVIEW_SUBJECT);
/** The reasons a review subject is not a review fix of this phase (`fix(98): `), is a row of the table, or is carried by two commits. */
const judgeReviewSubjects = (wanted, table, log) => [
  ...wanted.filter((s) => !s.startsWith("fix(98): ")).map((s) => `the review subject is no review fix of this phase: ${s}`),
  ...wanted.filter((s) => table.includes(s)).map((s) => `the review subject is a row of the table of 98-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

/** The subject column of the table of `98-01-PLAN.md`: the text in the backticks of the second cell of each row. */
const tableSubjects = (text) => text.split("\n").flatMap((line) => /^\| [0-9]{2} \| `([^`]+)`/.exec(line)?.slice(1) ?? []);

/**
 * The reasons a subject this script keys a row on is not in the table, or is carried by two commits. A subject no commit carries
 * is not a reason: the row it keys reads its base lines until the commit exists, which for the optional `keyed` row may be never.
 */
const judgeSubjects = (wanted, table, log) => [
  ...(table.length === 0 ? ["the subject table of 98-01-PLAN.md holds no row"] : []),
  ...wanted.filter((s) => !table.includes(s)).map((s) => `the subject is not in the table of 98-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

// ---- the computed rows ----

/**
 * What the runs this phase's commits move print, and how each commit moves them. A run is measured at `phase_base`, and then once more
 * on a scratch clone with an approximation of each commit planted in turn, in the order the phase lands them (the bench workloads, the
 * two characterisations, the name slice's refactor and fix, the keyed read, the changesets, the three records commits, the upgrade
 * guide): the lines a plant adds to a run, or takes off it, are the commit's move. The upgrade-guide commit and every commit of the
 * phase that is not in `SUBJECT` moved no run, so they are keyed on nothing, and the date of a commit is never in a line (a date is
 * `<date>`, a line number `<n>`).
 */
/**
 * One commit's move of a run: the lines it takes off and the lines it puts on. `subject` is one subject, or a list of subjects that
 * must all exist for the move to apply: the note the amendments commit adds to ADR-QD-109 is written only on the branch where the
 * keyed read lands, so that line is keyed on both.
 */
const change = (subject, drops, adds) => ({ subjects: [subject].flat(), drops, adds });

/**
 * The row of a run: its base lines, each present move's `drops` taken off (the first line equal to each) and its `adds` put on, in
 * the order of `changes`. A run left with no line is the passing line it printed at the base (`passes`, given only for those).
 */
const rowAfter = (base, passes, changes, have) => {
  const set = changes
    .filter(({ subjects }) => subjects.every((s) => have.includes(s)))
    .reduce((lines, { drops, adds }) => [...drops.reduce((rest, line) => (rest.includes(line) ? [...rest.slice(0, rest.indexOf(line)), ...rest.slice(rest.indexOf(line) + 1)] : rest), lines), ...adds], base);
  return set.length === 0 ? { exit: 0, line: passes } : { exit: 1, reasons: true, set };
};

/**
 * The two review fixes' move of a row that counts AGENTS.md's lines against an earlier base, on top of the call-type pins and the
 * keyed read: `loses` and `adds` are the row's two lines with the count as `{n}`, `added` the count the pins and the keyed read
 * leave. The union pin adds one line; section 5's rewrite loses three more and, after the union pin, adds four more.
 */
const agentsReviewMoves = (loses, adds, added) => [
  change([SUBJECT.pins, SUBJECT.keyed, REVIEW_SUBJECT.unionPin], [adds.replace("{n}", added)], [adds.replace("{n}", added + 1)]),
  change([SUBJECT.pins, SUBJECT.keyed, REVIEW_SUBJECT.agentsSection5], [loses.replace("{n}", 7)], [loses.replace("{n}", 10)]),
  change([SUBJECT.pins, SUBJECT.keyed, REVIEW_SUBJECT.unionPin, REVIEW_SUBJECT.agentsSection5], [adds.replace("{n}", added + 1)], [adds.replace("{n}", added + 5)]),
];
/** The review fix's Amended block under BEH-QD-829, read by every records check as the behaviours commit's are. */
const effectFnMove = change(REVIEW_SUBJECT.effectFn, [], ["spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>"]);

/** What `90-pinned-check.mjs` prints at the base. */
const PINNED_90 = [
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>",
  "packages/core/test/PortRemote.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortName.tst.ts: differs from its base text at line <n>",
  "packages/core/test/PortDescription.test.ts: differs from its base text at line <n>",
  "packages/core/src/LeafNeeds.ts: differs from its base text at line <n>",
  "packages/core/src/ScopedLeaf.ts: differs from its base text at line <n>",
  "packages/core/test/PortFacts.characterisation.test.ts: added by a commit other than the one that may add it",
  "packages/core/test/PortFacts.tst.ts: added by a commit other than the one that may add it",
  "packages/core/test/PortFacts.review.tst.ts: added by a commit other than the one that may add it",
  "packages/core/test/PortFacts.review.test.ts: added by a commit other than the one that may add it",
];

/** What `90-pinned-check.mjs --all-applied` prints at the base. */
const PINNED_90_ALL = [
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>",
  "packages/core/test/PortRemote.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortName.tst.ts: differs from its base text at line <n>",
  "packages/core/test/PortDescription.test.ts: differs from its base text at line <n>",
  "packages/core/src/LeafNeeds.ts: differs from its base text at line <n>",
  "packages/core/src/ScopedLeaf.ts: differs from its base text at line <n>",
  "packages/core/test/PortFacts.characterisation.test.ts: added by a commit other than the one that may add it",
  "packages/core/test/PortFacts.tst.ts: added by a commit other than the one that may add it",
  "packages/core/bench/Evaluate.bench.ts: no commit has the subject: test(90-06): add the scoped-heavy bench workloads",
  "packages/core/test/PortFacts.review.tst.ts: added by a commit other than the one that may add it",
  "packages/core/test/PortFacts.review.test.ts: added by a commit other than the one that may add it",
];

/** What `91-pinned-check.mjs` prints at the base. */
const PINNED_91 = [
  "packages/react/test/HydrationDropEvents.test.ts was deleted",
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>",
  "packages/audit/test/HostBatch.tst.ts: differs from its base text at line <n>",
  "packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>",
  "packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>",
  "packages/core/test/PortFacts.characterisation.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortRemote.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
  "packages/react/test/GateWriter.reconcile.tst.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationEngine.test.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationEvent.test.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationSeedFields.test.ts: differs from its base text at line <n>",
  "packages/react/test/v4-reactivity-smoke.test.ts: differs from its base text at line <n>",
  "packages/core/test/surface.test.ts: added by a commit other than the one that may add it",
  "packages/react/test/surface.test.ts: added by a commit other than the one that may add it",
  "packages/audit/test/surface.test.ts: added by a commit other than the one that may add it",
  "packages/react/test/HydrationTarget.tst.ts: added by a commit other than the one that may add it",
  "packages/react/test/DecisionOutcome.tst.ts: differs from its base text at line <n>",
  "packages/react/test/DeveloperSignalReporters.test.tsx: differs from its base text at line <n>",
  "packages/react/test/GateRegistration.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/react/test/GateRegistry.store.test.ts: differs from its base text at line <n>",
  "packages/react/test/GateRegistry.test.tsx: differs from its base text at line <n>",
  "packages/react/test/GateWriter.reconcile.test.ts: differs from its base text at line <n>",
  "packages/react/test/GateWriter.test.tsx: differs from its base text at line <n>",
  "packages/react/test/QadiProvider.tst.ts: differs from its base text at line <n>",
  "packages/react/test/support/gates.ts: differs from its base text at line <n>",
  "packages/react/test/support/trees.tsx: differs from its base text at line <n>",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>",
  "packages/audit/test/BatchReadOnce.test.ts: differs from its base text at line <n>",
  "packages/audit/test/ForeignRows.test.ts: differs from its base text at line <n>",
  "packages/audit/test/RowListAdmission.test.ts: differs from its base text at line <n>",
  "packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>",
  "packages/react/test/DecisionOutcome.test.ts: differs from its base text at line <n>",
  "packages/react/test/Hydration.lifetime.test.ts: differs from its base text at line <n>",
  "packages/react/test/Hydration.test.ts: differs from its base text at line <n>",
  "packages/react/test/Hydration.tst.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationCounts.test.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationPayload.test.ts: differs from its base text at line <n>",
  "packages/react/test/QadiAtoms.test.ts: differs from its base text at line <n>",
  "packages/react/test/UntrustedSeams.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/react/src/QadiProvider.tsx: differs from its base text at line <n>",
  "packages/react/test/ServerRender.test.tsx: differs from its base text at line <n>",
  "packages/devtools/src/index.ts: differs from its base text at line <n>",
  "packages/devtools/src/react/index.ts: differs from its base text at line <n>",
  "packages/react/test/DecisionOutcome.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/DeveloperSignalReporters.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateRegistration.characterisation.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateRegistry.store.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateRegistry.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.reconcile.test.ts: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.reconcile.test.ts: changed by 3e3308db12 \"test(96-09): pin that a changed kind re-registers across the wrap fact\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.reconcile.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.test.tsx: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/QadiProvider.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/support/gates.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/support/trees.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/DecisionOutcome.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/Hydration.lifetime.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/Hydration.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/Hydration.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/HydrationCounts.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/HydrationPayload.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/QadiAtoms.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/UntrustedSeams.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/src/RegistryLease.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"docs(91-19): name the registry lease's one caller\" may)",
  "packages/audit/src/SequenceIntegrity.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/AuditArchive.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/BatchReadOnce.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/ForeignRows.test.ts: changed by ec39a859f1 \"test(94): assert that a good row is still admitted after a refusal\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/ForeignRows.test.ts: changed by 852d3e60a7 \"test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/ForeignRows.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/SequenceIntegrity.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/src/index.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-09): name the audit barrel's exports per module\" or \"refactor(91-12): fold the sequence check's public home into the archive facts\" or \"fix(91-review): state the edits a public name needs in each barrel's header\" may)",
  "packages/core/test/PortSpan.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 90's pinned check holds it (only \"refactor(91-10): fold the port span decoder into the span machinery\" may)",
];

/** What `91-pinned-check.mjs --all-applied` prints at the base. */
const PINNED_91_ALL = [
  "packages/react/test/HydrationDropEvents.test.ts was deleted",
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>",
  "packages/audit/test/HostBatch.tst.ts: differs from its base text at line <n>",
  "packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>",
  "packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>",
  "packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>",
  "packages/core/test/PortFacts.characterisation.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortRemote.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>",
  "packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>",
  "packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
  "packages/react/test/GateWriter.reconcile.tst.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationEngine.test.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationEvent.test.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationSeedFields.test.ts: differs from its base text at line <n>",
  "packages/react/test/v4-reactivity-smoke.test.ts: differs from its base text at line <n>",
  "packages/core/test/surface.test.ts: added by a commit other than the one that may add it",
  "packages/react/test/surface.test.ts: added by a commit other than the one that may add it",
  "packages/audit/test/surface.test.ts: added by a commit other than the one that may add it",
  "packages/react/test/HydrationTarget.tst.ts: added by a commit other than the one that may add it",
  "packages/react/test/DecisionOutcome.tst.ts: differs from its base text at line <n>",
  "packages/react/test/DeveloperSignalReporters.test.tsx: differs from its base text at line <n>",
  "packages/react/test/GateRegistration.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/react/test/GateRegistry.store.test.ts: differs from its base text at line <n>",
  "packages/react/test/GateRegistry.test.tsx: differs from its base text at line <n>",
  "packages/react/test/GateWriter.reconcile.test.ts: differs from its base text at line <n>",
  "packages/react/test/GateWriter.test.tsx: differs from its base text at line <n>",
  "packages/react/test/QadiProvider.tst.ts: differs from its base text at line <n>",
  "packages/react/test/support/gates.ts: differs from its base text at line <n>",
  "packages/react/test/support/trees.tsx: differs from its base text at line <n>",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>",
  "packages/audit/test/BatchReadOnce.test.ts: differs from its base text at line <n>",
  "packages/audit/test/ForeignRows.test.ts: differs from its base text at line <n>",
  "packages/audit/test/RowListAdmission.test.ts: differs from its base text at line <n>",
  "packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>",
  "packages/react/test/DecisionOutcome.test.ts: differs from its base text at line <n>",
  "packages/react/test/Hydration.lifetime.test.ts: differs from its base text at line <n>",
  "packages/react/test/Hydration.test.ts: differs from its base text at line <n>",
  "packages/react/test/Hydration.tst.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationCounts.test.ts: differs from its base text at line <n>",
  "packages/react/test/HydrationPayload.test.ts: differs from its base text at line <n>",
  "packages/react/test/QadiAtoms.test.ts: differs from its base text at line <n>",
  "packages/react/test/UntrustedSeams.test.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/react/src/QadiProvider.tsx: differs from its base text at line <n>",
  "packages/react/test/ServerRender.test.tsx: differs from its base text at line <n>",
  "packages/devtools/src/index.ts: differs from its base text at line <n>",
  "packages/devtools/src/react/index.ts: differs from its base text at line <n>",
  "packages/react/test/DecisionOutcome.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/DeveloperSignalReporters.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateRegistration.characterisation.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateRegistry.store.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateRegistry.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.reconcile.test.ts: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.reconcile.test.ts: changed by 3e3308db12 \"test(96-09): pin that a changed kind re-registers across the wrap fact\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.reconcile.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.test.tsx: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/GateWriter.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/QadiProvider.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/support/gates.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/support/trees.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
  "packages/react/test/DecisionOutcome.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/Hydration.lifetime.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/Hydration.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/Hydration.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/HydrationCounts.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/HydrationPayload.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/QadiAtoms.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/test/UntrustedSeams.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)",
  "packages/react/src/RegistryLease.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"docs(91-19): name the registry lease's one caller\" may)",
  "packages/audit/src/SequenceIntegrity.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/AuditArchive.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/BatchReadOnce.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/ForeignRows.test.ts: changed by ec39a859f1 \"test(94): assert that a good row is still admitted after a refusal\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/ForeignRows.test.ts: changed by 852d3e60a7 \"test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/ForeignRows.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/SequenceIntegrity.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/src/index.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-09): name the audit barrel's exports per module\" or \"refactor(91-12): fold the sequence check's public home into the archive facts\" or \"fix(91-review): state the edits a public name needs in each barrel's header\" may)",
  "packages/core/test/PortSpan.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 90's pinned check holds it (only \"refactor(91-10): fold the port span decoder into the span machinery\" may)",
];

/** What `93-check.mjs records` prints at the base. */
const RECORDS_93 = [
  "spec/README.md gained 5 Change History entries since phase_base, not one: 1.423, 1.422, 1.421, 1.420, 1.419",
  "spec/invariants.md gained 5 Change History entries since phase_base, not one: 1.242, 1.241, 1.240, 1.239, 1.238",
  "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/traceability.md gained 5 Change History entries since phase_base, not one: 1.342, 1.341, 1.340, 1.339, 1.338",
];

/** What `94-check.mjs records` prints at the base. */
const RECORDS_94 = [
  "spec/README.md gained 4 Change History entries since phase_base, not one: 1.423, 1.422, 1.421, 1.420",
  "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/behaviors/09-react.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-488 (ARCH-143, <date>).** <text>",
  "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/decisions/020-decision-history-port.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/053-a-gate-can-be-found.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/094-a-port-is-described-once.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>",
  "spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>",
  "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>",
  "spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>",
  "spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>",
  "spec/decisions/200-one-scoped-run-that-states-its-stop.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>",
  "spec/decisions/200-one-scoped-run-that-states-its-stop.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>",
  "spec/invariants.md gained 4 Change History entries since phase_base, not one: 1.242, 1.241, 1.240, 1.239",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-488 (ARCH-143, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>",
  "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
  "spec/traceability.md gained 4 Change History entries since phase_base, not one: 1.342, 1.341, 1.340, 1.339",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-821, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-822, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-823, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-824, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-825, which is not a reserved id",
  "spec/behaviors/09-react.md:<n> defines BEH-QD-816, which is not a reserved id",
  "spec/behaviors/09-react.md:<n> defines BEH-QD-817, which is not a reserved id",
  "spec/behaviors/09-react.md:<n> defines BEH-QD-818, which is not a reserved id",
  "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-811, which is not a reserved id",
  "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-812, which is not a reserved id",
  "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-813, which is not a reserved id",
  "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-814, which is not a reserved id",
  "spec/decisions/208-the-configure-prologue-owns-the-held-input.md:<n> defines ADR-QD-208, which is not a reserved id",
  "spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md:<n> defines ADR-QD-209, which is not a reserved id",
  "spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md:<n> defines ADR-QD-210, which is not a reserved id",
  "spec/decisions/index.yaml:<n> defines ADR-QD-208, which is not a reserved id",
  "spec/decisions/index.yaml:<n> defines ADR-QD-209, which is not a reserved id",
  "spec/decisions/index.yaml:<n> defines ADR-QD-210, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-435, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-436, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-437, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-438, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-439, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-440, which is not a reserved id",
];

/** What `96-check.mjs rule` prints at the base. */
const RULE_96 = [
  "scripts/check-house-style.mjs has 21 RULES entries, not the base's 19 and the one new entry",
  "AGENTS.md adds 2 lines against phase_base, not the one sentence of section 13",
];

/** What `96-check.mjs unchanged` prints at the base. */
const UNCHANGED_96 = [
  "spec/overview.md differs from phase_base",
  "AGENTS.md adds 2 lines against phase_base, not 1",
];

/** What `96-check.mjs records` prints at the base. */
const RECORDS_96 = [
  "spec/README.md gained 2 Change History entries since phase_base, not one: 1.423, 1.422",
  "spec/README.md moves its Revision from 1.421 to 1.423, not by one step",
  "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/decisions/020-decision-history-port.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/094-a-port-is-described-once.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>",
  "spec/invariants.md gained 2 Change History entries since phase_base, not one: 1.242, 1.241",
  "spec/invariants.md moves its Revision from 1.240 to 1.242, not by one step",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>",
  "spec/traceability.md gained 2 Change History entries since phase_base, not one: 1.342, 1.341",
  "spec/traceability.md moves its Revision from 1.340 to 1.342, not by one step",
  "spec/README.md:<n> adds a row for CCR-QD-489, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-821, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-822, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-823, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-824, which is not a reserved id",
  "spec/behaviors/06-services.md:<n> defines BEH-QD-825, which is not a reserved id",
  "spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md:<n> defines ADR-QD-210, which is not a reserved id",
  "spec/decisions/index.yaml:<n> defines ADR-QD-210, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-439, which is not a reserved id",
  "spec/invariants.md:<n> defines INV-QD-440, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for BEH-QD-821, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for BEH-QD-822, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for BEH-QD-823, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for BEH-QD-824, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for BEH-QD-825, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for INV-QD-439, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for INV-QD-440, which is not a reserved id",
  "spec/traceability.md:<n> adds a row for ADR-QD-210, which is not a reserved id",
];

/** What `96-check.mjs changesets` prints at the base. */
const CHANGESETS_96 = [
  "3 changesets are added since phase_base, not one",
  ".changeset/core-signature-answer-is-the-row-outcome.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",
  ".changeset/devtools-remedies-reads-held-from-core.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",
  ".changeset/core-signature-answer-from-signatures.md is a .changeset/ path changed since phase_base besides the one the phase adds",
];

/** What `97-check.mjs unchanged` prints at the base: it passes. */
const UNCHANGED_97_PASSES = "unchanged: 372 file(s) of 23 path(s) equal phase_base, 2 grown by the rule's commit only";

/** What `97-check.mjs net-held` prints at the base: it passes. */
const NET_HELD_97_PASSES = "net-held: 268 test files of phase_base under packages/core/test and packages/devtools/test byte-identical, none deleted or renamed";

/** What `97-check.mjs shape` prints at the base: it passes. */
const SHAPE_97_PASSES = "shape: the eight files hold the rows, the acted record, the fixture judgements, askSignature, the walk, Remedies and the barrel as the move leaves them, and no old name remains";

/** What `97-check.mjs rule` prints at the base: it passes. */
const RULE_97_PASSES = "rule: signature-row-leaf lists exactly packages/core/src/SignatureMatch.ts, refuses the 9 planted lines and lets 3 legitimate ones through, its self-test pins raw and the files, [rule-file-missing] exists and AGENTS.md carries its one sentence";

/** What `97-check.mjs base-pins-held` prints at the base: it passes. */
const BASE_PINS_97_PASSES = "base-pins-held: packages/core/test/LeafRowAgreement.test.ts: its titles, EXPECTED_SIGNATURE_OUTCOMES and EXPECTED_ACTED_OUTCOMES and everything but its imports and 4 adapters, each as its birth commit made it";

/** What `97-check.mjs records --close` prints at the base: it passes. */
const RECORDS_97_PASSES = "records: every dated note is exactly one of the two shapes and dated as its document's one revision, every id defined is reserved and ASCII, ADR-QD-210's Status is the pinned line and the notes equal the decisions it amends, and every record of the phase is written";

/** What each commit of this phase that moves a run does to its lines, keyed by the computation. */
const MOVES = {
  pinned90: [
    change(
      SUBJECT.pins,
      [],
      [
        "packages/core/test/PortAccess.tst.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.nameRows,
      [],
      [
        "packages/http/test/QadiHttpError.test.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.fix,
      [],
      [
        "packages/core/test/SinkCodec.test.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.keyed,
      [],
      [
        "features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line <n>",
        "packages/core/test/PortAccess.test.ts: differs from its base text at line <n>",
      ],
    ),
  ],
  pinned91: [
    change(
      SUBJECT.workloads,
      [],
      [
        "packages/core/bench/Evaluate.bench.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.pins,
      [],
      [
        "packages/core/test/PortAccess.tst.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.nameRows,
      [],
      [
        "packages/http/test/QadiHttpError.test.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.fix,
      [],
      [
        "packages/core/test/SinkCodec.test.ts: differs from its base text at line <n>",
      ],
    ),
    change(
      SUBJECT.keyed,
      [],
      [
        "features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line <n>",
        "packages/core/test/PortAccess.test.ts: differs from its base text at line <n>",
      ],
    ),
  ],
  records93: [
    change(
      SUBJECT.decision,
      [
        "spec/README.md gained 5 Change History entries since phase_base, not one: 1.423, 1.422, 1.421, 1.420, 1.419",
        "spec/traceability.md gained 5 Change History entries since phase_base, not one: 1.342, 1.341, 1.340, 1.339, 1.338",
      ],
      [
        "spec/README.md gained 6 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420, 1.419",
        "spec/traceability.md gained 6 Change History entries since phase_base, not one: 1.343, 1.342, 1.341, 1.340, 1.339, 1.338",
      ],
    ),
    change(
      SUBJECT.amendments,
      [],
      [
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10",
      ],
    ),
    change(
      SUBJECT.behaviours,
      [
        "spec/invariants.md gained 5 Change History entries since phase_base, not one: 1.242, 1.241, 1.240, 1.239, 1.238",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
      ],
      [
        "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
        "spec/invariants.md gained 6 Change History entries since phase_base, not one: 1.243, 1.242, 1.241, 1.240, 1.239, 1.238",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      ],
    ),
  ],
  records94: [
    change(
      SUBJECT.decision,
      [
        "spec/README.md gained 4 Change History entries since phase_base, not one: 1.423, 1.422, 1.421, 1.420",
        "spec/traceability.md gained 4 Change History entries since phase_base, not one: 1.342, 1.341, 1.340, 1.339",
      ],
      [
        "spec/README.md gained 5 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420",
        "spec/traceability.md gained 5 Change History entries since phase_base, not one: 1.343, 1.342, 1.341, 1.340, 1.339",
        "spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md:<n> defines ADR-QD-211, which is not a reserved id",
        "spec/decisions/index.yaml:<n> defines ADR-QD-211, which is not a reserved id",
      ],
    ),
    change(
      SUBJECT.amendments,
      [],
      [
        "spec/decisions/134-a-resource-scoped-port-read-is-one-read.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
      ],
    ),
    change(
      [SUBJECT.amendments, SUBJECT.keyed],
      [],
      [
        "spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
      ],
    ),
    change(
      SUBJECT.behaviours,
      [
        "spec/invariants.md gained 4 Change History entries since phase_base, not one: 1.242, 1.241, 1.240, 1.239",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.242 is dated <date>",
      ],
      [
        "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md gained 5 Change History entries since phase_base, not one: 1.243, 1.242, 1.241, 1.240, 1.239",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> defines BEH-QD-827, which is not a reserved id",
        "spec/behaviors/23-http.md:<n> defines BEH-QD-830, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-826, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-828, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-829, which is not a reserved id",
        "spec/invariants.md:<n> defines INV-QD-441, which is not a reserved id",
        "spec/invariants.md:<n> defines INV-QD-442, which is not a reserved id",
      ],
    ),
    change(
      [SUBJECT.behaviours, SUBJECT.keyed],
      [],
      [
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
      ],
    ),
    effectFnMove,
  ],
  rule96: [
    change(
      SUBJECT.pins,
      [
        "AGENTS.md adds 2 lines against phase_base, not the one sentence of section 13",
      ],
      [
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds its one entry and one check",
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit adds one sentence",
        "AGENTS.md adds 3 lines against phase_base, not the one sentence of section 13",
      ],
    ),
    change(
      [SUBJECT.pins, SUBJECT.keyed],
      [
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds its one entry and one check",
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit adds one sentence",
        "AGENTS.md adds 3 lines against phase_base, not the one sentence of section 13",
      ],
      [
        "scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds its one entry and one check",
        "AGENTS.md loses 7 line(s) against phase_base: the rule's commit adds one sentence",
        "AGENTS.md adds 10 lines against phase_base, not the one sentence of section 13",
      ],
    ),
    ...agentsReviewMoves("AGENTS.md loses {n} line(s) against phase_base: the rule's commit adds one sentence", "AGENTS.md adds {n} lines against phase_base, not the one sentence of section 13", 10),
  ],
  unchanged96: [
    change(
      SUBJECT.pins,
      [
        "AGENTS.md adds 2 lines against phase_base, not 1",
      ],
      [
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit only adds",
        "AGENTS.md adds 3 lines against phase_base, not 1",
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds",
      ],
    ),
    change(
      SUBJECT.keyed,
      [],
      [
        "features/features/port-calls/port-calls.steps.test.ts differs from phase_base",
      ],
    ),
    change(
      [SUBJECT.pins, SUBJECT.keyed],
      [
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit only adds",
        "AGENTS.md adds 3 lines against phase_base, not 1",
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds",
      ],
      [
        "AGENTS.md loses 7 line(s) against phase_base: the rule's commit only adds",
        "AGENTS.md adds 10 lines against phase_base, not 1",
        "scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds",
      ],
    ),
    ...agentsReviewMoves("AGENTS.md loses {n} line(s) against phase_base: the rule's commit only adds", "AGENTS.md adds {n} lines against phase_base, not 1", 10),
  ],
  records96: [
    change(
      SUBJECT.decision,
      [
        "spec/README.md gained 2 Change History entries since phase_base, not one: 1.423, 1.422",
        "spec/README.md moves its Revision from 1.421 to 1.423, not by one step",
        "spec/traceability.md gained 2 Change History entries since phase_base, not one: 1.342, 1.341",
        "spec/traceability.md moves its Revision from 1.340 to 1.342, not by one step",
      ],
      [
        "spec/README.md gained 3 Change History entries since phase_base, not one: 1.424, 1.423, 1.422",
        "spec/README.md moves its Revision from 1.421 to 1.424, not by one step",
        "spec/traceability.md gained 3 Change History entries since phase_base, not one: 1.343, 1.342, 1.341",
        "spec/traceability.md moves its Revision from 1.340 to 1.343, not by one step",
        "spec/README.md:<n> adds a row for CCR-QD-490, which is not a reserved id",
        "spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md:<n> defines ADR-QD-211, which is not a reserved id",
        "spec/decisions/index.yaml:<n> defines ADR-QD-211, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for ADR-QD-211, which is not a reserved id",
      ],
    ),
    change(
      SUBJECT.amendments,
      [],
      [
        "spec/decisions/134-a-resource-scoped-port-read-is-one-read.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md moves its Revision from 1.9 to 1.11, not by one step",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
      ],
    ),
    change(
      [SUBJECT.amendments, SUBJECT.keyed],
      [],
      [
        "spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
      ],
    ),
    change(
      SUBJECT.behaviours,
      [
        "spec/invariants.md gained 2 Change History entries since phase_base, not one: 1.242, 1.241",
        "spec/invariants.md moves its Revision from 1.240 to 1.242, not by one step",
      ],
      [
        "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
        "spec/behaviors/06-services.md moves its Revision from 1.24 to 1.26, not by one step",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md gained 3 Change History entries since phase_base, not one: 1.243, 1.242, 1.241",
        "spec/invariants.md moves its Revision from 1.240 to 1.243, not by one step",
        "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> defines BEH-QD-827, which is not a reserved id",
        "spec/behaviors/23-http.md:<n> defines BEH-QD-830, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-826, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-828, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-829, which is not a reserved id",
        "spec/invariants.md:<n> defines INV-QD-441, which is not a reserved id",
        "spec/invariants.md:<n> defines INV-QD-442, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-826, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-827, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-828, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-829, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-830, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for INV-QD-441, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for INV-QD-442, which is not a reserved id",
      ],
    ),
    change(
      [SUBJECT.behaviours, SUBJECT.keyed],
      [],
      [
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
      ],
    ),
    effectFnMove,
  ],
  changesets96: [
    change(
      SUBJECT.changesets,
      [
        "3 changesets are added since phase_base, not one",
      ],
      [
        "5 changesets are added since phase_base, not one",
        ".changeset/core-missing-resource-name-stated-once.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",
        ".changeset/http-missing-resource-id-relation-optional.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",
      ],
    ),
  ],
  unchanged97: [
    change(
      SUBJECT.pins,
      [],
      [
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit only adds",
        "AGENTS.md adds 2 lines against phase_base, not 1",
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds",
      ],
    ),
    change(
      SUBJECT.refactor,
      [],
      [
        "packages/core/src/PortDescription.ts differs from phase_base",
        "packages/core/src/RelationshipResolver.ts differs from phase_base",
      ],
    ),
    change(
      SUBJECT.fix,
      [],
      [
        "packages/core/src/Errors.ts differs from phase_base",
      ],
    ),
    change(
      SUBJECT.keyed,
      [],
      [
        "features/features/port-calls/port-calls.steps.test.ts differs from phase_base",
      ],
    ),
    change(
      [SUBJECT.pins, SUBJECT.keyed],
      [
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit only adds",
        "AGENTS.md adds 2 lines against phase_base, not 1",
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds",
      ],
      [
        "AGENTS.md loses 7 line(s) against phase_base: the rule's commit only adds",
        "AGENTS.md adds 9 lines against phase_base, not 1",
        "scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds",
      ],
    ),
    ...agentsReviewMoves("AGENTS.md loses {n} line(s) against phase_base: the rule's commit only adds", "AGENTS.md adds {n} lines against phase_base, not 1", 9),
    change(
      REVIEW_SUBJECT.readLeafComments,
      [],
      [
        "packages/audit/src/SignatureCapturePort.ts differs from phase_base",
        "packages/core/src/AttributeResolver.ts differs from phase_base",
        "packages/core/src/CustomPredicate.ts differs from phase_base",
        "packages/core/src/Policy.ts differs from phase_base",
        "packages/core/src/Resource.ts differs from phase_base",
        "packages/core/src/Signature.ts differs from phase_base",
        "packages/http/src/QadiHttpError.ts differs from phase_base",
      ],
    ),
  ],
  netHeld97: [
    change(
      SUBJECT.pins,
      [],
      [
        "packages/core/test/PortAccess.tst.ts differs from phase_base (M)",
      ],
    ),
    change(
      SUBJECT.fix,
      [],
      [
        "packages/core/test/SinkCodec.test.ts differs from phase_base (M)",
      ],
    ),
    change(
      SUBJECT.keyed,
      [],
      [
        "packages/core/test/PortAccess.test.ts differs from phase_base (M)",
      ],
    ),
  ],
  basePins97: [
    change(
      SUBJECT.keyed,
      [],
      [
        "packages/core/test/LeafRowAgreement.test.ts differs from its birth commit beyond its imports and its adapters",
      ],
    ),
  ],
  shape97: [
    change(
      SUBJECT.keyed,
      [],
      [
        "PortAccess.ts does not declare askSignature once",
      ],
    ),
  ],
  rule97: [
    change(
      SUBJECT.pins,
      [],
      [
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds its one entry and one check",
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit adds one sentence",
        "AGENTS.md adds 2 lines against phase_base, not the one sentence of section 9",
      ],
    ),
    change(
      [SUBJECT.pins, SUBJECT.keyed],
      [
        "scripts/check-house-style.mjs loses 1 line(s) against phase_base: the rule's commit only adds its one entry and one check",
        "AGENTS.md loses 1 line(s) against phase_base: the rule's commit adds one sentence",
        "AGENTS.md adds 2 lines against phase_base, not the one sentence of section 9",
      ],
      [
        "scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds its one entry and one check",
        "AGENTS.md loses 7 line(s) against phase_base: the rule's commit adds one sentence",
        "AGENTS.md adds 9 lines against phase_base, not the one sentence of section 9",
      ],
    ),
    ...agentsReviewMoves("AGENTS.md loses {n} line(s) against phase_base: the rule's commit adds one sentence", "AGENTS.md adds {n} lines against phase_base, not the one sentence of section 9", 9),
  ],
  records97: [
    change(
      SUBJECT.decision,
      [],
      [
        "spec/README.md gained 2 Change History entries since phase_base, not one: 1.424, 1.423",
        "spec/README.md moves its Revision from 1.422 to 1.424, not by one step",
        "spec/traceability.md gained 2 Change History entries since phase_base, not one: 1.343, 1.342",
        "spec/traceability.md moves its Revision from 1.341 to 1.343, not by one step",
        "spec/README.md:<n> adds a row for CCR-QD-490, which is not a reserved id",
        "spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md:<n> defines ADR-QD-211, which is not a reserved id",
        "spec/decisions/index.yaml:<n> defines ADR-QD-211, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for ADR-QD-211, which is not a reserved id",
        "the CCR-QD-489 row does not list spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md, a document changed since phase_base",
      ],
    ),
    change(
      SUBJECT.amendments,
      [],
      [
        "spec/decisions/134-a-resource-scoped-port-read-is-one-read.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md moves its Revision from 1.9 to 1.11, not by one step",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n>: the note is dated 2026-11-28, the revision 1.11 is dated <date>",
        "spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "the CCR-QD-489 row does not list spec/decisions/134-a-resource-scoped-port-read-is-one-read.md, a document changed since phase_base",
        "the CCR-QD-489 row does not list spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md, a document changed since phase_base",
      ],
    ),
    change(
      [SUBJECT.amendments, SUBJECT.keyed],
      [],
      [
        "spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>",
        "the CCR-QD-489 row does not list spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md, a document changed since phase_base",
      ],
    ),
    change(
      SUBJECT.behaviours,
      [],
      [
        "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
        "spec/behaviors/06-services.md moves its Revision from 1.24 to 1.26, not by one step",
        "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>",
        "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md gained 2 Change History entries since phase_base, not one: 1.243, 1.242",
        "spec/invariants.md moves its Revision from 1.241 to 1.243, not by one step",
        "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> defines BEH-QD-827, which is not a reserved id",
        "spec/behaviors/23-http.md:<n> defines BEH-QD-830, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-826, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-828, which is not a reserved id",
        "spec/behaviors/30-port-calls.md:<n> defines BEH-QD-829, which is not a reserved id",
        "spec/invariants.md:<n> defines INV-QD-441, which is not a reserved id",
        "spec/invariants.md:<n> defines INV-QD-442, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-826, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-827, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-828, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-829, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for BEH-QD-830, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for INV-QD-441, which is not a reserved id",
        "spec/traceability.md:<n> adds a row for INV-QD-442, which is not a reserved id",
        "the CCR-QD-489 row does not list spec/behaviors/23-http.md, a document changed since phase_base",
        "the CCR-QD-489 row does not list spec/behaviors/30-port-calls.md, a document changed since phase_base",
      ],
    ),
    change(
      [SUBJECT.behaviours, SUBJECT.keyed],
      [],
      [
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>",
        "BEH-QD-824 does not name askSignature, the declaration that decides it, in its Decided by sentence",
      ],
    ),
    effectFnMove,
  ],
};

/** The computations a `computed` row names: the row each expects of the subjects that exist. */
const COMPUTED = {
  pinned90: (have) => rowAfter(PINNED_90, "", MOVES.pinned90, have),
  pinned90All: (have) => rowAfter(PINNED_90_ALL, "", MOVES.pinned90, have),
  pinned91: (have) => rowAfter(PINNED_91, "", MOVES.pinned91, have),
  pinned91All: (have) => rowAfter(PINNED_91_ALL, "", MOVES.pinned91, have),
  records93: (have) => rowAfter(RECORDS_93, "", MOVES.records93, have),
  records94: (have) => rowAfter(RECORDS_94, "", MOVES.records94, have),
  rule96: (have) => rowAfter(RULE_96, "", MOVES.rule96, have),
  unchanged96: (have) => rowAfter(UNCHANGED_96, "", MOVES.unchanged96, have),
  records96: (have) => rowAfter(RECORDS_96, "", MOVES.records96, have),
  changesets96: (have) => rowAfter(CHANGESETS_96, "", MOVES.changesets96, have),
  unchanged97: (have) => rowAfter([], UNCHANGED_97_PASSES, MOVES.unchanged97, have),
  netHeld97: (have) => rowAfter([], NET_HELD_97_PASSES, MOVES.netHeld97, have),
  basePins97: (have) => rowAfter([], BASE_PINS_97_PASSES, MOVES.basePins97, have),
  shape97: (have) => rowAfter([], SHAPE_97_PASSES, MOVES.shape97, have),
  rule97: (have) => rowAfter([], RULE_97_PASSES, MOVES.rule97, have),
  records97: (have) => rowAfter([], RECORDS_97_PASSES, MOVES.records97, have),
};

/** The ledger with each computed row replaced by what its computation expects of `have`, the subjects that exist. */
const resolve = (ledger, have) => ledger.map((row) => (row.computed === undefined ? row : { label: row.label, ...COMPUTED[row.computed](have) }));

// ---- what is run ----

const mk = (copy, file, ...args) => ({ label: [file, ...args].join(" "), copy, file, args });
/** The evidence tokens each plan of Phase 96 must hold seen failing, as its `close` runs them: `evidence --plan <plan> <token>...`, one run per plan. */
const EVIDENCE_96 = [
  ["05", ["base", "commit", "unchanged", "trailers", "stray", "scan-ids", "scan-forbidden", "circular", "variant", "seen-failing", "evidence", "scratch-clean"]],
  ["06", ["shape", "shape-derived", "net-held", "base-pins-held", "literals", "comments", "rows", "proof", "barrel", "stryker", "changesets", "rule", "records", "close"]],
  ["08", ["earlier-fixed-row", "earlier-computed-unkeyed", "earlier-subject"]],
  ["10", ["V1", "V2"]],
  ["11", ["import-type", "multi-line", "side-effect", "dynamic", "renamed-file"]],
  ["13", ["P1", "P2", "P3", "P4", "G1", "G2", "G3", "N1", "N2", "N3", "shape-partial", "shape-second-declaration", "shape-row-order", "element-table-red"]],
  ["15", ["V1", "V2", "R1", "R2", "R3", "N3-reconcile", "Y1", "Y1-typecheck", "Y2", "shape-second-sentence", "shape-sameidentity-terms", "shape-third-reader", "comments-derived", "T1", "T2"]],
];

/**
 * The evidence tokens each plan of Phase 97 must hold seen failing, as its `close` runs them (`EVIDENCE_LABELS` of `97-check.mjs`,
 * and plan 17's two kill tokens, which its `close` reads from the evidence because the kill commit exists): one run per plan.
 */
const EVIDENCE_97 = [
  ["05", ["base", "commit", "unchanged", "trailers", "stray", "scan-ids", "scan-forbidden", "circular", "variant", "seen-failing", "evidence", "scratch-clean"]],
  ["06", ["commit", "shape", "net-held", "base-pins-held", "rows", "rows-removed-assertion", "proof", "barrel", "stryker", "changesets", "rule", "quotes", "records", "records-decider-field", "close"]],
  ["08", ["earlier-fixed-row", "earlier-computed-unkeyed", "earlier-subject"]],
  ["10", ["sig-span-role", "sig-port-role", "sig-judgement-role", "sig-onfile-count", "acted-unknown-arm", "acted-polarity", "remedies-acted-held", "remedies-signature-held", "remedies-skip-reason"]],
  ["11", ["rule-leneeds-import", "rule-port-import", "rule-dynamic-import", "rule-value-import", "rule-multiline-import", "rule-empty-files", "rule-madge-blind"]],
  ["13", ["row-ignores-role", "row-ignores-role-literals", "row-ignores-role-span", "row-swaps-none", "is-held-unknown", "rule-leneeds-after-move", "shape-leneeds-after-move", "remedies-held-literal", "acted-polarity-swap", "acted-polarity-swap-types"]],
  ["17", ["kill-1", "kill-2"]],
];

/** What is run, in the order the runs print: the label, the copy it runs from, the script and its arguments. A row of the ledger
 * names a run by its label, so a run no row names, and a row no run answers, are both findings. */
const RUNS = [
  ...["no-react-in-model", "three-predicates", "panel-decides-nothing", "frame-reads-status", "records"].map((m) => mk("p85", "85-check.mjs", m)),
  mk("p85", "85-check.mjs", "records", "--close"),
  ...["owner-shape", "provider-forwards-only", "records"].map((m) => mk("p86", "86-check.mjs", m)),
  mk("p86", "86-check.mjs", "records", "--close"),
  mk("p86", "86-pinned-check.mjs"),
  ...["85-check.mjs", "85-pinned-check.mjs", "85-mutation.mjs", "85-earlier-checks.mjs"].map((f) => mk("p85", f, "--self-test")),
  ...["86-check.mjs", "86-pinned-check.mjs", "86-mutation.mjs", "86-earlier-checks.mjs"].map((f) => mk("p86", f, "--self-test")),
  ...["stated-run-shape", "prologue-shape", "feeds-supply-only-engine", "session-stop", "simulator-pre", "onfailure-gone", "built-feeds-once", "records"].map((m) => mk("p87", "87-check.mjs", m)),
  mk("p87", "87-pinned-check.mjs"),
  ...["87-check.mjs", "87-pinned-check.mjs", "87-mutation.mjs", "87-earlier-checks.mjs"].map((f) => mk("p87", f, "--self-test")),
  ...["box-keys-itself", "ledger-module", "records"].map((m) => mk("p88", "88-check.mjs", m)),
  mk("p88", "88-pinned-check.mjs"),
  ...["88-check.mjs", "88-pinned-check.mjs", "88-mutation.mjs", "88-earlier-checks.mjs"].map((f) => mk("p88", f, "--self-test")),
  ...["entry-points-first", "records"].map((m) => mk("p89", "89-check.mjs", m)),
  mk("p89", "89-pinned-check.mjs"),
  ...["89-check.mjs", "89-pinned-check.mjs", "89-mutation.mjs", "89-earlier-checks.mjs"].map((f) => mk("p89", f, "--self-test")),
  mk("p90", "90-check.mjs", "records"),
  mk("p90", "90-check.mjs", "scoped-route", "derived"),
  mk("p90", "90-check.mjs", "scoped-route", "route"),
  mk("p90", "90-pinned-check.mjs"),
  mk("p90", "90-pinned-check.mjs", "--all-applied"),
  ...["90-check.mjs", "90-pinned-check.mjs", "90-mutation.mjs", "90-earlier-checks.mjs"].map((f) => mk("p90", f, "--self-test")),
  mk("p91", "91-check.mjs", "records"),
  mk("p91", "91-check.mjs", "barrels", "--text"),
  mk("p91", "91-check.mjs", "rule"),
  mk("p91", "91-pinned-check.mjs"),
  mk("p91", "91-pinned-check.mjs", "--all-applied"),
  ...["91-check.mjs", "91-pinned-check.mjs", "91-mutation.mjs", "91-earlier-checks.mjs"].map((f) => mk("p91", f, "--self-test")),
  ...["golden-held", "gatesfeed-body-held", "shape", "pins", "records"].map((m) => mk("p92", "92-check.mjs", m)),
  ...["92-check.mjs", "92-mutation.mjs", "92-earlier-checks.mjs"].map((f) => mk("p92", f, "--self-test")),
  ...["plan-golden-held", "shape", "seam", "stryker", "records", "export-only"].map((m) => mk("p93", "93-check.mjs", m)),
  ...["93-check.mjs", "93-mutation.mjs", "93-earlier-checks.mjs"].map((f) => mk("p93", f, "--self-test")),
  ...["foreign-held", "shape", "comments", "stryker", "records"].map((m) => mk("p94", "94-check.mjs", m)),
  ...["94-check.mjs", "94-mutation.mjs", "94-earlier-checks.mjs"].map((f) => mk("p94", f, "--self-test")),
  ...["shape", "comments", "stryker", "net-held", "base-pins-held"].map((m) => mk("p95", "95-check.mjs", m)),
  ...["95-check.mjs", "95-mutation.mjs", "95-earlier-checks.mjs"].map((f) => mk("p95", f, "--self-test")),
  ...["base", "shape", "comments", "rule", "unchanged", "records", "proof", "rows", "net-held", "base-pins-held", "literals", "stryker", "changesets"].map((m) => mk("p96", "96-check.mjs", m)),
  ...EVIDENCE_96.map(([plan, tokens]) => ({ ...mk("p96", "96-check.mjs", "evidence", "--plan", plan, ...tokens), label: `96-check.mjs evidence --plan ${plan}` })),
  ...["96-check.mjs", "96-mutation.mjs", "96-earlier-checks.mjs"].map((f) => mk("p96", f, "--self-test")),
  ...["base", "unchanged", "net-held", "base-pins-held", "rows --close", "shape", "rule", "records --close"].map((m) => mk("p97", "97-check.mjs", ...m.split(" "))),
  ...EVIDENCE_97.map(([plan, tokens]) => ({ ...mk("p97", "97-check.mjs", "evidence", "--plan", plan, ...tokens), label: `97-check.mjs evidence --plan ${plan}` })),
  ...["97-check.mjs", "97-mutation.mjs", "97-earlier-checks.mjs"].map((f) => mk("p97", f, "--self-test")),
];

/** What each run must print, keyed by its label. */
const LEDGER = [
  { label: "85-check.mjs no-react-in-model", exit: 0, line: "no-react-in-model: the hydration view is pure, and no model file imports React" },
  { label: "85-check.mjs three-predicates", exit: 1, reasons: true, set: [
    "packages/devtools/src/model/DockModel.ts: the questions guard \"supplied === undefined && isUnsampled(\" appears 0 times, not once",
    "packages/devtools/src/model/DockModel.ts:<n> calls isUnsampled outside the guard and outside a module-scope function declaration",
  ] },
  { label: "85-check.mjs panel-decides-nothing", exit: 0, line: "panel-decides-nothing: the panel renders the hydration view and decides nothing" },
  { label: "85-check.mjs frame-reads-status", exit: 0, line: "frame-reads-status: the dock frame reads the poll's status alone" },
  { label: "85-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "85-check.mjs records --close", exit: 0, line: "records: the pinned-by lists name tests that exist, and every reserved record is written" },
  { label: "86-check.mjs owner-shape", exit: 0, line: "owner-shape: the registry's lifetime is kept by one React-free module" },
  { label: "86-check.mjs provider-forwards-only", exit: 0, line: "provider-forwards-only: the provider builds the owner once and only forwards to it" },
  { label: "86-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "86-check.mjs records --close", exit: 0, line: "records: the pinned-by lists name tests that exist, and every reserved record is written" },
  { label: "86-pinned-check.mjs", exit: 1, reasons: true, set: [
    "packages/react/src/RegistryLease.ts is reported as M against its base, not unchanged",
    "packages/react/test/DecisionOutcome.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/DecisionOutcome.tst.ts is reported as M against its base, not unchanged",
    "packages/react/test/DeveloperSignalReporters.test.tsx is reported as M against its base, not unchanged",
    "packages/react/test/GateRegistration.characterisation.test.tsx is reported as M against its base, not unchanged",
    "packages/react/test/GateRegistry.store.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/GateRegistry.test.tsx is reported as M against its base, not unchanged",
    "packages/react/test/GateWriter.reconcile.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/GateWriter.test.tsx is reported as M against its base, not unchanged",
    "packages/react/test/Hydration.lifetime.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/Hydration.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/Hydration.tst.ts is reported as M against its base, not unchanged",
    "packages/react/test/HydrationCounts.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/HydrationDropEvents.test.ts was deleted",
    "packages/react/test/HydrationEngine.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/HydrationEvent.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/HydrationPayload.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/HydrationSeedFields.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/QadiAtoms.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/QadiProvider.tst.ts is reported as M against its base, not unchanged",
    "packages/react/test/ServerRender.test.tsx is reported as M against its base, not unchanged",
    "packages/react/test/UntrustedSeams.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/support/gates.ts is reported as M against its base, not unchanged",
    "packages/react/test/support/trees.tsx is reported as M against its base, not unchanged",
    "packages/react/test/v4-reactivity-smoke.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/GateWriter.reconcile.tst.ts is reported as M against its base, not unchanged",
  ] },
  { label: "85-check.mjs --self-test", exit: 0, line: "self-test: 245 passed" },
  { label: "85-pinned-check.mjs --self-test", exit: 0, line: "self-test: 37 passed" },
  { label: "85-mutation.mjs --self-test", exit: 0, line: "self-test: 57 passed" },
  { label: "85-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 17 passed" },
  { label: "86-check.mjs --self-test", exit: 0, line: "self-test: 262 passed" },
  { label: "86-pinned-check.mjs --self-test", exit: 0, line: "self-test: 18 passed" },
  { label: "86-mutation.mjs --self-test", exit: 0, line: "self-test: 64 passed" },
  { label: "86-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 21 passed" },
  { label: "87-check.mjs stated-run-shape", exit: 0, line: "stated-run-shape: StatedRun.ts is the one run that states its stop" },
  { label: "87-check.mjs prologue-shape", exit: 1, reasons: true, set: [
    "packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls held(",
    "packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls hold(",
  ] },
  { label: "87-check.mjs feeds-supply-only-engine", exit: 0, line: "feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine" },
  { label: "87-check.mjs session-stop", exit: 0, line: "session-stop: the session starts its runs through the stated run" },
  { label: "87-check.mjs simulator-pre", exit: 0, line: "simulator-pre: the broken-run box is a labelled preformatted block" },
  { label: "87-check.mjs onfailure-gone", exit: 0, line: "onfailure-gone: no failure hook remains" },
  { label: "87-check.mjs built-feeds-once", exit: 0, line: "built-feeds-once: test/builtFeeds.ts builds and configures through one helper" },
  { label: "87-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "87-pinned-check.mjs", exit: 1, reasons: true, set: [
    "packages/devtools/test/helpers.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/react/DiagnosticsNotice.test.tsx: differs from its base text at line <n>",
    "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
    "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
    "packages/devtools/test/react/TimelineNotice.test.tsx: differs from its base text at line <n>",
    "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>",
  ] },
  { label: "87-check.mjs --self-test", exit: 0, line: "self-test: 301 passed" },
  { label: "87-pinned-check.mjs --self-test", exit: 0, line: "self-test: 35 passed" },
  { label: "87-mutation.mjs --self-test", exit: 0, line: "self-test: 103 passed" },
  { label: "87-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 21 passed" },
  { label: "88-check.mjs box-keys-itself", exit: 0, line: "box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole" },
  { label: "88-check.mjs ledger-module", exit: 0, line: "ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook" },
  { label: "88-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "88-pinned-check.mjs", exit: 1, reasons: true, set: [
    "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
    "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
    "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
    "packages/devtools/src/index.ts: differs from its base text at line <n>",
    "packages/devtools/src/react/index.ts: differs from its base text at line <n>",
    "packages/devtools/test/surface.tst.ts: differs from its base text before the region stop-ledger-refusals, at line <n>",
    "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>",
    "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>",
  ] },
  { label: "88-check.mjs --self-test", exit: 0, line: "self-test: 302 passed" },
  { label: "88-pinned-check.mjs --self-test", exit: 0, line: "self-test: 38 passed" },
  { label: "88-mutation.mjs --self-test", exit: 0, line: "self-test: 68 passed" },
  { label: "88-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 46 passed" },
  { label: "89-check.mjs entry-points-first", exit: 0, line: "entry-points-first: archiveAuditTrail, verifySequenceIntegrity, planRetention, planPurge each admit the batch first; planPurge does not call planRetention; verifiedArchiveFacts takes AdmittedRows" },
  { label: "89-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "89-pinned-check.mjs", exit: 1, reasons: true, set: [
    "packages/audit/src/CodecMade.ts was deleted",
    "packages/audit/src/SequenceIntegrity.ts was deleted",
    "packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>",
    "packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>",
    "packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>",
    "packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>",
    "packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>",
    "packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>",
    "packages/audit/src/index.ts: differs from its base text at line <n>",
    "packages/audit/test/ForeignRows.test.ts: the text between regions differs from its base text at line <n> (between importHostBatch and importFaults)",
    "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region header occurs 0 times at the base, not once (\" * is held byte for byte from the commit that adds it, except the refused-rows span block, the direct\")",
    "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region import occurs 0 times at the base, not once (\"import { verifiedArchiveFacts } from \\\"../src/ArchiveFacts.ts\\\";\")",
    "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region factsFailure occurs 0 times at the base, not once (\"const factsFailure = (entries: ReadonlyArray<AuditEntry>) =>\")",
    "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region spanFlips occurs 0 times at the base, not once (\"describe(\\\"the sequence span on refused rows\\\", () => {\")",
    "packages/audit/test/HostBatch.tst.ts: anchor of region pinWords occurs 0 times at the base, not once (\" * only. Every pin is a positive `toBe` or a `not.toBeAssignableTo`, never a callable pin, so none of them depends on how\")",
  ] },
  { label: "89-check.mjs --self-test", exit: 0, line: "self-test: 381 passed" },
  { label: "89-pinned-check.mjs --self-test", exit: 0, line: "self-test: 57 passed" },
  { label: "89-mutation.mjs --self-test", exit: 0, line: "self-test: 92 passed" },
  { label: "89-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 47 passed" },
  { label: "90-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "90-check.mjs scoped-route derived", exit: 0, line: "scoped-route derived: the scoped read is derived from the leaf rows and routed on each port's need" },
  { label: "90-check.mjs scoped-route route", exit: 0, line: "scoped-route route: the scoped read is derived from the leaf rows and routed on each port's need" },
  { label: "90-pinned-check.mjs", computed: "pinned90" },
  { label: "90-pinned-check.mjs --all-applied", computed: "pinned90All" },
  { label: "90-check.mjs --self-test", exit: 0, line: "self-test: 543 passed" },
  { label: "90-pinned-check.mjs --self-test", exit: 0, line: "self-test: passed" },
  { label: "90-mutation.mjs --self-test", exit: 0, line: "self-test: 105 passed" },
  { label: "90-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 77 passed" },
  { label: "91-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "91-check.mjs barrels --text", exit: 0, line: "barrels: 3 barrels are named per module" },
  { label: "91-check.mjs rule", exit: 0, line: "rule: the named-barrel rule governs the five barrels and no live old rule name remains" },
  { label: "91-pinned-check.mjs", computed: "pinned91" },
  { label: "91-pinned-check.mjs --all-applied", computed: "pinned91All" },
  { label: "91-check.mjs --self-test", exit: 0, line: "self-test: 482 passed" },
  { label: "91-pinned-check.mjs --self-test", exit: 0, line: "self-test: 120 passed" },
  { label: "91-mutation.mjs --self-test", exit: 0, line: "self-test: 125 passed" },
  { label: "91-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 84 passed" },
  { label: "92-check.mjs golden-held", exit: 0, line: "golden-held: the golden outside its import block and its adapter is its birth commit's text" },
  { label: "92-check.mjs gatesfeed-body-held", exit: 1, reasons: true, set: [
    "packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line <n>: <text>",
    "the import of ./ExternalStore.ts differs from the base's",
    "a new import of effect/Result",
  ] },
  { label: "92-check.mjs shape", exit: 0, line: "shape: the join reads the feed's two reads through two matchers, over 74 source files" },
  { label: "92-check.mjs pins", exit: 0, line: "pins: the Gates.tst.ts budget row and its AGENTS.md row landed together, and the pins they count are there" },
  { label: "92-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "92-check.mjs --self-test", exit: 0, line: "self-test: 468 passed" },
  { label: "92-mutation.mjs --self-test", exit: 0, line: "self-test: 139 passed" },
  { label: "92-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 63 passed" },
  { label: "93-check.mjs plan-golden-held", exit: 0, line: "plan-golden-held: the plan golden outside its import block and its adapter is its birth commit's text" },
  { label: "93-check.mjs shape", exit: 0, line: "shape: the hydration modules have the phase's shape, over 20 source files" },
  { label: "93-check.mjs seam", exit: 0, line: "seam: the budget, its token, its AGENTS.md table and the house-style script agree, and the rule follows the export" },
  { label: "93-check.mjs stryker", exit: 0, line: "stryker: the react list names the engine and not the seeded question, and the DoD row follows" },
  { label: "93-check.mjs records", computed: "records93" },
  { label: "93-check.mjs export-only", exit: 0, line: "export-only: the export commit's diff of the engine is exactly the export lines" },
  { label: "93-check.mjs --self-test", exit: 0, line: "self-test: 487 passed" },
  { label: "93-mutation.mjs --self-test", exit: 0, line: "self-test: 140 passed" },
  { label: "93-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 62 passed" },
  { label: "94-check.mjs foreign-held", exit: 0, line: "foreign-held: one commit appends the foreign rows to packages/audit/test/ForeignRows.test.ts after its last line, any later commit is an explained one, and HEAD holds that text" },
  { label: "94-check.mjs shape", exit: 0, line: "shape: the audit source has the shape of its stage, over 22 source files" },
  { label: "94-check.mjs comments", exit: 0, line: "comments: no line names a deleted file or symbol" },
  { label: "94-check.mjs stryker", exit: 0, line: "stryker: stryker.audit.mjs is the base's, its list selects both fold targets and the close files exist" },
  { label: "94-check.mjs records", computed: "records94" },
  { label: "94-check.mjs --self-test", exit: 0, line: "self-test: 596 passed" },
  { label: "94-mutation.mjs --self-test", exit: 0, line: "self-test: 190 passed" },
  { label: "94-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 86 passed" },
  { label: "95-check.mjs shape", exit: 0, line: "shape --stage memo: the tree holds the moves of every stage up to memo" },
  { label: "95-check.mjs comments", exit: 0, line: "comments --stage memo: 217 files name no symbol a commit up to memo removes" },
  { label: "95-check.mjs stryker", exit: 0, line: "stryker: stryker.devtools.mjs is the base's, its list selects the 5 touched files and the close files exist" },
  { label: "95-check.mjs net-held", exit: 0, line: "net-held: 136 test files of phase_base byte-identical, none deleted or renamed" },
  { label: "95-check.mjs base-pins-held", exit: 0, line: "base-pins-held: 2 base pins, each added by test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure and byte-identical to its text there" },
  { label: "95-check.mjs --self-test", exit: 0, line: "self-test: 713 passed" },
  { label: "95-mutation.mjs --self-test", exit: 0, line: "self-test: 203 passed" },
  { label: "95-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 92 passed" },
  { label: "96-check.mjs base", exit: 0, line: "base: phase_base 860c43e903db1b401bd0bff09c563bb536e088db descends from 62ac160b with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept" },
  { label: "96-check.mjs shape", exit: 0, line: "shape --stage derived: the gate files hold the record, its readers and the identity as the stage states them" },
  { label: "96-check.mjs comments", exit: 0, line: "comments --stage derived: 89 files of the package's source and tests say nothing a commit up to derived removes" },
  { label: "96-check.mjs rule", computed: "rule96" },
  { label: "96-check.mjs unchanged", computed: "unchanged96" },
  { label: "96-check.mjs records", computed: "records96" },
  { label: "96-check.mjs proof", exit: 0, line: "proof: 4 code commits since phase_base, each with one block of 7 steps at exit 0" },
  { label: "96-check.mjs rows", exit: 0, line: "rows: 36 base titles of 3 files, each with its fate, the added titles listed" },
  { label: "96-check.mjs net-held", exit: 0, line: "net-held: 64 test files of phase_base byte-identical, none deleted or renamed, GateWriter.kinds.test.tsx and GateRegistration.characterisation.test.tsx among them" },
  { label: "96-check.mjs base-pins-held", exit: 0, line: "base-pins-held: 2 base pins, each added by test(96-09): pin that a changed kind re-registers across the wrap fact, byte-identical to their text there and free of wraps and KIND_FACTS" },
  { label: "96-check.mjs literals", exit: 0, line: "literals: 4 tests name no KIND_FACTS, and packages/react/test/GateKindFacts.test.ts names it once, as the subject of its golden of literals" },
  { label: "96-check.mjs stryker", exit: 0, line: "stryker: stryker.react.mjs and spec/process/definitions-of-done.md are the base's, neither gate file is in the mutate list and no scratch configuration is kept" },
  { label: "96-check.mjs changesets", computed: "changesets96" },
  { label: "96-check.mjs evidence --plan 05", exit: 0, line: "evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, variant, seen-failing, evidence, scratch-clean seen failing under ## Plan 05" },
  { label: "96-check.mjs evidence --plan 06", exit: 0, line: "evidence: shape, shape-derived, net-held, base-pins-held, literals, comments, rows, proof, barrel, stryker, changesets, rule, records, close seen failing under ## Plan 06" },
  { label: "96-check.mjs evidence --plan 08", exit: 0, line: "evidence: earlier-fixed-row, earlier-computed-unkeyed, earlier-subject seen failing under ## Plan 08" },
  { label: "96-check.mjs evidence --plan 10", exit: 0, line: "evidence: V1, V2 seen failing under ## Plan 10" },
  { label: "96-check.mjs evidence --plan 11", exit: 0, line: "evidence: import-type, multi-line, side-effect, dynamic, renamed-file seen failing under ## Plan 11" },
  { label: "96-check.mjs evidence --plan 13", exit: 0, line: "evidence: P1, P2, P3, P4, G1, G2, G3, N1, N2, N3, shape-partial, shape-second-declaration, shape-row-order, element-table-red seen failing under ## Plan 13" },
  { label: "96-check.mjs evidence --plan 15", exit: 0, line: "evidence: V1, V2, R1, R2, R3, N3-reconcile, Y1, Y1-typecheck, Y2, shape-second-sentence, shape-sameidentity-terms, shape-third-reader, comments-derived, T1, T2 seen failing under ## Plan 15" },
  { label: "96-check.mjs --self-test", exit: 0, line: "self-test: 871 passed" },
  { label: "96-mutation.mjs --self-test", exit: 0, line: "self-test: 165 passed" },
  { label: "96-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 82 passed" },
  { label: "97-check.mjs base", exit: 0, line: "base: phase_base cdb174c98b37620bcb9351b84a64e6c82e8a6446 descends from 76eef07c with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept" },
  { label: "97-check.mjs unchanged", computed: "unchanged97" },
  { label: "97-check.mjs net-held", computed: "netHeld97" },
  { label: "97-check.mjs base-pins-held", computed: "basePins97" },
  { label: "97-check.mjs rows --close", exit: 0, line: "rows: 210 base titles of 9 files, each with its fate and every assertion kept or named in table four, none open, table three complete, the added titles listed" },
  { label: "97-check.mjs shape", computed: "shape97" },
  { label: "97-check.mjs rule", computed: "rule97" },
  { label: "97-check.mjs records --close", computed: "records97" },
  { label: "97-check.mjs evidence --plan 05", exit: 0, line: "evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, variant, seen-failing, evidence, scratch-clean seen failing under ## Plan 05" },
  { label: "97-check.mjs evidence --plan 06", exit: 0, line: "evidence: commit, shape, net-held, base-pins-held, rows, rows-removed-assertion, proof, barrel, stryker, changesets, rule, quotes, records, records-decider-field, close seen failing under ## Plan 06" },
  { label: "97-check.mjs evidence --plan 08", exit: 0, line: "evidence: earlier-fixed-row, earlier-computed-unkeyed, earlier-subject seen failing under ## Plan 08" },
  { label: "97-check.mjs evidence --plan 10", exit: 0, line: "evidence: sig-span-role, sig-port-role, sig-judgement-role, sig-onfile-count, acted-unknown-arm, acted-polarity, remedies-acted-held, remedies-signature-held, remedies-skip-reason seen failing under ## Plan 10" },
  { label: "97-check.mjs evidence --plan 11", exit: 0, line: "evidence: rule-leneeds-import, rule-port-import, rule-dynamic-import, rule-value-import, rule-multiline-import, rule-empty-files, rule-madge-blind seen failing under ## Plan 11" },
  { label: "97-check.mjs evidence --plan 13", exit: 0, line: "evidence: row-ignores-role, row-ignores-role-literals, row-ignores-role-span, row-swaps-none, is-held-unknown, rule-leneeds-after-move, shape-leneeds-after-move, remedies-held-literal, acted-polarity-swap, acted-polarity-swap-types seen failing under ## Plan 13" },
  { label: "97-check.mjs evidence --plan 17", exit: 0, line: "evidence: kill-1, kill-2 seen failing under ## Plan 17" },
  { label: "97-check.mjs --self-test", exit: 0, line: "self-test: 1149 passed" },
  { label: "97-mutation.mjs --self-test", exit: 0, line: "self-test: 188 passed" },
  { label: "97-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 93 passed" },
];

/** The line a run is judged by: see the header. */
const lineOf = (status, stdout, stderr) => {
  if (status === 0) return stdout.split("\n").filter((l) => l.trim() !== "").at(-1) ?? "";
  return stderr.split("\n").find((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:")) ?? "";
};

/** Every stderr line a `reasons` row compares: not blank, not indented, not Node's own header. */
const reasonsOf = (stderr) => stderr.split("\n").filter((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:"));

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * Whether the reason `got` is the expected `want`, where `<n>` in `want` stands for any run of digits, `<sha>` for ten lowercase hex
 * digits, `<date>` for a date of ten characters and `<text>` for any tail of the line (the text of a line a later commit chooses).
 */
const sameReason = (want, got) =>
  new RegExp(`^${escapeRe(want).replaceAll("<n>", "[0-9]+").replaceAll("<sha>", "[0-9a-f]{10}").replaceAll("<date>", "[0-9]{4}-[0-9]{2}-[0-9]{2}").replaceAll("<text>", ".*")}$`).test(got);

/** The reasons the runs are not the ledger's rows: a missing run, a changed exit status, a changed line, a changed count of reasons, a run no row names, and no run or no row at all. */
const judgeLedger = (runs, ledger) => {
  const reasons = [];
  if (runs.length === 0) reasons.push("no run to judge");
  if (ledger.length === 0) reasons.push("no ledger row to judge by");
  for (const row of ledger) {
    const run = runs.find((r) => r.label === row.label);
    if (run === undefined) reasons.push(`missing run: ${row.label}`);
    else if (run.status !== row.exit) reasons.push(`${row.label}: expected exit ${row.exit}, got exit ${run.status}: ${run.line}`);
    else if (row.reasons === true) {
      const got = run.set ?? [];
      const before = reasons.length;
      for (const want of row.set) if (!got.some((line) => sameReason(want, line))) reasons.push(`${row.label}: missing reason "${want}"`);
      for (const line of got) if (!row.set.some((want) => sameReason(want, line))) reasons.push(`${row.label}: unexpected reason "${line}"`);
      if (reasons.length === before && got.length !== row.set.length) reasons.push(`${row.label}: expected ${row.set.length} reasons, got ${got.length}`);
    } else if (run.line !== row.line) reasons.push(`${row.label}: expected the line "${row.line}", got "${run.line}"`);
  }
  for (const run of runs) if (!ledger.some((row) => row.label === run.label)) reasons.push(`unexpected run: ${run.label}`);
  return reasons;
};

/** The reasons `names` (the directories whose name starts with `prefix`) are not exactly one. */
const judgePick = (prefix, names) => (names.length === 1 ? [] : [`${names.length} directories start with ${prefix}, not one`]);

/** The reasons `root` is not a repository root this script can read phase directories from. */
const judgeRoot = (root) => (existsSync(join(root, ".planning/phases")) ? [] : [`${root} holds no .planning/phases: run this from the repository root`]);

/** The directories whose name starts with `prefix`, under `.planning/phases/` or `.planning/milestones/*-phases/`. */
const findPhases = (root, prefix) => {
  const parents = [join(root, ".planning/phases")];
  const milestones = join(root, ".planning/milestones");
  if (existsSync(milestones)) for (const name of readdirSync(milestones, { withFileTypes: true })) if (name.isDirectory() && name.name.endsWith("-phases")) parents.push(join(milestones, name.name));
  return parents.flatMap((parent) => readdirSync(parent, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith(prefix)).map((e) => join(parent, e.name)));
};

const fail = (reasons) => {
  console.error(reasons.join("\n"));
  process.exit(1);
};

/** The one directory whose name starts with `prefix`. */
const findPhase = (root, prefix) => {
  const found = findPhases(root, prefix);
  const reasons = judgePick(prefix, found);
  if (reasons.length > 0) fail(reasons);
  return found[0];
};

/** Where a run is made: its working directory and its script. The modes of a phase in `TREES` run in its tree clone, and so does a
 * `--self-test` that `TREE_SELF_TESTS` names (it reads `packages/` of its working directory); the other `--self-test`s of a
 * repository-shaped copy run from that copy (where the script's directory is the one relative path its planted clone expects), and
 * every other run from the repository root. */
const placeOf = (row, root) => {
  const own = row.args.includes("--self-test");
  if (Object.hasOwn(TREES, row.copy) && (!own || (TREE_SELF_TESTS[row.copy] ?? []).includes(row.file))) return { cwd: join(OUT, TREES[row.copy]), script: join(OUT, TREES[row.copy], SUBDIRECTORY[row.copy], row.file) };
  return { cwd: REPOSITORY.includes(row.copy) && own ? join(OUT, row.copy) : root, script: join(OUT, row.copy, SUBDIRECTORY[row.copy] ?? "", row.file) };
};

/** A check script's text with its one branch pin set to `branch`, and the reasons it holds none or more than one. */
const pinBranch = (text, branch) => {
  const pins = text.split("\n").filter((l) => /^const BRANCH = "[^"]*";$/.test(l)).length;
  return { text: text.replace(/^const BRANCH = "[^"]*";$/m, `const BRANCH = "${branch}";`), reasons: pins === 1 ? [] : [`${pins} lines pin the branch, not one`] };
};

/** The files of `files` that `directory` does not hold: a copy that lacks one would make a run refuse or read nothing, and its row would record that as a judgement. */
const missingIn = (directory, files) => files.filter((f) => !existsSync(join(directory, f)));

/** The reasons a copy of an earlier phase is incomplete, one per missing file, naming the copy and the file. */
const judgeCopy = (name, missing) => missing.map((f) => `the ${name} copy lacks ${f}`);

/** The modes of the earlier checks that read the history of their own phase, or clone, or run `pnpm` or a build: none is run (see the header). */
const HISTORY_MODES = ["base", "scan-ids", "scan-forbidden", "trailers", "homes", "changesets", "admission-step", "port-facts", "commit", "unchanged", "scratch", "scratch-clean", "variant", "madge-probe", "seen-failing", "rows", "circular", "barrel", "surface", "close", "stray", "proof", "evidence"];

const selfTest = () => {
  // The runs each subject moves on its own, in the order RUNS lists them, the runs it moves only beside another subject, and the label
  // of each computed row.
  const PINNED = ["90-pinned-check.mjs", "90-pinned-check.mjs --all-applied", "91-pinned-check.mjs", "91-pinned-check.mjs --all-applied"];
  const RECORDS = ["93-check.mjs records", "94-check.mjs records", "96-check.mjs records", "97-check.mjs records --close"];
  const COMPUTED_LABELS = [...PINNED, "93-check.mjs records", "94-check.mjs records", "96-check.mjs rule", "96-check.mjs unchanged", "96-check.mjs records", "96-check.mjs changesets", "97-check.mjs unchanged", "97-check.mjs net-held", "97-check.mjs base-pins-held", "97-check.mjs shape", "97-check.mjs rule", "97-check.mjs records --close"];
  const MOVES_BY_SUBJECT = {
    workloads: PINNED.slice(2),
    pins: [...PINNED, "96-check.mjs rule", "96-check.mjs unchanged", "97-check.mjs unchanged", "97-check.mjs net-held", "97-check.mjs rule"],
    nameRows: PINNED,
    refactor: ["97-check.mjs unchanged"],
    fix: [...PINNED, "97-check.mjs unchanged", "97-check.mjs net-held"],
    keyed: [...PINNED, "96-check.mjs unchanged", "97-check.mjs unchanged", "97-check.mjs net-held", "97-check.mjs base-pins-held", "97-check.mjs shape"],
    changesets: ["96-check.mjs changesets"],
    decision: RECORDS,
    amendments: RECORDS,
    behaviours: RECORDS,
    upgrade: [],
  };
  /** The rows a subject moves only when another exists too: the keyed read's lines that rewrite the pins' counts, and its ADR-QD-109 note. */
  const JOINT_MOVES = { keyed: ["94-check.mjs records", "96-check.mjs rule", "96-check.mjs unchanged", "96-check.mjs records", "97-check.mjs unchanged", "97-check.mjs rule", "97-check.mjs records --close"] };
  /** Every row the optional keyed subject moves, alone or beside another. */
  const KEYED_LABELS = COMPUTED_LABELS.filter((l) => MOVES_BY_SUBJECT.keyed.includes(l) || JOINT_MOVES.keyed.includes(l));
  const AT_BASE_EXIT_ONE = ["85-check.mjs three-predicates", "86-pinned-check.mjs", "87-check.mjs prologue-shape", "87-pinned-check.mjs", "88-pinned-check.mjs", "89-pinned-check.mjs", ...PINNED, "92-check.mjs gatesfeed-body-held", "93-check.mjs records", "94-check.mjs records", "96-check.mjs rule", "96-check.mjs unchanged", "96-check.mjs records", "96-check.mjs changesets"];
  /** The reasons row the judge's cases are made on, and the number of reasons it holds. */
  const REASONS_ROW = "86-pinned-check.mjs";
  const REASONS_ROW_SIZE = 26;
  const RUN_COUNT = 139;
  const P97_EXPECTED = ["97-check.mjs", "97-mutation.mjs", "97-earlier-checks.mjs", "97-01-PLAN.md", "97-mutation-base.json", "97-ROWS.md", "97-RED-EVIDENCE.md"];
  const concrete = (line) => line.replaceAll("<n>", "12").replaceAll("<sha>", "0123456789").replaceAll("<date>", "2026-11-27").replaceAll("<text>", "some text of the line");
  const toRun = (row) => ({ label: row.label, status: row.exit, line: concrete(row.line ?? row.set?.[0] ?? ""), set: row.set?.map(concrete) });
  /** The ledger as it reads when exactly `have` are among the commit subjects since `phase_base`. */
  const at = (have) => resolve(LEDGER, have);
  /** One row as it reads when exactly `have` exist, resolved alone (the subset cases below ask it some thirty thousand times). */
  const rowAt = (label, have) => {
    const row = LEDGER.find((r) => r.label === label);
    return row.computed === undefined ? row : { label, ...COMPUTED[row.computed](have) };
  };
  const none = [];
  const every = USED_SUBJECTS;
  const ledger = at(none);
  const ok = ledger.map(toRun);
  const swap = (i, patch) => ok.map((r, j) => (j === i ? { ...r, ...patch } : r));
  const index = (label) => ledger.findIndex((r) => r.label === label);
  /** The runs a tree whose subjects are `printed` shows, judged by the ledger a tree whose subjects are `judged` expects. */
  const judgedAt = (printed, judged) => judgeLedger(at(printed).map(toRun), at(judged));
  /** The reasons naming `label`, so a case reads one row and not the whole table. */
  const about = (reasons, label) => reasons.filter((r) => r.startsWith(`${label}: `));
  const moved = (subject) => ledger.filter((_, i) => JSON.stringify(at([subject])[i]) !== JSON.stringify(ledger[i])).map((r) => r.label);
  const one = (row) => judgeLedger([toRun({ label: "x", ...row.run })], [{ label: "x", ...row.row }]);
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), "qd98-st-"));
  mkdirSync(join(tmp, ".planning/phases/QD-1-a"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-2-b"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-22-c"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/other/QD-3-d"), { recursive: true });
  const found = [findPhases(tmp, "QD-1-"), findPhases(tmp, "QD-2-"), findPhases(tmp, "QD-3-")].map((names) => names.map((n) => n.slice(tmp.length + 1)));
  const rooted = [judgeRoot(tmp), judgeRoot(join(tmp, ".planning"))];
  // The copies of a run: removed when it ends, with the scratch root when they were all it held, and not a sibling of them.
  const copies = join(tmp, "qd98", "earlier");
  mkdirSync(join(copies, "p89"), { recursive: true });
  removeCopies(copies);
  const aloneGone = !existsSync(copies) && !existsSync(join(tmp, "qd98"));
  mkdirSync(join(copies, "p89"), { recursive: true });
  mkdirSync(join(tmp, "qd98", "clone"), { recursive: true });
  removeCopies(copies);
  const siblingKept = !existsSync(copies) && existsSync(join(tmp, "qd98", "clone"));
  // A copy of Phases 95, 96 and 97 with every file, and each copy with one of them left out.
  const wholeOf = (name, files) => {
    const whole = join(tmp, `whole-${name}`);
    mkdirSync(whole);
    for (const f of files) writeFileSync(join(whole, f), "x");
    return [whole, files.map((f) => {
      const dir = join(tmp, `without-${name}-${f}`);
      cpSync(whole, dir, { recursive: true });
      rmSync(join(dir, f));
      return [f, judgeCopy(name, missingIn(dir, files))];
    })];
  };
  const [whole95, leftOut] = wholeOf("p95", P95_COPIED);
  const [whole96, leftOut96] = wholeOf("p96", P96_COPIED);
  const [whole97, leftOut97] = wholeOf("p97", P97_COPIED);
  const wholeMissing = missingIn(whole95, P95_COPIED);
  const wholeMissing96 = missingIn(whole96, P96_COPIED);
  const wholeMissing97 = missingIn(whole97, P97_COPIED);
  // The tree clone of a repository that holds a branch and a `node_modules`: on this phase's branch at the repository's HEAD, with the
  // earlier-wave branch made, the link made and kept out of the clone's status, and no copied file in it yet.
  const source = join(tmp, "source");
  mkdirSync(join(source, "node_modules"), { recursive: true });
  const gitIn = (cwd, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  gitIn(source, "init", "-q");
  writeFileSync(join(source, "a.txt"), "a");
  gitIn(source, "add", "a.txt");
  gitIn(source, "commit", "-q", "-m", "one");
  gitIn(source, "branch", "-f", EARLIER_BRANCH, "HEAD");
  const sourceHead = gitIn(source, "rev-parse", "HEAD");
  const tree = join(tmp, "tree");
  makeTree(source, tree);
  const treeFacts = { branch: gitIn(tree, "symbolic-ref", "--short", "HEAD"), head: gitIn(tree, "rev-parse", "HEAD"), earlier: gitIn(tree, "rev-parse", `refs/heads/${EARLIER_BRANCH}`), linked: existsSync(join(tree, "node_modules")), status: gitIn(tree, "status", "--short"), shared: existsSync(join(tree, ".git/objects/info/alternates")) };
  const bare = join(tmp, "bare");
  mkdirSync(join(bare, "node_modules"), { recursive: true });
  gitIn(bare, "init", "-q");
  writeFileSync(join(bare, "a.txt"), "a");
  gitIn(bare, "add", "a.txt");
  gitIn(bare, "commit", "-q", "-m", "one");
  makeTree(bare, join(tmp, "tree-without-earlier"));
  const withoutEarlier = gitIn(join(tmp, "tree-without-earlier"), "branch", "--list", EARLIER_BRANCH);
  rmSync(tmp, { recursive: true, force: true });
  const reasonsRow = index(REASONS_ROW);
  const plannedTable = "| Plan | Subject | Paths |\n| ---- | ------- | ----- |\n| 01 | `docs(98-01): record the mutation base` | `<D>98-mutation.mjs` |\n| 12 | `refactor(98-12): a b` | `x`, `y` |\n| 14 | `refactor(98-14): c d` (only when the verdict is `lands`) | `z` |\nsome text | `not a row`\n";
  const realTable = existsSync(join(HERE, "98-01-PLAN.md")) ? tableSubjects(readFileSync(join(HERE, "98-01-PLAN.md"), "utf8")) : undefined;
  const KEYS = Object.keys(SUBJECT);
  /** Every state the subjects can be in: each of them present or not. */
  const subsets = (list) => list.reduce((all, s) => [...all, ...all.map((have) => [...have, s])], [[]]);
  const SUBSETS = subsets(USED_SUBJECTS);
  const widened = (label, have, patch) => about(judgeLedger(at(have).map((r) => (r.label === label ? { ...toRun(r), set: patch(toRun(r).set ?? []), status: 1 } : toRun(r))), at(have)), label).length;
  const droppedOne = (set) => set.slice(1);
  const addedOne = (set) => [...set, "packages/core/test/Other.test.ts: differs from its base text at line 2"];
  const runsOf = (copy) => RUNS.filter((r) => r.copy === copy);
  const modesOf = (copy, file) => runsOf(copy).filter((r) => r.file === file && !r.args.includes("--self-test"));
  /** A planted history: the subjects a log holds, with one or another commit carrying a subject twice, or the optional one absent. */
  const withoutKeyed = USED_SUBJECTS.filter((s) => s !== SUBJECT.keyed);
  const REVIEW_KEYS = Object.keys(REVIEW_SUBJECT);
  /** The rows each review subject moves, in the order the ledger lists them. */
  const REVIEW_MOVES = {
    unionPin: ["96-check.mjs rule", "96-check.mjs unchanged", "97-check.mjs unchanged", "97-check.mjs rule"],
    agentsSection5: ["96-check.mjs rule", "96-check.mjs unchanged", "97-check.mjs unchanged", "97-check.mjs rule"],
    readLeafComments: ["97-check.mjs unchanged"],
    effectFn: ["94-check.mjs records", "96-check.mjs records", "97-check.mjs records --close"],
  };
  const REVIEWED_LABELS = COMPUTED_LABELS.filter((l) => Object.values(REVIEW_MOVES).some((ls) => ls.includes(l)));
  const reviewed = [...every, ...REVIEW_SUBJECTS];
  const cases = [
    // The judge: fixed rows and reasons rows.
    ["a matching set of runs passes", judgeLedger(ok, ledger).length === 0],
    ["a matching exit with another line fails, naming both lines", judgeLedger(swap(0, { line: "changed" }), ledger).join() === `${ledger[0].label}: expected the line "${ledger[0].line}", got "changed"`],
    ["a matching line with another exit fails, naming the run and both statuses", judgeLedger(swap(0, { status: 1 }), ledger).join() === `${ledger[0].label}: expected exit 0, got exit 1: ${ledger[0].line}`],
    ["an exit that was 1 now 0 fails", judgeLedger(swap(reasonsRow, { status: 0 }), ledger).length === 1],
    ["a changed self-test count fails", judgeLedger(swap(ok.length - 1, { line: "self-test: 1 passed" }), ledger).length === 1],
    ["a missing run fails, naming it", judgeLedger(ok.slice(1), ledger).join() === `missing run: ${ledger[0].label}`],
    ["a run no row names fails", judgeLedger([...ok, { label: "extra", status: 0, line: "x" }], ledger).join() === "unexpected run: extra"],
    ["no run at all fails, and so does no row at all", judgeLedger([], ledger).includes("no run to judge") && judgeLedger([], ledger).length === ledger.length + 1 && judgeLedger(ok, []).includes("no ledger row to judge by") && judgeLedger(ok, []).length === ok.length + 1 && judgeLedger([], []).join() === "no run to judge,no ledger row to judge by"],
    ["a run with no row and a row with no run are each one finding", judgeLedger([...ok.slice(1), { label: "extra", status: 0, line: "x" }], ledger).join() === `missing run: ${ledger[0].label},unexpected run: extra`],
    ["the reasons row passes its measured set, in any order", judgeLedger(swap(reasonsRow, { set: [...ledger[reasonsRow].set].reverse() }), ledger).length === 0 && ledger[reasonsRow].set.length === REASONS_ROW_SIZE],
    ["the reasons row fails when one reason is added, naming it", judgeLedger(swap(reasonsRow, { set: [...ledger[reasonsRow].set, "extra.ts is reported as M against its base, not unchanged"] }), ledger).join() === `${REASONS_ROW}: unexpected reason "extra.ts is reported as M against its base, not unchanged"`],
    ["the reasons row fails when one reason is dropped, naming it", judgeLedger(swap(reasonsRow, { set: ledger[reasonsRow].set.slice(1) }), ledger).join() === `${REASONS_ROW}: missing reason "${ledger[reasonsRow].set[0]}"`],
    ["the reasons row fails when a reason is reworded, in both directions", judgeLedger(swap(reasonsRow, { set: [...ledger[reasonsRow].set.slice(1), "other"] }), ledger).length === 2],
    ["the reasons row fails when the run exits 0", judgeLedger(swap(reasonsRow, { status: 0 }), ledger).length === 1],
    // A reason states its line number as `<n>`, a commit hash as `<sha>`, a date as `<date>` and the tail of a printed line as `<text>`.
    ["a reason with <n> matches any run of digits", [["a.ts: differs at line <n>", "a.ts: differs at line 1"], ["a.ts: differs at line <n>", "a.ts: differs at line 1234"]].every(([want, got]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === 0)],
    ["a reason with <n> does not match a word, an empty number, or another path, in both directions", [["a.ts: differs at line x", "a.ts: differs at line <n>"], ["a.ts: differs at line ", "a.ts: differs at line <n>"], ["b.ts: differs at line 3", "a.ts: differs at line <n>"]].every(([got, want]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === 2)],
    ["a reason with <sha> matches ten lowercase hex digits and nothing else, in both directions", [["a.ts: by <sha> \"s\"", "a.ts: by 0123456789 \"s\"", 0], ["a.ts: by <sha> \"s\"", "a.ts: by 012345678 \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by 01234567890 \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by 0123456789A \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by ghijklmnop \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by 0123456789 \"t\"", 2]].every(([want, got, n]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === n)],
    ["a reason with <date> matches a date of ten characters and nothing else, in both directions", [["n (<date>).", "n (2026-11-27).", 0], ["n (<date>).", "n (2026-1-27).", 2], ["n (<date>).", "n (yesterday).", 2], ["n (<date>).", "n (2026-11-27 ).", 2], ["n (<date>).", "m (2026-11-27).", 2]].every(([want, got, n]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === n)],
    ["a reason with <text> ends in any text, empty included, and its text before it is matched whole, in both directions", [["a.ts:1: <text>", "a.ts:1: the line", 0], ["a.ts:1: <text>", "a.ts:1: ", 0], ["a.ts:1: <text>", "b.ts:1: the line", 2], ["a.ts:1: <text>", "a.ts:2: the line", 2]].every(([want, got, n]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === n)],
    ["a reason is matched whole, so a longer line does not pass", one({ row: { exit: 1, reasons: true, set: ["a.ts: differs at line <n>"] }, run: { exit: 1, reasons: true, set: ["a.ts: differs at line 3 and more"] } }).length === 2],
    ["a reason holding regular expression characters is matched as text", one({ row: { exit: 1, reasons: true, set: ["a (b) [c] line <n>"] }, run: { exit: 1, reasons: true, set: ["a (b) [c] line 4"] } }).length === 0 && one({ row: { exit: 1, reasons: true, set: ["a (b) [c] line <n>"] }, run: { exit: 1, reasons: true, set: ["a b c line 4"] } }).length === 2],
    ["a row holding one reason twice is a count: the run printing it once, or three times, fails, and twice passes", one({ row: { exit: 1, reasons: true, set: ["r <n>", "r <n>"] }, run: { exit: 1, reasons: true, set: ["r 1", "r 2"] } }).length === 0 && one({ row: { exit: 1, reasons: true, set: ["r <n>", "r <n>"] }, run: { exit: 1, reasons: true, set: ["r 1"] } }).join() === "x: expected 2 reasons, got 1" && one({ row: { exit: 1, reasons: true, set: ["r <n>", "r <n>"] }, run: { exit: 1, reasons: true, set: ["r 1", "r 2", "r 3"] } }).join() === "x: expected 2 reasons, got 3"],
    // What a run prints.
    ["a run that exits 0 is judged by its last stdout line", lineOf(0, "a\nb\n\n", "ignored") === "b"],
    ["a run that fails is judged by its first plain stderr line", lineOf(1, "out", "\nnode:internal/x:1\n  throw err;\n  ^\n\nError: gone\n  at y\n") === "Error: gone"],
    ["a failing run with only Node's header and an indented stack has no line", lineOf(1, "", "node:internal/x:1\n  throw err;\n") === ""],
    ["a reason set is every plain stderr line", reasonsOf("a\n\n  at b\nnode:x\nc\n").join() === "a,c"],
    // Where the earlier phases are.
    ["one matching directory passes, none or two fail", judgePick("QD-1-", ["a"]).length === 0 && judgePick("QD-1-", []).length === 1 && judgePick("QD-1-", ["a", "b"]).length === 1],
    ["a directory under .planning/phases resolves", found[0].join() === ".planning/phases/QD-1-a"],
    ["a directory under .planning/milestones/*-phases resolves, and a longer number does not match", found[1].join() === ".planning/milestones/v9-phases/QD-2-b"],
    ["a directory under a milestone folder that does not end in -phases is not found", found[2].length === 0],
    ["a root that holds .planning/phases is accepted and one that holds none is refused, naming it", rooted[0].length === 0 && rooted[1].length === 1 && rooted[1][0].endsWith("holds no .planning/phases: run this from the repository root")],
    ["the modes of Phases 96 and 97 run in their tree clones with their scripts there, 97-check.mjs's self-test in Phase 97's tree, the other self-tests of a repository-shaped copy from that copy, and every other run from the root", ["p96", "p97"].every((c) => runsOf(c).filter((r) => !r.args.includes("--self-test")).every((r) => placeOf(r, "/r").cwd === join(OUT, TREES[c]) && placeOf(r, "/r").script === join(OUT, TREES[c], SUBDIRECTORY[c], r.file))) && placeOf({ copy: "p97", file: "97-check.mjs", args: ["--self-test"] }, "/r").cwd === join(OUT, "tree97") && ["97-mutation.mjs", "97-earlier-checks.mjs"].every((f) => placeOf({ copy: "p97", file: f, args: ["--self-test"] }, "/r").cwd === join(OUT, "p97")) && placeOf({ copy: "p96", file: "96-check.mjs", args: ["--self-test"] }, "/r").cwd === join(OUT, "p96") && ["p90", "p91", "p92", "p93", "p94", "p95", "p96"].every((c) => placeOf({ copy: c, file: "x.mjs", args: ["--self-test"] }, "/r").cwd === join(OUT, c) && placeOf({ copy: c, file: "x.mjs", args: ["--self-test"] }, "/r").script === join(OUT, c, SUBDIRECTORY[c], "x.mjs")) && ["p90", "p91", "p92", "p93", "p94", "p95"].every((c) => placeOf({ copy: c, file: "x.mjs", args: ["base"] }, "/r").cwd === "/r") && placeOf({ copy: "p89", file: "x.mjs", args: ["--self-test"] }, "/r").cwd === "/r" && placeOf({ copy: "p89", file: "x.mjs", args: ["--self-test"] }, "/r").script === join(OUT, "p89", "x.mjs")],
    // The branch pin of a copy.
    ["a script with one branch pin has it rewritten, and nothing else", pinBranch('a\nconst BRANCH = "arch-wave-16";\nb "arch-wave-16"\n', "x").text === 'a\nconst BRANCH = "x";\nb "arch-wave-16"\n' && pinBranch('const BRANCH = "arch-wave-16";\n', "x").reasons.length === 0],
    ["a script with no branch pin, or two, is refused, naming the count", pinBranch("a\n", "x").reasons.join() === "0 lines pin the branch, not one" && pinBranch('const BRANCH = "a";\nconst BRANCH = "b";\n', "x").reasons.join() === "2 lines pin the branch, not one"],
    ["only the check scripts of Phase 90 and 91 are rewritten, and the branch is this phase's", Object.keys(BRANCH_PIN).join() === "p90,p91" && Object.values(BRANCH_PIN).join() === "90-check.mjs,91-check.mjs" && BRANCH === "arch-wave-17"],
    ["a copy that holds every file is complete, and the one that lacks one is refused before any run, naming that copy and that file", wholeMissing.length === 0 && judgeCopy("p95", wholeMissing).length === 0 && leftOut.length === 5 && leftOut.every(([f, reasons]) => reasons.join() === `the p95 copy lacks ${f}`) && judgeCopy("p95", ["a", "b"]).join() === "the p95 copy lacks a,the p95 copy lacks b"],
    ["a copy of Phase 96 or Phase 97 that lacks one of its files is refused before any run, naming that copy and that file, and the whole one is complete", wholeMissing96.length === 0 && leftOut96.length === 8 && leftOut96.every(([f, reasons]) => reasons.join() === `the p96 copy lacks ${f}`) && wholeMissing97.length === 0 && leftOut97.length === P97_COPIED.length && leftOut97.every(([f, reasons]) => reasons.join() === `the p97 copy lacks ${f}`)],
    ["Phase 97's copy is a repository of its own that keeps its QD-97- prefix, holds the files its scripts and kept modes read, needs no library module because no run of its check is made from it, is not rewritten, and runs its modes and its check's self-test in its own tree", REPOSITORY.includes("p97") && SUBDIRECTORY.p97 === ".planning/phases/QD-97-earlier" && PHASE_PREFIX.p97 === "QD-97-" && P97_COPIED.join() === P97_EXPECTED.join() && LIBRARY.p97.length === 0 && DIRECTORIES.p97.length === 0 && !Object.hasOwn(BRANCH_PIN, "p97") && JSON.stringify(TREES) === JSON.stringify({ p96: "tree96", p97: "tree97" }) && JSON.stringify(TREE_SELF_TESTS) === JSON.stringify({ p97: ["97-check.mjs"] })],
    ["the tree clone is on this phase's branch at the source's HEAD, with the earlier-wave branch where the source has it, the source's node_modules linked and out of its status, and its objects shared; a source with no such branch gets none", treeFacts.branch === BRANCH && treeFacts.head === sourceHead && treeFacts.earlier === sourceHead && treeFacts.linked && treeFacts.status === "" && treeFacts.shared && withoutEarlier === ""],
    // The copies of a run.
    ["the copies are made under the phase's scratch root, and removed with it when they were all it held, but never a sibling", OUT.endsWith(join("qd98", "earlier")) && aloneGone && siblingKept],
    // The subjects.
    ["the table of a plan names its subjects, one per row, optional rows included, and no other text", tableSubjects(plannedTable).join("|") === "docs(98-01): record the mutation base|refactor(98-12): a b|refactor(98-14): c d"],
    ["a subject in the table passes, and one that is not names itself", judgeSubjects(["docs(98-01): record the mutation base"], tableSubjects(plannedTable), []).length === 0 && judgeSubjects(["docs(98-01): record the mutation base."], tableSubjects(plannedTable), []).join() === "the subject is not in the table of 98-01-PLAN.md: docs(98-01): record the mutation base."],
    ["a row keyed on a subject missing from a planted table is refused, naming the subject", judgeSubjects(["refactor(98-12): a b", "fix(98-12)!: e f"], tableSubjects(plannedTable), []).join() === "the subject is not in the table of 98-01-PLAN.md: fix(98-12)!: e f" && judgeSubjects(USED_SUBJECTS, tableSubjects(plannedTable), []).length === USED_SUBJECTS.length],
    ["a subject that differs from the table's by one byte, in either direction, is not in the table", ["refactor(98-12): a  b", "refactor(98-12): a", "Refactor(98-12): a b", "refactor(98-12): a b ", "refactor(98-12)!: a b"].every((s) => judgeSubjects([s], tableSubjects(plannedTable), []).join() === `the subject is not in the table of 98-01-PLAN.md: ${s}`)],
    ["an empty table fails", judgeSubjects([], [], []).join() === "the subject table of 98-01-PLAN.md holds no row"],
    ["a subject that two planted commits carry is refused, naming the count, and one that one commit or none carries passes", judgeSubjects(["refactor(98-12): a b"], tableSubjects(plannedTable), ["refactor(98-12): a b", "x", "refactor(98-12): a b"]).join() === "2 commits carry the subject: refactor(98-12): a b" && judgeSubjects(["refactor(98-12): a b"], tableSubjects(plannedTable), ["refactor(98-12): a b"]).length === 0 && judgeSubjects(["refactor(98-12): a b"], tableSubjects(plannedTable), ["x"]).length === 0],
    ["the optional keyed subject absent from a planted history is not a refusal and reads as not yet existing: every row is as it reads with that subject left out", judgeSubjects(["refactor(98-14): c d"], tableSubjects(plannedTable), ["docs(98-01): record the mutation base"]).length === 0 && JSON.stringify(at(withoutKeyed)) === JSON.stringify(at(withoutKeyed.filter((s) => s !== SUBJECT.keyed))) && KEYED_LABELS.every((l) => JSON.stringify(rowAt(l, withoutKeyed)) !== JSON.stringify(rowAt(l, every)))],
    ["every subject is a plan commit of this phase, written once, and the ledger names no other", USED_SUBJECTS.every((s) => /^[a-z]+[(]98-[0-9]{2}[)]!?: /.test(s)) && new Set(USED_SUBJECTS).size === USED_SUBJECTS.length && USED_SUBJECTS.length === 11 && KEYS.join() === "workloads,pins,nameRows,refactor,fix,keyed,changesets,decision,amendments,behaviours,upgrade"],
    ["the subjects are the exact strings of the commit subject table", SUBJECT.workloads === "test(98-07): add the custom, acted, attribute-hit and translator bench workloads" && SUBJECT.pins === "test(98-08): pin each port read's call types" && SUBJECT.nameRows === "test(98-08): pin what a scoped read and its judgement do with the leaf's name" && SUBJECT.refactor === "refactor(98-12): state the missing-resource name once on each scoped port's description" && SUBJECT.fix === "fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds" && SUBJECT.keyed === "refactor(98-14): read every port leaf through one table keyed by its tag" && SUBJECT.changesets === "chore(98-15): add the breaking core and http changesets" && SUBJECT.decision === "docs(98-16): record the keyed-read decision" && SUBJECT.amendments === "docs(98-16): note the decisions the phase amends" && SUBJECT.behaviours === "docs(98-16): state the missing-resource name and its totality" && SUBJECT.upgrade === "docs(98-17): add the 0.13 upgrade-guide entry"],
    ["every subject is a row of the subject table of the plan beside this script, which holds 37 rows, the optional ones included", realTable === undefined || (realTable.length === 37 && judgeSubjects(USED_SUBJECTS, realTable, []).length === 0)],
    ["the records, base, proof, bench, closes, review rows and this script's own commits are keyed on no subject: they move no run, or what they move is unknown until they exist", !USED_SUBJECTS.some((s) => /^[a-z]+[(]98-(?:0[1-6]|09|10|11|13|18|19)[)]/.test(s)) && !Object.hasOwn(SUBJECT, "correction") && !Object.hasOwn(SUBJECT, "reconcile")],
    // The shape of the ledger.
    ["every run names a copy the script makes", RUNS.every((r) => Object.hasOwn(COPIED, r.copy) && COPIED[r.copy].includes(r.file))],
    ["every run has one row and every row one run, under the same label, in the same order", RUNS.length === LEDGER.length && RUNS.every((r, i) => r.label === LEDGER[i].label) && new Set(RUNS.map((r) => r.label)).size === RUNS.length],
    [`the runs number ${RUN_COUNT}: Phases 85 to 96 run the 121 runs Phase 97 ported, and Phase 97 its eight tree-reading modes, one evidence run per plan of its close and its three self-tests`, RUNS.length === RUN_COUNT && RUNS.filter((r) => r.copy !== "p97").length === 121 && runsOf("p97").length === 8 + EVIDENCE_97.length + 3],
    ["Phase 97 runs base, unchanged, net-held, base-pins-held, rows --close, shape, rule and records --close, an evidence run for each of the seven plans of its close, labelled by the plan, and its three self-tests", modesOf("p97", "97-check.mjs").map((r) => r.args.join(" ")).slice(0, 8).join() === "base,unchanged,net-held,base-pins-held,rows --close,shape,rule,records --close" && EVIDENCE_97.map(([plan]) => plan).join() === "05,06,08,10,11,13,17" && EVIDENCE_97.every(([plan, tokens]) => RUNS.some((r) => r.copy === "p97" && r.label === `97-check.mjs evidence --plan ${plan}` && r.args.join(" ") === `evidence --plan ${plan} ${tokens.join(" ")}`)) && runsOf("p97").filter((r) => r.args.includes("--self-test")).map((r) => r.file).join() === "97-check.mjs,97-mutation.mjs,97-earlier-checks.mjs"],
    ["Phase 97 runs none of the modes that judge its own commits by its rules or run pnpm, a build or a clone", runsOf("p97").every((r) => !["commit", "trailers", "stray", "scan-ids", "scan-forbidden", "circular", "barrel", "close", "scratch", "scratch-clean", "variant", "seen-failing", "proof", "changesets", "quotes", "stryker"].includes(r.args[0]))],
    ["Phase 96 still runs its thirteen modes, its seven evidence runs and its three self-tests", modesOf("p96", "96-check.mjs").map((r) => r.args.join(" ")).slice(0, 13).join() === "base,shape,comments,rule,unchanged,records,proof,rows,net-held,base-pins-held,literals,stryker,changesets" && runsOf("p96").length === 23],
    ["Phase 90's routing claims stay rows: its scoped-route derived and route, its pinned check plain and with --all-applied", ["90-check.mjs scoped-route derived", "90-check.mjs scoped-route route", "90-pinned-check.mjs", "90-pinned-check.mjs --all-applied"].every((l) => LEDGER.some((r) => r.label === l))],
    ["the copies are the thirteen earlier phases', Phases 90 to 97 are repositories of their own", Object.keys(COPIED).join() === "p85,p86,p87,p88,p89,p90,p91,p92,p93,p94,p95,p96,p97" && REPOSITORY.join() === "p90,p91,p92,p93,p94,p95,p96,p97"],
    ["no history mode is run by Phases 85 to 95: no run is a base, a scan, a trailer, a clone or a close, but the two plain closes of 85 and 86", RUNS.filter((r) => r.copy !== "p96" && r.copy !== "p97").every((r) => !HISTORY_MODES.some((m) => r.args.includes(m))) && RUNS.filter((r) => r.copy !== "p97" && r.args.includes("--close")).map((r) => r.label).join() === "85-check.mjs records --close,86-check.mjs records --close"],
    ["every row states its judge once: a line, a reason set or a computation", LEDGER.every((r) => [r.line, r.reasons === true ? r.set : undefined, r.computed].filter((x) => x !== undefined).length === 1)],
    ["every computed row names a computation the script has, and every computation is named", LEDGER.filter((r) => r.computed !== undefined).every((r) => Object.hasOwn(COMPUTED, r.computed)) && Object.keys(COMPUTED).every((name) => LEDGER.some((r) => r.computed === name))],
    [`the computed rows are the ${COMPUTED_LABELS.length} this phase moves`, LEDGER.filter((r) => r.computed !== undefined).map((r) => r.label).join() === COMPUTED_LABELS.join()],
    [`every label is unique, and with no subject the rows at exit 1 are the ${AT_BASE_EXIT_ONE.length} measured at the base`, new Set(LEDGER.map((r) => r.label)).size === LEDGER.length && ledger.filter((r) => r.exit === 1).map((r) => r.label).join() === AT_BASE_EXIT_ONE.join()],
    ["the rows read in the order RUNS lists in every state, so two runs on one tree print the same text", [none, [SUBJECT.refactor], [SUBJECT.decision, SUBJECT.behaviours], every].every((have) => at(have).map((r) => r.label).join() === RUNS.map((r) => r.label).join())],
    // What each subject moves.
    ["each subject moves exactly the rows it is named for, and no other", KEYS.every((key) => moved(SUBJECT[key]).join("|") === MOVES_BY_SUBJECT[key].join("|")) && Object.keys(MOVES_BY_SUBJECT).join() === KEYS.join()],
    ["a subject moves only the rows it is named for, whichever of the others exist: each row is the one its own subjects make it", COMPUTED_LABELS.every((l) => SUBSETS.every((have) => JSON.stringify(rowAt(l, have)) === JSON.stringify(rowAt(l, have.filter((s) => KEYS.some((k) => SUBJECT[k] === s && (MOVES_BY_SUBJECT[k].includes(l) || (JOINT_MOVES[k] ?? []).includes(l))))))))],
    ["a change takes off the first line equal to each line it drops, leaves a line it does not hold alone, and puts its added lines on; a run left with no line prints the passing line of the base; a change of two subjects needs both", JSON.stringify(rowAfter(["a", "b", "a"], "", [change("s", ["a"], ["c"])], ["s"]).set) === JSON.stringify(["b", "a", "c"]) && JSON.stringify(rowAfter(["a"], "", [change("s", ["z"], [])], ["s"]).set) === JSON.stringify(["a"]) && JSON.stringify(rowAfter(["a"], "", [change("s", [], ["c"])], []).set) === JSON.stringify(["a"]) && JSON.stringify(rowAfter([], "p", [], [])) === JSON.stringify({ exit: 0, line: "p" }) && rowAfter([], "p", [change("s", [], ["x"])], ["s"]).exit === 1 && JSON.stringify(rowAfter(["a"], "", [change("s", ["a"], [])], ["s"])) === JSON.stringify({ exit: 0, line: "" }) && JSON.stringify(rowAfter([], "p", [change(["s", "t"], [], ["x"])], ["s"])) === JSON.stringify({ exit: 0, line: "p" }) && rowAfter([], "p", [change(["s", "t"], [], ["x"])], ["s", "t"]).set.join() === "x"],
    ["a computed row reads its base before its subject exists and its moved lines after, and judged the other way it fails in both directions", COMPUTED_LABELS.every((l) => { const key = KEYS.find((k) => MOVES_BY_SUBJECT[k].includes(l)); const after = [SUBJECT[key]]; return JSON.stringify(rowAt(l, none)) === JSON.stringify(ledger[index(l)]) && JSON.stringify(rowAt(l, after)) !== JSON.stringify(rowAt(l, none)) && about(judgedAt(none, after), l).length > 0 && about(judgedAt(after, none), l).length > 0 && about(judgedAt(after, after), l).length === 0; })],
    ["a computed row is not widened: an unexpected line fails whichever way, and a dropped line fails", COMPUTED_LABELS.every((l) => widened(l, every, addedOne) === 1 && (rowAt(l, every).set ?? []).length > 0 && widened(l, every, droppedOne) === 1)],
    ["every fixed row is fixed: with every subject each row that is no computed row is as it is with none", ledger.every((r, i) => COMPUTED_LABELS.includes(r.label) || JSON.stringify(at(every)[i]) === JSON.stringify(r))],
    // What the review fixes move, on top of every plan subject.
    ["the review subjects are review fixes of this phase, each written once and none a row of the table", REVIEW_SUBJECTS.every((s) => s.startsWith("fix(98): ")) && new Set(REVIEW_SUBJECTS).size === REVIEW_SUBJECTS.length && Object.keys(REVIEW_SUBJECT).join() === "unionPin,agentsSection5,readLeafComments,effectFn" && (realTable === undefined || judgeReviewSubjects(REVIEW_SUBJECTS, realTable, []).length === 0) && !REVIEW_SUBJECTS.some((s) => USED_SUBJECTS.includes(s))],
    ["a review subject that is no fix(98) subject, is a table row, or that two commits carry is refused, naming it, and one or no commit carrying it passes", judgeReviewSubjects(["docs(98-01): record the mutation base"], tableSubjects(plannedTable), []).join() === "the review subject is no review fix of this phase: docs(98-01): record the mutation base,the review subject is a row of the table of 98-01-PLAN.md: docs(98-01): record the mutation base" && judgeReviewSubjects(["fix(98): a"], [], ["fix(98): a", "fix(98): a"]).join() === "2 commits carry the subject: fix(98): a" && judgeReviewSubjects(["fix(98): a"], [], ["fix(98): a"]).length === 0 && judgeReviewSubjects(["fix(98): a"], [], []).length === 0],
    ["each review subject moves exactly the rows it is named for, on top of every plan subject and the review subjects before it", REVIEW_KEYS.every((key, i) => { const before = [...every, ...REVIEW_KEYS.slice(0, i).map((k) => REVIEW_SUBJECT[k])]; return ledger.filter((_, j) => JSON.stringify(at([...before, REVIEW_SUBJECT[key]])[j]) !== JSON.stringify(at(before)[j])).map((r) => r.label).join("|") === REVIEW_MOVES[key].join("|"); })],
    ["a review fix's move needs the plan subjects its lines rest on: with no plan subject the review subjects move only the rows they move alone", JSON.stringify(at(REVIEW_SUBJECTS).map((r, j) => JSON.stringify(r) === JSON.stringify(ledger[j]) ? "" : r.label).filter((l) => l !== "")) === JSON.stringify(COMPUTED_LABELS.filter((l) => [...REVIEW_MOVES.readLeafComments, ...REVIEW_MOVES.effectFn].includes(l)))],
    ["a review-moved row reads the plan row before its review fixes exist and the moved row after, and judged the other way it fails in both directions", REVIEWED_LABELS.every((l) => JSON.stringify(rowAt(l, reviewed)) !== JSON.stringify(rowAt(l, every)) && about(judgedAt(every, reviewed), l).length > 0 && about(judgedAt(reviewed, every), l).length > 0 && about(judgedAt(reviewed, reviewed), l).length === 0)],
    ["a review-moved row is not widened: an unexpected line fails, and a dropped line fails", REVIEWED_LABELS.every((l) => widened(l, reviewed, addedOne) === 1 && widened(l, reviewed, droppedOne) === 1)],
    ["the review fixes' AGENTS.md counts are the measured ones: 11 then 15 added and 10 lost against Phase 96's base, 10 then 14 added and 10 lost against Phase 97's", [["96-check.mjs rule", "AGENTS.md adds 15 lines against phase_base, not the one sentence of section 13", "AGENTS.md loses 10 line(s) against phase_base: the rule's commit adds one sentence"], ["96-check.mjs unchanged", "AGENTS.md adds 15 lines against phase_base, not 1", "AGENTS.md loses 10 line(s) against phase_base: the rule's commit only adds"], ["97-check.mjs rule", "AGENTS.md adds 14 lines against phase_base, not the one sentence of section 9", "AGENTS.md loses 10 line(s) against phase_base: the rule's commit adds one sentence"], ["97-check.mjs unchanged", "AGENTS.md adds 14 lines against phase_base, not 1", "AGENTS.md loses 10 line(s) against phase_base: the rule's commit only adds"]].every(([l, adds, loses]) => rowAt(l, reviewed).set.includes(adds) && rowAt(l, reviewed).set.includes(loses) && !rowAt(l, reviewed).set.some((x) => x.startsWith("AGENTS.md") && x !== adds && x !== loses)) && rowAt("96-check.mjs rule", [...every, REVIEW_SUBJECT.unionPin]).set.includes("AGENTS.md adds 11 lines against phase_base, not the one sentence of section 13")],
  ];
  const failed = cases.filter(([, passed]) => !passed).map(([name]) => name);
  if (failed.length > 0) fail([`self-test failed: ${failed.join("; ")}`]);
  console.log(`self-test: ${cases.length} passed`);
};

/** Copies `files` of the phase directory `from` into `to`, and the reasons a file is missing from the result. */
const copyFiles = (name, from, to, files) => {
  mkdirSync(to, { recursive: true });
  for (const file of files) if (existsSync(join(from, file))) copyFileSync(join(from, file), join(to, file));
  return judgeCopy(name, missingIn(to, files));
};

/**
 * A `git clone --shared` of `root` in `dir`, on the branch this phase works on at `root`'s HEAD, with the local earlier-wave branch
 * made when `root` has it (a clone copies only remote-tracking refs), the repository's `node_modules` linked at the root and kept out
 * of the clone's status. The modes of Phases 96 and 97 judge such a tree: they cannot run from a copy outside the repository (see
 * the header).
 */
const makeTree = (root, dir) => {
  const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dirname(dir), { recursive: true });
  execFileSync("git", ["clone", "--shared", "--quiet", root, dir], { stdio: "ignore" });
  git(dir, "checkout", "-q", "-B", BRANCH, git(root, "rev-parse", "HEAD"));
  if (existsSync(join(root, ".git"))) {
    try {
      git(dir, "branch", "-f", EARLIER_BRANCH, git(root, "rev-parse", `refs/heads/${EARLIER_BRANCH}`));
    } catch {
      // the repository has no such local branch: the `base` of Phases 96 and 97 says so, and its row records it
    }
  }
  if (existsSync(join(root, "node_modules"))) symlinkSync(join(root, "node_modules"), join(dir, "node_modules"));
  appendFileSync(join(dir, ".git/info/exclude"), "node_modules\npackages/*/node_modules\n");
};

/** Copies what each earlier phase's scripts read into `OUT`, and lays out the repository-shaped copies of Phases 90 to 97 and the trees of 96 and 97. */
const makeCopies = (root) => {
  // A refusal ends the process before the copies are all made, so the exit handler is what removes them then.
  process.on("exit", () => removeCopies());
  for (const [name, files] of Object.entries(COPIED)) {
    const from = findPhase(root, PHASE_PREFIX[name]);
    rmSync(join(OUT, name), { recursive: true, force: true });
    const to = join(OUT, name, SUBDIRECTORY[name] ?? "");
    const incomplete = copyFiles(name, from, to, files);
    if (incomplete.length > 0) fail(incomplete);
    if (BRANCH_PIN[name] !== undefined) {
      const path = join(to, BRANCH_PIN[name]);
      const pinned = pinBranch(readFileSync(path, "utf8"), BRANCH);
      if (pinned.reasons.length > 0) fail(pinned.reasons.map((r) => `${BRANCH_PIN[name]}: ${r}`));
      writeFileSync(path, pinned.text);
    }
    if (REPOSITORY.includes(name)) {
      for (const directory of DIRECTORIES[name]) cpSync(join(from, directory), join(to, directory), { recursive: true });
      for (const file of LIBRARY[name]) {
        mkdirSync(join(OUT, name, dirname(file)), { recursive: true });
        copyFileSync(join(root, file), join(OUT, name, file));
      }
      symlinkSync(join(root, "node_modules"), join(OUT, name, "node_modules"));
      execFileSync("git", ["init", "-q"], { cwd: join(OUT, name), stdio: "ignore" });
    }
    if (Object.hasOwn(TREES, name)) {
      makeTree(root, join(OUT, TREES[name]));
      const treeIncomplete = copyFiles(name, from, join(OUT, TREES[name], SUBDIRECTORY[name]), files);
      if (treeIncomplete.length > 0) fail(treeIncomplete);
    }
  }
};

/** Removes the copies, and the scratch root when they were all it held, so a run leaves nothing for `98-check.mjs scratch-clean --check` to find. */
const removeCopies = (out = OUT) => {
  rmSync(out, { recursive: true, force: true });
  try {
    rmdirSync(dirname(out));
  } catch {
    // the root holds something else, or is already gone
  }
};

/** The runs, each from its copy: the repository root is the working directory, except for the `--self-test`s of Phases 90 to 97 and the modes of Phases 96 and 97. */
const runAll = (root, echo) => {
  const runs = [];
  for (const row of RUNS) {
    const place = placeOf(row, root);
    const r = spawnSync("node", [place.script, ...row.args], { cwd: place.cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const result = { label: row.label, status: r.status, line: lineOf(r.status, r.stdout, r.stderr), set: reasonsOf(r.stderr) };
    echo(result);
    runs.push(result);
  }
  return runs;
};

const measure = () => {
  const root = realpathSync(process.cwd());
  const rootReasons = judgeRoot(root);
  if (rootReasons.length > 0) fail(rootReasons);
  makeCopies(root);
  runAll(root, (r) => {
    const body = r.status === 0 ? `exit: 0, line: ${JSON.stringify(r.line)}` : `exit: ${r.status}, reasons: true, set: ${JSON.stringify(r.set)}`;
    console.log(`  { label: ${JSON.stringify(r.label)}, ${body} },`);
  });
  removeCopies();
};

const run = () => {
  const root = realpathSync(process.cwd());
  const rootReasons = judgeRoot(root);
  if (rootReasons.length > 0) fail(rootReasons);
  const table = tableSubjects(readFileSync(join(HERE, "98-01-PLAN.md"), "utf8"));
  const given = process.argv.indexOf("--base");
  const base = given >= 0 ? process.argv[given + 1] : JSON.parse(readFileSync(join(HERE, "98-mutation-base.json"), "utf8")).phase_base;
  const subjects = execFileSync("git", ["log", "--format=%s", `${base}..HEAD`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((s) => s !== "");
  const early = [...judgeSubjects(USED_SUBJECTS, table, subjects), ...judgeReviewSubjects(REVIEW_SUBJECTS, table, subjects)];
  if (early.length > 0) fail(early);
  makeCopies(root);
  const runs = runAll(root, (r) => console.log(`${r.label}: exit ${r.status}: ${r.line}`));
  removeCopies();
  const reasons = judgeLedger(runs, resolve(LEDGER, subjects));
  if (reasons.length > 0) fail(reasons);
  console.log(`earlier-checks: ${runs.length} runs, all match their rows`);
};

if (!basename(HERE).startsWith("QD-98-")) fail([`${SELF} is not in a QD-98- directory`]);
if (process.argv.includes("--self-test")) selfTest();
else if (process.argv.includes("--measure")) measure();
else run();
