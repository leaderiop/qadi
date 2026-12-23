/**
 * The one named-region parser of the repository (LEARN-02).
 *
 * A region is the lines between `// <prefix>: <name>` and `// <prefix>: end`. The landing
 * mirror reads `landing-sample` regions, the walkthrough's `Excerpt.astro` and step 29 read
 * `docs-excerpt` regions, and all three read them through this one function so the grammar
 * cannot drift between them. A marker is found at any indentation (a region may sit inside a
 * function body); the lines keep theirs for the caller to `dedent`.
 */

/**
 * The regions of `text` marked with `prefix`: name to `{ first, last, lines }`, `first` and
 * `last` the 1-based lines between the markers (the markers are not part of a region), and
 * `problems` as `[tag] name` strings, tag one of `empty-region`, `duplicate-region`,
 * `unterminated`, `unopened-region` (an `end` with no open region, named by its line) and `nested-region` (a start marker while a region is open; the inner one
 * is reported and not recorded).
 */
export const codeRegions = (text, prefix) => {
  const head = `// ${prefix}: `;
  const regions = new Map();
  const problems = [];
  let open = null;
  for (const [index, line] of text.split("\n").entries()) {
    const trimmed = line.trim();
    if (!trimmed.startsWith(head)) {
      if (open !== null) open.lines.push(line);
      continue;
    }
    const name = trimmed.slice(head.length);
    if (name === "end") {
      if (open === null) {
        problems.push(`[unopened-region] line ${index + 1}`);
        continue;
      }
      if (open.lines.length === 0) problems.push(`[empty-region] ${open.name}`);
      else if (regions.has(open.name)) problems.push(`[duplicate-region] ${open.name}`);
      else regions.set(open.name, { first: open.first, last: index, lines: open.lines });
      open = null;
    } else if (/^\S+$/.test(name)) {
      if (open !== null) problems.push(`[nested-region] ${name}`);
      else open = { name, first: index + 2, lines: [] };
    } else if (open !== null) open.lines.push(line);
  }
  if (open !== null) problems.push(`[unterminated] ${open.name}`);
  return { regions, problems };
};

/** `lines` without their common leading whitespace; blank lines neither count nor change. */
export const dedent = (lines) => {
  const indents = lines.filter((l) => l.trim() !== "").map((l) => /^[ \t]*/.exec(l)[0].length);
  const cut = indents.length === 0 ? 0 : Math.min(...indents);
  return lines.map((l) => (l.trim() === "" ? "" : l.slice(cut)));
};
