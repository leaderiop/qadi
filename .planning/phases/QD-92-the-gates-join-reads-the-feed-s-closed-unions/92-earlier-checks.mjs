// Re-runs the tree-judging modes and the `--self-test` of Phase 85's to Phase 91's checks from scratch copies and compares each
// run with a ledger measured on a clone of the repository at this phase's `phase_base`.
//
// The earlier phases' directories are only read: the scripts they run (`NN-check.mjs`, `NN-pinned-check.mjs`, `NN-mutation.mjs`,
// `NN-earlier-checks.mjs` and the files each reads from its own directory, listed in `COPIED`) are copied to `<scratch>/earlier/p85/`
// to `<scratch>/earlier/p91/`, because each derives its own directory from its location and must neither write into, nor be run
// from, `.planning/milestones/` or the earlier phases' directories. No earlier file is edited, moved or staged, and no path
// constant of an earlier script is changed. A directory is found by its name prefix (`QD-85-` to `QD-91-`) under `.planning/phases/`
// or `.planning/milestones/*-phases/`, so the script keeps working when a phase is archived. The repository root is the working
// directory (refused unless it holds `.planning/phases`), and this phase's own directory is found by its prefix `QD-92-`.
// `85-earlier-checks.mjs` to `91-earlier-checks.mjs` compute the repository root from their own location, which a copy breaks, so only
// their `--self-test` runs.
//
// Phase 90's and Phase 91's scripts name their own directory in a repository path (`D`) and import `scripts/lib` by a relative
// path, so each copy is a small repository of its own: `p9N/.planning/phases/QD-9N-earlier/` holds the copied files (and, for
// Phase 90, `bench/`, for Phase 91, `spike/`), `p9N/scripts/lib/` the one library module the pinned check imports, `p9N/node_modules`
// is a link to the repository's, and `p9N` is a `git init`. The runs that judge the real tree run from the repository root, with
// that copy's path; the eight `--self-test`s of 90 and 91 run from their copy, where the script's directory is the one relative
// path its planted clone expects.
//
// One line of an earlier script is rewritten in its copy, and only one: Phase 90's and Phase 91's `check` script pin the branch
// they ran on (`const BRANCH = "arch-wave-16";`) and refuse every mode on any other. This phase runs on `arch-wave-17`, so the
// copy's pin is replaced by this script's `BRANCH`, exactly once per script (a script with none or two such lines is a finding).
// The pin states where the earlier phase worked and judges nothing the check reads, so rewriting it keeps every mode that reads
// the tree answerable. Nothing else is rewritten.
//
// What is not run, and why. The ledger would otherwise record a refusal, not a judgement.
//   History: every mode that reads `git log <phase_base>..HEAD` or demands the phase's `phase_base` as an ancestor of HEAD. Milestone
//     v1.11 reached `main` as one squash commit, so no earlier phase's `phase_base`, and no planning commit, is an ancestor of this
//     branch, and each of those modes can only print `phase_base is not an ancestor of HEAD`. They are `base`, `scan-ids`,
//     `scan-forbidden` and `trailers` of every phase 85 to 91, `records --close` of 87 to 91, `admission-step` (89), `port-facts`
//     (90) and `homes` and `changesets` (91), and `85-pinned-check.mjs`, which asks `85-check.mjs base` for its base. This phase's
//     own `92-check.mjs` states the same rules over this phase's commits.
//   Scratch roots, `pnpm` and commit paths: `commit` and `unchanged` (they compare commit paths with the script's own directory,
//     which a copy cannot answer), `scratch`, `scratch-clean` and `variant` (they clone), `vitest`, `suite`, `circular`, `surface`,
//     `escape` and `escape-scan` (they run `pnpm`, a build or a packed install), `structural`, `folds` and `spike` (they clone and
//     compile in a scratch root of their own, or read a record of a clone), `seen-failing` (it runs vitest over a file), `close` (it
//     runs every mode), and `sixth-port`, `routing-landed`, `bench` and the mutation `landed` modes of 90.
//
// The pinned checks still run, because each compares a file with its text at its own `phase_base` through `git show` and
// `git diff`, which answer for any commit the repository holds, ancestor or not. That makes them depend on the earlier bases staying
// in the repository (the local `arch-wave-16` branch holds them): a repository without those objects fails these rows with git's own
// error, and the rows are then not a finding about this phase.
//
// The ledger is not "every check exits 0". It is what each run printed on a clone at `phase_base` (`node <D>92-check.mjs scratch
// earlier-base --at phase_base`, this file copied into that clone's directory, uncommitted, `--measure`), and a changed exit status
// or a changed line is a finding to explain with a fixed commit subject of this phase, or a defect to fix, never a row to widen.
// `RUNS` lists what is run and `LEDGER` what each run must print, joined by the label, so a run with no row and a row with no run
// are findings of their own (and so is a run with nothing to judge it by). Rows print in the order `RUNS` lists them, so two runs on
// one tree print the same text. Four kinds of row:
//   fixed      the exit status and the one line the run is judged by (see below).
//   reasons    the whole set of stderr lines is the row, so an extra reason or a dropped one is a finding as much as a changed first
//              line. A reason that carries a line number states it as `<n>`, which matches any run of digits: the row is keyed on
//              the path, never on a line number a commit that does not exist yet will choose.
//   computed   the rows this phase moves, each keyed on the exact subject of the commit that moves it, copied byte for byte from
//              the subject table of `92-01-PLAN.md` (read when the script starts, so a paraphrase fails before any run). A computed
//              row expects the unmoved lines while its subject does not exist, and the moved line once exactly one commit since
//              `phase_base` has that subject; a moved line before its subject exists, or an unmoved line after, is a finding. A
//              subject that two commits carry is a finding of its own. The computed rows are written from what each earlier check
//              reads, and every one is a prediction until its commit exists:
//                three-predicates  `85-check.mjs three-predicates` reads `DockModel.ts` for exactly one
//                                  `supplied === undefined && isUnsampled(` and counts `isUnsampled(` calls: the join's rewrite
//                                  (`join`) replaces the guard by one fold over `isUnsampled(` called in the store's key, so the
//                                  guard is read zero times and the key's call sits outside the guard and outside a module-scope
//                                  function.
//                pinned87 to 91    each pinned check holds every devtools test file at its own base, byte for byte, and prints one
//                                  `differs from its base text at line <n>` per file that differs: `ConfigureRule.test.ts` once
//                                  `move` edits it, `DockModel.test.ts` at `quiet`, `Gates.test.ts` and the two Lens tests at `join`,
//                                  `surface.tst.ts` at `pins` (87 already prints it, 88 declares one region in it and prints that the
//                                  edit lies before it). `packages/devtools/src/index.ts` is held by 88 and 91 and already printed.
//              `golden`, `decision`, `amendments`, `behaviours`, `overview` and `changeset` move no row: the rows that read what they
//              edit (`scan-forbidden`, `records --close`, `changesets`, `homes`) are history modes and are not run (see above). They
//              stay in `SUBJECT` so a commit that carries one twice is still found, and so the table stays read whole.
// The line compared is the last stdout line when the run exits 0, and otherwise the first stderr line that is not blank, not
// indented and does not begin `node:` (Node's own stack header); a `reasons` row compares every such stderr line.
//
// The rows are measured on the base, and the rows a later commit moves are written from what each earlier check reads and
// rehearsed on a clone with planted commits that carry the exact subjects. Every row keyed on a subject whose commit does not
// exist yet is a prediction until that commit exists: a prediction that fails when its commit lands is corrected by a reviewed
// edit to this file, never widened.
//
// Prints `<check>: exit <n>: <line>` for each run and exits 0 only when every run matches its row. From the repository root:
//   node <this directory>/92-earlier-checks.mjs [--base <rev>]
//   node <this file> --measure     prints each run as a ledger row and judges nothing
//   node <this file> --self-test
// `--base <rev>` names the commit the subjects are counted from, for a clone where `92-mutation-base.json` does not exist yet.
//
// Shortcuts: the ledger is a few lines per row, written by hand from `--measure`'s output; a row that holds a count (`self-test:
// <n> passed`) is the count of the day the earlier script was archived, so editing an earlier script is a finding of its own.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** The scratch root of the phase (the one `92-check.mjs` calls <S>) and, under it, the directory the copies are made in. */
const OUT = join(realpathSync(process.env.TMPDIR ?? "/tmp"), "qd92", "earlier");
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
const DIRECTORIES = { p90: ["bench"], p91: ["spike"] };
/** The library module the pinned checks of Phases 90 and 91 import by a relative path out of their own directory. */
const LIBRARY = ["scripts/lib/typescript-server-child.mjs"];
const COPIED = { p85: P85_COPIED, p86: P86_COPIED, p87: P87_COPIED, p88: P88_COPIED, p89: P89_COPIED, p90: P90_COPIED, p91: P91_COPIED };
const PHASE_PREFIX = { p85: "QD-85-", p86: "QD-86-", p87: "QD-87-", p88: "QD-88-", p89: "QD-89-", p90: "QD-90-", p91: "QD-91-" };
/** Where in its copy a phase's scripts sit: the empty string is the copy root, Phases 90 and 91 sit in a repository-shaped tree. */
const SUBDIRECTORY = { p90: ".planning/phases/QD-90-earlier", p91: ".planning/phases/QD-91-earlier" };
/** The copies that are a repository of their own, and the check script of each that pins its branch. */
const REPOSITORY = ["p90", "p91"];
const BRANCH_PIN = { p90: "90-check.mjs", p91: "91-check.mjs" };

// ---- the subjects ----

/** The commit subjects of this phase that this script keys on, each copied byte for byte from the subject table of `92-01-PLAN.md`. */
const SUBJECT = {
  golden: "test(92-06): pin every combination of the join's inputs on the base",
  quiet: "test(92-07): pin that a status flip with supplied questions publishes nothing",
  move: "refactor(92-08): declare the gates feed's two reads and its snapshot beside the join",
  join: "refactor(92-09): the join reads the feed's two reads through two matchers",
  pins: "test(92-11): pin the two input states the join cannot be given",
  decision: "docs(92-12): record the gates join decision",
  amendments: "docs(92-12): amend the decisions the join's input makes false",
  behaviours: "docs(92-13): state the join's rule and its impossible states",
  overview: "docs(92-14): name the moved reads at their new home",
  changeset: "chore(92-14): add the devtools patch changeset",
};
const USED_SUBJECTS = Object.values(SUBJECT);

/** The code review's commit subjects that move a row: not plan commits, so not in the table of `92-01-PLAN.md`. None moves one yet. */
const REVIEW_SUBJECT = {};
const USED_REVIEW_SUBJECTS = Object.values(REVIEW_SUBJECT);
/** The reasons a review subject is carried by more than one commit. */
const judgeReviewSubjects = (wanted, log) =>
  wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`);

/** The subject column of the table of `92-01-PLAN.md`: the text in the backticks of the second cell of each row. */
const tableSubjects = (text) => text.split("\n").flatMap((line) => /^\| [0-9]{2} \| `([^`]+)`/.exec(line)?.slice(1) ?? []);

/** The reasons a subject this script keys a row on is not in the table, or is carried by two commits. */
const judgeSubjects = (wanted, table, log) => [
  ...(table.length === 0 ? ["the subject table of 92-01-PLAN.md holds no row"] : []),
  ...wanted.filter((s) => !table.includes(s)).map((s) => `the subject is not in the table of 92-01-PLAN.md: ${s}`),
  ...wanted.filter((s) => log.filter((l) => l === s).length > 1).map((s) => `${log.filter((l) => l === s).length} commits carry the subject: ${s}`),
];

// ---- the computed rows ----

/** A line a row prints once any of the subjects exists. */
const after = (line, ...subjects) => ({ line, present: (have) => subjects.some((s) => have.includes(s)) });

/** The row a computed run expects when it is clean at the base: `clean` while no entry applies to the subjects that exist, otherwise exit 1 and exactly the lines that do. */
const rowOf = (clean, entries, have) => {
  const set = entries.filter(({ present }) => present(have)).map(({ line }) => line);
  return set.length === 0 ? clean : { exit: 1, reasons: true, set };
};
/** The row of a run that already exits 1 at the base: the base's lines, and each moved line once its subject exists. */
const rowWith = (base, entries, have) => ({ exit: 1, reasons: true, set: [...base, ...entries.filter(({ present }) => present(have)).map(({ line }) => line)] });

/** What a pinned check prints for a held file that differs from its base text. */
const DIFFERS = (path) => `${path}: differs from its base text at line <n>`;
const DEVTOOLS_TEST = "packages/devtools/test";
const SURFACE_PINS = `${DEVTOOLS_TEST}/surface.tst.ts`;
/** The devtools test files this phase edits that every devtools-holding pinned check holds, each with the subject that first edits it. */
const HELD_MOVES = [
  after(DIFFERS(`${DEVTOOLS_TEST}/model/ConfigureRule.test.ts`), SUBJECT.move),
  after(DIFFERS(`${DEVTOOLS_TEST}/model/DockModel.test.ts`), SUBJECT.quiet),
  ...["model/Gates.test.ts", "react/Lens.adapter.test.tsx", "react/Lens.questions.characterisation.test.tsx"].map((file) => after(DIFFERS(`${DEVTOOLS_TEST}/${file}`), SUBJECT.join)),
];
/** 88 declares `surface.tst.ts` with one region, which starts after the `joinQuestions` pin the new pins sit beside. */
const SURFACE_88 = after(`${SURFACE_PINS}: differs from its base text before the region stop-ledger-refusals, at line <n>`, SUBJECT.pins);

/** What `85-check.mjs three-predicates` prints once the join's key calls `isUnsampled(` itself and the guard is gone. */
const DOCK_MODEL = "packages/devtools/src/model/DockModel.ts";
const THREE_PREDICATES = [
  after(`${DOCK_MODEL}: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once`, SUBJECT.join),
  after(`${DOCK_MODEL}:<n> calls isUnsampled outside the guard and outside a module-scope function declaration`, SUBJECT.join),
];

/** What `87-pinned-check.mjs` prints on the base: one reason per file a later phase edited. */
const PINNED_87 = [
  "packages/devtools/test/helpers.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/react/DiagnosticsNotice.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/react/TimelineNotice.test.tsx: differs from its base text at line <n>",
  "packages/devtools/test/surface.tst.ts: differs from its base text at line <n>",
];

/** What `88-pinned-check.mjs` prints on the base. */
const PINNED_88 = [
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
  "packages/devtools/src/index.ts: differs from its base text at line <n>",
  "packages/devtools/src/react/index.ts: differs from its base text at line <n>",
];

/** What `90-pinned-check.mjs` prints on the base. */
const PINNED_90 = [
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/core/test/PortSpan.test.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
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

/** The one reason `--all-applied` adds for a commit the squash merge removed from the history. */
const PINNED_90_ALL_ONLY = "packages/core/bench/Evaluate.bench.ts: no commit has the subject: test(90-06): add the scoped-heavy bench workloads";

/** What `91-pinned-check.mjs` prints on the base, plain and with `--all-applied`: the squash commit shows as the one that changed every file the phase's own commits changed. */
const PINNED_91 = [
  "features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line <n>",
  "packages/devtools/test/model/HeldChoice.test.ts: differs from its base text at line <n>",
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

/** The computations a `computed` row names: the row each expects of the subjects that exist. */
const COMPUTED = {
  threePredicates: (have) => rowOf({ exit: 0, line: "three-predicates: the questions guard, the one shared reader and the hydration key stay distinct" }, THREE_PREDICATES, have),
  pinned87: (have) => rowWith(PINNED_87, HELD_MOVES, have),
  pinned88: (have) => rowWith(PINNED_88, [...HELD_MOVES, SURFACE_88], have),
  pinned90: (have) => rowWith(PINNED_90, [...HELD_MOVES, after(DIFFERS(SURFACE_PINS), SUBJECT.pins)], have),
  pinned90All: (have) => rowWith([...PINNED_90, PINNED_90_ALL_ONLY], [...HELD_MOVES, after(DIFFERS(SURFACE_PINS), SUBJECT.pins)], have),
  pinned91: (have) => rowWith(PINNED_91, [...HELD_MOVES, after(DIFFERS(SURFACE_PINS), SUBJECT.pins)], have),
  pinned91All: (have) => rowWith(PINNED_91, [...HELD_MOVES, after(DIFFERS(SURFACE_PINS), SUBJECT.pins)], have),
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
];

/** What each run must print, keyed by its label. */
const LEDGER = [
  { label: "85-check.mjs no-react-in-model", exit: 0, line: "no-react-in-model: the hydration view is pure, and no model file imports React" },
  { label: "85-check.mjs three-predicates", computed: "threePredicates" },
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
    "packages/react/test/HydrationPayload.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/QadiAtoms.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/QadiProvider.tst.ts is reported as M against its base, not unchanged",
    "packages/react/test/ServerRender.test.tsx is reported as M against its base, not unchanged",
    "packages/react/test/UntrustedSeams.test.ts is reported as M against its base, not unchanged",
    "packages/react/test/support/gates.ts is reported as M against its base, not unchanged",
    "packages/react/test/support/trees.tsx is reported as M against its base, not unchanged",
    "packages/react/test/v4-reactivity-smoke.test.ts is reported as M against its base, not unchanged",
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
  { label: "87-check.mjs prologue-shape", exit: 0, line: "prologue-shape: ConfigurePrologue.ts is the one configure prologue" },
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
  { label: "89-pinned-check.mjs", exit: 1, reasons: true, set: [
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
];

/** The line a run is judged by: see the header. */
const lineOf = (status, stdout, stderr) => {
  if (status === 0) return stdout.split("\n").filter((l) => l.trim() !== "").at(-1) ?? "";
  return stderr.split("\n").find((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:")) ?? "";
};

/** Every stderr line a `reasons` row compares: not blank, not indented, not Node's own header. */
const reasonsOf = (stderr) => stderr.split("\n").filter((l) => l.trim() !== "" && !/^\s/.test(l) && !l.startsWith("node:"));

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whether the reason `got` is the expected `want`, where `<n>` in `want` stands for any run of digits. */
const sameReason = (want, got) => new RegExp(`^${escapeRe(want).replaceAll("<n>", "[0-9]+")}$`).test(got);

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

/** The modes of the earlier checks that read the history of their own phase, or clone, or run `pnpm`: none is run (see the header). */
const HISTORY_MODES = ["base", "scan-ids", "scan-forbidden", "trailers", "homes", "changesets", "admission-step", "port-facts", "commit", "unchanged", "scratch", "scratch-clean", "variant", "circular", "surface", "close"];
/** The runs each subject moves: every row that prints differently once exactly that subject exists is named here, and no other. */
const PINNED_LABELS = ["87-pinned-check.mjs", "88-pinned-check.mjs", "90-pinned-check.mjs", "90-pinned-check.mjs --all-applied", "91-pinned-check.mjs", "91-pinned-check.mjs --all-applied"];
const MOVES_BY_SUBJECT = {
  golden: [],
  quiet: PINNED_LABELS,
  move: PINNED_LABELS,
  join: ["85-check.mjs three-predicates", ...PINNED_LABELS],
  pins: PINNED_LABELS.slice(1),
  decision: [],
  amendments: [],
  behaviours: [],
  overview: [],
  changeset: [],
};

const selfTest = () => {
  const concrete = (line) => line.replaceAll("<n>", "12");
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
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), "qd92-st-"));
  mkdirSync(join(tmp, ".planning/phases/QD-1-a"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-2-b"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/v9-phases/QD-22-c"), { recursive: true });
  mkdirSync(join(tmp, ".planning/milestones/other/QD-3-d"), { recursive: true });
  const found = [findPhases(tmp, "QD-1-"), findPhases(tmp, "QD-2-"), findPhases(tmp, "QD-3-")].map((names) => names.map((n) => n.slice(tmp.length + 1)));
  const rooted = [judgeRoot(tmp), judgeRoot(join(tmp, ".planning"))];
  rmSync(tmp, { recursive: true, force: true });
  const pinned86 = index("86-pinned-check.mjs");
  const plannedTable = "| Plan | Subject | Paths |\n| ---- | ------- | ----- |\n| 01 | `docs(92-01): record the mutation base` | `<D>92-mutation.mjs` |\n| 11 | `refactor(92-11): a b` | `x`, `y` |\nsome text | `not a row`\n";
  const three = "85-check.mjs three-predicates";
  const lens = "packages/devtools/test/react/Lens.adapter.test.tsx";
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
    ["the reasons row passes its measured set, in any order", judgeLedger(swap(pinned86, { set: [...ledger[pinned86].set].reverse() }), ledger).length === 0 && ledger[pinned86].set.length === 21],
    ["the reasons row fails when one reason is added, naming it", judgeLedger(swap(pinned86, { set: [...ledger[pinned86].set, "extra.ts is reported as M against its base, not unchanged"] }), ledger).join() === `86-pinned-check.mjs: unexpected reason "extra.ts is reported as M against its base, not unchanged"`],
    ["the reasons row fails when one reason is dropped, naming it", judgeLedger(swap(pinned86, { set: ledger[pinned86].set.slice(1) }), ledger).join() === `86-pinned-check.mjs: missing reason "${ledger[pinned86].set[0]}"`],
    ["the reasons row fails when a reason is reworded, in both directions", judgeLedger(swap(pinned86, { set: [...ledger[pinned86].set.slice(1), "other"] }), ledger).length === 2],
    ["the reasons row fails when the run exits 0", judgeLedger(swap(pinned86, { status: 0 }), ledger).length === 1],
    // A reason states its line number as `<n>`.
    ["a reason with <n> matches any run of digits", [["a.ts: differs at line <n>", "a.ts: differs at line 1"], ["a.ts: differs at line <n>", "a.ts: differs at line 1234"]].every(([want, got]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === 0)],
    ["a reason with <n> does not match a word, an empty number, or another path, in both directions", [["a.ts: differs at line x", "a.ts: differs at line <n>"], ["a.ts: differs at line ", "a.ts: differs at line <n>"], ["b.ts: differs at line 3", "a.ts: differs at line <n>"]].every(([got, want]) => one({ row: { exit: 1, reasons: true, set: [want] }, run: { exit: 1, reasons: true, set: [got] } }).length === 2)],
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
    ["a self-test of Phase 90 or 91 runs from its copy, and every other run from the root", ["p90", "p91"].every((c) => cwdOf({ copy: c, args: ["--self-test"] }, "/r") === join(OUT, c) && cwdOf({ copy: c, args: ["base"] }, "/r") === "/r") && cwdOf({ copy: "p89", args: ["--self-test"] }, "/r") === "/r"],
    // The branch pin of a copy.
    ["a script with one branch pin has it rewritten, and nothing else", pinBranch('a\nconst BRANCH = "arch-wave-16";\nb "arch-wave-16"\n', "x") .text === 'a\nconst BRANCH = "x";\nb "arch-wave-16"\n' && pinBranch('const BRANCH = "arch-wave-16";\n', "x").reasons.length === 0],
    ["a script with no branch pin, or two, is refused, naming the count", pinBranch("a\n", "x").reasons.join() === "0 lines pin the branch, not one" && pinBranch('const BRANCH = "a";\nconst BRANCH = "b";\n', "x").reasons.join() === "2 lines pin the branch, not one"],
    ["only the check scripts of Phase 90 and 91 are rewritten, and the branch is this phase's", Object.keys(BRANCH_PIN).join() === "p90,p91" && Object.values(BRANCH_PIN).join() === "90-check.mjs,91-check.mjs" && BRANCH === "arch-wave-17"],
    // The subjects.
    ["the table of a plan names its subjects, one per row, and no other text", tableSubjects(plannedTable).join("|") === "docs(92-01): record the mutation base|refactor(92-11): a b"],
    ["a subject in the table passes, and one that is not names itself", judgeSubjects(["docs(92-01): record the mutation base"], tableSubjects(plannedTable), []).length === 0 && judgeSubjects(["docs(92-01): record the mutation base."], tableSubjects(plannedTable), []).join() === "the subject is not in the table of 92-01-PLAN.md: docs(92-01): record the mutation base."],
    ["an empty table fails", judgeSubjects([], [], []).join() === "the subject table of 92-01-PLAN.md holds no row"],
    ["a subject that two commits carry fails, naming the count, and one that one commit or none carries passes", judgeSubjects(["refactor(92-11): a b"], tableSubjects(plannedTable), ["refactor(92-11): a b", "x", "refactor(92-11): a b"]).join() === "2 commits carry the subject: refactor(92-11): a b" && judgeSubjects(["refactor(92-11): a b"], tableSubjects(plannedTable), ["refactor(92-11): a b"]).length === 0 && judgeSubjects(["refactor(92-11): a b"], tableSubjects(plannedTable), []).length === 0],
    ["every subject is a plan commit of this phase, written once, and the ledger names no other", USED_SUBJECTS.every((s) => /^[a-z]+[(]92-[0-9]{2}[)]!?: /.test(s)) && new Set(USED_SUBJECTS).size === USED_SUBJECTS.length && USED_SUBJECTS.length === 10 && Object.keys(SUBJECT).join() === "golden,quiet,move,join,pins,decision,amendments,behaviours,overview,changeset"],
    ["the subjects are the exact strings of the commit subject table", SUBJECT.move === "refactor(92-08): declare the gates feed's two reads and its snapshot beside the join" && SUBJECT.join === "refactor(92-09): the join reads the feed's two reads through two matchers" && SUBJECT.pins === "test(92-11): pin the two input states the join cannot be given" && SUBJECT.quiet === "test(92-07): pin that a status flip with supplied questions publishes nothing" && SUBJECT.golden === "test(92-06): pin every combination of the join's inputs on the base" && SUBJECT.decision === "docs(92-12): record the gates join decision" && SUBJECT.amendments === "docs(92-12): amend the decisions the join's input makes false" && SUBJECT.behaviours === "docs(92-13): state the join's rule and its impossible states" && SUBJECT.overview === "docs(92-14): name the moved reads at their new home" && SUBJECT.changeset === "chore(92-14): add the devtools patch changeset"],
    ["a review subject is no plan subject; none is keyed yet, so none is carried twice", USED_REVIEW_SUBJECTS.length === 0 && judgeReviewSubjects([], ["x", "x"]).length === 0 && judgeReviewSubjects(["fix(92-review): a"], ["fix(92-review): a", "x", "fix(92-review): a"]).join() === "2 commits carry the subject: fix(92-review): a" && judgeReviewSubjects(["fix(92-review): a"], ["fix(92-review): a"]).length === 0],
    // The shape of the ledger.
    ["every run names a copy the script makes", RUNS.every((r) => Object.hasOwn(COPIED, r.copy) && COPIED[r.copy].includes(r.file))],
    ["every run has one row and every row one run, under the same label, in the same order", RUNS.length === LEDGER.length && RUNS.every((r, i) => r.label === LEDGER[i].label) && new Set(RUNS.map((r) => r.label)).size === RUNS.length],
    ["the runs number at least sixty, and Phases 90 and 91 each run their four self-tests", RUNS.length >= 60 && ["p90", "p91"].every((c) => RUNS.filter((r) => r.copy === c && r.args.includes("--self-test")).length === 4)],
    ["no history mode is run: no run is a base, a scan, a trailer, a clone or a close, but the two plain closes of 85 and 86", RUNS.every((r) => !HISTORY_MODES.some((m) => r.args.includes(m))) && RUNS.filter((r) => r.args.includes("--close")).map((r) => r.label).join() === "85-check.mjs records --close,86-check.mjs records --close"],
    ["every row states its judge once: a line, a reason set or a computation", LEDGER.every((r) => [r.line, r.reasons === true ? r.set : undefined, r.computed].filter((x) => x !== undefined).length === 1)],
    ["every computed row names a computation the script has, and every computation is named", LEDGER.filter((r) => r.computed !== undefined).every((r) => Object.hasOwn(COMPUTED, r.computed)) && Object.keys(COMPUTED).every((name) => LEDGER.some((r) => r.computed === name))],
    ["the computed rows are 85's three-predicates and the six pinned rows of 87, 88, 90 and 91", LEDGER.filter((r) => r.computed !== undefined).map((r) => r.label).join() === `${three},${PINNED_LABELS.join()}`],
    ["every label is unique, and with no subject the rows at exit 1 are the pinned rows", new Set(LEDGER.map((r) => r.label)).size === LEDGER.length && ledger.filter((r) => r.exit === 1).map((r) => r.label).join() === "86-pinned-check.mjs,87-pinned-check.mjs,88-pinned-check.mjs,89-pinned-check.mjs,90-pinned-check.mjs,90-pinned-check.mjs --all-applied,91-pinned-check.mjs,91-pinned-check.mjs --all-applied"],
    ["the rows read in the order RUNS lists in every state, so two runs on one tree print the same text", [none, [SUBJECT.join], every].every((have) => at(have).map((r) => r.label).join() === RUNS.map((r) => r.label).join())],
    // What each subject moves.
    ["each subject moves exactly the rows it explains, and the six that explain none move none", Object.keys(SUBJECT).every((key) => moved(SUBJECT[key]).join("|") === MOVES_BY_SUBJECT[key].join("|")) && Object.keys(MOVES_BY_SUBJECT).join() === Object.keys(SUBJECT).join() && ["golden", "decision", "amendments", "behaviours", "overview", "changeset"].every((key) => MOVES_BY_SUBJECT[key].length === 0)],
    ["with no subject the computed rows are their measured ones", exitAt(three, none) === 0 && rowAt(three, none).line === "three-predicates: the questions guard, the one shared reader and the hydration key stay distinct" && PINNED_LABELS.every((l) => exitAt(l, none) === 1)],
    // 85's three-predicates row.
    ["the join subject moves 85's three-predicates row to the two reasons of a key that calls isUnsampled( outside the guard", exitAt(three, [SUBJECT.join]) === 1 && rowAt(three, [SUBJECT.join]).set.length === 2 && setAt(three, [SUBJECT.join]) === [THREE_PREDICATES[0].line, THREE_PREDICATES[1].line].sort().join("|") && THREE_PREDICATES[1].line.includes(":<n> calls isUnsampled outside the guard")],
    ["no other subject moves it", USED_SUBJECTS.filter((s) => s !== SUBJECT.join).every((s) => exitAt(three, [s]) === 0)],
    ["the row run before the join subject, judged after it, fails, and run after, judged before, fails too, naming the exit", about(judgedAt(none, [SUBJECT.join]), three).length === 1 && about(judgedAt([SUBJECT.join], none), three).join() === `${three}: expected exit 0, got exit 1: ${DOCK_MODEL}: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once`],
    ["the row passes in each of its states", [none, [SUBJECT.join], every].every((have) => about(judgedAt(have, have), three).length === 0)],
    ["a third reason fails whichever way, and a dropped one fails", about(judgeLedger(at([SUBJECT.join]).map((r) => (r.label === three ? { ...toRun(r), set: [...toRun(r).set, `${DOCK_MODEL}: extra`] } : toRun(r))), at([SUBJECT.join])), three).length === 1 && about(judgeLedger(at([SUBJECT.join]).map((r) => (r.label === three ? { ...toRun(r), set: toRun(r).set.slice(1) } : toRun(r))), at([SUBJECT.join])), three).length === 1],
    // The pinned rows.
    ["with no subject each pinned row is its measured base set, and 87's and 88's are the measured five and three", LEDGER[index("87-pinned-check.mjs")].computed === "pinned87" && rowAt("87-pinned-check.mjs", none).set.length === 5 && rowAt("88-pinned-check.mjs", none).set.length === 3 && rowAt("90-pinned-check.mjs", none).set.length === 12 && rowAt("90-pinned-check.mjs --all-applied", none).set.length === 13 && rowAt("91-pinned-check.mjs", none).set.length === 63 && rowAt("91-pinned-check.mjs --all-applied", none).set.length === 63],
    ["the move subject adds ConfigureRule's test to each of the six, and nothing else", PINNED_LABELS.every((l) => rowAt(l, [SUBJECT.move]).set.length === rowAt(l, none).set.length + 1 && rowAt(l, [SUBJECT.move]).set.includes(DIFFERS(`${DEVTOOLS_TEST}/model/ConfigureRule.test.ts`)))],
    ["the quiet subject adds the dock model's test, and the join subject adds the gates test and the two Lens tests", PINNED_LABELS.every((l) => rowAt(l, [SUBJECT.quiet]).set.length === rowAt(l, none).set.length + 1 && rowAt(l, [SUBJECT.quiet]).set.includes(DIFFERS(`${DEVTOOLS_TEST}/model/DockModel.test.ts`)) && rowAt(l, [SUBJECT.join]).set.length === rowAt(l, none).set.length + 3 && rowAt(l, [SUBJECT.join]).set.includes(DIFFERS(lens)))],
    ["the pins subject adds the surface pins to 88, 90 and 91, with 88's naming its region, and not to 87, which prints it already", rowAt("87-pinned-check.mjs", none).set.includes(DIFFERS(SURFACE_PINS)) && setAt("87-pinned-check.mjs", [SUBJECT.pins]) === setAt("87-pinned-check.mjs", none) && rowAt("88-pinned-check.mjs", [SUBJECT.pins]).set.includes(SURFACE_88.line) && SURFACE_88.line.includes("before the region stop-ledger-refusals") && ["90-pinned-check.mjs", "90-pinned-check.mjs --all-applied", "91-pinned-check.mjs", "91-pinned-check.mjs --all-applied"].every((l) => rowAt(l, [SUBJECT.pins]).set.includes(DIFFERS(SURFACE_PINS)) && rowAt(l, [SUBJECT.pins]).set.length === rowAt(l, none).set.length + 1)],
    ["the two barrels held by 88 and 91 are not moved by any subject, because they already print", ["88-pinned-check.mjs", "91-pinned-check.mjs"].every((l) => rowAt(l, none).set.includes(DIFFERS("packages/devtools/src/index.ts")) && every.every((s) => !rowAt(l, [s]).set.some((r) => r.startsWith("packages/devtools/src/index.ts") && r !== DIFFERS("packages/devtools/src/index.ts"))))],
    ["with every subject each pinned row holds the base set and its moved lines, five for 87 and six for the others, with no line twice", PINNED_LABELS.every((l) => new Set(rowAt(l, every).set).size === rowAt(l, every).set.length && rowAt(l, every).set.length === rowAt(l, none).set.length + (l === "87-pinned-check.mjs" ? 5 : 6))],
    ["a pinned row run before its subject, judged after it, fails in both directions, and passes in each of its states", PINNED_LABELS.every((l) => about(judgedAt(none, [SUBJECT.move]), l).length === 1 && about(judgedAt([SUBJECT.move], none), l).length === 1 && [none, [SUBJECT.move], [SUBJECT.quiet], [SUBJECT.join], [SUBJECT.pins], every].every((have) => about(judgedAt(have, have), l).length === 0))],
    ["a pinned row is not widened: an unexpected file fails whichever way, and a dropped base line fails", about(judgeLedger(at(every).map((r) => (r.label === "91-pinned-check.mjs" ? { ...toRun(r), set: [...toRun(r).set, "packages/devtools/test/Other.test.ts: differs from its base text at line 2"] } : toRun(r))), at(every)), "91-pinned-check.mjs").length === 1 && about(judgeLedger(at(every).map((r) => (r.label === "88-pinned-check.mjs" ? { ...toRun(r), set: toRun(r).set.slice(1) } : toRun(r))), at(every)), "88-pinned-check.mjs").length === 1],
    ["the plain and all-applied pinned rows of 91 are one set, and 90's all-applied adds the one bench line", setAt("91-pinned-check.mjs", every) === setAt("91-pinned-check.mjs --all-applied", every) && rowAt("90-pinned-check.mjs --all-applied", none).set.includes(PINNED_90_ALL_ONLY) && !rowAt("90-pinned-check.mjs", none).set.includes(PINNED_90_ALL_ONLY)],
  ];
  const failed = cases.filter(([, passed]) => !passed).map(([name]) => name);
  if (failed.length > 0) fail([`self-test failed: ${failed.join("; ")}`]);
  console.log(`self-test: ${cases.length} passed`);
};

/** Copies what each earlier phase's scripts read into `OUT`, and lays out the repository-shaped copies of Phases 90 and 91. */
const makeCopies = (root) => {
  for (const [name, files] of Object.entries(COPIED)) {
    const from = findPhase(root, PHASE_PREFIX[name]);
    rmSync(join(OUT, name), { recursive: true, force: true });
    const to = join(OUT, name, SUBDIRECTORY[name] ?? "");
    mkdirSync(to, { recursive: true });
    for (const file of files) copyFileSync(join(from, file), join(to, file));
    if (BRANCH_PIN[name] !== undefined) {
      const path = join(to, BRANCH_PIN[name]);
      const pinned = pinBranch(readFileSync(path, "utf8"), BRANCH);
      if (pinned.reasons.length > 0) fail(pinned.reasons.map((r) => `${BRANCH_PIN[name]}: ${r}`));
      writeFileSync(path, pinned.text);
    }
    if (REPOSITORY.includes(name)) {
      for (const directory of DIRECTORIES[name]) cpSync(join(from, directory), join(to, directory), { recursive: true });
      for (const file of LIBRARY) {
        mkdirSync(join(OUT, name, dirname(file)), { recursive: true });
        copyFileSync(join(root, file), join(OUT, name, file));
      }
      symlinkSync(join(root, "node_modules"), join(OUT, name, "node_modules"));
      execFileSync("git", ["init", "-q"], { cwd: join(OUT, name), stdio: "ignore" });
    }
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
};

const run = () => {
  const root = realpathSync(process.cwd());
  const rootReasons = judgeRoot(root);
  if (rootReasons.length > 0) fail(rootReasons);
  const here = findPhase(root, "QD-92-");
  const table = tableSubjects(readFileSync(join(here, "92-01-PLAN.md"), "utf8"));
  const given = process.argv.indexOf("--base");
  const base = given >= 0 ? process.argv[given + 1] : JSON.parse(readFileSync(join(here, "92-mutation-base.json"), "utf8")).phase_base;
  const subjects = execFileSync("git", ["log", "--format=%s", `${base}..HEAD`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((s) => s !== "");
  const early = [...judgeSubjects(USED_SUBJECTS, table, subjects), ...judgeReviewSubjects(USED_REVIEW_SUBJECTS, subjects)];
  if (early.length > 0) fail(early);
  makeCopies(root);
  const runs = runAll(root, (r) => console.log(`${r.label}: exit ${r.status}: ${r.line}`));
  const reasons = judgeLedger(runs, resolve(LEDGER, subjects));
  if (reasons.length > 0) fail(reasons);
  console.log(`earlier-checks: ${runs.length} runs, all match their rows`);
};

if (process.argv.includes("--self-test")) selfTest();
else if (process.argv.includes("--measure")) measure();
else run();
