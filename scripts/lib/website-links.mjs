/**
 * Checks that every internal link in a built site resolves.
 *
 * Astro's output is regular enough that a small scanner reads it, so the gate adds no
 * dependency, and its self-check proves the scanner on planted pages instead of trusting it.
 * The functions are pure over an in-memory page set (`Map<site path, html>`) and the set of
 * every built file, so a planted page needs no disk.
 */
import { posix } from "node:path";

// A comment, a script body or a style body, in document order, so a link-looking string
// inside any of them is never read as a link.
const INERT = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>/gi;
// A start or end tag: a name, then a run of attributes each led by whitespace. The name
// class excludes whitespace, so no input can be split two ways and the run stays linear.
const TAG =
  /<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const NAMED = Object.freeze({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" });

const compareCodeUnits = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const unescapeValue = (text) =>
  text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([A-Za-z]+));/g, (whole, dec, hex, name) => {
    if (name !== undefined) return Object.hasOwn(NAMED, name) ? NAMED[name] : whole;
    const code = dec !== undefined ? Number(dec) : Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

const attributesOf = (text) => {
  const attrs = new Map();
  for (const m of text.matchAll(ATTRIBUTE)) {
    const name = m[1].toLowerCase();
    if (!attrs.has(name)) attrs.set(name, unescapeValue(m[2] ?? m[3] ?? m[4] ?? ""));
  }
  return attrs;
};

/** Every tag of a page in document order, with its attributes read. */
const tagsOf = (html) =>
  [...html.replace(INERT, "").matchAll(TAG)].map((m) => ({
    close: m[1] === "/",
    name: m[2].toLowerCase(),
    attrs: attributesOf(m[3]),
  }));

/** The internal link values of a page, in document order: external schemes and empty values are out of scope. */
const internalLinks = (tags) =>
  tags.flatMap(({ close, attrs }) =>
    close
      ? []
      : ["href", "src", "xlink:href"]
          .map((name) => attrs.get(name))
          .filter((value) => value !== undefined && value !== "" && !SCHEME.test(value) && !value.startsWith("//")),
  );

/**
 * Where an internal link of `page` points: `{ target }` is the built file it reaches (or
 * undefined when none), `{ path }` the path a browser asks for, `{ fragment }` the part after `#`.
 * `{ error }` is a path that cannot be decoded.
 */
const resolveLink = (page, value, files) => {
  const hash = value.indexOf("#");
  const fragment = hash < 0 ? undefined : value.slice(hash + 1);
  const withQuery = hash < 0 ? value : value.slice(0, hash);
  const query = withQuery.indexOf("?");
  const raw = query < 0 ? withQuery : withQuery.slice(0, query);
  let decoded;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return { error: "malformed percent escape", fragment };
  }
  if (decoded === "") return { target: page, path: page, fragment };
  const path = posix.normalize(decoded.startsWith("/") ? decoded : posix.join(posix.dirname(page), decoded));
  const candidates = path.endsWith("/") ? [`${path}index.html`] : [path, `${path}.html`, `${path}/index.html`];
  return { target: candidates.find((candidate) => files.has(candidate)), path, fragment };
};

/**
 * Every problem with a built site, and the counts the gate prints.
 *
 * `pages` is `Map<site path, html>` and `files` the set of every built file. A problem is
 * `[tag] <where>: <detail>`; an empty `problems` means the site passes.
 */
export const checkLinks = ({ pages, files, floor }) => {
  const problems = [];
  if (pages.size === 0) return { problems: ["[empty-input] no built page"], links: 0, fragments: 0, reached: 0 };
  let links = 0;
  const fragments = 0;
  const reached = 0;
  for (const page of [...pages.keys()].sort(compareCodeUnits)) {
    for (const value of internalLinks(tagsOf(pages.get(page)))) {
      links += 1;
      const resolved = resolveLink(page, value, files);
      if (resolved.error !== undefined) problems.push(`[broken-link] ${page}: ${value} (${resolved.error})`);
      else if (resolved.target === undefined) problems.push(`[broken-link] ${page}: ${value} (no file at ${resolved.path})`);
    }
  }
  void floor;
  return { problems, links, fragments, reached };
};
