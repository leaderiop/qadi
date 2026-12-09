/**
 * What an exported text parses to, read through `typescript`'s own parser (INV-QD-492).
 *
 * `typescript` 7 has no in-process `createSourceFile`: its parse lives behind `typescript/unstable/sync`'s
 * `API`, which reads files from a (here virtual) file system, so every text is one file of one project
 * and the whole batch is parsed with one server. A fixtures module and not a test file, because
 * importing a test file runs its tests again.
 */
import { SyntaxKind } from "typescript/unstable/ast";
import type { Node, SourceFile } from "typescript/unstable/ast";
import {
  isBlock,
  isCallExpression,
  isComputedPropertyName,
  isExpressionStatement,
  isIdentifier,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isStringLiteral,
  isVariableStatement,
} from "typescript/unstable/ast/is";
import { createVirtualFileSystem } from "typescript/unstable/fs";
import { API } from "typescript/unstable/sync";

/** The node kinds an exported text never holds: a cast, a non-null assertion, a type assertion, `any`. */
export const FORBIDDEN_KINDS: ReadonlyArray<SyntaxKind> = [
  SyntaxKind.AsExpression,
  SyntaxKind.NonNullExpression,
  SyntaxKind.TypeAssertionExpression,
  SyntaxKind.AnyKeyword,
  SyntaxKind.SatisfiesExpression,
  SyntaxKind.TemplateExpression,
  SyntaxKind.NoSubstitutionTemplateLiteral,
  SyntaxKind.TaggedTemplateExpression,
  SyntaxKind.NewExpression,
  SyntaxKind.AwaitExpression,
  SyntaxKind.RegularExpressionLiteral,
];

/** What one text parsed to: the facts a property reads, none of them a node. */
export interface ParsedText {
  /** Syntactic diagnostics, as messages. */
  readonly diagnostics: ReadonlyArray<string>;
  /** The kinds of the file's top-level statements, in order. */
  readonly statements: ReadonlyArray<SyntaxKind>;
  /** The callee of each top-level expression statement that is a call. */
  readonly topLevelCalls: ReadonlyArray<string>;
  /** Each call expression's callee by its names (`calleeName`), in the order met. */
  readonly callees: ReadonlyArray<string>;
  /** The kinds of the statements inside any function body, in the order met. */
  readonly bodyStatements: ReadonlyArray<SyntaxKind>;
  /** Each forbidden kind the text holds, by name. */
  readonly forbidden: ReadonlyArray<string>;
  /** A property assignment whose name is `__proto__` written as an identifier or a string. */
  readonly protoAssignments: number;
  /** A property assignment whose name is the computed `["__proto__"]`. */
  readonly computedProtoAssignments: number;
  /** The identifiers declared at the top level (a stand-in constant's name). */
  readonly declared: ReadonlyArray<string>;
}

const ROOT = "/exported";

const FUNCTION_KINDS: ReadonlyArray<SyntaxKind> = [
  SyntaxKind.ArrowFunction,
  SyntaxKind.FunctionExpression,
  SyntaxKind.FunctionDeclaration,
];

/**
 * A callee by its names alone: an identifier, a property access, and `()` for a call it hangs off, so
 * the arguments (where hostile values live) are never part of it.
 */
const calleeName = (node: Node): string => {
  if (isIdentifier(node)) return node.text;
  if (isPropertyAccessExpression(node)) return `${calleeName(node.expression)}.${node.name.text}`;
  if (isCallExpression(node)) return `${calleeName(node.expression)}()`;
  return SyntaxKind[node.kind] ?? String(node.kind);
};

const read = (file: SourceFile): Omit<ParsedText, "diagnostics"> => {
  const callees: Array<string> = [];
  const bodyStatements: Array<SyntaxKind> = [];
  const forbidden: Array<string> = [];
  const declared: Array<string> = [];
  let protoAssignments = 0;
  let computedProtoAssignments = 0;

  const visit = (node: Node): void => {
    if (FORBIDDEN_KINDS.includes(node.kind)) forbidden.push(SyntaxKind[node.kind] ?? String(node.kind));
    if (isCallExpression(node)) callees.push(calleeName(node.expression));
    if (isBlock(node) && FUNCTION_KINDS.includes(node.parent.kind)) {
      for (const statement of node.statements) bodyStatements.push(statement.kind);
    }
    if (isPropertyAssignment(node)) {
      const name = node.name;
      if (isComputedPropertyName(name)) {
        if (isStringLiteral(name.expression) && name.expression.text === "__proto__") computedProtoAssignments += 1;
      } else if ((isIdentifier(name) || isStringLiteral(name)) && name.text === "__proto__") {
        protoAssignments += 1;
      }
    }
    node.forEachChild(visit);
  };
  file.forEachChild(visit);

  for (const statement of file.statements) {
    if (isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) declared.push(declaration.name.getText(file));
    }
  }
  return {
    statements: file.statements.map((statement) => statement.kind),
    topLevelCalls: file.statements.flatMap((statement) =>
      isExpressionStatement(statement) && isCallExpression(statement.expression)
        ? [calleeName(statement.expression.expression)]
        : [],
    ),
    callees,
    bodyStatements,
    forbidden,
    protoAssignments,
    computedProtoAssignments,
    declared,
  };
};

/**
 * Each text parsed as one `.ts` file, in order.
 *
 * One server for the batch, closed when it is read. No library is loaded (`noLib`), because only the
 * syntax is read: an import that resolves to nothing is still an import.
 */
export const parseTexts = (texts: ReadonlyArray<string>): ReadonlyArray<ParsedText> => {
  const names = texts.map((_, index) => `t${String(index)}.ts`);
  const files: Record<string, string> = {
    [`${ROOT}/tsconfig.json`]: JSON.stringify({
      compilerOptions: { noLib: true, types: [], target: "esnext", module: "esnext", skipLibCheck: true },
      files: names,
    }),
  };
  texts.forEach((text, index) => {
    files[`${ROOT}/${names[index] ?? ""}`] = text;
  });
  const api = new API({ cwd: ROOT, fs: createVirtualFileSystem(files) });
  try {
    const [project] = api.updateSnapshot({ openProjects: [`${ROOT}/tsconfig.json`] }).getProjects();
    if (project === undefined) throw new Error("the exported texts' project did not open");
    return names.map((name) => {
      const path = `${ROOT}/${name}`;
      const file = project.program.getSourceFile(path);
      if (file === undefined) throw new Error(`${name} is not in the project`);
      return {
        diagnostics: project.program.getSyntacticDiagnostics(path).map((diagnostic) => diagnostic.text),
        ...read(file),
      };
    });
  } finally {
    api.close();
  }
};
