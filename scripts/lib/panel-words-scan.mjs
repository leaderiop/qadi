/**
 * The dock panels' words rule's parse for `scripts/check-house-style.mjs`, run as a child process of it.
 *
 *   node scripts/lib/panel-words-scan.mjs <dir> <file>...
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
 * - the value of `aria-label`, `aria-description`, `title`, `placeholder`, `alt` or `label`, written as a string or as an
 *   expression that holds one of those literal forms.
 *
 * Not read: a string passed through a variable or a function (`{words.title}` is the model's, and so is a literal in a
 * helper), a `className` or `data-` value, and any attribute outside the six. What it reads is the syntax, so a line break
 * or a comment is not a way round it. The parent decides what a hit means and starts this through
 * `scripts/lib/typescript-server-child.mjs` under a timeout, as `renderer-sink-scan.mjs` is.
 */
import { join } from "node:path";
import { nameServerPids } from "./typescript-server-child.mjs";

const [dir, ...files] = process.argv.slice(2);
const ATTRIBUTES = new Set(["aria-label", "aria-description", "title", "placeholder", "alt", "label"]);
const hasLetter = (text) => /[A-Za-z]/.test(text);

try {
  if (dir === undefined || files.length === 0) {
    throw new Error("usage: panel-words-scan.mjs <dir> <file>...");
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

    const visit = (node) => {
      if (node.kind === SyntaxKind.JsxText) {
        if (hasLetter(node.text)) add(node, "JSX text");
      } else if (node.kind === SyntaxKind.JsxExpression) {
        const parent = node.parent;
        const isChild = parent !== undefined && (parent.kind === SyntaxKind.JsxElement || parent.kind === SyntaxKind.JsxFragment);
        if (isChild && node.expression !== undefined) {
          for (const literal of literalsOf(node.expression)) add(literal, "string child");
        }
      } else if (node.kind === SyntaxKind.JsxAttribute) {
        const name = node.name.kind === SyntaxKind.Identifier ? node.name.text : undefined;
        if (name !== undefined && ATTRIBUTES.has(name) && node.initializer !== undefined) {
          const value = node.initializer;
          const literals =
            value.kind === SyntaxKind.JsxExpression && value.expression !== undefined
              ? literalsOf(value.expression)
              : literalsOf(value);
          for (const literal of literals) add(literal, `\`${name}\``);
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
