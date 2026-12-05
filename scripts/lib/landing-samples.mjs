/**
 * Compares the homepage's rendered code samples with their compiled TypeScript mirror.
 *
 * A landing sample is rendered from tokens, so a compiler never sees it; its twin in
 * `apps/website/src/data/landing-samples.md` is compiled against the package roots, and
 * the compile proves nothing unless the twin is the same text as what the page renders.
 * Lines are compared by code point, index by index, with no Unicode normalization, so a
 * swapped line or a decomposed character fails; only trailing whitespace is ignored.
 */
import { extractCodeFences } from "./extract-code-fences.mjs";

const START = /^\/\/ landing-sample: (\S+)$/;
const END = "// landing-sample: end";

/** A rendered line's text: its tokens joined with no separator, trailing whitespace dropped. */
export const tokenText = (line) => line.t.map(([text]) => text).join("").trimEnd();

/**
 * The marked regions of every compiled fence of `source`, by name. A region is the lines
 * between `// landing-sample: <name>` and `// landing-sample: end`; everything outside the
 * markers is a prelude the page does not show.
 */
export const mirrorRegions = (source) => {
  const regions = new Map();
  const problems = [];
  for (const fence of extractCodeFences(source)) {
    let open = null;
    const close = () => {
      if (open.lines.length === 0) problems.push(`[empty-region] ${open.name}`);
      else if (regions.has(open.name)) problems.push(`[duplicate-region] ${open.name}`);
      else regions.set(open.name, open.lines);
      open = null;
    };
    for (const line of fence.source.split("\n")) {
      const trimmed = line.trim();
      const start = START.exec(trimmed);
      if (open !== null && trimmed === END) close();
      else if (start !== null && start[1] !== "end") {
        if (open !== null) problems.push(`[unterminated] ${open.name}`);
        open = { name: start[1], lines: [] };
      } else if (open !== null) open.lines.push(line.trimEnd());
    }
    if (open !== null) problems.push(`[unterminated] ${open.name}`);
  }
  return { regions, problems };
};

/**
 * Every disagreement between the mirror `source` and `samples` (an object from name to
 * rendered token lines); an empty array means they are the same text.
 */
export const compareLandingSamples = (source, samples) => {
  const { regions, problems } = mirrorRegions(source);
  const out = [...problems];
  for (const [name, sample] of Object.entries(samples)) {
    if (sample.length === 0) {
      out.push(`[empty-sample] ${name}`);
      continue;
    }
    const mirror = regions.get(name);
    if (mirror === undefined) {
      out.push(`[missing-region] ${name}`);
      continue;
    }
    const rendered = sample.map(tokenText);
    const at = rendered.findIndex((text, i) => i >= mirror.length || text !== mirror[i]);
    if (at !== -1 && at < mirror.length) {
      out.push(`[mismatch] ${name} line ${at + 1}: rendered "${rendered[at]}" ≠ mirror "${mirror[at]}"`);
    } else if (rendered.length !== mirror.length) {
      out.push(`[mismatch] ${name}: rendered ${rendered.length} line(s) ≠ mirror ${mirror.length}`);
    }
  }
  for (const name of regions.keys()) {
    if (!Object.hasOwn(samples, name)) out.push(`[unknown-region] ${name}`);
  }
  return out;
};
