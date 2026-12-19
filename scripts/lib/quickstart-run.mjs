/**
 * Runs the quickstart's programs as the reader runs them, and judges what they print (D-10, LEARN-01).
 *
 * The page holds, per tab, three fences tied together by one meta key, `quickstart="<tab>"`: a program (a
 * ```typescript fence whose `title` names its file), the command that runs it (```sh) and the output it prints
 * (```text). Compiling proves the program's types and nothing about what it prints, so this writes each program to
 * its title inside the packed sandbox, runs it with the command the page shows (`node --experimental-strip-types`, on
 * the gate's own Node) and requires the page to be true: exit 0, stdout equal to the output fence (a final newline is
 * the only normalisation), stderr empty but for Node's own type-stripping warning matched exactly, the run fence equal
 * to the command run, and every tab printing the same lines.
 *
 * It returns its problems instead of printing or exiting, so the caller decides what a failure costs. `statementOf` and
 * `heroStatementProblems` hold the second half: the quickstart's `canReadTitle` is the landing hero's (D-08).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { extractFences } from "./extract-code-fences.mjs";

/** The one command the page shows and the gate runs, after the interpreter (D-09). */
export const RUN_FLAGS = Object.freeze(["--experimental-strip-types"]);

/** A run that hangs would hang `pnpm check`; it is killed after this long. */
const RUN_TIMEOUT_MS = 60_000;

/**
 * The two lines Node 22.12.0 prints on stderr for type stripping, measured there; Node 22.18.0 and later print
 * neither. The process id is the only part of the first that varies. Anything else on stderr is a problem.
 */
const STRIPPING_WARNING = Object.freeze([
  /^\(node:\d+\) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time$/,
  /^\(Use `node --trace-warnings \.\.\.` to show where the warning was created\)$/,
]);

const TAB = /^[a-z][a-z0-9-]*$/;
const FILE = /^[A-Za-z0-9_-]+\.mts$/;

const metaValue = (meta, key) => new RegExp(`(?:^|\\s)${key}="([^"]*)"`).exec(meta)?.[1];
const withoutFinalNewline = (text) => text.replace(/\n$/, "");

/**
 * The quickstart's tabs in `source`, `{ tabs, problems }`: each tab is `{ name, file, program, run, output }`, paired
 * by the `quickstart="<tab>"` key of its three fences. A tab missing a member, or holding one twice, is a problem and
 * is left out of `tabs`.
 */
export const quickstartTabs = (source) => {
  const byTab = new Map();
  for (const fence of extractFences(source)) {
    const name = metaValue(fence.meta, "quickstart");
    if (name === undefined) continue;
    byTab.set(name, [...(byTab.get(name) ?? []), fence]);
  }
  const tabs = [];
  const problems = [];
  for (const [name, fences] of byTab) {
    const say = (what) => problems.push(`[quickstart-run] ${name}: ${what}`);
    if (!TAB.test(name)) {
      say(`the tab name is not a lowercase word`);
      continue;
    }
    const of = (lang) => fences.filter((fence) => fence.lang === lang);
    const [program, run, output] = [of("typescript"), of("sh"), of("text")];
    const stray = fences.filter((fence) => !["typescript", "sh", "text"].includes(fence.lang));
    if (stray.length > 0) say(`holds a ${stray[0].lang} fence, but a tab is a typescript program, a sh run and a text output`);
    for (const [label, list] of [["program (typescript)", program], ["run (sh)", run], ["output (text)", output]]) {
      if (list.length === 0) say(`has no ${label} fence`);
      if (list.length > 1) say(`has ${list.length} ${label} fences, one is the rule`);
    }
    const file = program.length === 1 ? metaValue(program[0].meta, "title") : undefined;
    if (program.length === 1 && (file === undefined || !FILE.test(file))) {
      say(`the program fence's title is not a plain .mts file name`);
    }
    if (program.length === 1 && run.length === 1 && output.length === 1 && file !== undefined && FILE.test(file)) {
      tabs.push({ name, file, program: program[0].source, run: run[0].source, output: output[0].source });
    }
  }
  return { tabs, problems };
};

/** What is wrong with stderr: every line must be one of Node's two type-stripping lines. Empty when it is fine. */
const strayStderr = (stderr) =>
  stderr
    .split("\n")
    .filter((line) => line !== "")
    .filter((line) => !STRIPPING_WARNING.some((pattern) => pattern.test(line)));

/**
 * Runs every tab of `source` in `<sandbox>/quickstart-<tab>/` with `node` and returns `{ problems, ran }`: `ran` is the
 * tabs that ran, `{ name, lines }`. The child's environment is `{ PATH }` alone (no `NODE_OPTIONS`), so the run is the
 * reader's. `expectTabs`, when given, is the exact set of tab names the page must hold.
 */
export const runQuickstart = ({ source, sandbox, node, expectTabs }) => {
  const { tabs, problems } = quickstartTabs(source);
  const ran = [];
  if (expectTabs !== undefined) {
    const names = tabs.map((tab) => tab.name);
    for (const expected of expectTabs) {
      if (!names.includes(expected) && !problems.some((p) => p.startsWith(`[quickstart-run] ${expected}:`))) {
        problems.push(`[quickstart-run] ${expected}: the page has no such tab`);
      }
    }
    for (const name of names) {
      if (!expectTabs.includes(name)) problems.push(`[quickstart-run] ${name}: the page has a tab nothing expects`);
    }
  }
  const command = `node ${RUN_FLAGS.join(" ")}`;
  for (const tab of tabs) {
    const say = (what) => problems.push(`[quickstart-run] ${tab.name}: ${what}`);
    const expectedRun = `${command} ${tab.file}`;
    if (tab.run.trim() !== expectedRun) {
      say(`the run fence is "${tab.run.trim()}", not the command run, "${expectedRun}"`);
    }
    const dir = join(sandbox, `quickstart-${tab.name}`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, tab.file), `${tab.program}\n`);
    const result = spawnSync(node, [...RUN_FLAGS, tab.file], {
      cwd: dir,
      env: { PATH: process.env.PATH ?? "" },
      encoding: "utf8",
      timeout: RUN_TIMEOUT_MS,
      stdio: ["ignore", "pipe", "pipe"],
    });
    if (result.error !== undefined) {
      say(result.error.code === "ETIMEDOUT" ? `did not finish within ${RUN_TIMEOUT_MS / 1000} s` : `could not run: ${result.error.message}`);
      continue;
    }
    if (result.status !== 0) say(`exited with ${result.status ?? result.signal}: ${result.stderr.trim().split("\n").at(-1) ?? ""}`);
    const stray = strayStderr(result.stderr);
    if (result.status === 0 && stray.length > 0) say(`wrote to stderr: ${stray[0]}`);
    if (withoutFinalNewline(result.stdout) !== withoutFinalNewline(tab.output)) {
      say(`printed ${JSON.stringify(withoutFinalNewline(result.stdout))}, the page's output fence is ${JSON.stringify(withoutFinalNewline(tab.output))}`);
    }
    ran.push({ name: tab.name, lines: withoutFinalNewline(result.stdout).split("\n").length, stdout: withoutFinalNewline(result.stdout) });
  }
  const [first, ...rest] = ran;
  for (const other of rest) {
    if (other.stdout !== first.stdout) {
      problems.push(`[quickstart-run] ${other.name}: prints ${JSON.stringify(other.stdout)}, ${first.name} prints ${JSON.stringify(first.stdout)}`);
    }
  }
  return { problems, ran: ran.map(({ name, lines }) => ({ name, lines })) };
};

const RUN = `node ${RUN_FLAGS.join(" ")}`;
const tabText = (name, { program, run = `${RUN} q.mts`, output, title = "q.mts" }) =>
  [
    program === undefined ? "" : `\`\`\`typescript title="${title}" quickstart="${name}"\n${program}\n\`\`\``,
    `\`\`\`sh quickstart="${name}"\n${run}\n\`\`\``,
    output === undefined ? "" : `\`\`\`text quickstart="${name}"\n${output}\n\`\`\``,
  ].join("\n\n");
const page = (...tabs) => tabs.join("\n\n");
const prints = (...lines) => lines.map((line) => `console.log(${JSON.stringify(line)});`).join("\n");

/**
 * Planted pages, each with the text the problems must carry (`null` for a control that must pass). The website
 * doc-example checker runs them before the pack on every run, so a judgment that stops refusing fails there.
 */
export const QUICKSTART_RUN_SELF_CHECK = Object.freeze([
  {
    label: "two tabs that print the same lines",
    source: page(
      tabText("one", { program: prints("a: Allow", "b: Deny"), output: "a: Allow\nb: Deny" }),
      tabText("two", { program: prints("a: Allow", "b: Deny"), output: "a: Allow\nb: Deny\n" }),
    ),
    expect: null,
  },
  {
    label: "Node's two type-stripping lines on stderr",
    source: tabText("one", {
      program: `process.stderr.write("(node:123) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time\\n(Use \`node --trace-warnings ...\` to show where the warning was created)\\n");\n${prints("a: Allow")}`,
      output: "a: Allow",
    }),
    expect: null,
  },
  {
    label: "a program that throws",
    source: tabText("one", { program: `throw new Error("boom");`, output: "a: Allow" }),
    expect: "one: exited with 1",
  },
  {
    label: "a program whose output differs from the page",
    source: tabText("one", { program: prints("a: Deny"), output: "a: Allow" }),
    expect: "one: printed",
  },
  {
    label: "a program that writes to stderr",
    source: tabText("one", { program: `console.error("careful");\n${prints("a: Allow")}`, output: "a: Allow" }),
    expect: "one: wrote to stderr: careful",
  },
  {
    label: "a warning that is not Node's exact one",
    source: tabText("one", {
      program: `process.stderr.write("(node:1) ExperimentalWarning: Something else is experimental\\n");\n${prints("a: Allow")}`,
      output: "a: Allow",
    }),
    expect: "one: wrote to stderr",
  },
  {
    label: "a tab with no output fence",
    source: tabText("one", { program: prints("a: Allow") }),
    expect: "one: has no output (text) fence",
  },
  {
    label: "a run fence that is not the command run",
    source: tabText("one", { program: prints("a: Allow"), run: `${RUN} other.mts`, output: "a: Allow" }),
    expect: "one: the run fence is",
  },
  {
    label: "a run fence that drops the flag",
    source: tabText("one", { program: prints("a: Allow"), run: "node q.mts", output: "a: Allow" }),
    expect: "one: the run fence is",
  },
  {
    label: "two program fences in one tab",
    source: `${tabText("one", { program: prints("a: Allow"), output: "a: Allow" })}\n\n\`\`\`typescript title="r.mts" quickstart="one"\n${prints("a: Allow")}\n\`\`\``,
    expect: "one: has 2 program (typescript) fences",
  },
  {
    label: "two tabs whose outputs disagree",
    source: page(
      tabText("one", { program: prints("a: Allow"), output: "a: Allow" }),
      tabText("two", { program: prints("a: Deny"), output: "a: Deny" }),
    ),
    expect: "two: prints",
  },
]);

/** The labels of the planted cases that were not judged as expected, run in scratch directories under `sandbox`. */
export const runQuickstartSelfCheck = ({ sandbox, node }) => {
  const scratch = join(sandbox, "quickstart-self-check");
  const misjudged = QUICKSTART_RUN_SELF_CHECK.filter(({ source, expect }) => {
    const { problems } = runQuickstart({ source, sandbox: scratch, node });
    return expect === null ? problems.length !== 0 : !problems.some((problem) => problem.includes(expect));
  }).map(({ label }) => label);
  rmSync(scratch, { recursive: true, force: true });
  return misjudged;
};

/**
 * `canReadTitle`'s declaring statement in a TypeScript `source`, whitespace runs collapsed to one space, or `undefined`
 * when there is none. `typescript` is the website's own (`apps/website/package.json` pins 6.0.3): the root's 7.x has no
 * in-process parser.
 */
export const statementOf = (root, source) => {
  const ts = createRequire(join(root, "apps/website/package.json"))("typescript");
  const file = ts.createSourceFile("statement.ts", source, ts.ScriptTarget.Latest, true);
  const statement = file.statements.find(
    (node) =>
      ts.isVariableStatement(node) &&
      node.declarationList.declarations.some((declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === "canReadTitle"),
  );
  return statement === undefined ? undefined : statement.getText(file).replace(/\s+/g, " ");
};

/**
 * Where the quickstart's `canReadTitle` differs from the hero's (D-08): one `[quickstart-hero]` problem per tab whose
 * statement is missing or unequal, once whitespace is normalised. `heroSource` is the hero region's text.
 */
export const heroStatementProblems = ({ root, heroSource, source }) => {
  const hero = statementOf(root, heroSource);
  if (hero === undefined) return ["[quickstart-hero] the landing hero sample declares no canReadTitle"];
  const problems = [];
  const { tabs } = quickstartTabs(source);
  if (tabs.length === 0) problems.push("[quickstart-hero] the page has no quickstart tab to compare");
  for (const tab of tabs) {
    const statement = statementOf(root, tab.program);
    if (statement === undefined) problems.push(`[quickstart-hero] ${tab.name}: the program declares no canReadTitle`);
    else if (statement !== hero) problems.push(`[quickstart-hero] ${tab.name}: canReadTitle is "${statement}", the hero's is "${hero}"`);
  }
  return problems;
};

const HERO = "const canReadTitle = allOf([\n  hasRole(\"editor\"),\n  hasPermission(readDoc, { fields: [\"id\", \"title\"] }),\n]);";
const program = (statement) => `const readDoc = 1;\n${statement}\n${prints("x")}`;
const heroPage = (...statements) => page(...statements.map((statement, index) => tabText(`t${index}`, { program: program(statement), output: "x" })));

/** Planted hero comparisons: `expect` is the text a problem must carry, or `null` for a control that agrees. */
export const QUICKSTART_HERO_SELF_CHECK = Object.freeze([
  { label: "the same statement, wrapped differently", source: heroPage(HERO.replace(/\n\s*/g, " ")), expect: null },
  { label: "another role", source: heroPage(HERO.replace('"editor"', '"viewer"')), expect: "t0: canReadTitle is" },
  { label: "another field list", source: heroPage(HERO.replace('"title"', '"body"')), expect: "t0: canReadTitle is" },
  { label: "another permission", source: heroPage(HERO.replace("readDoc, {", "writeDoc, {")), expect: "t0: canReadTitle is" },
  { label: "no canReadTitle statement", source: heroPage("const other = 1;"), expect: "t0: the program declares no canReadTitle" },
]);

/** The labels of the planted hero cases that were not judged as expected. */
export const runQuickstartHeroSelfCheck = (root) =>
  QUICKSTART_HERO_SELF_CHECK.filter(({ source, expect }) => {
    const problems = heroStatementProblems({ root, heroSource: HERO, source });
    return expect === null ? problems.length !== 0 : !problems.some((problem) => problem.includes(expect));
  }).map(({ label }) => label);
