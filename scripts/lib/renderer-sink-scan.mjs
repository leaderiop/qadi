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
 * attribute, an import binding) or by a string literal that is the index of an element access
 * (`el["innerHTML"]`), and by nothing else: a comment, or a string anywhere other than as that
 * index, names nothing. What it reads is the syntax, so a line break or a string is not a way round
 * it. The parent decides what a token means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `signature-leaf-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);
const TOKENS = new Set(["runSync", "innerHTML", "outerHTML", "insertAdjacentHTML", "dangerouslySetInnerHTML"]);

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
    const visit = (node) => {
      if (node.kind === SyntaxKind.Identifier && TOKENS.has(node.text)) add(node, node.text);
      else if (
        node.kind === SyntaxKind.ElementAccessExpression &&
        (node.argumentExpression.kind === SyntaxKind.StringLiteral ||
          node.argumentExpression.kind === SyntaxKind.NoSubstitutionTemplateLiteral) &&
        TOKENS.has(node.argumentExpression.text)
      ) {
        add(node.argumentExpression, node.argumentExpression.text);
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
