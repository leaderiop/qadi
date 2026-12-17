#!/usr/bin/env node
/**
 * Fails when the API surface `spec/overview.md` documents and the one the packages
 * actually export disagree.
 *
 * This exists because that document has drifted twice. CCR-QD-025 found it still
 * describing the library as it stood before any of the seven enablers shipped;
 * CCR-QD-034 found ten more exports and a whole package missing six commits later.
 * Nothing connected an export to its documentation, so the connection survived only
 * as long as someone remembered it.
 *
 * Five checks:
 *
 *   1. MISSING  — every export of every public package appears, as a backticked
 *                 token, somewhere between `## Public API surface` and
 *                 `## Worked example` — the same window `STALE` reads, not the
 *                 document as a whole.
 *   2. STALE    — every backticked name in the Export column of the API tables is a
 *                 real export.
 *   3. PACKAGES — every workspace package appears in the Packages table.
 *   4. ENTRY    — a package's `exports` map is a closed list: no key contains `*`,
 *                 and every key other than `.` is a row of the "Entry points"
 *                 table in `spec/overview.md`, with a reason (ADR-QD-099). A bin-only
 *                 package (D-07) has a row for each of its bins instead, written
 *                 `<package> bin <name>`.
 *   5. COMMANDS — a bin-only package's built command tree (`lib/src/Program.js`'s
 *                 `<bin>Command`, walked through `subcommands`) and the Commands
 *                 table under its package's section of `spec/overview.md` name exactly
 *                 the same commands with exactly the same descriptions, in both
 *                 directions (`[commands]`; `[commands-build]` when the build is missing).
 *
 * To leave an export out of the main tables, name it in the "Not listed above" table
 * *inside the document* with a reason. The rule is no **silent** omission, not no
 * omission — and the declaration lives in the document being checked rather than in
 * this file, where a reviewer would never look for it.
 *
 * **MISSING used to scan the whole document.** A name backticked once in `##
 * Mission`, `## Design philosophy` or a change-history entry satisfied it without
 * ever earning a table row or a "Not listed above" reason — technically "named
 * somewhere" but not the complete-surface property a reader assumes the API tables
 * give them. Both checks now read the same `apiSection` slice STALE already scoped
 * to (2026-09-19 audit, corroborated by armin-ronacher/grace-hopper/maxwell-brown/
 * orta-therox/paul-chiusano/ryan-cavanaugh/sindre-sorhus/werner-vogels — AR-04,
 * GH-05, MB-03, OT-03, PC-04, RC-05, SS-05, WV-03): a prose mention anywhere else no
 * longer counts, in either direction.
 *
 * **Known limitation: no signature check.** All three checks above are presence
 * checks — a name matches or it does not. Nothing here compares *what* an export
 * is: its arity, parameter types, or return type. A function kept under the same
 * name but given a new required parameter, a removed one, or a changed parameter
 * type passes this gate silently as long as the identifier survives, because the
 * `DECLARATION`/`REEXPORT_*` regexes below only ever capture a name, never a type.
 * Closing that gap for real needs the TypeScript compiler API (a `ts.Program` per
 * public package, comparing each export's resolved type against a committed
 * snapshot) rather than the regex-over-source-text approach this file uses
 * everywhere else — deliberately, so this gate has no compiler dependency and stays
 * fast. That is a real, open gap in what "the export surface didn't drift" means
 * here, not an oversight this comment is papering over; a reviewer relying on this
 * gate to catch a signature change should not.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { binNamesOf, commandsTableOf, isBinOnly, toolsTableOf } from "./lib/bin-only.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const OVERVIEW = join(ROOT, "spec", "overview.md");

/**
 * Declaration forms this parser understands.
 */
const DECLARATION = /^export (?:const|class|interface|type|function) ([A-Za-z_$][\w$]*)/;

/** A re-export line in a barrel. Specifiers carry their extension: `./Foo.tsx`. */
const BARREL = /^export \* from "\.\/([^"]+)"/;

/**
 * A named export list: `export type { A, B } from "./C.ts"` re-exports from another
 * module, and `export type { A };` (see `REEXPORT_LOCAL`) lists local names.
 *
 * Understood rather than rejected, because the names are on the line whether or not
 * a `from` clause follows them: no module resolution is needed to know what this
 * adds to the surface. The `from` form appears where a barrel names a part-public
 * module's exports one group per module (the `@qadi/react` barrel, whose type group
 * from `HydrationEvent.ts` names the hydration vocabulary).
 */
const REEXPORT_FROM = /^export (?:type )?\{([^}]*)\} from "/;

/**
 * A local export list: `export { foo };` or `export type { Foo };`, no `from` clause.
 *
 * A local list can publish a name that carries no `export` keyword of its own
 * (`class Foo {}` then `export type { Foo };`), which `DECLARATION` never sees: that
 * is exactly why the list is read for its names and not skipped.
 */
const REEXPORT_LOCAL = /^export (?:type )?\{([^}]*)\}\s*;?\s*$/;

/**
 * The opening line of such a list that is wrapped over several lines: `export {`
 * or `export type { A,` with no closing brace yet.
 *
 * `@qadi/devtools`' barrels name every export per module (ARCH-40), and a long
 * list wraps at the codebase's hand-wrap width. `logicalLines` joins the wrapped
 * list back into the one line `REEXPORT_FROM` or `REEXPORT_LOCAL` reads, so the
 * form is understood and not merely tolerated: a list that never closes still
 * reaches `UNSUPPORTED`.
 */
const REEXPORT_OPEN = /^export (?:type )?\{[^}]*$/;

/** One clause of such a list. A rename publishes the name after `as`. */
const REEXPORT_NAME = /^(?:type\s+)?[A-Za-z_$][\w$]*(?:\s+as\s+([A-Za-z_$][\w$]*))?$/;

/**
 * Forms that would make this parser under-report. Encountering one is a hard error
 * rather than a silent miss: a parser that quietly skips an export makes the gate
 * weaker while still printing success, which is the failure mode the gate exists to
 * prevent.
 *
 * `export {` and `export type {` are listed, and `REEXPORT_FROM` and `REEXPORT_LOCAL`
 * are tried first — so only a list this parser cannot decompose reaches here.
 *
 * `async function`, `enum`, `abstract class`, `let`, `var`, `import` and `declare`
 * are also listed. None of them matched `DECLARATION` (which only understands
 * `const|class|interface|type|function`) or any other pattern above, so before this
 * line was added they matched nothing at all and were silently dropped from the
 * surface — the exact failure this comment says is not supposed to be possible.
 * Zero instances exist under `packages/*&#47;src` today (grepped, 2026-09-19 audit,
 * ryan-cavanaugh RC-02), so this closes a latent gap rather than fixing a live one.
 */
const UNSUPPORTED =
  /^export (?:\{|type \{|default\b|\* as\b|async function\b|enum\b|abstract class\b|let\b|var\b|import\b|declare\b)/;

const failures = [];
const fail = (where, message) => failures.push(`${where}  ${message}`);

/**
 * Every workspace package, public or not.
 *
 * Driven by `packages/*&#47;package.json` rather than a glob over `**\/*.ts`, because
 * `.stryker-tmp/` holds full copies of every workspace package's `src`/`test`/`lib`
 * directories between mutation runs (CCR-QD-119) and a glob would count them twice.
 */
const packages = readdirSync(join(ROOT, "packages"))
  .map((dir) => {
    const manifest = join(ROOT, "packages", dir, "package.json");
    if (!existsSync(manifest)) return undefined;
    const parsed = JSON.parse(readFileSync(manifest, "utf8"));
    return { dir, name: parsed.name, isPrivate: parsed.private === true, binOnly: isBinOnly(parsed), bins: binNamesOf(parsed) };
  })
  .filter((p) => p !== undefined);

/**
 * The source's lines, with a wrapped named re-export list joined into one line.
 *
 * Yields `[index, line]` where `index` is the first physical line of the
 * statement, so a failure still points at the line a reader would look at.
 */
function* logicalLines(source) {
  const lines = source.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index];
    if (REEXPORT_OPEN.test(line)) {
      let end = index;
      while (end + 1 < lines.length && !lines[end].includes("}")) {
        end += 1;
      }
      // Only a list that closes is joined; otherwise the opener alone reaches
      // `UNSUPPORTED`, as before.
      if (lines[end].includes("}") && end > index) {
        line = lines
          .slice(index, end + 1)
          .map((one) => one.trim())
          .join(" ");
        yield [index, line];
        index = end;
        continue;
      }
    }
    yield [index, line];
  }
}

/** Reads a module and returns the names it exports. */
const exportsOf = (file) => {
  // `readFileSync` rather than a shell tool on purpose. `RelationshipResolver.ts`
  // used to contain literal NUL bytes as `relationshipResolverFromEdges`'s key
  // separator (CCR-QD-034), which made `grep` treat it as binary and emit nothing
  // at all — a grep-driven version of this check would have lost that module's
  // exports and still reported success. The NUL bytes are gone (the collision the
  // separator was defending against is now closed structurally, via `Data.Class` +
  // `HashSet`, not by choice of delimiter), but `readFileSync` stays: nothing about
  // this checker should depend on what any other file's bytes happen to be.
  const source = readFileSync(file, "utf8");
  const names = new Set();

  for (const [index, line] of logicalLines(source)) {
    const reexport = REEXPORT_FROM.exec(line) ?? REEXPORT_LOCAL.exec(line);
    if (reexport) {
      const clauses = reexport[1]
        .split(",")
        .map((clause) => clause.trim())
        .filter((clause) => clause !== "");
      // A clause this regex cannot decompose falls through to UNSUPPORTED
      // below rather than being dropped — under-reporting is the one outcome
      // this parser must not have.
      const parsed = clauses.map((clause) => REEXPORT_NAME.exec(clause));
      if (parsed.every((m) => m !== null)) {
        for (const [i, m] of parsed.entries()) {
          names.add(m[1] ?? clauses[i].replace(/^type\s+/, ""));
        }
        continue;
      }
    }
    if (UNSUPPORTED.test(line)) {
      fail(
        `${relative(ROOT, file)}:${index + 1}`,
        `[unsupported] this checker only understands declaration-form exports; ` +
          `teach it this form rather than letting it under-report: ${line.trim()}`,
      );
      continue;
    }
    const match = DECLARATION.exec(line);
    if (match) names.add(match[1]);
  }
  return names;
};

/**
 * Every source file a package publishes as an entry point.
 *
 * Read off the `exports` map's `bun` condition, which is the one that points at
 * source rather than at `lib/`. Assuming `src/index.ts` was the only entry point
 * held for four packages and stopped holding at `@qadi/devtools`, which ships a
 * headless model at `.` and a React dock at `./react`; the dock's exports would
 * have been invisible to this checker and could have drifted indefinitely — the
 * silent omission §15 exists to forbid.
 *
 * A wildcard subpath is not an entry point this checker can read, and it is
 * refused by the ENTRY check below, so it contributes nothing here. It used to
 * be expanded to every `src/*.ts` module (CCR-QD-102, after a wildcard made
 * eleven exports invisible to this checker); ADR-QD-099 removed the wildcards,
 * so there is nothing left to expand.
 *
 * A bin-only package has no entry point here at all: it publishes a command tree, which the
 * COMMANDS check reads instead (D-07).
 */
const entryPointsOf = ({ dir, binOnly }) => {
  if (binOnly) return [];
  const packageDir = join(ROOT, "packages", dir);
  const src = join(packageDir, "src");
  const { exports: map } = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));

  const entries = new Set();
  for (const target of collectSourceTargets(map ?? {})) {
    const file = join(packageDir, target);
    if (existsSync(file)) entries.add(file);
  }
  // Every package has one whether or not its manifest spells it out.
  entries.add(join(src, "index.ts"));
  return [...entries];
};

/** The `bun` condition of every non-wildcard subpath in an `exports` map. */
const collectSourceTargets = (map) =>
  Object.entries(map).flatMap(([subpath, condition]) => {
    if (condition === null || typeof condition !== "object") return [];
    if (typeof condition.bun !== "string" || subpath.includes("*")) return [];
    return [condition.bun];
  });

/**
 * The export set of one package, across all of its entry points.
 *
 * Handles both shapes. `@qadi/core` and friends have a barrel of `export * from`
 * lines; `@qadi/promise`'s index *is* the implementation, so a resolver that assumed a
 * barrel would report zero exports for it and pass.
 */
const surfaceOf = (pkg) => {
  const names = new Map();

  for (const index of entryPointsOf(pkg)) {
    const barrel = readFileSync(index, "utf8")
      .split("\n")
      .map((line) => BARREL.exec(line)?.[1])
      .filter((specifier) => specifier !== undefined);

    const from = dirname(index);
    const modules = barrel.length > 0 ? barrel.map((f) => join(from, f)) : [index];
    for (const file of modules) {
      for (const name of exportsOf(file)) names.set(name, relative(ROOT, file));
    }
  }
  return names;
};

const overview = readFileSync(OVERVIEW, "utf8");

/**
 * Rows of every table from `## Public API surface` through the end of
 * `## Not listed above`, first column only.
 *
 * Used to stop at the first `## ` after `## Public API surface` itself, which
 * is `## The other packages` — eight of the document's nine per-package
 * tables, plus `## Not listed above`, went unchecked: an export removed from
 * `@qadi/react`, `@qadi/devtools` or any other listed-but-not-core package
 * could leave a stale row here with no gate failure (CCR-QD-102). This still
 * stops before `## Worked example`, which is prose describing a scenario, not
 * a claim about what exists.
 *
 * Also the window MISSING now scans, not just STALE — see that check's comment.
 */
const apiSection = overview.split("\n## Public API surface")[1]?.split("\n## Worked example")[0] ?? "";

/**
 * Every backticked token in `apiSection`, comma-split.
 *
 * Fenced code is stripped first: a name appearing only inside the worked example is
 * demonstrated, not documented, and the API tables are where a reader looks. Scanning
 * `apiSection` rather than the whole `overview` document is deliberate, not merely
 * convenient — see MISSING's comment below.
 *
 * Backticked rather than bare, and that is load-bearing. `join`, `meet`, `check`,
 * `filter`, `assert`, `size`, `not`, `action`, `resource` and `subject` are ordinary
 * English words in this document's prose, and `AuthSubject`, `Matcher` and `Role`
 * appear as *filenames* (`Matcher.ts`). A bare-word search passes by accident on four
 * of the exports most likely to drift.
 */
const documented = new Set(
  [...apiSection.replace(/```[\s\S]*?```/g, "").matchAll(/`([^`\n]+)`/g)]
    .flatMap((m) => m[1].split(","))
    .map((token) => token.trim())
    .filter((token) => /^[A-Za-z_$][\w$]*$/.test(token)),
);

// --- 1. Missing -------------------------------------------------------------
//
// Reads `documented`, which is now scoped to the same `apiSection` window STALE
// reads below — a name mentioned only in `## Mission`, `## Design philosophy`,
// `## Packages`, or a `## Worked example` code fence no longer satisfies this
// check, only a row in an API table or in "Not listed above" does.

let total = 0;
const publicPackages = packages.filter((p) => !p.isPrivate);

for (const pkg of publicPackages) {
  for (const [name, module] of surfaceOf(pkg)) {
    total += 1;
    if (!documented.has(name)) {
      fail(
        `${module}`,
        `[missing] \`${name}\` is exported by ${pkg.name} and is not named in ` +
          `spec/overview.md's Public API surface section. Add it to a table, or to ` +
          `"Not listed above" with a reason.`,
      );
    }
  }
}

// --- 2. Stale ---------------------------------------------------------------

const everyExport = new Set(publicPackages.flatMap((p) => [...surfaceOf(p).keys()]));

// A Commands table names commands and a Tools table names tools, not exports: their rows are read by COMMANDS and TOOLS below.
let inCommandsTable = false;
for (const [index, line] of apiSection.split("\n").entries()) {
  if (!line.startsWith("|")) {
    inCommandsTable = false;
    continue;
  }
  if (line.includes("| ---")) continue;
  const cell = line.split("|")[1] ?? "";
  if (cell.trim() === "Command" || cell.trim() === "Tool") inCommandsTable = true;
  if (inCommandsTable || cell.trim() === "Export") continue;

  for (const [, name] of cell.matchAll(/`([^`]+)`/g)) {
    for (const token of name.split(",").map((t) => t.trim())) {
      if (!/^[A-Za-z_$][\w$]*$/.test(token)) continue;
      if (!everyExport.has(token)) {
        fail(
          `spec/overview.md`,
          `[stale] \`${token}\` is listed in the API surface and is exported by ` +
            `nothing. Renamed or removed? (near table row ${index + 1} of the section)`,
        );
      }
    }
  }
}

// --- 3. Packages ------------------------------------------------------------

const packageTable = overview.split("\n## Packages")[1]?.split("\n## ")[0] ?? "";
for (const pkg of packages) {
  if (!packageTable.includes(`\`${pkg.name}\``)) {
    fail("spec/overview.md", `[package] ${pkg.name} is missing from the Packages table.`);
  }
}

// --- 4. Entry points --------------------------------------------------------
//
// A package's `exports` map is a closed list (ADR-QD-099). `./*` made every
// module a barrel deliberately omits (AGENTS.md §9) importable, while the
// repository called subpath changes both "Breaking" (CHANGELOGs) and "free to
// change" (overview). The only way to add an entry point now is a row in the
// "Entry points" table, which carries the reason.

const entryTable = overview.split("\n## Entry points")[1]?.split("\n## ")[0] ?? "";
const declaredEntryPoints = new Set(
  entryTable
    .split("\n")
    .filter((line) => line.startsWith("|") && !line.includes("| ---"))
    .map((line) => /^\|\s*`([^`]+)`/.exec(line)?.[1])
    .filter((entry) => entry !== undefined),
);
const manifestKeys = new Set();

for (const pkg of publicPackages) {
  const { exports: map } = JSON.parse(
    readFileSync(join(ROOT, "packages", pkg.dir, "package.json"), "utf8"),
  );
  for (const key of Object.keys(map ?? {})) {
    if (key === ".") continue;
    // A bin-only package's `exports` map is its manifest alone: metadata, not an entry point.
    if (pkg.binOnly && key === "./package.json") continue;
    const specifier = `${pkg.name}${key.slice(1)}`;
    manifestKeys.add(specifier);
    if (key.includes("*")) {
      fail(
        `packages/${pkg.dir}/package.json`,
        `[entry] exports declares the wildcard "${key}". An entry point list is closed: ` +
          `remove it, and name any real subpath in "Entry points" in spec/overview.md.`,
      );
    } else if (!declaredEntryPoints.has(specifier)) {
      fail(
        `packages/${pkg.dir}/package.json`,
        `[entry] exports declares "${key}" (${specifier}), which is not a row of "Entry points" ` +
          `in spec/overview.md. Add the row, with a reason, or remove the subpath.`,
      );
    }
  }
}

// A bin-only package's entry points are its bins, one row each. Only the bins are checked here: a subpath the loop above
// already refused is not refused again under a bin's words (IN-B-01).
const binKeys = new Set();
for (const pkg of publicPackages.filter((p) => p.binOnly)) {
  for (const bin of pkg.bins) binKeys.add(`${pkg.name} bin ${bin}`);
}
for (const specifier of binKeys) {
  manifestKeys.add(specifier);
  if (!declaredEntryPoints.has(specifier)) {
    fail(
      "spec/overview.md",
      `[entry] ${specifier} is a bin of a bin-only package and not a row of "Entry points". ` +
        `Add the row, with a reason, or remove the bin.`,
    );
  }
}

for (const specifier of declaredEntryPoints) {
  if (!manifestKeys.has(specifier)) {
    fail(
      "spec/overview.md",
      `[entry] "Entry points" lists ${specifier}, which no package.json exports.`,
    );
  }
}

// --- 5. Commands ------------------------------------------------------------
//
// A bin-only package's surface is its command tree. The built `Program.js` is the one
// the bin runs, so walking it reads what a user gets from `--help`, and the table in
// the package's section of the overview is what the document claims. Either side
// gaining or losing a command, or a description, is a failure (T-127-57).

/** Every command of a tree as `{ path, description }`, depth first: `qadi`, then `qadi tail`, and so on. */
const commandsOf = (command, prefix = []) => {
  const path = [...prefix, command.name];
  const own = { path: path.join(" "), description: command.description };
  const children = (command.subcommands ?? []).flatMap(({ commands }) => commands.flatMap((child) => commandsOf(child, path)));
  return [own, ...children];
};

/** The messages for every command the tree and the table do not agree on, both directions. */
const commandDrift = (tree, rows) => {
  const messages = [];
  const documentedRows = new Map(rows.map((row) => [row.path, row.description]));
  const built = new Map(tree.map((row) => [row.path, row.description]));
  for (const [path, description] of built) {
    if (!documentedRows.has(path)) messages.push(`\`${path}\` is a command of the built tree and not a row of the Commands table`);
    else if (documentedRows.get(path) !== description) {
      messages.push(`\`${path}\` is described as "${description}" by the built tree and as "${documentedRows.get(path)}" by the Commands table`);
    }
  }
  for (const path of documentedRows.keys()) {
    if (!built.has(path)) messages.push(`\`${path}\` is a row of the Commands table and no command of the built tree`);
  }
  return messages;
};

// The reading plants its own violations every run: a table that reads correctly proves nothing if the comparison cannot fail.
{
  const tree = [{ path: "x", description: "Root." }, { path: "x sub", description: "Sub." }];
  const rows = [{ path: "x", description: "Root." }, { path: "x sub", description: "Sub." }];
  const planted = [
    ["an agreeing pair", rows, 0],
    ["a row the tree lacks", [...rows, { path: "x planted", description: "P." }], 1],
    ["a command the table lacks", rows.slice(0, 1), 1],
    ["a description that differs", [rows[0], { path: "x sub", description: "Other." }], 1],
  ];
  for (const [label, table, expected] of planted) {
    const got = commandDrift(tree, table).length;
    if (got !== expected) fail("scripts/check-api-surface.mjs", `[commands-self-check] ${label} produced ${got} message(s), planted ${expected}`);
  }
}

for (const pkg of publicPackages.filter((p) => p.binOnly)) {
  const where = `packages/${pkg.dir}`;
  const built = join(ROOT, where, "lib", "src", "Program.js");
  if (!existsSync(built)) {
    fail(where, `[commands-build] ${relative(ROOT, built)} is missing, so ${pkg.name}'s commands cannot be read. Run pnpm build.`);
    continue;
  }
  const exported = `${pkg.bins[0]}Command`;
  const root = (await import(pathToFileURL(built).href))[exported];
  if (root === undefined) {
    fail(where, `[commands-build] ${relative(ROOT, built)} exports no \`${exported}\`, the root of ${pkg.name}'s command tree.`);
    continue;
  }
  const rows = commandsTableOf(overview, pkg.name);
  if (rows === undefined) {
    fail("spec/overview.md", `[commands] there is no "### \`${pkg.name}\`" section holding ${pkg.name}'s Commands table.`);
    continue;
  }
  for (const message of commandDrift(commandsOf(root), rows)) fail("spec/overview.md", `[commands] ${message}.`);
}

// --- Tools -------------------------------------------------------------------
//
// A bin-only package that serves MCP tools lists them in a Tools table beside its Commands table, `| Tool | Description | Mode |`.
// Each mode's rows are read against the built toolkit that registers them, both directions, name and description: the
// `read-only` rows against `ReadToolkit` (`mcp/Toolkits.js`) and the `dev-writes` rows against `DraftToolkit` (`mcp/Drafts.js`).
// A tool no row lists, a row no tool backs and a description that differs are failures (T-127-86, T-127-101).

/** The messages for every `mode` tool the toolkit and the table do not agree on, both directions. */
const toolDrift = (toolkit, rows, mode, toolkitName) => {
  const messages = [];
  const documented = new Map(rows.filter((row) => row.mode === mode).map((row) => [row.name, row.description]));
  for (const [name, description] of toolkit) {
    if (!documented.has(name)) messages.push(`\`${name}\` is a tool of the built ${toolkitName} and not a ${mode} row of the Tools table`);
    else if (documented.get(name) !== description) {
      messages.push(`\`${name}\` is described as "${description}" by the built ${toolkitName} and as "${documented.get(name)}" by the Tools table`);
    }
  }
  for (const name of documented.keys()) {
    if (!toolkit.has(name)) messages.push(`\`${name}\` is a ${mode} row of the Tools table and no tool of the built ${toolkitName}`);
  }
  return messages;
};

/**
 * Whether a bin-only package's tools are read, decided from the document and the build together: `"skip"` when it builds
 * no toolkit and documents no tool, `"read"` when it does both, and otherwise the one message that refuses the disagreement,
 * so a moved or renamed `Toolkits.js` cannot silence the check while the Tools table still has rows (WR-B-04).
 */
const toolsPresence = (packageName, built, rows) =>
  !built && rows === 0
    ? "skip"
    : !built
      ? `[tools-build] ${packageName}'s Tools table has ${rows} row(s) and lib/src/mcp/Toolkits.js is missing: build the package, or remove the rows`
      : rows === 0
        ? `[tools] ${packageName} serves tools and its section holds no Tools table.`
        : "read";

{
  const planted = [
    ["no toolkit and no rows", false, 0, "skip"],
    ["rows and no built toolkit", false, 2, "[tools-build]"],
    ["a built toolkit and no rows", true, 0, "[tools]"],
    ["a built toolkit and rows", true, 2, "read"],
  ];
  for (const [label, built, rows, expected] of planted) {
    const got = toolsPresence("@planted/cli", built, rows);
    if (!got.startsWith(expected)) fail("scripts/check-api-surface.mjs", `[tools-self-check] ${label} read as "${got}", planted ${expected}`);
  }
}

{
  const toolkit = new Map([["a", "A."], ["b", "B."]]);
  const row = (name, description, mode = "read-only") => ({ name, description, mode });
  const rows = [row("a", "A."), row("b", "B.")];
  const planted = [
    ["an agreeing pair", rows, "read-only", 0],
    ["a row the toolkit lacks", [...rows, row("planted", "P.")], "read-only", 1],
    ["a tool the table lacks", rows.slice(0, 1), "read-only", 1],
    ["a description that differs", [rows[0], row("b", "Other.")], "read-only", 1],
    ["a row of another mode", [...rows, row("planted", "P.", "dev-writes")], "read-only", 0],
    ["a dev-writes row the toolkit lacks", [...rows.map((r) => row(r.name, r.description, "dev-writes")), row("planted", "P.", "dev-writes")], "dev-writes", 1],
    ["a dev-writes tool filed as read-only", rows, "dev-writes", 2],
  ];
  for (const [label, table, mode, expected] of planted) {
    const got = toolDrift(toolkit, table, mode, "toolkit").length;
    if (got !== expected) fail("scripts/check-api-surface.mjs", `[tools-self-check] ${label} produced ${got} message(s), planted ${expected}`);
  }
}

/** Each toolkit the table's modes are read against: the built module, the export, its name in a message and the row mode. */
const TOOLKITS = [
  { module: "Toolkits.js", exported: "ReadToolkit", name: "read toolkit", mode: "read-only" },
  { module: "Drafts.js", exported: "DraftToolkit", name: "draft toolkit", mode: "dev-writes" },
];

for (const pkg of publicPackages.filter((p) => p.binOnly)) {
  const where = `packages/${pkg.dir}`;
  const rows = toolsTableOf(overview, pkg.name) ?? [];
  const presence = toolsPresence(pkg.name, existsSync(join(ROOT, where, "lib", "src", "mcp", "Toolkits.js")), rows.length);
  if (presence === "skip") continue;
  if (presence !== "read") {
    fail(presence.startsWith("[tools-build]") ? where : "spec/overview.md", presence);
    continue;
  }
  for (const { module, exported, name, mode } of TOOLKITS) {
    const built = join(ROOT, where, "lib", "src", "mcp", module);
    const toolkit = existsSync(built) ? (await import(pathToFileURL(built).href))[exported] : undefined;
    if (toolkit === undefined) {
      fail(where, `[tools-build] ${relative(ROOT, built)} exports no \`${exported}\`, the tools ${pkg.name} serves ${mode}.`);
      continue;
    }
    const tools = new Map(Object.entries(toolkit.tools).map(([toolName, tool]) => [toolName, tool.description]));
    for (const message of toolDrift(tools, rows, mode, name)) fail("spec/overview.md", `[tools] ${message}.`);
  }
}

// --- Report -----------------------------------------------------------------

if (failures.length > 0) {
  for (const line of failures) console.error(line);
  console.error(
    `\n${failures.length} API-surface drift(s). ` +
      `spec/overview.md must name every export of every public package.`,
  );
  process.exit(1);
}

console.log(
  `api-surface: ${total} export(s) documented across ${publicPackages.length} package(s)`,
);
