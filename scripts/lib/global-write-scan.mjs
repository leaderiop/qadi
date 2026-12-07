/**
 * The no-global-write rule's parse for `scripts/check-house-style.mjs`, run as a child process
 * of it (ADR-QD-245, INV-QD-483).
 *
 *   node scripts/lib/global-write-scan.mjs <dir> <file>...
 *
 * Reads each `<dir>/<file>` with TypeScript's own parse, through the `tsconfig.json` the parent
 * wrote into `<dir>`, and prints one line of JSON: for every file, in the order given, each
 * write to a global object as `{ "line", "form" }`.
 *
 * Read so far: an assignment whose left side is a property access or element access on the
 * identifier `globalThis`.
 *
 * The parent decides what a finding means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `renderer-sink-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: global-write-scan.mjs <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const isPropertyWrite = (node) =>
    (node.kind === SyntaxKind.PropertyAccessExpression ||
      node.kind === SyntaxKind.ElementAccessExpression) &&
    node.expression.kind === SyntaxKind.Identifier &&
    node.expression.text === "globalThis";

  const writesOf = (file) => {
    const found = [];
    const add = (node, form) =>
      found.push({ line: file.text.slice(0, node.getStart(file)).split("\n").length, form });
    const visit = (node) => {
      if (
        node.kind === SyntaxKind.BinaryExpression &&
        node.operatorToken.kind === SyntaxKind.EqualsToken &&
        isPropertyWrite(node.left)
      ) {
        add(node, "=");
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
      return writesOf(file);
    });
    console.log(JSON.stringify(scanned));
  } finally {
    api.close();
  }
} catch (error) {
  process.stderr.write(String(error));
  process.exitCode = 1;
}
