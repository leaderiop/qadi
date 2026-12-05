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

const line = (text) => ({ t: [[text, "p"]] });
const fence = (body) => `\`\`\`typescript\n${body}\n\`\`\`\n`;
const region = (name, ...body) =>
  fence([`// landing-sample: ${name}`, ...body, "// landing-sample: end"].join("\n"));

/**
 * Planted inputs, each with the tag the problems must carry (`[]` for a control that must
 * pass); the website doc-example checker runs them every time, so a comparison that stops
 * refusing drift fails there rather than quietly passing the page.
 */
export const LANDING_SAMPLES_SELF_CHECK = Object.freeze([
  { label: "two equal lines", mirror: region("demo", "const a = 1;", "const b = 2;"), samples: { demo: [line("const a = 1;"), line("const b = 2;")] }, expect: [] },
  { label: "trailing whitespace on one side", mirror: region("demo", "const a = 1;"), samples: { demo: [line("const a = 1;  ")] }, expect: [] },
  { label: "one character changed", mirror: region("demo", "const a = 1;"), samples: { demo: [line("const a = 2;")] }, expect: "[mismatch]" },
  { label: "two lines swapped", mirror: region("demo", "const b = 2;", "const a = 1;"), samples: { demo: [line("const a = 1;"), line("const b = 2;")] }, expect: "[mismatch] demo line 1" },
  { label: "a region absent", mirror: fence("const a = 1;"), samples: { demo: [line("const a = 1;")] }, expect: "[missing-region]" },
  { label: "a region with no sample", mirror: region("demo", "const a = 1;") + region("extra", "const b = 2;"), samples: { demo: [line("const a = 1;")] }, expect: "[unknown-region]" },
  { label: "markers with nothing between them", mirror: region("demo"), samples: { demo: [line("const a = 1;")] }, expect: "[empty-region]" },
  { label: "no end marker", mirror: fence("// landing-sample: demo\nconst a = 1;"), samples: { demo: [line("const a = 1;")] }, expect: "[unterminated]" },
  // A precomposed and a decomposed é are different code points, and the comparison must say so.
  { label: "a decomposed character", mirror: region("demo", "café"), samples: { demo: [line("café")] }, expect: "[mismatch]" },
]);

/** The labels of the planted cases that were not judged as expected. */
export const runLandingSamplesSelfCheck = () =>
  LANDING_SAMPLES_SELF_CHECK.filter(({ mirror, samples, expect }) => {
    const problems = compareLandingSamples(mirror, samples);
    return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.includes(expect));
  }).map(({ label }) => label);
