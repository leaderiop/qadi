/**
 * Puts every Markdown table and inline diagram of a built docs page in its own focusable, named scroll box.
 *
 * It runs over the finished HTML because a Markdown table or a raw `<svg>` takes no attributes at authoring time, and it
 * needs no JavaScript in the browser. A diagram (an `svg` with `role="img"`, `width="100%"` and a `viewBox`) also never
 * renders below its viewBox width, and grows to 1.3 times it where the column has room, which takes its 10-unit text to
 * the 13px Label size. The box is named after its table caption, or after the heading it sits under.
 */
const PARTS = /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>|<table\b[\s\S]*?<\/table>|<svg\b[^>]*>[\s\S]*?<\/svg>/g;

const text = (html) => html.replace(/<[^>]*>/g, "").replaceAll('"', "&quot;").trim();

const box = (kind, name, content) =>
  `<div class="scroll-frame" tabindex="0" role="group" aria-label="${name === "" ? kind : `${kind}: ${name}`}">${content}</div>`;

export const frameScrollers = (html) => {
  let heading = "";
  return html.replace(PARTS, (match, inner) => {
    if (inner !== undefined) {
      heading = text(inner);
      return match;
    }
    if (match.startsWith("<table")) {
      return box("Table", text(/<caption\b[^>]*>([\s\S]*?)<\/caption>/.exec(match)?.[1] ?? "") || heading, match);
    }
    const [tag] = /^<svg\b[^>]*>/.exec(match);
    const width = /\bviewBox="0 0 ([\d.]+) /.exec(tag)?.[1];
    if (width === undefined || !tag.includes('role="img"') || !tag.includes('width="100%"')) return match;
    const sized = `style="min-width: ${width}px; max-width: ${Math.round(Number(width) * 1.3)}px"`;
    return box("Diagram", heading, match.replace(tag, tag.replace(/style="max-width: [^"]*"/, sized)));
  });
};
