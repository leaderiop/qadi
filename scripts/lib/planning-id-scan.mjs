/**
 * The title and comment scans behind `scripts/check-house-style.mjs`'s `[no-planning-id]` rule and
 * its `[no-planning-id-self-check]`: which test titles and which comments carry a phase decision id
 * (`D-04`, `D-11-g`).
 *
 * It is one module so the rule and its self-check read titles the same way; a scanner that
 * silently stopped matching would let every title through, which is why the gate runs it on
 * built-in samples every run.
 *
 * A title is the first argument of `describe`, `it`, `test`, `bench` or `suite`, after any chain
 * of `.name` and `.name(…)` segments (`.effect.prop`, `.skipIf(c)`, `.for(rows)`, `.each(table)`),
 * and after a tagged-template table (`` .each`a | b` ``), when that argument starts with a quote;
 * or, when the chain's last call holds what its own regex could not span (a paren inside a
 * string, as in `.each([")"])`), the first argument of the call that follows it. The whole
 * argument expression is tested, so a template literal is read through its `${…}` parts (a
 * quoted id inside an interpolation counts) and a concatenation is read in full. In a `.feature`
 * file a title is a `Feature:`, `Rule:`, `Scenario:` or `Scenario Outline:` line.
 *
 * Limits: a title held in a variable (`it(name, …)`), a value a template interpolates from a
 * table (`${row.id}` with `id: "D-04"` written elsewhere), and a regex literal holding a quote
 * inside an argument list are not read. A head inside a comment or a string is read like any other.
 *
 * A comment is a `//` or `/* … *\/` comment outside every string and template literal, or, in a
 * `.feature` file, a line whose first token is `#`. A regex literal holding a quote can make the
 * comment scan read a string as code or code as a string; none of the scanned files holds one.
 */

/** A phase decision id: word-bounded, one to three digits, an optional lower-case letter. */
export const PLANNING_ID = /\bD-\d{1,3}[a-z]?\b/;

// The chain's call segments span one level of parentheses; a deeper one falls to the next-call
// fallback below, which skips the bracket group whole.
const HEAD = /(?<![.\w$])(?:describe|it|test|bench|suite)(?:\.\w+(?:\([^()]*\))?)*\s*(?=[(`])/g;

const FEATURE_TITLE = /^\s*(?:Feature|Rule|Scenario Outline|Scenario):/;

/** The index just past the comment starting at `i`, or `i` when none starts there. */
const skipComment = (text, i) => {
  if (text.startsWith("//", i)) {
    const end = text.indexOf("\n", i);
    return end < 0 ? text.length : end;
  }
  if (text.startsWith("/*", i)) {
    const end = text.indexOf("*/", i + 2);
    return end < 0 ? text.length : end + 2;
  }
  return i;
};

/** The index just past the string or template literal opening at `i`. */
const skipString = (text, i) => {
  const quote = text[i];
  let j = i + 1;
  while (j < text.length) {
    const c = text[j];
    if (c === "\\") j += 2;
    else if (c === quote) return j + 1;
    else if (quote === "`" && c === "$" && text[j + 1] === "{") j = skipBalanced(text, j + 1);
    else j += 1;
  }
  return text.length;
};

/**
 * The index just past the bracket group opening at `i`, or, when `stopAtComma` is set, the index
 * of the first `,` or closing bracket that ends the argument opened just before `i`.
 */
const skipBalanced = (text, i, stopAtComma = false) => {
  let depth = stopAtComma ? 0 : 1;
  let j = stopAtComma ? i : i + 1;
  while (j < text.length) {
    const c = text[j];
    if (c === '"' || c === "'" || c === "`") j = skipString(text, j);
    else if (text.startsWith("//", j) || text.startsWith("/*", j)) j = skipComment(text, j);
    else if (c === "(" || c === "[" || c === "{") {
      depth += 1;
      j += 1;
    }
    else if (c === ")" || c === "]" || c === "}") {
      if (stopAtComma && depth === 0) return j;
      depth -= 1;
      j += 1;
      if (depth === 0 && !stopAtComma) return j;
    } else if (c === "," && stopAtComma && depth === 0) return j;
    else j += 1;
  }
  return text.length;
};

/** The index of the first token at or after `i`, past whitespace and comments. */
const skipBlank = (text, i) => {
  let j = i;
  for (;;) {
    while (j < text.length && /\s/.test(text[j])) j += 1;
    const next = skipComment(text, j);
    if (next === j) return j;
    j = next;
  }
};

/** The `{ start, end }` of the argument opening at `i` when it starts with a quote, else null. */
const quotedArgument = (text, i) => {
  const start = skipBlank(text, i);
  const c = text[start];
  return c === '"' || c === "'" || c === "`" ? { start, end: skipBalanced(text, start, true) } : null;
};

/**
 * Each comment line in `text` that carries a planning id, as `{ line, comment }` with a 1-based line.
 *
 * @param {string} fileName decides the form: `.feature` is read by line, anything else as source
 * @param {string} text
 * @returns {{ line: number, comment: string }[]}
 */
export const planningIdComments = (fileName, text) => {
  const lines = text.split(/\r?\n/);
  if (fileName.endsWith(".feature")) {
    return lines.flatMap((line, index) =>
      /^\s*#/.test(line) && PLANNING_ID.test(line) ? [{ line: index + 1, comment: line.trim() }] : [],
    );
  }
  const hits = new Map();
  const lineAt = (index) => text.slice(0, index).split("\n").length;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '"' || c === "'" || c === "`") {
      i = skipString(text, i);
      continue;
    }
    const end = skipComment(text, i);
    if (end === i) {
      i += 1;
      continue;
    }
    const first = lineAt(i);
    text
      .slice(i, end)
      .split("\n")
      .forEach((part, offset) => {
        if (PLANNING_ID.test(part) && !hits.has(first + offset)) hits.set(first + offset, lines[first + offset - 1].trim());
      });
    i = end;
  }
  return [...hits].map(([line, comment]) => ({ line, comment }));
};

/**
 * Each test title in `text` that carries a planning id, as `{ line, title }` with a 1-based line.
 *
 * @param {string} fileName decides the form: `.feature` is read by line, anything else as source
 * @param {string} text
 * @returns {{ line: number, title: string }[]}
 */
export const planningIdTitles = (fileName, text) => {
  if (fileName.endsWith(".feature")) {
    return text
      .split(/\r?\n/)
      .flatMap((line, index) =>
        FEATURE_TITLE.test(line) && PLANNING_ID.test(line) ? [{ line: index + 1, title: line.trim() }] : [],
      );
  }
  const lineAt = (index) => text.slice(0, index).split("\n").length;
  const hits = [];
  for (const head of text.matchAll(HEAD)) {
    let call = head.index + head[0].length;
    // A tagged-template table (`` it.each`a | b`(title, …) ``) sits between the chain and the call.
    if (text[call] === "`") call = skipBlank(text, skipString(text, call));
    if (text[call] !== "(") continue;
    const open = call + 1;
    // Not a title there: `.each(table)(title)` and `.layer(layer)(title)` carry it in the next call.
    let argument = quotedArgument(text, open);
    if (argument === null) {
      let after = skipBlank(text, skipBalanced(text, open - 1));
      if (text[after] === "`") after = skipBlank(text, skipString(text, after));
      if (text[after] === "(") argument = quotedArgument(text, after + 1);
    }
    if (argument === null) continue;
    const title = text.slice(argument.start, argument.end);
    if (PLANNING_ID.test(title)) hits.push({ line: lineAt(argument.start), title: title.trim() });
  }
  return hits;
};
