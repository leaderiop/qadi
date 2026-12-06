/**
 * Reads what the island's stylesheet text declares for a selector.
 *
 * A small text parser over the shipped string, not happy-dom's CSSOM: the assertion is on what the
 * island ships, and happy-dom does not apply an adopted sheet to computed styles, so a computed
 * value would say nothing here. Computed values in a real browser are plan 28's Chromium check.
 *
 * It reads top-level rules and one level of `@media`; any other at-rule (`@keyframes`) is skipped,
 * comments are ignored, a selector list is split on its top-level commas, and a later declaration
 * of the same property wins, as it does in the cascade for equal specificity.
 */

interface Block {
  readonly prelude: string;
  readonly body: string;
}

const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The `{ … }` blocks at the top level of `css`, each with the text before it. */
const blocksOf = (css: string): ReadonlyArray<Block> => {
  const blocks: Array<Block> = [];
  let depth = 0;
  let prelude = "";
  let body = "";
  for (const character of css) {
    if (character === "{") {
      depth += 1;
      if (depth === 1) continue;
    } else if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        blocks.push({ prelude: squash(prelude), body });
        prelude = "";
        body = "";
        continue;
      }
    }
    if (depth === 0) prelude += character;
    else body += character;
  }
  return blocks;
};

/** Splits on `separator` where no parenthesis or bracket is open. */
const splitTopLevel = (text: string, separator: string): ReadonlyArray<string> => {
  const parts: Array<string> = [];
  let depth = 0;
  let current = "";
  for (const character of text) {
    if (character === "(" || character === "[") depth += 1;
    else if (character === ")" || character === "]") depth -= 1;
    if (character === separator && depth === 0) {
      parts.push(current);
      current = "";
    } else current += character;
  }
  parts.push(current);
  return parts;
};

const declarationsIn = (body: string): ReadonlyArray<readonly [string, string]> =>
  splitTopLevel(body, ";").flatMap((declaration) => {
    const at = declaration.indexOf(":");
    if (at < 0) return [];
    const name = declaration.slice(0, at).trim();
    return name === "" ? [] : [[name, squash(declaration.slice(at + 1))] as const];
  });

/**
 * The declarations the stylesheet makes for exactly `selector`: a rule whose selector list
 * names it, outside any at-rule, or inside the one `options.media` or `options.container` names (an
 * `@container` rule, which happy-dom evaluates no more than a media query).
 *
 * An absent selector answers an empty map.
 */
export const declarationsOf = (
  css: string,
  selector: string,
  options: { readonly media?: string; readonly container?: string } = {},
): ReadonlyMap<string, string> => {
  const wanted = squash(selector);
  const [atRule, condition] =
    options.container !== undefined ? ["@container", options.container] : ["@media", options.media];
  const top = blocksOf(stripComments(css));
  const scope: ReadonlyArray<Block> =
    condition === undefined
      ? top.filter((block) => !block.prelude.startsWith("@"))
      : top
          .filter(
            (block) => block.prelude.startsWith(atRule) && squash(block.prelude.slice(atRule.length)) === squash(condition),
          )
          .flatMap((block) => blocksOf(block.body));
  const found = new Map<string, string>();
  for (const block of scope) {
    if (!splitTopLevel(block.prelude, ",").some((item) => squash(item) === wanted)) continue;
    for (const [name, value] of declarationsIn(block.body)) found.set(name, value);
  }
  return found;
};
