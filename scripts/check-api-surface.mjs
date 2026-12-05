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
 * Four checks:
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
 *                 table in `spec/overview.md`, with a reason (ADR-QD-099).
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
 * `DECLARATION`/`REEXPORT_*` regexes in `scripts/lib/public-surface.mjs` only ever
 * capture a name, never a type.
 * Closing that gap for real needs the TypeScript compiler API (a `ts.Program` per
 * public package, comparing each export's resolved type against a committed
 * snapshot) rather than the regex-over-source-text approach this file uses
 * everywhere else — deliberately, so this gate has no compiler dependency and stays
 * fast. That is a real, open gap in what "the export surface didn't drift" means
 * here, not an oversight this comment is papering over; a reviewer relying on this
 * gate to catch a signature change should not.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { surfaceOf, workspacePackages } from "./lib/public-surface.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const OVERVIEW = join(ROOT, "spec", "overview.md");

const failures = [];
const fail = (where, message) => failures.push(`${where}  ${message}`);

const packages = workspacePackages(ROOT);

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
  for (const [name, module] of surfaceOf(ROOT, pkg, fail)) {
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

const everyExport = new Set(publicPackages.flatMap((p) => [...surfaceOf(ROOT, p, fail).keys()]));

for (const [index, line] of apiSection.split("\n").entries()) {
  if (!line.startsWith("|") || line.includes("| ---")) continue;
  const cell = line.split("|")[1] ?? "";
  if (cell.trim() === "Export") continue;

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

for (const specifier of declaredEntryPoints) {
  if (!manifestKeys.has(specifier)) {
    fail(
      "spec/overview.md",
      `[entry] "Entry points" lists ${specifier}, which no package.json exports.`,
    );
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
