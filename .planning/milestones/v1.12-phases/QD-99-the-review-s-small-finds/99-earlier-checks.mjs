// Re-runs the tree-judging modes and the `--self-test` of Phase 85's to Phase 98's checks from scratch copies (or, for Phases 96 to
// 98, scratch clones) and compares each run with a ledger measured on a clone of the repository at this phase's `phase_base`, with
// the moves this phase's commits are predicted to make applied once each of those commits exists.
//
// The earlier phases' directories are only read: the scripts they run (`NN-check.mjs`, `NN-pinned-check.mjs`, `NN-mutation.mjs`,
// `NN-earlier-checks.mjs` and the files each reads from its own directory, listed in `COPIED`) are copied to `<scratch>/earlier/p85/`
// to `<scratch>/earlier/p97/`, because each derives its own directory from its location and must neither write into, nor be run
// from, `.planning/milestones/` or the earlier phases' directories. No earlier file is edited, moved or staged, and no path
// constant of an earlier script is changed. A directory is found by its name prefix (`QD-85-` to `QD-98-`) under `.planning/phases/`
// or `.planning/milestones/*-phases/`, so the script keeps working when a phase is archived. The repository root is the working
// directory (refused unless it holds `.planning/phases`), and this phase's own directory is the one this script sits in, refused
// unless its name starts with `QD-99-`.
// `85-earlier-checks.mjs` to `92-earlier-checks.mjs` compute the repository root from their own location, which a copy breaks, so only
// their `--self-test` runs. Phase 93's to Phase 98's runs come last, in that order.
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
// The paragraphs on Phases 85 to 97 below were written by Phases 97 and 98, which ported this script before this phase did: in
// them "this phase" is the phase that wrote the paragraph and "this phase's own check" its `NN-check.mjs`. Every row either of them
// computed is a fixed row here, measured at this phase's `phase_base`, after Phase 98's commits and its review fixes; what this phase
// moves is stated after the paragraph on Phase 98.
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
//   Phase 98's runs. `98-check.mjs` reads its own directory as `D` and, unlike Phases 96's and 97's, reads files of that directory
//     through `git show` at its own commits (the verdict line of `98-BENCH.md` at the verdict commit, which `unchanged`, `net-held`,
//     `rows`, `shape`, `names` and `records` ask, and the spike lists its table rows reference), so a copy at a path its history
//     never held reads no verdict and refuses as `malformed`. Its scripts are therefore not copied: they run from their own directory
//     in `tree98`, a `git clone --shared` of the commit measured made as `tree96` is, and `P98_COPIED` is what that directory must
//     hold there (the three scripts, the plan, the base record, the rows ledger, the evidence, the bench record, the review
//     disposition and the `bench/` and `spike/` directories, read from the scripts' own path constants). All three `--self-test`s
//     run there too. The modes kept are the ones Phase 98's `close` ran that read the tree: `base`, `unchanged`, `net-held`,
//     `rows --close`, `shape`, `names`, `typing --variant packages/core/test/PortAccess.tst.ts` (its verdict is `lands`, so its `close` ran
//     the variant comparison; `typing --held` compares the pins file with the pins commit's, which the keyed landing rewrote) and
//     `records --close`, then `evidence` once for each plan of its close with
//     every token its `close` reads under that plan (`EVIDENCE_98`), and the three `--self-test`s. Not run: `commit`, `trailers`,
//     `stray`, `scan-ids`, `scan-forbidden`, `circular` and `close` (they judge this phase's commits by Phase 98's rules, or run
//     `pnpm` or a clone; `99-check.mjs` states those rules over this phase's commits), `proof` (it reads `98-COMMITS.md` against
//     Phase 98's own code commits only), `landed` (each landing against its own recorded patch, Phase 98's in-flight state),
//     `bench` (its plain mode reads the bench of record and the verdict only, and `--smoke` and `--pre` re-run benches), `typing
//     --gate` (it compiles in a clone and writes a record), and `scratch`, `scratch-clean`, `variant` and `seen-failing` (they
//     clone, write or run vitest).
//
// A run removes its copies when it ends, and also when a refusal ends it before they are all made (an exit handler removes the
// copies, and the scratch root when they were all it held), so `99-check.mjs scratch-clean --check`, the last tree check of the
// phase's close, finds nothing this script left.
//
// The pinned checks still run, because each compares a file with its text at its own `phase_base` through `git show` and
// `git diff`, which answer for any commit the repository holds, ancestor or not. That makes them depend on the earlier bases staying
// in the repository (the local `arch-wave-16` branch holds them): a repository without those objects fails these rows with git's own
// error, and the rows are then not a finding about this phase.
//
// The ledger is not "every check exits 0". It is what each run printed on a clone at `phase_base` (`--measure`, which makes that
// clone through `99-check.mjs scratch earlier-base --clone <phase_base>`), and a changed exit status or a changed
// line is a finding to explain with a fixed commit subject of this phase, or a defect to fix, never a row to widen. `RUNS` lists
// what is run and `LEDGER` what each run must print, joined by the label, so a run with no row and a row with no run are findings
// of their own (and so is a run with nothing to judge it by, and a run whose printed line differs from its row). Rows print in the
// order `RUNS` lists them, so two runs on one tree print the same text. Two kinds of row, and the moves:
//   fixed      the exit status and the one line the run is judged by (see below).
//   reasons    the whole set of stderr lines is the row, so an extra reason or a dropped one is a finding as much as a changed first
//              line, and so is a reason printed twice that the row holds once (the count is compared too). A reason that carries a
//              line number states it as `<n>`, which matches any run of digits, one that carries the hash of a commit that does not
//              exist yet states it as `<sha>`, which matches ten lowercase hex digits, one that carries a date as `<date>` (ten
//              characters, `2026-11-27`), and one that ends in the text of a line a later commit chooses as `<text>`, which matches
//              any tail: the row is keyed on the path and on the exact words before it, never on a line number, a hash or a line of
//              code a commit that does not exist yet will choose.
//   moves      what this phase's commits are predicted to do to a row, each keyed on the exact subject of the commit that moves it,
//              copied byte for byte from the subject table of `99-01-PLAN.md` (read when the script starts, so a paraphrase, or a
//              move keyed on a subject that is no table row, fails before any run), or, for a review fix, from its commit
//              (`REVIEW_SUBJECT`, which no table row may carry). A moved row expects its ledger row while its subject does not
//              exist, and the moved lines once exactly one commit since `phase_base` has that subject; a moved line before its
//              subject exists, or an unmoved line after, is a finding. A subject that two commits carry is a finding of its own.
//
// What this phase moves: see `MOVES`, one row per claim, each with the file and the fact it reads. A prediction is read from what
// the run's mode checks, never measured on a stand-in plant: the plans that land each commit measure the earlier runs on a clone
// of it, and the phase's reconcile commit corrects a prediction the landed commit falsifies. A hash a script prints in fewer than
// ten digits (`98-check.mjs unchanged` prints eight) is stated as `<text>`, which matches it wherever it stands. The records
// commits of plan 13 move the records rows of Phases 93, 94, 96, 97 and 98 too (each dated note, defined id and bump they write);
// how many notes and restated passages they write was decided by the sweep plan 13 ran, so they were not predicted, and the
// reconcile keys them (`reconciled`, after the predicted rows): each line measured on a clone of the landed commit that moves it,
// keyed on that commit's subject, with the run's lines a later commit takes off as that commit's `drops`.
//
// The line compared is the last stdout line when the run exits 0, and otherwise the first stderr line that is not blank, not
// indented and does not begin `node:` (Node's own stack header); a `reasons` row compares every such stderr line. Each line is
// compared after its ANSI escapes are stripped and its trailing whitespace trimmed, and after no other normalisation, so a line one
// character off its row is a finding, and a run that prints nothing where its row holds a line is one too.
//
// Every run is made, in `RUNS` order (Phase 85's first, Phase 98's last), each with stdin closed and its stdout and stderr read whole
// from files (`runWhole`), and every mismatch is listed, each under its run's label, the first printed first; an empty `RUNS` is
// refused before anything runs.
//
// Prints `<check>: exit <n>: <line>` for each run and exits 0 only when every run matches its row. From the repository root:
//   node <this directory>/99-earlier-checks.mjs           judges HEAD
//   node <this file> --measure [<sha>]   prints each run, on a clone of <sha> (`phase_base` when none is given), as a ledger row,
//                                        judges nothing and writes nothing tracked; the clone is left under <S> for `scratch-clean`
//   node <this file> --self-test
// The plan and the base record are read from this script's directory in the main tree: `QD99_MAIN_TREE` names that tree when the
// script is run from a clone, where they may not exist yet.
//
// Shortcuts: the ledger is a few lines per row, written by hand from `--measure`'s output; a row that holds a count (`self-test:
// <n> passed`) is the count of the day the earlier script was archived, so editing an earlier script is a finding of its own.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, closeSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory: the phase directory it reads its plan and its base record from, found from its own location. */
const HERE = dirname(SELF);
/** The scratch root of the phase (the one `99-check.mjs` calls <S>) and, under it, the directory the copies are made in. */
const OUT = join(realpathSync(tmpdir()), "qd99", "earlier");
/** Set on a run inside a clone, so the plan and the base record are read from the main tree, where they are committed. */
const MAIN_TREE_ENV = "QD99_MAIN_TREE";
/** The main tree's copy of this script's own directory: the plan and the base record are read there. */
const OWN = join(process.env[MAIN_TREE_ENV] ?? process.cwd(), relative(realpathSync(process.cwd()), realpathSync(HERE)));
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
/**
 * What the scripts of Phase 98 read from their own directory: the three scripts, its plan (the subject table every mode reads at
 * start), its base record, its rows ledger, its evidence, its bench record (the verdict every mode that reads the keyed landing
 * asks), its review disposition (the review fixes `unchanged`, `net-held` and `rows` admit), and its `bench/` and `spike/`
 * directories (the patches and the path lists its table rows reference). They are not copied: Phase 98's scripts read their own
 * directory through `git show` of its history, so they run from that directory in its tree clone (see the header), and the list
 * is what that directory must hold there.
 */
const P98_COPIED = ["98-check.mjs", "98-mutation.mjs", "98-earlier-checks.mjs", "98-01-PLAN.md", "98-mutation-base.json", "98-ROWS.md", "98-RED-EVIDENCE.md", "98-BENCH.md", "98-REVIEW-DISPOSITION.md", "bench", "spike"];
const COPIED = { p85: P85_COPIED, p86: P86_COPIED, p87: P87_COPIED, p88: P88_COPIED, p89: P89_COPIED, p90: P90_COPIED, p91: P91_COPIED, p92: P92_COPIED, p93: P93_COPIED, p94: P94_COPIED, p95: P95_COPIED, p96: P96_COPIED, p97: P97_COPIED, p98: P98_COPIED };
const PHASE_PREFIX = { p85: "QD-85-", p86: "QD-86-", p87: "QD-87-", p88: "QD-88-", p89: "QD-89-", p90: "QD-90-", p91: "QD-91-", p92: "QD-92-", p93: "QD-93-", p94: "QD-94-", p95: "QD-95-", p96: "QD-96-", p97: "QD-97-", p98: "QD-98-" };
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
const TREES = { p96: "tree96", p97: "tree97", p98: "tree98" };
/**
 * The `--self-test`s that run in their phase's tree and not from the small repository: `97-check.mjs`'s reads `packages/` of its
 * working directory, and Phase 98 has no small repository, so all three of its own run in its tree.
 */
const TREE_SELF_TESTS = { p97: ["97-check.mjs"], p98: ["98-check.mjs", "98-mutation.mjs", "98-earlier-checks.mjs"] };
/** The phases whose scripts run from their own directory in their tree clone, never from a copy: none is copied or rewritten. */
const AT_HOME = ["p98"];
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches, and a clone has none until it is made. */
const EARLIER_BRANCH = "arch-wave-16";


// ---- the subjects ----

/**
 * The commit subjects of this phase that a move is keyed on, each copied byte for byte from the subject table of `99-01-PLAN.md`
 * (read when the script starts, so a paraphrase fails before any run). A subject no commit carries yet is not a refusal: the rows
 * its moves name read their base lines until the commit exists.
 */
const SUBJECT = {
  timingRows: "test(99-07): pin when each entry point resolves its reporter",
  resolutionColumn: "refactor(99-07): delete the developer-signal table's unread resolution column",
  vocabularyPins: "test(99-08): pin the hydration vocabulary's shapes at the package root",
  vocabulary: "refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts",
  seedLookup: "refactor(99-08): declare the seed lookup beside the seed slot",
  snapshotRows: "test(99-09): pin each pre-build snapshot against the built feed's own",
  idleStore: "refactor(99-09): build every pre-build store with one idle store",
  snapshotIdentity: "fix(99-09): a pre-build snapshot is the built feed's own value",
  noticeRows: "test(99-10): pin every string, test id, focus target and role of both stop notices",
  stopCopy: "refactor(99-10): state each stopped feed's copy in its row of the box's table",
  memberPins: "test(99-11): pin the members each fixture judgement asks with",
  members: "refactor(99-11): ask each port with the leaf members the judgement read",
  changesets: "chore(99-12): add the react, devtools and core changesets",
  decision: "docs(99-13): record the small-finds decision",
  amendedNotes: "docs(99-13): note the decisions the phase amends",
  records: "docs(99-13): state the small finds' behaviours and invariants",
};
const USED_SUBJECTS = Object.values(SUBJECT);
/**
 * The review fixes that move a run, each the exact subject of its commit, which the review disposition names and the table does
 * not: so `judgeSubjects` does not read them and `judgeReviewSubjects` does. None exists before the review; each was measured on a
 * clone of its own commit.
 */
const REVIEW_SUBJECT = {
  inlineLeaf: "fix(99): state that the fixture asks refuse a whole leaf written inline",
  frozenStarts: "fix(99): freeze the snapshots every devtools store starts from",
  compileError: "fix(99): place the compile error of an ask's unguarded read where it lands",
  guardedMembers: "fix(99): make each guarded read of a judgement carry every member its ask reads",
  deepFreeze: "fix(99): freeze every shared devtools snapshot with every value it holds",
};
const REVIEW_SUBJECTS = Object.values(REVIEW_SUBJECT);
/** The prefix every review fix of this phase carries. */
const REVIEW_PREFIX = "fix(99): ";
/** The reasons a review subject is not a review fix of this phase, is a row of the table, or is carried by two commits. */
const judgeReviewSubjects = (wanted, table, log) => [
  ...wanted.filter((s) => !s.startsWith(REVIEW_PREFIX)).map((s) => `the review subject is no review fix of this phase: ${s}`),
  ...wanted.filter((s) => table.includes(s)).map((s) => `the review subject is a row of the table of 99-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

/** The subject column of the table of `99-01-PLAN.md`: the text in the backticks of the second cell of each row. */
const tableSubjects = (text) => text.split("\n").flatMap((line) => /^\| [0-9]{2} \| `([^`]+)`/.exec(line)?.slice(1) ?? []);

/**
 * The reasons a subject this script keys a move on is not in the table, or is carried by two commits. A subject no commit carries
 * is not a reason: the rows it moves read their base lines until the commit exists, which for an optional row may be never.
 */
const judgeSubjects = (wanted, table, log) => [
  ...(table.length === 0 ? ["the subject table of 99-01-PLAN.md holds no row"] : []),
  ...wanted.filter((s) => !table.includes(s)).map((s) => `the subject is not in the table of 99-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

/**
 * The reasons a move is keyed on a subject that is neither one of `SUBJECT`'s (each a table row, `judgeSubjects`) nor one of
 * `REVIEW_SUBJECT`'s, or names a run no ledger row names: a move whose subject is not a known commit could never apply, and one
 * naming no row would be read by nothing.
 */
const judgeMoves = (moves, known, labels) => [
  ...moves.flatMap((m) => m.subjects.filter((s) => !known.includes(s)).map((s) => `${m.label}: the move is keyed on a subject that is no table row of 99-01-PLAN.md nor a review fix: ${s}`)),
  ...moves.filter((m) => !labels.includes(m.label)).map((m) => `the move names a run no ledger row names: ${m.label}`),
  ...moves.filter((m) => m.subjects.length === 0).map((m) => `${m.label}: the move is keyed on no subject`),
];

// ---- the moves ----

/**
 * One predicted move of a run: the label of the run, the subjects whose commits must all exist for it to apply, the lines it takes
 * off the run's row and the lines it puts on, the passing line it gives a run that passes afterwards (`line`, when the passing line
 * itself changes), and why, naming the file and the fact. A prediction is read from what the run's mode checks, never measured on
 * a stand-in plant: each is confirmed on the landed commit, and the reconcile row corrects one that is falsified.
 */
const move = (label, subjects, { drops = [], adds = [], line, why }) => ({ label, subjects: [subjects].flat(), drops, adds, line, why });

/**
 * The row a run reads when the subjects `have` exist: its ledger row, with each move of `moves` for its label whose subjects all
 * exist applied in the order `moves` lists them. A fixed passing row is a row with no reason and that passing line; a move's `drops`
 * take off the first reason equal to each, its `adds` put theirs on, and its `line` replaces the passing line. A row left with no
 * reason passes with its passing line; one with a reason fails with that set.
 */
const rowAfter = (row, moves, have) => {
  const applying = moves.filter((m) => m.label === row.label && m.subjects.every((s) => have.includes(s)));
  if (applying.length === 0) return row;
  const start = { set: row.reasons === true ? row.set : [], passes: row.reasons === true ? undefined : row.line };
  const end = applying.reduce(
    ({ set, passes }, m) => ({
      set: [...m.drops.reduce((rest, line) => (rest.includes(line) ? [...rest.slice(0, rest.indexOf(line)), ...rest.slice(rest.indexOf(line) + 1)] : rest), set), ...m.adds],
      passes: m.line ?? passes,
    }),
    start,
  );
  return end.set.length === 0 ? { label: row.label, exit: 0, line: end.passes ?? "" } : { label: row.label, exit: 1, reasons: true, set: end.set };
};

/** The ledger as it reads when the subjects `have` exist. */
const resolve = (ledger, moves, have) => ledger.map((row) => rowAfter(row, moves, have));

const REACT_SRC = "packages/react/src";
const REACT_TEST = "packages/react/test";
const DEVTOOLS_SRC = "packages/devtools/src";
const DEVTOOLS_TEST = "packages/devtools/test";
/** The files each code commit of this phase changes that an earlier run holds, from the paths of its row in the table. */
const CHANGES = {
  timingRows: { tests: [`${REACT_TEST}/DeveloperSignalReporters.test.tsx`] },
  resolutionColumn: { src: [`${REACT_SRC}/DeveloperSignals.ts`, `${REACT_SRC}/GateWriter.ts`, `${REACT_SRC}/HydrationEngine.ts`], tests: [`${REACT_TEST}/DeveloperSignals.test.ts`] },
  vocabulary: {
    // The two src files the resolution commit already changed are left out, so each file's line is added once.
    src: ["HydrationEvent.ts", "QadiAtoms.ts", "SeededQuestion.ts", "SeededDecision.ts", "index.ts"].map((f) => `${REACT_SRC}/${f}`),
    tests: [
      "DeveloperSignals.tst.ts",
      "Hydration.test.ts",
      "Hydration.tst.ts",
      "HydrationConformance.test.ts",
      "HydrationCounts.test.ts",
      "HydrationEngine.test.ts",
      "HydrationEvent.test.ts",
      "HydrationPayload.test.ts",
      "HydrationPlan.test.ts",
      "SeededQuestion.test.ts",
      "UntrustedSeams.test.ts",
      "support/hydrationPlan.ts",
    ].map((f) => `${REACT_TEST}/${f}`),
  },
  seedLookup: { tests: [`${REACT_TEST}/HydrationSeedFields.test.ts`] },
  snapshotRows: { tests: [`${DEVTOOLS_TEST}/react/useSimulationSession.test.tsx`] },
  idleStore: {
    src: ["model/ExternalStore.ts", "model/DiagnosticsFeed.ts", "model/TimelineFeed.ts", "model/HydrationView.ts", "react/QuestionsPanel.tsx", "react/useSimulationSession.ts"].map((f) => `${DEVTOOLS_SRC}/${f}`),
    tests: [`${DEVTOOLS_TEST}/model/ExternalStore.test.ts`],
  },
  // The other three files of the fix's row the idle-store commit already changed.
  snapshotIdentity: { src: [`${DEVTOOLS_SRC}/model/TimelineStore.ts`] },
  stopCopy: { src: ["StoppedBox.tsx", "TimelineNotice.tsx", "DiagnosticsNotice.tsx"].map((f) => `${DEVTOOLS_SRC}/react/${f}`), tests: [`${DEVTOOLS_TEST}/react/Simulator.broke.test.tsx`] },
  members: { src: ["DecisionHistory.ts", "SignatureHistory.ts", "SignatureMatch.ts"].map((f) => `packages/core/src/${f}`) },
};
/** The files of `key`'s commit under `kind` (`src` or `tests`) whose path starts with one of `dirs`. */
const changedBy = (key, kind, dirs) => (CHANGES[key][kind] ?? []).filter((p) => dirs.some((d) => p.startsWith(`${d}/`)));
/** One move per code commit that changes a file under `dirs`, adding `reason(path)` for each such file. */
const perFile = (label, kind, dirs, reason, why) =>
  Object.keys(CHANGES).flatMap((key) => {
    const paths = changedBy(key, kind, dirs);
    return paths.length === 0 ? [] : [move(label, SUBJECT[key], { adds: paths.map(reason), why: `${why}: ${paths.join(", ")}` })];
  });
/** One move per code commit that changes a file of `held`, the paths a run holds at its base. */
const perHeld = (label, kind, held, reason, why) =>
  Object.keys(CHANGES).flatMap((key) => {
    const paths = (CHANGES[key][kind] ?? []).filter((p) => held.includes(p));
    return paths.length === 0 ? [] : [move(label, SUBJECT[key], { adds: paths.map(reason), why: `${why}: ${paths.join(", ")}` })];
  });

/** The edited test files each base held unchanged (read with `git cat-file -e` and `git rev-parse` against HEAD's blob). */
const HELD_86 = ["DeveloperSignals.test.ts", "DeveloperSignals.tst.ts", "SeededQuestion.test.ts"].map((f) => `${REACT_TEST}/${f}`);
const HELD_87_88 = [`${DEVTOOLS_TEST}/react/useSimulationSession.test.tsx`, `${DEVTOOLS_TEST}/model/ExternalStore.test.ts`];
const HELD_90_91_DEVTOOLS = [...HELD_87_88, `${DEVTOOLS_TEST}/react/Simulator.broke.test.tsx`];
/** The phase-86 rows of `91-pinned-check.mjs`'s `EARLIER_HELD` that a commit of this phase touches, with the subject that may change each. */
const GATE_FOLD = "refactor(91-11): fold the gate registry constructor into the gate writer";
const HYDRATION_FOLD = "refactor(91-13): fold the hydration entry points into the hydration engine";
const earlierHeld = (file, subject, may) => `${file}: changed by <sha> "${subject}", and phase 86's pinned check holds it (only "${may}" may)`;
const VIEW = `${DEVTOOLS_SRC}/model/HydrationView.ts`;
const NOT_PURE = `${VIEW}:<n> holds a module-scope statement that is not an import, a type, a Data.taggedEnum constant or a function declaration`;
const SEEDED_OUTSIDE = `${REACT_SRC}/SeededQuestion.ts gained a line outside its HydrationEvent import and its emit call`;
const OVERVIEW_GAINED = "spec/overview.md gained 2 Change History entries since phase_base, not one: 1.151, 1.150";
const OVERVIEW_STEPS = "spec/overview.md moves its Revision from 1.149 to 1.151, not by one step";
const NEW_CHANGESETS = [".changeset/react-hydration-vocabulary-in-its-module.md", ".changeset/devtools-pre-build-snapshot-stated-once.md", ".changeset/core-fixture-judgement-asks-read-members.md"];
/**
 * The lines `98-check.mjs rows --close` prints for a test file changed since its base: a base title its rows ledger gives no row, and
 * a title the file gained that the ledger does not list. The run writes more than 65,536 bytes to stderr and exits at once, so it is
 * read from a file (`runWhole`), never a pipe, and its row holds every line it prints.
 */
const ROWS_98 = ".planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-ROWS.md";
const baseTitles98 = (file, titles) => titles.map((t) => `${ROWS_98} has 0 rows for the base title of ${file}: ${t}`);
const gainedTitles98 = (file, titles) => titles.map((t) => `${ROWS_98} lists 0 of the 1 copies of the title ${file} gained: ${t}`);
const allowanceBroken = (file, subject = SUBJECT.members) => `${file} is changed by <text> ${subject}, which may not change it`;

/**
 * Why a run moves under the reconcile's rows, by run: each reads a file or a record that a landed commit of this phase changes, as
 * if the change were its own phase's. The rows were measured on a clone of each landed commit (`--measure <sha>`), never predicted.
 */
const RECONCILED_WHY = {
  "93-check.mjs records": "93-check.mjs records reads every spec document changed since a79258fa as its phase's own: a document the commit bumps gains a Change History entry beyond the one it allows, and a note older than the revision it now sits under is dated off it",
  "94-check.mjs records": "94-check.mjs records reads every spec document changed since 22967ce9 as its phase's own: a document the commit bumps gains an entry beyond the one it allows, and an id the commit defines is not one phase 94 reserved",
  "96-check.mjs records": "96-check.mjs records reads every spec document changed since 860c43e9 as its phase's own: a document the commit bumps gains an entry and a revision step beyond the one it allows, and an id the commit defines or adds a row for is not one phase 96 reserved",
  "97-check.mjs records --close": "97-check.mjs records --close reads every spec document changed since cdb174c9 as its phase's own: an entry and a revision step beyond the one it allows, a note dated off its revision or not in its record shape, an id phase 97 did not reserve, a document its CCR-QD-489 row does not list, and pnpm spec:verify:strict, which fails while the overview cites CCR-QD-491 before the register holds it",
  "98-check.mjs records --close": "98-check.mjs records --close reads every spec document changed since 1e791b03 as its phase's own: an entry and a revision step beyond the one it allows, a note dated off its revision or not in its record shape, and an id phase 98 did not reserve",
  "98-check.mjs rows --close": "98-check.mjs rows --close holds every title of a test file changed since 1e791b03 to 98-ROWS.md: the commit edits or adds such a file, whose titles 99-ROWS.md records",
};
/** A move measured on a landed commit (see `RECONCILED_WHY`). */
const reconciled = (label, subjects, edits) => move(label, subjects, { ...edits, why: RECONCILED_WHY[label] });

/** What each commit of this phase that moves a run does to it (see the header). */
const MOVES = [
  // Phase 85: the hydration view is no longer a module of types, two enums and function declarations alone.
  move("85-check.mjs no-react-in-model", SUBJECT.idleStore, {
    adds: [`${VIEW}:<n> imports ./ExternalStore.ts, not only effect/Data and ./Hydration.ts`, `${NOT_PURE}: export const unwiredHydration<text>`],
    why: "HydrationView.ts imports idleStore from ./ExternalStore.ts, outside VIEW_IMPORTS, and exports the panel-alone store unwiredHydration, a const that kindOf reads as other",
  }),
  move("85-check.mjs no-react-in-model", SUBJECT.snapshotIdentity, {
    adds: [`${NOT_PURE}: const UNWIRED<text>`, `${NOT_PURE}: const PENDING<text>`],
    why: "HydrationView.ts declares UNWIRED and PENDING once at module scope, two more consts that are no Data.taggedEnum constant",
  }),
  // Phase 86: every react test at its base is held unchanged, and a modified one is reported by its status.
  ...perHeld("86-pinned-check.mjs", "tests", HELD_86, (p) => `${p} is reported as M against its base, not unchanged`, "a react test held byte for byte since 41c53c65 is modified"),
  // Phases 87 and 88: every devtools test at their bases is held by its text.
  ...perHeld("87-pinned-check.mjs", "tests", HELD_87_88, (p) => `${p}: differs from its base text at line <n>`, "a devtools test held since 56b9ae4d is modified"),
  ...perHeld("88-pinned-check.mjs", "tests", HELD_87_88, (p) => `${p}: differs from its base text at line <n>`, "a devtools test held since 892c4d36 is modified"),
  // Phase 87 also holds the tests added after its base against the commit that added them (the reconcile: the stop copy's commit
  // edits one).
  move("87-pinned-check.mjs", SUBJECT.stopCopy, {
    adds: [`${DEVTOOLS_TEST}/react/Simulator.broke.test.tsx: differs from the commit that added it at line <n>`],
    why: "Simulator.broke.test.tsx, added after 56b9ae4d and held against the commit that added it, renders the box with its table rows",
  }),
  // Phase 90: the devtools tests are held too.
  ...["90-pinned-check.mjs", "90-pinned-check.mjs --all-applied"].flatMap((label) =>
    perHeld(label, "tests", HELD_90_91_DEVTOOLS, (p) => `${p}: differs from its base text at line <n>`, "a devtools test held since 46174873 is modified"),
  ),
  // Phase 91: the held tests, and the phase-86 files its EARLIER_HELD lets only its own folds change. `--all-applied` reads the same
  // held files with every step applied, so it moves as the plain run does (the reconcile: the landed commits moved both).
  ...["91-pinned-check.mjs", "91-pinned-check.mjs --all-applied"].flatMap((label) => [
    ...perHeld(label, "tests", [...HELD_86, ...HELD_90_91_DEVTOOLS], (p) => `${p}: differs from its base text at line <n>`, "a test held since 69e5247d is modified"),
    move(label, SUBJECT.timingRows, {
      adds: [earlierHeld(`${REACT_TEST}/DeveloperSignalReporters.test.tsx`, SUBJECT.timingRows, GATE_FOLD)],
      why: "DeveloperSignalReporters.test.tsx is a phase-86 file EARLIER_HELD lets only the gate fold change, and the timing rows' commit touches it",
    }),
    move(label, SUBJECT.vocabulary, {
      adds: ["Hydration.test.ts", "Hydration.tst.ts", "HydrationCounts.test.ts", "HydrationPayload.test.ts", "UntrustedSeams.test.ts"].map((f) => earlierHeld(`${REACT_TEST}/${f}`, SUBJECT.vocabulary, HYDRATION_FOLD)),
      why: "five phase-86 files EARLIER_HELD lets only the hydration fold change have their import lines retargeted by the vocabulary move",
    }),
  ]),
  // Phase 93: the seeded question's diff since its base is its HydrationEvent import and its emit call, nothing else.
  move("93-check.mjs shape", SUBJECT.vocabulary, {
    adds: [`${REACT_SRC}/SeededQuestion.ts lost a line outside its HydrationEvent import and its emit call: import type { HydrationMismatchReporter } from "./DeveloperSignals.ts";`],
    why: "SeededQuestion.ts:37, an import from DeveloperSignals.ts and so no HydrationEvent import at a79258fa, is removed when the reporter type moves to HydrationEvent.ts",
  }),
  move("93-check.mjs shape", SUBJECT.seedLookup, {
    adds: [`${SEEDED_OUTSIDE}: <text>`, `${SEEDED_OUTSIDE}: <text>`, `${SEEDED_OUTSIDE}:`],
    why: "SeededQuestion.ts gains HydrationSeedLookup beside SeedSlot: its doc line, its type line and the blank line that separates it",
  }),
  // Phases 93 and 94 read every spec document changed since their base; the overview gains its second entry since then.
  ...["93-check.mjs records", "94-check.mjs records"].map((label) =>
    move(label, SUBJECT.vocabulary, { adds: [OVERVIEW_GAINED], why: "spec/overview.md, 1.149 at the base and 1.150 now, is bumped to 1.151 when its Source cells name HydrationEvent.ts" }),
  ),
  // Phase 95: the devtools tests of its base are its net, and every devtools source and test file is read for removed names.
  ...perHeld("95-check.mjs net-held", "tests", HELD_90_91_DEVTOOLS, (p) => `${p} differs from phase_base (M)`, "a devtools test of e32704f0, the net, is modified"),
  move("95-check.mjs comments", SUBJECT.snapshotRows, { line: "comments --stage memo: 218 files name no symbol a commit up to memo removes", why: "PreBuildSnapshot.test.ts is a new file under packages/devtools/test" }),
  move("95-check.mjs comments", SUBJECT.noticeRows, { line: "comments --stage memo: 218 files name no symbol a commit up to memo removes", why: "StopNotices.characterisation.test.tsx is a new file under packages/devtools/test" }),
  move("95-check.mjs comments", [SUBJECT.snapshotRows, SUBJECT.noticeRows], { line: "comments --stage memo: 219 files name no symbol a commit up to memo removes", why: "both new test files are under packages/devtools/test" }),
  // Phase 96: every react source file but its two is held, the react tests of its base are its net, and its records.
  ...perFile("96-check.mjs unchanged", "src", [REACT_SRC], (p) => `${p} differs from phase_base`, "a react source file other than GateWriter.ts and useGate.ts changes").map((m) => ({
    ...m,
    adds: m.adds.filter((r) => !r.startsWith(`${REACT_SRC}/GateWriter.ts `)),
  })),
  ...perFile("96-check.mjs net-held", "tests", [REACT_TEST], (p) => `${p} differs from phase_base (M)`, "a react test of 860c43e9, the net, is modified"),
  move("96-check.mjs comments", SUBJECT.vocabularyPins, {
    line: "comments --stage derived: 90 files of the package's source and tests say nothing a commit up to derived removes",
    why: "HydrationVocabulary.tst.ts is a new file under packages/react/test",
  }),
  move("96-check.mjs records", SUBJECT.vocabulary, { adds: [OVERVIEW_GAINED, OVERVIEW_STEPS], why: "spec/overview.md moves from 1.149 at the base to 1.151, two entries and two steps" }),
  move("96-check.mjs changesets", SUBJECT.changesets, {
    drops: ["5 changesets are added since phase_base, not one"],
    adds: ["8 changesets are added since phase_base, not one", ...NEW_CHANGESETS.map((f) => `${f} is not .changeset/react-gate-kind-facts-beside-gate-kind.md`)],
    why: "three changesets are added beside the five since 860c43e9",
  }),
  // Phase 97: every package's source but its ten is held, the core and devtools tests of its base are its net, and its records.
  ...perFile("97-check.mjs unchanged", "src", [REACT_SRC, DEVTOOLS_SRC], (p) => `${p} differs from phase_base`, "a source file outside the ten EDITED_SRC changes (the three core files of the members commit are among the ten)"),
  ...perFile("97-check.mjs net-held", "tests", [DEVTOOLS_TEST], (p) => `${p} differs from phase_base (M)`, "a devtools test of cdb174c9, the net, is modified"),
  move("97-check.mjs records --close", SUBJECT.vocabulary, { adds: [OVERVIEW_GAINED, OVERVIEW_STEPS], why: "spec/overview.md moves from 1.149 at the base to 1.151, two entries and two steps" }),
  // Phase 98: every package's source is held but the files its slice and keyed rows allow, and its records name two changesets.
  ...perFile("98-check.mjs unchanged", "src", [REACT_SRC, DEVTOOLS_SRC], (p) => `${p} differs from phase_base`, "a source file with no allowance changes"),
  move("98-check.mjs unchanged", SUBJECT.members, {
    adds: ["packages/core/src/SignatureMatch.ts differs from phase_base", allowanceBroken("packages/core/src/DecisionHistory.ts"), allowanceBroken("packages/core/src/SignatureHistory.ts")],
    why: "SignatureMatch.ts has no allowance, and DecisionHistory.ts and SignatureHistory.ts are allowed only to the slice's two commits and the keyed landing",
  }),
  move("98-check.mjs records --close", SUBJECT.changesets, {
    adds: NEW_CHANGESETS.map((f) => `${f} is a changeset added since phase_base besides the two the phase adds`),
    why: "judgeChangesets admits only the two changesets of phase 98",
  }),
  // The reconcile: each landed commit's moves that no row above predicts, measured on a clone of it (`--measure <sha>`) and keyed
  // on its subject, in the order the commits landed (see `RECONCILED_WHY`).
  // a2fe6078 test(99-07): pin when each entry point resolves its reporter
  reconciled("98-check.mjs rows --close", SUBJECT.timingRows, {
    adds: [
      ...baseTitles98("DeveloperSignalReporters.test.tsx", [
        "makeQadiAtoms: onHydrationMismatch and onGateIdCollision",
        "a superseded seed with no reporter warns once in development, and the decision settles",
        "a superseded seed with no reporter says nothing in production",
        "a returning onHydrationMismatch is told the mismatch once in production, and nothing is written to the console",
        "a throwing onHydrationMismatch is named in development, and the re-check and the mismatch are counted",
        "a throwing onHydrationMismatch is named in production, and the re-check and the mismatch are counted",
        "three registrations of one gate id with no reporter warn once in development",
        "three registrations of one gate id with no reporter say nothing in production",
        "a returning onGateIdCollision is told the id once in production, and nothing is written to the console",
        "makeGateRegistry: onIdCollision",
        "three registrations of one id with no reporter warn once in development, in the exact words",
        "dehydrateDecisions: onDropped",
        "an entry for another subject with no reporter warns once in development",
        "an entry for another subject with no reporter says nothing in production",
        "a returning onDropped is told the left-out entry once in production, and nothing is written to the console",
        "a throwing onDropped is named in ${environment}, and the payload is written without the entry and the drop counted",
        "hydrateDecisions: onDropped",
        "a malformed entry with no reporter warns once in development",
        "a payload for another subject with no reporter warns once in development, naming the payload whole",
        "a malformed entry with no reporter says nothing in production",
        "a returning onDropped is told the entry once in production, and nothing is written to the console",
        "a throwing onDropped is named in ${environment}, and the good entry is still seeded and the drop counted",
        "QadiProvider: onDeveloperSignal",
        "an instrumented provider in development with no reporter writes nothing to the console",
        "a throwing onDeveloperSignal told an instrumented provider rendered in production is named",
        "replacing the atoms prop with no reporter warns once in development",
        "replacing the atoms prop with no reporter says nothing in production",
        "a throwing onDeveloperSignal told the atoms prop was replaced is named in development",
        "a throwing onDeveloperSignal told the atoms prop was replaced is named in production",
        "an unwritable gate registry under instrument with no reporter warns once in development",
        "an unwritable gate registry under instrument with no reporter says nothing of the registry in production",
        "a throwing onDeveloperSignal told of an unwritable gate registry is named in development",
        "a throwing onDeveloperSignal under instrument in production is named once for each signal it is told",
        "when each reporter is resolved",
        "an atom set built in development keeps its console default after the environment turns to production",
        "a registry built in development keeps its console default after the environment turns to production",
        "a registry built in production stays silent after the environment turns to development",
        "hydrateDecisions reads the environment at each call, not when its atom set was built",
        "a reporter supplied on a later render is the one told the next signal",
      ]),
      ...gainedTitles98("DeveloperSignalReporters.test.tsx", [
        "an atom set built in development keeps its mismatch default after the environment turns to production",
        "dehydrateDecisions reads the environment at each call",
        "a reporter supplied on a later render is the one told the next production-instrumentation signal",
        "a reporter supplied on a later render is the one told the next unwritable-registry signal",
      ]),
    ],
  }),
  // 1a099dcb refactor(99-07): delete the developer-signal table's unread resolution column
  reconciled("98-check.mjs rows --close", SUBJECT.resolutionColumn, {
    adds: [
      ...baseTitles98("DeveloperSignals.test.ts", [
        "DeveloperSignals",
        "the sentence each signal says by default",
        "SeedSuperseded",
        "GateIdCollision",
        "DehydrationDropped",
        "HydrationDropped, entry by entry",
        "HydrationDropped, the payload whole",
        "InstrumentedInProduction",
        "AtomsReplaced",
        "UnwritableGateRegistry",
        "when the default speaks",
        "the four hydration defaults are absent in production, and a supplied reporter replaces them",
        "the two development-only provider signals are silent in production",
        "InstrumentedInProduction's default is silent in development, whoever asks",
        "a row's condition holds in the environment it names and in no other",
        "a supplied provider reporter replaces the default and hears every signal",
        "the developer-signal table",
        "agrees with a written-out statement of it, row by row",
        "contains a supplied reporter under its entry point's option, for every entry point of every row",
        "a supplied reporter that throws (ReporterThrew, INT-04)",
        "in ${environment}",
        "title",
        "a thrown non-Error is named by its string form",
        "a thrown value whose toString and message cannot be read is named by the placeholder",
        "a thrown Error whose message cannot be read is named by the placeholder alone",
        "a thrown Error whose message is not a string is named by its string form alone",
        "a thrown object that is not an Error is named by its string form, whatever its message field",
        "a thrown Error whose message is the number 42 is named once, as Error: 42",
      ]),
    ],
  }),
  // a572f58d test(99-08): pin the hydration vocabulary's shapes at the package root
  reconciled("98-check.mjs rows --close", SUBJECT.vocabularyPins, {
    adds: [
      ...gainedTitles98("HydrationVocabulary.tst.ts", [
        "the hydration vocabulary at the package root",
        "HydrationDrop defaults its reason to the hydrate side's and carries the reason, the entries and whether the payload was refused whole",
        "HydrationDropReporter is the hook handed one drop of the same entry and reason",
        "HydrationMismatch carries the question, the server's seed and this client's decision",
        "HydrationMismatchReporter is the hook handed one mismatch",
        "DecisionEntry carries the policy, an optional resource and the decision",
      ]),
    ],
  }),
  // 8b52d1ee refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts
  reconciled("97-check.mjs records --close", SUBJECT.vocabulary, {
    adds: [
      "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1.",
    ],
  }),
  reconciled("98-check.mjs rows --close", SUBJECT.vocabulary, {
    adds: [
      ...baseTitles98("DeveloperSignals.tst.ts", [
        "the table has one row per developer signal, written out",
        "a table missing a row is refused",
        "only InstrumentedInProduction may speak once per process",
        "ReporterName is every option an entry point reports under, written out",
        "a row refuses an entry point it does not name",
        "the hydrate row refuses the dehydrate reporter",
        "only a row with a condition is asked whether it holds",
      ]),
      ...baseTitles98("Hydration.test.ts", [
        "dehydrateDecisions",
        "carries the verdict, the visible fields and the obligations",
        "WITHHOLDS the trace and the denial reason by default",
        "discloses the trace only when asked",
        "drops an entry belonging to a different subject",
        "SAYS WHAT IT DROPPED, rather than shipping a short payload in silence",
        "says nothing when nothing was dropped",
        "warns on the console when no reporter is supplied (2 at phase_base)",
        "says nothing in a production build unless a reporter was supplied",
        "an empty entry list yields an empty payload, not a crash",
        "hydrating an empty payload seeds nothing and reports no mismatch (EC-06)",
        "survives a round trip through JSON",
        "hydrateDecisions",
        "seeds a decision the first render can already read",
        "seeds through a policy that was serialized and re-parsed",
        "REFUSES A PAYLOAD MADE FOR ANOTHER SUBJECT, and does not throw",
        "drops an entry whose policy does not decode",
        "drops an entry whose durationMillis is not a number",
        "drops an entry whose obligations is not an array",
        "drops an entry whose disclosed trace does not match the shape",
        "reports a malformed non-policy field under its own reason",
        "refuses an entry carrying an excess, unrecognized field rather than silently accepting it",
        "refuses a policy carrying an excess, unrecognized field rather than silently accepting it",
        "drops an entry nested past MAX_DECODE_DEPTH rather than raising a raw RangeError",
        "still seeds a policy nested well within MAX_DECODE_DEPTH",
        "a hydrated denial reads as a denial, not as pending",
        "DOES NOT LET A HYDRATED ALLOW OUTLIVE A CLIENT RE-CHECK THAT DENIES",
        "a spread copy of the atom set seeds the real questions",
        "a hand-built double seeds only what its own `hydrate` returns",
        "keeps a seed across a collection that lands before the first read",
        "still covers the window before this client can answer",
        "keeps the server's evaluation id, for correlation",
        "uses the disclosed trace when one was shipped",
        "seeds an allow that restricts nothing",
        "tolerates a hand-crafted payload missing everything optional",
        "drops a hand-crafted allow missing its obligations, which version 2 requires",
        "seeds a resource-scoped decision under the right atom",
        "hydration mismatch",
        "REPORTS a server allow this client denies (2 at phase_base)",
        "carries the client's reason, which is the diagnosis",
        "reports the reverse direction too, with no reason to give",
        "says nothing when the two agree",
        "says nothing when nothing was seeded",
        "A FAILURE IS NOT A DISAGREEMENT",
        "reports ONCE PER QUESTION, not once per re-evaluation",
        "reports once per REGISTRY, not once per atom set (tickets 140, 142)",
        "SAYS NOTHING IN A PRODUCTION BUILD",
        "an explicit reporter still runs in a production build",
        "reports a resource-scoped disagreement with its resource",
        "a re-check continues the server's evaluation",
        "carries the seeded evaluation id into the client's own answer",
        "mints its own id when there is no seed to continue",
        "a re-check that settles asynchronously",
      ]),
      ...baseTitles98("Hydration.tst.ts", [
        "ClientDecision is the closed union of four cases",
        "isAllowed from core rejects a ClientDecision",
        "permits reads the verdict of every case",
        "a denied fallback is handed an evaluated or a seeded denial",
        "dehydrateDecisions' signature and options are pinned (ARCH-51)",
        "one HydrationDrop shape for both ends' onDropped (ARCH-60, D-53-b option-a)",
        "the client's reasons are partitioned into whole-payload and per-entry",
        "the payload and entry groups, written out",
        "a seed's constructor input is its verdict's seed fields plus the subject (ADR-QD-157)",
      ]),
      ...baseTitles98("HydrationConformance.test.ts", [
        "dehydrateDecisions: a plan becomes counts and reports",
        "tag (3 at phase_base)",
        "row.title (3 at phase_base)",
        "inside each report its reason and every earlier one are counted and the written entries are not yet",
        "a throwing reporter changes neither the payload nor a count, and is named under onDropped once",
        "hydrateWith: a plan becomes counts and reports",
        "inside each report its reason and every earlier one are counted and the seeded entries are not yet",
        "a throwing reporter changes neither the seeds nor a count, and is named under onDropped once",
        "a seeded question read by the client: a re-check becomes counts and a report",
        "inside the report both re-check counters have already moved",
        "a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once",
      ]),
      ...baseTitles98("HydrationCounts.test.ts", [
        "counting what crosses the network",
        "counts the entries a payload carries",
        "counts kept entries, not offered ones",
        "counts a foreign-subject drop against its own reason",
        "counts the entries a client seeds",
        "ACCOUNTS FOR EVERY ENTRY OFFERED TO dehydrateDecisions",
        "ACCOUNTS FOR EVERY ENTRY IN A PAYLOAD hydrateDecisions IS HANDED",
        "accounts for a payload refused whole",
        "counts an empty payload as nothing, not as a failure",
        "a payload that seeds nothing says so",
        "announces a payload made for another subject",
        "announces a payload whose version this client does not read",
        "announces a payload that is not an envelope",
        "announces entries whose policy did not decode",
        "reports undecodable entries once, not once each",
        "still seeds the entries that did decode",
        "counts each refusal against its own reason",
        "counts an entry nested past the structural depth guard against its own reason",
        "warns on the console when no reporter is supplied",
        "names a different cause for each reason",
        "a refused payload says the payload was refused, not that zero decisions were lost",
        "says nothing in production unless a reporter was supplied",
        "counts a refusal even where nothing reports it",
        "counting re-checks",
        "counts a seeded question this client answers for itself",
        "does not count a question that was never seeded",
        "counts a disagreement against both counters, so the pair is a rate",
        "counts an agreement as a re-check and not as a mismatch",
        "counts once per question, however often it is read",
        "counts with no mismatch reporter wired",
      ]),
      ...baseTitles98("HydrationEngine.test.ts", [
        "dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51)",
        "keeps the first subject's entries, counts and reports the rest, and round-trips",
        "discloses only when the engine is told to include the trace",
        "a refused payload is always counted (INV-QD-045, ARCH-60)",
        "a payload naming no subject yet carrying entries is refused whole, its entries handed back",
        "dehydrate never throws (INT-03)",
        "${name} is left out as UnencodablePolicy and reported once; the rest is written",
        "the default names the reason's remedy, never the policy",
        "a foreign and an unencodable entry: onDropped is called once per reason",
      ]),
      ...baseTitles98("HydrationEvent.test.ts", [
        "HydrationEvent",
        "Dehydrated",
        "moves the dehydrated counter by its count and nothing else, and announces nothing",
        "LeftOut",
        "counts each entry against its reason and hands the leftOut hook one partial drop",
        "counts an unencodable policy against its own key and announces it to the same hook",
        "counts nothing for no entries: leaving nothing out is not a refusal",
        "PayloadRefused",
        "counts a refusal carrying nothing as one, and tells the hook the payload was refused whole",
        "counts every entry it carried when it carried more than one",
        "counts a refused version against its own key",
        "counts a payload nested past the bound against its own key",
        "EntriesDropped",
        "counts exactly the entries given, and tells the hook it was not the whole payload",
        "counts nothing for no entries",
        "counts the other two entry reasons against their own keys",
        "Seeded",
        "moves the seeded counter by its count and nothing else, and announces nothing",
        "Rechecked",
        "moves the re-check counter alone for an agreement, and calls no hook",
        "moves both counters for a disagreement and tells the mismatch hook once",
        "order and absence",
        "counts before it announces",
        "an event with no hook still counts",
      ]),
      ...baseTitles98("HydrationPayload.test.ts", [
        "hydrateDecisions never throws, whatever it is handed",
        "payload #%i",
        "a payload that is not an envelope is dropped as MalformedPayload, and reported",
        "returns, and accounts for every entry it could see, over arbitrary JSON",
        "the payload is versioned",
        "writes version 2",
        "drops a version it does not read, counting and reporting it by name",
        "refuses a payload from before `version` existed, whole, as UnsupportedPayloadVersion (0.11.0)",
        "refuses a pre-version payload as UnsupportedPayloadVersion even when an entry is malformed — it is never read entry by entry",
        "each whole-payload refusal reason is raised by the producer its row names",
        "each row's producer refuses the payload whole under that row's reason, once",
        "what a seed carries is what the server decided",
        "%s survives dehydrate, JSON and hydrate",
        "a Disclosed trace naming another root than the entry's policy is dropped as malformed",
        "a Disclosed seed that contradicts its own trace is dropped (ARCH-32)",
        "%s",
        "an evaluated, disclosed entry whose trace root is changed in one duplicated field is dropped",
        "an evaluated decision, disclosed, still seeds (the control)",
        "dehydrateDecisions' output is pinned byte for byte (ARCH-51)",
        "withholds the trace and the reason by default",
        "discloses the trace and the reason under includeTrace",
      ]),
      ...baseTitles98("HydrationPlan.test.ts", [
        "planDehydration returns the payload and each left-out entry once, in declared order",
        "row.title (3 at phase_base)",
        "planHydration returns each entry drop once, in declared order, and the seeds",
        "planHydration refuses a payload whole with exactly one event and no seeds",
        "each plan collects into its own buckets",
        "a second hydration plan names only its own entries",
        "a second dehydration plan names only what it left out",
      ]),
      ...baseTitles98("SeededQuestion.test.ts", [
        "makeSeededQuestion, through a real atom runtime",
        "counts the question live before its computation reads the subject, once per computation",
        "announces a disagreement once per registry, not once per question",
        "reads the seed while the subject is unknown, and drops it once the client answers",
        "carries the seed's evaluation id into the client's own evaluation (BEH-QD-186)",
        "a seed given after the first read does not re-run the computation",
        "an unhydrated question leaves no grant node, after a computation has run",
        "a seed slot gives each registry its own grant",
        "returns one grant atom for a question and a distinct grant per call",
        "reads the decision of the grant a registry was given",
        "reads none in a registry given no grant, and creates no node for it",
      ]),
      ...baseTitles98("UntrustedSeams.test.ts", [
        "hydrateDecisions",
        "a valid payload with one entry -> seeded 1, no drop",
        "5 -> MalformedPayload",
        "null -> MalformedPayload",
        "{} -> UnsupportedPayloadVersion",
        "[] -> MalformedPayload (an array is not an object, so it never reaches the version check)",
        "version 3 -> UnsupportedPayloadVersion",
        "a shallow excess envelope key -> MalformedPayload",
        "an excess envelope key holding a value nested past the bound -> PayloadTooDeep",
        "an array payload nested past the bound -> PayloadTooDeep (the guard runs first)",
        "nested past the bound and version 3 -> PayloadTooDeep, the guard first",
        "a subjectId value nested past the bound -> PayloadTooDeep",
        "a valid envelope with entries: [] -> nothing seeded, nothing dropped",
        "a payload with no entries key -> MalformedPayload",
        "the subjectId of another subject -> PayloadSubjectMismatch",
        "three entries, the middle one nested past the bound -> seeded 2, EntryTooDeep (each entry on its own)",
        "an entry 60,000 deep -> EntryTooDeep, no throw (the entries slot is not walked by the envelope decode)",
        "an entry the guard admits by exactly one frame -> seeded; one frame deeper -> EntryTooDeep",
        "an entry with an excess key -> MalformedEntry",
        "an entry whose policy has an unknown _tag -> UndecodablePolicy",
        "one entry of each of the three entry reasons -> the three reasons in the order they arrive",
        "the hydration payload per policy: refuse (KEYP-05, D-11)",
        "H1 a shallow unknown envelope key -> MalformedPayload, nothing seeded",
        "H2 an unknown envelope key 266 deep -> PayloadTooDeep, nothing seeded",
        "H3 an excess key inside an entry -> MalformedEntry",
        "H4 an excess key inside an entry policy -> UndecodablePolicy",
        "H5 5, null and [] -> MalformedPayload",
        "H6 two unknown envelope keys -> MalformedPayload, nothing seeded: refusing is not refusing the first",
        "H7 an unknown key nested under a kept value of an entry -> MalformedEntry, nothing seeded",
      ]),
    ],
  }),
  // b2bc48d2 refactor(99-08): declare the seed lookup beside the seed slot
  reconciled("98-check.mjs rows --close", SUBJECT.seedLookup, {
    adds: [
      ...baseTitles98("HydrationSeedFields.test.ts", [
        "every wire field is classified as disclosed or withheld",
        "the wire structs' keys are exactly the disclosed and the withheld ones",
        "the engine withholds exactly the fields this file classifies as withheld",
        "a seed keeps every disclosed wire field (BEH-QD-556, INV-QD-333)",
        "PROPERTY: every wire field the payload discloses reaches the seed",
        "a seed's fields are the wire's (ARCH-91)",
        "an allow sent without visibleFields seeds without the key, and [] seeds as []",
        "the payload's bytes are pinned (ADR-QD-157)",
        "an allow with every field visible",
        "an allow with visibleFields",
        "an allow with obligations",
        "a deny",
      ]),
    ],
  }),
  // 203c370c test(99-09): pin each pre-build snapshot against the built feed's own
  reconciled("98-check.mjs rows --close", SUBJECT.snapshotRows, {
    adds: [
      ...gainedTitles98("PreBuildSnapshot.test.ts", [
        "the pre-build snapshot",
        "a bare diagnostics feed shows the snapshot the readout without options shows",
        "a feed handed options shows first the very snapshot the readout with options shows",
        "a bare timeline feed's status shows the snapshot the pre-build status shows",
        "a bare timeline feed's store shows the very snapshot the pre-build store shows",
        "a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration",
        "a recompute that keeps the hydration view unwired keeps the very snapshot and notifies no listener",
      ]),
      ...baseTitles98("useSimulationSession.test.tsx", [
        "the component that owns a session's scope",
        "keeps a run alive through StrictMode's double mount, and stops it on unmount",
        "the scope a build that threw had already filled",
        "is closed, not left open behind the error",
        "a hidden-then-shown tree (React's Activity)",
        "never leaves a child holding the closed session its owner replaced",
        "useSimulationSession",
        "is nothing before its session exists, then a view of it",
        "seeds the session when its seed prop arrives, and not before",
      ]),
      ...gainedTitles98("useSimulationSession.test.tsx", [
        "the first pass reads no snapshot and the pass after the session exists reads its snapshot",
      ]),
    ],
  }),
  // 3ddce86e refactor(99-09): build every pre-build store with one idle store
  reconciled("98-check.mjs rows --close", SUBJECT.idleStore, {
    adds: [
      ...baseTitles98("ExternalStore.test.ts", [
        "makeExternalStore",
        "returns the initial value, and the same reference until something changes",
        "notifies once when set to a different reference",
        "does not notify when set to the reference it already holds",
        "publish notifies even when the reference is unchanged",
        "stops notifying a listener once it unsubscribes, and only that one",
        "calls every later listener when an earlier one throws",
        "rethrows two thrown values as one AggregateError holding both in call order, with the fixed message",
        "rethrows a single thrown value itself once every listener ran, undefined and null included",
        "decides by how many threw, not by what: two undefined throws are an AggregateError of two",
        "keeps an AggregateError a listener throws as one value: alone it is rethrown itself, beside another it is one element",
        "with no throw, calls every listener once in subscription order and throws nothing",
        "does not call a listener removed during the notification before its turn",
        "calls a listener added during the notification in the same pass",
        "holds the new value before any listener runs, and keeps it when one throws",
        "never reads what a listener throws: a value whose every trap throws comes back by identity, alone and beside another",
        "makeDerivedStore",
        "the first compute runs at construction and notifies no listener",
        "each field of a three-field key moved alone recomputes and notifies once",
        "a one-field and a five-field key each recompute once when one field moves",
        "an unchanged key calls neither the compute nor any listener",
        "a repeat trigger after a change calls neither the compute nor a listener",
        "a key that loses a field holding undefined counts as changed",
        "a key that gains a field counts as changed",
        "a key that swaps a field for another holding undefined counts as changed",
        "a key with an inherited enumerable field compares equal to itself",
        "a key differing only in an inherited, non-enumerable or symbol-keyed field is equal",
        "a compute that returns the held reference notifies nothing",
        "a throwing compute commits nothing and the next trigger recomputes",
        "a listener that calls refresh during its notification hears it once",
        "refresh recomputes once for a key input that is not a parent",
        "a listener added to either parent after construction reads the new value",
        "one throwing listener: the rest run and the parent rethrows that value",
        "two throwing listeners: the rest run and the parent rethrows one AggregateError",
        "after the scope closes nothing is read or computed and each parent is released",
        "a parent whose subscribe throws leaves no earlier parent subscribed after close",
        "a release that throws leaves no later parent subscribed and fails the close",
        "two throwing releases fail the close with one AggregateError holding both",
        "makeDerivedStore is built under a span named for it",
        "sameFields and sameFieldsOrAbsent",
        "sameFields holds for two fresh records with the same field values and fails when one field differs",
        "sameFieldsOrAbsent holds for two absent inputs",
        "sameFieldsOrAbsent tells an absent input from an empty record on either side",
        "sameFieldsOrAbsent compares two present records field by field",
        "sameElements",
        "a list holding NaN is the same as itself, though no element of it equals itself",
      ]),
      ...gainedTitles98("ExternalStore.test.ts", [
        "idleStore",
        "an idle store answers one value on every read, never calls a listener, and its release can be called twice",
      ]),
    ],
  }),
  // 4c219251 test(99-10): pin every string, test id, focus target and role of both stop notices
  reconciled("98-check.mjs rows --close", SUBJECT.noticeRows, {
    adds: [
      ...gainedTitles98("StopNotices.characterisation.test.tsx", [
        "the diagnostics notice as it renders",
        "Off renders the empty polite region alone",
        "Starting renders the waiting copy inside the polite region",
        "Live renders the empty polite region alone",
        "a sampled stop with an empty reason renders the alert with the sampled body and Restart, and no reason block",
        "a sampled stop with a reason renders the labelled reason block between the alert and Restart",
        "an unsampled stop with an empty reason renders the alert with the unsampled body and Restart, and no reason block",
        "an unsampled stop with a reason renders the labelled reason block between the alert and Restart",
        "Restart puts focus on the screen root that carries the diagnostics status",
        "a second mount of the same diagnostics stop announces nothing",
        "the timeline notice as it renders",
        "Reading renders nothing",
        "a stop with an empty reason renders the slot, the alert and Restart, and no reason block",
        "a stop with a reason renders the labelled reason block between the alert and Restart",
        "Restart puts focus on the dock body",
        "a second mount of the same timeline stop announces nothing",
      ]),
    ],
  }),
  // fe2938b0 refactor(99-10): state each stopped feed's copy in its row of the box's table
  reconciled("98-check.mjs rows --close", SUBJECT.stopCopy, {
    adds: [
      ...baseTitles98("Simulator.broke.test.tsx", [
        "the stopped box reason",
        "SB1 the stopped box shows its reason in a labelled focusable pre whose style is the reason style",
        "a broken simulation",
        "SB2 a broken simulation shows its message in a labelled focusable pre",
        "SB3 the broken simulation pre holds the message exactly, its first line the error",
        "SB4 the broken simulation pre has the stopped box reason style",
      ]),
    ],
  }),
  // 7af98239 test(99-11): pin the members each fixture judgement asks with
  reconciled("98-check.mjs rows --close", SUBJECT.memberPins, {
    adds: [
      ...gainedTitles98("FixtureJudgementMembers.tst.ts", [
        "the members each fixture judgement asks with",
        "the acted ask of HasActed takes the event and the scope the judgement reads",
        "the acted ask of HasNotActed takes the event and the scope the judgement reads",
        "the decision-history port names a leaf from the event and the scope the judgement reads",
        "the signature ask takes the meaning, the signer role and the scope the judgement reads",
        "the signature-history port names a leaf from the meaning, the signer role and the scope the judgement reads",
        "a signature leaf's outcome reads the meaning and the signer role alone",
      ]),
    ],
  }),
  // a59446e2 docs(99-13): record the small-finds decision
  reconciled("93-check.mjs records", SUBJECT.decision, {
    drops: [
      "spec/README.md gained 6 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420, 1.419",
      "spec/traceability.md gained 6 Change History entries since phase_base, not one: 1.343, 1.342, 1.341, 1.340, 1.339, 1.338",
    ],
    adds: [
      "spec/README.md gained 7 Change History entries since phase_base, not one: 1.425, 1.424, 1.423, 1.422, 1.421, 1.420, 1.419",
      "spec/traceability.md gained 7 Change History entries since phase_base, not one: 1.344, 1.343, 1.342, 1.341, 1.340, 1.339, 1.338",
    ],
  }),
  reconciled("94-check.mjs records", SUBJECT.decision, {
    drops: [
      "spec/README.md gained 5 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420",
      "spec/traceability.md gained 5 Change History entries since phase_base, not one: 1.343, 1.342, 1.341, 1.340, 1.339",
    ],
    adds: [
      "spec/README.md gained 6 Change History entries since phase_base, not one: 1.425, 1.424, 1.423, 1.422, 1.421, 1.420",
      "spec/traceability.md gained 6 Change History entries since phase_base, not one: 1.344, 1.343, 1.342, 1.341, 1.340, 1.339",
      "spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/decisions/index.yaml:<n> defines ADR-QD-212, which is not a reserved id",
    ],
  }),
  reconciled("96-check.mjs records", SUBJECT.decision, {
    drops: [
      "spec/README.md gained 3 Change History entries since phase_base, not one: 1.424, 1.423, 1.422",
      "spec/README.md moves its Revision from 1.421 to 1.424, not by one step",
      "spec/traceability.md gained 3 Change History entries since phase_base, not one: 1.343, 1.342, 1.341",
      "spec/traceability.md moves its Revision from 1.340 to 1.343, not by one step",
    ],
    adds: [
      "spec/README.md gained 4 Change History entries since phase_base, not one: 1.425, 1.424, 1.423, 1.422",
      "spec/README.md moves its Revision from 1.421 to 1.425, not by one step",
      "spec/traceability.md gained 4 Change History entries since phase_base, not one: 1.344, 1.343, 1.342, 1.341",
      "spec/traceability.md moves its Revision from 1.340 to 1.344, not by one step",
      "spec/README.md:<n> adds a row for CCR-QD-491, which is not a reserved id",
      "spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/decisions/index.yaml:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for ADR-QD-212, which is not a reserved id",
    ],
  }),
  reconciled("97-check.mjs records --close", SUBJECT.decision, {
    drops: [
      "spec/README.md gained 2 Change History entries since phase_base, not one: 1.424, 1.423",
      "spec/README.md moves its Revision from 1.422 to 1.424, not by one step",
      "spec/traceability.md gained 2 Change History entries since phase_base, not one: 1.343, 1.342",
      "spec/traceability.md moves its Revision from 1.341 to 1.343, not by one step",
      "pnpm spec:verify:strict exits 1: ELIFECYCLE  Command failed with exit code 1.",
    ],
    adds: [
      "spec/README.md gained 3 Change History entries since phase_base, not one: 1.425, 1.424, 1.423",
      "spec/README.md moves its Revision from 1.422 to 1.425, not by one step",
      "spec/traceability.md gained 3 Change History entries since phase_base, not one: 1.344, 1.343, 1.342",
      "spec/traceability.md moves its Revision from 1.341 to 1.344, not by one step",
      "spec/README.md:<n> adds a row for CCR-QD-491, which is not a reserved id",
      "spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/decisions/index.yaml:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for ADR-QD-212, which is not a reserved id",
      "the CCR-QD-489 row does not list spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md, a document changed since phase_base",
    ],
  }),
  reconciled("98-check.mjs records --close", SUBJECT.decision, {
    adds: [
      "spec/README.md gained 2 Change History entries since phase_base, not one: 1.425, 1.424",
      "spec/README.md moves its Revision from 1.423 to 1.425, not by one step",
      "spec/traceability.md gained 2 Change History entries since phase_base, not one: 1.344, 1.343",
      "spec/traceability.md moves its Revision from 1.342 to 1.344, not by one step",
      "spec/README.md:<n> adds a row for CCR-QD-491, which is not a reserved id",
      "spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/decisions/index.yaml:<n> defines ADR-QD-212, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for ADR-QD-212, which is not a reserved id",
      "spec/README.md changed since phase_base and gained 2 Change History entries, not one",
      "spec/traceability.md changed since phase_base and gained 2 Change History entries, not one",
    ],
  }),
  // 8e982f5d docs(99-13): note the decisions the phase amends
  reconciled("94-check.mjs records", SUBJECT.amendedNotes, {
    adds: [
      "spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** The placeholders stay private. Each is bu",
      "spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A row states where its default speaks, ho",
      "spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A notice hands the box three props: the n",
    ],
  }),
  reconciled("96-check.mjs records", SUBJECT.amendedNotes, {
    adds: [
      "spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** The placeholders stay private. Each is bu",
      "spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A row states where its default speaks, ho",
      "spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A notice hands the box three props: the n",
    ],
  }),
  reconciled("97-check.mjs records --close", SUBJECT.amendedNotes, {
    adds: [
      "spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** The placeholders stay private. Each is bu",
      "spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A row states where its default speaks, ho",
      "spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A notice hands the box three props: the n",
      "the CCR-QD-489 row does not list spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md, a document changed since phase_base",
      "the CCR-QD-489 row does not list spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md, a document changed since phase_base",
      "the CCR-QD-489 row does not list spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md, a document changed since phase_base",
    ],
  }),
  reconciled("98-check.mjs records --close", SUBJECT.amendedNotes, {
    adds: [
      "spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** The placeholders stay private. Each is bu",
      "spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A row states where its default speaks, ho",
      "spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md:<n> opens a dated note that is not exactly its record shape: > **Note (2026-11-30, ADR-QD-212, CCR-QD-491).** A notice hands the box three props: the n",
    ],
  }),
  // 4173268a docs(99-13): state the small finds' behaviours and invariants
  reconciled("93-check.mjs records", SUBJECT.records, {
    drops: [
      "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
      "spec/invariants.md gained 6 Change History entries since phase_base, not one: 1.243, 1.242, 1.241, 1.240, 1.239, 1.238",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
    ],
    adds: [
      "spec/behaviors/06-services.md gained 3 Change History entries since phase_base, not one: 1.27, 1.26, 1.25",
      "spec/behaviors/09-react.md gained 2 Change History entries since phase_base, not one: 3.26, 3.25",
      "spec/behaviors/19-hydration.md gained 2 Change History entries since phase_base, not one: 1.33, 1.32",
      "spec/behaviors/19-hydration.md: the note is dated 2026-11-27, the revision 1.33 is dated 2026-11-30",
      "spec/behaviors/19-hydration.md: the note is dated 2026-11-27, the revision 1.33 is dated 2026-11-30",
      "spec/behaviors/19-hydration.md: the note is dated 2026-11-27, the revision 1.33 is dated 2026-11-30",
      "spec/behaviors/19-hydration.md: the note is dated 2026-11-27, the revision 1.33 is dated 2026-11-30",
      "spec/behaviors/28-devtools-screens.md gained 2 Change History entries since phase_base, not one: 1.86, 1.85",
      "spec/invariants.md gained 7 Change History entries since phase_base, not one: 1.244, 1.243, 1.242, 1.241, 1.240, 1.239, 1.238",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
    ],
  }),
  reconciled("94-check.mjs records", SUBJECT.records, {
    drops: [
      "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
      "spec/invariants.md gained 5 Change History entries since phase_base, not one: 1.243, 1.242, 1.241, 1.240, 1.239",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>",
    ],
    adds: [
      "spec/behaviors/06-services.md gained 3 Change History entries since phase_base, not one: 1.27, 1.26, 1.25",
      "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing gave the row's leaf as the",
      "spec/behaviors/09-react.md gained 2 Change History entries since phase_base, not one: 3.26, 3.25",
      "spec/behaviors/09-react.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The requirement said a row states \"whe",
      "spec/behaviors/19-hydration.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The title read \"Each reporter is resol",
      "spec/behaviors/19-hydration.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The first requirement listed \"`Initial",
      "spec/behaviors/28-devtools-screens.md gained 2 Change History entries since phase_base, not one: 1.86, 1.85",
      "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing was \"interface StoppedBoxP",
      "spec/invariants.md gained 6 Change History entries since phase_base, not one: 1.244, 1.243, 1.242, 1.241, 1.240, 1.239",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The statement said a row states \"when",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.244 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n> defines BEH-QD-835, which is not a reserved id",
      "spec/behaviors/09-react.md:<n> defines BEH-QD-831, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-695, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-832, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-833, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-834, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-443, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-444, which is not a reserved id",
    ],
  }),
  reconciled("96-check.mjs records", SUBJECT.records, {
    drops: [
      "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
      "spec/behaviors/06-services.md moves its Revision from 1.24 to 1.26, not by one step",
      "spec/invariants.md gained 3 Change History entries since phase_base, not one: 1.243, 1.242, 1.241",
      "spec/invariants.md moves its Revision from 1.240 to 1.243, not by one step",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
    ],
    adds: [
      "spec/behaviors/06-services.md gained 3 Change History entries since phase_base, not one: 1.27, 1.26, 1.25",
      "spec/behaviors/06-services.md moves its Revision from 1.24 to 1.27, not by one step",
      "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing gave the row's leaf as the",
      "spec/behaviors/09-react.md gained 2 Change History entries since phase_base, not one: 3.26, 3.25",
      "spec/behaviors/09-react.md moves its Revision from 3.24 to 3.26, not by one step",
      "spec/behaviors/09-react.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The requirement said a row states \"whe",
      "spec/behaviors/09-react.md:<n>: the note is dated 2026-11-28, the revision 3.26 is dated 2026-11-30",
      "spec/behaviors/19-hydration.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The title read \"Each reporter is resol",
      "spec/behaviors/19-hydration.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The first requirement listed \"`Initial",
      "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing was \"interface StoppedBoxP",
      "spec/invariants.md gained 4 Change History entries since phase_base, not one: 1.244, 1.243, 1.242, 1.241",
      "spec/invariants.md moves its Revision from 1.240 to 1.244, not by one step",
      "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The statement said a row states \"when",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.244 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n> defines BEH-QD-835, which is not a reserved id",
      "spec/behaviors/09-react.md:<n> defines BEH-QD-831, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-695, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-832, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-833, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-834, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-443, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-444, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-831, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-832, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-833, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-834, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-835, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for INV-QD-443, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for INV-QD-444, which is not a reserved id",
    ],
  }),
  reconciled("97-check.mjs records --close", SUBJECT.records, {
    drops: [
      "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25",
      "spec/behaviors/06-services.md moves its Revision from 1.24 to 1.26, not by one step",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>",
      "spec/invariants.md gained 2 Change History entries since phase_base, not one: 1.243, 1.242",
      "spec/invariants.md moves its Revision from 1.241 to 1.243, not by one step",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>",
    ],
    adds: [
      "spec/behaviors/06-services.md gained 3 Change History entries since phase_base, not one: 1.27, 1.26, 1.25",
      "spec/behaviors/06-services.md moves its Revision from 1.24 to 1.27, not by one step",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.27 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.27 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.27 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing gave the row's leaf as the",
      "spec/behaviors/09-react.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The requirement said a row states \"whe",
      "spec/behaviors/19-hydration.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The title read \"Each reporter is resol",
      "spec/behaviors/19-hydration.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The first requirement listed \"`Initial",
      "spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing was \"interface StoppedBoxP",
      "spec/invariants.md gained 3 Change History entries since phase_base, not one: 1.244, 1.243, 1.242",
      "spec/invariants.md moves its Revision from 1.241 to 1.244, not by one step",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The statement said a row states \"when",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.244 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n> defines BEH-QD-835, which is not a reserved id",
      "spec/behaviors/09-react.md:<n> defines BEH-QD-831, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-695, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-832, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-833, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-834, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-443, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-444, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-831, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-832, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-833, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-834, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-835, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for INV-QD-443, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for INV-QD-444, which is not a reserved id",
      "the CCR-QD-489 row does not list spec/behaviors/09-react.md, a document changed since phase_base",
      "the CCR-QD-489 row does not list spec/behaviors/19-hydration.md, a document changed since phase_base",
      "the CCR-QD-489 row does not list spec/behaviors/28-devtools-screens.md, a document changed since phase_base",
    ],
  }),
  reconciled("98-check.mjs records --close", SUBJECT.records, {
    adds: [
      "spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.27, 1.26",
      "spec/behaviors/06-services.md moves its Revision from 1.25 to 1.27, not by one step",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-29, the revision 1.27 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-29, the revision 1.27 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-29, the revision 1.27 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n>: the note is dated 2026-11-29, the revision 1.27 is dated 2026-11-30",
      "spec/invariants.md gained 2 Change History entries since phase_base, not one: 1.244, 1.243",
      "spec/invariants.md moves its Revision from 1.242 to 1.244, not by one step",
      "spec/invariants.md:<n>: the note is dated 2026-11-29, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-29, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-29, the revision 1.244 is dated 2026-11-30",
      "spec/invariants.md:<n>: the note is dated 2026-11-29, the revision 1.244 is dated 2026-11-30",
      "spec/behaviors/06-services.md:<n> defines BEH-QD-835, which is not a reserved id",
      "spec/behaviors/09-react.md:<n> defines BEH-QD-831, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-695, which is not a reserved id",
      "spec/behaviors/19-hydration.md:<n> defines BEH-QD-832, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-833, which is not a reserved id",
      "spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-834, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-443, which is not a reserved id",
      "spec/invariants.md:<n> defines INV-QD-444, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-831, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-832, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-833, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-834, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for BEH-QD-835, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for INV-QD-443, which is not a reserved id",
      "spec/traceability.md:<n> adds a row for INV-QD-444, which is not a reserved id",
      "spec/behaviors/06-services.md changed since phase_base and gained 2 Change History entries, not one",
      "spec/invariants.md changed since phase_base and gained 2 Change History entries, not one",
    ],
  }),
  // The review fixes: each line a review fix moves, measured on a clone of that fix's commit with the whole output read, and keyed
  // on its subject (`REVIEW_SUBJECT`).
  // 336c0eed, 2562040b and c07ac920 edit the doc comments of the two judgements, and c07ac920 their guarded reads too.
  ...[REVIEW_SUBJECT.inlineLeaf, REVIEW_SUBJECT.compileError, REVIEW_SUBJECT.guardedMembers].map((subject) =>
    move("98-check.mjs unchanged", subject, {
      adds: [allowanceBroken("packages/core/src/DecisionHistory.ts", subject), allowanceBroken("packages/core/src/SignatureHistory.ts", subject)],
      why: "DecisionHistory.ts and SignatureHistory.ts are allowed only to the slice's two commits and the keyed landing, and the review fix changes both",
    }),
  ),
  // 35d73390 adds packages/devtools/test/model/SharedSnapshot.test.ts.
  move("95-check.mjs comments", [SUBJECT.snapshotRows, SUBJECT.noticeRows, REVIEW_SUBJECT.frozenStarts], {
    line: "comments --stage memo: 220 files name no symbol a commit up to memo removes",
    why: "SharedSnapshot.test.ts is a third new file under packages/devtools/test, beside the two the phase's pin commits add",
  }),
  move("98-check.mjs rows --close", REVIEW_SUBJECT.frozenStarts, {
    adds: gainedTitles98("SharedSnapshot.test.ts", [
      "a snapshot shared by every store that starts from it",
      "a write to the default-bound empty timeline throws, and the next store starts empty at the default bound",
      "a write to the diagnostics Starting snapshot throws, and the next feed handed options still starts from it",
    ]),
    why: "SharedSnapshot.test.ts is a test file added since 1e791b03, so its titles are titles a file gained that 98-ROWS.md does not list",
  }),
  // c07ac920 declares the guarded read's record type in PortKey.ts.
  ...["97-check.mjs unchanged", "98-check.mjs unchanged"].map((label) =>
    move(label, REVIEW_SUBJECT.guardedMembers, { adds: ["packages/core/src/PortKey.ts differs from phase_base"], why: "PortKey.ts has no allowance, and the review fix declares the record type each guarded read satisfies there" }),
  ),
  // 2c0f22ea freezes the shared snapshots and every value they hold.
  move("85-check.mjs no-react-in-model", REVIEW_SUBJECT.deepFreeze, {
    adds: [`${NOT_PURE}: Object.freeze(UNWIRED);`, `${NOT_PURE}: Object.freeze(PENDING);`],
    why: "HydrationView.ts freezes UNWIRED and PENDING in two module-scope statements after their declarations, which kindOf reads as other",
  }),
  ...["97-check.mjs unchanged", "98-check.mjs unchanged"].map((label) =>
    move(label, REVIEW_SUBJECT.deepFreeze, { adds: ["packages/devtools/src/model/Diagnostics.ts differs from phase_base"], why: "Diagnostics.ts has no allowance, and the review fix freezes noDiagnostics there, with its wiring and its activity" }),
  ),
  move("98-check.mjs rows --close", REVIEW_SUBJECT.deepFreeze, {
    adds: gainedTitles98("SharedSnapshot.test.ts", [
      "a write to the diagnostics Off snapshot throws, and the next built feed still starts from it",
      "a write to the timeline's reading status or a nullary hydration view throws, and the next reader shows it unchanged",
    ]),
    why: "the review fix adds two titles to SharedSnapshot.test.ts, a test file added since 1e791b03 that 98-ROWS.md does not list",
  }),
];

/** The rows the runs must print when the subjects `have` exist: the ledger with every move of those subjects applied. */
const COMPUTED = (have) => resolve(LEDGER, MOVES, have);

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

/**
 * The evidence tokens each plan of Phase 98 holds seen failing, as its `close` runs them: every `### <token>:` block under each
 * `## Plan NN` of `98-RED-EVIDENCE.md`, read as its `parseEvidence` reads them, one run per plan.
 */
const EVIDENCE_98 = [
  ["05", ["base", "commit", "unchanged", "trailers", "stray", "scan-ids", "scan-forbidden", "circular", "net-held", "rows", "rows-removed-assertion", "shape", "names", "typing", "bench", "landed", "proof", "records", "records-decider-field", "records-sweep", "close", "variant", "seen-failing", "evidence", "scratch-clean"]],
  ["06", ["earlier-subject", "earlier-fixed-row", "earlier-computed-unkeyed"]],
  ["09", ["pin-relationship", "pin-custom", "pin-signature", "pin-any-acted", "pin-results", "subject-hit-span", "scope-ignored", "red"]],
  ["10", ["k", "l"]],
  ["12", ["d", "f", "g", "h", "j", "i", "m-slice"]],
  ["14", ["m-keyed"]],
];
/** The modes of `98-check.mjs` that are run, in the order its `close` runs them (see the header). */
const MODES_98 = ["base", "unchanged", "net-held", "rows --close", "shape", "names", "typing --variant packages/core/test/PortAccess.tst.ts", "records --close"];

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
  ...MODES_98.map((m) => mk("p98", "98-check.mjs", ...m.split(" "))),
  ...EVIDENCE_98.map(([plan, tokens]) => ({ ...mk("p98", "98-check.mjs", "evidence", "--plan", plan, ...tokens), label: `98-check.mjs evidence --plan ${plan}` })),
  ...["98-check.mjs", "98-mutation.mjs", "98-earlier-checks.mjs"].map((f) => mk("p98", f, "--self-test")),
];


/**
 * What each run prints at phase_base, keyed by its label: Phase 98's ledger with every move of its commits and its review fixes
 * applied for Phases 85 to 97 (each row matched by `--measure` on a clone of phase_base), and `--measure`'s own output for Phase 98.
 */
const LEDGER = [
  { label: "85-check.mjs no-react-in-model", exit: 0, line: "no-react-in-model: the hydration view is pure, and no model file imports React" },
  { label: "85-check.mjs three-predicates", exit: 1, reasons: true, set: ["packages/devtools/src/model/DockModel.ts: the questions guard \"supplied === undefined && isUnsampled(\" appears 0 times, not once","packages/devtools/src/model/DockModel.ts:<n> calls isUnsampled outside the guard and outside a module-scope function declaration"] },
  { label: "85-check.mjs panel-decides-nothing", exit: 0, line: "panel-decides-nothing: the panel renders the hydration view and decides nothing" },
  { label: "85-check.mjs frame-reads-status", exit: 0, line: "frame-reads-status: the dock frame reads the poll's status alone" },
  { label: "85-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "85-check.mjs records --close", exit: 0, line: "records: the pinned-by lists name tests that exist, and every reserved record is written" },
  { label: "86-check.mjs owner-shape", exit: 0, line: "owner-shape: the registry's lifetime is kept by one React-free module" },
  { label: "86-check.mjs provider-forwards-only", exit: 0, line: "provider-forwards-only: the provider builds the owner once and only forwards to it" },
  { label: "86-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "86-check.mjs records --close", exit: 0, line: "records: the pinned-by lists name tests that exist, and every reserved record is written" },
  { label: "86-pinned-check.mjs", exit: 1, reasons: true, set: ["packages/react/src/RegistryLease.ts is reported as M against its base, not unchanged","packages/react/test/DecisionOutcome.test.ts is reported as M against its base, not unchanged","packages/react/test/DecisionOutcome.tst.ts is reported as M against its base, not unchanged","packages/react/test/DeveloperSignalReporters.test.tsx is reported as M against its base, not unchanged","packages/react/test/GateRegistration.characterisation.test.tsx is reported as M against its base, not unchanged","packages/react/test/GateRegistry.store.test.ts is reported as M against its base, not unchanged","packages/react/test/GateRegistry.test.tsx is reported as M against its base, not unchanged","packages/react/test/GateWriter.reconcile.test.ts is reported as M against its base, not unchanged","packages/react/test/GateWriter.test.tsx is reported as M against its base, not unchanged","packages/react/test/Hydration.lifetime.test.ts is reported as M against its base, not unchanged","packages/react/test/Hydration.test.ts is reported as M against its base, not unchanged","packages/react/test/Hydration.tst.ts is reported as M against its base, not unchanged","packages/react/test/HydrationCounts.test.ts is reported as M against its base, not unchanged","packages/react/test/HydrationDropEvents.test.ts was deleted","packages/react/test/HydrationEngine.test.ts is reported as M against its base, not unchanged","packages/react/test/HydrationEvent.test.ts is reported as M against its base, not unchanged","packages/react/test/HydrationPayload.test.ts is reported as M against its base, not unchanged","packages/react/test/HydrationSeedFields.test.ts is reported as M against its base, not unchanged","packages/react/test/QadiAtoms.test.ts is reported as M against its base, not unchanged","packages/react/test/QadiProvider.tst.ts is reported as M against its base, not unchanged","packages/react/test/ServerRender.test.tsx is reported as M against its base, not unchanged","packages/react/test/UntrustedSeams.test.ts is reported as M against its base, not unchanged","packages/react/test/support/gates.ts is reported as M against its base, not unchanged","packages/react/test/support/trees.tsx is reported as M against its base, not unchanged","packages/react/test/v4-reactivity-smoke.test.ts is reported as M against its base, not unchanged","packages/react/test/GateWriter.reconcile.tst.ts is reported as M against its base, not unchanged"] },
  { label: "85-check.mjs --self-test", exit: 0, line: "self-test: 245 passed" },
  { label: "85-pinned-check.mjs --self-test", exit: 0, line: "self-test: 37 passed" },
  { label: "85-mutation.mjs --self-test", exit: 0, line: "self-test: 57 passed" },
  { label: "85-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 17 passed" },
  { label: "86-check.mjs --self-test", exit: 0, line: "self-test: 262 passed" },
  { label: "86-pinned-check.mjs --self-test", exit: 0, line: "self-test: 18 passed" },
  { label: "86-mutation.mjs --self-test", exit: 0, line: "self-test: 64 passed" },
  { label: "86-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 21 passed" },
  { label: "87-check.mjs stated-run-shape", exit: 0, line: "stated-run-shape: StatedRun.ts is the one run that states its stop" },
  { label: "87-check.mjs prologue-shape", exit: 1, reasons: true, set: ["packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls held(","packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls hold("] },
  { label: "87-check.mjs feeds-supply-only-engine", exit: 0, line: "feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine" },
  { label: "87-check.mjs session-stop", exit: 0, line: "session-stop: the session starts its runs through the stated run" },
  { label: "87-check.mjs simulator-pre", exit: 0, line: "simulator-pre: the broken-run box is a labelled preformatted block" },
  { label: "87-check.mjs onfailure-gone", exit: 0, line: "onfailure-gone: no failure hook remains" },
  { label: "87-check.mjs built-feeds-once", exit: 0, line: "built-feeds-once: test/builtFeeds.ts builds and configures through one helper" },
  { label: "87-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "87-pinned-check.mjs", exit: 1, reasons: true, set: ["packages/devtools/test/helpers.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>","packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>","packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>","packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>","packages/devtools/test/react/DiagnosticsNotice.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/TimelineNotice.test.tsx: differs from its base text at line <n>","packages/devtools/test/surface.tst.ts: differs from its base text at line <n>","packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>"] },
  { label: "87-check.mjs --self-test", exit: 0, line: "self-test: 301 passed" },
  { label: "87-pinned-check.mjs --self-test", exit: 0, line: "self-test: 35 passed" },
  { label: "87-mutation.mjs --self-test", exit: 0, line: "self-test: 103 passed" },
  { label: "87-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 21 passed" },
  { label: "88-check.mjs box-keys-itself", exit: 0, line: "box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole" },
  { label: "88-check.mjs ledger-module", exit: 0, line: "ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook" },
  { label: "88-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "88-pinned-check.mjs", exit: 1, reasons: true, set: ["packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>","packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>","packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>","packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>","packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>","packages/devtools/src/index.ts: differs from its base text at line <n>","packages/devtools/src/react/index.ts: differs from its base text at line <n>","packages/devtools/test/surface.tst.ts: differs from its base text before the region stop-ledger-refusals, at line <n>","packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>"] },
  { label: "88-check.mjs --self-test", exit: 0, line: "self-test: 302 passed" },
  { label: "88-pinned-check.mjs --self-test", exit: 0, line: "self-test: 38 passed" },
  { label: "88-mutation.mjs --self-test", exit: 0, line: "self-test: 68 passed" },
  { label: "88-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 46 passed" },
  { label: "89-check.mjs entry-points-first", exit: 0, line: "entry-points-first: archiveAuditTrail, verifySequenceIntegrity, planRetention, planPurge each admit the batch first; planPurge does not call planRetention; verifiedArchiveFacts takes AdmittedRows" },
  { label: "89-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "89-pinned-check.mjs", exit: 1, reasons: true, set: ["packages/audit/src/CodecMade.ts was deleted","packages/audit/src/SequenceIntegrity.ts was deleted","packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>","packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>","packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>","packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>","packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>","packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>","packages/audit/src/index.ts: differs from its base text at line <n>","packages/audit/test/ForeignRows.test.ts: the text between regions differs from its base text at line <n> (between importHostBatch and importFaults)","packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region header occurs 0 times at the base, not once (\" * is held byte for byte from the commit that adds it, except the refused-rows span block, the direct\")","packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region import occurs 0 times at the base, not once (\"import { verifiedArchiveFacts } from \\\"../src/ArchiveFacts.ts\\\";\")","packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region factsFailure occurs 0 times at the base, not once (\"const factsFailure = (entries: ReadonlyArray<AuditEntry>) =>\")","packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region spanFlips occurs 0 times at the base, not once (\"describe(\\\"the sequence span on refused rows\\\", () => {\")","packages/audit/test/HostBatch.tst.ts: anchor of region pinWords occurs 0 times at the base, not once (\" * only. Every pin is a positive `toBe` or a `not.toBeAssignableTo`, never a callable pin, so none of them depends on how\")"] },
  { label: "89-check.mjs --self-test", exit: 0, line: "self-test: 381 passed" },
  { label: "89-pinned-check.mjs --self-test", exit: 0, line: "self-test: 57 passed" },
  { label: "89-mutation.mjs --self-test", exit: 0, line: "self-test: 92 passed" },
  { label: "89-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 47 passed" },
  { label: "90-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "90-check.mjs scoped-route derived", exit: 0, line: "scoped-route derived: the scoped read is derived from the leaf rows and routed on each port's need" },
  { label: "90-check.mjs scoped-route route", exit: 0, line: "scoped-route route: the scoped read is derived from the leaf rows and routed on each port's need" },
  { label: "90-pinned-check.mjs", exit: 1, reasons: true, set: ["features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>","packages/core/test/PortRemote.test.ts: differs from its base text at line <n>","packages/core/test/PortSpan.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>","packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>","packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>","packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>","packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>","packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>","packages/devtools/test/surface.tst.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>","packages/core/test/PortName.tst.ts: differs from its base text at line <n>","packages/core/test/PortDescription.test.ts: differs from its base text at line <n>","packages/core/src/LeafNeeds.ts: differs from its base text at line <n>","packages/core/src/ScopedLeaf.ts: differs from its base text at line <n>","packages/core/test/PortFacts.characterisation.test.ts: added by a commit other than the one that may add it","packages/core/test/PortFacts.tst.ts: added by a commit other than the one that may add it","packages/core/test/PortFacts.review.tst.ts: added by a commit other than the one that may add it","packages/core/test/PortFacts.review.test.ts: added by a commit other than the one that may add it","packages/core/test/PortAccess.tst.ts: differs from its base text at line <n>","packages/http/test/QadiHttpError.test.ts: differs from its base text at line <n>","packages/core/test/SinkCodec.test.ts: differs from its base text at line <n>","features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line <n>","packages/core/test/PortAccess.test.ts: differs from its base text at line <n>"] },
  { label: "90-pinned-check.mjs --all-applied", exit: 1, reasons: true, set: ["features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>","packages/core/test/PortRemote.test.ts: differs from its base text at line <n>","packages/core/test/PortSpan.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>","packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>","packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>","packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>","packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>","packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>","packages/devtools/test/surface.tst.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>","packages/core/test/PortName.tst.ts: differs from its base text at line <n>","packages/core/test/PortDescription.test.ts: differs from its base text at line <n>","packages/core/src/LeafNeeds.ts: differs from its base text at line <n>","packages/core/src/ScopedLeaf.ts: differs from its base text at line <n>","packages/core/test/PortFacts.characterisation.test.ts: added by a commit other than the one that may add it","packages/core/test/PortFacts.tst.ts: added by a commit other than the one that may add it","packages/core/bench/Evaluate.bench.ts: no commit has the subject: test(90-06): add the scoped-heavy bench workloads","packages/core/test/PortFacts.review.tst.ts: added by a commit other than the one that may add it","packages/core/test/PortFacts.review.test.ts: added by a commit other than the one that may add it","packages/core/test/PortAccess.tst.ts: differs from its base text at line <n>","packages/http/test/QadiHttpError.test.ts: differs from its base text at line <n>","packages/core/test/SinkCodec.test.ts: differs from its base text at line <n>","features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line <n>","packages/core/test/PortAccess.test.ts: differs from its base text at line <n>"] },
  { label: "90-check.mjs --self-test", exit: 0, line: "self-test: 543 passed" },
  { label: "90-pinned-check.mjs --self-test", exit: 0, line: "self-test: passed" },
  { label: "90-mutation.mjs --self-test", exit: 0, line: "self-test: 105 passed" },
  { label: "90-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 77 passed" },
  { label: "91-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "91-check.mjs barrels --text", exit: 0, line: "barrels: 3 barrels are named per module" },
  { label: "91-check.mjs rule", exit: 0, line: "rule: the named-barrel rule governs the five barrels and no live old rule name remains" },
  { label: "91-pinned-check.mjs", exit: 1, reasons: true, set: ["packages/react/test/HydrationDropEvents.test.ts was deleted","features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>","packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>","packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>","packages/audit/test/HostBatch.tst.ts: differs from its base text at line <n>","packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>","packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>","packages/core/test/PortFacts.characterisation.test.ts: differs from its base text at line <n>","packages/core/test/PortRemote.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>","packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>","packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>","packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>","packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>","packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>","packages/devtools/test/surface.tst.ts: differs from its base text at line <n>","packages/react/test/GateWriter.reconcile.tst.ts: differs from its base text at line <n>","packages/react/test/HydrationEngine.test.ts: differs from its base text at line <n>","packages/react/test/HydrationEvent.test.ts: differs from its base text at line <n>","packages/react/test/HydrationSeedFields.test.ts: differs from its base text at line <n>","packages/react/test/v4-reactivity-smoke.test.ts: differs from its base text at line <n>","packages/core/test/surface.test.ts: added by a commit other than the one that may add it","packages/react/test/surface.test.ts: added by a commit other than the one that may add it","packages/audit/test/surface.test.ts: added by a commit other than the one that may add it","packages/react/test/HydrationTarget.tst.ts: added by a commit other than the one that may add it","packages/react/test/DecisionOutcome.tst.ts: differs from its base text at line <n>","packages/react/test/DeveloperSignalReporters.test.tsx: differs from its base text at line <n>","packages/react/test/GateRegistration.characterisation.test.tsx: differs from its base text at line <n>","packages/react/test/GateRegistry.store.test.ts: differs from its base text at line <n>","packages/react/test/GateRegistry.test.tsx: differs from its base text at line <n>","packages/react/test/GateWriter.reconcile.test.ts: differs from its base text at line <n>","packages/react/test/GateWriter.test.tsx: differs from its base text at line <n>","packages/react/test/QadiProvider.tst.ts: differs from its base text at line <n>","packages/react/test/support/gates.ts: differs from its base text at line <n>","packages/react/test/support/trees.tsx: differs from its base text at line <n>","packages/audit/test/AdmissionOrder.characterisation.test.ts: differs from its base text at line <n>","packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>","packages/audit/test/BatchReadOnce.test.ts: differs from its base text at line <n>","packages/audit/test/ForeignRows.test.ts: differs from its base text at line <n>","packages/audit/test/RowListAdmission.test.ts: differs from its base text at line <n>","packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>","packages/react/test/DecisionOutcome.test.ts: differs from its base text at line <n>","packages/react/test/Hydration.lifetime.test.ts: differs from its base text at line <n>","packages/react/test/Hydration.test.ts: differs from its base text at line <n>","packages/react/test/Hydration.tst.ts: differs from its base text at line <n>","packages/react/test/HydrationCounts.test.ts: differs from its base text at line <n>","packages/react/test/HydrationPayload.test.ts: differs from its base text at line <n>","packages/react/test/QadiAtoms.test.ts: differs from its base text at line <n>","packages/react/test/UntrustedSeams.test.ts: differs from its base text at line <n>","packages/core/test/PortSpan.test.ts: differs from its base text at line <n>","packages/react/src/QadiProvider.tsx: differs from its base text at line <n>","packages/react/test/ServerRender.test.tsx: differs from its base text at line <n>","packages/devtools/src/index.ts: differs from its base text at line <n>","packages/devtools/src/react/index.ts: differs from its base text at line <n>","packages/react/test/DecisionOutcome.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/DeveloperSignalReporters.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateRegistration.characterisation.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateRegistry.store.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateRegistry.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.reconcile.test.ts: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.reconcile.test.ts: changed by 3e3308db12 \"test(96-09): pin that a changed kind re-registers across the wrap fact\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.reconcile.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.test.tsx: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/QadiProvider.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/support/gates.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/support/trees.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/DecisionOutcome.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/Hydration.lifetime.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/Hydration.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/Hydration.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/HydrationCounts.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/HydrationPayload.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/QadiAtoms.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/UntrustedSeams.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/src/RegistryLease.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"docs(91-19): name the registry lease's one caller\" may)","packages/audit/src/SequenceIntegrity.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/AdmissionOrder.characterisation.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/AuditArchive.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/BatchReadOnce.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/ForeignRows.test.ts: changed by ec39a859f1 \"test(94): assert that a good row is still admitted after a refusal\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/ForeignRows.test.ts: changed by 852d3e60a7 \"test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/ForeignRows.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/SequenceIntegrity.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/src/index.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-09): name the audit barrel's exports per module\" or \"refactor(91-12): fold the sequence check's public home into the archive facts\" or \"fix(91-review): state the edits a public name needs in each barrel's header\" may)","packages/core/test/PortSpan.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 90's pinned check holds it (only \"refactor(91-10): fold the port span decoder into the span machinery\" may)","packages/core/bench/Evaluate.bench.ts: differs from its base text at line <n>","packages/core/test/PortAccess.tst.ts: differs from its base text at line <n>","packages/http/test/QadiHttpError.test.ts: differs from its base text at line <n>","packages/core/test/SinkCodec.test.ts: differs from its base text at line <n>","features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line <n>","packages/core/test/PortAccess.test.ts: differs from its base text at line <n>"] },
  { label: "91-pinned-check.mjs --all-applied", exit: 1, reasons: true, set: ["packages/react/test/HydrationDropEvents.test.ts was deleted","features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>","packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>","packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>","packages/audit/test/HostBatch.tst.ts: differs from its base text at line <n>","packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>","packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.test.ts: differs from its base text at line <n>","packages/core/test/DecisionHistory.tst.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.test.ts: differs from its base text at line <n>","packages/core/test/LeafNeeds.tst.ts: differs from its base text at line <n>","packages/core/test/PortFacts.characterisation.test.ts: differs from its base text at line <n>","packages/core/test/PortRemote.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.test.ts: differs from its base text at line <n>","packages/core/test/SignatureHistory.tst.ts: differs from its base text at line <n>","packages/core/test/fixtureJudgement.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>","packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>","packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>","packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>","packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>","packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>","packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>","packages/devtools/test/surface.tst.ts: differs from its base text at line <n>","packages/react/test/GateWriter.reconcile.tst.ts: differs from its base text at line <n>","packages/react/test/HydrationEngine.test.ts: differs from its base text at line <n>","packages/react/test/HydrationEvent.test.ts: differs from its base text at line <n>","packages/react/test/HydrationSeedFields.test.ts: differs from its base text at line <n>","packages/react/test/v4-reactivity-smoke.test.ts: differs from its base text at line <n>","packages/core/test/surface.test.ts: added by a commit other than the one that may add it","packages/react/test/surface.test.ts: added by a commit other than the one that may add it","packages/audit/test/surface.test.ts: added by a commit other than the one that may add it","packages/react/test/HydrationTarget.tst.ts: added by a commit other than the one that may add it","packages/react/test/DecisionOutcome.tst.ts: differs from its base text at line <n>","packages/react/test/DeveloperSignalReporters.test.tsx: differs from its base text at line <n>","packages/react/test/GateRegistration.characterisation.test.tsx: differs from its base text at line <n>","packages/react/test/GateRegistry.store.test.ts: differs from its base text at line <n>","packages/react/test/GateRegistry.test.tsx: differs from its base text at line <n>","packages/react/test/GateWriter.reconcile.test.ts: differs from its base text at line <n>","packages/react/test/GateWriter.test.tsx: differs from its base text at line <n>","packages/react/test/QadiProvider.tst.ts: differs from its base text at line <n>","packages/react/test/support/gates.ts: differs from its base text at line <n>","packages/react/test/support/trees.tsx: differs from its base text at line <n>","packages/audit/test/AdmissionOrder.characterisation.test.ts: differs from its base text at line <n>","packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>","packages/audit/test/BatchReadOnce.test.ts: differs from its base text at line <n>","packages/audit/test/ForeignRows.test.ts: differs from its base text at line <n>","packages/audit/test/RowListAdmission.test.ts: differs from its base text at line <n>","packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>","packages/react/test/DecisionOutcome.test.ts: differs from its base text at line <n>","packages/react/test/Hydration.lifetime.test.ts: differs from its base text at line <n>","packages/react/test/Hydration.test.ts: differs from its base text at line <n>","packages/react/test/Hydration.tst.ts: differs from its base text at line <n>","packages/react/test/HydrationCounts.test.ts: differs from its base text at line <n>","packages/react/test/HydrationPayload.test.ts: differs from its base text at line <n>","packages/react/test/QadiAtoms.test.ts: differs from its base text at line <n>","packages/react/test/UntrustedSeams.test.ts: differs from its base text at line <n>","packages/core/test/PortSpan.test.ts: differs from its base text at line <n>","packages/react/src/QadiProvider.tsx: differs from its base text at line <n>","packages/react/test/ServerRender.test.tsx: differs from its base text at line <n>","packages/devtools/src/index.ts: differs from its base text at line <n>","packages/devtools/src/react/index.ts: differs from its base text at line <n>","packages/react/test/DecisionOutcome.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/DeveloperSignalReporters.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateRegistration.characterisation.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateRegistry.store.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateRegistry.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.reconcile.test.ts: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.reconcile.test.ts: changed by 3e3308db12 \"test(96-09): pin that a changed kind re-registers across the wrap fact\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.reconcile.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.test.tsx: changed by f0ae52681a \"refactor(96-14): derive a gate's wrap fact from its kind\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/GateWriter.test.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/QadiProvider.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/support/gates.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/support/trees.tsx: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)","packages/react/test/DecisionOutcome.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/Hydration.lifetime.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/Hydration.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/Hydration.tst.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/HydrationCounts.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/HydrationPayload.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/QadiAtoms.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/test/UntrustedSeams.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-13): fold the hydration entry points into the hydration engine\" may)","packages/react/src/RegistryLease.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"docs(91-19): name the registry lease's one caller\" may)","packages/audit/src/SequenceIntegrity.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/AdmissionOrder.characterisation.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/AuditArchive.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/BatchReadOnce.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/ForeignRows.test.ts: changed by ec39a859f1 \"test(94): assert that a good row is still admitted after a refusal\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/ForeignRows.test.ts: changed by 852d3e60a7 \"test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/ForeignRows.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/test/SequenceIntegrity.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)","packages/audit/src/index.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-09): name the audit barrel's exports per module\" or \"refactor(91-12): fold the sequence check's public home into the archive facts\" or \"fix(91-review): state the edits a public name needs in each barrel's header\" may)","packages/core/test/PortSpan.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 90's pinned check holds it (only \"refactor(91-10): fold the port span decoder into the span machinery\" may)","packages/core/bench/Evaluate.bench.ts: differs from its base text at line <n>","packages/core/test/PortAccess.tst.ts: differs from its base text at line <n>","packages/http/test/QadiHttpError.test.ts: differs from its base text at line <n>","packages/core/test/SinkCodec.test.ts: differs from its base text at line <n>","features/features/port-calls/port-calls.steps.test.ts: differs from its base text at line <n>","packages/core/test/PortAccess.test.ts: differs from its base text at line <n>"] },
  { label: "91-check.mjs --self-test", exit: 0, line: "self-test: 482 passed" },
  { label: "91-pinned-check.mjs --self-test", exit: 0, line: "self-test: 120 passed" },
  { label: "91-mutation.mjs --self-test", exit: 0, line: "self-test: 125 passed" },
  { label: "91-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 84 passed" },
  { label: "92-check.mjs golden-held", exit: 0, line: "golden-held: the golden outside its import block and its adapter is its birth commit's text" },
  { label: "92-check.mjs gatesfeed-body-held", exit: 1, reasons: true, set: ["packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line <n>: <text>","the import of ./ExternalStore.ts differs from the base's","a new import of effect/Result"] },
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
  { label: "93-check.mjs records", exit: 1, reasons: true, set: ["spec/README.md gained 6 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420, 1.419","spec/traceability.md gained 6 Change History entries since phase_base, not one: 1.343, 1.342, 1.341, 1.340, 1.339, 1.338","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10","spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25","spec/invariants.md gained 6 Change History entries since phase_base, not one: 1.243, 1.242, 1.241, 1.240, 1.239, 1.238","spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md: the note is dated 2026-11-27, the revision 1.243 is dated <date>"] },
  { label: "93-check.mjs export-only", exit: 0, line: "export-only: the export commit's diff of the engine is exactly the export lines" },
  { label: "93-check.mjs --self-test", exit: 0, line: "self-test: 487 passed" },
  { label: "93-mutation.mjs --self-test", exit: 0, line: "self-test: 140 passed" },
  { label: "93-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 62 passed" },
  { label: "94-check.mjs foreign-held", exit: 0, line: "foreign-held: one commit appends the foreign rows to packages/audit/test/ForeignRows.test.ts after its last line, any later commit is an explained one, and HEAD holds that text" },
  { label: "94-check.mjs shape", exit: 0, line: "shape: the audit source has the shape of its stage, over 22 source files" },
  { label: "94-check.mjs comments", exit: 0, line: "comments: no line names a deleted file or symbol" },
  { label: "94-check.mjs stryker", exit: 0, line: "stryker: stryker.audit.mjs is the base's, its list selects both fold targets and the close files exist" },
  { label: "94-check.mjs records", exit: 1, reasons: true, set: ["spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/behaviors/09-react.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-488 (ARCH-143, <date>).** <text>","spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/behaviors/28-devtools-screens.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/decisions/020-decision-history-port.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/053-a-gate-can-be-found.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/094-a-port-is-described-once.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/111-a-gate-writer-is-resolved-once-by-its-provider.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>","spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-209, CCR-QD-488).** <text>","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>","spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>","spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>","spec/decisions/200-one-scoped-run-that-states-its-stop.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>","spec/decisions/200-one-scoped-run-that-states-its-stop.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-488 (ARCH-143, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-487 (ARCH-142, <date>).** <text>","spec/behaviors/06-services.md:<n> defines BEH-QD-821, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-822, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-823, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-824, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-825, which is not a reserved id","spec/behaviors/09-react.md:<n> defines BEH-QD-816, which is not a reserved id","spec/behaviors/09-react.md:<n> defines BEH-QD-817, which is not a reserved id","spec/behaviors/09-react.md:<n> defines BEH-QD-818, which is not a reserved id","spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-811, which is not a reserved id","spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-812, which is not a reserved id","spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-813, which is not a reserved id","spec/behaviors/28-devtools-screens.md:<n> defines BEH-QD-814, which is not a reserved id","spec/decisions/208-the-configure-prologue-owns-the-held-input.md:<n> defines ADR-QD-208, which is not a reserved id","spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md:<n> defines ADR-QD-209, which is not a reserved id","spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md:<n> defines ADR-QD-210, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-208, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-209, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-210, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-435, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-436, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-437, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-438, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-439, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-440, which is not a reserved id","spec/README.md gained 5 Change History entries since phase_base, not one: 1.424, 1.423, 1.422, 1.421, 1.420","spec/traceability.md gained 5 Change History entries since phase_base, not one: 1.343, 1.342, 1.341, 1.340, 1.339","spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md:<n> defines ADR-QD-211, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-211, which is not a reserved id","spec/decisions/134-a-resource-scoped-port-read-is-one-read.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md gained 5 Change History entries since phase_base, not one: 1.243, 1.242, 1.241, 1.240, 1.239","spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.243 is dated <date>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> defines BEH-QD-827, which is not a reserved id","spec/behaviors/23-http.md:<n> defines BEH-QD-830, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-826, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-828, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-829, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-441, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-442, which is not a reserved id","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>"] },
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
  { label: "96-check.mjs rule", exit: 1, reasons: true, set: ["scripts/check-house-style.mjs has 21 RULES entries, not the base's 19 and the one new entry","scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds its one entry and one check","AGENTS.md loses 10 line(s) against phase_base: the rule's commit adds one sentence","AGENTS.md adds 15 lines against phase_base, not the one sentence of section 13"] },
  { label: "96-check.mjs unchanged", exit: 1, reasons: true, set: ["spec/overview.md differs from phase_base","features/features/port-calls/port-calls.steps.test.ts differs from phase_base","scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds","AGENTS.md loses 10 line(s) against phase_base: the rule's commit only adds","AGENTS.md adds 15 lines against phase_base, not 1"] },
  { label: "96-check.mjs records", exit: 1, reasons: true, set: ["spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/decisions/020-decision-history-port.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/094-a-port-is-described-once.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-210, CCR-QD-489).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-489 (ARCH-144, <date>).** <text>","spec/README.md:<n> adds a row for CCR-QD-489, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-821, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-822, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-823, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-824, which is not a reserved id","spec/behaviors/06-services.md:<n> defines BEH-QD-825, which is not a reserved id","spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md:<n> defines ADR-QD-210, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-210, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-439, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-440, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-821, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-822, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-823, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-824, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-825, which is not a reserved id","spec/traceability.md:<n> adds a row for INV-QD-439, which is not a reserved id","spec/traceability.md:<n> adds a row for INV-QD-440, which is not a reserved id","spec/traceability.md:<n> adds a row for ADR-QD-210, which is not a reserved id","spec/README.md gained 3 Change History entries since phase_base, not one: 1.424, 1.423, 1.422","spec/README.md moves its Revision from 1.421 to 1.424, not by one step","spec/traceability.md gained 3 Change History entries since phase_base, not one: 1.343, 1.342, 1.341","spec/traceability.md moves its Revision from 1.340 to 1.343, not by one step","spec/README.md:<n> adds a row for CCR-QD-490, which is not a reserved id","spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md:<n> defines ADR-QD-211, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-211, which is not a reserved id","spec/traceability.md:<n> adds a row for ADR-QD-211, which is not a reserved id","spec/decisions/134-a-resource-scoped-port-read-is-one-read.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md moves its Revision from 1.9 to 1.11, not by one step","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25","spec/behaviors/06-services.md moves its Revision from 1.24 to 1.26, not by one step","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md gained 3 Change History entries since phase_base, not one: 1.243, 1.242, 1.241","spec/invariants.md moves its Revision from 1.240 to 1.243, not by one step","spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> defines BEH-QD-827, which is not a reserved id","spec/behaviors/23-http.md:<n> defines BEH-QD-830, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-826, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-828, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-829, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-441, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-442, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-826, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-827, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-828, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-829, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-830, which is not a reserved id","spec/traceability.md:<n> adds a row for INV-QD-441, which is not a reserved id","spec/traceability.md:<n> adds a row for INV-QD-442, which is not a reserved id","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>"] },
  { label: "96-check.mjs proof", exit: 0, line: "proof: 4 code commits since phase_base, each with one block of 7 steps at exit 0" },
  { label: "96-check.mjs rows", exit: 0, line: "rows: 36 base titles of 3 files, each with its fate, the added titles listed" },
  { label: "96-check.mjs net-held", exit: 0, line: "net-held: 64 test files of phase_base byte-identical, none deleted or renamed, GateWriter.kinds.test.tsx and GateRegistration.characterisation.test.tsx among them" },
  { label: "96-check.mjs base-pins-held", exit: 0, line: "base-pins-held: 2 base pins, each added by test(96-09): pin that a changed kind re-registers across the wrap fact, byte-identical to their text there and free of wraps and KIND_FACTS" },
  { label: "96-check.mjs literals", exit: 0, line: "literals: 4 tests name no KIND_FACTS, and packages/react/test/GateKindFacts.test.ts names it once, as the subject of its golden of literals" },
  { label: "96-check.mjs stryker", exit: 0, line: "stryker: stryker.react.mjs and spec/process/definitions-of-done.md are the base's, neither gate file is in the mutate list and no scratch configuration is kept" },
  { label: "96-check.mjs changesets", exit: 1, reasons: true, set: [".changeset/core-signature-answer-is-the-row-outcome.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",".changeset/devtools-remedies-reads-held-from-core.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",".changeset/core-signature-answer-from-signatures.md is a .changeset/ path changed since phase_base besides the one the phase adds","5 changesets are added since phase_base, not one",".changeset/core-missing-resource-name-stated-once.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md",".changeset/http-missing-resource-id-relation-optional.md is not .changeset/react-gate-kind-facts-beside-gate-kind.md"] },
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
  { label: "97-check.mjs unchanged", exit: 1, reasons: true, set: ["packages/core/src/PortDescription.ts differs from phase_base","packages/core/src/RelationshipResolver.ts differs from phase_base","packages/core/src/Errors.ts differs from phase_base","features/features/port-calls/port-calls.steps.test.ts differs from phase_base","scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds","AGENTS.md loses 10 line(s) against phase_base: the rule's commit only adds","AGENTS.md adds 14 lines against phase_base, not 1","packages/audit/src/SignatureCapturePort.ts differs from phase_base","packages/core/src/AttributeResolver.ts differs from phase_base","packages/core/src/CustomPredicate.ts differs from phase_base","packages/core/src/Policy.ts differs from phase_base","packages/core/src/Resource.ts differs from phase_base","packages/core/src/Signature.ts differs from phase_base","packages/http/src/QadiHttpError.ts differs from phase_base"] },
  { label: "97-check.mjs net-held", exit: 1, reasons: true, set: ["packages/core/test/PortAccess.tst.ts differs from phase_base (M)","packages/core/test/SinkCodec.test.ts differs from phase_base (M)","packages/core/test/PortAccess.test.ts differs from phase_base (M)"] },
  { label: "97-check.mjs base-pins-held", exit: 1, reasons: true, set: ["packages/core/test/LeafRowAgreement.test.ts differs from its birth commit beyond its imports and its adapters"] },
  { label: "97-check.mjs rows --close", exit: 0, line: "rows: 210 base titles of 9 files, each with its fate and every assertion kept or named in table four, none open, table three complete, the added titles listed" },
  { label: "97-check.mjs shape", exit: 1, reasons: true, set: ["PortAccess.ts does not declare askSignature once"] },
  { label: "97-check.mjs rule", exit: 1, reasons: true, set: ["scripts/check-house-style.mjs loses 3 line(s) against phase_base: the rule's commit only adds its one entry and one check","AGENTS.md loses 10 line(s) against phase_base: the rule's commit adds one sentence","AGENTS.md adds 14 lines against phase_base, not the one sentence of section 9"] },
  { label: "97-check.mjs records --close", exit: 1, reasons: true, set: ["spec/README.md gained 2 Change History entries since phase_base, not one: 1.424, 1.423","spec/README.md moves its Revision from 1.422 to 1.424, not by one step","spec/traceability.md gained 2 Change History entries since phase_base, not one: 1.343, 1.342","spec/traceability.md moves its Revision from 1.341 to 1.343, not by one step","spec/README.md:<n> adds a row for CCR-QD-490, which is not a reserved id","spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md:<n> defines ADR-QD-211, which is not a reserved id","spec/decisions/index.yaml:<n> defines ADR-QD-211, which is not a reserved id","spec/traceability.md:<n> adds a row for ADR-QD-211, which is not a reserved id","the CCR-QD-489 row does not list spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md, a document changed since phase_base","spec/decisions/134-a-resource-scoped-port-read-is-one-read.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md gained 2 Change History entries since phase_base, not one: 1.11, 1.10","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md moves its Revision from 1.9 to 1.11, not by one step","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md:<n>: the note is dated 2026-11-28, the revision 1.11 is dated <date>","spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","the CCR-QD-489 row does not list spec/decisions/134-a-resource-scoped-port-read-is-one-read.md, a document changed since phase_base","the CCR-QD-489 row does not list spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md, a document changed since phase_base","spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-211, CCR-QD-490).** <text>","the CCR-QD-489 row does not list spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md, a document changed since phase_base","spec/behaviors/06-services.md gained 2 Change History entries since phase_base, not one: 1.26, 1.25","spec/behaviors/06-services.md moves its Revision from 1.24 to 1.26, not by one step","spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>","spec/behaviors/06-services.md:<n>: the note is dated 2026-11-28, the revision 1.26 is dated <date>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md gained 2 Change History entries since phase_base, not one: 1.243, 1.242","spec/invariants.md moves its Revision from 1.241 to 1.243, not by one step","spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>","spec/invariants.md:<n>: the note is dated 2026-11-28, the revision 1.243 is dated <date>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> defines BEH-QD-827, which is not a reserved id","spec/behaviors/23-http.md:<n> defines BEH-QD-830, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-826, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-828, which is not a reserved id","spec/behaviors/30-port-calls.md:<n> defines BEH-QD-829, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-441, which is not a reserved id","spec/invariants.md:<n> defines INV-QD-442, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-826, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-827, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-828, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-829, which is not a reserved id","spec/traceability.md:<n> adds a row for BEH-QD-830, which is not a reserved id","spec/traceability.md:<n> adds a row for INV-QD-441, which is not a reserved id","spec/traceability.md:<n> adds a row for INV-QD-442, which is not a reserved id","the CCR-QD-489 row does not list spec/behaviors/23-http.md, a document changed since phase_base","the CCR-QD-489 row does not list spec/behaviors/30-port-calls.md, a document changed since phase_base","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/06-services.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","spec/invariants.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>","BEH-QD-824 does not name askSignature, the declaration that decides it, in its Decided by sentence","spec/behaviors/30-port-calls.md:<n> opens a dated note that is not exactly its record shape: > **Amended in CCR-QD-490 (ARCH-145, <date>).** <text>"] },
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
  { label: "98-check.mjs base", exit: 0, line: "base: phase_base 1e791b0316ed1472d651d7ee6d9732e75dd9cf97 descends from 96e3c47a with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept; the table holds 37 rows, 28 required and 9 optional" },
  { label: "98-check.mjs unchanged", exit: 0, line: "unchanged: 268 file(s) of 32 path(s) equal phase_base, 12 file(s) with an allowance changed only through the commits allowed to change them, 7 with none changed only through review fixes the disposition names" },
  { label: "98-check.mjs net-held", exit: 0, line: "net-held: 269 test files of phase_base under packages/core/test, packages/http/test, features byte-identical, none deleted or renamed; packages/core/test/MissingResourceName.test.ts, packages/core/test/PortAccess.tst.ts, packages/http/test/QadiHttpError.test.ts as the characterisation commits left them" },
  { label: "98-check.mjs rows --close", exit: 0, line: "rows: 682 base titles of 16 files, each with its fate, every assertion and literal kept or named, none open in a changed file, the added titles listed" },
  { label: "98-check.mjs shape", exit: 0, line: "shape: packages/core/src is at the keyed stage, as the history reaches" },
  { label: "98-check.mjs names", exit: 0, line: "names: no call of readScoped or requireResourceId passes the leaf's name, MissingResourceId is built only in requireResourceId and DecisionHistory.ts reads no isEvent(leaf.event)" },
  { label: "98-check.mjs typing --variant packages/core/test/PortAccess.tst.ts", exit: 0, line: "typing: every base pin of packages/core/test/PortAccess.tst.ts maps to a pin of packages/core/test/PortAccess.tst.ts at the keyed landing with its expectation, and no other negative pin is there" },
  { label: "98-check.mjs records --close", exit: 0, line: "records: changesets, decision, amendments, behaviours, sweep, upgrade as the lands branch states them, every reserved id written or named Unused and every changed spec document bumped once" },
  { label: "98-check.mjs evidence --plan 05", exit: 0, line: "evidence: base, commit, unchanged, trailers, stray, scan-ids, scan-forbidden, circular, net-held, rows, rows-removed-assertion, shape, names, typing, bench, landed, proof, records, records-decider-field, records-sweep, close, variant, seen-failing, evidence, scratch-clean seen failing under ## Plan 05" },
  { label: "98-check.mjs evidence --plan 06", exit: 0, line: "evidence: earlier-subject, earlier-fixed-row, earlier-computed-unkeyed seen failing under ## Plan 06" },
  { label: "98-check.mjs evidence --plan 09", exit: 0, line: "evidence: pin-relationship, pin-custom, pin-signature, pin-any-acted, pin-results, subject-hit-span, scope-ignored, red seen failing under ## Plan 09" },
  { label: "98-check.mjs evidence --plan 10", exit: 0, line: "evidence: k, l seen failing under ## Plan 10" },
  { label: "98-check.mjs evidence --plan 12", exit: 0, line: "evidence: d, f, g, h, j, i, m-slice seen failing under ## Plan 12" },
  { label: "98-check.mjs evidence --plan 14", exit: 0, line: "evidence: m-keyed seen failing under ## Plan 14" },
  { label: "98-check.mjs --self-test", exit: 0, line: "self-test: 805 passed" },
  { label: "98-mutation.mjs --self-test", exit: 0, line: "self-test: 232 passed" },
  { label: "98-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 78 passed" },
];

/** An ANSI escape sequence: a colour or a cursor control a tool prints to a terminal. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;?]*[ -/]*[@-~]`, "g");
/**
 * The lines of a run's output as they are compared: each with its ANSI escapes stripped and its trailing whitespace trimmed, and no
 * other normalisation, so a line that differs by one other character is another line.
 */
const outputLines = (text) => (text ?? "").replaceAll(ANSI, "").split("\n").map((l) => l.trimEnd());

/** The line a run is judged by: see the header. */
const lineOf = (status, stdout, stderr) => {
  if (status === 0) return outputLines(stdout).filter((l) => l.trim() !== "").at(-1) ?? "";
  return outputLines(stderr).find((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:")) ?? "";
};

/** Every stderr line a `reasons` row compares: not blank, not indented, not Node's own header. */
const reasonsOf = (stderr) => outputLines(stderr).filter((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:"));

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
 * `--self-test` that `TREE_SELF_TESTS` names (it reads `packages/` of its working directory); a phase `AT_HOME` runs its scripts
 * from its own directory in that tree; the other `--self-test`s of a repository-shaped copy run from that copy (where the script's
 * directory is the one relative path its planted clone expects), and every other run from the repository root. */
const placeOf = (row, root) => {
  const own = row.args.includes("--self-test");
  const dir = AT_HOME.includes(row.copy) ? relative(root, findPhase(root, PHASE_PREFIX[row.copy])) : SUBDIRECTORY[row.copy];
  if (Object.hasOwn(TREES, row.copy) && (!own || (TREE_SELF_TESTS[row.copy] ?? []).includes(row.file))) return { cwd: join(OUT, TREES[row.copy]), script: join(OUT, TREES[row.copy], dir, row.file) };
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


/** The reasons the runs to make are none: an empty `RUNS` would judge nothing and pass. */
const judgeRuns = (runs) => (runs.length === 0 ? ["RUNS lists no run: there is nothing to judge"] : []);

/**
 * Drives every judge with planted values and a planted repository: no case reads `RUNS`, `LEDGER`, `MOVES` or a subject of the
 * real table, so a planted defect in one of those is found by the run that reads it, never hidden by a self-test written against it.
 */
const selfTest = () => {
  const concrete = (line) => line.replaceAll("<n>", "12").replaceAll("<sha>", "0123456789").replaceAll("<date>", "2026-11-27").replaceAll("<text>", "some text of the line");
  const toRun = (row) => ({ label: row.label, status: row.exit, line: concrete(row.line ?? row.set?.[0] ?? ""), set: row.set?.map(concrete) });
  const one = (row) => judgeLedger([toRun({ label: "x", ...row.run })], [{ label: "x", ...row.row }]);
  const reasonsRow = (set) => ({ exit: 1, reasons: true, set });
  // A planted ledger: two passing rows and a reasons row, and the runs that print exactly them.
  const ledger = [
    { label: "a-check.mjs shape", exit: 0, line: "shape: the module has the shape, over 20 source files" },
    { label: "a-check.mjs records", exit: 1, reasons: true, set: ["spec/a.md:<n> defines BEH-QD-1, which is not a reserved id", "spec/b.md gained 2 entries since phase_base"] },
    { label: "a-check.mjs --self-test", exit: 0, line: "self-test: 12 passed" },
  ];
  const ok = ledger.map(toRun);
  const swap = (i, patch) => ok.map((r, j) => (j === i ? { ...r, ...patch } : r));
  // Planted moves, keyed on planted subjects.
  const S1 = "refactor(99-08): a b";
  const S2 = "fix(99-09): c d";
  const moves = [
    move("a-check.mjs shape", S1, { line: "shape: the module has the shape, over 21 source files", why: "a file added" }),
    move("a-check.mjs records", S1, { drops: ["spec/b.md gained 2 entries since phase_base"], adds: ["spec/b.md gained 3 entries since phase_base"], why: "an entry" }),
    move("a-check.mjs records", [S1, S2], { adds: ["spec/c.md:<n> defines INV-QD-2, which is not a reserved id"], why: "both commits" }),
    move("a-check.mjs --self-test", S2, { adds: ["x.ts differs from phase_base"], why: "a file" }),
  ];
  const at = (have) => resolve(ledger, moves, have);
  const plannedTable = "| Plan | Subject | Paths |\n| ---- | ------- | ----- |\n| 01 | `docs(99-01): record the mutation base` | `<D>99-mutation.mjs` |\n| 08 | `refactor(99-08): a b` | `x`, `y` |\n| 15 | `chore(99-15): e f` (only when a row differs) | `z` |\nsome text | `not a row`\n";
  const table = tableSubjects(plannedTable);
  // A planted repository layout, a tree clone and the copies of a run.
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), "qd99-st-"));
  mkdirSync(join(tmp, ".planning/phases/QD-1-a"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-2-b"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-22-c"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/other/QD-3-d"), { recursive: true });
  mkdirSync(join(tmp, ".planning/phases/QD-98-home"), { recursive: true });
  const found = [findPhases(tmp, "QD-1-"), findPhases(tmp, "QD-2-"), findPhases(tmp, "QD-3-")].map((names) => names.map((n) => n.slice(tmp.length + 1)));
  const rooted = [judgeRoot(tmp), judgeRoot(join(tmp, ".planning"))];
  const home = placeOf({ copy: "p98", file: "98-check.mjs", args: ["shape"] }, tmp);
  const homeSelf = placeOf({ copy: "p98", file: "98-mutation.mjs", args: ["--self-test"] }, tmp);
  const copies = join(tmp, "qd99", "earlier");
  mkdirSync(join(copies, "p89"), { recursive: true });
  removeCopies(copies);
  const aloneGone = !existsSync(copies) && !existsSync(join(tmp, "qd99"));
  mkdirSync(join(copies, "p89"), { recursive: true });
  mkdirSync(join(tmp, "qd99", "earlier-base"), { recursive: true });
  removeCopies(copies);
  const siblingKept = !existsSync(copies) && existsSync(join(tmp, "qd99", "earlier-base"));
  const whole = join(tmp, "whole");
  mkdirSync(join(whole, "spike"), { recursive: true });
  for (const f of ["a.mjs", "b.md"]) writeFileSync(join(whole, f), "x");
  const files = ["a.mjs", "b.md", "spike"];
  const wholeMissing = missingIn(whole, files);
  const leftOut = files.map((f) => {
    const dir = join(tmp, `without-${f}`);
    cpSync(whole, dir, { recursive: true });
    rmSync(join(dir, f), { recursive: true });
    return judgeCopy("p98", missingIn(dir, files)).join();
  });
  const gitIn = (cwd, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  const source = join(tmp, "source");
  mkdirSync(join(source, "node_modules"), { recursive: true });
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
  gitIn(tmp, "init", "-q", "bare");
  writeFileSync(join(bare, "a.txt"), "a");
  gitIn(bare, "add", "a.txt");
  gitIn(bare, "commit", "-q", "-m", "one");
  makeTree(bare, join(tmp, "tree-without-earlier"));
  const withoutEarlier = gitIn(join(tmp, "tree-without-earlier"), "branch", "--list", EARLIER_BRANCH);
  // A run that writes 200,000 bytes to stderr in one write and exits: a pipe would hand back only the first 65,536.
  const big = runWhole(["-e", "process.stdout.write('o'.repeat(100000) + '\\nlast\\n'); process.stderr.write('e'.repeat(200000) + '\\nend\\n'); process.exit(1)"], tmp, join(tmp, "output"));
  const bigRead = big.status === 1 && big.stderr.length === 200005 && big.stderr.endsWith("\nend\n") && big.stdout.length === 100006 && lineOf(1, big.stdout, big.stderr) === "e".repeat(200000) && reasonsOf(big.stderr).at(-1) === "end" && !existsSync(join(tmp, "output"));
  rmSync(tmp, { recursive: true, force: true });
  const ESC = String.fromCharCode(27);
  const cases = [
    // The judge: fixed rows and reasons rows.
    ["a planted ledger row matching its run passes, fixed and reasons rows alike", judgeLedger(ok, ledger).length === 0],
    ["a line one character off its row is refused, naming both lines", judgeLedger(swap(0, { line: `${ledger[0].line}.` }), ledger).join() === `${ledger[0].label}: expected the line "${ledger[0].line}", got "${ledger[0].line}."` && judgeLedger(swap(0, { line: ledger[0].line.replace("20", "21") }), ledger).length === 1 && judgeLedger(swap(2, { line: "self-test: 13 passed" }), ledger).length === 1],
    ["an exit that differs from its row is refused, naming the run and both statuses, in both directions", judgeLedger(swap(0, { status: 1 }), ledger).join() === `${ledger[0].label}: expected exit 0, got exit 1: ${ledger[0].line}` && judgeLedger(swap(1, { status: 0 }), ledger).length === 1 && judgeLedger(swap(0, { status: null }), ledger).length === 1],
    ["a run that prints nothing where its row expects a line is refused, never a pass", judgeLedger(swap(0, { line: "" }), ledger).join() === `${ledger[0].label}: expected the line "${ledger[0].line}", got ""` && judgeLedger(swap(1, { set: [] }), ledger).length === 2],
    ["a missing run fails, naming it, and so does a run no row names", judgeLedger(ok.slice(1), ledger).join() === `missing run: ${ledger[0].label}` && judgeLedger([...ok, { label: "extra", status: 0, line: "x" }], ledger).join() === "unexpected run: extra"],
    ["no run at all fails, and so does no row at all", judgeLedger([], ledger).includes("no run to judge") && judgeLedger([], ledger).length === ledger.length + 1 && judgeLedger(ok, []).includes("no ledger row to judge by") && judgeLedger([], []).join() === "no run to judge,no ledger row to judge by"],
    ["an empty RUNS is refused before anything runs, and one run is not", judgeRuns([]).join() === "RUNS lists no run: there is nothing to judge" && judgeRuns([{ label: "x" }]).length === 0],
    ["every mismatch is listed, each under its run's label, in the ledger's order, so the first printed is the first run that differs", judgeLedger(ok.map((r) => ({ ...r, status: r.status === 0 ? 1 : 0 })), ledger).map((r) => r.split(":")[0]).join("|") === ledger.map((r) => r.label).join("|")],
    ["the reasons row passes its set in any order, and fails when one reason is added, dropped or reworded", judgeLedger(swap(1, { set: [...ok[1].set].reverse() }), ledger).length === 0 && judgeLedger(swap(1, { set: [...ok[1].set, "extra"] }), ledger).join() === `${ledger[1].label}: unexpected reason "extra"` && judgeLedger(swap(1, { set: ok[1].set.slice(1) }), ledger).join() === `${ledger[1].label}: missing reason "${ledger[1].set[0]}"` && judgeLedger(swap(1, { set: [...ok[1].set.slice(1), "other"] }), ledger).length === 2],
    ["a row holding one reason twice is a count: the run printing it once or three times fails, and twice passes", one({ row: reasonsRow(["r <n>", "r <n>"]), run: reasonsRow(["r 1", "r 2"]) }).length === 0 && one({ row: reasonsRow(["r <n>", "r <n>"]), run: reasonsRow(["r 1"]) }).length === 1 && one({ row: reasonsRow(["r <n>", "r <n>"]), run: reasonsRow(["r 1", "r 2", "r 3"]) }).length === 1],
    // The placeholders of a reason.
    ["<n> matches any run of digits and refuses letters, an empty number and a longer line", [["line <n>", "line 1", 0], ["line <n>", "line 1234", 0], ["line <n>", "line x", 2], ["line <n>", "line 1a", 2], ["line <n>", "line ", 2], ["line <n>", "line 3 and more", 2]].every(([want, got, n]) => one({ row: reasonsRow([want]), run: reasonsRow([got]) }).length === n)],
    ["<sha> matches ten lowercase hex digits and nothing else", [["by <sha> s", "by 0123456789 s", 0], ["by <sha> s", "by 012345678 s", 2], ["by <sha> s", "by 01234567890 s", 2], ["by <sha> s", "by 012345678A s", 2]].every(([want, got, n]) => one({ row: reasonsRow([want]), run: reasonsRow([got]) }).length === n)],
    ["<date> matches a date of ten characters, and <text> any tail with the text before it matched whole", [["n (<date>).", "n (2026-11-27).", 0], ["n (<date>).", "n (2026-1-27).", 2], ["n (<date>).", "n (yesterday).", 2], ["a.ts:1: <text>", "a.ts:1: the line", 0], ["a.ts:1: <text>", "a.ts:1: ", 0], ["a.ts:1: <text>", "a.ts:2: the line", 2]].every(([want, got, n]) => one({ row: reasonsRow([want]), run: reasonsRow([got]) }).length === n)],
    ["a reason holding regular expression characters is matched as text", one({ row: reasonsRow(["a (b) [c] line <n>"]), run: reasonsRow(["a (b) [c] line 4"]) }).length === 0 && one({ row: reasonsRow(["a (b) [c] line <n>"]), run: reasonsRow(["a b c line 4"]) }).length === 2],
    // What a run prints.
    ["a run that exits 0 is judged by its last stdout line, and one that fails by its first plain stderr line", lineOf(0, "a\nb\n\n", "ignored") === "b" && lineOf(1, "out", "\nnode:internal/x:1\n  throw err;\n  ^\n\nError: gone\n  at y\n") === "Error: gone" && lineOf(1, "", "node:internal/x:1\n  throw err;\n") === ""],
    ["a run that writes more than 64 KiB to stdout and stderr and exits at once is read whole, to its last line, and leaves no output file", bigRead],
    ["a reason set is every plain stderr line", reasonsOf("a\n\n  at b\nnode:x\nc\n").join() === "a,c"],
    ["ANSI escapes are stripped and trailing whitespace trimmed per line, and nothing else is normalised", lineOf(0, `${ESC}[32mshape: ok${ESC}[0m  \t\n`, "") === "shape: ok" && reasonsOf(`${ESC}[1;31mbad ${ESC}[0mline \nnext\n`).join("|") === "bad line|next" && lineOf(0, "a  b\n", "") === "a  b" && lineOf(0, "A\n", "") !== "a" && reasonsOf("  indented\n").length === 0],
    ["a line that differs only by trailing whitespace or an escape is the row's line, one that differs by a character inside is not", judgeLedger(swap(0, { line: lineOf(0, `${ESC}[2m${ledger[0].line}${ESC}[22m \n`, "") }), ledger).length === 0 && judgeLedger(swap(0, { line: lineOf(0, `${ledger[0].line.replace("the ", "the  ")}\n`, "") }), ledger).length === 1],
    // The moves.
    ["with no subject, every row reads its ledger row", JSON.stringify(at([])) === JSON.stringify(ledger)],
    ["a planted move applies only when its subject exists: the passing line it gives, and the reasons it drops and adds", JSON.stringify(at([S1])[0]) === JSON.stringify({ label: ledger[0].label, exit: 0, line: "shape: the module has the shape, over 21 source files" }) && JSON.stringify(at([S1])[1].set) === JSON.stringify(["spec/a.md:<n> defines BEH-QD-1, which is not a reserved id", "spec/b.md gained 3 entries since phase_base"]) && JSON.stringify(at([S2])[1]) === JSON.stringify(ledger[1])],
    ["a move keyed on two subjects needs both", at([S1, S2])[1].set.length === 3 && at([S1])[1].set.length === 2 && at([S2])[1].set.length === 2],
    ["a move that adds a reason to a passing row makes it fail with that set, and one that drops every reason makes it pass with its line", JSON.stringify(at([S2])[2]) === JSON.stringify({ label: ledger[2].label, exit: 1, reasons: true, set: ["x.ts differs from phase_base"] }) && JSON.stringify(rowAfter({ label: "y", exit: 1, reasons: true, set: ["r"] }, [move("y", S1, { drops: ["r"], line: "y: ok", why: "w" })], [S1])) === JSON.stringify({ label: "y", exit: 0, line: "y: ok" })],
    ["a move takes off the first reason equal to each line it drops and leaves a line it does not hold alone", JSON.stringify(rowAfter({ label: "y", exit: 1, reasons: true, set: ["a", "b", "a"] }, [move("y", S1, { drops: ["a", "z"], adds: ["c"], why: "w" })], [S1]).set) === JSON.stringify(["b", "a", "c"])],
    ["a moved row judged before its subject exists fails, and so does the base row judged after, in both directions", judgeLedger(at([S1]).map(toRun), at([])).length > 0 && judgeLedger(at([]).map(toRun), at([S1])).length > 0 && judgeLedger(at([S1]).map(toRun), at([S1])).length === 0],
    ["the rows read in the ledger's order in every state", [[], [S1], [S2], [S1, S2]].every((have) => at(have).map((r) => r.label).join() === ledger.map((r) => r.label).join())],
    ["a move keyed on a subject that is no table row nor a review fix is refused at start, naming it, and one naming no ledger row too", judgeMoves(moves, [S1, S2], ledger.map((r) => r.label)).length === 0 && judgeMoves([move("a-check.mjs shape", "refactor(99-08): a  b", { why: "w" })], [S1], ledger.map((r) => r.label)).join() === "a-check.mjs shape: the move is keyed on a subject that is no table row of 99-01-PLAN.md nor a review fix: refactor(99-08): a  b" && judgeMoves([move("other", S1, { why: "w" })], [S1], ledger.map((r) => r.label)).join() === "the move names a run no ledger row names: other" && judgeMoves([move("a-check.mjs shape", [], { why: "w" })], [S1], ledger.map((r) => r.label)).join() === "a-check.mjs shape: the move is keyed on no subject"],
    // The subjects.
    ["the table of a plan names its subjects, one per row, optional rows included, and no other text", table.join("|") === "docs(99-01): record the mutation base|refactor(99-08): a b|chore(99-15): e f"],
    ["a subject in the table passes, and one that differs by one byte in either direction names itself", judgeSubjects([S1], table, []).length === 0 && ["refactor(99-08): a  b", "refactor(99-08): a", "Refactor(99-08): a b", "refactor(99-08): a b ", "refactor(99-08)!: a b"].every((s) => judgeSubjects([s], table, []).join() === `the subject is not in the table of 99-01-PLAN.md: ${s}`)],
    ["an empty table fails, and a subject two commits carry is refused, naming the count", judgeSubjects([], [], []).join() === "the subject table of 99-01-PLAN.md holds no row" && judgeSubjects([S1], table, [S1, "x", S1]).join() === `2 commits carry the subject: ${S1}` && judgeSubjects([S1], table, [S1]).length === 0],
    ["a review subject that is no fix(99) subject, is a table row, or that two commits carry is refused, and one carried once passes", judgeReviewSubjects(["docs(99-01): record the mutation base"], table, []).join() === "the review subject is no review fix of this phase: docs(99-01): record the mutation base,the review subject is a row of the table of 99-01-PLAN.md: docs(99-01): record the mutation base" && judgeReviewSubjects(["fix(99): a"], table, ["fix(99): a", "fix(99): a"]).join() === "2 commits carry the subject: fix(99): a" && judgeReviewSubjects(["fix(99): a"], table, ["fix(99): a"]).length === 0 && judgeReviewSubjects(["fix(98): a"], table, []).length === 1],
    // Where the earlier phases are, and where a run is made.
    ["one matching directory passes, none or two fail", judgePick("QD-1-", ["a"]).length === 0 && judgePick("QD-1-", []).length === 1 && judgePick("QD-1-", ["a", "b"]).length === 1],
    ["a directory resolves under .planning/phases and .planning/milestones/*-phases, a longer number does not match, and another milestone folder is not read", found[0].join() === ".planning/phases/QD-1-a" && found[1].join() === ".planning/milestones/v9-phases/QD-2-b" && found[2].length === 0],
    ["a root that holds .planning/phases is accepted and one that holds none is refused, naming it", rooted[0].length === 0 && rooted[1].length === 1 && rooted[1][0].endsWith("holds no .planning/phases: run this from the repository root")],
    ["a phase at home runs its modes and its self-tests from its own directory in its tree clone", home.cwd === join(OUT, "tree98") && home.script === join(OUT, "tree98", ".planning/phases/QD-98-home", "98-check.mjs") && homeSelf.cwd === join(OUT, "tree98") && homeSelf.script === join(OUT, "tree98", ".planning/phases/QD-98-home", "98-mutation.mjs")],
    ["a script with one branch pin has it rewritten, and nothing else; none or two are refused", pinBranch('a\nconst BRANCH = "arch-wave-16";\nb "arch-wave-16"\n', "x").text === 'a\nconst BRANCH = "x";\nb "arch-wave-16"\n' && pinBranch("a\n", "x").reasons.join() === "0 lines pin the branch, not one" && pinBranch('const BRANCH = "a";\nconst BRANCH = "b";\n', "x").reasons.join() === "2 lines pin the branch, not one"],
    ["a copy that lacks a file or a directory of its list is refused, naming that copy and that entry, and the whole one is complete", wholeMissing.length === 0 && leftOut.join("|") === files.map((f) => `the p98 copy lacks ${f}`).join("|")],
    ["the tree clone is on this phase's branch at the source's HEAD, with the earlier-wave branch where the source has it, node_modules linked and out of its status, its objects shared; a source with no such branch gets none", treeFacts.branch === BRANCH && treeFacts.head === sourceHead && treeFacts.earlier === sourceHead && treeFacts.linked && treeFacts.status === "" && treeFacts.shared && withoutEarlier === ""],
    ["the copies are made under the phase's scratch root and removed with it when they were all it held, never a sibling", OUT.endsWith(join("qd99", "earlier")) && aloneGone && siblingKept],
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
 * of the clone's status. The modes of Phases 96, 97 and 98 judge such a tree: they cannot run from a copy outside the repository (see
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

/**
 * Copies what each earlier phase's scripts read into `OUT`, and lays out the repository-shaped copies of Phases 90 to 97 and the
 * trees of 96, 97 and 98; a phase `AT_HOME` is not copied, and its tree is refused when its own directory there lacks a file.
 */
const makeCopies = (root) => {
  // A refusal ends the process before the copies are all made, so the exit handler is what removes them then.
  process.on("exit", () => removeCopies());
  for (const [name, files] of Object.entries(COPIED)) {
    const from = findPhase(root, PHASE_PREFIX[name]);
    if (AT_HOME.includes(name)) {
      makeTree(root, join(OUT, TREES[name]));
      const homeIncomplete = judgeCopy(name, missingIn(join(OUT, TREES[name], relative(root, from)), files));
      if (homeIncomplete.length > 0) fail(homeIncomplete);
      continue;
    }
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

/** Removes the copies, and the scratch root when they were all it held, so a run leaves nothing for `99-check.mjs scratch-clean --check` to find. */
const removeCopies = (out = OUT) => {
  rmSync(out, { recursive: true, force: true });
  try {
    rmdirSync(dirname(out));
  } catch {
    // the root holds something else, or is already gone
  }
};

/**
 * Runs `node <args>` in `cwd` with stdin closed and its stdout and stderr written to two files under `dir`, which are then read
 * whole. A pipe is not used: on macOS Node writes to a pipe asynchronously, so a script that writes more than the pipe holds
 * (65,536 bytes) and then calls `process.exit` loses the rest, and its run would be judged on the lines that happened to fit. A
 * file is written synchronously, so every byte the run wrote is read.
 */
const runWhole = (args, cwd, dir) => {
  mkdirSync(dir, { recursive: true });
  const [outPath, errPath] = [join(dir, "stdout"), join(dir, "stderr")];
  const [out, err] = [openSync(outPath, "w"), openSync(errPath, "w")];
  try {
    const r = spawnSync("node", args, { cwd, stdio: ["ignore", out, err] });
    return { status: r.status, stdout: readFileSync(outPath, "utf8"), stderr: readFileSync(errPath, "utf8") };
  } finally {
    closeSync(out);
    closeSync(err);
    rmSync(dir, { recursive: true, force: true });
  }
};

/** The runs, each from its copy: the repository root is the working directory, except for the `--self-test`s of Phases 90 to 97 and the modes of Phases 96 and 97. */
const runAll = (root, echo) => {
  const runs = [];
  for (const row of RUNS) {
    const place = placeOf(row, root);
    const r = runWhole([place.script, ...row.args], place.cwd, join(OUT, "output"));
    const result = { label: row.label, status: r.status, line: lineOf(r.status, r.stdout, r.stderr), set: reasonsOf(r.stderr) };
    echo(result);
    runs.push(result);
  }
  return runs;
};

/** The subjects of the commits from `base` (excluded) to `head` in the repository at `cwd`. */
const subjectsSince = (cwd, base, head) => execFileSync("git", ["log", "--format=%s", `${base}..${head}`], { cwd, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((s) => s !== "");

/** This phase's `phase_base`, read from the base record in the main tree's copy of this directory. */
const readBase = () => JSON.parse(readFileSync(join(OWN, "99-mutation-base.json"), "utf8")).phase_base;

/**
 * Prints each run on a clone of `sha` (`phase_base` when none is given) as a ledger row, and exits 0 whatever it prints. The clone is
 * made by `99-check.mjs scratch earlier-base --clone <sha>` and left under <S> for `scratch-clean`; nothing tracked is written. Its
 * last lines, comments, compare the runs with the rows the moves predict once the commits from `phase_base` to `sha` exist, so a
 * landed commit's measurement reads as matching its predictions or names each row that differs.
 */
const measure = (sha) => {
  const main = realpathSync(process.cwd());
  const rootReasons = judgeRoot(main);
  if (rootReasons.length > 0) fail(rootReasons);
  const runsReasons = judgeRuns(RUNS);
  if (runsReasons.length > 0) fail(runsReasons);
  const at = sha ?? readBase();
  const made = spawnSync("node", [join(HERE, "99-check.mjs"), "scratch", "earlier-base", "--clone", at], { cwd: main, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (made.status !== 0) fail([`99-check.mjs scratch earlier-base --clone ${at} exited ${made.status}`, ...reasonsOf(made.stderr)]);
  const root = realpathSync(outputLines(made.stdout).filter((l) => l !== "").at(-1) ?? "");
  console.log(`// measured on ${root}, a clone of ${at}`);
  makeCopies(root);
  const runs = runAll(root, (r) => {
    const body = r.status === 0 ? `exit: 0, line: ${JSON.stringify(r.line)}` : `exit: ${r.status}, reasons: true, set: ${JSON.stringify(r.set)}`;
    console.log(`  { label: ${JSON.stringify(r.label)}, ${body} },`);
  });
  removeCopies();
  const differs = judgeLedger(runs, COMPUTED(subjectsSince(root, readBase(), "HEAD")));
  if (differs.length === 0) console.log(`// predicted at ${at}: every run matches its predicted row`);
  else for (const reason of [`predicted at ${at}: ${differs.length} difference(s)`, ...differs]) console.log(`// ${reason}`);
};

const run = () => {
  const root = realpathSync(process.cwd());
  const rootReasons = judgeRoot(root);
  if (rootReasons.length > 0) fail(rootReasons);
  const table = tableSubjects(readFileSync(join(OWN, "99-01-PLAN.md"), "utf8"));
  const subjects = subjectsSince(root, readBase(), "HEAD");
  const early = [
    ...judgeRuns(RUNS),
    ...judgeSubjects(USED_SUBJECTS, table, subjects),
    ...judgeReviewSubjects(REVIEW_SUBJECTS, table, subjects),
    ...judgeMoves(MOVES, [...USED_SUBJECTS, ...REVIEW_SUBJECTS], LEDGER.map((r) => r.label)),
  ];
  if (early.length > 0) fail(early);
  makeCopies(root);
  const runs = runAll(root, (r) => console.log(`${r.label}: exit ${r.status}: ${r.line}`));
  removeCopies();
  const reasons = judgeLedger(runs, COMPUTED(subjects));
  if (reasons.length > 0) fail(reasons);
  console.log(`earlier-checks: ${runs.length} runs, all match their rows`);
};

if (!basename(HERE).startsWith("QD-99-")) fail([`${SELF} is not in a QD-99- directory`]);
const MEASURE_AT = process.argv.indexOf("--measure");
if (process.argv.includes("--self-test")) selfTest();
else if (MEASURE_AT >= 0) measure(process.argv[MEASURE_AT + 1]);
else run();
