// The phase's structural counts, each by its exact pattern, read from the working tree or, with `--at <rev>`, from `git show <rev>:<path>`.
// A path absent at that revision counts as absent (every count 0), not as an error.
//   node <this directory>/112-structure.mjs [--at <rev>] [--expected] [--check src|test|tokens|all]
// Prints one `<key> <value>` line per key. `--check <group>` exits 1 naming every key of that group whose value differs from its
// expected head value; the `tokens` group is judged against the same files at `phase_base` (read from 112-mutation-base.json):
// every count at most its base count, a file absent at the base counts 0 for every kind, and in the three src files `async`,
// `await`, `switch`, `untraced`, `any`, `let` and `nonnull` are 0.
// A "code line" is a line not matching `^\s*(\*|//|/\*)` and not starting with `import`. The planner and entry-point regions are cut
// as `[hydration-seam-calls]` in scripts/check-house-style.mjs cuts a body: from `^(export )?const <name>\b` to the next column-0
// `(export )?(const|function|interface|type|class)`.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
process.chdir(ROOT);

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const AT = flag("--at");
const CHECK = flag("--check");

const ENGINE = "packages/react/src/HydrationEngine.ts";
const ATOMS = "packages/react/src/QadiAtoms.ts";
const SEEDED = "packages/react/src/SeededQuestion.ts";
const SRC_DIR = "packages/react/src";
const TEST_DIR = "packages/react/test";
const SUPPORT = "packages/react/test/support/hydrationPlan.ts";

const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
/** The text of a path at the chosen revision, or the working tree; undefined when absent. */
const read = (path) => {
  if (AT === undefined) return existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : undefined;
  try {
    return git("show", `${AT}:${path}`).replace(/\r\n/g, "\n");
  } catch {
    return undefined;
  }
};
/** Every file under a directory at the chosen revision, or the working tree, as repo-relative paths. */
const list = (dir) => {
  if (AT === undefined) {
    const out = [];
    const walk = (d) => {
      if (!existsSync(d)) return;
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else out.push(p);
      }
    };
    walk(dir);
    return out.sort();
  }
  return git("ls-tree", "-r", "--name-only", AT, "--", `${dir}/`)
    .split("\n")
    .filter((p) => p !== "")
    .sort();
};

const isCode = (line) => !/^\s*(\*|\/\/|\/\*)/.test(line) && !/^import\b/.test(line);
const codeLines = (text) => (text === undefined ? [] : text.split("\n").filter(isCode));
const allLines = (text) => (text === undefined ? [] : text.split("\n"));
const count = (lines, test) => lines.filter(test).length;
const has = (token) => (l) => l.includes(token);
const matches = (re) => (l) => re.test(l);

const NEXT_DECLARATION = /^(?:export\s+)?(?:const|function|interface|type|class)\b/m;
/** The code lines of a top-level `const <name>` body, cut as the house-style gate cuts it. */
const region = (text, name) => {
  if (text === undefined) return [];
  const code = codeLines(text).join("\n");
  const at = code.search(new RegExp(`^(?:export\\s+)?const\\s+${name}\\b`, "m"));
  if (at === -1) return [];
  const rest = code.slice(at + 1);
  const next = rest.search(NEXT_DECLARATION);
  return (next === -1 ? rest : rest.slice(0, next)).split("\n");
};

const engine = read(ENGINE);
const atoms = read(ATOMS);
const seeded = read(SEEDED);
const supportText = read(SUPPORT);
const planner = region(engine, "planHydration");
const entry = region(engine, "hydrateWith");

/** @type {Array<[group: string, key: string, value: number|string, expected: number|string]>} */
const rows = [];
const add = (group, key, value, expected) => rows.push([group, key, value, expected]);

add("src", "engine.planHydration.hold", count(planner, has(".hold(")), 0);
add("src", "engine.planHydration.seedFor", count(planner, has("seedFor")), 0);
add("src", "engine.planHydration.initialValues", count(planner, has("initialValues")), 0);
add("src", "engine.hydrateWith.planHydration", count(entry, has("planHydration(")), 1);
add("src", "engine.hydrateWith.emitHydrate", count(entry, has("emitHydrate(")), 1);
add("src", "engine.hydrateWith.hold", count(entry, has(".hold(")), 1);
add("src", "engine.decl.plannedSeed", count(allLines(engine), matches(/^export type PlannedSeed = readonly \[question: AskedQuestion, seed: SeededDecision\];/)), 1);
add("src", "engine.decl.planHydrationNoLookup", count(allLines(engine), matches(/^export const planHydration = \(payload: unknown, subject: AuthSubject\): HydrationPlan =>/)), 1);
add("src", "engine.decl.planHydrationWithLookup", count(allLines(engine), matches(/^export const planHydration = \(seedFor: HydrationSeedLookup,/)), 0);
add("src", "engine.import.askedQuestion", count(allLines(engine), matches(/^import type \{ AskedQuestion \} from "\.\/QuestionBook\.ts";/)), 1);
add("src", "seeded.lookupTakesQuestion", count(allLines(seeded), matches(/^export type HydrationSeedLookup = \(question: AskedQuestion\) => SeedSlot;/)), 1);
add("src", "seeded.lookupTakesPolicyResource", count(allLines(seeded), matches(/^export type HydrationSeedLookup = \(policy: Policy, resource: Resource \| undefined\) => SeedSlot;/)), 0);
add("src", "atoms.openQuestionSeed", count(codeLines(atoms), has("book.open(question).seed")), 1);
add("src", "atoms.openRecordSeed", count(codeLines(atoms), has("book.open({ policy, resource }).seed")), 0);
add("src", "atoms.openRecordRead", count(codeLines(atoms), has("book.open({ policy, resource }).read")), 1);

const srcFiles = list(SRC_DIR);
for (const f of srcFiles) {
  const n = count(codeLines(read(f)), has(".hold("));
  if (n > 0) add("src", `src.hold.${f.slice(SRC_DIR.length + 1)}`, n, f.endsWith("HydrationEngine.ts") ? 1 : f.endsWith("QadiProvider.tsx") ? 1 : 0);
}
add("src", "src.files", srcFiles.length, srcFiles.length);

const testFiles = list(TEST_DIR);
const testRead = testFiles.map((f) => [f, read(f)]);
add("test", "test.recordingLookup", testRead.reduce((n, [, t]) => n + count(allLines(t), has("recordingLookup")), 0), 0);
add("test", "test.seedCall", testRead.reduce((n, [, t]) => n + count(allLines(t), has("SeedCall")), 0), 0);
add(
  "test",
  "test.lookupFiles",
  testRead
    .filter(([, t]) => count(allLines(t), has("HydrationSeedLookup")) > 0)
    .map(([f]) => f.slice(TEST_DIR.length + 1))
    .sort()
    .join(","),
  "HydrationEvent.tst.ts,HydrationPlanHasNoEffect.test.ts",
);
add("test", "test.supportInitialValues", count(codeLines(supportText), has("initialValues")), 0);

const TOKEN_FILES = [
  "src/HydrationEngine.ts",
  "src/QadiAtoms.ts",
  "src/SeededQuestion.ts",
  "test/support/hydrationPlan.ts",
  "test/HydrationPlan.test.ts",
  "test/HydrationConformance.test.ts",
  "test/HydrationEngine.test.ts",
  "test/HydrationSeedFields.test.ts",
  "test/HydrationEvent.tst.ts",
  "test/HydrationPlanHasNoEffect.test.ts",
];
const KINDS = {
  as: /\bas (const\b|[A-Z])/,
  switch: /\bswitch\s*\(/,
  untraced: /fnUntraced/,
  any: /(:\s*any\b|<any\b|\bany>|\bas any\b)/,
  let: /^(export )?(let|var) /,
  async: /\basync\b/,
  await: /\bawait\b/,
  nonnull: /[\w)\]]!(\.|;|,|\)|\[)/,
};
const tokens = {};
for (const file of TOKEN_FILES) {
  const text = read(`packages/react/${file}`);
  for (const [kind, re] of Object.entries(KINDS)) tokens[`tokens.${file}.${kind}`] = count(codeLines(text), matches(re));
}
for (const [key, value] of Object.entries(tokens)) add("tokens", key, value, "<= base");

// `--expected` prints the expected head value beside each key (a token count's is "<= base").
for (const [, key, value, expected] of rows) console.log(args.includes("--expected") ? `${key} ${value}  (head: ${expected})` : `${key} ${value}`);

if (CHECK !== undefined) {
  if (!["src", "test", "tokens", "all"].includes(CHECK)) {
    console.error("112-structure: --check takes src, test, tokens or all");
    process.exit(1);
  }
  const wrong = [];
  for (const [group, key, value, expected] of rows) {
    if (group === "tokens" || (CHECK !== "all" && group !== CHECK)) continue;
    if (value !== expected) wrong.push(`${key}: ${value}, expected ${expected}`);
  }
  if (CHECK === "tokens" || CHECK === "all") {
    const baseSha = JSON.parse(readFileSync(join(DIR, "112-mutation-base.json"), "utf8")).phase_base;
    const baseTokens = (() => {
      const out = {};
      for (const file of TOKEN_FILES) {
        let text;
        try {
          text = git("show", `${baseSha}:packages/react/${file}`).replace(/\r\n/g, "\n");
        } catch {
          text = undefined;
        }
        for (const [kind, re] of Object.entries(KINDS)) out[`tokens.${file}.${kind}`] = count(codeLines(text), matches(re));
      }
      return out;
    })();
    const zeroInSrc = ["async", "await", "switch", "untraced", "any", "let", "nonnull"];
    for (const [key, value] of Object.entries(tokens)) {
      if (value > baseTokens[key]) wrong.push(`${key}: ${value}, base ${baseTokens[key]}`);
      const m = /^tokens\.src\/.+\.(\w+)$/.exec(key);
      if (m && zeroInSrc.includes(m[1]) && value !== 0) wrong.push(`${key}: ${value}, expected 0`);
    }
  }
  if (wrong.length > 0) {
    console.error(`112-structure: ${wrong.length} key(s) off their head value:\n  ${wrong.join("\n  ")}`);
    process.exit(1);
  }
}
