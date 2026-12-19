/**
 * The no-global-write rule's parse for `scripts/check-house-style.mjs`, run as a child process
 * of it (ADR-QD-245, INV-QD-483).
 *
 *   node scripts/lib/global-write-scan.mjs <dir> <file>...
 *
 * Reads each `<dir>/<file>` with TypeScript's own parse, through the `tsconfig.json` the parent
 * wrote into `<dir>`, and prints one line of JSON: for every file, in the order given, each
 * write to a global object as `{ "line", "form" }`, where `form` names the write.
 *
 * What it refuses is a write to a property of a global object. A global object is the free
 * identifier `globalThis`, `window`, `self`, `global`, `top`, `parent`, `frames` or `opener`, or `document.defaultView` (by dotted
 * or element access), and a write to its property at any depth (`window.a.b = 1` writes the
 * property of `window.a`, itself a property of `window`) counts. The forms are an assignment
 * (`=`, every compound assignment, `??=`, `||=`, `&&=`, one inside a destructuring target or as
 * the variable of a `for...in` or `for...of`), `++` and `--`, `delete`, and a call of
 * `Object.defineProperty`, `Object.defineProperties`, `Object.assign`, `Object.setPrototypeOf`, `Reflect.set`,
 * `Reflect.defineProperty`, `Reflect.deleteProperty` or `Reflect.setPrototypeOf` whose first argument is such a global
 * object or a property of one. Separately, any `Symbol.for(...)` call is refused, because the
 * global symbol registry is shared by every realm on the page.
 *
 * An identifier is free when no enclosing scope declares it: a parameter, a variable (a `var`
 * hoists to its function), a function, class, enum, namespace or import name, a function
 * expression's own name and a `catch` binding all shadow it, so `(self) => { self.x = 1; }` is a
 * write to a parameter, not to a global. `document`, `Object`, `Reflect` and `Symbol` are not checked
 * for shadowing: a local of one of those names is not a case to pass.
 *
 * What it reads is the syntax, so a line break, a comment or a string is not a way round it.
 * Not read: an alias of a global (`const g = globalThis; g.x = 1`), a key or method computed at
 * run time, a `declare`d global standing in for the real one, and a write the type checker alone
 * can find. The parent decides what a finding means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `renderer-sink-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);
// `top`, `parent`, `frames` and `opener` are the other `WindowProxy` globals: each is a global object of its own page or frame.
const GLOBAL_NAMES = new Set(["globalThis", "window", "self", "global", "top", "parent", "frames", "opener"]);
// Each owner's methods that write to the object in their first argument.
const WRITING_CALLS = {
  Object: new Set(["defineProperty", "defineProperties", "assign", "setPrototypeOf"]),
  Reflect: new Set(["set", "defineProperty", "deleteProperty", "setPrototypeOf"]),
};

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: global-write-scan.mjs <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { NodeFlags, SyntaxKind } = await import("typescript/unstable/ast");

  const FUNCTIONS = new Set([
    SyntaxKind.FunctionDeclaration,
    SyntaxKind.FunctionExpression,
    SyntaxKind.ArrowFunction,
    SyntaxKind.MethodDeclaration,
    SyntaxKind.Constructor,
    SyntaxKind.GetAccessor,
    SyntaxKind.SetAccessor,
    SyntaxKind.ClassStaticBlockDeclaration,
  ]);
  const WRAPPERS = new Set([
    SyntaxKind.ParenthesizedExpression,
    SyntaxKind.NonNullExpression,
    SyntaxKind.AsExpression,
    SyntaxKind.SatisfiesExpression,
    SyntaxKind.TypeAssertionExpression,
  ]);

  const unwrap = (node) => {
    let one = node;
    while (WRAPPERS.has(one.kind)) one = one.expression;
    return one;
  };
  const isStringy = (node) =>
    node !== undefined &&
    (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral);
  // `owner.name` or `owner["name"]`: the property's name when it is spelled out, else undefined.
  const memberName = (node) =>
    node.kind === SyntaxKind.PropertyAccessExpression
      ? node.name.text
      : node.kind === SyntaxKind.ElementAccessExpression && isStringy(node.argumentExpression)
        ? node.argumentExpression.text
        : undefined;
  const isMember = (node) =>
    node.kind === SyntaxKind.PropertyAccessExpression || node.kind === SyntaxKind.ElementAccessExpression;

  /** The identifiers a binding name declares: itself, or each name of a destructuring pattern. */
  const namesOf = (name) =>
    name === undefined
      ? []
      : name.kind === SyntaxKind.Identifier
        ? [name.text]
        : (name.elements ?? []).flatMap((element) => namesOf(element.name));

  const listNames = (list) => list.declarations.flatMap((declaration) => namesOf(declaration.name));

  const importNames = (clause) => [
    ...(clause?.name === undefined ? [] : [clause.name.text]),
    ...(clause?.namedBindings === undefined
      ? []
      : clause.namedBindings.kind === SyntaxKind.NamespaceImport
        ? [clause.namedBindings.name.text]
        : clause.namedBindings.elements.map((element) => element.name.text)),
  ];

  /** The names a list of statements declares in its own scope. */
  const statementNames = (statements) =>
    statements.flatMap((statement) => {
      switch (statement.kind) {
        case SyntaxKind.VariableStatement:
          return listNames(statement.declarationList);
        case SyntaxKind.FunctionDeclaration:
        case SyntaxKind.ClassDeclaration:
        case SyntaxKind.EnumDeclaration:
        case SyntaxKind.ModuleDeclaration:
        case SyntaxKind.ImportEqualsDeclaration:
          return statement.name?.kind === SyntaxKind.Identifier ? [statement.name.text] : [];
        case SyntaxKind.ImportDeclaration:
          return importNames(statement.importClause);
        default:
          return [];
      }
    });

  /** The `var` names under `node`, not crossing a function: a `var` belongs to its function. */
  const hoistedVars = (node, found = []) => {
    if (
      node.kind === SyntaxKind.VariableDeclarationList &&
      (node.flags & (NodeFlags.Let | NodeFlags.Const | NodeFlags.Using)) === 0
    ) {
      found.push(...listNames(node));
    }
    node.forEachChild((child) => {
      if (!FUNCTIONS.has(child.kind)) hoistedVars(child, found);
    });
    return found;
  };

  /** The names `node` declares for what is inside it, or undefined when it opens no scope. */
  const scopeOf = (node) => {
    if (node.kind === SyntaxKind.SourceFile) {
      return new Set([...statementNames(node.statements), ...hoistedVars(node)]);
    }
    if (node.kind === SyntaxKind.Block || node.kind === SyntaxKind.ModuleBlock) {
      return new Set(statementNames(node.statements));
    }
    if (node.kind === SyntaxKind.CaseBlock) {
      return new Set(statementNames(node.clauses.flatMap((clause) => [...clause.statements])));
    }
    if (node.kind === SyntaxKind.CatchClause) {
      return new Set(namesOf(node.variableDeclaration?.name));
    }
    if (
      (node.kind === SyntaxKind.ForStatement ||
        node.kind === SyntaxKind.ForInStatement ||
        node.kind === SyntaxKind.ForOfStatement) &&
      node.initializer?.kind === SyntaxKind.VariableDeclarationList
    ) {
      return new Set(listNames(node.initializer));
    }
    if (node.kind === SyntaxKind.ClassExpression && node.name !== undefined) {
      return new Set([node.name.text]);
    }
    if (FUNCTIONS.has(node.kind)) {
      return new Set([
        ...node.parameters.flatMap((parameter) => namesOf(parameter.name)),
        ...(node.kind === SyntaxKind.FunctionExpression && node.name !== undefined ? [node.name.text] : []),
        ...(node.body === undefined ? [] : hoistedVars(node.body)),
      ]);
    }
    return undefined;
  };

  const isFree = (name, scopes) => !scopes.some((scope) => scope.has(name));

  /** Whether `node` is a global object, or a property reached from one. */
  const isGlobalRooted = (node, scopes) => {
    const one = unwrap(node);
    if (one.kind === SyntaxKind.Identifier) return GLOBAL_NAMES.has(one.text) && isFree(one.text, scopes);
    if (!isMember(one)) return false;
    const owner = unwrap(one.expression);
    // `document` is not checked for shadowing: a local `document` is a real Document in practice.
    if (memberName(one) === "defaultView" && owner.kind === SyntaxKind.Identifier && owner.text === "document") {
      return true;
    }
    return isGlobalRooted(owner, scopes);
  };

  /** Whether writing to `target` writes a property of a global object. */
  const isGlobalPropertyWrite = (target, scopes) => {
    const one = unwrap(target);
    return isMember(one) && isGlobalRooted(one.expression, scopes);
  };

  /** The places an assignment writes: the target itself, or each target of a destructuring. */
  const targetsOf = (target) => {
    const one = unwrap(target);
    if (one.kind === SyntaxKind.ArrayLiteralExpression) return one.elements.flatMap(targetsOf);
    if (one.kind === SyntaxKind.ObjectLiteralExpression) {
      return one.properties.flatMap((property) =>
        property.kind === SyntaxKind.PropertyAssignment
          ? targetsOf(property.initializer)
          : property.kind === SyntaxKind.SpreadAssignment
            ? targetsOf(property.expression)
            : [],
      );
    }
    if (one.kind === SyntaxKind.SpreadElement) return targetsOf(one.expression);
    // `[a = 1] = x`: the default is on the right of an `=` inside the pattern.
    if (one.kind === SyntaxKind.BinaryExpression && one.operatorToken.kind === SyntaxKind.EqualsToken) {
      return targetsOf(one.left);
    }
    return [one];
  };

  const writesOf = (file) => {
    const found = [];
    const add = (node, form) =>
      found.push({ line: file.text.slice(0, node.getStart(file)).split("\n").length, form });

    const check = (node, scopes) => {
      if (
        node.kind === SyntaxKind.BinaryExpression &&
        node.operatorToken.kind >= SyntaxKind.FirstAssignment &&
        node.operatorToken.kind <= SyntaxKind.LastAssignment
      ) {
        const operator = file.text.slice(node.operatorToken.getStart(file), node.operatorToken.end);
        for (const target of targetsOf(node.left)) {
          if (isGlobalPropertyWrite(target, scopes)) add(node, operator);
        }
      } else if (
        (node.kind === SyntaxKind.PrefixUnaryExpression || node.kind === SyntaxKind.PostfixUnaryExpression) &&
        (node.operator === SyntaxKind.PlusPlusToken || node.operator === SyntaxKind.MinusMinusToken)
      ) {
        if (isGlobalPropertyWrite(node.operand, scopes)) {
          add(node, node.operator === SyntaxKind.PlusPlusToken ? "++" : "--");
        }
      } else if (node.kind === SyntaxKind.DeleteExpression) {
        if (isGlobalPropertyWrite(node.expression, scopes)) add(node, "delete");
      } else if (
        (node.kind === SyntaxKind.ForInStatement || node.kind === SyntaxKind.ForOfStatement) &&
        node.initializer.kind !== SyntaxKind.VariableDeclarationList
      ) {
        for (const target of targetsOf(node.initializer)) {
          if (isGlobalPropertyWrite(target, scopes)) {
            add(node, node.kind === SyntaxKind.ForInStatement ? "for...in" : "for...of");
          }
        }
      } else if (node.kind === SyntaxKind.CallExpression) {
        const callee = unwrap(node.expression);
        const owner = isMember(callee) ? unwrap(callee.expression) : undefined;
        const method = isMember(callee) ? memberName(callee) : undefined;
        if (owner?.kind !== SyntaxKind.Identifier || method === undefined) return;
        if (owner.text === "Symbol" && method === "for") {
          add(node, "Symbol.for");
        } else if (
          WRITING_CALLS[owner.text]?.has(method) &&
          node.arguments[0] !== undefined &&
          isGlobalRooted(node.arguments[0], scopes)
        ) {
          add(node, `${owner.text}.${method}`);
        }
      }
    };

    const visit = (node, scopes) => {
      const own = scopeOf(node);
      const inner = own === undefined ? scopes : [...scopes, own];
      check(node, inner);
      node.forEachChild((child) => visit(child, inner));
    };
    visit(file, []);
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
