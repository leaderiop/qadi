// Re-runs the tree-judging modes and the `--self-test` of Phase 85's to Phase 94's checks from scratch copies and compares each
// run with a ledger measured on a clone of the repository at this phase's `phase_base`.
//
// The earlier phases' directories are only read: the scripts they run (`NN-check.mjs`, `NN-pinned-check.mjs`, `NN-mutation.mjs`,
// `NN-earlier-checks.mjs` and the files each reads from its own directory, listed in `COPIED`) are copied to `<scratch>/earlier/p85/`
// to `<scratch>/earlier/p94/`, because each derives its own directory from its location and must neither write into, nor be run
// from, `.planning/milestones/` or the earlier phases' directories. No earlier file is edited, moved or staged, and no path
// constant of an earlier script is changed. A directory is found by its name prefix (`QD-85-` to `QD-94-`) under `.planning/phases/`
// or `.planning/milestones/*-phases/`, so the script keeps working when a phase is archived. The repository root is the working
// directory (refused unless it holds `.planning/phases`), and this phase's own directory is found by its prefix `QD-95-`.
// `85-earlier-checks.mjs` to `92-earlier-checks.mjs` compute the repository root from their own location, which a copy breaks, so only
// their `--self-test` runs. Phase 93's and Phase 94's runs come last.
//
// Phase 90's, Phase 91's, Phase 92's, Phase 93's and Phase 94's scripts name their own directory in a repository path (`D`) and, for
// 90 and 91, import `scripts/lib` by a relative path, so each copy is a small repository of its own: `p9N/.planning/phases/QD-9N-earlier/`
// holds the copied files (and, for Phase 90, `bench/`, for Phase 91, `spike/`), `p9N/scripts/lib/` the one library module the pinned
// check of 90 and 91 imports (the scripts of 92, 93 and 94 import none, so their copies hold none), `p9N/node_modules` is a link to
// the repository's, and `p9N` is a `git init`. Phase 92's `92-check.mjs` also refuses unless its directory name starts with `QD-92-`,
// and reads its own `92-01-PLAN.md` (the subject table it checks itself against), `92-mutation-base.json` (its `phase_base`) and
// `92-ROWS.md` from that directory, so the copy keeps that prefix and holds those three beside the scripts. Phase 93's `93-check.mjs`
// refuses unless its directory name starts with `QD-93-` and reads beside itself its plan (`93-01-PLAN.md`, the subject table), its
// base record (`93-mutation-base.json`, whose `phase_base`, `a79258fa`, is an ancestor of this branch), its rows ledger and its
// evidence, and `93-mutation.mjs` its three mutation records and its surface base, so `P93_COPIED` lists those twelve files and the
// copy keeps the `QD-93-` prefix. Phase 94's `94-check.mjs` is the same shape: it refuses unless its directory name starts with
// `QD-94-` and reads beside itself its plan (`94-01-PLAN.md`), its base record (`94-mutation-base.json`, whose `phase_base`,
// `22967ce9`, is an ancestor of this branch: Phase 94 is not squashed), its rows ledger (`94-ROWS.md`), its folds ledger
// (`94-FOLDS.md`) and its evidence, and `94-mutation.mjs` its close, coverage and surface records, so `P94_COPIED` lists those twelve
// files and the copy keeps the `QD-94-` prefix. A copy that lacks one of them is refused before any run, naming the file, because a
// run from it would refuse or read nothing and its row would record that as a judgement; the other copies are checked the same way.
// The runs that judge the real tree run from the repository root, with that copy's path; the `--self-test`s of 90, 91, 92, 93 and 94
// run from their copy, where the script's directory is the one relative path its planted clone expects.
//
// One line of an earlier script is rewritten in its copy, and only one: Phase 90's and Phase 91's `check` script pin the branch
// they ran on (`const BRANCH = "arch-wave-16";`) and refuse every mode on any other. This phase runs on `arch-wave-17`, so the
// copy's pin is replaced by this script's `BRANCH`, exactly once per script (a script with none or two such lines is a finding).
// The pin states where the earlier phase worked and judges nothing the check reads, so rewriting it keeps every mode that reads
// the tree answerable. Phases 92, 93 and 94 worked on `arch-wave-17` too: `93-check.mjs` and `94-check.mjs` state `BRANCH =
// "arch-wave-17"` and check it in the modes that read their own base, which is why Phase 94's kept modes run on this branch and
// need no rewrite. Nothing else is rewritten.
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
//     ids, its trailers and its changeset; this phase's own `95-check.mjs` states those rules over this phase's commits, and `close`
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
//     `95-check.mjs` states those rules over this phase's commits, and its `close` runs them all. `rows` is the ledger of the five
//     audit test files' base titles, which only Phase 94's own commits change, so this phase's commits cannot move it. Run:
//     `foreign-held`, `shape`, `comments`, `stryker`, `records` (plain) and the three `--self-test`s (`94-check.mjs`,
//     `94-mutation.mjs`, `94-earlier-checks.mjs`, the last from its copy as 93's is). Each was confirmed on a clone of the base,
//     from its copy, to answer and to read only the tree or Phase 94's own range (`22967ce9..HEAD`, an ancestor of this branch):
//       foreign-held  `git log` and `git show` of `packages/audit/test/ForeignRows.test.ts` since Phase 94's base: no commit of this
//                     phase touches it.
//       shape         the sources and tests of `packages/audit` against Phase 94's stage rules: this phase edits none of them.
//       comments      the sources and tests of `packages/audit` and the spec documents, for the names Phase 94 deleted: this phase
//                     adds no such name (its own scan, `95-check.mjs comments`, reads its own removed names).
//       stryker       `stryker.audit.mjs` against its text at Phase 94's base, and Phase 94's close record: untouched here.
//       records       the spec documents that differ from Phase 94's base: the one mode that this phase's records commits move.
//
// A run removes its copies when it ends, and also when a refusal ends it before they are all made (an exit handler removes the
// copies, and the scratch root when they were all it held), so `95-check.mjs scratch-clean --check`, the last tree check of the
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
//              the subject table of `95-01-PLAN.md` (read when the script starts, so a paraphrase fails before any run). A computed
//              row expects the unmoved lines while its subject does not exist, and the moved line once exactly one commit since
//              `phase_base` has that subject; a moved line before its subject exists, or an unmoved line after, is a finding. A
//              subject that two commits carry is a finding of its own.
//
// Against `94-earlier-checks.mjs`'s ledger at Phase 94's own base (all its subjects and its review subjects present), the only
// rows that differ are the two commit lines of `91-pinned-check.mjs` and of its `--all-applied`: the two test commits of Phase 94
// that edit `ForeignRows.test.ts` have landed in this phase's base, so their lines carry the real hashes (`852d3e60a7`,
// `ec39a859f1`) where Phase 94's ledger wrote `<sha>`. Every other row of Phases 85 to 93 equals the row `94-earlier-checks.mjs`
// states (compared by label and by set, no line differs), so no row moved for a reason that is not Phase 94's, and none was
// widened. Phase 94's own eight rows were measured on the same clone: every one exits 0 at `phase_base` (five tree-reading modes and
// three self-tests, `596`, `190` and `86` passed), and `94-check.mjs records` is the one this phase moves.
//
// What the names this phase edits are read by. The names are `ConfigurePrologue`, `ExternalStore`, `GatesFeed`, `TimelineFeed`,
// `DiagnosticsFeed`, `ConfigureHeld`, `makeConfigure`, `makePairWriter` and `makeFailureMemo`, searched with `grep -cE` over every
// `.mjs` of Phases 85 to 94: hits are in `85-check.mjs` (12), `85-pinned-check.mjs` (2), `87-check.mjs` (36), `87-mutation.mjs` (14),
// `87-pinned-check.mjs` (2), `88-check.mjs` (1), `88-pinned-check.mjs` (2), `92-check.mjs` (55), `92-mutation.mjs` (4) and the
// wording of the ledger rows of the `NN-earlier-checks.mjs`. A hit is text a mode reads off the tree, text a `--self-test` plants,
// or a ledger row's own wording. The hits of `85-check.mjs` are the React hook `useSyncExternalStore` (the pattern matches it) and
// planted import lines, and those of `88-check.mjs` and the `85-`, `87-` and `88-pinned` checks are planted import lines and held
// test lists (`DiagnosticsFeed.test.ts`, `TimelineFeed.stop.test.ts`, which this phase holds); the mutation scripts name them in constants and `--self-test` text and read the tree in no mode run here. The runs that read what
// this phase edits, and the subject that moves each, were measured on a clone of the base with commits that carry the exact
// subjects and edit the files the table names (probes, not the phase's real edits, so the reasons below are the check's own
// format strings and each unpredictable tail is a token):
//   `pairWriter`   edits `ExternalStore.tst.ts`, which `87`, `88`, `90` (plain and `--all-applied`) and `91` (the same) pinned
//                  checks hold byte for byte at their base: each prints one more `differs from its base text at line <n>`.
//   `prologue`     `87-check.mjs prologue-shape` reads `makeConfigure`'s body for the six calls the prologue made in order, and prints
//                  `makeConfigure never calls held(` and `… hold(` once the held read and the hold are gone: the row turns from
//                  exit 0 to exit 1 with those two reasons alone. `ConfigurePrologue.test.ts` is held by `88`, `90` (both) and `91`
//                  (both) and not by `87`, so five rows gain one line. `92-check.mjs gatesfeed-body-held` holds the gates feed from
//                  its inputs doc line to its end: a changed body prints `the text from the inputs doc line differs from the base's,
//                  at its line <n>: <the first differing line>`.
//   `publish`      the gates feed's import of `./ExternalStore.ts` names another binding: `the import of ./ExternalStore.ts differs
//                  from the base's`.
//   `memo`         a new import of `effect/Result`: `a new import of effect/Result`.
//   `decision`, `amendments`, `behaviours`   `93-check.mjs records` and `94-check.mjs records` read every spec document that differs
//                  from their own base and count the Change History entries each gained. Phase 94 revised the index, the traceability
//                  matrix and the invariants after Phase 93, so `93-check.mjs records` already prints three lines at the base and
//                  each gains this phase's entry (`gained 3 … : 1.421, 1.420, 1.419`); `94-check.mjs records` exits 0 at the base,
//                  and prints, for the commit that bumps a document a second time, the same line with two entries, for each id
//                  the phase defines that Phase 94 did not reserve (`ADR-QD-208` in the born decision and the index, `BEH-QD-811`
//                  to `BEH-QD-814`, `INV-QD-435` and `INV-QD-436`), and for each dated note and amended banner whose ids are this
//                  phase's (six notes, nine banners), which are not the two shapes its judge states. `93-check.mjs` reads only the
//                  notes that name its own change record, so none of this phase's notes or banners reach it. Each date a record
//                  carries is the date of its bump (`<date>`), which the plans of this phase require; a record dated otherwise is
//                  a finding of Phase 93's and Phase 94's own date rule and is reconciled by a reviewed edit. The rehearsal of the
//                  planted records commits found one, measured on the day after Phase 94's records were written: the five amended
//                  banners Phase 94 dated 2026-11-27 in `spec/invariants.md` are read by both judges against that document's one
//                  revision, so once the behaviours commit bumps it on a later day each judge prints one line for each of the five
//                  (`spec/invariants.md: the note is dated 2026-11-27, the revision 1.240 is dated <date>`, and the same with the
//                  line number in `94-check.mjs`). The probe that measured this ledger ran on 2026-11-27 and could not see them; no
//                  other document this phase bumps holds a note of Phase 93's or Phase 94's. The two rows state the five lines
//                  exactly, keyed on the behaviours subject; they were not widened.
//   `basePins`     two new test files in `packages/devtools/test/model`: no earlier pinned check holds a path that did not exist at
//                  its base in that directory, so no row moves. The subject stays in `SUBJECT` so a commit that carries it twice is
//                  still found.
// The edits to `TimelineFeed.ts`, `DiagnosticsFeed.ts` and `ExternalStore.ts` are read by no run here but through the shape
// checks of `87-check.mjs` (`feeds-supply-only-engine`, `built-feeds-once`), which count the calls of `makeConfigure(` and
// `makeStatedRun(` in each feed and the helper that builds them: a prediction that this phase's real edits keep each at one, which
// plan 08's rehearsal measures. The pinned-by lists of `85-`, `87-` and `88-check.mjs records` keep naming rows of tests that exist
// as long as the phase keeps the titles it names (`CP1` to `CP8` of `ConfigurePrologue.test.ts` retargeted, none removed).
//
// The subjects of the rehearsal's correction (`chore(95-08)`), of the optional kill commit (`test(95-19)`) and of the
// reconciliation (`chore(95-20)`) are not keyed: what they move is unknown until they exist. A row such a commit moves, a row any
// other table commit without a `SUBJECT` key moves, and a row whose prediction the rehearsal falsifies, is reconciled by a reviewed
// edit that adds the subject, byte for byte, as a `SUBJECT` key and a computed row resolved to the measured line, never by widening
// a row.
//
// The line compared is the last stdout line when the run exits 0, and otherwise the first stderr line that is not blank, not
// indented and does not begin `node:` (Node's own stack header); a `reasons` row compares every such stderr line.
//
// Prints `<check>: exit <n>: <line>` for each run and exits 0 only when every run matches its row. From the repository root:
//   node <this directory>/95-earlier-checks.mjs [--base <rev>]
//   node <this file> --measure     prints each run as a ledger row and judges nothing
//   node <this file> --self-test
// `--base <rev>` names the commit the subjects are counted from, for a clone where `95-mutation-base.json` does not exist yet.
//
// Shortcuts: the ledger is a few lines per row, written by hand from `--measure`'s output; a row that holds a count (`self-test:
// <n> passed`) is the count of the day the earlier script was archived, so editing an earlier script is a finding of its own.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The scratch root of the phase (the one `95-check.mjs` calls <S>) and, under it, the directory the copies are made in. */
const OUT = join(realpathSync(process.env.TMPDIR ?? "/tmp"), "qd95", "earlier");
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
/** The directories of Phases 90 and 91 their modes read (the bench analyses of 90, the spike patches and outputs of 91). */
const DIRECTORIES = { p90: ["bench"], p91: ["spike"], p92: [], p93: [], p94: [] };
/** The library module the pinned checks of Phases 90 and 91 import by a relative path out of their own directory. */
const LIBRARY = { p90: ["scripts/lib/typescript-server-child.mjs"], p91: ["scripts/lib/typescript-server-child.mjs"], p92: [], p93: [], p94: [] };
/** What the scripts of Phase 92 read from their own directory: its plan (the subject table), its base record and its ledger. */
const P92_COPIED = ["92-check.mjs", "92-mutation.mjs", "92-earlier-checks.mjs", "92-01-PLAN.md", "92-mutation-base.json", "92-mutation-close.json", "92-coverage-base.json", "92-coverage-close.json", "92-surface-base.json", "92-ROWS.md", "92-RED-EVIDENCE.md"];
/** What the scripts of Phase 93 read from their own directory: its plan (the subject table), its base and close records, its coverage records, its surface base, its rows ledger and its evidence. */
const P93_COPIED = ["93-check.mjs", "93-mutation.mjs", "93-earlier-checks.mjs", "93-01-PLAN.md", "93-mutation-base.json", "93-mutation-close.json", "93-mutation-full.json", "93-coverage-base.json", "93-coverage-close.json", "93-surface-base.json", "93-ROWS.md", "93-RED-EVIDENCE.md"];
/** What the scripts of Phase 94 read from their own directory: its plan (the subject table), its base and close records, its coverage records, its surface base, its rows and folds ledgers and its evidence. */
const P94_COPIED = ["94-check.mjs", "94-mutation.mjs", "94-earlier-checks.mjs", "94-01-PLAN.md", "94-mutation-base.json", "94-mutation-close.json", "94-coverage-base.json", "94-coverage-close.json", "94-surface-base.json", "94-ROWS.md", "94-FOLDS.md", "94-RED-EVIDENCE.md"];
const COPIED = { p85: P85_COPIED, p86: P86_COPIED, p87: P87_COPIED, p88: P88_COPIED, p89: P89_COPIED, p90: P90_COPIED, p91: P91_COPIED, p92: P92_COPIED, p93: P93_COPIED, p94: P94_COPIED };
const PHASE_PREFIX = { p85: "QD-85-", p86: "QD-86-", p87: "QD-87-", p88: "QD-88-", p89: "QD-89-", p90: "QD-90-", p91: "QD-91-", p92: "QD-92-", p93: "QD-93-", p94: "QD-94-" };
/** Where in its copy a phase's scripts sit: the empty string is the copy root, Phases 90 and 91 sit in a repository-shaped tree. */
const SUBDIRECTORY = { p90: ".planning/phases/QD-90-earlier", p91: ".planning/phases/QD-91-earlier", p92: ".planning/phases/QD-92-earlier", p93: ".planning/phases/QD-93-earlier", p94: ".planning/phases/QD-94-earlier" };
/** The copies that are a repository of their own, and the check script of each that pins its branch. */
const REPOSITORY = ["p90", "p91", "p92", "p93", "p94"];
const BRANCH_PIN = { p90: "90-check.mjs", p91: "91-check.mjs" };



// ---- the subjects ----

/** The commit subjects of this phase that this script keys on, each copied byte for byte from the subject table of `95-01-PLAN.md`. */
const SUBJECT = {
  basePins: "test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure",
  pairWriter: "refactor(95-11): state the unchanged-pair rule once as a writer over the parts",
  prologue: "refactor(95-12): move each feed's held inputs and closed guard into the configure prologue",
  publish: "refactor(95-14): publish the gates snapshot through the pair writer",
  memo: "refactor(95-15): keep each gates source's previous failure in one memo",
  decision: "docs(95-17): record the configure prologue decision",
  amendments: "docs(95-17): note the decisions the prologue move amends",
  behaviours: "docs(95-18): state that the configure prologue holds each feed's inputs",
};
const USED_SUBJECTS = Object.values(SUBJECT);

/** The subject column of the table of `95-01-PLAN.md`: the text in the backticks of the second cell of each row. */
const tableSubjects = (text) => text.split("\n").flatMap((line) => /^\| [0-9]{2} \| `([^`]+)`/.exec(line)?.slice(1) ?? []);

/** The reasons a subject this script keys a row on is not in the table, or is carried by two commits. */
const judgeSubjects = (wanted, table, log) => [
  ...(table.length === 0 ? ["the subject table of 95-01-PLAN.md holds no row"] : []),
  ...wanted.filter((s) => !table.includes(s)).map((s) => `the subject is not in the table of 95-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

// ---- the computed rows ----

/** A line a row prints once any of the subjects exists. */
const after = (line, ...subjects) => ({ line, present: (have) => subjects.some((s) => have.includes(s)) });

/** The row of a run that already exits 1 at the base: the base's lines, and each moved line once its subject exists. */
const rowWith = (base, entries, have) => ({ exit: 1, reasons: true, set: [...base, ...entries.filter(({ present }) => present(have)).map(({ line }) => line)] });

/** The row of a run that exits 0 at the base: its line, and, once any of its moves exists, exit 1 with the moved lines alone. */
const fromZero = (line, entries, have) => {
  const moved = entries.filter(({ present }) => present(have)).map((e) => e.line);
  return moved.length === 0 ? { exit: 0, line } : { exit: 1, reasons: true, set: moved };
};

const DEVTOOLS_TEST = "packages/devtools/test/model";
const DEVTOOLS_SRC = "packages/devtools/src/model";
/** What the pinned checks print for a held devtools test that was edited. */
const DIFFERS = (file) => `${DEVTOOLS_TEST}/${file}: differs from its base text at line <n>`;

/** The one line a pinned check adds for the pair writer's commit: it edits `ExternalStore.tst.ts`, which every pinned check of Phases 87, 88, 90 and 91 holds at its base. */
const PAIR_WRITER_MOVE = after(DIFFERS("ExternalStore.tst.ts"), SUBJECT.pairWriter);
/** The one line a pinned check adds for the prologue move: it edits `ConfigurePrologue.test.ts`, which every pinned check but 87's holds at its base. */
const PROLOGUE_MOVE_TEST = after(DIFFERS("ConfigurePrologue.test.ts"), SUBJECT.prologue);

const PROLOGUE_FILE = `${DEVTOOLS_SRC}/ConfigurePrologue.ts`;
/** What `87-check.mjs prologue-shape` prints once `makeConfigure` calls neither the held read nor the hold: the two names the check lists in its order of calls. */
const PROLOGUE_SHAPE_LINE = "prologue-shape: ConfigurePrologue.ts is the one configure prologue";
const PROLOGUE_SHAPE_MOVES = [
  after(`${PROLOGUE_FILE}: makeConfigure never calls held(`, SUBJECT.prologue),
  after(`${PROLOGUE_FILE}: makeConfigure never calls hold(`, SUBJECT.prologue),
];

const GATES_FEED = `${DEVTOOLS_SRC}/GatesFeed.ts`;
const GATES_BODY_LINE = "gatesfeed-body-held: the gates feed below its import block is the base's";
/**
 * What `92-check.mjs gatesfeed-body-held` prints for the gates feed once its body moves: the text from its inputs doc line differs
 * at some line (`<n>`), and the first differing line is printed whole up to a hundred characters (`<text>`, which a commit that
 * does not exist yet chooses), then each import the later commits change.
 */
const GATES_BODY_MOVES = [
  after(`${GATES_FEED}: the text from the inputs doc line differs from the base's, at its line <n>: <text>`, SUBJECT.prologue),
  after("the import of ./ExternalStore.ts differs from the base's", SUBJECT.publish),
  after("a new import of effect/Result", SUBJECT.memo),
];

/** What `93-check.mjs` and `94-check.mjs records` print for a spec document that gained more than one Change History entry since their own base: the newest entry first. */
const GAINED = (file, versions) => `${file} gained ${versions.length} Change History entries since phase_base, not one: ${versions.join(", ")}`;
/**
 * The spec documents this phase bumps that an earlier phase's records check already counts. `spec-revise.mjs` bumps the minor
 * version, so each new entry is the document's current newest plus one (measured on planted commits that carry the exact
 * subjects). `was93` is the versions gained since Phase 93's base, `was94` those since Phase 94's, newest first, and `by` the
 * commit of this phase that bumps the document.
 */
const BUMPED = [
  { file: "spec/README.md", was93: ["1.420", "1.419"], was94: ["1.420"], next: "1.421", by: SUBJECT.decision },
  { file: "spec/invariants.md", was93: ["1.239", "1.238"], was94: ["1.239"], next: "1.240", by: SUBJECT.behaviours },
  { file: "spec/traceability.md", was93: ["1.339", "1.338"], was94: ["1.339"], next: "1.340", by: SUBJECT.decision },
];
/**
 * The row of `93-check.mjs records`: it already exits 1 at the base (Phase 94 revised three documents Phase 93 revised), so each
 * of the three lines keeps its place and gains this phase's version once the commit that bumps the document exists. It reads
 * only the notes naming Phase 93's own change record, which this phase's notes do not, and no id.
 */
const records93 = (have) => ({
  exit: 1,
  reasons: true,
  set: [
    ...BUMPED.map(({ file, was93, next, by }) => GAINED(file, have.includes(by) ? [next, ...was93] : was93)),
    ...STALE_93_MOVES.filter(({ present }) => present(have)).map(({ line }) => line),
  ],
});

const RECORDS_94 = "records: every dated note is exactly one of the two shapes, dated as its document's one revision, and every id defined is reserved";
const BORN_ADR = "spec/decisions/208-the-configure-prologue-owns-the-held-input.md";
/** What `94-check.mjs records` prints for a record id defined in an added line that is not one of Phase 94's reserved ids. */
const DEFINES = (file, id) => `${file}:<n> defines ${id}, which is not a reserved id`;
/** What it prints for a dated note whose opening is not one of Phase 94's two shapes: the line's first ninety characters follow (`<text>`). */
const NOTE_OPENING = (file, opening) => `${file}:<n> opens a dated note that is not exactly its record shape: ${opening} <text>`;
const NOTE = "> **Note (<date>, ADR-QD-208, CCR-QD-487).**";
const AMENDED = "> **Amended in CCR-QD-487 (ARCH-142, <date>).**";
/** The documents the second decision commit adds a dated note to, and how many each: one line per note. */
const NOTED = [["192-feeds-and-the-dock-model-take-inputs-only-through-configure.md", 2], ["200-one-scoped-run-that-states-its-stop.md", 2], ["169-the-questions-panels-two-host-inputs-are-one-feed.md", 1], ["196-the-diagnostics-feed-folds-its-reading-as-a-value.md", 1]];
/** The behaviours and invariants the behaviours commit restates in place with an amended banner, and how many of each document. */
const RESTATED = [["spec/behaviors/28-devtools-screens.md", 6], ["spec/invariants.md", 3]];
const repeat = (n, line, subject) => Array.from({ length: n }, () => after(line, subject));
/** The amended banners Phase 94 dated in `spec/invariants.md`: the day it wrote them, which this phase's bump of that document is not, and how many (measured by the rehearsal). */
const STALE_BANNER_DATE = "2026-11-27";
const STALE_BANNERS = 5;
const INVARIANTS_NEXT = BUMPED.find(({ file }) => file === "spec/invariants.md")?.next ?? "";
/** What `93-check.mjs records` prints for one such banner once the document's revision is dated another day. */
const STALE_93 = `spec/invariants.md: the note is dated ${STALE_BANNER_DATE}, the revision ${INVARIANTS_NEXT} is dated <date>`;
/** What `94-check.mjs records` prints for the same banner: the line number of the banner is in front. */
const STALE_94 = `spec/invariants.md:<n>: the note is dated ${STALE_BANNER_DATE}, the revision ${INVARIANTS_NEXT} is dated <date>`;
const STALE_93_MOVES = repeat(STALE_BANNERS, STALE_93, SUBJECT.behaviours);
/**
 * The row of `94-check.mjs records`: it exits 0 at the base, and once a commit of this phase exists it prints, for the documents
 * that commit bumps, the reasons Phase 94's judge finds: a document gained two entries since Phase 94's base, an id defined that
 * Phase 94 did not reserve, and every dated note or banner of this phase, whose ids are not Phase 94's two shapes.
 */
const RECORDS_94_MOVES = [
  ...BUMPED.map(({ file, was94, next, by }) => after(GAINED(file, [next, ...was94]), by)),
  after(DEFINES(BORN_ADR, "ADR-QD-208"), SUBJECT.decision),
  after(DEFINES("spec/decisions/index.yaml", "ADR-QD-208"), SUBJECT.decision),
  ...NOTED.flatMap(([name, n]) => repeat(n, NOTE_OPENING(`spec/decisions/${name}`, NOTE), SUBJECT.amendments)),
  ...["BEH-QD-811", "BEH-QD-812", "BEH-QD-813", "BEH-QD-814"].map((id) => after(DEFINES("spec/behaviors/28-devtools-screens.md", id), SUBJECT.behaviours)),
  ...["INV-QD-435", "INV-QD-436"].map((id) => after(DEFINES("spec/invariants.md", id), SUBJECT.behaviours)),
  ...RESTATED.flatMap(([file, n]) => repeat(n, NOTE_OPENING(file, AMENDED), SUBJECT.behaviours)),
  ...repeat(STALE_BANNERS, STALE_94, SUBJECT.behaviours),
];
const records94 = (have) => fromZero(RECORDS_94, RECORDS_94_MOVES, have);

/** What `86-pinned-check.mjs` prints on the base: one reason per file a later phase edited, Phase 93's react edits among them. */
const PINNED_86 = [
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
];

/** What `87-pinned-check.mjs` prints on the base: the devtools test files a later phase edited. */
const PINNED_87 = [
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
];

/** What `88-pinned-check.mjs` prints on the base. */
const PINNED_88 = [
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/devtools/src/index.ts: differs from its base text at line <n>",
  "packages/devtools/src/react/index.ts: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text before the region stop-ledger-refusals, at line <n>",
];

/** What `89-pinned-check.mjs` prints on the base: its audit files, Phase 94's edits among them. */
const PINNED_89 = [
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
];

/** What `90-pinned-check.mjs` prints on the base. */
const PINNED_90 = [
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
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

/** What `90-pinned-check.mjs --all-applied` prints on the base: the plain run's set and the one commit it asks for that does not exist. */
const PINNED_90_ALL = [
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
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

/** What `91-pinned-check.mjs` prints on the base, plain and with `--all-applied`: the squash commit shows as the one that changed every file the earlier phases' own commits changed, and the files Phases 92, 93 and 94 edited differ from their base. */
const PINNED_91 = [
  "packages/react/test/HydrationDropEvents.test.ts was deleted",
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditEntry.test.ts: differs from its base text at line <n>",
  "packages/audit/test/AuditEntry.tst.ts: differs from its base text at line <n>",
  "packages/audit/test/HostBatch.tst.ts: differs from its base text at line <n>",
  "packages/audit/test/UnwrittenRow.test.ts: differs from its base text at line <n>",
  "packages/audit/test/UnwrittenRow.tst.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/DockModel.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/Gates.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.adapter.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/Lens.questions.characterisation.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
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
  "packages/react/test/GateWriter.reconcile.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 86's pinned check holds it (only \"refactor(91-11): fold the gate registry constructor into the gate writer\" may)",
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

/** The computations a `computed` row names: the row each expects of the subjects that exist. */
const COMPUTED = {
  prologue87: (have) => fromZero(PROLOGUE_SHAPE_LINE, PROLOGUE_SHAPE_MOVES, have),
  pinned87: (have) => rowWith(PINNED_87, [PAIR_WRITER_MOVE], have),
  pinned88: (have) => rowWith(PINNED_88, [PAIR_WRITER_MOVE, PROLOGUE_MOVE_TEST], have),
  pinned90: (have) => rowWith(PINNED_90, [PAIR_WRITER_MOVE, PROLOGUE_MOVE_TEST], have),
  pinned90All: (have) => rowWith(PINNED_90_ALL, [PAIR_WRITER_MOVE, PROLOGUE_MOVE_TEST], have),
  pinned91: (have) => rowWith(PINNED_91, [PAIR_WRITER_MOVE, PROLOGUE_MOVE_TEST], have),
  pinned91All: (have) => rowWith(PINNED_91, [PAIR_WRITER_MOVE, PROLOGUE_MOVE_TEST], have),
  gatesBody92: (have) => fromZero(GATES_BODY_LINE, GATES_BODY_MOVES, have),
  records93,
  records94,
};

/** The ledger with each computed row replaced by what its computation expects of `have`, the subjects that exist. */
const resolve = (ledger, have) => ledger.map((row) => (row.computed === undefined ? row : { label: row.label, ...COMPUTED[row.computed](have) }));

// ---- what is run ----

const mk = (copy, file, ...args) => ({ label: [file, ...args].join(" "), copy, file, args });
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
  { label: "86-pinned-check.mjs", exit: 1, reasons: true, set: PINNED_86 },
  { label: "85-check.mjs --self-test", exit: 0, line: "self-test: 245 passed" },
  { label: "85-pinned-check.mjs --self-test", exit: 0, line: "self-test: 37 passed" },
  { label: "85-mutation.mjs --self-test", exit: 0, line: "self-test: 57 passed" },
  { label: "85-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 17 passed" },
  { label: "86-check.mjs --self-test", exit: 0, line: "self-test: 262 passed" },
  { label: "86-pinned-check.mjs --self-test", exit: 0, line: "self-test: 18 passed" },
  { label: "86-mutation.mjs --self-test", exit: 0, line: "self-test: 64 passed" },
  { label: "86-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 21 passed" },
  { label: "87-check.mjs stated-run-shape", exit: 0, line: "stated-run-shape: StatedRun.ts is the one run that states its stop" },
  { label: "87-check.mjs prologue-shape", computed: "prologue87" },
  { label: "87-check.mjs feeds-supply-only-engine", exit: 0, line: "feeds-supply-only-engine: timeline, diagnostics, gates supply only their engine" },
  { label: "87-check.mjs session-stop", exit: 0, line: "session-stop: the session starts its runs through the stated run" },
  { label: "87-check.mjs simulator-pre", exit: 0, line: "simulator-pre: the broken-run box is a labelled preformatted block" },
  { label: "87-check.mjs onfailure-gone", exit: 0, line: "onfailure-gone: no failure hook remains" },
  { label: "87-check.mjs built-feeds-once", exit: 0, line: "built-feeds-once: test/builtFeeds.ts builds and configures through one helper" },
  { label: "87-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "87-pinned-check.mjs", computed: "pinned87" },
  { label: "87-check.mjs --self-test", exit: 0, line: "self-test: 301 passed" },
  { label: "87-pinned-check.mjs --self-test", exit: 0, line: "self-test: 35 passed" },
  { label: "87-mutation.mjs --self-test", exit: 0, line: "self-test: 103 passed" },
  { label: "87-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 21 passed" },
  { label: "88-check.mjs box-keys-itself", exit: 0, line: "box-keys-itself: the stopped box keys itself, decides its alert at mount and records at commit; the notices hand it the notice whole" },
  { label: "88-check.mjs ledger-module", exit: 0, line: "ledger-module: the stop ledger is one React-free module holding stop and count, imported in src only by the box and the hook" },
  { label: "88-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "88-pinned-check.mjs", computed: "pinned88" },
  { label: "88-check.mjs --self-test", exit: 0, line: "self-test: 302 passed" },
  { label: "88-pinned-check.mjs --self-test", exit: 0, line: "self-test: 38 passed" },
  { label: "88-mutation.mjs --self-test", exit: 0, line: "self-test: 68 passed" },
  { label: "88-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 46 passed" },
  { label: "89-check.mjs entry-points-first", exit: 0, line: "entry-points-first: archiveAuditTrail, verifySequenceIntegrity, planRetention, planPurge each admit the batch first; planPurge does not call planRetention; verifiedArchiveFacts takes AdmittedRows" },
  { label: "89-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "89-pinned-check.mjs", exit: 1, reasons: true, set: PINNED_89 },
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
  { label: "92-check.mjs gatesfeed-body-held", computed: "gatesBody92" },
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

/** The working directory of a run: the repository root, except for a `--self-test` of Phase 90 or 91, which expects its own directory as the relative path from where it runs. */
const cwdOf = (row, root) => (REPOSITORY.includes(row.copy) && row.args.includes("--self-test") ? join(OUT, row.copy) : root);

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
const HISTORY_MODES = ["base", "scan-ids", "scan-forbidden", "trailers", "homes", "changesets", "admission-step", "port-facts", "commit", "unchanged", "scratch", "scratch-clean", "variant", "madge-probe", "seen-failing", "rows", "circular", "barrel", "surface", "close"];

const selfTest = () => {
  const concrete = (line) => line.replaceAll("<n>", "12").replaceAll("<sha>", "0123456789").replaceAll("<date>", "2026-11-27").replaceAll("<text>", "some text of the line");
  const toRun = (row) => ({ label: row.label, status: row.exit, line: concrete(row.line ?? row.set?.[0] ?? ""), set: row.set?.map(concrete) });
  /** The ledger as it reads when exactly `have` are among the commit subjects since `phase_base`. */
  const at = (have) => resolve(LEDGER, have);
  const rowAt = (label, have) => at(have).find((r) => r.label === label);
  const setAt = (label, have) => [...rowAt(label, have).set].sort().join("|");
  const exitAt = (label, have) => rowAt(label, have).exit;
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
  const has = (label, have, line) => rowAt(label, have).set.includes(line);
  const size = (label, have) => (rowAt(label, have).set ?? []).length;
  const count = (label, have, line) => (rowAt(label, have).set ?? []).filter((l) => l === line).length;
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), "qd95-st-"));
  mkdirSync(join(tmp, ".planning/phases/QD-1-a"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-2-b"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-22-c"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/other/QD-3-d"), { recursive: true });
  const found = [findPhases(tmp, "QD-1-"), findPhases(tmp, "QD-2-"), findPhases(tmp, "QD-3-")].map((names) => names.map((n) => n.slice(tmp.length + 1)));
  const rooted = [judgeRoot(tmp), judgeRoot(join(tmp, ".planning"))];
  // The copies of a run: removed when it ends, with the scratch root when they were all it held, and not a sibling of them.
  const copies = join(tmp, "qd95", "earlier");
  mkdirSync(join(copies, "p89"), { recursive: true });
  removeCopies(copies);
  const aloneGone = !existsSync(copies) && !existsSync(join(tmp, "qd95"));
  mkdirSync(join(copies, "p89"), { recursive: true });
  mkdirSync(join(tmp, "qd95", "clone"), { recursive: true });
  removeCopies(copies);
  const siblingKept = !existsSync(copies) && existsSync(join(tmp, "qd95", "clone"));
  // A copy of Phase 94 with every file, and each copy with one of them left out.
  const whole = join(tmp, "whole");
  mkdirSync(whole);
  for (const f of P94_COPIED) writeFileSync(join(whole, f), "x");
  const wholeMissing = missingIn(whole, P94_COPIED);
  const leftOut = P94_COPIED.map((f) => {
    const dir = join(tmp, `without-${f}`);
    cpSync(whole, dir, { recursive: true });
    rmSync(join(dir, f));
    return [f, judgeCopy("p94", missingIn(dir, P94_COPIED))];
  });
  rmSync(tmp, { recursive: true, force: true });
  const pinned86 = index("86-pinned-check.mjs");
  const plannedTable = "| Plan | Subject | Paths |\n| ---- | ------- | ----- |\n| 01 | `docs(95-01): record the mutation base` | `<D>95-mutation.mjs` |\n| 11 | `refactor(95-11): a b` | `x`, `y` |\nsome text | `not a row`\n";
  const three = "85-check.mjs three-predicates";
  const planPath = join(dirname(fileURLToPath(import.meta.url)), "95-01-PLAN.md");
  const realTable = existsSync(planPath) ? tableSubjects(readFileSync(planPath, "utf8")) : undefined;
  // The runs each subject moves, in the order RUNS lists them, and the label of each computed row.
  const PINNED = ["87-pinned-check.mjs", "88-pinned-check.mjs", "90-pinned-check.mjs", "90-pinned-check.mjs --all-applied", "91-pinned-check.mjs", "91-pinned-check.mjs --all-applied"];
  const PINNED_WITH_PROLOGUE_TEST = PINNED.slice(1);
  const PROLOGUE_SHAPE = "87-check.mjs prologue-shape";
  const GATES_BODY = "92-check.mjs gatesfeed-body-held";
  const RECORDS_93_LABEL = "93-check.mjs records";
  const RECORDS_94_LABEL = "94-check.mjs records";
  const PROLOGUE_LINES = PROLOGUE_SHAPE_MOVES.map((m) => m.line);
  const MOVES_BY_SUBJECT = {
    basePins: [],
    pairWriter: PINNED,
    prologue: [PROLOGUE_SHAPE, ...PINNED_WITH_PROLOGUE_TEST, GATES_BODY],
    publish: [GATES_BODY],
    memo: [GATES_BODY],
    decision: [RECORDS_93_LABEL, RECORDS_94_LABEL],
    amendments: [RECORDS_94_LABEL],
    behaviours: [RECORDS_93_LABEL, RECORDS_94_LABEL],
  };
  const ALL_COMPUTED = [PROLOGUE_SHAPE, ...PINNED, GATES_BODY, RECORDS_93_LABEL, RECORDS_94_LABEL];
  const PAIR = DIFFERS("ExternalStore.tst.ts");
  const PROLOGUE_TEST = DIFFERS("ConfigurePrologue.test.ts");
  const BODY = GATES_BODY_MOVES.map((m) => m.line);
  const cases = [
    // The judge: fixed rows and reasons rows.
    ["a matching set of runs passes", judgeLedger(ok, ledger).length === 0],
    ["a matching exit with another line fails, naming both lines", judgeLedger(swap(0, { line: "changed" }), ledger).join() === `${ledger[0].label}: expected the line "${ledger[0].line}", got "changed"`],
    ["a matching line with another exit fails, naming the run and both statuses", judgeLedger(swap(0, { status: 1 }), ledger).join() === `${ledger[0].label}: expected exit 0, got exit 1: ${ledger[0].line}`],
    ["an exit that was 1 now 0 fails", judgeLedger(swap(pinned86, { status: 0 }), ledger).length === 1],
    ["a changed self-test count fails", judgeLedger(swap(ok.length - 1, { line: "self-test: 1 passed" }), ledger).length === 1],
    ["a missing run fails, naming it", judgeLedger(ok.slice(1), ledger).join() === `missing run: ${ledger[0].label}`],
    ["a run no row names fails", judgeLedger([...ok, { label: "extra", status: 0, line: "x" }], ledger).join() === "unexpected run: extra"],
    ["no run at all fails, and so does no row at all", judgeLedger([], ledger).includes("no run to judge") && judgeLedger([], ledger).length === ledger.length + 1 && judgeLedger(ok, []).includes("no ledger row to judge by") && judgeLedger(ok, []).length === ok.length + 1 && judgeLedger([], []).join() === "no run to judge,no ledger row to judge by"],
    ["a run with no row and a row with no run are each one finding", judgeLedger([...ok.slice(1), { label: "extra", status: 0, line: "x" }], ledger).join() === `missing run: ${ledger[0].label},unexpected run: extra`],
    ["the reasons row passes its measured set, in any order", judgeLedger(swap(pinned86, { set: [...ledger[pinned86].set].reverse() }), ledger).length === 0 && ledger[pinned86].set.length === 25],
    ["the reasons row fails when one reason is added, naming it", judgeLedger(swap(pinned86, { set: [...ledger[pinned86].set, "extra.ts is reported as M against its base, not unchanged"] }), ledger).join() === `86-pinned-check.mjs: unexpected reason "extra.ts is reported as M against its base, not unchanged"`],
    ["the reasons row fails when one reason is dropped, naming it", judgeLedger(swap(pinned86, { set: ledger[pinned86].set.slice(1) }), ledger).join() === `86-pinned-check.mjs: missing reason "${ledger[pinned86].set[0]}"`],
    ["the reasons row fails when a reason is reworded, in both directions", judgeLedger(swap(pinned86, { set: [...ledger[pinned86].set.slice(1), "other"] }), ledger).length === 2],
    ["the reasons row fails when the run exits 0", judgeLedger(swap(pinned86, { status: 0 }), ledger).length === 1],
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
    ["a self-test of Phase 90, 91, 92, 93 or 94 runs from its copy, and every other run from the root", ["p90", "p91", "p92", "p93", "p94"].every((c) => cwdOf({ copy: c, args: ["--self-test"] }, "/r") === join(OUT, c) && cwdOf({ copy: c, args: ["base"] }, "/r") === "/r") && cwdOf({ copy: "p89", args: ["--self-test"] }, "/r") === "/r"],
    // The branch pin of a copy.
    ["a script with one branch pin has it rewritten, and nothing else", pinBranch('a\nconst BRANCH = "arch-wave-16";\nb "arch-wave-16"\n', "x") .text === 'a\nconst BRANCH = "x";\nb "arch-wave-16"\n' && pinBranch('const BRANCH = "arch-wave-16";\n', "x").reasons.length === 0],
    ["a script with no branch pin, or two, is refused, naming the count", pinBranch("a\n", "x").reasons.join() === "0 lines pin the branch, not one" && pinBranch('const BRANCH = "a";\nconst BRANCH = "b";\n', "x").reasons.join() === "2 lines pin the branch, not one"],
    ["a second branch pin in the copy of Phase 90's or Phase 91's check is refused with this phase's branch in hand", ["90-check.mjs", "91-check.mjs"].every((file) => pinBranch(`// ${file}\nconst BRANCH = "arch-wave-16";\nconst BRANCH = "arch-wave-16";\n`, BRANCH).reasons.join() === "2 lines pin the branch, not one")],
    ["only the check scripts of Phase 90 and 91 are rewritten, and the branch is this phase's", Object.keys(BRANCH_PIN).join() === "p90,p91" && Object.values(BRANCH_PIN).join() === "90-check.mjs,91-check.mjs" && BRANCH === "arch-wave-17"],
    ["Phase 92's copy is a repository of its own that keeps its QD-92- prefix, holds what its modes read beside the scripts, needs no library and is not rewritten", REPOSITORY.includes("p92") && SUBDIRECTORY.p92 === ".planning/phases/QD-92-earlier" && PHASE_PREFIX.p92 === "QD-92-" && ["92-01-PLAN.md", "92-mutation-base.json", "92-ROWS.md"].every((f) => P92_COPIED.includes(f)) && LIBRARY.p92.length === 0 && !Object.hasOwn(BRANCH_PIN, "p92")],
    ["Phase 93's copy is a repository of its own that keeps its QD-93- prefix, holds the twelve files its scripts read beside them, needs no library and is not rewritten", REPOSITORY.includes("p93") && SUBDIRECTORY.p93 === ".planning/phases/QD-93-earlier" && PHASE_PREFIX.p93 === "QD-93-" && P93_COPIED.length === 12 && ["93-check.mjs", "93-mutation.mjs", "93-earlier-checks.mjs", "93-01-PLAN.md", "93-mutation-base.json", "93-mutation-close.json", "93-mutation-full.json", "93-coverage-base.json", "93-coverage-close.json", "93-surface-base.json", "93-ROWS.md", "93-RED-EVIDENCE.md"].every((f) => P93_COPIED.includes(f)) && LIBRARY.p93.length === 0 && DIRECTORIES.p93.length === 0 && !Object.hasOwn(BRANCH_PIN, "p93")],
    ["Phase 94's copy is a repository of its own that keeps its QD-94- prefix, holds the twelve files its scripts read beside them, needs no library and is not rewritten", REPOSITORY.includes("p94") && SUBDIRECTORY.p94 === ".planning/phases/QD-94-earlier" && PHASE_PREFIX.p94 === "QD-94-" && P94_COPIED.length === 12 && ["94-check.mjs", "94-mutation.mjs", "94-earlier-checks.mjs", "94-01-PLAN.md", "94-mutation-base.json", "94-mutation-close.json", "94-coverage-base.json", "94-coverage-close.json", "94-surface-base.json", "94-ROWS.md", "94-FOLDS.md", "94-RED-EVIDENCE.md"].every((f) => P94_COPIED.includes(f)) && LIBRARY.p94.length === 0 && DIRECTORIES.p94.length === 0 && !Object.hasOwn(BRANCH_PIN, "p94")],
    ["a copy that holds every file is complete, and the one that lacks one is refused before any run, naming that copy and that file", wholeMissing.length === 0 && judgeCopy("p94", wholeMissing).length === 0 && leftOut.length === 12 && leftOut.every(([f, reasons]) => reasons.join() === `the p94 copy lacks ${f}`) && judgeCopy("p94", ["a", "b"]).join() === "the p94 copy lacks a,the p94 copy lacks b"],
    // The copies of a run.
    ["the copies are made under the phase's scratch root, and removed with it when they were all it held, but never a sibling", OUT.endsWith(join("qd95", "earlier")) && aloneGone && siblingKept],
    // The subjects.
    ["the table of a plan names its subjects, one per row, and no other text", tableSubjects(plannedTable).join("|") === "docs(95-01): record the mutation base|refactor(95-11): a b"],
    ["a subject in the table passes, and one that is not names itself", judgeSubjects(["docs(95-01): record the mutation base"], tableSubjects(plannedTable), []).length === 0 && judgeSubjects(["docs(95-01): record the mutation base."], tableSubjects(plannedTable), []).join() === "the subject is not in the table of 95-01-PLAN.md: docs(95-01): record the mutation base."],
    ["a subject that differs from the table's by one byte, in either direction, is not in the table", ["refactor(95-11): a  b", "refactor(95-11): a", "Refactor(95-11): a b", "refactor(95-11): a b "].every((s) => judgeSubjects([s], tableSubjects(plannedTable), []).join() === `the subject is not in the table of 95-01-PLAN.md: ${s}`)],
    ["an empty table fails", judgeSubjects([], [], []).join() === "the subject table of 95-01-PLAN.md holds no row"],
    ["a subject that two commits carry fails, naming the count, and one that one commit or none carries passes", judgeSubjects(["refactor(95-11): a b"], tableSubjects(plannedTable), ["refactor(95-11): a b", "x", "refactor(95-11): a b"]).join() === "2 commits carry the subject: refactor(95-11): a b" && judgeSubjects(["refactor(95-11): a b"], tableSubjects(plannedTable), ["refactor(95-11): a b"]).length === 0 && judgeSubjects(["refactor(95-11): a b"], tableSubjects(plannedTable), []).length === 0],
    ["every subject is a plan commit of this phase, written once, and the ledger names no other", USED_SUBJECTS.every((s) => /^[a-z]+[(]95-[0-9]{2}[)]!?: /.test(s)) && new Set(USED_SUBJECTS).size === USED_SUBJECTS.length && USED_SUBJECTS.length === 8 && Object.keys(SUBJECT).join() === "basePins,pairWriter,prologue,publish,memo,decision,amendments,behaviours"],
    ["the subjects are the exact strings of the commit subject table", SUBJECT.basePins === "test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure" && SUBJECT.pairWriter === "refactor(95-11): state the unchanged-pair rule once as a writer over the parts" && SUBJECT.prologue === "refactor(95-12): move each feed's held inputs and closed guard into the configure prologue" && SUBJECT.publish === "refactor(95-14): publish the gates snapshot through the pair writer" && SUBJECT.memo === "refactor(95-15): keep each gates source's previous failure in one memo" && SUBJECT.decision === "docs(95-17): record the configure prologue decision" && SUBJECT.amendments === "docs(95-17): note the decisions the prologue move amends" && SUBJECT.behaviours === "docs(95-18): state that the configure prologue holds each feed's inputs"],
    ["every subject is a row of the subject table of the plan beside this script, which holds 35 rows", realTable === undefined || (realTable.length === 35 && judgeSubjects(USED_SUBJECTS, realTable, []).length === 0)],
    ["the optional kill commit, the rehearsal's correction and the reconciliation are keyed on no subject: what they move is unknown until they exist", !USED_SUBJECTS.some((s) => /^[a-z]+[(]95-(?:08|19|20)[)]/.test(s)) && !Object.hasOwn(SUBJECT, "kill") && !Object.hasOwn(SUBJECT, "correction")],
    // The shape of the ledger.
    ["every run names a copy the script makes", RUNS.every((r) => Object.hasOwn(COPIED, r.copy) && COPIED[r.copy].includes(r.file))],
    ["every run has one row and every row one run, under the same label, in the same order", RUNS.length === LEDGER.length && RUNS.every((r, i) => r.label === LEDGER[i].label) && new Set(RUNS.map((r) => r.label)).size === RUNS.length],
    ["the runs number 90, Phases 90 and 91 each run their four self-tests and Phases 92, 93 and 94 their three", RUNS.length === 90 && ["p90", "p91"].every((c) => RUNS.filter((r) => r.copy === c && r.args.includes("--self-test")).length === 4) && ["p92", "p93", "p94"].every((c, i) => RUNS.filter((r) => r.copy === c && r.args.includes("--self-test")).map((r) => r.file).join() === [`9${i + 2}-check.mjs`, `9${i + 2}-mutation.mjs`, `9${i + 2}-earlier-checks.mjs`].join())],
    ["Phase 92 runs its five tree-reading modes, Phase 93 its six and Phase 94 its five, and none of the modes the header drops", ["p92", "p93", "p94"].every((c, i) => RUNS.filter((r) => r.copy === c && r.file === `9${i + 2}-check.mjs` && !r.args.includes("--self-test")).map((r) => r.args.join(" ")).join() === ["golden-held,gatesfeed-body-held,shape,pins,records", "plan-golden-held,shape,seam,stryker,records,export-only", "foreign-held,shape,comments,stryker,records"][i])],
    ["Phase 89 runs entry-points-first, records, its pinned check and four self-tests", RUNS.filter((r) => r.copy === "p89").map((r) => r.label).join() === "89-check.mjs entry-points-first,89-check.mjs records,89-pinned-check.mjs,89-check.mjs --self-test,89-pinned-check.mjs --self-test,89-mutation.mjs --self-test,89-earlier-checks.mjs --self-test"],
    ["no history mode is run: no run is a base, a scan, a trailer, a clone or a close, but the two plain closes of 85 and 86", RUNS.every((r) => !HISTORY_MODES.some((m) => r.args.includes(m))) && RUNS.filter((r) => r.args.includes("--close")).map((r) => r.label).join() === "85-check.mjs records --close,86-check.mjs records --close"],
    ["every row states its judge once: a line, a reason set or a computation", LEDGER.every((r) => [r.line, r.reasons === true ? r.set : undefined, r.computed].filter((x) => x !== undefined).length === 1)],
    ["every computed row names a computation the script has, and every computation is named", LEDGER.filter((r) => r.computed !== undefined).every((r) => Object.hasOwn(COMPUTED, r.computed)) && Object.keys(COMPUTED).every((name) => LEDGER.some((r) => r.computed === name))],
    ["the computed rows are the ten this phase moves: the prologue shape, the six pinned rows that hold the devtools tests, the gates feed body and the two records rows", LEDGER.filter((r) => r.computed !== undefined).map((r) => r.label).join() === ALL_COMPUTED.join() && ALL_COMPUTED.length === 10],
    ["every label is unique, and with no subject the rows at exit 1 are 85's three-predicates, the pinned rows and Phase 93's records", new Set(LEDGER.map((r) => r.label)).size === LEDGER.length && ledger.filter((r) => r.exit === 1).map((r) => r.label).join() === `${three},86-pinned-check.mjs,${PINNED.slice(0, 2).join()},89-pinned-check.mjs,${PINNED.slice(2).join()},${RECORDS_93_LABEL}`],
    ["the rows read in the order RUNS lists in every state, so two runs on one tree print the same text", [none, [SUBJECT.prologue], every].every((have) => at(have).map((r) => r.label).join() === RUNS.map((r) => r.label).join())],
    // What each subject moves.
    ["each subject moves exactly the rows it explains, and the one that explains none moves none", Object.keys(SUBJECT).every((key) => moved(SUBJECT[key]).join("|") === MOVES_BY_SUBJECT[key].join("|")) && Object.keys(MOVES_BY_SUBJECT).join() === Object.keys(SUBJECT).join() && Object.values(MOVES_BY_SUBJECT).filter((labels) => labels.length === 0).length === 1],
    ["85's three-predicates row is fixed: no subject of this phase moves it, and it holds its two reasons", exitAt(three, none) === 1 && ledger[index(three)].set.length === 2 && ledger[index(three)].set.every((r) => r.startsWith("packages/devtools/src/model/DockModel.ts:")) && every.every((s) => JSON.stringify(at([s])[index(three)]) === JSON.stringify(ledger[index(three)]))],
    ["every fixed row is fixed: with every subject each row that is no computed row is as it is with none", ledger.every((r, i) => ALL_COMPUTED.includes(r.label) || JSON.stringify(at(every)[i]) === JSON.stringify(r))],
    // The pinned rows.
    ["with no subject each pinned row is its measured base set: 10 lines for 87, 9 for 88, 18 for 90, 19 with --all-applied, 80 for 91 plain and with --all-applied, 25 for the fixed 86 and 15 for the fixed 89", PINNED.every((l) => exitAt(l, none) === 1) && size("87-pinned-check.mjs", none) === 10 && size("88-pinned-check.mjs", none) === 9 && size("90-pinned-check.mjs", none) === 18 && size("90-pinned-check.mjs --all-applied", none) === 19 && size("91-pinned-check.mjs", none) === 80 && size("91-pinned-check.mjs --all-applied", none) === 80 && size("86-pinned-check.mjs", none) === 25 && size("89-pinned-check.mjs", none) === 15],
    ["the pair writer adds the edited type test to each of the six pinned rows, and nothing else", PINNED.every((l) => size(l, [SUBJECT.pairWriter]) === size(l, none) + 1 && has(l, [SUBJECT.pairWriter], PAIR) && count(l, [SUBJECT.pairWriter], PAIR) === 1) && PAIR === "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line <n>"],
    ["the prologue move adds the edited prologue test to each pinned row but 87's, which does not hold it, and nothing to the others", PINNED_WITH_PROLOGUE_TEST.every((l) => size(l, [SUBJECT.prologue]) === size(l, none) + 1 && has(l, [SUBJECT.prologue], PROLOGUE_TEST)) && size("87-pinned-check.mjs", [SUBJECT.prologue]) === size("87-pinned-check.mjs", none) && !has("87-pinned-check.mjs", every, PROLOGUE_TEST) && PROLOGUE_TEST === "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>"],
    ["with the pair writer and the prologue move each pinned row holds no line twice, 87's its base and one more line, and each of the other five its base and two more", PINNED.every((l) => new Set(rowAt(l, [SUBJECT.pairWriter, SUBJECT.prologue]).set).size === rowAt(l, [SUBJECT.pairWriter, SUBJECT.prologue]).set.length) && size("87-pinned-check.mjs", every) === size("87-pinned-check.mjs", none) + 1 && PINNED_WITH_PROLOGUE_TEST.every((l) => size(l, every) === size(l, none) + 2)],
    ["the plain and all-applied pinned rows of 91 are one set in every state, and 90's all-applied row holds the plain row's set and one line more", [none, [SUBJECT.pairWriter], [SUBJECT.prologue], every].every((have) => setAt("91-pinned-check.mjs", have) === setAt("91-pinned-check.mjs --all-applied", have) && size("90-pinned-check.mjs --all-applied", have) === size("90-pinned-check.mjs", have) + 1)],
    ["a pinned row run before its subject, judged after it, fails in both directions, and passes in each of its states", PINNED.every((l) => [SUBJECT.pairWriter, SUBJECT.prologue].filter((s) => s === SUBJECT.pairWriter || PINNED_WITH_PROLOGUE_TEST.includes(l)).every((s) => about(judgedAt(none, [s]), l).length === 1 && about(judgedAt([s], none), l).length === 1) && [none, [SUBJECT.pairWriter], [SUBJECT.prologue], [SUBJECT.pairWriter, SUBJECT.prologue], every].every((have) => about(judgedAt(have, have), l).length === 0))],
    ["a pinned row is not widened: an unexpected file fails whichever way, and a dropped base line fails", PINNED.every((l) => about(judgeLedger(at(every).map((r) => (r.label === l ? { ...toRun(r), set: [...toRun(r).set, "packages/devtools/test/model/Other.test.ts: differs from its base text at line 2"] } : toRun(r))), at(every)), l).length === 1 && about(judgeLedger(at(every).map((r) => (r.label === l ? { ...toRun(r), set: toRun(r).set.slice(1) } : toRun(r))), at(every)), l).length === 1)],
    ["the base sets hold none of the files this phase edits, and 91's holds the commit lines of Phase 94's two test commits with their real hashes", PINNED.every((l) => ["ExternalStore.tst.ts", "ConfigurePrologue.test.ts"].every((f) => !rowAt(l, none).set.some((r) => r.includes(`/${f}`)))) && ["852d3e60a7", "ec39a859f1"].every((sha) => rowAt("91-pinned-check.mjs", none).set.some((r) => r.includes(`changed by ${sha} `)))],
    // The prologue shape row.
    ["the prologue shape row is its base line with no commit, and exit 1 with the two names alone once the prologue move exists", rowAt(PROLOGUE_SHAPE, none).exit === 0 && rowAt(PROLOGUE_SHAPE, none).line === PROLOGUE_SHAPE_LINE && exitAt(PROLOGUE_SHAPE, [SUBJECT.prologue]) === 1 && rowAt(PROLOGUE_SHAPE, [SUBJECT.prologue]).line === undefined && setAt(PROLOGUE_SHAPE, [SUBJECT.prologue]) === [...PROLOGUE_LINES].sort().join("|") && PROLOGUE_LINES.join() === "packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls held(,packages/devtools/src/model/ConfigurePrologue.ts: makeConfigure never calls hold(" && [SUBJECT.pairWriter, SUBJECT.publish, SUBJECT.memo, SUBJECT.decision, SUBJECT.amendments, SUBJECT.behaviours, SUBJECT.basePins].every((s) => exitAt(PROLOGUE_SHAPE, [s]) === 0)],
    ["the prologue shape row run before the move and judged after it fails, run after and judged before it fails, and each of its states passes", about(judgedAt(none, [SUBJECT.prologue]), PROLOGUE_SHAPE).length === 1 && about(judgedAt([SUBJECT.prologue], none), PROLOGUE_SHAPE).length === 1 && [none, [SUBJECT.prologue], every].every((have) => about(judgedAt(have, have), PROLOGUE_SHAPE).length === 0)],
    // The gates feed body row.
    ["the gates feed body row is its base line with no commit, and exit 1 once any of the three commits that edit the feed exists", rowAt(GATES_BODY, none).exit === 0 && rowAt(GATES_BODY, none).line === GATES_BODY_LINE && [SUBJECT.prologue, SUBJECT.publish, SUBJECT.memo].every((s) => exitAt(GATES_BODY, [s]) === 1 && size(GATES_BODY, [s]) === 1) && [SUBJECT.basePins, SUBJECT.pairWriter, SUBJECT.decision, SUBJECT.amendments, SUBJECT.behaviours].every((s) => exitAt(GATES_BODY, [s]) === 0)],
    ["the prologue move prints the body reason, the gates publish the import of the pair writer's module, the memo the new import of the result module, each once, and the three together hold three lines", has(GATES_BODY, [SUBJECT.prologue], BODY[0]) && has(GATES_BODY, [SUBJECT.publish], BODY[1]) && has(GATES_BODY, [SUBJECT.memo], BODY[2]) && size(GATES_BODY, [SUBJECT.prologue, SUBJECT.publish, SUBJECT.memo]) === 3 && BODY[0] === "packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line <n>: <text>" && BODY[1] === "the import of ./ExternalStore.ts differs from the base's" && BODY[2] === "a new import of effect/Result" && size(GATES_BODY, every) === 3],
    ["the body reason is matched with its line number and its tail left open and its text before them whole, and the import reasons whole", one({ row: { exit: 1, reasons: true, set: [BODY[0]] }, run: { exit: 1, reasons: true, set: ["packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line 91: const a = 1;"] } }).length === 0 && one({ row: { exit: 1, reasons: true, set: [BODY[0]] }, run: { exit: 1, reasons: true, set: ["packages/devtools/src/model/GatesFeed.ts: the header comment differs from the base's"] } }).length === 2 && one({ row: { exit: 1, reasons: true, set: [BODY[1]] }, run: { exit: 1, reasons: true, set: ["the import of ./ExternalStore.ts is gone"] } }).length === 2],
    ["each gates feed state, run before its commit and judged after it, or the reverse, fails by one reason, and every state passes", [SUBJECT.prologue, SUBJECT.publish, SUBJECT.memo].every((s) => about(judgedAt(none, [s]), GATES_BODY).length === 1 && about(judgedAt([s], none), GATES_BODY).length === 1) && [none, [SUBJECT.prologue], [SUBJECT.prologue, SUBJECT.publish], [SUBJECT.prologue, SUBJECT.publish, SUBJECT.memo], every].every((have) => about(judgedAt(have, have), GATES_BODY).length === 0)],
    // The records rows.
    ["a document gained more than once is printed as the records modes print it, the newest version first", GAINED("a.md", ["2.1", "2.0"]) === "a.md gained 2 Change History entries since phase_base, not one: 2.1, 2.0" && GAINED("spec/README.md", ["1.421", "1.420", "1.419"]) === "spec/README.md gained 3 Change History entries since phase_base, not one: 1.421, 1.420, 1.419"],
    ["the records row of Phase 93 holds the three documents Phase 94 revised at the base, two entries each, and exit 1", exitAt(RECORDS_93_LABEL, none) === 1 && size(RECORDS_93_LABEL, none) === 3 && has(RECORDS_93_LABEL, none, GAINED("spec/README.md", ["1.420", "1.419"])) && has(RECORDS_93_LABEL, none, GAINED("spec/invariants.md", ["1.239", "1.238"])) && has(RECORDS_93_LABEL, none, GAINED("spec/traceability.md", ["1.339", "1.338"]))],
    ["the decision commit replaces the index and the traceability matrix's lines with three entries each, the behaviours commit the invariants' and adds the five stale banners, and the rest of the row keeps its size", size(RECORDS_93_LABEL, [SUBJECT.decision]) === 3 && has(RECORDS_93_LABEL, [SUBJECT.decision], GAINED("spec/README.md", ["1.421", "1.420", "1.419"])) && has(RECORDS_93_LABEL, [SUBJECT.decision], GAINED("spec/traceability.md", ["1.340", "1.339", "1.338"])) && has(RECORDS_93_LABEL, [SUBJECT.decision], GAINED("spec/invariants.md", ["1.239", "1.238"])) && !has(RECORDS_93_LABEL, [SUBJECT.decision], GAINED("spec/README.md", ["1.420", "1.419"])) && size(RECORDS_93_LABEL, [SUBJECT.behaviours]) === 3 + STALE_BANNERS && has(RECORDS_93_LABEL, [SUBJECT.behaviours], GAINED("spec/invariants.md", ["1.240", "1.239", "1.238"])) && has(RECORDS_93_LABEL, [SUBJECT.behaviours], GAINED("spec/README.md", ["1.420", "1.419"])) && size(RECORDS_93_LABEL, every) === 3 + STALE_BANNERS && [SUBJECT.basePins, SUBJECT.amendments, SUBJECT.prologue].every((s) => setAt(RECORDS_93_LABEL, [s]) === setAt(RECORDS_93_LABEL, none))],
    ["the records row of Phase 94 is its base line with no commit, and exit 1 once a commit that bumps or defines exists", exitAt(RECORDS_94_LABEL, none) === 0 && rowAt(RECORDS_94_LABEL, none).line === RECORDS_94 && [SUBJECT.decision, SUBJECT.amendments, SUBJECT.behaviours].every((s) => exitAt(RECORDS_94_LABEL, [s]) === 1 && rowAt(RECORDS_94_LABEL, [s]).line === undefined) && [SUBJECT.basePins, SUBJECT.pairWriter, SUBJECT.prologue, SUBJECT.publish, SUBJECT.memo].every((s) => exitAt(RECORDS_94_LABEL, [s]) === 0)],
    ["the decision commit prints the index and the matrix as gained twice, the born decision and the index entry as defining an unreserved id, and nothing else", size(RECORDS_94_LABEL, [SUBJECT.decision]) === 4 && has(RECORDS_94_LABEL, [SUBJECT.decision], GAINED("spec/README.md", ["1.421", "1.420"])) && has(RECORDS_94_LABEL, [SUBJECT.decision], GAINED("spec/traceability.md", ["1.340", "1.339"])) && has(RECORDS_94_LABEL, [SUBJECT.decision], "spec/decisions/208-the-configure-prologue-owns-the-held-input.md:<n> defines ADR-QD-208, which is not a reserved id") && has(RECORDS_94_LABEL, [SUBJECT.decision], "spec/decisions/index.yaml:<n> defines ADR-QD-208, which is not a reserved id")],
    ["the amendments commit prints one line for each of the six dated notes, two for each of the first two decisions and one for the others, none gained twice", size(RECORDS_94_LABEL, [SUBJECT.amendments]) === 6 && NOTED.every(([name, n]) => count(RECORDS_94_LABEL, [SUBJECT.amendments], NOTE_OPENING(`spec/decisions/${name}`, NOTE)) === n) && !rowAt(RECORDS_94_LABEL, [SUBJECT.amendments]).set.some((r) => r.includes("gained")) && NOTE_OPENING("spec/decisions/a.md", NOTE) === "spec/decisions/a.md:<n> opens a dated note that is not exactly its record shape: > **Note (<date>, ADR-QD-208, CCR-QD-487).** <text>"],
    ["the behaviours commit prints the invariants as gained twice, four behaviours and two invariants as unreserved ids, nine amended banners, six in the behaviours and three in the invariants, and the five banners Phase 94 dated in the invariants", size(RECORDS_94_LABEL, [SUBJECT.behaviours]) === 16 + STALE_BANNERS && has(RECORDS_94_LABEL, [SUBJECT.behaviours], GAINED("spec/invariants.md", ["1.240", "1.239"])) && ["BEH-QD-811", "BEH-QD-812", "BEH-QD-813", "BEH-QD-814"].every((id) => has(RECORDS_94_LABEL, [SUBJECT.behaviours], DEFINES("spec/behaviors/28-devtools-screens.md", id))) && ["INV-QD-435", "INV-QD-436"].every((id) => has(RECORDS_94_LABEL, [SUBJECT.behaviours], DEFINES("spec/invariants.md", id))) && count(RECORDS_94_LABEL, [SUBJECT.behaviours], NOTE_OPENING("spec/behaviors/28-devtools-screens.md", AMENDED)) === 6 && count(RECORDS_94_LABEL, [SUBJECT.behaviours], NOTE_OPENING("spec/invariants.md", AMENDED)) === 3 && AMENDED === "> **Amended in CCR-QD-487 (ARCH-142, <date>).**"],
    ["with every subject the records row of Phase 94 holds the three commits' lines once each, 4 and 6 and 21", size(RECORDS_94_LABEL, every) === 26 + STALE_BANNERS && size(RECORDS_94_LABEL, [SUBJECT.decision, SUBJECT.amendments]) === 10],
    ["the records rows run before a commit and judged after it fail, run after and judged before it fail, and each of their states passes", [SUBJECT.decision, SUBJECT.amendments, SUBJECT.behaviours].every((s) => about(judgedAt(none, [s]), RECORDS_94_LABEL).length >= 1 && about(judgedAt([s], none), RECORDS_94_LABEL).length >= 1) && [SUBJECT.decision, SUBJECT.behaviours].every((s) => about(judgedAt(none, [s]), RECORDS_93_LABEL).length >= 1 && about(judgedAt([s], none), RECORDS_93_LABEL).length >= 1) && [none, [SUBJECT.decision], [SUBJECT.decision, SUBJECT.amendments], [SUBJECT.amendments], [SUBJECT.behaviours], every].every((have) => about(judgedAt(have, have), RECORDS_94_LABEL).length === 0 && about(judgedAt(have, have), RECORDS_93_LABEL).length === 0)],
    ["the records rows are not widened: a document of the amendments in the set of Phase 93's row, a note that names another decision in Phase 94's, and a dropped line fail", about(judgeLedger(at(every).map((r) => (r.label === RECORDS_93_LABEL ? { ...toRun(r), set: [...toRun(r).set, "spec/decisions/192-x.md gained 2 Change History entries since phase_base, not one: 1.8, 1.7"] } : toRun(r))), at(every)), RECORDS_93_LABEL).length === 1 && about(judgeLedger(at(every).map((r) => (r.label === RECORDS_94_LABEL ? { ...toRun(r), set: toRun(r).set.map((l) => l.replace("ADR-QD-208, CCR-QD-487", "ADR-QD-209, CCR-QD-487")) } : toRun(r))), at(every)), RECORDS_94_LABEL).length === 12 && about(judgeLedger(at(every).map((r) => (r.label === RECORDS_94_LABEL ? { ...toRun(r), set: toRun(r).set.slice(1) } : toRun(r))), at(every)), RECORDS_94_LABEL).length >= 1],
    ["the versions a bump prints are the minor version above the newest the document holds, so a bump by another tool or a second bump of one document is a finding of its own", BUMPED.every(({ was93, was94, next }) => was93[0] === was94[0] && Number(next.split(".")[1]) === Number(was93[0].split(".")[1]) + 1 && next.split(".")[0] === was93[0].split(".")[0]) && BUMPED.map((b) => b.file).join() === "spec/README.md,spec/invariants.md,spec/traceability.md"],
    // The banners Phase 94 dated the day before this phase's bump of the invariants.
    ["the behaviours commit alone prints Phase 94's five banners of the invariants as dated before the revision, five times in each records row, with the line number only in Phase 94's, and no other commit prints them", [RECORDS_93_LABEL, RECORDS_94_LABEL].every((label) => [SUBJECT.behaviours].every((s) => count(label, [s], label === RECORDS_93_LABEL ? STALE_93 : STALE_94) === 5) && [none, [SUBJECT.basePins], [SUBJECT.pairWriter], [SUBJECT.prologue], [SUBJECT.publish], [SUBJECT.memo], [SUBJECT.decision], [SUBJECT.amendments], [SUBJECT.decision, SUBJECT.amendments]].every((have) => count(label, have, label === RECORDS_93_LABEL ? STALE_93 : STALE_94) === 0) && count(label, every, label === RECORDS_93_LABEL ? STALE_93 : STALE_94) === 5) && STALE_93 === "spec/invariants.md: the note is dated 2026-11-27, the revision 1.240 is dated <date>" && STALE_94 === "spec/invariants.md:<n>: the note is dated 2026-11-27, the revision 1.240 is dated <date>" && STALE_BANNERS === 5],
    ["a banner line is matched with its revision's date left open and its note date and version whole, a sixth or a fourth of them fails by the count, and a row run before the behaviours commit and judged after it, or the reverse, fails", one({ row: { exit: 1, reasons: true, set: [STALE_93] }, run: { exit: 1, reasons: true, set: ["spec/invariants.md: the note is dated 2026-11-27, the revision 1.240 is dated 2026-11-28"] } }).length === 0 && [["the note is dated 2026-11-26"], ["the revision 1.241 is dated"]].every(([from]) => one({ row: { exit: 1, reasons: true, set: [STALE_93] }, run: { exit: 1, reasons: true, set: [STALE_93.replace(from.includes("note") ? "the note is dated 2026-11-27" : "the revision 1.240 is dated", from)] } }).length === 2) && about(judgeLedger(at(every).map((r) => (r.label === RECORDS_93_LABEL ? { ...toRun(r), set: [...toRun(r).set, concrete(STALE_93)] } : toRun(r))), at(every)), RECORDS_93_LABEL).join() === `${RECORDS_93_LABEL}: expected 8 reasons, got 9` && about(judgeLedger(at(every).map((r) => (r.label === RECORDS_94_LABEL ? { ...toRun(r), set: toRun(r).set.filter((l, i, all) => l !== concrete(STALE_94) || i !== all.indexOf(concrete(STALE_94))) } : toRun(r))), at(every)), RECORDS_94_LABEL).join() === `${RECORDS_94_LABEL}: expected 31 reasons, got 30` && about(judgedAt(none, [SUBJECT.behaviours]), RECORDS_93_LABEL).length >= 1 && about(judgedAt([SUBJECT.behaviours], none), RECORDS_94_LABEL).length >= 1 && [none, [SUBJECT.behaviours], every].every((have) => about(judgedAt(have, have), RECORDS_93_LABEL).length === 0 && about(judgedAt(have, have), RECORDS_94_LABEL).length === 0)],
    // Phase 94's runs.
    ["Phase 94's five tree-reading modes and three self-tests are fixed rows: no subject of this phase moves them but the records row", ledger.filter((r) => r.label.startsWith("94-") && r.label !== RECORDS_94_LABEL).length === 7 && ledger.filter((r) => r.label.startsWith("94-") && r.label !== RECORDS_94_LABEL).every((r) => r.exit === 0 && every.every((s) => JSON.stringify(rowAt(r.label, [s])) === JSON.stringify(r)))],
  ];
  const failed = cases.filter(([, passed]) => !passed).map(([name]) => name);
  if (failed.length > 0) fail([`self-test failed: ${failed.join("; ")}`]);
  console.log(`self-test: ${cases.length} passed`);
};

/** Copies what each earlier phase's scripts read into `OUT`, and lays out the repository-shaped copies of Phases 90 and 91. */
const makeCopies = (root) => {
  // A refusal ends the process before the copies are all made, so the exit handler is what removes them then.
  process.on("exit", () => removeCopies());
  for (const [name, files] of Object.entries(COPIED)) {
    const from = findPhase(root, PHASE_PREFIX[name]);
    rmSync(join(OUT, name), { recursive: true, force: true });
    const to = join(OUT, name, SUBDIRECTORY[name] ?? "");
    mkdirSync(to, { recursive: true });
    for (const file of files) if (existsSync(join(from, file))) copyFileSync(join(from, file), join(to, file));
    const incomplete = judgeCopy(name, missingIn(to, files));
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
  }
};

/** Removes the copies, and the scratch root when they were all it held, so a run leaves nothing for `94-check.mjs scratch-clean --check` to find. */
const removeCopies = (out = OUT) => {
  rmSync(out, { recursive: true, force: true });
  try {
    rmdirSync(dirname(out));
  } catch {
    // the root holds something else, or is already gone
  }
};

/** The runs, each from its copy: the repository root is the working directory, except for the `--self-test`s of Phases 90 and 91. */
const runAll = (root, echo) => {
  const runs = [];
  for (const row of RUNS) {
    const cwd = cwdOf(row, root);
    const r = spawnSync("node", [join(OUT, row.copy, SUBDIRECTORY[row.copy] ?? "", row.file), ...row.args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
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
  const here = findPhase(root, "QD-95-");
  const table = tableSubjects(readFileSync(join(here, "95-01-PLAN.md"), "utf8"));
  const given = process.argv.indexOf("--base");
  const base = given >= 0 ? process.argv[given + 1] : JSON.parse(readFileSync(join(here, "95-mutation-base.json"), "utf8")).phase_base;
  const subjects = execFileSync("git", ["log", "--format=%s", `${base}..HEAD`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((s) => s !== "");
  const early = judgeSubjects(USED_SUBJECTS, table, subjects);
  if (early.length > 0) fail(early);
  makeCopies(root);
  const runs = runAll(root, (r) => console.log(`${r.label}: exit ${r.status}: ${r.line}`));
  removeCopies();
  const reasons = judgeLedger(runs, resolve(LEDGER, subjects));
  if (reasons.length > 0) fail(reasons);
  console.log(`earlier-checks: ${runs.length} runs, all match their rows`);
};

if (process.argv.includes("--self-test")) selfTest();
else if (process.argv.includes("--measure")) measure();
else run();

