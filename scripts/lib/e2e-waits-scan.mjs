/**
 * The e2e-waits rule's parse for `scripts/check-house-style.mjs`, run as a child process of it.
 *
 *   node scripts/lib/e2e-waits-scan.mjs <dir> <file>...
 *
 * Reads each `<dir>/<file>` (an example's e2e file or Playwright config) with TypeScript's own parse,
 * through the `tsconfig.json` the parent wrote into `<dir>`, and prints one line of JSON: for every
 * file, in the order given, `{ "file", "networkidle", "stray", "timer", "quiet", "declared", "retries" }`.
 *
 * - `networkidle` lists the line of every string literal and template part whose text contains
 *   `networkidle`, so a literal passed directly, through a `waitUntil` option or through a variable
 *   is read alike; a comment is not a string, so it names nothing.
 * - `stray` lists the line of every `waitForTimeout` identifier (a property access, a destructured
 *   binding) or string-literal element index (`page["waitForTimeout"]`) that is not lexically inside
 *   a function bound to the name `quietFor`; `quiet` counts the ones that are.
 * - `timer` lists the line of every `setTimeout` or `setInterval` that is not inside `quietFor`: an
 *   identifier (a call, an import, a `typeof`), a member of a global object (`globalThis`, `window`,
 *   `self`, `global`) or a string-literal element index on one. A member of anything else, Playwright's
 *   `test.setTimeout(…)` and `testInfo.setTimeout(…)`, sets a test's deadline and is not read; `quiet`
 *   counts a timer inside `quietFor` as it counts a `waitForTimeout` there. `page.clock` moves the
 *   page's time and names neither.
 * - `declared` lists the top-level `const`, `let`, `var` and `function` declarations of the file.
 * - `retries` lists every `retries` property as `{ "line", "kind", "zero" }`: `kind` is `describe`
 *   inside a `….describe.configure(…)` call, `project` inside an element of a `projects` array, and
 *   `top` otherwise; `zero` is whether its value is the numeric literal `0`.
 *
 * The parent decides what each finding means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `policy-walk-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: e2e-waits-scan.mjs <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const isStringy = (node) =>
    node !== undefined && (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral);
  const STRING_PARTS = new Set([
    SyntaxKind.StringLiteral,
    SyntaxKind.NoSubstitutionTemplateLiteral,
    SyntaxKind.TemplateHead,
    SyntaxKind.TemplateMiddle,
    SyntaxKind.TemplateTail,
  ]);
  const FUNCTIONS = new Set([SyntaxKind.ArrowFunction, SyntaxKind.FunctionExpression]);
  const nameOf = (node) =>
    node === undefined ? undefined : node.kind === SyntaxKind.Identifier || isStringy(node) ? node.text : undefined;
  // `quietFor` bound as a function declaration, or as a `const`/`let`/`var` whose value is a function.
  const isQuietFor = (node) =>
    (node.kind === SyntaxKind.FunctionDeclaration && nameOf(node.name) === "quietFor") ||
    (node.kind === SyntaxKind.VariableDeclaration &&
      nameOf(node.name) === "quietFor" &&
      node.initializer !== undefined &&
      FUNCTIONS.has(node.initializer.kind));
  // `<anything>.describe.configure(…)`.
  const isDescribeConfigure = (node) =>
    node.kind === SyntaxKind.CallExpression &&
    node.expression.kind === SyntaxKind.PropertyAccessExpression &&
    node.expression.name.text === "configure" &&
    node.expression.expression.kind === SyntaxKind.PropertyAccessExpression &&
    node.expression.expression.name.text === "describe";
  const isProjects = (node) =>
    node.kind === SyntaxKind.PropertyAssignment &&
    nameOf(node.name) === "projects" &&
    node.initializer.kind === SyntaxKind.ArrayLiteralExpression;

  const TIMERS = new Set(["setTimeout", "setInterval"]);
  const GLOBALS = new Set(["globalThis", "window", "self", "global"]);
  const isGlobal = (node) => node.kind === SyntaxKind.Identifier && GLOBALS.has(node.text);

  const read = (name, file) => {
    const line = (node) => file.text.slice(0, node.getStart(file)).split("\n").length;
    const networkidle = [];
    const stray = [];
    const timer = [];
    const retries = [];
    let quiet = 0;
    const timed = (node, ctx) => {
      if (ctx.quiet) quiet += 1;
      else timer.push(line(node));
    };
    const visit = (node, ctx) => {
      // A member named for a timer: the global's is a timer, any other object's (`test.setTimeout`) is not.
      if (node.kind === SyntaxKind.PropertyAccessExpression && TIMERS.has(node.name.text)) {
        if (isGlobal(node.expression)) timed(node, ctx);
        visit(node.expression, ctx);
        return;
      }
      if (
        (node.kind === SyntaxKind.Identifier && TIMERS.has(node.text)) ||
        (node.kind === SyntaxKind.ElementAccessExpression &&
          isStringy(node.argumentExpression) &&
          TIMERS.has(node.argumentExpression.text) &&
          isGlobal(node.expression))
      ) {
        timed(node, ctx);
      }
      if (STRING_PARTS.has(node.kind) && node.text.includes("networkidle")) networkidle.push(line(node));
      const named =
        (node.kind === SyntaxKind.Identifier && node.text === "waitForTimeout") ||
        (node.kind === SyntaxKind.ElementAccessExpression &&
          isStringy(node.argumentExpression) &&
          node.argumentExpression.text === "waitForTimeout");
      if (named) {
        if (ctx.quiet) quiet += 1;
        else stray.push(line(node));
      }
      if (
        (node.kind === SyntaxKind.PropertyAssignment || node.kind === SyntaxKind.ShorthandPropertyAssignment) &&
        nameOf(node.name) === "retries"
      ) {
        const value = node.kind === SyntaxKind.PropertyAssignment ? node.initializer : undefined;
        retries.push({
          line: line(node),
          kind: ctx.describe ? "describe" : ctx.project ? "project" : "top",
          zero: value !== undefined && value.kind === SyntaxKind.NumericLiteral && value.text === "0",
        });
      }
      const next = {
        quiet: ctx.quiet || isQuietFor(node),
        describe: ctx.describe || isDescribeConfigure(node),
        project: ctx.project || isProjects(node),
      };
      node.forEachChild((child) => visit(child, next));
    };
    visit(file, { quiet: false, describe: false, project: false });
    const declared = [];
    file.forEachChild((statement) => {
      if (statement.kind === SyntaxKind.FunctionDeclaration && statement.name !== undefined) {
        declared.push(statement.name.text);
      } else if (statement.kind === SyntaxKind.VariableStatement) {
        for (const declaration of statement.declarationList.declarations) {
          if (declaration.name.kind === SyntaxKind.Identifier) declared.push(declaration.name.text);
        }
      }
    });
    return { file: name, networkidle, stray, timer, quiet, declared, retries };
  };

  const api = new API({ cwd: dir });
  nameServerPids();
  try {
    const program = api
      .updateSnapshot({ openProject: join(dir, "tsconfig.json") })
      .getProjects()[0]?.program;
    const scanned = files.map((name) => {
      const file = program?.getSourceFile(join(dir, name));
      if (file === undefined) throw new Error(`the project holds no ${name}`);
      return read(name, file);
    });
    console.log(JSON.stringify(scanned));
  } finally {
    api.close();
  }
} catch (error) {
  process.stderr.write(String(error));
  process.exitCode = 1;
}
