#!/usr/bin/env node
/**
 * Fails when the merge gate `spec/process/definitions-of-done.md` documents and the
 * one `pnpm check` actually runs disagree.
 *
 * That table says of itself: *"Adding a gate means editing `pnpm check` and this
 * table together."* Nothing checked it, and it had drifted in both directions at
 * once. `pnpm check` grew a second Stryker run in CCR-QD-067 that the table never
 * learned about — so the documented gate was **weaker than the real one**, the same
 * defect the table already records against step 9. And CCR-QD-048 inserted two steps
 * in the middle, which renumbered everything after them and left **eight** references
 * elsewhere in the repository pointing at the wrong step (CCR-QD-075).
 *
 * The second of those was already a known trap. ADR-QD-025's change history:
 * *"Named the step by position rather than index — it said 'step 9' while the gate
 * table had it at 10, and a new gate has since made it 11."* Someone hit it, fixed
 * one instance and wrote it down; eight others drifted anyway. A note is not a gate.
 *
 * Four checks:
 *
 *   1. TABLE      — the table's rows are exactly the commands `pnpm check` runs, in
 *                   order.
 *   2. MUTATION   — every `stryker*.mjs` at the repository root is one of those
 *                   commands, and each one breaks at the score its row promises.
 *   3. REFERENCES — every live "gate N" / "step N of `pnpm check`" names the command
 *                   it means, and N is that command's row.
 *   4. COUNT      — README.md's "all N gates" is the real number, in words.
 *
 * Change history is **exempt from check 2**: a CCR row saying a gate was added "as
 * merge gate 10" records what was true then, and rewriting history to keep a gate
 * green would be the gate corrupting the record it exists to protect.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = new URL("..", import.meta.url).pathname;
const DOD = join(ROOT, "spec", "process", "definitions-of-done.md");
const README = join(ROOT, "README.md");

const failures = [];
const fail = (where, message) => failures.push(`${where}  ${message}`);

// ---------------------------------------------------------------------------
// 1. TABLE — expand `check`, compare to the table row for row.
// ---------------------------------------------------------------------------

const scripts = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts;

/**
 * The commands `pnpm check` runs, in order, with the alias each came from.
 *
 * `pnpm <name>` is expanded recursively so `typecheck` and `lint` contribute their
 * two commands each, which is why the table has more rows than `check` has parts.
 *
 * **`pnpm --filter …` is not expanded.** A workspace boundary is one step — it is
 * how the table already treats `pnpm --filter @qadi/features test`, and following it
 * would replace a gate a reader recognises with another package's private script
 * name.
 */
const expand = (command, alias) =>
  command.split("&&").flatMap((raw) => {
    const part = raw.trim();
    const inner = /^pnpm ([\w:-]+)$/.exec(part);
    if (inner !== null && inner[1] in scripts) {
      return expand(scripts[inner[1]], inner[1]);
    }
    return [{ command: part, alias }];
  });

const steps = expand(scripts.check, "check");

const dod = readFileSync(DOD, "utf8");

/**
 * The `| # | Command | Gate |` rows, as written.
 *
 * Section-then-line parsing rather than a markdown library, as
 * `check-api-surface.mjs` does: the shape is fixed and a dependency here would be a
 * dependency in the thing that decides whether the build passes.
 */
const tableSection = dod.split("\n## Merge gate")[1]?.split("\n## ")[0] ?? "";
const rows = [];
for (const line of tableSection.split("\n")) {
  if (!line.startsWith("|") || line.includes("| ---")) continue;
  const cells = line.split("|").map((cell) => cell.trim());
  if (cells[1] === "#") continue;
  rows.push({ number: cells[1] ?? "", command: (cells[2] ?? "").replace(/`/g, ""), gate: cells[3] ?? "" });
}

if (rows.length === 0) {
  // A checker that finds nothing to check is looking in the wrong place, and
  // saying "0 steps match" would be the most dangerous possible pass.
  console.error("dod-table: no merge-gate table found in spec/process/definitions-of-done.md");
  process.exit(1);
}

for (const [index, step] of steps.entries()) {
  const row = rows[index];
  if (row === undefined) {
    fail("spec/process/definitions-of-done.md", `[missing] \`pnpm check\` runs \`${step.command}\` as step ${index + 1} and the table stops at ${rows.length}.`);
    continue;
  }
  if (row.command !== step.command) {
    fail(
      "spec/process/definitions-of-done.md",
      `[mismatch] step ${index + 1} is \`${step.command}\` in package.json and \`${row.command}\` in the table.`,
    );
  }
  if (row.number !== String(index + 1)) {
    fail("spec/process/definitions-of-done.md", `[numbering] the row for \`${row.command}\` is numbered ${row.number}, and it is step ${index + 1}.`);
  }
}

for (const row of rows.slice(steps.length)) {
  // The table over-claiming is the more dangerous direction: a gate a reader
  // believes in and CI does not run.
  fail("spec/process/definitions-of-done.md", `[phantom] the table lists \`${row.command}\` and \`pnpm check\` does not run it.`);
}

// ---------------------------------------------------------------------------
// 2. MUTATION — every Stryker configuration runs, and breaks where its row says.
// ---------------------------------------------------------------------------

/**
 * The two ways a mutation gate can shrink without the table above noticing.
 *
 * A seventh `stryker*.mjs` was added beside the others in CCR-QD-175 and wired
 * into `mutation` by hand; a configuration added and *not* wired in would exist
 * only as a file, with a table that never mentions it and so cannot drift from
 * it. And each row promises a score — "at or above 80%" — that only the
 * configuration's `thresholds.break` enforces: without one, Stryker reports and
 * exits 0, which is a report, not a gate (ADR-QD-025). Neither was checked by
 * anything until ADR-QD-098 (CCR-QD-184).
 *
 * A bare `stryker run` reads `stryker.config.mjs`, the file Stryker finds by
 * default at this root; the check fails below if that file is ever renamed.
 */
const STRYKER_RUN = /^stryker run(?: (\S+))?$/;
const strykerSteps = steps
  .map((step, index) => {
    const match = STRYKER_RUN.exec(step.command);
    return match === null ? undefined : { index, config: match[1] ?? "stryker.config.mjs" };
  })
  .filter((step) => step !== undefined);

const strykerConfigs = readdirSync(ROOT).filter((entry) => /^stryker.*\.mjs$/.test(entry));
for (const config of strykerConfigs) {
  if (!strykerSteps.some((step) => step.config === config)) {
    fail(
      "package.json",
      `[mutation] ${config} is a Stryker configuration and \`pnpm check\` never runs it. ` +
        "Add `stryker run " + config + "` to the `mutation` script and a row to the table, or delete the file.",
    );
  }
}

for (const { index, config } of strykerSteps) {
  if (!strykerConfigs.includes(config)) {
    fail("package.json", `[mutation] step ${index + 1} runs ${config}, which is not a file at the repository root.`);
    continue;
  }
  const options = (await import(pathToFileURL(join(ROOT, config)).href)).default;
  const threshold = options?.thresholds?.break;
  const promised = /at or above (\d+)%/.exec(rows[index]?.gate ?? "");
  if (typeof threshold !== "number") {
    fail(config, `[mutation] sets no numeric \`thresholds.break\`, so step ${index + 1} reports a score and cannot fail.`);
  } else if (promised === null) {
    fail("spec/process/definitions-of-done.md", `[mutation] step ${index + 1} runs Stryker and its row does not say the score it breaks at ("at or above N%").`);
  } else if (Number(promised[1]) !== threshold) {
    fail(config, `[mutation] breaks at ${threshold}, and step ${index + 1}'s row promises ${promised[1]}%.`);
  }
}

// ---------------------------------------------------------------------------
// 3. REFERENCES — a step named by number must also be named by command.
// ---------------------------------------------------------------------------

/**
 * What identifies a step in prose.
 *
 * Three ways a document refers to the same step, all derived rather than listed:
 * the script's basename (`check-api-surface.mjs`), the bare command word
 * (`oxlint`, `madge`, `tstyche`, `stryker`, `tsc`), and the `pnpm` alias that
 * produced it (`typecheck`, `spec:api`). Steps 1 and 2 are only ever called
 * `pnpm typecheck` in prose, which is why the alias has to count.
 */
const identifiers = steps.map((step) => {
  const tokens = new Set([step.alias]);
  for (const match of step.command.matchAll(/([\w.-]+\.mjs|[\w.-]+\.sh)/g)) {
    tokens.add(match[1].split("/").pop());
  }
  const bare = step.command.replace(/^(?:node|bash|npx) /, "").split(" ")[0];
  tokens.add(bare.split("/").pop());
  return tokens;
});

/**
 * `gate 9`, `merge gate 10`, `step 11 of \`pnpm check\``, `gate 1–2`,
 * `steps 17–20`, `gates 18 and 19`.
 *
 * The plural forms ("steps"/"gates") are not a cosmetic variant of the
 * singular ones — this codebase uses them for a genuinely different claim.
 * `step 11` asserts *this specific number is that specific command*; `steps
 * 17–20` (see `spec/process/definitions-of-done.md`'s own prose) asserts
 * *this whole family of numbers exists for one shared reason*, and the
 * paragraph making that claim routinely names only the family's anchor
 * (`` `mutation` ``, one representative `stryker.*.mjs`) rather than every
 * member. See the range-vs-single split below, where that distinction earns
 * its own code path rather than being flattened into one.
 */
const REFERENCE = /\b(?:merge )?(?:gates?|steps?) (\d+)(?:\s*[–-]\s*(\d+))?\b/gi;

/**
 * Lines that record what was true at a moment, not what is true.
 *
 * A CCR row and a Change History cell are the repository's memory. A gate that
 * forced them to be rewritten would destroy the evidence it exists to preserve.
 */
const HISTORICAL = /^\|\s*CCR-QD-\d+|^> \| Change History|^\|\s*Change History/;

const collectMarkdown = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...collectMarkdown(full));
    else if (full.endsWith(".md") || full.endsWith(".mjs")) out.push(full);
  }
  return out;
};

/**
 * `.github/workflows/*.yml` — the one place `check.yml` itself carries "gate N" /
 * "step N" prose (its own doc comments), which drifted just like everywhere else
 * (tickets 53/60/61): the CI workflow said "gate 22" and "Five suites" after the
 * table had moved on. `collectMarkdown` only walks `.md`/`.mjs` files, so this
 * directory needs its own, narrower collector rather than a `.yml` case added to
 * that one — workflows are not docs or scripts, and mixing them in would widen
 * what that helper means everywhere else it's called.
 */
const collectWorkflows = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry.endsWith(".yml") || entry.endsWith(".yaml")) out.push(join(dir, entry));
  }
  return out;
};

/**
 * This file is not scanned.
 *
 * Its doc comment quotes stale references as **examples** of the defect, and its
 * regex doc-comment lists the forms it matches. A gate reading its own explanation
 * of the bug would report the explanation as the bug.
 */
const SELF = join(ROOT, "scripts", "check-dod-table.mjs");

const scanned = [
  join(ROOT, "AGENTS.md"),
  join(ROOT, "README.md"),
  join(ROOT, "CONTRIBUTING.md"),
  ...collectMarkdown(join(ROOT, "spec")),
  ...collectMarkdown(join(ROOT, "scripts")),
  ...collectWorkflows(join(ROOT, ".github", "workflows")),
];

let references = 0;

for (const file of scanned) {
  if (file === SELF) continue;
  const rel = relative(ROOT, file);
  const lines = readFileSync(file, "utf8").split("\n");

  for (const [index, line] of lines.entries()) {
    if (HISTORICAL.test(line)) continue;
    // Prose here is hand-wrapped at about ninety columns (AGENTS.md §17), so the
    // command a sentence names routinely lands on the line above or below the
    // number. The paragraph is the unit a human reads; anything narrower would
    // fail on correct text.
    let start = index;
    while (start > 0 && lines[start - 1].trim() !== "") start -= 1;
    let end = index;
    while (end < lines.length - 1 && lines[end + 1].trim() !== "") end += 1;
    const paragraph = lines.slice(start, end + 1).join(" ");

    for (const match of line.matchAll(REFERENCE)) {
      const first = Number(match[1]);
      const last = match[2] === undefined ? first : Number(match[2]);
      const isRange = last > first;

      // Bounds are checked per number regardless of range vs. single — a
      // number past the end of `pnpm check` is wrong no matter how the
      // reference names it.
      const inBounds = [];
      for (let n = first; n <= last; n += 1) {
        if (identifiers[n - 1] === undefined) {
          fail(`${rel}:${index + 1}`, `[range] names gate ${n}, and \`pnpm check\` has ${steps.length} steps.\n    ${line.trim()}`);
          continue;
        }
        inBounds.push(n);
      }
      if (inBounds.length === 0) continue;
      references += inBounds.length;

      const namesNumber = (n) => [...identifiers[n - 1]].some((token) => paragraph.includes(token));
      const named = () => identifiers.findIndex((set) => [...set].some((token) => paragraph.includes(token)));

      if (isRange) {
        // A plural range is a claim about the family, not about every member
        // individually (see the `REFERENCE` doc comment) — one recognisable
        // member of the family named in the paragraph is enough.
        if (inBounds.some(namesNumber)) continue;
        const namedIndex = named();
        fail(
          `${rel}:${index + 1}`,
          namedIndex === -1
            ? `[unnamed] names gates ${first}–${last} without naming a command any of them means, so nothing can check it. Name a script or command in the range.\n    ${line.trim()}`
            : `[stale] names gates ${first}–${last}, and the command in this paragraph is step ${namedIndex + 1}.\n    ${line.trim()}`,
        );
        continue;
      }

      const n = first;
      if (namesNumber(n)) continue;
      const namedIndex = named();
      fail(
        `${rel}:${index + 1}`,
        namedIndex === -1
          ? `[unnamed] names gate ${n} without naming the command it means, so nothing can check it. Name the script or the command.\n    ${line.trim()}`
          : `[stale] names gate ${n}, and the command in this paragraph is step ${namedIndex + 1}.\n    ${line.trim()}`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 4. COUNT — the one hard total in the repository.
// ---------------------------------------------------------------------------

const WORDS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen", "twenty", "twenty-one", "twenty-two",
  "twenty-three", "twenty-four", "twenty-five", "twenty-six", "twenty-seven", "twenty-eight",
  "twenty-nine", "thirty", "thirty-one", "thirty-two",
];

const total = readFileSync(README, "utf8").match(/all ([\w-]+) gates, in order/);
if (total === null) {
  fail("README.md", `[count] the "all N gates, in order" line is gone. It is the only total in the repository; keep it or this check is dead.`);
} else if (total[1] !== WORDS[steps.length]) {
  fail("README.md", `[count] says "all ${total[1]} gates" and \`pnpm check\` runs ${steps.length}.`);
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

if (failures.length > 0) {
  for (const line of failures) console.error(line);
  console.error(
    `\n${failures.length} merge-gate drift(s). ` +
      `\`pnpm check\` and spec/process/definitions-of-done.md are one thing described twice.`,
  );
  process.exit(1);
}

console.log(`dod-table: ${steps.length} step(s) match pnpm check, ${references} reference(s) resolve`);
