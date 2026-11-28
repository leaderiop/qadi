/**
 * The signature leaf rule's parse for `scripts/check-house-style.mjs`, run as a child
 * process of it.
 *
 *   node scripts/lib/signature-leaf-scan.mjs <dir> <file>...
 *
 * Reads each `<dir>/<file>` with TypeScript's own parse, through the `tsconfig.json` the
 * parent wrote into `<dir>`, and prints one line of JSON: for every file, in the order
 * given, each place that reaches another module, as
 *
 *   { "line", "form", "specifier", "typeOnly", "bindings", "attributes" }
 *
 * where `form` is one of `import` (an import declaration), `import-equals`
 * (`import x = require(…)` or `import x = A.B`), `export-from` (an `export … from`),
 * `import-call` (`import(…)`), `require-call` (`require(…)`) and `import-type`
 * (`import("…").T`, with or without `typeof`), plus `reference-path` and `reference-types`
 * for a triple-slash `/// <reference path="…" />` or `/// <reference types="…" />`
 * directive, which pulls another file's declarations into the file without an import. A
 * `/// <reference lib="…" />` names a built-in library and reaches no module, so it is not
 * listed. `specifier` is the module's text when it is a string literal and `null` otherwise
 * (a directive's is always its text). `typeOnly` is whether an import declaration says
 * `import type` on its whole clause, `bindings` is `"named"` when its clause is only
 * `{ … }` with no inline `type` modifier and `"other"` for anything else (a default, a
 * namespace, an inline `type`, no clause), and `attributes` is whether it carries a
 * `with { … }`. The last three are `null` for every other form.
 *
 * What it reads is the syntax, so a line break, a regex literal or a string is not a way
 * round it: a text reader that blanks comments and strings cannot tell a regex literal
 * from the start of a string. The parent decides which of these a leaf may hold.
 *
 * The parent writes the texts it judges (the real file and the plants of its self-test)
 * into a temporary project rather than handing over paths, because a planted text exists
 * nowhere on disk. It starts this through `scripts/lib/typescript-server-child.mjs` under a
 * timeout, because the TypeScript server behind `typescript/unstable/sync`'s `API` has no
 * timeout of its own: a call that never returns blocks this process, and the parent kills
 * it and the server, which this process names on stderr once it has started. A failure to
 * read its arguments, or to load or run the parse, writes the error to stderr and exits 1.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: signature-leaf-scan.mjs <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const textOf = (node) =>
    node !== undefined &&
    (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral)
      ? node.text
      : null;

  /** What an import declaration's clause is, apart from its module. */
  const bindingsOf = (clause) =>
    clause !== undefined &&
    clause.name === undefined &&
    clause.namedBindings?.kind === SyntaxKind.NamedImports &&
    clause.namedBindings.elements.every((element) => !element.isTypeOnly)
      ? "named"
      : "other";

  const reachesOf = (file) => {
    const found = [];
    const add = (node, form, specifier, extra) =>
      found.push({
        line: file.text.slice(0, node.getStart(file)).split("\n").length,
        form,
        specifier,
        typeOnly: null,
        bindings: null,
        attributes: null,
        ...extra,
      });
    const visit = (node) => {
      if (node.kind === SyntaxKind.ImportDeclaration) {
        add(node, "import", textOf(node.moduleSpecifier), {
          typeOnly: node.importClause?.phaseModifier === SyntaxKind.TypeKeyword,
          bindings: bindingsOf(node.importClause),
          attributes: node.attributes !== undefined,
        });
      } else if (node.kind === SyntaxKind.ImportEqualsDeclaration) {
        add(node, "import-equals", null);
      } else if (node.kind === SyntaxKind.ExportDeclaration && node.moduleSpecifier !== undefined) {
        add(node, "export-from", textOf(node.moduleSpecifier));
      } else if (node.kind === SyntaxKind.ImportType) {
        add(node, "import-type", textOf(node.argument?.literal));
      } else if (node.kind === SyntaxKind.CallExpression) {
        if (node.expression.kind === SyntaxKind.ImportKeyword) {
          add(node, "import-call", textOf(node.arguments[0]));
        } else if (node.expression.kind === SyntaxKind.Identifier && node.expression.text === "require") {
          add(node, "require-call", textOf(node.arguments[0]));
        }
      }
      node.forEachChild(visit);
    };
    visit(file);
    const directive = (form, { pos, fileName }) =>
      found.push({
        line: file.text.slice(0, pos).split("\n").length,
        form,
        specifier: fileName,
        typeOnly: null,
        bindings: null,
        attributes: null,
      });
    file.referencedFiles.forEach((one) => directive("reference-path", one));
    file.typeReferenceDirectives.forEach((one) => directive("reference-types", one));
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
      return reachesOf(file);
    });
    console.log(JSON.stringify(scanned));
  } finally {
    api.close();
  }
} catch (error) {
  process.stderr.write(String(error));
  process.exitCode = 1;
}
