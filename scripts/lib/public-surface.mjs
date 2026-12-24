/**
 * Reads every public package's root export surface from source.
 *
 * One reader of that surface, shared by `check-api-surface.mjs` (which compares it to
 * `spec/overview.md`) and the website's landing name check. It reads source text, not
 * built declarations: `scripts/lib/surface-scan.mjs` asks a TypeScript server about
 * `.d.ts` files, which is a different question, so it is not reused here and there is
 * no second list of what a package exports.
 *
 * **Known limitation: no signature check.** The `DECLARATION` and `REEXPORT_*` regexes
 * below only ever capture a name, never a type, so a function kept under the same name
 * but given a new required parameter passes. Closing that gap needs the TypeScript
 * compiler API, which this reader deliberately does not depend on, to stay fast.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { binNamesOf, isBinOnly } from "./bin-only.mjs";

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

/**
 * Every workspace package, public or not.
 *
 * Driven by `packages/*&#47;package.json` rather than a glob over `**\/*.ts`, because
 * `.stryker-tmp/` holds full copies of every workspace package's `src`/`test`/`lib`
 * directories between mutation runs (CCR-QD-119) and a glob would count them twice.
 */
export const workspacePackages = (root) =>
  readdirSync(join(root, "packages"))
    .map((dir) => {
      const manifest = join(root, "packages", dir, "package.json");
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
const exportsOf = (root, file, onUnsupported) => {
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
      onUnsupported(
        `${relative(root, file)}:${index + 1}`,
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
 */
const entryPointsOf = (root, { dir, binOnly }) => {
  // A bin-only package publishes a command tree, which check-api-surface's COMMANDS check reads instead (D-07).
  if (binOnly) return [];
  const packageDir = join(root, "packages", dir);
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
 * The export set of one package, across all of its entry points, as name to the
 * root-relative module that declares it.
 *
 * An export form the parser cannot read goes to `onUnsupported(where, message)` and
 * is skipped, so the caller decides how a refusal is reported.
 *
 * Handles both shapes. `@qadi/core` and friends have a barrel of `export * from`
 * lines; `@qadi/promise`'s index *is* the implementation, so a resolver that assumed a
 * barrel would report zero exports for it and pass.
 */
export const surfaceOf = (root, pkg, onUnsupported) => {
  const names = new Map();

  for (const index of entryPointsOf(root, pkg)) {
    const barrel = readFileSync(index, "utf8")
      .split("\n")
      .map((line) => BARREL.exec(line)?.[1])
      .filter((specifier) => specifier !== undefined);

    const from = dirname(index);
    const modules = barrel.length > 0 ? barrel.map((f) => join(from, f)) : [index];
    for (const file of modules) {
      for (const name of exportsOf(root, file, onUnsupported)) names.set(name, relative(root, file));
    }
  }
  return names;
};
