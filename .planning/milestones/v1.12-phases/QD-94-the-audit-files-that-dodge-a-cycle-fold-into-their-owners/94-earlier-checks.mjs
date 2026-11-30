// Re-runs the tree-judging modes and the `--self-test` of Phase 85's to Phase 93's checks from scratch copies and compares each
// run with a ledger measured on a clone of the repository at this phase's `phase_base`.
//
// The earlier phases' directories are only read: the scripts they run (`NN-check.mjs`, `NN-pinned-check.mjs`, `NN-mutation.mjs`,
// `NN-earlier-checks.mjs` and the files each reads from its own directory, listed in `COPIED`) are copied to `<scratch>/earlier/p85/`
// to `<scratch>/earlier/p93/`, because each derives its own directory from its location and must neither write into, nor be run
// from, `.planning/milestones/` or the earlier phases' directories. No earlier file is edited, moved or staged, and no path
// constant of an earlier script is changed. A directory is found by its name prefix (`QD-85-` to `QD-93-`) under `.planning/phases/`
// or `.planning/milestones/*-phases/`, so the script keeps working when a phase is archived. The repository root is the working
// directory (refused unless it holds `.planning/phases`), and this phase's own directory is found by its prefix `QD-94-`.
// `85-earlier-checks.mjs` to `92-earlier-checks.mjs` compute the repository root from their own location, which a copy breaks, so only
// their `--self-test` runs. Phase 93's runs come last.
//
// Phase 90's, Phase 91's, Phase 92's and Phase 93's scripts name their own directory in a repository path (`D`) and, for 90 and 91, import
// `scripts/lib` by a relative path, so each copy is a small repository of its own: `p9N/.planning/phases/QD-9N-earlier/` holds the
// copied files (and, for Phase 90, `bench/`, for Phase 91, `spike/`), `p9N/scripts/lib/` the one library module the pinned check of
// 90 and 91 imports (Phase 92's scripts import none, so its copy holds none), `p9N/node_modules` is a link to the repository's, and
// `p9N` is a `git init`. Phase 93's copy is the same shape and holds the library of neither (`93-check.mjs`, `93-mutation.mjs` and
// `93-earlier-checks.mjs` import only `node:` modules, found by grep). Phase 92's `92-check.mjs` also refuses unless its directory name starts with `QD-92-`, and reads its own
// `92-01-PLAN.md` (the subject table it checks itself against), `92-mutation-base.json` (its `phase_base`) and `92-ROWS.md` from
// that directory, so the copy keeps that prefix and holds those three beside the scripts. Phase 93's `93-check.mjs` refuses unless
// its directory name starts with `QD-93-` and reads beside itself its plan (`93-01-PLAN.md`, the subject table), its base record
// (`93-mutation-base.json`, whose `phase_base`, `a79258fa`, is an ancestor of this branch: Phase 93 is not squashed), its rows ledger
// and its evidence, and `93-mutation.mjs` its three mutation records and its surface base, so `P93_COPIED` lists those twelve files
// and the copy keeps the `QD-93-` prefix. A copy that lacks one of them is refused before any run, naming the file, because a run
// from it would refuse or read nothing and its row would record that as a judgement; the other copies are checked the same way.
// The runs that judge the real tree run from the repository root, with that copy's path; the `--self-test`s of 90, 91, 92 and 93
// run from their copy, where the script's directory is the one relative path its planted clone expects.
//
// One line of an earlier script is rewritten in its copy, and only one: Phase 90's and Phase 91's `check` script pin the branch
// they ran on (`const BRANCH = "arch-wave-16";`) and refuse every mode on any other. This phase runs on `arch-wave-17`, so the
// copy's pin is replaced by this script's `BRANCH`, exactly once per script (a script with none or two such lines is a finding).
// The pin states where the earlier phase worked and judges nothing the check reads, so rewriting it keeps every mode that reads
// the tree answerable. Phases 92 and 93 worked on `arch-wave-17` too: `93-check.mjs` states `BRANCH = "arch-wave-17"` and checks it
// only in `base`, which is not run, so their copies need no rewrite and none is made. Nothing else is rewritten.
//
// What is not run, and why. The ledger would otherwise record a refusal, not a judgement.
//   History of Phases 85 to 91: every mode that reads `git log <phase_base>..HEAD` or demands the phase's `phase_base` as an
//     ancestor of HEAD. Milestone v1.11 reached `main` as one squash commit, so no phase 85 to 91 `phase_base`, and no planning
//     commit, is an ancestor of this branch, and each of those modes can only print `phase_base is not an ancestor of HEAD`. They
//     are `base`, `scan-ids`, `scan-forbidden` and `trailers` of every phase 85 to 91, `records --close` of 87 to 91,
//     `admission-step` (89), `port-facts` (90) and `homes` and `changesets` (91), and `85-pinned-check.mjs`, which asks
//     `85-check.mjs base` for its base. Phase 92's `phase_base` (`73dc1a62`) IS an ancestor of this branch, so its modes that read
//     its own range answer, and Phase 92's modes are chosen one by one below.
//   Scratch roots, `pnpm` and commit paths: `commit` and `unchanged` (they compare commit paths with the script's own directory,
//     which a copy cannot answer), `scratch`, `scratch-clean` and `variant` (they clone), `vitest`, `suite`, `circular`, `surface`,
//     `escape` and `escape-scan` (they run `pnpm`, a build or a packed install), `structural`, `folds` and `spike` (they clone and
//     compile in a scratch root of their own, or read a record of a clone), `seen-failing` (it runs vitest over a file), `close` (it
//     runs every mode), and `sixth-port`, `routing-landed`, `bench` and the mutation `landed` modes of 90.
//   Phase 92's modes that are not run: `base`, `commit`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `changesets`,
//     `records --close` and `close` (they would judge this phase's commits by Phase 92's rules: its subject table, its paths, its
//     ids, its trailers and its changeset; this phase's own `94-check.mjs` states those rules over this phase's commits, and `close`
//     runs them all), `rows` (the ledger of the join test's base titles, which only Phase 92's own commits change, so this
//     phase's commits cannot move it), `circular` and `barrel` (they run `pnpm` or a build, as Phase 92 drops its predecessors'
//     `circular` and `surface`; this phase's own `circular` and `barrel` state those checks) and `scratch`, `scratch-clean`,
//     `variant`, `madge-probe` and `seen-failing` (they clone, write or run vitest). Run: `golden-held`, `gatesfeed-body-held`,
//     `shape`, `pins`, `records` and the three `--self-test`s (`92-check.mjs`, `92-mutation.mjs`, `92-earlier-checks.mjs`).
//     `golden-held` and `pins` read `git log` and `git show` of Phase 92's own range (`73dc1a62..HEAD`); that range is an
//     ancestor of this branch, so both answer and both are kept.
//
//   Phase 93's modes that are not run: `base`, `commit`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `changesets`,
//     `records --close` and `close` (they would judge this phase's commits by Phase 93's rules: its subject table, its paths, its ids,
//     its trailers and its changeset; this phase's own `94-check.mjs` states those rules over this phase's commits, and `close` runs
//     them all), `rows` (the ledger of the four hydration test files' base titles, which only Phase 93's own commits change),
//     `circular` and `barrel` (they run `pnpm` or a build; this phase's own `circular` and `barrel` state those checks), and
//     `scratch`, `scratch-clean`, `variant` and `seen-failing` (they clone, write or run vitest). `pins` is not a mode of Phase 93's
//     check. Run: `plan-golden-held`, `shape`, `seam`, `stryker`, `records` (plain) and `export-only`, and the three `--self-test`s
//     (`93-check.mjs`, `93-mutation.mjs`, `93-earlier-checks.mjs`, the last from its copy as 85 to 92's are). Phase 93's `phase_base`
//     is an ancestor of this branch, so `plan-golden-held` (`git log --diff-filter=A <base>..HEAD` over the golden) and `export-only`
//     (the commit with the planner export's subject, which exists once) answer, and both are kept on Phase 92's `pins` precedent:
//     what they read is reachable and no commit of this phase touches it. Each kept run was confirmed on a clone to answer from its
//     copy, none refuses.
//
// A run removes its copies when it ends, and also when a refusal ends it before they are all made (an exit handler removes the
// copies, and the scratch root when they were all it held), so `94-check.mjs scratch-clean --check`, the last line of the phase's
// close, finds nothing this script left.
//
// The pinned checks still run, because each compares a file with its text at its own `phase_base` through `git show` and
// `git diff`, which answer for any commit the repository holds, ancestor or not. That makes them depend on the earlier bases staying
// in the repository (the local `arch-wave-16` branch holds them): a repository without those objects fails these rows with git's own
// error, and the rows are then not a finding about this phase.
//
// The ledger is not "every check exits 0". It is what each run printed on a clone at `phase_base` (`node <D>94-check.mjs scratch
// earlier-base --at phase_base`, this file copied into that clone's directory, uncommitted, `--measure --base <phase_base>`), and a
// changed exit status or a changed line is a finding to explain with a fixed commit subject of this phase, or a defect to fix, never
// a row to widen. `RUNS` lists what is run and `LEDGER` what each run must print, joined by the label, so a run with no row and a row
// with no run are findings of their own (and so is a run with nothing to judge it by, and a run whose printed line differs from its
// row). Rows print in the order `RUNS` lists them, so two runs on one tree print the same text. Three kinds of row:
//   fixed      the exit status and the one line the run is judged by (see below).
//   reasons    the whole set of stderr lines is the row, so an extra reason or a dropped one is a finding as much as a changed first
//              line. A reason that carries a line number states it as `<n>`, which matches any run of digits, and one that carries
//              the hash of a commit states it as `<sha>`, which matches ten lowercase hex digits: the row is keyed on the path and
//              on the exact subject, never on a line number or a hash a commit that does not exist yet will choose.
//   computed   the rows this phase moves, each keyed on the exact subject of the commit that moves it, copied byte for byte from
//              the subject table of `94-01-PLAN.md` (read when the script starts, so a paraphrase fails before any run). A computed
//              row expects the unmoved lines while its subject does not exist, and the moved line once exactly one commit since
//              `phase_base` has that subject; a moved line before its subject exists, or an unmoved line after, is a finding. A
//              subject that two commits carry is a finding of its own.
//
// Against `93-earlier-checks.mjs`'s ledger at Phase 93's own base, the only rows that differ are the three pinned rows that hold the
// react tests (`86-pinned-check.mjs`, `91-pinned-check.mjs` and its `--all-applied`): Phase 93's `refactor(93-09)`,
// `test(93-11)` and its retirement have landed in this phase's base, so they print `HydrationEvent.test.ts`,
// `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` and `HydrationDropEvents.test.ts` as measured, and are fixed here. Every other
// row of Phases 85 to 92 equals the row `93-earlier-checks.mjs` states (compared by label and by set, no line differs), so no row
// moved for a reason that is not Phase 93's, and none was widened. Phase 93's own nine rows were measured on the same clone: every
// one exits 0 at `phase_base` (six tree-reading modes and three self-tests, `487`, `140` and `62` passed), and `93-check.mjs records`
// is the one this phase moves.
//
// What the eight names found in the copied scripts say, and which commit of this phase moves what each reads. The names are
// `CodecMade`, `UnwrittenRow`, `HostBatch`, `AuditEntry`, `AuditWriteOutcome`, `ForeignRows`, `packages/audit` and `stryker.audit`,
// searched with `grep -nE` over every `.mjs` of Phases 85 to 93 (85 to 88 and 90 hold none outside one ledger line; the rest are
// below). A hit is either text a mode reads off the tree, text a `--self-test` plants, or a ledger row's own wording.
//   89-check.mjs (88 hits)     `entry-points-first` reads the first statement of `archiveAuditTrail`, `verifySequenceIntegrity`,
//       `planRetention`, `planPurge` and `verifiedArchiveFacts` in `AuditArchive.ts`, `ArchiveFacts.ts` and `Retention.ts` (lines 524-533,
//       689-694): `rowsFold` re-points their `RowsRefusalCases` import and `markFold` edits `AuditArchive.ts`'s import of the record,
//       neither touches an entry point's first statement, so the row is fixed. `records` reads the pinned-by lists of
//       `spec/behaviors/33-audit-pipeline.md` and `spec/invariants.md` (line 523, 567): `behaviours` restates BEH-QD-578, BEH-QD-722 and
//       four invariants in place and keeps naming tests that exist, so the row is fixed. The rest of the hits (23, 626-677: the shape of
//       `HostBatch.ts` and `CodecMade.ts` that `admission-step` judges, 816: the source line of an invariant `records --close`
//       judges, 1340-1544: planted text of `--self-test`) are modes this script does not run, or text the self-test plants.
//   89-mutation.mjs (29)       constants and `--self-test` text (`FIVE`, `HOST_BATCH`, `RENAMED`, the invocation strings); it reads
//       the tree in no mode run here, so no commit moves it.
//   89-pinned-check.mjs (30)   the held and declared files. Predicted moves, measured on a clone with planted commits:
//         `rowsFold`        `CodecMade.ts` (declared from the base, three regions, `CODEC`, lines 59, 226-265) loses
//                           `RowsRefusalCases`, a held stretch between two regions, so a new row names it.
//         `markFold`        `CodecMade.ts` is deleted, so that row becomes `was deleted`; `AuditEntry.tst.ts`, held byte for byte at
//                           its base, is edited.
//         `unwrittenFold`   `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts`, held byte for byte at their base, are edited.
//       Not moved: `ForeignRows.test.ts` (`FOREIGN`, line 58, declared) already prints the text between its first two regions
//       differing, which hides any later edit, so `foreign` leaves the row unchanged; `HostBatch.tst.ts` (`BORN[3]`, `TST_REGIONS`,
//       lines 54, 267-286) prints an anchor its born text lacks, whatever its current text, so `rowsFold` does not move it either.
//   90-earlier-checks.mjs (1)  the wording of one ledger row; no commit moves it.
//   91-check.mjs (13)          the list of audit sequence tests (94), the mutation tests (101), the subject table (115-149), the audit
//       barrel (684, 963, 1510: `packages/audit/src/index.ts` and `packages/audit/test/surface.test.ts`, which this phase holds equal to
//       its base) and the fold checks and their planted text (842-907, 2424-2442). Run here: `records`, `barrels --text`, `rule`: none
//       reads a file this phase edits, so no commit moves it.
//   91-earlier-checks.mjs (11), 92-earlier-checks.mjs (24), 91-mutation.mjs (12)   the wording of ledger rows, their self-test and the
//       mutation record constants; no commit moves them (these scripts run here only as `--self-test`).
//   91-pinned-check.mjs (7)    `PREFIXES` holds every file of `packages/audit/test` at Phase 91's base (lines 63, 82), and `EARLIER_HELD`
//       (lines 354-380: `ForeignRows.test.ts` among five audit tests, `SequenceIntegrity.ts` and the audit barrel) holds the files a
//       previous phase holds against every commit but the subjects that may change them. Predicted moves, plain and with
//       `--all-applied` alike:
//         `foreign`         `ForeignRows.test.ts` already differs from its base, so only the line that names the commit is new
//                           (`changed by <sha> "<subject>", and phase 89's pinned check holds it (only "refactor(91-12)..." may)`).
//         `rowsFold`        `HostBatch.tst.ts` differs from its base.
//         `markFold`        `AuditEntry.tst.ts` differs from its base.
//         `unwrittenFold`   `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` differ from their base.
//   93-check.mjs, 93-mutation.mjs (0 hits), 93-earlier-checks.mjs (24)   the first two name none of the eight; the third names them only
//       in the wording of its own pinned ledger rows (lines 265-321, 442-451, the audit tests its base set holds) and plants them in its
//       `--self-test`, which reads no file of the tree but the plan beside it. No commit moves it. `93-check.mjs` instead reads what
//       its own phase edited: `records` reads every `spec` document that differs from Phase 93's base and counts the Change History
//       entries each gained, `seam` runs `scripts/check-house-style.mjs` over the tree, `stryker` `stryker.react.mjs` and the
//       definitions of done, `shape` `packages/react` and the hydration features, and `plan-golden-held` and `export-only` Phase 93's
//       own commits. Predicted move, measured on planted commits that carry the exact subjects (`spec-revise.mjs` bumps the minor
//       version, `1.419` to `1.420`):
//         `decision`     `spec/README.md` and `spec/traceability.md`, which Phase 93 revised, gain a second Change History entry, so
//                        `records` exits 1 and prints one line for each (`gained 2 Change History entries since phase_base, not one`).
//         `behaviours`   `spec/invariants.md`, which Phase 93 revised, gains a second entry, one line.
//       Not moved: the born decision and the four it amends (`amendments`) gain one entry each, `spec/behaviors/33-audit-pipeline.md`
//       gains one, and `spec/decisions/index.yaml` carries no revision, which is the one the check allows. `seam`, `stryker`, `shape`,
//       `plan-golden-held` and `export-only` read nothing this phase edits (the house-style script, `AGENTS.md` and the react package are
//       held by `unchanged`), so they are fixed rows. The house-style script judges every file of the tree, so a defect a commit of this
//       phase introduced would fail `seam` as a finding about that commit, never a row to widen.
//   The subjects that move no row stay in `SUBJECT` so a commit that carries one of them twice is still found, and so the table
//   stays read whole: `changeset` (`.changeset/`, read by no kept run) and `amendments` (spec decisions, read by the `records` modes
//   only through pinned-by lists, which they leave naming tests that exist, and by `93-check.mjs records` only for their own one entry).
//   `decision` and `behaviours` move the pinned rows of no earlier phase; they move `93-check.mjs records`, as above.
//
// The optional kill commit of the mutation close (`test(94-20): kill the open mutants of the folded audit modules`) is not predicted:
// the test files it adds are unknown until the mutation close, and it exists only when the close finds an open mutant. A row it
// moves (`91-pinned-check.mjs` holds `packages/audit/test`, so a test file it adds is `added by a commit other than the one that
// may add it` only where that check holds a base, and a file it edits differs), and a row any other table commit without a
// `SUBJECT` key moves, is reconciled by the last plan of this phase by adding that commit's subject, byte for byte, as a `SUBJECT`
// key and a computed row resolved to the measured line, never by widening a row.
//
// The line compared is the last stdout line when the run exits 0, and otherwise the first stderr line that is not blank, not
// indented and does not begin `node:` (Node's own stack header); a `reasons` row compares every such stderr line.
//
// Prints `<check>: exit <n>: <line>` for each run and exits 0 only when every run matches its row. From the repository root:
//   node <this directory>/94-earlier-checks.mjs [--base <rev>]
//   node <this file> --measure     prints each run as a ledger row and judges nothing
//   node <this file> --self-test
// `--base <rev>` names the commit the subjects are counted from, for a clone where `94-mutation-base.json` does not exist yet.
//
// Shortcuts: the ledger is a few lines per row, written by hand from `--measure`'s output; a row that holds a count (`self-test:
// <n> passed`) is the count of the day the earlier script was archived, so editing an earlier script is a finding of its own.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The scratch root of the phase (the one `94-check.mjs` calls <S>) and, under it, the directory the copies are made in. */
const OUT = join(realpathSync(process.env.TMPDIR ?? "/tmp"), "qd94", "earlier");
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
const DIRECTORIES = { p90: ["bench"], p91: ["spike"], p92: [], p93: [] };
/** The library module the pinned checks of Phases 90 and 91 import by a relative path out of their own directory. */
const LIBRARY = { p90: ["scripts/lib/typescript-server-child.mjs"], p91: ["scripts/lib/typescript-server-child.mjs"], p92: [], p93: [] };
/** What the scripts of Phase 92 read from their own directory: its plan (the subject table), its base record and its ledger. */
const P92_COPIED = ["92-check.mjs", "92-mutation.mjs", "92-earlier-checks.mjs", "92-01-PLAN.md", "92-mutation-base.json", "92-mutation-close.json", "92-coverage-base.json", "92-coverage-close.json", "92-surface-base.json", "92-ROWS.md", "92-RED-EVIDENCE.md"];
/** What the scripts of Phase 93 read from their own directory: its plan (the subject table), its base and close records, its coverage records, its surface base, its rows ledger and its evidence. */
const P93_COPIED = ["93-check.mjs", "93-mutation.mjs", "93-earlier-checks.mjs", "93-01-PLAN.md", "93-mutation-base.json", "93-mutation-close.json", "93-mutation-full.json", "93-coverage-base.json", "93-coverage-close.json", "93-surface-base.json", "93-ROWS.md", "93-RED-EVIDENCE.md"];
const COPIED = { p85: P85_COPIED, p86: P86_COPIED, p87: P87_COPIED, p88: P88_COPIED, p89: P89_COPIED, p90: P90_COPIED, p91: P91_COPIED, p92: P92_COPIED, p93: P93_COPIED };
const PHASE_PREFIX = { p85: "QD-85-", p86: "QD-86-", p87: "QD-87-", p88: "QD-88-", p89: "QD-89-", p90: "QD-90-", p91: "QD-91-", p92: "QD-92-", p93: "QD-93-" };
/** Where in its copy a phase's scripts sit: the empty string is the copy root, Phases 90 and 91 sit in a repository-shaped tree. */
const SUBDIRECTORY = { p90: ".planning/phases/QD-90-earlier", p91: ".planning/phases/QD-91-earlier", p92: ".planning/phases/QD-92-earlier", p93: ".planning/phases/QD-93-earlier" };
/** The copies that are a repository of their own, and the check script of each that pins its branch. */
const REPOSITORY = ["p90", "p91", "p92", "p93"];
const BRANCH_PIN = { p90: "90-check.mjs", p91: "91-check.mjs" };


// ---- the subjects ----

/** The commit subjects of this phase that this script keys on, each copied byte for byte from the subject table of `94-01-PLAN.md`. */
const SUBJECT = {
  foreign: "test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows",
  rowsFold: "refactor(94-12): state the rows refusal fragment beside the now fragment",
  markFold: "refactor(94-13): keep the codec-made record and its one guard in the row's module",
  unwrittenFold: "refactor(94-15): read the unwritten row over the staging union it answers",
  changeset: "chore(94-17): add the audit patch changeset",
  decision: "docs(94-18): record the cycle-dodge fold decision",
  amendments: "docs(94-18): amend the decisions the folds make false",
  behaviours: "docs(94-19): state where the codec-made record and the unwritten row live",
};
const USED_SUBJECTS = Object.values(SUBJECT);

/**
 * The code review's commit subjects that move a row: not plan commits, so not in the table of `94-01-PLAN.md`. Three do, each a test
 * commit of the review round that edits a file the earlier phases' pinned checks hold: the first two edit `AuditEntry.test.ts`
 * (Phase 89's pinned check holds it byte for byte at its base, and Phase 91's holds every audit test at its base), the third edits
 * `ForeignRows.test.ts` (Phase 91's pinned check names each commit since its base that is not the one it allows).
 */
const REVIEW_SUBJECT = {
  spanName: "test(94): pin the span name encodeAuditEntry opens",
  secondCopy: "test(94): pin that a second loaded copy of the entry module refuses the first copy's rows",
  afterRefusal: "test(94): assert that a good row is still admitted after a refusal",
};
const USED_REVIEW_SUBJECTS = Object.values(REVIEW_SUBJECT);
/** The reasons a review subject is carried by more than one commit. */
const judgeReviewSubjects = (wanted, log) =>
  wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`);

/** The subject column of the table of `94-01-PLAN.md`: the text in the backticks of the second cell of each row. */
const tableSubjects = (text) => text.split("\n").flatMap((line) => /^\| [0-9]{2} \| `([^`]+)`/.exec(line)?.slice(1) ?? []);

/** The reasons a subject this script keys a row on is not in the table, or is carried by two commits. */
const judgeSubjects = (wanted, table, log) => [
  ...(table.length === 0 ? ["the subject table of 94-01-PLAN.md holds no row"] : []),
  ...wanted.filter((s) => !table.includes(s)).map((s) => `the subject is not in the table of 94-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

// ---- the computed rows ----

/** A line a row prints once any of the subjects exists. */
const after = (line, ...subjects) => ({ line, present: (have) => subjects.some((s) => have.includes(s)) });

/** The row of a run that already exits 1 at the base: the base's lines, and each moved line once its subject exists. */
const rowWith = (base, entries, have) => ({ exit: 1, reasons: true, set: [...base, ...entries.filter(({ present }) => present(have)).map(({ line }) => line)] });

/** A line a row prints from the moment `subject` exists until `ended` does: the state of a file between the commit that changes it and the one that deletes it. */
const between = (line, subject, ended) => ({ line, present: (have) => have.includes(subject) && !have.includes(ended) });

const AUDIT_TEST = "packages/audit/test";
const AUDIT_SRC = "packages/audit/src";
/** What `89-pinned-check.mjs` and `91-pinned-check.mjs` print for a held audit test that was edited. */
const DIFFERS = (file) => `${AUDIT_TEST}/${file}: differs from its base text at line <n>`;
/** What `91-pinned-check.mjs` prints for a file an earlier phase holds that a commit it does not allow touched: the hash of that commit is any ten hex digits. */
const CHANGED_BY = (file, subject) => `${AUDIT_TEST}/${file}: changed by <sha> "${subject}", and phase 89's pinned check holds it (only "refactor(91-12): fold the sequence check's public home into the archive facts" may)`;
/** What `89-pinned-check.mjs` prints for `CodecMade.ts` once its text after the first two regions lost the rows refusal fragment, and once it is gone. */
const CODEC_EDITED = `${AUDIT_SRC}/CodecMade.ts: the text between regions differs from its base text at line <n> (between dataImport and rowsRefusal)`;
const CODEC_DELETED = `${AUDIT_SRC}/CodecMade.ts was deleted`;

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

/** What `89-pinned-check.mjs` prints on the base. */
const PINNED_89 = [
  "packages/audit/src/SequenceIntegrity.ts was deleted",
  "packages/audit/test/AuditArchive.test.ts: differs from its base text at line <n>",
  "packages/audit/test/SequenceIntegrity.test.ts: differs from its base text at line <n>",
  "packages/audit/src/index.ts: differs from its base text at line <n>",
  "packages/audit/test/ForeignRows.test.ts: the text between regions differs from its base text at line <n> (between importHostBatch and importFaults)",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region header occurs 0 times at the base, not once (\" * is held byte for byte from the commit that adds it, except the refused-rows span block, the direct\")",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region import occurs 0 times at the base, not once (\"import { verifiedArchiveFacts } from \\\"../src/ArchiveFacts.ts\\\";\")",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region factsFailure occurs 0 times at the base, not once (\"const factsFailure = (entries: ReadonlyArray<AuditEntry>) =>\")",
  "packages/audit/test/AdmissionOrder.characterisation.test.ts: anchor of region spanFlips occurs 0 times at the base, not once (\"describe(\\\"the sequence span on refused rows\\\", () => {\")",
  "packages/audit/test/HostBatch.tst.ts: anchor of region pinWords occurs 0 times at the base, not once (\" * only. Every pin is a positive `toBe` or a `not.toBeAssignableTo`, never a callable pin, so none of them depends on how\")",
];

/** What `91-pinned-check.mjs` prints on the base, plain and with `--all-applied`: the squash commit shows as the one that changed every file the earlier phases' own commits changed, and the test files Phases 92 and 93 edited differ from their base. */
const PINNED_91 = [
  "packages/react/test/HydrationDropEvents.test.ts was deleted",
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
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
  "packages/audit/test/ForeignRows.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/test/SequenceIntegrity.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-12): fold the sequence check's public home into the archive facts\" may)",
  "packages/audit/src/index.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 89's pinned check holds it (only \"refactor(91-09): name the audit barrel's exports per module\" or \"refactor(91-12): fold the sequence check's public home into the archive facts\" or \"fix(91-review): state the edits a public name needs in each barrel's header\" may)",
  "packages/core/test/PortSpan.test.ts: changed by bbd3a5c5e7 \"Milestone v1.11: Arch Wave 16 (ARCH-132…138) (#166)\", and phase 90's pinned check holds it (only \"refactor(91-10): fold the port span decoder into the span machinery\" may)",
];

/**
 * The rows this phase moves, each predicted from what the earlier check reads and measured on a clone of `phase_base` with
 * planted commits that carry the exact subjects. Every one is a prediction until its commit exists.
 *   `89-pinned-check.mjs` holds every path under `packages/audit/test` at its own base, byte for byte, and `CodecMade.ts` outside
 *     three declared regions; a changed held file is `differs from its base text at line <n>`. `ForeignRows.test.ts` and
 *     `HostBatch.tst.ts` are declared files, and each already prints its own refusal at the base (the text between regions for the
 *     first, an anchor the born text lacks for the second), which hides any further edit, so `foreign` and `rowsFold` move
 *     neither by a test edit.
 *       rowsFold        `CodecMade.ts` loses `RowsRefusalCases`, a held stretch between two regions: its row appears.
 *       markFold        `CodecMade.ts` is deleted, so its row becomes `was deleted`; `AuditEntry.tst.ts` is edited.
 *       unwrittenFold   `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` are edited.
 *   `91-pinned-check.mjs`, plain and with `--all-applied`, holds the same directory at Phase 91's base (`differs from its base text
 *     at line <n>`) and, for `ForeignRows.test.ts`, every commit since that base that is not `refactor(91-12)`, by hash and subject:
 *       foreign         `ForeignRows.test.ts` already differs, so only the commit line is new.
 *       rowsFold        `HostBatch.tst.ts` is edited.
 *       markFold        `AuditEntry.tst.ts` is edited.
 *       unwrittenFold   `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` are edited.
 *   The review round's three test commits (`REVIEW_SUBJECT`) move the same two checks: `spanName` and `secondCopy` edit
 *   `AuditEntry.test.ts`, which every one of the three rows prints as `differs from its base text at line <n>` once, whichever of
 *   the two exists, and `afterRefusal` edits `ForeignRows.test.ts`, which adds its own commit line to each of 91's two rows and
 *   nothing to 89's (its row already prints the file as differing between two regions).
 * The commit line holds `<sha>`, ten hex digits, because the hash of a commit that does not exist yet cannot be written; the
 * subject in the line is the exact one.
 */
const MOVES_91 = [
  after(CHANGED_BY("ForeignRows.test.ts", SUBJECT.foreign), SUBJECT.foreign),
  after(CHANGED_BY("ForeignRows.test.ts", REVIEW_SUBJECT.afterRefusal), REVIEW_SUBJECT.afterRefusal),
  after(DIFFERS("AuditEntry.test.ts"), REVIEW_SUBJECT.spanName, REVIEW_SUBJECT.secondCopy),
  after(DIFFERS("HostBatch.tst.ts"), SUBJECT.rowsFold),
  after(DIFFERS("AuditEntry.tst.ts"), SUBJECT.markFold),
  after(DIFFERS("UnwrittenRow.test.ts"), SUBJECT.unwrittenFold),
  after(DIFFERS("UnwrittenRow.tst.ts"), SUBJECT.unwrittenFold),
];
const MOVES_89 = [
  between(CODEC_EDITED, SUBJECT.rowsFold, SUBJECT.markFold),
  after(DIFFERS("AuditEntry.test.ts"), REVIEW_SUBJECT.spanName, REVIEW_SUBJECT.secondCopy),
  after(CODEC_DELETED, SUBJECT.markFold),
  after(DIFFERS("AuditEntry.tst.ts"), SUBJECT.markFold),
  after(DIFFERS("UnwrittenRow.test.ts"), SUBJECT.unwrittenFold),
  after(DIFFERS("UnwrittenRow.tst.ts"), SUBJECT.unwrittenFold),
];

/** What `93-check.mjs records` prints on the base: it exits 0 and says so. */
const RECORDS_93 = "records: every dated note is one of the two shapes and dated as its document's revision";
/**
 * What it prints for a spec document that Phase 93 revised and a later commit revises once more: the document gained two Change
 * History entries since Phase 93's base, the new version then Phase 93's. `spec-revise.mjs` bumps the minor version, so the new
 * version is Phase 93's plus one, measured on planted commits (1.419 to 1.420, 1.338 to 1.339, 1.238 to 1.239).
 */
const GAINED_TWICE = (file, now, was) => `${file} gained 2 Change History entries since phase_base, not one: ${now}, ${was}`;
/**
 * The two documents the decision commit bumps that Phase 93 bumped (the index and the traceability matrix), and the one the
 * behaviours commit does (the invariants). The decision's own born document, the four it amends and the audit pipeline behaviour
 * document gain one entry each since Phase 93's base, which is what the check allows, so they print nothing.
 */
const MOVES_93 = [
  after(GAINED_TWICE("spec/README.md", "1.420", "1.419"), SUBJECT.decision),
  after(GAINED_TWICE("spec/traceability.md", "1.339", "1.338"), SUBJECT.decision),
  after(GAINED_TWICE("spec/invariants.md", "1.239", "1.238"), SUBJECT.behaviours),
];
/** The row of a run that exits 0 at the base: its line, and, once any of its moves exists, exit 1 with the moved lines alone. */
const records93 = (have) => {
  const moved = MOVES_93.filter(({ present }) => present(have)).map(({ line }) => line);
  return moved.length === 0 ? { exit: 0, line: RECORDS_93 } : { exit: 1, reasons: true, set: moved };
};

/** The computations a `computed` row names: the row each expects of the subjects that exist. */
const COMPUTED = {
  pinned89: (have) => rowWith(PINNED_89, MOVES_89, have),
  pinned91: (have) => rowWith(PINNED_91, MOVES_91, have),
  pinned91All: (have) => rowWith(PINNED_91, MOVES_91, have),
  records93,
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
  { label: "87-check.mjs prologue-shape", exit: 0, line: "prologue-shape: ConfigurePrologue.ts is the one configure prologue" },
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
  ] },
  { label: "88-check.mjs --self-test", exit: 0, line: "self-test: 302 passed" },
  { label: "88-pinned-check.mjs --self-test", exit: 0, line: "self-test: 38 passed" },
  { label: "88-mutation.mjs --self-test", exit: 0, line: "self-test: 68 passed" },
  { label: "88-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 46 passed" },
  { label: "89-check.mjs entry-points-first", exit: 0, line: "entry-points-first: archiveAuditTrail, verifySequenceIntegrity, planRetention, planPurge each admit the batch first; planPurge does not call planRetention; verifiedArchiveFacts takes AdmittedRows" },
  { label: "89-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "89-pinned-check.mjs", computed: "pinned89" },
  { label: "89-check.mjs --self-test", exit: 0, line: "self-test: 381 passed" },
  { label: "89-pinned-check.mjs --self-test", exit: 0, line: "self-test: 57 passed" },
  { label: "89-mutation.mjs --self-test", exit: 0, line: "self-test: 92 passed" },
  { label: "89-earlier-checks.mjs --self-test", exit: 0, line: "self-test: 47 passed" },
  { label: "90-check.mjs records", exit: 0, line: "records: the pinned-by lists name tests that exist" },
  { label: "90-check.mjs scoped-route derived", exit: 0, line: "scoped-route derived: the scoped read is derived from the leaf rows and routed on each port's need" },
  { label: "90-check.mjs scoped-route route", exit: 0, line: "scoped-route route: the scoped read is derived from the leaf rows and routed on each port's need" },
  { label: "90-pinned-check.mjs", exit: 1, reasons: true, set: [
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
  ] },
  { label: "90-pinned-check.mjs --all-applied", exit: 1, reasons: true, set: [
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
  ] },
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
  { label: "92-check.mjs gatesfeed-body-held", exit: 0, line: "gatesfeed-body-held: the gates feed below its import block is the base's" },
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
];

/** The line a run is judged by: see the header. */
const lineOf = (status, stdout, stderr) => {
  if (status === 0) return stdout.split("\n").filter((l) => l.trim() !== "").at(-1) ?? "";
  return stderr.split("\n").find((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:")) ?? "";
};

/** Every stderr line a `reasons` row compares: not blank, not indented, not Node's own header. */
const reasonsOf = (stderr) => stderr.split("\n").filter((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:"));

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whether the reason `got` is the expected `want`, where `<n>` in `want` stands for any run of digits and `<sha>` for ten lowercase hex digits. */
const sameReason = (want, got) => new RegExp(`^${escapeRe(want).replaceAll("<n>", "[0-9]+").replaceAll("<sha>", "[0-9a-f]{10}")}$`).test(got);

/** The reasons the runs are not the ledger's rows: a missing run, a changed exit status, a changed line, a run no row names, and no run or no row at all. */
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
      for (const want of row.set) if (!got.some((line) => sameReason(want, line))) reasons.push(`${row.label}: missing reason "${want}"`);
      for (const line of got) if (!row.set.some((want) => sameReason(want, line))) reasons.push(`${row.label}: unexpected reason "${line}"`);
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
/** The runs a subject moves: the pinned checks that hold the audit tests. */
const PINNED_LABELS = ["89-pinned-check.mjs", "91-pinned-check.mjs", "91-pinned-check.mjs --all-applied"];
/** The pinned checks of Phase 91: the commit line of a file Phase 89 holds is theirs alone. */
const PINNED_91_LABELS = PINNED_LABELS.slice(1);
/** The one run of Phase 93's that the two records commits move. */
const RECORDS_LABEL = "93-check.mjs records";
/** The runs each subject moves: every row that prints differently once exactly that subject exists is named here, and no other. */
const MOVES_BY_SUBJECT = {
  foreign: PINNED_91_LABELS,
  rowsFold: PINNED_LABELS,
  markFold: PINNED_LABELS,
  unwrittenFold: PINNED_LABELS,
  changeset: [],
  decision: [RECORDS_LABEL],
  amendments: [],
  behaviours: [RECORDS_LABEL],
};

const selfTest = () => {
  const concrete = (line) => line.replaceAll("<n>", "12").replaceAll("<sha>", "0123456789");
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
  const size = (label, have) => rowAt(label, have).set.length;
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), "qd94-st-"));
  mkdirSync(join(tmp, ".planning/phases/QD-1-a"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-2-b"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-22-c"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/other/QD-3-d"), { recursive: true });
  const found = [findPhases(tmp, "QD-1-"), findPhases(tmp, "QD-2-"), findPhases(tmp, "QD-3-")].map((names) => names.map((n) => n.slice(tmp.length + 1)));
  const rooted = [judgeRoot(tmp), judgeRoot(join(tmp, ".planning"))];
  // The copies of a run: removed when it ends, with the scratch root when they were all it held, and not a sibling of them.
  const copies = join(tmp, "qd94", "earlier");
  mkdirSync(join(copies, "p89"), { recursive: true });
  removeCopies(copies);
  const aloneGone = !existsSync(copies) && !existsSync(join(tmp, "qd94"));
  mkdirSync(join(copies, "p89"), { recursive: true });
  mkdirSync(join(tmp, "qd94", "clone"), { recursive: true });
  removeCopies(copies);
  const siblingKept = !existsSync(copies) && existsSync(join(tmp, "qd94", "clone"));
  // A copy of Phase 93 with every file, and each copy with one of them left out.
  const whole = join(tmp, "whole");
  mkdirSync(whole);
  for (const f of P93_COPIED) writeFileSync(join(whole, f), "x");
  const wholeMissing = missingIn(whole, P93_COPIED);
  const leftOut = P93_COPIED.map((f) => {
    const dir = join(tmp, `without-${f}`);
    cpSync(whole, dir, { recursive: true });
    rmSync(join(dir, f));
    return [f, judgeCopy("p93", missingIn(dir, P93_COPIED))];
  });
  rmSync(tmp, { recursive: true, force: true });
  const pinned86 = index("86-pinned-check.mjs");
  const plannedTable = "| Plan | Subject | Paths |\n| ---- | ------- | ----- |\n| 01 | `docs(94-01): record the mutation base` | `<D>94-mutation.mjs` |\n| 11 | `test(94-11): a b` | `x`, `y` |\nsome text | `not a row`\n";
  const three = "85-check.mjs three-predicates";
  const planPath = join(dirname(fileURLToPath(import.meta.url)), "94-01-PLAN.md");
  const realTable = existsSync(planPath) ? tableSubjects(readFileSync(planPath, "utf8")) : undefined;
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
    // A reason states its line number as `<n>` and a commit hash as `<sha>`.
    ["a reason with <n> matches any run of digits", [["a.ts: differs at line <n>", "a.ts: differs at line 1"], ["a.ts: differs at line <n>", "a.ts: differs at line 1234"]].every(([want, got]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === 0)],
    ["a reason with <n> does not match a word, an empty number, or another path, in both directions", [["a.ts: differs at line x", "a.ts: differs at line <n>"], ["a.ts: differs at line ", "a.ts: differs at line <n>"], ["b.ts: differs at line 3", "a.ts: differs at line <n>"]].every(([got, want]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === 2)],
    ["a reason with <sha> matches ten lowercase hex digits and nothing else, in both directions", [["a.ts: by <sha> \"s\"", "a.ts: by 0123456789 \"s\"", 0], ["a.ts: by <sha> \"s\"", "a.ts: by 012345678 \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by 01234567890 \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by 0123456789A \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by ghijklmnop \"s\"", 2], ["a.ts: by <sha> \"s\"", "a.ts: by 0123456789 \"t\"", 2]].every(([want, got, n]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === n)],
    ["a reason is matched whole, so a longer line does not pass", one({ row: { exit: 1, reasons: true, set: ["a.ts: differs at line <n>"] }, run: { exit: 1, reasons: true, set: ["a.ts: differs at line 3 and more"] } }).length === 2],
    ["a reason holding regular expression characters is matched as text", one({ row: { exit: 1, reasons: true, set: ["a (b) [c] line <n>"] }, run: { exit: 1, reasons: true, set: ["a (b) [c] line 4"] } }).length === 0 && one({ row: { exit: 1, reasons: true, set: ["a (b) [c] line <n>"] }, run: { exit: 1, reasons: true, set: ["a b c line 4"] } }).length === 2],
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
    ["a self-test of Phase 90, 91, 92 or 93 runs from its copy, and every other run from the root", ["p90", "p91", "p92", "p93"].every((c) => cwdOf({ copy: c, args: ["--self-test"] }, "/r") === join(OUT, c) && cwdOf({ copy: c, args: ["base"] }, "/r") === "/r") && cwdOf({ copy: "p89", args: ["--self-test"] }, "/r") === "/r"],
    // The branch pin of a copy.
    ["a script with one branch pin has it rewritten, and nothing else", pinBranch('a\nconst BRANCH = "arch-wave-16";\nb "arch-wave-16"\n', "x") .text === 'a\nconst BRANCH = "x";\nb "arch-wave-16"\n' && pinBranch('const BRANCH = "arch-wave-16";\n', "x").reasons.length === 0],
    ["a script with no branch pin, or two, is refused, naming the count", pinBranch("a\n", "x").reasons.join() === "0 lines pin the branch, not one" && pinBranch('const BRANCH = "a";\nconst BRANCH = "b";\n', "x").reasons.join() === "2 lines pin the branch, not one"],
    ["a second branch pin in the copy of Phase 90's or Phase 91's check is refused with this phase's branch in hand", ["90-check.mjs", "91-check.mjs"].every((file) => pinBranch(`// ${file}\nconst BRANCH = "arch-wave-16";\nconst BRANCH = "arch-wave-16";\n`, BRANCH).reasons.join() === "2 lines pin the branch, not one")],
    ["only the check scripts of Phase 90 and 91 are rewritten, and the branch is this phase's", Object.keys(BRANCH_PIN).join() === "p90,p91" && Object.values(BRANCH_PIN).join() === "90-check.mjs,91-check.mjs" && BRANCH === "arch-wave-17"],
    ["Phase 92's copy is a repository of its own that keeps its QD-92- prefix, holds what its modes read beside the scripts, needs no library and is not rewritten", REPOSITORY.includes("p92") && SUBDIRECTORY.p92 === ".planning/phases/QD-92-earlier" && PHASE_PREFIX.p92 === "QD-92-" && ["92-01-PLAN.md", "92-mutation-base.json", "92-ROWS.md"].every((f) => P92_COPIED.includes(f)) && LIBRARY.p92.length === 0 && !Object.hasOwn(BRANCH_PIN, "p92")],
    // The copies of a run.
    ["the copies are made under the phase's scratch root, and removed with it when they were all it held, but never a sibling", OUT.endsWith(join("qd94", "earlier")) && aloneGone && siblingKept],
    // The subjects.
    ["the table of a plan names its subjects, one per row, and no other text", tableSubjects(plannedTable).join("|") === "docs(94-01): record the mutation base|test(94-11): a b"],
    ["a subject in the table passes, and one that is not names itself", judgeSubjects(["docs(94-01): record the mutation base"], tableSubjects(plannedTable), []).length === 0 && judgeSubjects(["docs(94-01): record the mutation base."], tableSubjects(plannedTable), []).join() === "the subject is not in the table of 94-01-PLAN.md: docs(94-01): record the mutation base."],
    ["a subject that differs from the table's by one byte, in either direction, is not in the table", ["test(94-11): a  b", "test(94-11): a", "Test(94-11): a b", "test(94-11): a b "].every((s) => judgeSubjects([s], tableSubjects(plannedTable), []).join() === `the subject is not in the table of 94-01-PLAN.md: ${s}`)],
    ["an empty table fails", judgeSubjects([], [], []).join() === "the subject table of 94-01-PLAN.md holds no row"],
    ["a subject that two commits carry fails, naming the count, and one that one commit or none carries passes", judgeSubjects(["test(94-11): a b"], tableSubjects(plannedTable), ["test(94-11): a b", "x", "test(94-11): a b"]).join() === "2 commits carry the subject: test(94-11): a b" && judgeSubjects(["test(94-11): a b"], tableSubjects(plannedTable), ["test(94-11): a b"]).length === 0 && judgeSubjects(["test(94-11): a b"], tableSubjects(plannedTable), []).length === 0],
    ["every subject is a plan commit of this phase, written once, and the ledger names no other", USED_SUBJECTS.every((s) => /^[a-z]+[(]94-[0-9]{2}[)]!?: /.test(s)) && new Set(USED_SUBJECTS).size === USED_SUBJECTS.length && USED_SUBJECTS.length === 8 && Object.keys(SUBJECT).join() === "foreign,rowsFold,markFold,unwrittenFold,changeset,decision,amendments,behaviours"],
    ["the subjects are the exact strings of the commit subject table", SUBJECT.foreign === "test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows" && SUBJECT.rowsFold === "refactor(94-12): state the rows refusal fragment beside the now fragment" && SUBJECT.markFold === "refactor(94-13): keep the codec-made record and its one guard in the row's module" && SUBJECT.unwrittenFold === "refactor(94-15): read the unwritten row over the staging union it answers" && SUBJECT.changeset === "chore(94-17): add the audit patch changeset" && SUBJECT.decision === "docs(94-18): record the cycle-dodge fold decision" && SUBJECT.amendments === "docs(94-18): amend the decisions the folds make false" && SUBJECT.behaviours === "docs(94-19): state where the codec-made record and the unwritten row live"],
    ["every subject is a row of the subject table of the plan beside this script, which holds 31 rows", realTable === undefined || (realTable.length === 31 && judgeSubjects(USED_SUBJECTS, realTable, []).length === 0)],
    ["the optional kill commit is keyed on no subject: its files are unknown until the mutation close", !USED_SUBJECTS.some((s) => s.startsWith("test(94-20)")) && !Object.hasOwn(SUBJECT, "kill")],
    ["a review subject is no plan subject, is written once and is carried by one commit, and the judge names a subject two commits carry", USED_REVIEW_SUBJECTS.length === 3 && USED_REVIEW_SUBJECTS.every((s) => /^[a-z]+[(]94[)]: /.test(s) && !/^[a-z]+[(]94-[0-9]{2}[)]/.test(s) && !USED_SUBJECTS.includes(s)) && new Set(USED_REVIEW_SUBJECTS).size === 3 && Object.keys(REVIEW_SUBJECT).join() === "spanName,secondCopy,afterRefusal" && judgeReviewSubjects(USED_REVIEW_SUBJECTS, ["x", ...USED_REVIEW_SUBJECTS]).length === 0 && judgeReviewSubjects(["fix(94): a"], ["fix(94): a", "x", "fix(94): a"]).join() === "2 commits carry the subject: fix(94): a" && judgeReviewSubjects(["fix(94): a"], ["fix(94): a"]).length === 0],
    ["the two commits that edit AuditEntry.test.ts add the one differing line to each of the three pinned rows, once for either or both, and nothing else", PINNED_LABELS.every((l) => [[REVIEW_SUBJECT.spanName], [REVIEW_SUBJECT.secondCopy], [REVIEW_SUBJECT.spanName, REVIEW_SUBJECT.secondCopy]].every((have) => size(l, have) === size(l, none) + 1 && has(l, have, DIFFERS("AuditEntry.test.ts"))))],
    ["the commit that edits ForeignRows.test.ts adds its own commit line to each of Phase 91's two rows, with its exact subject, and nothing to 89's", PINNED_91_LABELS.every((l) => size(l, [REVIEW_SUBJECT.afterRefusal]) === size(l, none) + 1 && has(l, [REVIEW_SUBJECT.afterRefusal], CHANGED_BY("ForeignRows.test.ts", REVIEW_SUBJECT.afterRefusal))) && setAt("89-pinned-check.mjs", [REVIEW_SUBJECT.afterRefusal]) === setAt("89-pinned-check.mjs", none)],
    ["each review subject run before it exists and judged after it, or the reverse, fails by the lines it adds, and every state of the three rows passes", PINNED_LABELS.every((l) => USED_REVIEW_SUBJECTS.every((s) => about(judgedAt(none, [s]), l).length === size(l, [s]) - size(l, none) && about(judgedAt([s], none), l).length === size(l, [s]) - size(l, none) && judgedAt([s], [s]).length === 0)) && judgedAt([...every, ...USED_REVIEW_SUBJECTS], [...every, ...USED_REVIEW_SUBJECTS]).length === 0],
    ["with every subject and every review subject the pinned rows hold no line twice, and 91's plain and all-applied rows are one set", PINNED_LABELS.every((l) => new Set(rowAt(l, [...every, ...USED_REVIEW_SUBJECTS]).set).size === rowAt(l, [...every, ...USED_REVIEW_SUBJECTS]).set.length) && setAt("91-pinned-check.mjs", [...every, ...USED_REVIEW_SUBJECTS]) === setAt("91-pinned-check.mjs --all-applied", [...every, ...USED_REVIEW_SUBJECTS]) && size("89-pinned-check.mjs", [...every, ...USED_REVIEW_SUBJECTS]) === size("89-pinned-check.mjs", every) + 1 && PINNED_91_LABELS.every((l) => size(l, [...every, ...USED_REVIEW_SUBJECTS]) === size(l, every) + 2)],
    ["no review subject moves a row but the pinned ones: Phase 93's records row and every fixed row are as they are with none", USED_REVIEW_SUBJECTS.every((s) => moved(s).every((label) => PINNED_LABELS.includes(label)) && !moved(s).includes(RECORDS_LABEL))],
    // The shape of the ledger.
    ["every run names a copy the script makes", RUNS.every((r) => Object.hasOwn(COPIED, r.copy) && COPIED[r.copy].includes(r.file))],
    ["every run has one row and every row one run, under the same label, in the same order", RUNS.length === LEDGER.length && RUNS.every((r, i) => r.label === LEDGER[i].label) && new Set(RUNS.map((r) => r.label)).size === RUNS.length],
    ["the runs number 82, Phases 90 and 91 each run their four self-tests and Phases 92 and 93 their three", RUNS.length === 82 && ["p90", "p91"].every((c) => RUNS.filter((r) => r.copy === c && r.args.includes("--self-test")).length === 4) && ["p92", "p93"].every((c, i) => RUNS.filter((r) => r.copy === c && r.args.includes("--self-test")).map((r) => r.file).join() === [`9${i + 2}-check.mjs`, `9${i + 2}-mutation.mjs`, `9${i + 2}-earlier-checks.mjs`].join())],
    ["Phase 92 runs its five tree-reading modes, and none of the modes the header drops", RUNS.filter((r) => r.copy === "p92" && r.file === "92-check.mjs" && !r.args.includes("--self-test")).map((r) => r.args.join(" ")).join() === "golden-held,gatesfeed-body-held,shape,pins,records"],
    ["Phase 89 runs entry-points-first, records, its pinned check and four self-tests", RUNS.filter((r) => r.copy === "p89").map((r) => r.label).join() === "89-check.mjs entry-points-first,89-check.mjs records,89-pinned-check.mjs,89-check.mjs --self-test,89-pinned-check.mjs --self-test,89-mutation.mjs --self-test,89-earlier-checks.mjs --self-test"],
    ["no history mode is run: no run is a base, a scan, a trailer, a clone or a close, but the two plain closes of 85 and 86", RUNS.every((r) => !HISTORY_MODES.some((m) => r.args.includes(m))) && RUNS.filter((r) => r.args.includes("--close")).map((r) => r.label).join() === "85-check.mjs records --close,86-check.mjs records --close"],
    ["every row states its judge once: a line, a reason set or a computation", LEDGER.every((r) => [r.line, r.reasons === true ? r.set : undefined, r.computed].filter((x) => x !== undefined).length === 1)],
    ["every computed row names a computation the script has, and every computation is named", LEDGER.filter((r) => r.computed !== undefined).every((r) => Object.hasOwn(COMPUTED, r.computed)) && Object.keys(COMPUTED).every((name) => LEDGER.some((r) => r.computed === name))],
    ["the computed rows are the three pinned rows that hold the audit tests and the records row of Phase 93", LEDGER.filter((r) => r.computed !== undefined).map((r) => r.label).join() === [...PINNED_LABELS, RECORDS_LABEL].join()],
    ["every label is unique, and with no subject the rows at exit 1 are 85's three-predicates and the pinned rows", new Set(LEDGER.map((r) => r.label)).size === LEDGER.length && ledger.filter((r) => r.exit === 1).map((r) => r.label).join() === `${three},86-pinned-check.mjs,87-pinned-check.mjs,88-pinned-check.mjs,89-pinned-check.mjs,90-pinned-check.mjs,90-pinned-check.mjs --all-applied,91-pinned-check.mjs,91-pinned-check.mjs --all-applied`],
    ["the rows read in the order RUNS lists in every state, so two runs on one tree print the same text", [none, [SUBJECT.markFold], every].every((have) => at(have).map((r) => r.label).join() === RUNS.map((r) => r.label).join())],
    // What each subject moves.
    ["each subject moves exactly the rows it explains, and the two that explain none move none", Object.keys(SUBJECT).every((key) => moved(SUBJECT[key]).join("|") === MOVES_BY_SUBJECT[key].join("|")) && Object.keys(MOVES_BY_SUBJECT).join() === Object.keys(SUBJECT).join() && Object.values(MOVES_BY_SUBJECT).filter((labels) => labels.length === 0).length === 2],
    ["85's three-predicates row is fixed: no subject of this phase moves it, and it holds its two reasons", exitAt(three, none) === 1 && ledger[index(three)].set.length === 2 && ledger[index(three)].set.every((r) => r.startsWith("packages/devtools/src/model/DockModel.ts:")) && every.every((s) => JSON.stringify(at([s])[index(three)]) === JSON.stringify(ledger[index(three)]))],
    // The pinned rows.
    ["with no subject each pinned row is its measured base set: 10 lines for 89, 73 for 91 plain and with --all-applied, and 25 for the fixed 86", PINNED_LABELS.every((l) => exitAt(l, none) === 1) && size("89-pinned-check.mjs", none) === 10 && size("91-pinned-check.mjs", none) === 73 && size("91-pinned-check.mjs --all-applied", none) === 73 && size("86-pinned-check.mjs", none) === 25],
    ["the foreign rows subject adds the commit line to each of Phase 91's two rows, with its subject in it, and nothing to 89's", PINNED_91_LABELS.every((l) => size(l, [SUBJECT.foreign]) === size(l, none) + 1 && has(l, [SUBJECT.foreign], CHANGED_BY("ForeignRows.test.ts", SUBJECT.foreign))) && setAt("89-pinned-check.mjs", [SUBJECT.foreign]) === setAt("89-pinned-check.mjs", none) && CHANGED_BY("ForeignRows.test.ts", "s") === `${AUDIT_TEST}/ForeignRows.test.ts: changed by <sha> "s", and phase 89's pinned check holds it (only "refactor(91-12): fold the sequence check's public home into the archive facts" may)`],
    ["the rows fold subject adds the edited codec record to 89's row and the edited type pins to each of 91's, and nothing else", size("89-pinned-check.mjs", [SUBJECT.rowsFold]) === size("89-pinned-check.mjs", none) + 1 && has("89-pinned-check.mjs", [SUBJECT.rowsFold], CODEC_EDITED) && PINNED_91_LABELS.every((l) => size(l, [SUBJECT.rowsFold]) === size(l, none) + 1 && has(l, [SUBJECT.rowsFold], DIFFERS("HostBatch.tst.ts")))],
    ["the mark fold subject deletes the codec record's row, replacing the edited line, and adds the row's own type pins", has("89-pinned-check.mjs", [SUBJECT.markFold], CODEC_DELETED) && !has("89-pinned-check.mjs", [SUBJECT.markFold], CODEC_EDITED) && has("89-pinned-check.mjs", [SUBJECT.rowsFold, SUBJECT.markFold], CODEC_DELETED) && !has("89-pinned-check.mjs", [SUBJECT.rowsFold, SUBJECT.markFold], CODEC_EDITED) && size("89-pinned-check.mjs", [SUBJECT.markFold]) === size("89-pinned-check.mjs", none) + 2 && has("89-pinned-check.mjs", [SUBJECT.markFold], DIFFERS("AuditEntry.tst.ts")) && PINNED_91_LABELS.every((l) => size(l, [SUBJECT.markFold]) === size(l, none) + 1 && has(l, [SUBJECT.markFold], DIFFERS("AuditEntry.tst.ts")))],
    ["the unwritten row fold subject adds the two unwritten row tests to each of the three, and nothing else", PINNED_LABELS.every((l) => size(l, [SUBJECT.unwrittenFold]) === size(l, none) + 2 && ["UnwrittenRow.test.ts", "UnwrittenRow.tst.ts"].every((f) => has(l, [SUBJECT.unwrittenFold], DIFFERS(f))))],
    ["the codec record's edited line is the one 89 prints for a held stretch lost between two regions, and the deleted line the one it prints for a missing file", CODEC_EDITED === "packages/audit/src/CodecMade.ts: the text between regions differs from its base text at line <n> (between dataImport and rowsRefusal)" && CODEC_DELETED === "packages/audit/src/CodecMade.ts was deleted" && DIFFERS("a.ts") === "packages/audit/test/a.ts: differs from its base text at line <n>"],
    ["with every subject 89's row holds its base and four moved lines, and each of 91's its base and five, with no line twice", PINNED_LABELS.every((l) => new Set(rowAt(l, every).set).size === rowAt(l, every).set.length) && size("89-pinned-check.mjs", every) === size("89-pinned-check.mjs", none) + 4 && PINNED_91_LABELS.every((l) => size(l, every) === size(l, none) + 5)],
    ["a pinned row run before its subject, judged after it, fails in both directions, and passes in each of its states", PINNED_LABELS.every((l) => [SUBJECT.markFold, SUBJECT.unwrittenFold].every((s) => about(judgedAt(none, [s]), l).length === size(l, [s]) - size(l, none) && about(judgedAt([s], none), l).length === size(l, [s]) - size(l, none) && size(l, [s]) > size(l, none)) && [none, [SUBJECT.rowsFold], [SUBJECT.rowsFold, SUBJECT.markFold], [SUBJECT.markFold], [SUBJECT.unwrittenFold], every].every((have) => about(judgedAt(have, have), l).length === 0))],
    ["the foreign rows subject, run before it exists and judged after it, fails for Phase 91's rows and passes for 89's", PINNED_91_LABELS.every((l) => about(judgedAt(none, [SUBJECT.foreign]), l).length === 1 && about(judgedAt([SUBJECT.foreign], none), l).length === 1) && about(judgedAt(none, [SUBJECT.foreign]), "89-pinned-check.mjs").length === 0],
    ["a subject that moves no row, present on one side only, changes nothing in the pinned rows", PINNED_LABELS.every((l) => [SUBJECT.changeset, SUBJECT.decision, SUBJECT.amendments, SUBJECT.behaviours].every((s) => about(judgedAt([s], none), l).length === 0 && about(judgedAt(none, [s]), l).length === 0))],
    ["a pinned row is not widened: an unexpected file fails whichever way, and a dropped base line fails", about(judgeLedger(at(every).map((r) => (r.label === "91-pinned-check.mjs" ? { ...toRun(r), set: [...toRun(r).set, "packages/audit/test/Other.test.ts: differs from its base text at line 2"] } : toRun(r))), at(every)), "91-pinned-check.mjs").length === 1 && about(judgeLedger(at(every).map((r) => (r.label === "89-pinned-check.mjs" ? { ...toRun(r), set: toRun(r).set.slice(1) } : toRun(r))), at(every)), "89-pinned-check.mjs").length === 1],
    ["a commit line of another subject is not the foreign rows line: the subject in it is the exact one", about(judgeLedger(at([SUBJECT.foreign]).map((r) => (r.label === "91-pinned-check.mjs" ? { ...toRun(r), set: toRun(r).set.map((l) => l.replace(SUBJECT.foreign, "test(94-11): another")) } : toRun(r))), at([SUBJECT.foreign])), "91-pinned-check.mjs").length === 2],
    ["the plain and all-applied pinned rows of 91 are one set in every state", [none, [SUBJECT.foreign], [SUBJECT.rowsFold], [SUBJECT.markFold], [SUBJECT.unwrittenFold], every].every((have) => setAt("91-pinned-check.mjs", have) === setAt("91-pinned-check.mjs --all-applied", have))],
    ["none of the audit files this phase edits or deletes differs in a base set, and the codec record is in none, but ForeignRows.test.ts, which already differs there", PINNED_LABELS.every((l) => ["HostBatch.tst.ts", "AuditEntry.tst.ts", "UnwrittenRow.test.ts", "UnwrittenRow.tst.ts"].every((f) => !rowAt(l, none).set.some((r) => r.startsWith(`${AUDIT_TEST}/${f}: differs`))) && !rowAt(l, none).set.some((r) => r.includes("/CodecMade.ts"))) && rowAt("91-pinned-check.mjs", none).set.some((r) => r.startsWith(`${AUDIT_TEST}/ForeignRows.test.ts: differs`)) && rowAt("89-pinned-check.mjs", none).set.some((r) => r.startsWith(`${AUDIT_TEST}/ForeignRows.test.ts: the text between regions`)) && rowAt("91-pinned-check.mjs", none).set.some((r) => r.includes("changed by bbd3a5c5e7"))],
    // Phase 93's copy and its records row.
    ["Phase 93's copy is a repository of its own that keeps its QD-93- prefix, holds the twelve files its scripts read beside them, needs no library and is not rewritten", REPOSITORY.includes("p93") && SUBDIRECTORY.p93 === ".planning/phases/QD-93-earlier" && PHASE_PREFIX.p93 === "QD-93-" && P93_COPIED.length === 12 && ["93-check.mjs", "93-mutation.mjs", "93-earlier-checks.mjs", "93-01-PLAN.md", "93-mutation-base.json", "93-mutation-close.json", "93-mutation-full.json", "93-coverage-base.json", "93-coverage-close.json", "93-surface-base.json", "93-ROWS.md", "93-RED-EVIDENCE.md"].every((f) => P93_COPIED.includes(f)) && LIBRARY.p93.length === 0 && DIRECTORIES.p93.length === 0 && !Object.hasOwn(BRANCH_PIN, "p93")],
    ["Phase 93 runs its six tree-reading modes, and none of the modes the header drops", RUNS.filter((r) => r.copy === "p93" && r.file === "93-check.mjs" && !r.args.includes("--self-test")).map((r) => r.args.join(" ")).join() === "plan-golden-held,shape,seam,stryker,records,export-only"],
    ["a copy that holds every file is complete, and the one that lacks one is refused before any run, naming that copy and that file", wholeMissing.length === 0 && judgeCopy("p93", wholeMissing).length === 0 && leftOut.length === 12 && leftOut.every(([f, reasons]) => reasons.join() === `the p93 copy lacks ${f}`) && judgeCopy("p93", ["a", "b"]).join() === "the p93 copy lacks a,the p93 copy lacks b"],
    ["the records row of Phase 93 is the base line with no commit, and exit 1 with the moved lines alone once one of the two records commits exists", rowAt(RECORDS_LABEL, none).exit === 0 && rowAt(RECORDS_LABEL, none).line === RECORDS_93 && exitAt(RECORDS_LABEL, [SUBJECT.decision]) === 1 && exitAt(RECORDS_LABEL, [SUBJECT.behaviours]) === 1 && exitAt(RECORDS_LABEL, [SUBJECT.decision]) === exitAt(RECORDS_LABEL, every) && rowAt(RECORDS_LABEL, [SUBJECT.decision]).line === undefined],
    ["the decision commit adds the index and the traceability matrix, the behaviours commit the invariants, and nothing else adds a line", size(RECORDS_LABEL, [SUBJECT.decision]) === 2 && has(RECORDS_LABEL, [SUBJECT.decision], GAINED_TWICE("spec/README.md", "1.420", "1.419")) && has(RECORDS_LABEL, [SUBJECT.decision], GAINED_TWICE("spec/traceability.md", "1.339", "1.338")) && size(RECORDS_LABEL, [SUBJECT.behaviours]) === 1 && has(RECORDS_LABEL, [SUBJECT.behaviours], GAINED_TWICE("spec/invariants.md", "1.239", "1.238")) && size(RECORDS_LABEL, every) === 3 && [SUBJECT.changeset, SUBJECT.amendments].every((s) => rowAt(RECORDS_LABEL, [s]).exit === 0 && rowAt(RECORDS_LABEL, [s]).line === RECORDS_93)],
    ["a document gained twice is printed as the records mode prints it, the new version then Phase 93's", GAINED_TWICE("a.md", "2.1", "2.0") === "a.md gained 2 Change History entries since phase_base, not one: 2.1, 2.0" && GAINED_TWICE("spec/README.md", "1.420", "1.419").startsWith("spec/README.md gained 2 Change History entries since phase_base, not one: ")],
    ["the records row run before a commit and judged after it fails, run after and judged before it fails, and each of its states passes", [SUBJECT.decision, SUBJECT.behaviours].every((s) => about(judgedAt(none, [s]), RECORDS_LABEL).length === 1 && about(judgedAt([s], none), RECORDS_LABEL).length === 1) && [none, [SUBJECT.decision], [SUBJECT.behaviours], [SUBJECT.decision, SUBJECT.behaviours], every].every((have) => about(judgedAt(have, have), RECORDS_LABEL).length === 0)],
    ["the records row is not widened: a document of the amendments or the born decision in its set fails, and so does a dropped line", about(judgeLedger(at(every).map((r) => (r.label === RECORDS_LABEL ? { ...toRun(r), set: [...toRun(r).set, "spec/decisions/161-x.md gained 2 Change History entries since phase_base, not one: 1.7, 1.6"] } : toRun(r))), at(every)), RECORDS_LABEL).length === 1 && about(judgeLedger(at(every).map((r) => (r.label === RECORDS_LABEL ? { ...toRun(r), set: toRun(r).set.slice(1) } : toRun(r))), at(every)), RECORDS_LABEL).length === 1],
    ["Phase 93's three self-test rows and its five fixed mode rows are fixed: no subject moves them", ledger.filter((r) => r.label.startsWith("93-") && r.label !== RECORDS_LABEL).length === 8 && ledger.filter((r) => r.label.startsWith("93-") && r.label !== RECORDS_LABEL).every((r) => r.exit === 0 && every.every((s) => JSON.stringify(rowAt(r.label, [s])) === JSON.stringify(r)))],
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
  const here = findPhase(root, "QD-94-");
  const table = tableSubjects(readFileSync(join(here, "94-01-PLAN.md"), "utf8"));
  const given = process.argv.indexOf("--base");
  const base = given >= 0 ? process.argv[given + 1] : JSON.parse(readFileSync(join(here, "94-mutation-base.json"), "utf8")).phase_base;
  const subjects = execFileSync("git", ["log", "--format=%s", `${base}..HEAD`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((s) => s !== "");
  const early = [...judgeSubjects(USED_SUBJECTS, table, subjects), ...judgeReviewSubjects(USED_REVIEW_SUBJECTS, subjects)];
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

