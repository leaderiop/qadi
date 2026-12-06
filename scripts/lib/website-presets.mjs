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

/** The eight keys of a preset, in file order. */
export const PRESET_KEYS = Object.freeze(["id", "title", "summary", "policy", "subject", "resource", "action", "expect"]);

const VERDICTS = Object.freeze(["Allow", "Deny"]);
const MIN_PRESETS = 4;
const MAX_PRESETS = 6;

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
 */
export const checkPresets = ({ presets, outcomes = [], sql, arch }) => {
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
  if (Array.isArray(sql)) {
    const tags = new Set(sql.map((answer) => answer?._tag));
    if (!tags.has("Compiled")) problems.push("[presets] no preset compiles to SQL; the SQL tab needs one that does");
    if (!tags.has("NotCompilable")) {
      problems.push("[presets] every preset compiles to SQL; the SQL tab needs one that is not compilable");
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
 * `run` is the engine's `runPlaygroundPromise` and `runSql` its `runSqlPromise`, passed in so this file imports
 * neither `effect` nor the engine. A preset the engine cannot be asked (a key missing, or an action that is not
 * text) has no outcome and is reported by `checkPresets` for that cause; a defect thrown by the engine is reported
 * as a failed outcome, never swallowed, and a SQL compile that throws (or no `runSql` at all) is a missing SQL
 * outcome, which `checkPresets` reports.
 */
export const checkPresetText = async ({ text, source, arch, run, runSql }) => {
  let presets;
  try {
    presets = JSON.parse(text);
  } catch (error) {
    return { problems: [`[presets] ${source} is not JSON: ${error.message}`], count: 0 };
  }
  if (!Array.isArray(presets)) return { problems: checkPresets({ presets, arch }), count: 0 };
  const outcomes = [];
  const sql = [];
  for (const preset of presets) {
    const runnable = typeof preset === "object" && preset !== null && PRESET_KEYS.every((key) => Object.hasOwn(preset, key));
    if (!runnable || typeof preset.action !== "string") {
      outcomes.push(undefined);
      sql.push(undefined);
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
  return { problems: checkPresets({ presets, outcomes, sql, arch }), count: presets.length };
};

/** Reads the presets at `path` and judges them with `checkPresetText`; a missing file is `checkPresets`' own problem. */
export const loadAndCheckPresets = async ({ path, arch, run, runSql }) =>
  existsSync(path)
    ? checkPresetText({ text: readFileSync(path, "utf8"), source: path, arch, run, runSql })
    : { problems: checkPresets({ presets: undefined, arch }), count: 0 };

const ARCH = Object.freeze([{ allow: true }, { allow: false }]);
const preset = (id, expect) => ({
  id,
  title: id,
  summary: id,
  policy: {},
  subject: {},
  resource: {},
  action: "read",
  expect,
});
const decided = (verdict) => ({ _tag: "Decided", verdict });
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
    arch: ARCH,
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
]);

/** The labels of the loader cases that were not judged as expected; an emptied table is itself one. */
export const runLoaderSelfCheck = async () => {
  const misjudged = [];
  for (const { label, text, run = () => Promise.reject(new Error("not run")), runSql, expect } of LOADER_SELF_CHECK) {
    const { problems } =
      text === undefined
        ? await loadAndCheckPresets({ path: "/nonexistent/presets.json", arch: ARCH, run, runSql })
        : await checkPresetText({ text, source: "presets.json", arch: ARCH, run, runSql });
    if (!problems.some((p) => p.startsWith("[presets]") && p.includes(expect))) misjudged.push(label);
  }
  return LOADER_SELF_CHECK.length === 0 ? ["no loader case"] : misjudged;
};
