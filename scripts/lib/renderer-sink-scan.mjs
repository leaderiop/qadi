/**
 * The island renderer's sink rule's parse for `scripts/check-house-style.mjs`, run as a child
 * process of it.
 *
 *   node scripts/lib/renderer-sink-scan.mjs <dir> <file>...
 *
 * Reads each `<dir>/<file>` with TypeScript's own parse, through the `tsconfig.json` the
 * parent wrote into `<dir>`, and prints one line of JSON: for every file, in the order given,
 * each place that names one of the refused tokens, as `{ "line", "token" }`. A token is
 * named by an identifier (a read, a call, a property access or assignment, an object key, a JSX
 * attribute, an import binding), or by a string (or substitution-free template) literal that is
 * the index of an element access (`el["innerHTML"]`), the name of an object-literal property
 * (`{ "innerHTML": s }`, `{ ["outerHTML"]: s }`) or a direct argument of a `Reflect.*`, `set`,
 * `defineProperty`, `getOwnPropertyDescriptor` or `setAttribute` call (`Reflect.set(el,
 * "innerHTML", s)`, `el.setAttribute("srcdoc", s)`). `document.write` and `document.writeln` are
 * named by a call on a receiver called `document` (a bare `write` would flag any stream). The
 * `runSync` family (`runSync`, `runSyncExit`, `runSyncWith`, `runSyncExitWith`) is one token class,
 * named by an identifier or an element index. A comment, or a string anywhere other than in those
 * places, names nothing. What it reads is the syntax, so a line break or a string is not a way
 * round it. Not read: an alias (`const w = document.write`), a key computed at run time, and
 * `document["write"]`. The parent decides what a token means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `signature-leaf-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);
const TOKENS = new Set([
  "innerHTML",
  "outerHTML",
  "insertAdjacentHTML",
  "dangerouslySetInnerHTML",
  "setHTMLUnsafe",
  "parseHTMLUnsafe",
  "srcdoc",
  "createContextualFragment",
]);
const isRunSync = (text) => /^runSync/.test(text);
// A call of one of these takes a property name as a string argument.
const NAME_TAKING_CALLS = new Set(["set", "defineProperty", "getOwnPropertyDescriptor", "setAttribute"]);

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: renderer-sink-scan.mjs <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const tokensOf = (file) => {
    const found = [];
    const add = (node, token) =>
      found.push({ line: file.text.slice(0, node.getStart(file)).split("\n").length, token });
    const isStringy = (node) =>
      node !== undefined &&
      (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral);
    const visit = (node) => {
      if (node.kind === SyntaxKind.Identifier && (TOKENS.has(node.text) || isRunSync(node.text))) {
        add(node, node.text);
      } else if (node.kind === SyntaxKind.ElementAccessExpression && isStringy(node.argumentExpression)) {
        const text = node.argumentExpression.text;
        if (TOKENS.has(text) || isRunSync(text)) add(node.argumentExpression, text);
      } else if (node.kind === SyntaxKind.PropertyAssignment) {
        const key = node.name.kind === SyntaxKind.ComputedPropertyName ? node.name.expression : node.name;
        if (isStringy(key) && TOKENS.has(key.text)) add(key, key.text);
      } else if (
        node.kind === SyntaxKind.CallExpression &&
        node.expression.kind === SyntaxKind.PropertyAccessExpression
      ) {
        const callee = node.expression;
        const owner = callee.expression;
        const method = callee.name.text;
        if (
          (method === "write" || method === "writeln") &&
          ((owner.kind === SyntaxKind.Identifier && owner.text === "document") ||
            (owner.kind === SyntaxKind.PropertyAccessExpression && owner.name.text === "document"))
        ) {
          add(callee, `document.${method}`);
        }
        if ((owner.kind === SyntaxKind.Identifier && owner.text === "Reflect") || NAME_TAKING_CALLS.has(method)) {
          for (const argument of node.arguments) {
            if (isStringy(argument) && TOKENS.has(argument.text)) add(argument, argument.text);
          }
        }
      }
      node.forEachChild(visit);
    };
    visit(file);
    return found;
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
      return tokensOf(file);
    });
    console.log(JSON.stringify(scanned));
  } finally {
    api.close();
  }
} catch (error) {
  process.stderr.write(String(error));
  process.exitCode = 1;
}
