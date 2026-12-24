/**
 * A ```ts fence with an import is a program that nobody compiles (D-23, LEARN-05).
 *
 * Step 29 compiles ```typescript and ```tsx fences against the packed packages and leaves ```ts alone, as an opt-out for
 * a fragment (a signature, a shape). That opt-out was also where whole programs with imports sat, uncompiled, and the
 * 2026-12-05 review found wrong examples among them. A fence that opens with an import looks runnable, so it must be
 * one: compile it as `typescript`/`tsx`, or drop the import and show a fragment, or state an old-versus-new change as a
 * ```diff lang="ts" block (a `diff` fence is not ```ts, so `+import ...` lines in it are not read).
 *
 * An import statement is a line whose first token is `import` (value, `type`, side-effect and `import x = require(...)`
 * forms, and an indented one); `export ... from` is not one. A line inside a block comment of the fence is not read, so
 * a comment may name an import.
 */
import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { extractFences } from "./extract-code-fences.mjs";

const IMPORT_LINE = /^\s*import(?![\w$])/;

/** The 1-based offsets, within a fence's source, of each line that is an import statement (comments skipped). */
const importLines = (source) => {
  const found = [];
  let inBlockComment = false;
  for (const [index, line] of source.split("\n").entries()) {
    const text = line;
    if (inBlockComment) {
      if (text.includes("*/")) inBlockComment = false;
      continue;
    }
    const trimmed = text.trim();
    if (trimmed.startsWith("/*")) {
      if (!trimmed.includes("*/")) inBlockComment = true;
      continue;
    }
    if (IMPORT_LINE.test(text)) found.push(index);
  }
  return found;
};

/** Each ```ts fence of `source` holding an import: `{ line, imports }`, `line` being the fence's first content line. */
export const uncompiledFences = (source) =>
  extractFences(source)
    .filter((fence) => fence.lang === "ts")
    .flatMap((fence) => {
      const offsets = importLines(fence.source);
      return offsets.length === 0 ? [] : [{ line: fence.startLine + offsets[0], imports: offsets.length }];
    });

/**
 * `{ problems, fences }` over the docs sources `files` (absolute paths), each problem
 * `[uncompiled-program] <workspace-relative file>:<line>: ...`; `fences` is the count of ```ts fences read.
 */
export const uncompiledPrograms = ({ root, files }) => {
  const problems = [];
  let fences = 0;
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    fences += extractFences(source).filter((fence) => fence.lang === "ts").length;
    for (const { line } of uncompiledFences(source)) {
      problems.push(
        `[uncompiled-program] ${relative(root, file)}:${line}: a \`\`\`ts fence with an import is a program; compile it as typescript, or show a fragment`,
      );
    }
  }
  return { problems, fences };
};

const fenced = (lang, body) => "```" + lang + "\n" + body + "\n```\n";

/** Each planted case is `{ label, source, expect }`: the number of problems the source must produce. */
export const UNCOMPILED_PROGRAM_SELF_CHECK = Object.freeze([
  { label: "a ts fence with a value import", source: fenced("ts", `import { a } from "x";\nconst b = a;`), expect: 1 },
  { label: "a ts fence with a type import", source: fenced("ts", `import type { A } from "x";`), expect: 1 },
  { label: "a ts fence with a side-effect import", source: fenced("ts", `import "x";`), expect: 1 },
  { label: "a ts fence with an indented import", source: fenced("ts", `  import { a } from "x";`), expect: 1 },
  { label: "a ts fence with an import = require", source: fenced("ts", `import fs = require("fs");`), expect: 1 },
  { label: "a ts fence with an import after other lines", source: fenced("ts", `const a = 1;\nimport { b } from "x";`), expect: 1 },
  { label: "a ts fence inside a tab item", source: `<TabItem>\n  ${fenced("ts", `  import { a } from "x";`)}</TabItem>\n`, expect: 1 },
  { label: "two ts fences, one with an import", source: fenced("ts", `const a = 1;`) + fenced("ts", `import { a } from "x";`), expect: 1 },
  { label: "a ts fence with no import", source: fenced("ts", `export declare const a: number;`), expect: 0 },
  { label: "a ts fence naming an import in a comment", source: fenced("ts", `// import { a } from "x";\n/* import b */\nconst a = 1;`), expect: 0 },
  { label: "a ts fence naming an import inside a block comment", source: fenced("ts", `/*\nimport { a } from "x";\n*/\nconst a = 1;`), expect: 0 },
  { label: "a ts fence with an identifier that starts with import", source: fenced("ts", `importAll();`), expect: 0 },
  { label: "a ts fence with export from", source: fenced("ts", `export { a } from "x";`), expect: 0 },
  { label: "a typescript fence with imports", source: fenced("typescript", `import { a } from "x";`), expect: 0 },
  { label: "a tsx fence with imports", source: fenced("tsx", `import { a } from "x";`), expect: 0 },
  { label: "a diff fence with a + import", source: fenced('diff lang="ts"', `-import { a } from "x";\n+import { b } from "x";`), expect: 0 },
]);

/** The labels of the planted cases that were not judged as planted; an emptied table is itself one. */
export const runUncompiledProgramSelfCheck = () =>
  UNCOMPILED_PROGRAM_SELF_CHECK.length === 0
    ? ["no planted case"]
    : UNCOMPILED_PROGRAM_SELF_CHECK.filter(({ source, expect }) => uncompiledFences(source).length !== expect).map(({ label }) => label);
