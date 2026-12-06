/**
 * Checks the playground's presets against what the real engine returns for them (PLAY-03).
 *
 * `checkPresets` judges already-computed outcomes, so its planted cases need no engine; the gate
 * computes the outcomes with `runPlaygroundPromise` over `@qadi/core`'s built `lib/` (`loadAndCheckPresets`)
 * and hands them in. A preset is a promise: its `expect` must be the verdict the engine decides, and
 * the first two must agree with the landing's two architecture scenarios, so the site never shows one
 * answer on the landing and another in the playground.
 *
 * Node built-ins are allowed here: this is `scripts/`, not `packages/*`.
 */
import { existsSync, readFileSync } from "node:fs";

/** The presets the playground ships by id; the page and the plans refer to them by these. */
export const REQUIRED_PRESET_IDS = Object.freeze(["editor-reads-title", "anonymous-denied", "unwired-resolver-denies"]);

/** The ten keys of a preset, in file order. */
export const PRESET_KEYS = Object.freeze([
  "id",
  "title",
  "summary",
  "policy",
  "subject",
  "resource",
  "action",
  "expect",
  "assertions",
  "subjects",
]);

/**
 * The presets whose point is a surprise: a subject a visitor would expect to be allowed and core denies. Each carries
 * a `Differs` row and no other preset does, so the Assertions tab shows the surprise only where the preset means it.
 */
export const SURPRISE_PRESET_IDS = Object.freeze(["unwired-resolver-denies", "suspended-editor-refused"]);

const MIN_ROWS = 2;
const MAX_ROWS = 4;
const MARKS = Object.freeze(["Matches", "Differs"]);
const MIN_SUBJECTS = 2;
const MAX_SUBJECTS = 6;

const VERDICTS = Object.freeze(["Allow", "Deny"]);
const MIN_PRESETS = 4;
const MAX_PRESETS = 6;

/**
 * The row problems of one preset: the count, each row's own fields, the engine's mark for each row and the surprise
 * rule. `engine` is `{ answer }` when the engine was asked (the answer is `undefined` when the run threw).
 */
const checkRows = (id, preset, engine, problems) => {
  const assertions = preset.assertions;
  if (!Array.isArray(assertions)) {
    problems.push(`[presets] ${id}: assertions is not an array`);
    return;
  }
  if (assertions.length < MIN_ROWS || assertions.length > MAX_ROWS) {
    problems.push(`[presets] ${id}: ${assertions.length} assertion rows; presets carry ${MIN_ROWS} to ${MAX_ROWS}`);
  }
  for (const [at, row] of assertions.entries()) {
    if (!VERDICTS.includes(row?.expect)) {
      problems.push(`[presets] ${id}: row ${at + 1} expect is ${JSON.stringify(row?.expect)}, not "Allow" or "Deny"`);
    }
    if (!MARKS.includes(row?.mark)) {
      problems.push(`[presets] ${id}: row ${at + 1} mark is ${JSON.stringify(row?.mark)}, not "Matches" or "Differs"`);
    }
  }
  const differs = assertions.filter((row) => row?.mark === "Differs").length;
  if (SURPRISE_PRESET_IDS.includes(preset.id) && differs === 0) {
    problems.push(`[presets] ${id}: a surprise preset has no Differs row`);
  }
  if (!SURPRISE_PRESET_IDS.includes(preset.id) && differs > 0) {
    problems.push(`[presets] ${id}: has a Differs row but is not a surprise preset`);
  }
  if (engine === undefined) return;
  const answer = engine.answer;
  if (answer === undefined) {
    problems.push(`[presets] ${id}: no assertion outcome`);
  } else if (answer._tag === "Refused") {
    problems.push(`[presets] ${id}: the assertions were refused (${answer.input}, ${answer.reason}): ${answer.message}`);
  } else if (answer._tag !== "Asserted") {
    problems.push(`[presets] ${id}: assertions answered an unknown outcome ${JSON.stringify(answer._tag)}`);
  } else {
    for (const [at, row] of assertions.entries()) {
      const decided = answer.rows[at];
      if (decided === undefined) {
        problems.push(`[presets] ${id}: row ${at + 1} has no outcome`);
      } else if (decided._tag === "RowRefused") {
        problems.push(`[presets] ${id}: row ${at + 1} was refused (${decided.reason}): ${decided.message}`);
      } else if (decided._tag === "RowFailed") {
        problems.push(`[presets] ${id}: row ${at + 1} was not decided (${decided.error}): ${decided.message}`);
      } else if (VERDICTS.includes(row?.expect) && MARKS.includes(row?.mark)) {
        const real = decided.verdict === row.expect ? "Matches" : "Differs";
        if (row.mark !== real) {
          problems.push(`[presets] ${id}: row ${at + 1} is stored as ${row.mark} but the engine gives ${real}`);
        }
      }
    }
  }
};

/**
 * The subject-list problems of one preset: the count, the first entry (the preset's own subject), and, when the engine
 * was asked, that the list was answered with no failed subject and the first subject's decision is the preset's `expect`.
 * `engine` is `{ answer }` when the engine was asked (the answer is `undefined` when the run threw).
 */
const checkSubjects = (id, preset, engine, problems) => {
  const subjects = preset.subjects;
  if (!Array.isArray(subjects)) {
    problems.push(`[presets] ${id}: subjects is not an array`);
    return;
  }
  if (subjects.length < MIN_SUBJECTS || subjects.length > MAX_SUBJECTS) {
    problems.push(`[presets] ${id}: ${subjects.length} subjects; presets carry ${MIN_SUBJECTS} to ${MAX_SUBJECTS}`);
  }
  if (JSON.stringify(subjects[0]) !== JSON.stringify(preset.subject)) {
    problems.push(`[presets] ${id}: the first subject is not the preset's subject`);
  }
  if (engine === undefined) return;
  const answer = engine.answer;
  if (answer === undefined) {
    problems.push(`[presets] ${id}: no subject-list outcome`);
  } else if (answer._tag === "Refused") {
    problems.push(`[presets] ${id}: the subject list was refused (${answer.input}, ${answer.reason}): ${answer.message}`);
  } else if (answer._tag !== "Answered") {
    problems.push(`[presets] ${id}: the subject list answered an unknown outcome ${JSON.stringify(answer._tag)}`);
  } else {
    for (const failed of answer.failed) {
      problems.push(`[presets] ${id}: subject ${failed.position} failed (${failed.error}): ${failed.message}`);
    }
    const firstDecision = answer.decided.find((row) => row.position === 1);
    if (firstDecision !== undefined && VERDICTS.includes(preset.expect) && firstDecision.verdict !== preset.expect) {
      problems.push(
        `[presets] ${id}: the first subject's decision is "${firstDecision.verdict}" but expect is "${preset.expect}"`,
      );
    }
  }
};

const named = (preset, index) => (typeof preset?.id === "string" ? preset.id : `#${index + 1}`);

/**
 * The problems with a preset set, each starting `[presets]`.
 *
 * `presets` is the parsed file (`undefined` when it is missing), `outcomes` the engine's answer per
 * preset in the same order (`undefined` where a preset was too malformed to run), `sql` the SQL tab's answer per
 * preset under the postgres dialect (omitted by a caller that does not judge SQL; `undefined` where the compile
 * threw), and `arch` the landing's architecture scenarios, whose `allow` the first two presets' `expect` must match.
 *
 * The SQL rules keep both of the tab's answers on show: at least one preset compiles and at least one does not, so
 * the page never ships presets that exercise only the fragment or only the refusal.
 *
 * `rows` is the Assertions tab's answer per preset (omitted by a caller that does not run rows). Each preset carries
 * 2 to 4 rows `{ subject, expect, mark }`, and a row's stored `mark` must be the one the engine's decision gives
 * against its `expect`, so a shipped row never promises a mark the page will not show.
 *
 * `who` is the Who can tab's answer per preset (omitted by a caller that does not ask lists). Each preset carries 2 to 6
 * subjects, the first being the preset's own subject, so the Who can tab and the Result card agree about it: its
 * decision is the preset's `expect`, no subject fails, and at least one list mixes Allow and Deny.
 *
 * `surface` is the id of the preset the landing's one-policy panel shows (LAND-06; omitted by a caller that does not
 * judge the panel): some preset must have it, and its SQL answer must be a compiled fragment, since the page renders
 * that fragment at build time.
 */
export const checkPresets = ({ presets, outcomes = [], sql, rows, who, arch, surface }) => {
  if (!Array.isArray(presets)) return ["[presets] the presets file is missing or is not an array"];
  const problems = [];
  if (presets.length < MIN_PRESETS || presets.length > MAX_PRESETS) {
    problems.push(`[presets] ${presets.length} entries; the playground ships ${MIN_PRESETS} to ${MAX_PRESETS}`);
  }
  const seen = new Set();
  for (const [index, preset] of presets.entries()) {
    const id = named(preset, index);
    if (typeof preset !== "object" || preset === null) {
      problems.push(`[presets] ${id}: entry is not an object`);
      continue;
    }
    for (const key of PRESET_KEYS) {
      if (!Object.hasOwn(preset, key)) problems.push(`[presets] ${id}: lacks key "${key}"`);
    }
    if (typeof preset.id === "string") {
      if (seen.has(preset.id)) problems.push(`[presets] ${id}: id repeated`);
      seen.add(preset.id);
    }
    // The loader cannot run a preset whose action is not text, so it has no outcome to judge: say so here.
    if (Object.hasOwn(preset, "action") && typeof preset.action !== "string") {
      problems.push(`[presets] ${id}: action is ${JSON.stringify(preset.action)}, not a string; it was not evaluated`);
    }
    const expectValid = VERDICTS.includes(preset.expect);
    if (Object.hasOwn(preset, "expect") && !expectValid) {
      problems.push(`[presets] ${id}: expect is ${JSON.stringify(preset.expect)}, not "Allow" or "Deny"`);
    }
    // A preset the engine could run must have an SQL answer, and that answer must not be a refusal of its text.
    if (Array.isArray(sql) && outcomes[index] !== undefined) {
      const answer = sql[index];
      if (answer === undefined) {
        problems.push(`[presets] ${id}: no SQL outcome`);
      } else if (answer._tag === "Refused") {
        problems.push(`[presets] ${id}: the SQL tab refused the ${answer.input} (${answer.reason}): ${answer.message}`);
      } else if (answer._tag !== "Compiled" && answer._tag !== "NotCompilable") {
        problems.push(`[presets] ${id}: SQL answered an unknown outcome ${JSON.stringify(answer._tag)}`);
      }
    }
    if (Object.hasOwn(preset, "assertions")) {
      const asked = Array.isArray(rows) && outcomes[index] !== undefined;
      checkRows(id, preset, asked ? { answer: rows[index] } : undefined, problems);
    }
    if (Object.hasOwn(preset, "subjects")) {
      const asked = Array.isArray(who) && outcomes[index] !== undefined;
      checkSubjects(id, preset, asked ? { answer: who[index] } : undefined, problems);
    }
    const outcome = outcomes[index];
    if (outcome === undefined) continue;
    if (outcome._tag === "Refused") {
      problems.push(`[presets] ${id}: engine refused the ${outcome.input} (${outcome.reason}): ${outcome.message}`);
    } else if (outcome._tag === "Failed") {
      problems.push(`[presets] ${id}: engine failed (${outcome.error}): ${outcome.message}`);
    } else if (outcome._tag !== "Decided") {
      problems.push(`[presets] ${id}: engine answered an unknown outcome ${JSON.stringify(outcome._tag)}`);
    } else if (expectValid && outcome.verdict !== preset.expect) {
      problems.push(`[presets] ${id}: expect is "${preset.expect}" but the engine decided "${outcome.verdict}"`);
    }
  }
  for (const id of REQUIRED_PRESET_IDS) {
    if (!seen.has(id)) problems.push(`[presets] required id "${id}" is missing`);
  }
  const expects = new Set(presets.map((p) => p?.expect));
  for (const verdict of VERDICTS) {
    if (!expects.has(verdict)) problems.push(`[presets] no preset expects "${verdict}"; both verdicts need one`);
  }
  if (Array.isArray(who)) {
    const mixes = who.some(
      (answer) =>
        answer?._tag === "Answered" &&
        answer.decided.some((row) => row.verdict === "Allow") &&
        answer.decided.some((row) => row.verdict === "Deny"),
    );
    if (!mixes) problems.push("[presets] no subject list mixes Allow and Deny; the Who can tab needs one that does");
  }
  if (Array.isArray(sql)) {
    const tags = new Set(sql.map((answer) => answer?._tag));
    if (!tags.has("Compiled")) problems.push("[presets] no preset compiles to SQL; the SQL tab needs one that does");
    if (!tags.has("NotCompilable")) {
      problems.push("[presets] every preset compiles to SQL; the SQL tab needs one that is not compilable");
    }
  }
  if (surface !== undefined) {
    const at = presets.findIndex((p) => p?.id === surface);
    if (at < 0) problems.push(`[presets] the landing's surfaces panel names preset "${surface}", which no preset has`);
    else if (Array.isArray(sql) && sql[at]?._tag !== "Compiled") {
      problems.push(`[presets] the landing's surfaces panel preset "${surface}" does not compile to SQL`);
    }
  }
  for (const [index, scenario] of (arch ?? []).slice(0, 2).entries()) {
    const preset = presets[index];
    if (preset === undefined || !VERDICTS.includes(preset?.expect)) continue;
    if ((preset.expect === "Allow") !== scenario.allow) {
      problems.push(
        `[presets] ${named(preset, index)}: expect "${preset.expect}" disagrees with the landing's scenario ${index + 1}, which ${scenario.allow ? "allows" : "denies"}`,
      );
    }
  }
  if (!Array.isArray(arch) || arch.length < 2) {
    problems.push("[presets] the landing has fewer than two architecture scenarios to tie presets 1 and 2 to");
  }
  return problems;
};

/**
 * Judges the presets file's `text` (read from `source`): `{ problems, count }`.
 *
 * `run` is the engine's `runPlaygroundPromise`, `runSql` its `runSqlPromise` and `runAssertions` its
 * `runAssertionsPromise` and `runWhoCan` its `runWhoCanPromise`, passed in so this file imports neither `effect` nor the engine. A preset the engine cannot be asked (a key missing, or an action that is not
 * text) has no outcome and is reported by `checkPresets` for that cause; a defect thrown by the engine is reported
 * as a failed outcome, never swallowed, and a SQL compile that throws (or no `runSql` at all) is a missing SQL
 * outcome, which `checkPresets` reports; so is a rows run that throws, or none at all.
 */
export const checkPresetText = async ({ text, source, arch, surface, run, runSql, runAssertions, runWhoCan }) => {
  let presets;
  try {
    presets = JSON.parse(text);
  } catch (error) {
    return { problems: [`[presets] ${source} is not JSON: ${error.message}`], count: 0 };
  }
  if (!Array.isArray(presets)) return { problems: checkPresets({ presets, arch, surface }), count: 0 };
  const outcomes = [];
  const sql = [];
  const rows = [];
  const who = [];
  for (const preset of presets) {
    const runnable = typeof preset === "object" && preset !== null && PRESET_KEYS.every((key) => Object.hasOwn(preset, key));
    if (!runnable || typeof preset.action !== "string") {
      outcomes.push(undefined);
      sql.push(undefined);
      rows.push(undefined);
      who.push(undefined);
      continue;
    }
    try {
      sql.push(
        await runSql({
          policy: JSON.stringify(preset.policy, null, 2),
          subject: JSON.stringify(preset.subject, null, 2),
          action: preset.action,
          dialect: "postgres",
        }),
      );
    } catch {
      sql.push(undefined);
    }
    try {
      rows.push(
        Array.isArray(preset.assertions)
          ? await runAssertions({
              policy: JSON.stringify(preset.policy, null, 2),
              resource: JSON.stringify(preset.resource, null, 2),
              action: preset.action,
              rows: preset.assertions.map((row) => ({ subject: JSON.stringify(row?.subject, null, 2) })),
            })
          : undefined,
      );
    } catch {
      rows.push(undefined);
    }
    try {
      who.push(
        Array.isArray(preset.subjects)
          ? await runWhoCan({
              policy: JSON.stringify(preset.policy, null, 2),
              resource: JSON.stringify(preset.resource, null, 2),
              action: preset.action,
              subjects: JSON.stringify(preset.subjects, null, 2),
            })
          : undefined,
      );
    } catch {
      who.push(undefined);
    }
    try {
      outcomes.push(
        await run({
          policy: JSON.stringify(preset.policy, null, 2),
          subject: JSON.stringify(preset.subject, null, 2),
          resource: JSON.stringify(preset.resource, null, 2),
          action: preset.action,
        }),
      );
    } catch (error) {
      outcomes.push({ _tag: "Failed", error: "Defect", message: String(error?.message ?? error) });
    }
  }
  return { problems: checkPresets({ presets, outcomes, sql, rows, who, arch, surface }), count: presets.length };
};

/** Reads the presets at `path` and judges them with `checkPresetText`; a missing file is `checkPresets`' own problem. */
export const loadAndCheckPresets = async ({ path, arch, surface, run, runSql, runAssertions, runWhoCan }) =>
  existsSync(path)
    ? checkPresetText({ text: readFileSync(path, "utf8"), source: path, arch, surface, run, runSql, runAssertions, runWhoCan })
    : { problems: checkPresets({ presets: undefined, arch, surface }), count: 0 };

const ARCH = Object.freeze([{ allow: true }, { allow: false }]);
const row = (expect, mark) => ({ subject: {}, expect, mark });
/** A preset's rows: two that match, or for a surprise preset one that differs. */
const rowsOf = (id) =>
  SURPRISE_PRESET_IDS.includes(id)
    ? [row("Allow", "Matches"), row("Allow", "Differs")]
    : [row("Allow", "Matches"), row("Deny", "Matches")];
/** A preset's list: its own subject first, then one more. */
const subjectsOf = () => [{}, { id: "other" }];
const preset = (id, expect) => ({
  id,
  title: id,
  summary: id,
  policy: {},
  subject: {},
  resource: {},
  action: "read",
  expect,
  assertions: rowsOf(id),
  subjects: subjectsOf(),
});
const decided = (verdict) => ({ _tag: "Decided", verdict });
const rowDecided = (index, verdict) => ({ _tag: "RowDecided", index, verdict, reason: verdict === "Deny" ? "denied" : null });
/** The engine's answer for the rows of a preset: one decided row per verdict. */
const asserted = (...verdicts) => ({
  _tag: "Asserted",
  rows: verdicts.map((verdict, index) => rowDecided(index, verdict)),
});
/** The engine's answer for a list: one decided subject per verdict, by position, and the failures given. */
const answeredWho = (verdicts, failed = []) => ({
  _tag: "Answered",
  decided: verdicts.map((verdict, at) => ({
    position: at + 1,
    id: `s${at + 1}`,
    verdict,
    reason: verdict === "Deny" ? "denied" : null,
  })),
  failed,
});
const opposite = (verdict) => (verdict === "Allow" ? "Deny" : "Allow");
const compiles = { _tag: "Compiled", text: "FALSE", params: [], constant: "false" };
const notCompilable = { _tag: "NotCompilable", error: "PolicyNotTranslatable", message: "the policy restricts visible fields" };
/** A clean six-preset set and the engine's matching answers, SQL included; `patch` changes either. */
const clean = (patch = (set) => set) =>
  patch({
    presets: [
      preset("editor-reads-title", "Allow"),
      preset("anonymous-denied", "Deny"),
      preset("unwired-resolver-denies", "Deny"),
      preset("suspended-editor-refused", "Deny"),
      preset("author-edits-own-draft", "Allow"),
      preset("publish-needs-action", "Deny"),
    ],
    outcomes: [
      decided("Allow"),
      decided("Deny"),
      decided("Deny"),
      decided("Deny"),
      decided("Allow"),
      decided("Deny"),
    ],
    sql: [notCompilable, notCompilable, notCompilable, compiles, compiles, compiles],
    // Every preset's second row is decided Deny: it matches an expected Deny and differs from an expected Allow.
    rows: Array.from({ length: 6 }, () => asserted("Allow", "Deny")),
    // Each list's first subject is decided as its preset expects, and the second the other way, so every list mixes.
    who: ["Allow", "Deny", "Deny", "Deny", "Allow", "Deny"].map((verdict) => answeredWho([verdict, opposite(verdict)])),
    arch: ARCH,
    surface: "author-edits-own-draft",
  });
const planted = (label, expect, patch) => ({ label, input: clean(patch), expect });

/**
 * One control that must pass and the planted sets, each with the text a problem must carry; the
 * gate runs them every time, so a rule that stops refusing a bad set fails there rather than
 * quietly passing the site.
 */
export const PRESETS_SELF_CHECK = Object.freeze([
  planted("every preset agrees", [], undefined),
  planted("a missing file", "missing or is not an array", (set) => ({ ...set, presets: undefined })),
  planted("three entries", "3 entries", (set) => ({
    ...set,
    presets: set.presets.slice(0, 3),
    outcomes: set.outcomes.slice(0, 3),
  })),
  planted("seven entries", "7 entries", (set) => ({
    ...set,
    presets: [...set.presets, preset("one-more", "Deny")],
    outcomes: [...set.outcomes, decided("Deny")],
  })),
  planted("an empty file", "0 entries", (set) => ({ ...set, presets: [], outcomes: [] })),
  planted("a surfaces panel preset no preset has", "surfaces panel names preset", (set) => ({ ...set, surface: "nobody-edits-a-draft" })),
  planted("a surfaces panel preset that does not compile to SQL", "surfaces panel preset", (set) => {
    set.sql[4] = notCompilable;
    return set;
  }),
  planted("a missing key", 'lacks key "summary"', (set) => {
    delete set.presets[3].summary;
    return set;
  }),
  planted("a repeated id", "id repeated", (set) => {
    set.presets[4].id = "publish-needs-action";
    return set;
  }),
  planted("a missing required id", 'required id "anonymous-denied"', (set) => {
    set.presets[1].id = "someone-denied";
    return set;
  }),
  planted("only Allow", 'no preset expects "Deny"', (set) => ({
    ...set,
    presets: set.presets.map((p) => ({ ...p, expect: "Allow" })),
    outcomes: set.outcomes.map(() => decided("Allow")),
  })),
  planted("only Deny", 'no preset expects "Allow"', (set) => ({
    ...set,
    presets: set.presets.map((p) => ({ ...p, expect: "Deny" })),
    outcomes: set.outcomes.map(() => decided("Deny")),
  })),
  planted("an entry that is not an object", "entry is not an object", (set) => {
    set.presets[3] = 5;
    set.outcomes[3] = undefined;
    return set;
  }),
  planted("an action that is not text", "action is 5, not a string", (set) => {
    set.presets[3].action = 5;
    set.outcomes[3] = undefined;
    return set;
  }),
  planted("an expect that is not a verdict", 'not "Allow" or "Deny"', (set) => {
    set.presets[3].expect = "allow";
    return set;
  }),
  planted("a refused preset", "engine refused the policy", (set) => {
    set.outcomes[3] = { _tag: "Refused", input: "policy", reason: "Malformed", message: "bad" };
    return set;
  }),
  planted("a failed preset", "engine failed (AttributeResolveError)", (set) => {
    set.outcomes[3] = { _tag: "Failed", error: "AttributeResolveError", message: "down" };
    return set;
  }),
  planted("an unknown outcome", "unknown outcome", (set) => {
    set.outcomes[3] = { _tag: "Pending" };
    return set;
  }),
  planted("a verdict different from its expect", "but the engine decided", (set) => {
    set.outcomes[2] = decided("Allow");
    return set;
  }),
  planted("the first tie broken", "disagrees with the landing's scenario 1", (set) => {
    set.presets[0].expect = "Deny";
    set.outcomes[0] = decided("Deny");
    return set;
  }),
  planted("the second tie broken", "disagrees with the landing's scenario 2", (set) => {
    set.presets[1].expect = "Allow";
    set.outcomes[1] = decided("Allow");
    return set;
  }),
  planted("no landing scenarios", "fewer than two architecture scenarios", (set) => ({ ...set, arch: [] })),
  planted("no preset compiles to SQL", "no preset compiles to SQL", (set) => ({
    ...set,
    sql: set.sql.map(() => notCompilable),
  })),
  planted("every preset compiles to SQL", "every preset compiles to SQL", (set) => ({
    ...set,
    sql: set.sql.map(() => compiles),
  })),
  planted("a preset the SQL tab refused", "the SQL tab refused the policy", (set) => {
    set.sql[3] = { _tag: "Refused", input: "policy", reason: "Malformed", message: "bad" };
    return set;
  }),
  planted("a missing SQL outcome", "no SQL outcome", (set) => {
    set.sql[3] = undefined;
    return set;
  }),
  planted("an unknown SQL outcome", "SQL answered an unknown outcome", (set) => {
    set.sql[3] = { _tag: "Pending" };
    return set;
  }),
  planted("a preset lacking assertions", 'lacks key "assertions"', (set) => {
    delete set.presets[3].assertions;
    return set;
  }),
  planted("assertions that are not an array", "assertions is not an array", (set) => {
    set.presets[0].assertions = "none";
    return set;
  }),
  planted("one row", "1 assertion rows", (set) => {
    set.presets[0].assertions = set.presets[0].assertions.slice(0, 1);
    set.rows[0] = asserted("Allow");
    return set;
  }),
  planted("five rows", "5 assertion rows; presets carry 2 to 4", (set) => {
    const more = [row("Allow", "Matches"), row("Allow", "Matches"), row("Allow", "Matches")];
    set.presets[0].assertions = [...set.presets[0].assertions, ...more];
    set.rows[0] = asserted("Allow", "Deny", "Allow", "Allow", "Allow");
    return set;
  }),
  planted("a row stored as Matches that the engine says differs", "row 2 is stored as Matches but the engine gives Differs", (set) => {
    set.rows[0] = asserted("Allow", "Allow");
    return set;
  }),
  planted("a row stored as Differs that the engine says matches", "row 2 is stored as Differs but the engine gives Matches", (set) => {
    set.rows[2] = asserted("Allow", "Allow");
    return set;
  }),
  planted("a refused row", "row 1 was refused", (set) => {
    const refusedRow = { _tag: "RowRefused", index: 0, input: "subject", reason: "NotJson", message: "bad" };
    set.rows[0] = { _tag: "Asserted", rows: [refusedRow, rowDecided(1, "Deny")] };
    return set;
  }),
  planted("a failed row", "row 1 was not decided", (set) => {
    const failedRow = { _tag: "RowFailed", index: 0, error: "MissingAction", message: "" };
    set.rows[0] = { _tag: "Asserted", rows: [failedRow, rowDecided(1, "Deny")] };
    return set;
  }),
  planted("a refused request", "the assertions were refused", (set) => {
    set.rows[0] = { _tag: "Refused", input: "policy", reason: "Malformed", message: "bad" };
    return set;
  }),
  planted("an unknown rows outcome", "assertions answered an unknown outcome", (set) => {
    set.rows[0] = { _tag: "Pending" };
    return set;
  }),
  planted("a missing rows outcome", "no assertion outcome", (set) => {
    set.rows[0] = undefined;
    return set;
  }),
  planted("a row with no outcome", "row 2 has no outcome", (set) => {
    set.rows[0] = asserted("Allow");
    return set;
  }),
  planted("a surprise preset with no Differs row", "a surprise preset has no Differs row", (set) => {
    set.presets[2].assertions = [row("Allow", "Matches"), row("Deny", "Matches")];
    return set;
  }),
  planted("a preset that is not a surprise with a Differs row", "has a Differs row but is not a surprise preset", (set) => {
    set.presets[0].assertions = [row("Allow", "Matches"), row("Allow", "Differs")];
    return set;
  }),
  planted("a row expect that is not a verdict", 'row 1 expect is "allow"', (set) => {
    set.presets[0].assertions[0].expect = "allow";
    return set;
  }),
  planted("a row mark that is not a mark", 'row 1 mark is "Match"', (set) => {
    set.presets[0].assertions[0].mark = "Match";
    return set;
  }),
  planted("a preset lacking subjects", 'lacks key "subjects"', (set) => {
    delete set.presets[3].subjects;
    return set;
  }),
  planted("subjects that are not an array", "subjects is not an array", (set) => {
    set.presets[0].subjects = "none";
    return set;
  }),
  planted("one subject", "1 subjects; presets carry 2 to 6", (set) => {
    set.presets[0].subjects = set.presets[0].subjects.slice(0, 1);
    set.who[0] = answeredWho(["Allow"]);
    return set;
  }),
  planted("seven subjects", "7 subjects; presets carry 2 to 6", (set) => {
    set.presets[0].subjects = [{}, ...Array.from({ length: 6 }, (_, at) => ({ id: `s${at}` }))];
    set.who[0] = answeredWho(["Allow", "Deny", "Deny", "Deny", "Deny", "Deny", "Deny"]);
    return set;
  }),
  planted("a list whose first subject is not the preset's", "the first subject is not the preset's subject", (set) => {
    set.presets[0].subjects = [{ id: "someone-else" }, {}];
    return set;
  }),
  planted("a subject list that was refused", "the subject list was refused", (set) => {
    set.who[0] = { _tag: "Refused", input: "subjects", reason: "Malformed", message: "Subject 2: bad" };
    return set;
  }),
  planted("a subject list with a failed subject", "subject 2 failed", (set) => {
    const failedSubject = { position: 2, id: "s2", error: "MissingAction", message: "" };
    set.who[0] = { ...answeredWho(["Allow"]), failed: [failedSubject] };
    return set;
  }),
  planted("a first subject whose decision differs from expect", "the first subject's decision", (set) => {
    set.who[0] = answeredWho(["Deny", "Allow"]);
    return set;
  }),
  planted("no subject list that mixes Allow and Deny", "no subject list mixes Allow and Deny", (set) => ({
    ...set,
    who: set.presets.map((p) => answeredWho([p.expect, p.expect])),
  })),
  planted("an unknown subject-list outcome", "the subject list answered an unknown outcome", (set) => {
    set.who[0] = { _tag: "Pending" };
    return set;
  }),
  planted("a missing subject-list outcome", "no subject-list outcome", (set) => {
    set.who[0] = undefined;
    return set;
  }),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runPresetsSelfCheck = () =>
  PRESETS_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : PRESETS_SELF_CHECK.filter(({ input, expect }) => {
        const problems = checkPresets(input);
        return Array.isArray(expect)
          ? problems.length !== 0
          : !problems.some((p) => p.startsWith("[presets]") && p.includes(expect));
      }).map(({ label }) => label);

/**
 * The file-reading half, judged through `checkPresetText` and `loadAndCheckPresets`: a case whose `text` is
 * `undefined` reads a path that does not exist. Each branch of the loader is planted here, not only the checker.
 */
export const LOADER_SELF_CHECK = Object.freeze([
  { label: "text that is not JSON", text: "{", expect: "is not JSON" },
  { label: "JSON that is not an array", text: "{}", expect: "missing or is not an array" },
  { label: "a file that does not exist", text: undefined, expect: "missing or is not an array" },
  {
    label: "an engine that throws",
    text: JSON.stringify(clean().presets),
    run: () => Promise.reject(new Error("engine down")),
    expect: "engine failed (Defect): engine down",
  },
  {
    label: "a SQL compile that throws",
    text: JSON.stringify(clean().presets),
    run: () => Promise.resolve(decided("Allow")),
    runSql: () => Promise.reject(new Error("sql down")),
    expect: "no SQL outcome",
  },
  {
    label: "no SQL runner at all",
    text: JSON.stringify(clean().presets),
    run: () => Promise.resolve(decided("Allow")),
    expect: "no SQL outcome",
  },
  {
    label: "a rows run that throws",
    text: JSON.stringify(clean().presets),
    run: () => Promise.resolve(decided("Allow")),
    runAssertions: () => Promise.reject(new Error("rows down")),
    expect: "no assertion outcome",
  },
  {
    label: "no rows runner at all",
    text: JSON.stringify(clean().presets),
    run: () => Promise.resolve(decided("Allow")),
    expect: "no assertion outcome",
  },
  {
    label: "a subject-list run that throws",
    text: JSON.stringify(clean().presets),
    run: () => Promise.resolve(decided("Allow")),
    runWhoCan: () => Promise.reject(new Error("who down")),
    expect: "no subject-list outcome",
  },
  {
    label: "no subject-list runner at all",
    text: JSON.stringify(clean().presets),
    run: () => Promise.resolve(decided("Allow")),
    expect: "no subject-list outcome",
  },
]);

/** The labels of the loader cases that were not judged as expected; an emptied table is itself one. */
export const runLoaderSelfCheck = async () => {
  const misjudged = [];
  for (const {
    label,
    text,
    run = () => Promise.reject(new Error("not run")),
    runSql,
    runAssertions,
    runWhoCan,
    expect,
  } of LOADER_SELF_CHECK) {
    const { problems } =
      text === undefined
        ? await loadAndCheckPresets({ path: "/nonexistent/presets.json", arch: ARCH, run, runSql, runAssertions, runWhoCan })
        : await checkPresetText({ text, source: "presets.json", arch: ARCH, run, runSql, runAssertions, runWhoCan });
    if (!problems.some((p) => p.startsWith("[presets]") && p.includes(expect))) misjudged.push(label);
  }
  return LOADER_SELF_CHECK.length === 0 ? ["no loader case"] : misjudged;
};
