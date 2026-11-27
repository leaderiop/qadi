/**
 * The audit row record budget's scan for `scripts/check-house-style.mjs`, run as a child
 * process of it.
 *
 *   node scripts/lib/audit-row-record-scan.mjs <root> <file>...
 *
 * Reads each file with TypeScript's own parse and prints one line of JSON,
 * `{"tokens":{…},"unparsed":[…]}`: for every file, each place that names, reaches or
 * imitates the record of the rows the audit codec made, as `{ "kind": …, "text": …,
 * "line": … }`, and the files no `packages/audit/tsconfig.src.json` project contains. A
 * file with none is left out of `tokens`.
 *
 * What it reads is the syntax, so a line break, an alias or a string are not ways round it:
 *
 * - `predicate`: any type predicate (`x is T`, `asserts x is T`, `asserts x`), whatever its
 *   type is spelled as, because an alias of the row's class narrows to it all the same.
 * - `weak`: the name of any weak registry (`WeakSet`, `WeakMap`, `WeakRef`,
 *   `FinalizationRegistry`) wherever it appears, so a construction, an alias of the
 *   constructor and a `globalThis.WeakSet` all count.
 * - `record`: the name of the record or of its guard (`codecMade`, `isCodecMade`) as an
 *   identifier or as a string whose whole text is that name (`E["isCodecMade"]`).
 * - `module`: a namespace import of, a `export *` from, or a dynamic `import()` of the row's
 *   module, or one whose specifier is not a string literal and so could be it, which reach
 *   every name it declares without spelling one.
 * - `instanceof`, `globalThis`, `Symbol.for`: a class check is answered by a prototype, and
 *   a registry shared by every loaded copy of the package would let a host record a row of
 *   its own. `Symbol.for` is read as `Symbol.for` and `Symbol["for"]`.
 *
 * Comments are not read, and no string is read but one whose whole text is `codecMade` or
 * `isCodecMade`, so a doc comment may name any of them but a string may not be either name.
 * A registry that is not weak (a `Set` or a `Map`) is not read: it would hold every row it
 * recorded for the process's life, which is a leak a review finds.
 *
 * The parent starts this through `scripts/lib/typescript-server-child.mjs` under a
 * timeout, because the TypeScript server behind `typescript/unstable/sync`'s `API` has no
 * timeout of its own. A failure to read its arguments, or to load or run the parse, writes
 * the error to stderr and exits 1.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [root, ...files] = process.argv.slice(2);

try {
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const WEAK = new Set(["WeakSet", "WeakMap", "WeakRef", "FinalizationRegistry"]);
  const RECORD = new Set(["codecMade", "isCodecMade"]);
  /** The row's module, however its extension is spelled. */
  const ROW_MODULE = /(?:^|\/)AuditEntry(?:\.[cm]?[jt]s)?$/;

  const lineOf = (file, position) => file.text.slice(0, position).split("\n").length;

  const tokensOf = (file) => {
    const found = [];
    const add = (node, kind, text) =>
      found.push({ kind, text, line: lineOf(file, node.getStart(file)) });
    const reachesRow = (specifier) =>
      specifier === undefined ||
      (specifier.kind !== SyntaxKind.StringLiteral &&
        specifier.kind !== SyntaxKind.NoSubstitutionTemplateLiteral) ||
      ROW_MODULE.test(specifier.text);

    const isText = (node) =>
      node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral;
    const symbolFor = (node, member) =>
      node.expression.kind === SyntaxKind.Identifier && node.expression.text === "Symbol" && member;

    // One reader per kind of node, each returning the kind of token the node is, if any.
    const readers = new Map([
      [SyntaxKind.TypePredicate, () => "predicate"],
      [
        SyntaxKind.Identifier,
        (node) =>
          WEAK.has(node.text) ? "weak" : RECORD.has(node.text) ? "record" : node.text === "globalThis" ? "globalThis" : undefined,
      ],
      [SyntaxKind.StringLiteral, (node) => (RECORD.has(node.text) ? "record" : undefined)],
      [SyntaxKind.NoSubstitutionTemplateLiteral, (node) => (RECORD.has(node.text) ? "record" : undefined)],
      [
        SyntaxKind.BinaryExpression,
        (node) => (node.operatorToken.kind === SyntaxKind.InstanceOfKeyword ? "instanceof" : undefined),
      ],
      [
        SyntaxKind.PropertyAccessExpression,
        (node) => (symbolFor(node, node.name.text === "for") ? "Symbol.for" : undefined),
      ],
      [
        SyntaxKind.ElementAccessExpression,
        (node) => (symbolFor(node, isText(node.argumentExpression) && node.argumentExpression.text === "for") ? "Symbol.for" : undefined),
      ],
      [
        SyntaxKind.ImportDeclaration,
        (node) =>
          node.importClause?.namedBindings?.kind === SyntaxKind.NamespaceImport && reachesRow(node.moduleSpecifier)
            ? "module"
            : undefined,
      ],
      [
        SyntaxKind.ExportDeclaration,
        (node) =>
          (node.exportClause === undefined || node.exportClause.kind === SyntaxKind.NamespaceExport) &&
          reachesRow(node.moduleSpecifier)
            ? "module"
            : undefined,
      ],
      [
        SyntaxKind.CallExpression,
        (node) =>
          node.expression.kind === SyntaxKind.ImportKeyword && reachesRow(node.arguments[0]) ? "module" : undefined,
      ],
    ]);

    const visit = (node) => {
      const kind = readers.get(node.kind)?.(node);
      if (kind !== undefined) add(node, kind, kind === "weak" || kind === "record" || kind === "globalThis" ? node.text : node.getText(file));
      node.forEachChild(visit);
    };
    visit(file);
    return found;
  };

  const config = join(root, "packages", "audit", "tsconfig.src.json");
  const api = new API({ cwd: root });
  nameServerPids();
  try {
    const snapshot = api.updateSnapshot({ openProjects: existsSync(config) ? [config] : [] });
    const programs = snapshot.getProjects().map((project) => project.program);
    const tokens = {};
    const unparsed = [];
    for (const path of files) {
      const file = programs
        .map((program) => program.getSourceFile(path))
        .find((one) => one !== undefined);
      if (file === undefined) {
        unparsed.push(path);
        continue;
      }
      const found = tokensOf(file);
      if (found.length > 0) tokens[path] = found;
    }
    console.log(JSON.stringify({ tokens, unparsed }));
  } finally {
    api.close();
  }
} catch (error) {
  process.stderr.write(String(error));
  process.exitCode = 1;
}
