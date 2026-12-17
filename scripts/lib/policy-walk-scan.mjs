/**
 * The policy-walk budget's parse for `scripts/check-house-style.mjs`, run as a child process of it.
 *
 *   node scripts/lib/policy-walk-scan.mjs <dir> <file>...
 *
 * Reads each `<dir>/<file>` with TypeScript's own parse, through the `tsconfig.json` the parent
 * wrote into `<dir>`, and prints one line of JSON: for every file, in the order given,
 * `{ "file", "count", "names", "declared" }`. `count` is the number of identifiers that spell one of
 * the six walk names (an import binding, a type reference, a call and a property name all count) and of
 * string-literal element indexes that spell one (`core["childrenOf"]`, which names no identifier);
 * `names` lists each as `{ "line", "name" }`; `declared` lists the top-level `const`, `let`, `var`
 * and `function` declarations of the file, so the parent can check that a count's reason names a
 * declaration that still exists. A comment, a doc comment or a string is not an identifier, so it
 * names nothing. The parent decides what a count means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `renderer-sink-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);
const WALK_NAMES = new Set([
  "foldPolicyCases",
  "PolicyCases",
  "POLICY_TAGS",
  "foldTraceCases",
  "TraceCases",
  "childrenOf",
]);

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: policy-walk-scan.mjs <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const isStringy = (node) =>
    node !== undefined && (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral);

  const read = (name, file) => {
    const names = [];
    const declared = [];
    const add = (node, text) =>
      names.push({ line: file.text.slice(0, node.getStart(file)).split("\n").length, name: text });
    const visit = (node) => {
      if (node.kind === SyntaxKind.Identifier && WALK_NAMES.has(node.text)) {
        add(node, node.text);
      } else if (
        node.kind === SyntaxKind.ElementAccessExpression &&
        isStringy(node.argumentExpression) &&
        WALK_NAMES.has(node.argumentExpression.text)
      ) {
        add(node.argumentExpression, node.argumentExpression.text);
      }
      node.forEachChild(visit);
    };
    visit(file);
    file.forEachChild((statement) => {
      if (statement.kind === SyntaxKind.FunctionDeclaration && statement.name !== undefined) {
        declared.push(statement.name.text);
      } else if (statement.kind === SyntaxKind.VariableStatement) {
        for (const declaration of statement.declarationList.declarations) {
          if (declaration.name.kind === SyntaxKind.Identifier) declared.push(declaration.name.text);
        }
      }
    });
    return { file: name, count: names.length, names, declared };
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
