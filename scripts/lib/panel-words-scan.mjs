/**
 * The dock panels' words rule's parse for `scripts/check-house-style.mjs`, run as a child process of it.
 *
 *   node scripts/lib/panel-words-scan.mjs [--module-consts] <dir> <file>...
 *
 * Reads each `<dir>/<file>` with TypeScript's own parse, through the `tsconfig.json` the parent wrote into `<dir>`, and
 * prints one line of JSON: for every file, in the order given, each place that writes an English word, as
 * `{ "line", "form" }`. A word is an ASCII letter in
 *
 * - JSX text (`<p>Access</p>`), the trimmed text of a text node, so punctuation and glyphs such as ` · `, `›` and `✓` are
 *   not words and neither is the whitespace between elements;
 * - a string or substitution-free template literal that is a JSX child (`{"Access"}`), directly or as a branch of a
 *   conditional, the right operand of `&&`, either operand of `||`, `??` or `+`, or parentheses (`{open ? "Hide" : "Show"}`), and the literal parts of a template
 *   with substitutions (`` {`Access ${n}`} ``);
 * - the value of `aria-label`, `aria-description`, `title`, `placeholder`, `alt`, `label` or a component's `group`, `all`, `heading` or `idLabel`, written as a string or as an
 *   expression that holds one of those literal forms.
 *
 * - with `--module-consts` (the parent passes it for `dock/`, every `.ts` and `.tsx` file there, and not for `state/`), a
 *   module-level `const` that is directly a string of letters only (`const LENS = "Lens"`), a word held in a name;
 * - in any file, a string or template that reads as a sentence or a label of several words (`isProse`), wherever it is: in a
 *   module-level const, an object, a `Match` arm, a function's return or a JSX attribute. A template reads as its text with each
 *   substitution one character. A string in a type position (`type K = "not keyable" | "x"`) is a type and is not read. The island's
 *   `state/` modules, which have no JSX, are read by this form alone.
 *
 * Not read: a one-word label held anywhere but a module-level const or the attributes above (by its text it is a key), a string
 * passed through a variable or a function (`{words.title}` is the model's), a `className` or `data-` value, and any attribute
 * outside those. What it reads is the syntax, so a line break
 * or a comment is not a way round it. The parent decides what a hit means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `renderer-sink-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const args = process.argv.slice(2);
const moduleConsts = args[0] === "--module-consts";
const [dir, ...files] = moduleConsts ? args.slice(1) : args;
const ATTRIBUTES = new Set(["aria-label", "aria-description", "title", "placeholder", "alt", "label", "group", "all", "heading", "idLabel"]);
const hasLetter = (text) => /[A-Za-z]/.test(text);

/**
 * Whether `text` reads as a sentence or a label of several words: two or more parts split on whitespace, one of which is only
 * letters with the punctuation of prose around them (`not keyable`, `Outcome not yet reported.`, `(erased)` after a space). A class
 * list (`qd-button qd-button--on`), a selector, an id and a dotted name have a code character in every part, so they are not.
 * An Effect duration input (`3 seconds`) is a number and its unit, so it is not either. A one-word label is indistinguishable from a key by its text, so it is not read here.
 */
const isProse = (text) => {
  // An Effect duration input (`3 seconds`) is a number and its unit, which is code and not a word.
  if (/^\d+ (?:nanos|micros|millis|seconds|minutes|hours|days|weeks)$/.test(text.trim())) return false;
  const parts = text.trim().split(/\s+/);
  return parts.length >= 2 && parts.some((part) => /^\(?[A-Za-z]+[.,;:!?\u2026\u2014\u2019)]*$/.test(part));
};

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: panel-words-scan.mjs [--module-consts] <dir> <file>...");
  }
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");

  const wordsOf = (file) => {
    const found = [];
    const add = (node, form) =>
      found.push({ line: file.text.slice(0, node.getStart(file)).split("\n").length, form });

    // Every literal an expression can put in a child or an attribute: itself, a branch, an operand or a template's parts.
    const literalsOf = (node) => {
      switch (node.kind) {
        case SyntaxKind.StringLiteral:
        case SyntaxKind.NoSubstitutionTemplateLiteral:
          return hasLetter(node.text) ? [node] : [];
        case SyntaxKind.TemplateExpression:
          return [node.head, ...node.templateSpans.map((span) => span.literal)].some((part) => hasLetter(part.text)) ? [node] : [];
        // A type-level wrapper changes no text, so a word behind `as`, `satisfies`, `!` or an angle-bracket assertion is read as itself.
        case SyntaxKind.ParenthesizedExpression:
        case SyntaxKind.AsExpression:
        case SyntaxKind.SatisfiesExpression:
        case SyntaxKind.NonNullExpression:
        case SyntaxKind.TypeAssertionExpression:
          return literalsOf(node.expression);
        case SyntaxKind.ConditionalExpression:
          return [...literalsOf(node.whenTrue), ...literalsOf(node.whenFalse)];
        // Only an operator that can put its operand in the output is read: `&&` renders its right operand (its left is a
        // condition, as in `tab === "log" && <Panel />`); `||`, `??` and `+` can render either; a comparison renders neither.
        case SyntaxKind.BinaryExpression:
          if (node.operatorToken.kind === SyntaxKind.AmpersandAmpersandToken) return literalsOf(node.right);
          return [SyntaxKind.BarBarToken, SyntaxKind.QuestionQuestionToken, SyntaxKind.PlusToken].includes(node.operatorToken.kind)
            ? [...literalsOf(node.left), ...literalsOf(node.right)]
            : [];
        default:
          return [];
      }
    };

    const reported = new Set();
    const keyOf = (node) => `${node.getStart(file)}:${node.end}`;
    const addOnce = (node, form) => {
      reported.add(keyOf(node));
      add(node, form);
    };
    // The text a template reads as, each substitution standing for one word-less character.
    const textOfTemplate = (node) => [node.head.text, ...node.templateSpans.flatMap((span) => ["0", span.literal.text])].join("");
    const isTypeLiteral = (node) => node.parent !== undefined && node.parent.kind === SyntaxKind.LiteralType;
    // A module-level `const` that is directly a string (through a type-level wrapper): a word held in a name.
    const directString = (node) =>
      node.kind === SyntaxKind.ParenthesizedExpression ||
      node.kind === SyntaxKind.AsExpression ||
      node.kind === SyntaxKind.SatisfiesExpression ||
      node.kind === SyntaxKind.NonNullExpression
        ? directString(node.expression)
        : node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral
          ? node
          : undefined;
    if (moduleConsts) {
      for (const statement of file.statements) {
        if (statement.kind !== SyntaxKind.VariableStatement) continue;
        for (const declaration of statement.declarationList.declarations) {
          const literal = declaration.initializer === undefined ? undefined : directString(declaration.initializer);
          if (literal !== undefined && /^[A-Za-z]+$/.test(literal.text)) addOnce(literal, "module-level string const");
        }
      }
    }

    const visit = (node) => {
      // A string a JSX form already reported under its own name is not reported twice.
      if (
        !reported.has(keyOf(node)) &&
        !isTypeLiteral(node) &&
        (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral
          ? isProse(node.text)
          : node.kind === SyntaxKind.TemplateExpression && isProse(textOfTemplate(node)))
      ) {
        addOnce(node, "string that reads as a sentence");
      }
      if (node.kind === SyntaxKind.JsxText) {
        if (hasLetter(node.text)) add(node, "JSX text");
      } else if (node.kind === SyntaxKind.JsxExpression) {
        const parent = node.parent;
        const isChild = parent !== undefined && (parent.kind === SyntaxKind.JsxElement || parent.kind === SyntaxKind.JsxFragment);
        if (isChild && node.expression !== undefined) {
          for (const literal of literalsOf(node.expression)) addOnce(literal, "string child");
        }
      } else if (node.kind === SyntaxKind.JsxAttribute) {
        const name = node.name.kind === SyntaxKind.Identifier ? node.name.text : undefined;
        if (name !== undefined && ATTRIBUTES.has(name) && node.initializer !== undefined) {
          const value = node.initializer;
          const literals =
            value.kind === SyntaxKind.JsxExpression && value.expression !== undefined
              ? literalsOf(value.expression)
              : literalsOf(value);
          for (const literal of literals) addOnce(literal, `\`${name}\``);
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
      return wordsOf(file);
    });
    console.log(JSON.stringify(scanned));
  } finally {
    api.close();
  }
} catch (error) {
  process.stderr.write(String(error));
  process.exitCode = 1;
}
