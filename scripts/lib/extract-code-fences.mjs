/**
 * Extracts ```typescript and ```tsx blocks from a Markdown/MDX source string,
 * ignoring ```ts fragments (an explicit opt-out for illustrative snippets),
 * and compiles the extracted blocks against the module resolution the caller
 * names: the workspace sources (`PACKAGE_PATHS`, the default) for spec/, the
 * packed tarballs of this commit (`paths: {}` from a scratch directory inside
 * the pack sandbox) for the website.
 *
 * Shared by scripts/check-doc-examples.mjs (spec/) and
 * scripts/check-website-doc-examples.mjs (apps/website's docs content) so the
 * fence convention AGENTS.md §12 sets — and the scratch-tsconfig/compile/report
 * mechanics around it — are identical in both places rather than two
 * independently-maintained (and driftable) copies.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const COMPILED_EXTENSIONS = { typescript: "ts", tsx: "tsx" };

// The same bound pack-sandbox.mjs puts on each of its children.
const COMPILE_TIMEOUT_MS = 600_000;

/**
 * The compiled fences in a Markdown source: each one's extension, its text, and
 * the 1-based line of the source its first line sits on (so a checker reading
 * the text can report `file:line`).
 */
export const extractCodeFences = (source) => {
  const blocks = [];
  const lines = source.split("\n");
  let current = null;

  for (const [index, line] of lines.entries()) {
    const fence = /^[ \t]*```(\w*)/.exec(line);
    if (fence !== null) {
      if (current === null) {
        const ext = COMPILED_EXTENSIONS[fence[1]];
        current = ext === undefined ? undefined : { ext, lines: [], startLine: index + 2 };
      } else {
        if (current !== undefined) {
          blocks.push({
            ext: current.ext,
            source: current.lines.join("\n"),
            startLine: current.startLine,
          });
        }
        current = null;
      }
      continue;
    }
    if (current !== undefined && current !== null) current.lines.push(line);
  }
  return blocks;
};

/**
 * Every fence of a Markdown/MDX source, whatever its language: `{ lang, meta, source, startLine }`, `meta` being the
 * info string after the language (`title="quickstart.mts" quickstart="effect"`), `startLine` as in `extractCodeFences`.
 *
 * `extractCodeFences` stays the compiled-fence view step 9 shares; this one reads the fences a checker pairs by their
 * meta (the quickstart's program, run and output). An unterminated fence is dropped, as there.
 */
export const extractFences = (source) => {
  const blocks = [];
  let current = null;
  for (const [index, line] of source.split("\n").entries()) {
    const fence = /^[ \t]*```(\w*)(.*)$/.exec(line);
    if (fence !== null) {
      if (current === null) {
        current = { lang: fence[1], meta: fence[2].trim(), lines: [], startLine: index + 2 };
      } else {
        blocks.push({ lang: current.lang, meta: current.meta, source: current.lines.join("\n"), startLine: current.startLine });
        current = null;
      }
      continue;
    }
    if (current !== null) current.lines.push(line);
  }
  return blocks;
};

/**
 * Every public package's `src/index.ts` (and `@qadi/devtools`' React entry point), as a scratch-tsconfig `paths` map
 * relative to a scratch directory one level below repo root (e.g. `.doc-examples/`).
 * The one map both checkers use — adding a 10th package means editing this
 * once, not once per checker.
 */
export const PACKAGE_PATHS = {
  "@qadi/core": ["../packages/core/src/index.ts"],
  "@qadi/testing": ["../packages/testing/src/index.ts"],
  "@qadi/react": ["../packages/react/src/index.ts"],
  "@qadi/effect-ui": ["../packages/effect-ui/src/index.ts"],
  "@qadi/promise": ["../packages/promise/src/index.ts"],
  "@qadi/http": ["../packages/http/src/index.ts"],
  "@qadi/devtools": ["../packages/devtools/src/index.ts"],
  "@qadi/devtools-ui": ["../packages/devtools-ui/src/index.ts"],
  // Two distinct entry points on purpose (AGENTS.md section 1): a wrapper per host framework, so an example can use either.
  "@qadi/devtools-ui/react": ["../packages/devtools-ui/src/react/index.ts"],
  "@qadi/devtools-ui/effect-ui": ["../packages/devtools-ui/src/effect-ui/index.ts"],
  // A distinct entry point on purpose (AGENTS.md §1), so an example can render the dock.
  "@qadi/devtools/react": ["../packages/devtools/src/react/index.ts"],
  // The server preset's own entry point (ADR-QD-245), so a fence can show the server call.
  "@qadi/devtools/server": ["../packages/devtools/src/server/index.ts"],
  "@qadi/predicate-sql": ["../packages/predicate-sql/src/index.ts"],
  "@qadi/predicate-prisma": ["../packages/predicate-prisma/src/index.ts"],
  "@qadi/audit": ["../packages/audit/src/index.ts"],
};

/**
 * Writes `sources` (`[{ name, text }]`) to `outDir` (emptied first) beside a scratch `tsconfig.json`, compiles
 * them with `tsc`, and returns `{ ok, output }` (the compiler's stdout on failure). It prints nothing, exits
 * nothing and removes nothing, so a caller decides what a failure costs and when the directory goes.
 *
 * `paths` is the module resolution, `PACKAGE_PATHS` by default (relative to a scratch directory one level below
 * the root). Pass `{}` from a scratch directory inside the pack sandbox and `@qadi/*` resolves only through the
 * packed manifests' `exports` maps. The scratch `extends` is computed from `outDir`, so the directory can sit at
 * any depth under `root`.
 */
export const compileScratch = ({ root, outDir, sources, paths = PACKAGE_PATHS }) => {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const { name, text } of sources) writeFileSync(join(outDir, name), text);

  writeFileSync(
    join(outDir, "tsconfig.json"),
    JSON.stringify(
      {
        // `tsconfig.react-base.json`, not `tsconfig.base.json` directly: a
        // `tsx`-fenced example needs `jsx`/`DOM`, which live only in the
        // react-base config now that tsconfig.base.json no longer carries
        // them for every package (ticket 56 of the 2026-09-06 audit sweep).
        extends: relative(outDir, join(root, "tsconfig.react-base.json")).split(sep).join("/"),
        include: ["*.ts", "*.tsx"],
        compilerOptions: {
          noEmit: true,
          composite: false,
          // An example is never emitted, so no declaration is written for it. Left on, TS2883 ("cannot be named without a
          // reference to ...") fires on every inferred export that mentions a package-private type of a workspace package
          // another package links in its node_modules (`@qadi/effect-ui` under `@qadi/devtools-ui`, an optional peer).
          declaration: false,
          declarationMap: false,
          // Examples are illustrative: an unused import in a snippet is not a
          // defect, but an unresolved one is.
          noUnusedLocals: false,
          noUnusedParameters: false,
          paths,
        },
      },
      null,
      2,
    ),
  );

  try {
    execFileSync("npx", ["tsc", "-p", join(outDir, "tsconfig.json")], {
      cwd: root,
      stdio: "pipe",
      encoding: "utf8",
      // A hung compiler fails the gate instead of hanging `pnpm check`.
      timeout: COMPILE_TIMEOUT_MS,
      maxBuffer: 64 * 1024 * 1024,
    });
    return { ok: true, output: "" };
  } catch (error) {
    if (error.code === "ETIMEDOUT") {
      return { ok: false, output: `tsc did not finish within ${COMPILE_TIMEOUT_MS / 1000} s` };
    }
    return { ok: false, output: error.stdout ?? String(error.message) };
  }
};

/**
 * Extracts every fenced example from `files`, writes them to `outDir` (which
 * is emptied first) alongside a scratch `tsconfig.json` extending root's
 * `tsconfig.react-base.json`, compiles the batch with `tsc`, and reports the
 * result. `outDir` and `root` are absolute paths; `label` names the checker
 * in its own log lines (e.g. `"doc-examples"`). `paths` is the module
 * resolution (`compileScratch`), `PACKAGE_PATHS` by default.
 *
 * Returns nothing — exits the process directly (0 on success or "nothing to
 * check", 1 with the compiler's own output on failure), matching how both
 * checkers already behave as standalone merge-gate scripts.
 *
 * `failOnEmpty` (default `false`) governs what "nothing to check" means for
 * the caller: `check-doc-examples.mjs` passes `true`, because `spec/` is
 * normative and AGENTS.md §12 makes running examples the strong default
 * there ("Prefer `typescript` wherever an example can be made to compile");
 * a `spec/` walk turning up zero blocks is `check-dod-table.mjs`'s own
 * reasoning for a hard-failing empty result — "a checker that finds nothing
 * to check is looking in the wrong place" (a renamed/emptied `spec/`, a
 * broken walk) — not a legitimate zero. `check-website-doc-examples.mjs`
 * leaves this `false`: a documentation site can legitimately carry a page
 * with no compiled snippet (prose-only content), so an all-prose docs tree
 * is not by itself evidence of a broken checker the way an empty `spec/`
 * would be. (A *missing* docs directory is a different, always-wrong case,
 * handled by that script itself before this function ever runs.)
 */
export const compileFencedExamples = ({
  root,
  outDir,
  files,
  label,
  failOnEmpty = false,
  paths = PACKAGE_PATHS,
}) => {
  const sources = [];
  for (const file of files) {
    const blocks = extractCodeFences(readFileSync(file, "utf8"));
    blocks.forEach((block, index) => {
      const name = `${relative(root, file).replace(/[/.]/g, "_")}_${index}.${block.ext}`;
      sources.push({ name, text: block.source });
    });
  }

  if (sources.length === 0) {
    rmSync(outDir, { recursive: true, force: true });
    if (failOnEmpty) {
      console.error(
        `${label}: no \`\`\`typescript/\`\`\`tsx blocks found across ${files.length} file(s). ` +
          `That is almost certainly this checker looking in the wrong place — a moved or ` +
          `emptied directory — rather than a spec with legitimately zero runnable examples ` +
          `(AGENTS.md §12: "Prefer typescript wherever an example can be made to compile").`,
      );
      process.exit(1);
    }
    console.log(`${label}: no \`\`\`typescript blocks found`);
    process.exit(0);
  }

  const { ok, output } = compileScratch({ root, outDir, sources, paths });
  if (!ok) {
    console.error(output);
    console.error(`\n${label}: ${sources.length} block(s) extracted, compilation FAILED.`);
    console.error(`Scratch files kept in ${outDir} for inspection.`);
    process.exit(1);
  }
  console.log(`${label}: ${sources.length} block(s) compile`);
  rmSync(outDir, { recursive: true, force: true });
};
