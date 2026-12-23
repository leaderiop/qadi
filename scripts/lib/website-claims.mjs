/**
 * Checks that what the built website claims agrees with the repository.
 *
 * Phase 129 renders the facts from one reader, but a figure typed into any page, a docs page
 * included, is only caught by reading the text a visitor reads. The functions are pure over
 * an in-memory page set (`Map<site path, html>`), so a planted page needs no disk.
 */
import { LLMS_FILES, unfencedLines } from "./llms-txt.mjs";
import { formatNodeFloor } from "./website-facts.mjs";

// A comment, a script body, a style body or a template body, none of which a visitor reads.
const INERT =
  /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<template\b[^>]*>[\s\S]*?<\/template\s*>|<!doctype[^>]*>/gi;
// A start or end tag: a name, then a run of attributes each led by whitespace. The name
// class excludes whitespace, so no input can be split two ways and the run stays linear.
const TAG =
  /<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const BLOCK_TAGS = new Set(
  (
    "p li h1 h2 h3 h4 h5 h6 div section article aside header footer nav main ul ol dl dt dd table tr td th pre " +
    "blockquote figure figcaption summary details title button br hr"
  ).split(" "),
);
const BREAK = "\u0001";
const NAMED = Object.freeze({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " });

const compareCodeUnits = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const unescapeText = (text) =>
  text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([A-Za-z]+));/g, (whole, dec, hex, name) => {
    if (name !== undefined) return Object.hasOwn(NAMED, name) ? NAMED[name] : whole;
    const code = dec !== undefined ? Number(dec) : Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

/** Text as a visitor reads it: entities unescaped, whitespace collapsed. */
const normalize = (text) => unescapeText(text).replace(/\s+/g, " ").trim();

// A meta tag whose content a search result or a link preview shows as the page's claim.
const isDescription = (attrs) =>
  attrs.get("name") === "description" ||
  attrs.get("name") === "twitter:description" ||
  attrs.get("name") === "twitter:title" ||
  attrs.get("property") === "og:description" ||
  attrs.get("property") === "og:title";
// An attribute whose value a reader, a screen reader or a hover shows as the page's words.
const TEXT_ATTRIBUTES = ["alt", "aria-label", "title"];

const attributesOf = (text) => {
  const attrs = new Map();
  for (const m of text.matchAll(ATTRIBUTE)) {
    const name = m[1].toLowerCase();
    if (!attrs.has(name)) attrs.set(name, m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
};

/**
 * The visible text of one page as normalized blocks, in document order.
 *
 * A block is the text between block-level tags; an inline tag becomes a space, so a label and
 * a value in sibling spans read as two words (`joinInline` drops the space instead, so a word
 * split by a tag reads whole). Each description or title a page gives a search result or link
 * preview is a block of its own at its place; each `alt`, `aria-label` or `title` attribute is a
 * block after the body, so the text of a tag with one never cuts the paragraph around it in two.
 */
export const visibleBlocks = (html, joinInline = false) => {
  const extra = [];
  const body = html
    .replace(INERT, " ")
    .replace(TAG, (_whole, close, name, attrText) => {
      const tag = name.toLowerCase();
      const attrs = close === "" ? attributesOf(attrText) : new Map();
      if (tag === "meta" && isDescription(attrs)) return `${BREAK}${attrs.get("content") ?? ""}${BREAK}`;
      for (const attribute of TEXT_ATTRIBUTES) if (attrs.has(attribute)) extra.push(attrs.get(attribute));
      return BLOCK_TAGS.has(tag) ? BREAK : joinInline ? "" : " ";
    })
    .split(BREAK);
  return [...body, ...extra].map(normalize).filter((block) => block !== "");
};

const UNITS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = { twenty: 20, thirty: 30, forty: 40 };
// Zero to forty-nine: the highest figure the site states is the gate count.
const WORDS = new Map(UNITS.map((word, value) => [word, value]));
for (const [tens, base] of Object.entries(TENS)) {
  WORDS.set(tens, base);
  for (const unit of UNITS.slice(1, 10)) WORDS.set(`${tens}-${unit}`, base + UNITS.indexOf(unit));
}
// Longer words first, so "forty-nine" is read whole and "seventeen" is not read as "seven".
export const NUMBER = `\\d+|${[...WORDS.keys()].sort((a, b) => b.length - a.length || compareCodeUnits(a, b)).join("|")}`;
export const valueOf = (raw) => (/^\d+$/.test(raw) ? Number(raw) : WORDS.get(raw.toLowerCase()));

// The check marks a page may not carry: the code points, not one spelling of them. A browser decodes `&#x02713;`,
// `&#010003;` and `&#10003` (no semicolon) to the same mark as `✓`, and a stylesheet can paint one with `content: "\2713"`.
const CHECK_POINTS = new Set([0x2705, 0x2611, 0x2713, 0x2714, 0x1f5f8, 0x1f5f9]);
const NUMERIC_REFERENCE = /&#(?:[xX]([0-9a-fA-F]+)|(\d+));?/g;
const CSS_ESCAPE = /\\0*(?:2705|2611|2713|2714|1f5f8|1f5f9)(?![0-9a-f])/i;

/** The first check mark `text` (HTML or text) writes as a character, a numeric reference or `&check;`, or `undefined`. */
export const findCheckMark = (text) => {
  for (const [whole, hex, decimal] of text.matchAll(NUMERIC_REFERENCE)) {
    if (CHECK_POINTS.has(hex === undefined ? Number.parseInt(decimal, 10) : Number.parseInt(hex, 16))) return whole;
  }
  for (const character of text) if (CHECK_POINTS.has(character.codePointAt(0) ?? 0)) return character;
  return /&(?:check|checkmark);/i.exec(text)?.[0];
};

/** The first check mark a stylesheet paints as a CSS escape (`content: "\2713"`), a literal one included, or `undefined`. */
export const findCssCheckMark = (css) => CSS_ESCAPE.exec(css)?.[0] ?? findCheckMark(css);

/**
 * The words the brand does not use outside the docs: each says a property the library cannot
 * prove by being wired and tested. Inflections are listed, not stemmed, so `compliance` alone
 * is not matched while `compliant` and the phrase `compliance-ready` are. A hyphen also matches
 * a space, so `battle tested` is `battle-tested`.
 */
export const BANNED_WORDS = Object.freeze([
  "compliant",
  "certified",
  "validated",
  "compliance-ready",
  "provably",
  "guarantee",
  "guarantees",
  "guaranteed",
  "guaranteeing",
  "bulletproof",
  "bullet-proof",
  "battle-tested",
  "certify",
  "certifies",
  "certifying",
]);
// A whole word, any case: a letter, digit or underscore on either side is part of another word.
const BANNED = BANNED_WORDS.map((word) => ({
  word,
  re: new RegExp(`(?<![\\p{L}\\p{N}_])${word.replace("-", "[- ]")}(?![\\p{L}\\p{N}_])`, "iu"),
}));

const count = (fact, raw, expected) => {
  const value = valueOf(raw);
  return { fact, value, expected, agrees: value === expected };
};

// The floor as the footer states it (`22.12`, a zero patch dropped) or whole (`22.12.0`).
// An application's own floor (`applicationNodeFloors`, the CLI's) is also a floor, but only on the pages of that
// package (`/docs/packages/<dir>/`): anywhere else a stale or copied floor must be the library's (LEARN-05).
const nodeLiteral = (raw, { nodeFloor, applicationNodeFloors = [] }, page = "") => {
  const expected = nodeFloor.slice(2);
  const agreesWith = (floor) => raw === floor.slice(2) || raw === formatNodeFloor(floor).slice(1);
  const own = applicationNodeFloors.filter(({ dir }) => page.startsWith(`/docs/packages/${dir}/`)).map(({ floor }) => floor);
  return { fact: "nodeFloor", value: raw, expected, agrees: [nodeFloor, ...own].some(agreesWith) };
};

// The noun a gate count is written with. Families two and three share it, so a figure family
// two leaves to "all N ..." is always one family three reads.
const GATE_NOUN = "gate(?:s| steps| gates)\\b";

/**
 * The shapes in which a page states a figure, each with the facts it is read against.
 *
 * A pattern is anchored to the words that make it a claim about Qadi, so an unrelated number
 * (an effect version, a history note) is not one.
 */
// The words that always lead a package figure picking a subset ("plus two packages", "start with 2 packages").
const PICK_LEAD = /\b(?:any|other|another|which|plus|at least|at most|just|only|or|start with|add|install|first|last|next) $/i;
// A determiner usually leads the total ("our 9 packages", "ships with 9 packages"); it picks a subset only when a
// restrictive clause follows the noun ("the two packages you need").
const TOTAL_LEAD = /\b(?:the|these|those|your|our|its|their|with|of) $/i;
const RESTRICTED = /^ (?:you|that|which|we|this|listed|below|above|here)\b/i;
const picksSubset = (m) => {
  const before = m.input.slice(0, m.index);
  return PICK_LEAD.test(before) || (TOTAL_LEAD.test(before) && RESTRICTED.test(m.input.slice(m.index + m[0].length)));
};
// The docs banner (NPMD-01) and the unreleased-package notice (NPMD-02), as a visitor reads them. A page that
// holds one and should not, or lacks one it owes, is a problem: the fact literals alone only judge a figure that
// is present, so a banner that vanished from the build would leave every one of them green.
const DOCS_BANNER = /These docs track main\. The last npm release is /;
const UNRELEASED_NOTICE = /is not on npm yet\. It ships in the next release/;
// Upgrading is one page split per version (D-34): its notice is owed under each `## <major>.<minor>` heading whose
// `<major>.<minor>.0` is newer than the last npm release, and under no other (D-35, `ReleaseStatus.astro`).
const UPGRADING_PAGE = "/docs/reference/upgrading/index.html";
const VERSION_HEADING = /<h2\b[^>]*>\s*(\d+)\.(\d+)\s*<\/h2>/g;
const isNewerThan = (major, minor, version) => {
  const [a, b, c] = version.split("-")[0].split(".").map(Number);
  return major !== a ? major > a : minor !== b ? minor > b : 0 > c;
};
/** One problem per version heading of the built Upgrading page whose notice disagrees with the last npm release. */
const upgradingProblems = (html, version) => {
  const headings = [...html.matchAll(VERSION_HEADING)];
  if (headings.length === 0) return [`[unreleased-notice] ${UPGRADING_PAGE}: the page has no version heading`];
  return headings.flatMap((heading, i) => {
    const end = headings[i + 1]?.index ?? html.indexOf("</main>", heading.index);
    const section = html.slice(heading.index + heading[0].length, end === -1 ? undefined : end);
    const label = `${heading[1]}.${heading[2]}`;
    const owed = isNewerThan(Number(heading[1]), Number(heading[2]), version);
    const notice = UNRELEASED_NOTICE.test(visibleBlocks(section, true).join("\n"));
    if (owed && !notice) return [`[unreleased-notice] ${UPGRADING_PAGE}: ${label} is not on npm and its notice is missing`];
    if (!owed && notice) return [`[unreleased-notice] ${UPGRADING_PAGE}: ${label} is on npm and carries the notice`];
    return [];
  });
};
const FAMILIES = [
  {
    // A figure after "merge gate" is a count only as "merge-gate steps N" or "merge gate N steps"; a figure
    // followed by any other word names one numbered gate.
    re: new RegExp(`\\bmerge[- ]gate (?:steps (${NUMBER})(?![\\w-]|\\.\\d)|(${NUMBER}) (?:steps|gates)\\b)`, "gi"),
    read: (m, facts) => [count("gateCount", m[1] ?? m[2], facts.gateCount)],
  },
  {
    re: new RegExp(`(?<![\\w.-])(?<!\\ball )(${NUMBER}) merge[- ]${GATE_NOUN}`, "gi"),
    read: (m, facts) => [count("gateCount", m[1], facts.gateCount)],
  },
  {
    re: new RegExp(`\\ball (${NUMBER}) (?:merge[- ])?${GATE_NOUN}`, "gi"),
    read: (m, facts) => [count("gateCount", m[1], facts.gateCount)],
  },
  {
    // shortcut: a bare "N gates" is a count only within five of the real one; a farther figure counts some other
    // gates (a docs example). Upgrade by anchoring it to a Qadi context if a stale count that far off is ever seen.
    re: new RegExp(`(?<![\\w.-])(?<!\\ball )(${NUMBER}) gates\\b`, "gi"),
    read: (m, facts) => {
      const read = count("gateCount", m[1], facts.gateCount);
      return Math.abs(read.value - facts.gateCount) <= 5 ? [read] : [];
    },
  },
  {
    // Not "N packages on npm": that one is a released count, read below.
    re: new RegExp(`(?<![\\w.-])(${NUMBER}) (?:public )?packages\\b(?! (?:are )?on npm)`, "gi"),
    // After a word that picks a subset the figure is a subset, which is never above the count, so only a figure
    // above it is wrong there ("our twelve packages"); anywhere else it must be the count.
    // shortcut: a stale count below the real one, written as a subset ("just two packages"), passes, and a
    // subset lead outside the lists is read as a count. Upgrade when copy needs one of them.
    read: (m, facts) => {
      const read = count("packageCount", m[1], facts.packageCount);
      return picksSubset(m) && read.value <= facts.packageCount ? [] : [read];
    },
  },
  {
    re: new RegExp(`(?<![\\w.-])(${NUMBER}) of (${NUMBER}) (?:public )?packages (?:are )?on npm\\b`, "gi"),
    read: (m, facts) => [
      count("releasedCount", m[1], facts.releasedCount),
      count("packageCount", m[2], facts.packageCount),
    ],
  },
  {
    // Not preceded by "of ", so the "N of M" form above is not read a second time as "M on npm".
    re: new RegExp(`(?<![\\w.-])(?<!\\bof )(${NUMBER}) (?:public )?(?:packages )?(?:are )?on npm\\b`, "gi"),
    read: (m, facts) => [count("releasedCount", m[1], facts.releasedCount)],
  },
  {
    // The docs banner's count of changesets waiting for the next release (NPMD-01).
    re: new RegExp(`(?<![\\w.-])(${NUMBER}) pending changes?\\b`, "gi"),
    read: (m, facts) => [count("pendingChanges", m[1], facts.pendingChanges)],
  },
  {
    // A Qadi version is 0.X.Y after a word that makes it one; an unanchored 0.11.0, or one after a bare "release",
    // is history, so an upgrade note names an earlier release as "since 0.11.0". The docs banner states it as
    // "the last npm release is 0.X.Y" (NPMD-01).
    re: /(?<![\w.-])(?:v|version |Qadi (?:release |version )?|npm at |last npm release is |@qadi\/[a-z0-9-]+@[\^~]?)(0\.\d+\.\d+)(?!\w|\.\d)/gi,
    read: (m, facts) => [{ fact: "version", value: m[1], expected: facts.version, agrees: m[1] === facts.version }],
  },
  {
    // "pre-1.0" is true exactly while the shared version's major is 0: the landing derives it, and a page that types it
    // (the comparison's cells, the docs) is held to the same fact.
    re: /(?<![\w.-])pre-1\.0(?![\w-]|\.\d)/gi,
    read: (m, facts) => [{ fact: "version", value: "pre-1.0", expected: facts.version, agrees: facts.version.startsWith("0.") }],
  },
  {
    // `v0.X` not followed by another `.digit`, so it never re-reads the prefix of `v0.X.Y`.
    re: /(?<![\w.-])v(0\.\d+)(?!\w|\.\d)/gi,
    read: (m, facts) => {
      const expected = facts.version.split(".").slice(0, 2).join(".");
      return [{ fact: "version", value: m[1], expected, agrees: m[1] === expected }];
    },
  },
  {
    // A floor with an operator, or one precise to the minor: "Node 20" alone is a compatibility note.
    re: /(?<![\w.-])Node(?:\.js)?\s+(?:(?:>=|≥)\s*(\d+(?:\.\d+)*)|(\d+(?:\.\d+)+))(?!\w|\.\d)/g,
    read: (m, facts, page) => [nodeLiteral(m[1] ?? m[2], facts, page)],
  },
  {
    // "Node 22 or later" states a major floor, read against the floor's major.
    // shortcut: a compatibility note about another tool ("needs Node 18+") reads as Qadi's floor and is refused,
    // because a lower floor cannot be told from a stale one; reword it ("Node 18 is not supported"), or anchor
    // the form to "Qadi requires" if such notes become common.
    re: /(?<![\w.-])Node(?:\.js)?\s+(\d+)(?:\+| or (?:later|newer|above|higher)\b)/g,
    read: (m, facts) => {
      const expected = facts.nodeFloor.slice(2).split(".")[0];
      return [{ fact: "nodeFloor", value: m[1], expected, agrees: m[1] === expected }];
    },
  },
  {
    re: /(?<![\w.-])node@(?:>=|≥|\^|~)?(\d+(?:\.\d+)*)(?!\w|\.\d)/g,
    read: (m, facts, page) => [nodeLiteral(m[1], facts, page)],
  },
];

/**
 * Every fact literal in `text` (blocks joined by a newline) and those that disagree with the facts, as `[fact-literal]`
 * problems at their position. `page` is the path the problem names and the page the families read an own-package floor for.
 */
const factLiterals = (text, facts, page) => {
  const found = [];
  let literals = 0;
  for (const { re, read } of FAMILIES) {
    for (const m of text.matchAll(re)) {
      for (const { fact, value, expected, agrees } of read(m, facts, page)) {
        literals += 1;
        if (!agrees) {
          found.push({
            at: m.index,
            problem: `[fact-literal] ${page}: "${m[0]}" says ${value}, the facts say ${expected} (${fact})`,
          });
        }
      }
    }
  }
  return { found, literals };
};

/**
 * Every problem with a built site's claims, and the counts the gate prints.
 *
 * `pages` is `Map<site path, html>`, `facts` is `{ version, nodeFloor, packageCount,
 * releasedCount, gateCount, pendingChanges, unreleasedDirs, applicationNodeFloors? }` (a family reads the page's path too), `allowList` a set of whole sentences, and `floor` the fewest fact
 * literals a real scan reads. A problem is `[tag] <page>: <detail>`, sorted by page and then by
 * position, so two runs print alike.
 *
 * The landing page is required and the literals are floored, so a scan that read nothing of
 * the site's claims cannot report that they agree; an allow-list entry no sentence used is a
 * problem too, so a reworded sentence does not leave its shelter behind.
 */
export const checkClaims = ({ pages, facts, allowList, floor = 0 }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"], literals: 0, allowed: 0 };
  if (!pages.has("/index.html")) return { problems: ["[empty-input] no built landing page"], literals: 0, allowed: 0 };
  // An entry is one whole sentence as it renders, so it is read the way a page is, then compared exactly.
  const admitted = new Set([...allowList].map(normalize));
  const used = new Set();
  const problems = [];
  let literals = 0;
  let allowed = 0;
  const noticeDirs = new Set();
  let upgradingRead = false;
  for (const page of [...pages.keys()].sort(compareCodeUnits)) {
    const found = [];
    const blocks = visibleBlocks(pages.get(page));
    // The docs keep terms of art (the Clark-Wilson model's certified procedures), so the brand
    // rule is not held there.
    if (!page.startsWith("/docs/")) {
      // The same blocks read with no space at an inline tag: a word a tag splits ("compli<b>ant</b>") is
      // whole there. The two lists have one block each, because only the inline replacement differs.
      const joined = visibleBlocks(pages.get(page), true);
      let start = 0;
      for (const [i, block] of blocks.entries()) {
        const seen = new Set();
        for (const text of new Set([block, joined[i]])) {
          const hit = new Set();
          let offset = 0;
          // A word is read once per sentence text: the plain and the joined read of one sentence agree, but a
          // joined sentence that differs ("compli<b>ant</b>") is a new one, whatever its neighbours were.
          for (const sentence of text.split(/(?<=[.!?])\s+/)) {
            const words = BANNED.filter(({ word, re }) => !seen.has(`${word}\0${sentence}`) && re.test(sentence));
            if (words.length > 0 && admitted.has(sentence)) {
              allowed += 1;
              used.add(sentence);
            } else {
              for (const { word } of words) {
                found.push({ at: start + offset, problem: `[banned-phrase] ${page}: "${word}" in "${sentence}"` });
              }
            }
            for (const { word } of words) hit.add(`${word}\0${sentence}`);
            offset += sentence.length + 1;
          }
          for (const key of hit) seen.add(key);
        }
        start += block.length + 1;
      }
    }
    // Presence, derived from the facts: every docs page carries the banner exactly when changesets are pending, and
    // the notice stands on the pages of the packages the facts say are unreleased and on no other page.
    if (page.startsWith("/docs/")) {
      // The joined read, where an inline `<code>` leaves no space before the sentence's full stop.
      const text = visibleBlocks(pages.get(page), true).join("\n");
      const banner = DOCS_BANNER.test(text);
      if (facts.pendingChanges > 0 && !banner) {
        found.push({ at: 0, problem: `[docs-banner] ${page}: the banner is missing (${facts.pendingChanges} pending)` });
      } else if (facts.pendingChanges === 0 && banner) {
        found.push({ at: 0, problem: `[docs-banner] ${page}: the banner shows with nothing pending` });
      }
      if (page === UPGRADING_PAGE) {
        for (const problem of upgradingProblems(pages.get(page), facts.version)) found.push({ at: 0, problem });
        upgradingRead = true;
      }
      const dir = /^\/docs\/packages\/([^/]+)\//.exec(page)?.[1];
      const owed = dir !== undefined && facts.unreleasedDirs.includes(dir);
      if (owed) noticeDirs.add(dir);
      const notice = UNRELEASED_NOTICE.test(text);
      // Upgrading is judged per version above, not as a page of no package.
      if (page !== UPGRADING_PAGE && owed && !notice) {
        found.push({ at: 0, problem: `[unreleased-notice] ${page}: "${dir}" is unreleased and the page lacks its notice` });
      } else if (page !== UPGRADING_PAGE && !owed && notice) {
        found.push({ at: 0, problem: `[unreleased-notice] ${page}: the notice stands on a page of no unreleased package` });
      }
    }
    // A post is framed in its own time, so its figures are not held to today's facts.
    if (!page.startsWith("/blog/")) {
      // A newline, not a space, between blocks: no pattern or lead reads across a heading into its paragraph.
      const read = factLiterals(blocks.join("\n"), facts, page);
      literals += read.literals;
      found.push(...read.found);
    }
    found.sort((a, b) => a.at - b.at);
    problems.push(...found.map(({ problem }) => problem));
  }
  for (const dir of [...facts.unreleasedDirs].sort(compareCodeUnits)) {
    if (!noticeDirs.has(dir)) problems.push(`[unreleased-notice] "${dir}" is unreleased and no built docs page of it was read`);
  }
  if (!upgradingRead) problems.push(`[unreleased-notice] ${UPGRADING_PAGE} was not read, so its per-version notices are unchecked`);
  for (const sentence of [...admitted].sort(compareCodeUnits)) {
    if (!used.has(sentence)) problems.push(`[stale-allow] allow-list: "${sentence}" admitted no sentence`);
  }
  if (literals < floor) problems.push(`[claim-floor] read ${literals} fact literal(s), below the floor of ${floor}`);
  return { problems, literals, allowed };
};

const GATES = 7;
const FACTS = Object.freeze({
  version: "0.4.2",
  nodeFloor: ">=22.12.0",
  packageCount: 3,
  releasedCount: 2,
  gateCount: GATES,
  pendingChanges: 2,
  unreleasedDirs: Object.freeze(["new"]),
});
// What the docs build carries when changesets are pending (the banner), and on an unreleased package's pages.
// Written with the inline tags the real build emits, so a plain read that spaces them would miss the sentence.
const BANNER =
  "These docs track <code>main</code>. The last npm release is <code>0.4.2</code>; " +
  '<a href="/x"><code>2</code> pending changes</a> will ship in the next release.';
const NOTICE =
  "<code>@qadi/new</code> is not on npm yet. It ships in the next release of the Qadi packages; " +
  "until then the examples on this page track <code>main</code>.";
// Upgrading's notice, as `ReleaseStatus.astro` words it, and the page's version headings as Starlight emits them.
const UPGRADING_NOTICE =
  "<code>0.5.0</code> is not on npm yet. It ships in the next release of the Qadi packages; " +
  "until then the changes below describe <code>main</code>.";
const versionHeading = (version) => `<div class="sl-heading-wrapper level-h2"><h2 id="${version.replace(".", "")}">${version}</h2></div>`;
const upgrading = ({ newer = UPGRADING_NOTICE, older = "" } = {}) =>
  paragraphs(BANNER) +
  `<h2 id="how">How to read this page</h2><p>Newest first.</p>${versionHeading("0.5")}<p>${newer}</p>${versionHeading("0.4")}<p>${older}</p>`;
// A sentence that names a banned word to deny it: the one kind the allow-list admits.
const NEGATED = 'The gap between "wired" and "compliant" is exactly the gap this page is honest about.';
const page = (head, body) => `<html><head>${head}</head><body>${body}</body></html>`;
const paragraphs = (...texts) => texts.map((text) => `<p>${text}</p>`).join("");
// The control: every form the checks must accept, and every look-alike they must leave alone.
const CONTROL_HEAD = '<title>Qadi</title><meta name="description" content="3 packages">';
const CONTROL_BODY =
  paragraphs(
    "3 packages",
    "2 of 3 packages on npm",
    "2 on npm at 0.4.2",
    "v0.4.2",
    "version 0.4.2",
    "@qadi/core@0.4.2",
    "v0.4",
    "Node ≥22.12",
    "Node &gt;=22.12.0",
    `merge gate ${GATES} steps`,
    `merge-gate steps ${GATES}`,
    `${GATES} merge-gate steps`,
    `all ${GATES} gates`,
    `${GATES} gates`,
    "Qadi 0.4.2",
    "@qadi/core@^0.4.2",
    `all ${GATES} merge-gate steps`,
    "seven merge-gate steps",
    "compliance",
    "Install the two packages you need",
    "Add the core plus two packages for http",
    "at least two packages, or just two packages, or one or two packages",
    "Start with 2 packages",
    `merge gate ${GATES + 1} builds the site`,
    "Requires Node 22 or later",
    "Node 20 is not supported",
    "release 0.11.0 changed the default",
    "Qadi is pre-1.0",
    "The last npm release is 0.4.2; 2 pending changes will ship in the next release.",
  ) +'<p>A <b>com</b>mon <img alt="A diagram of the flow" src="/x.png"></p><script>var a = "compliant 99 packages";</script>';
const site = ({
  head = "",
  body = "",
  compliance = NEGATED,
  docs = paragraphs(BANNER, "A term of art: guarantee."),
  unreleased = paragraphs(BANNER, NOTICE),
  released = paragraphs(BANNER),
  upgradingHtml = upgrading(),
} = {}) =>
  new Map(
    Object.entries({
      "/index.html": page(CONTROL_HEAD + head, CONTROL_BODY + body),
      "/compliance/index.html": page("", `<p class="section-lede">${compliance}</p>`),
      "/docs/x/index.html": page("", docs),
      "/docs/packages/new/index.html": page("", unreleased),
      "/docs/packages/old/index.html": page("", released),
      [UPGRADING_PAGE]: page("", upgradingHtml),
      "/blog/x/index.html": page("", paragraphs("99 packages")),
      "/empty/index.html": page("", ""),
    }),
  );
const planted = (label, expect, patch, allowList = new Set([NEGATED]), floor = 1, facts = FACTS) => ({
  label,
  input: { pages: patch === null ? new Map() : patch instanceof Map ? patch : site(patch), facts, allowList, floor },
  expect,
});
const without = (path) => {
  const pages = site();
  pages.delete(path);
  return pages;
};
const withText = (...texts) => ({ body: paragraphs(...texts) });
// An application with its own floor (the CLI's), and the site with `texts` added as the docs page at `path`.
const CLI_FLOOR_FACTS = { ...FACTS, applicationNodeFloors: [{ name: "@fx/cli", dir: "cli", floor: ">=22.19.0" }] };
const withDocsPage = (path, ...texts) => site().set(path, page("", paragraphs(BANNER, ...texts)));
// The landing's two gate counts as the build emits them (Status.astro's `merge gate` pair and Proof.astro's
// `merge-gate steps` bar, LAND-03), copied from `apps/website/dist/index.html`: a spaced read of either is the text family
// one matches, and a paraphrase of the markup would pass without ever reading the real one.
const STATUS_PAIR = (n) =>
  `<span style="font-size:13px;color:var(--footnote);">merge gate</span><span style="font-size:13px;color:var(--parchment-dim);">${n} steps</span>`;
const PROOF_BAR = (n) =>
  `<span class="mono" style="font-size:13px;color:var(--testimony-bright);">merge-gate steps</span><span class="mono" style="font-size:13px;color:var(--parchment-dim);">${n}</span>`;
const withMarkup = (markup) => ({ body: `<div>${markup}</div>` });

/**
 * One control that must pass and the planted pages, each with the tag the problems must
 * carry; the gate runs them every time, so a check that stops refusing a bad claim fails
 * there rather than quietly passing the site.
 */
export const CLAIMS_SELF_CHECK = Object.freeze([
  planted("every claim agrees", [], {}),
  planted("one package too many", "[fact-literal]", withText("4 packages")),
  planted("a package count in words", "[fact-literal]", withText("four packages")),
  planted("a released count off by one", "[fact-literal]", withText("3 on npm")),
  planted("a total off by one in a released count", "[fact-literal]", withText("2 of 4 packages on npm")),
  planted("a patch off by one", "[fact-literal]", withText("v0.4.3")),
  planted("a version after the word", "[fact-literal]", withText("version 0.4.1")),
  planted("a version after the product name", "[fact-literal]", withText("Qadi 0.3.0")),
  planted("a version after a range prefix", "[fact-literal]", withText("@qadi/core@^0.3.0")),
  planted("a gate count with no all or merge", "[fact-literal]", withText(`${GATES + 1} gates`)),
  planted("a gate count in words with no all or merge", "[fact-literal]", withText("eight gates")),
  planted("a minor off by one", "[fact-literal]", withText("v0.5")),
  planted("pre-1.0 once the version's major is not 0", '[fact-literal] /index.html: "pre-1.0"', {}, undefined, 1, { ...FACTS, version: "1.0.0" }),
  planted("a pending count off by one", "[fact-literal]", withText("3 pending changes")),
  planted("a pending count in words", "[fact-literal]", withText("one pending change")),
  planted("a release version after last npm release is", "[fact-literal]", withText("The last npm release is 0.4.1")),
  planted("a docs page without the banner", "[docs-banner]", { docs: paragraphs("A term of art: guarantee.") }),
  planted("the banner on a build with nothing pending", "[docs-banner]", {}, undefined, 1, { ...FACTS, pendingChanges: 0 }),
  planted("an unreleased package's page without its notice", "[unreleased-notice]", { unreleased: paragraphs(BANNER) }),
  planted("the notice on a released package's page", "[unreleased-notice]", { released: paragraphs(BANNER, NOTICE) }),
  planted("the notice on a docs page of no package", "[unreleased-notice]", { docs: paragraphs(BANNER, NOTICE) }),
  planted("an unreleased package with no built page", "[unreleased-notice]", {}, undefined, 1, { ...FACTS, unreleasedDirs: ["new", "gone"] }),
  planted("Upgrading's notice missing under an unreleased version", "[unreleased-notice] /docs/reference/upgrading/index.html: 0.5 is not on npm", {
    upgradingHtml: upgrading({ newer: "Nothing to say." }),
  }),
  planted("Upgrading's notice under a released version", "[unreleased-notice] /docs/reference/upgrading/index.html: 0.4 is on npm", {
    upgradingHtml: upgrading({ older: UPGRADING_NOTICE }),
  }),
  planted("Upgrading's notice once its version is released", "[unreleased-notice] /docs/reference/upgrading/index.html: 0.5 is on npm", {}, undefined, 1, {
    ...FACTS,
    version: "0.5.0",
  }),
  planted("Upgrading with no version heading", "[unreleased-notice] /docs/reference/upgrading/index.html: the page has no version heading", {
    upgradingHtml: paragraphs(BANNER, "Newest first."),
  }),
  planted("Upgrading not built", "[unreleased-notice] /docs/reference/upgrading/index.html was not read", without(UPGRADING_PAGE)),
  planted("a Node minor below the floor", "[fact-literal]", withText("Node ≥22.11")),
  planted("a Node patch above the floor", "[fact-literal]", withText("Node &gt;=22.12.1")),
  planted("a package count after our", "[fact-literal]", withText("our twelve packages")),
  planted("a package count after the, public", "[fact-literal]", withText("the twelve public packages")),
  planted("a package subset above the count", "[fact-literal]", withText("plus four packages")),
  planted("a stale count after our", "[fact-literal]", withText("our 2 packages")),
  planted("a stale count after ships with", "[fact-literal]", withText("Qadi ships with 2 packages")),
  planted("a stale count after a family of", "[fact-literal]", withText("a family of two packages")),
  planted("a heading word is no lead", "[fact-literal]", { body: "<h2>Install</h2><p>2 packages, one enforcement path</p>" }),
  planted("a Node major below the floor, with a plus", "[fact-literal]", withText("The CLI needs Node 18+")),
  planted("a Node major below the floor, or later", "[fact-literal]", withText("Requires Node 20 or later")),
  planted("a node@ range of another major", "[fact-literal]", withText("node@20")),
  planted(
    "a bin-only package's floor and the library floor on that package's own page",
    [],
    withDocsPage("/docs/packages/cli/index.html", "Node ≥22.19", "Node ≥22.12"),
    undefined,
    1,
    CLI_FLOOR_FACTS,
  ),
  planted("a bin-only package's floor on the landing", "[fact-literal]", withText("Node ≥22.19"), undefined, 1, CLI_FLOOR_FACTS),
  planted(
    "a bin-only package's floor on the upgrading page",
    "[fact-literal]",
    withDocsPage("/docs/reference/upgrading/index.html", "It needs Node ≥22.19"),
    undefined,
    1,
    CLI_FLOOR_FACTS,
  ),
  planted(
    "a bin-only package's floor on another package's page",
    "[fact-literal]",
    withDocsPage("/docs/packages/http/index.html", "Node ≥22.19"),
    undefined,
    1,
    CLI_FLOOR_FACTS,
  ),
  planted("the landing's Status pair with the gate count", [], withMarkup(STATUS_PAIR(GATES))),
  planted("the landing's Status pair one step short", "[fact-literal]", withMarkup(STATUS_PAIR(GATES - 1))),
  planted("the landing's Proof bar with the gate count", [], withMarkup(PROOF_BAR(GATES))),
  planted("the landing's Proof bar one step short", "[fact-literal]", withMarkup(PROOF_BAR(GATES - 1))),
  planted("a gate count one too many", "[fact-literal]", withText(`merge gate ${GATES + 1} steps`)),
  planted("a gate count in words", "[fact-literal]", withText("eight merge-gate steps")),
  planted("all N merge-gate steps, one off", "[fact-literal]", withText(`all ${GATES + 1} merge-gate steps`)),
  planted("all N merge-gate steps in words, one off", "[fact-literal]", withText("all eight merge-gate steps")),
  planted("a description with a wrong count", "[fact-literal]", { head: '<meta name="description" content="4 packages">' }),
  planted("a banned word", "[banned-phrase]", withText("It is bulletproof.")),
  planted("a banned word, inflected", "[banned-phrase]", withText("Access is guaranteed.")),
  planted("a banned phrase", "[banned-phrase]", withText("Qadi is compliance-ready.")),
  planted("a banned word in a title meta", "[banned-phrase]", { head: '<meta property="og:title" content="Guaranteed access">' }),
  planted("a banned word in an alt attribute", "[banned-phrase]", { body: '<p><img alt="provably safe" src="/x.png"></p>' }),
  planted("a banned word in an aria-label", "[banned-phrase]", { body: '<button aria-label="Certified build">Go</button>' }),
  planted("a banned word split by an inline tag", "[banned-phrase]", withText("It is compli<b>ant</b>.")),
  planted("a banned word split by a tag with a title", "[banned-phrase]", withText('It is compli<a href="/x" title="t">ant</a>.')),
  planted("a banned word split by a tag with an aria-label", "[banned-phrase]", withText('It is compli<span aria-label="x">ant</span>.')),
  planted("a banned phrase split by a tag with a title", "[banned-phrase]", withText('It is battle <a title="t">tested</a>.')),
  planted("a package count split by a tag with an aria-label", "[fact-literal]", withText('4 <span aria-label="x">packages</span>')),
  planted("the negated sentence with a titled link round one word", [], {
    compliance: NEGATED.replace('"compliant"', '<a href="/x" title="t">"compliant"</a>'),
  }),
  planted("a split word beside the allow-listed sentence", "[banned-phrase]", {
    compliance: `${NEGATED} It is compli<b>ant</b>.`,
  }),
  planted("an unsplit word beside the allow-listed sentence", "[banned-phrase]", { compliance: `${NEGATED} It is compliant.` }),
  planted("a banned word spelled with a space", "[banned-phrase]", withText("It is battle tested.")),
  planted("a banned word spelled with a hyphen", "[banned-phrase]", withText("It is bullet-proof.")),
  planted("a banned verb", "[banned-phrase]", withText("Qadi certifies your policy.")),
  planted("a banned word spelled with an entity", "[banned-phrase]", withText("It is comp&#108;iant.")),
  planted("an allow-listed sentence with one word changed", "[banned-phrase]", {
    compliance: NEGATED.replace("exactly", "precisely"),
  }),
  planted("the negated sentence with an empty allow-list", "[banned-phrase]", {}, new Set()),
  planted("no page at all", "[empty-input]", null),
  planted("docs pages without the landing page", "[empty-input]", without("/index.html")),
  planted("a scan below the floor", "[claim-floor]", {}, undefined, 1000),
  planted("an allow-list entry no sentence uses", "[stale-allow]", {}, new Set([NEGATED, "Access is guaranteed."])),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runClaimsSelfCheck = () =>
  CLAIMS_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : CLAIMS_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkClaims(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);

/**
 * Whether the built landing renders the merge-gate count in both places it states it.
 *
 * An agreement check passes when the number vanishes, so a refactor that dropped the Status pair or the Proof bar would
 * leave `[fact-literal]` green (LAND-03). The text is read the way the agreement family reads it, spaced at an inline tag,
 * and each form must carry the fact's own number.
 *
 * @param {{ html: string, gateCount: number }} input the built `/index.html` and the fact
 * @returns {{ problems: string[] }}
 */
export const checkGateCountPresence = ({ html, gateCount }) => {
  const text = visibleBlocks(html).join("\n");
  const forms = [
    ["merge gate", new RegExp(`(?<![\\w-])merge gate ${gateCount} steps\\b`)],
    ["merge-gate steps", new RegExp(`(?<![\\w-])merge-gate steps ${gateCount}(?![\\w-]|\\.\\d)`)],
  ];
  return {
    problems: forms
      .filter(([, re]) => !re.test(text))
      .map(([label]) => `[gate-count-presence] /index.html: the "${label}" count is not rendered as ${gateCount}`),
  };
};

const presenceInput = (...markup) => ({ html: page("", markup.map((m) => `<div>${m}</div>`).join("")), gateCount: GATES });
const presenceProblem = (label) => `[gate-count-presence] /index.html: the "${label}" count is not rendered as ${GATES}`;

/** The planted landings `checkGateCountPresence` must judge as stated: each case's `expect` is its exact problem list. */
export const GATE_COUNT_PRESENCE_SELF_CHECK = Object.freeze([
  { label: "a landing rendering both counts", input: presenceInput(STATUS_PAIR(GATES), PROOF_BAR(GATES)), expect: [] },
  { label: "a landing without the Status pair", input: presenceInput(PROOF_BAR(GATES)), expect: [presenceProblem("merge gate")] },
  { label: "a landing without the Proof bar", input: presenceInput(STATUS_PAIR(GATES)), expect: [presenceProblem("merge-gate steps")] },
  {
    label: "a landing whose Status pair shows another number",
    input: presenceInput(STATUS_PAIR(GATES + 1), PROOF_BAR(GATES)),
    expect: [presenceProblem("merge gate")],
  },
]);

/** The labels of the planted landings that were not judged as stated; an emptied table is itself one. */
export const runGateCountPresenceSelfCheck = () =>
  GATE_COUNT_PRESENCE_SELF_CHECK.length === 0
    ? ["no planted case"]
    : GATE_COUNT_PRESENCE_SELF_CHECK.filter(
        ({ input, expect }) => JSON.stringify(checkGateCountPresence(input).problems) !== JSON.stringify(expect),
      ).map(({ label }) => label);

// A command that fetches or runs a package, whole: `pnpm i` is not the start of `pnpm install`, though both are commands.
// Flags may stand between the manager and its verb (`pnpm -D add`), each with a value (`pnpm --filter web add`).
const INSTALL_COMMAND =
  /(?<![\w-])(?:(?:pnpm|npm|yarn|bun|deno)(?: --?[\w-]+(?:=\S+| (?!-)[\w@./-]+)?)* (?:add|install|exec|dlx|[ix](?![\w-]))|npx|bunx)(?![\w-])/;

// A command split over lines with a trailing backslash is one block.
const joinContinued = (blocks) =>
  blocks.reduce((joined, block) => {
    const last = joined.at(-1);
    if (last !== undefined && last.endsWith("\\")) joined[joined.length - 1] = `${last.slice(0, -1)} ${block}`;
    else joined.push(block);
    return joined;
  }, []);
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The `[unpublished-install]` problems of one file's blocks, `named` being `[name, whole-name pattern]` pairs.
const unpublishedIn = (path, blocks, named) => {
  const problems = [];
  for (const block of joinContinued(blocks)) {
    for (const sentence of block.split(/(?<=[.!?;])\s+/)) {
      const command = INSTALL_COMMAND.exec(sentence);
      if (command === null) continue;
      const after = sentence.slice(command.index);
      for (const [name, re] of named) {
        if (re.test(after)) problems.push(`[unpublished-install] ${path}: "${after}" names ${name}, which is not on npm yet`);
      }
    }
  }
  return problems;
};

const namedPattern = (name) => [name, new RegExp(`(?<![\\w@/.-])${escapeRegExp(name)}(?![\\w-])`)];

/**
 * Finds every install or run command that names a package npm does not have yet (D-28, NPMD-02).
 *
 * A pasted command for a name the registry does not serve can resolve to someone else's package, so no page offers one.
 * It reads the visible text of each page, code and prose, a block (a code line or a paragraph) at a time and a sentence
 * at a time: a command word, then in the same sentence a token equal to an unreleased name, fails. A released name, a
 * mention with no command and a longer name that starts with the unreleased one do not.
 *
 * @param {{ pages: Map<string, string>, unreleased: readonly string[] }} input
 * @returns {{ problems: string[] }}
 */
export const checkUnpublishedInstall = ({ pages, unreleased }) => {
  const named = unreleased.map(namedPattern);
  const problems = [];
  for (const [path, html] of [...pages].sort(([a], [b]) => compareCodeUnits(a, b))) {
    problems.push(...unpublishedIn(path, visibleBlocks(html), named));
  }
  return { problems };
};

const unpublishedPlanted = (label, expect, ...texts) => ({
  label,
  input: { pages: new Map([["/docs/x/index.html", page("", texts.map((t) => `<pre><div class="ec-line">${t}</div></pre>`).join(""))]]), unreleased: ["@qadi/cli", "@qadi/effect-ui"] },
  expect,
});
const unpublishedProse = (label, expect, text) => ({
  label,
  input: { pages: new Map([["/docs/x/index.html", page("", paragraphs(text))]]), unreleased: ["@qadi/cli", "@qadi/effect-ui"] },
  expect,
});

/** The planted pages `checkUnpublishedInstall` must judge as stated: `expect` is the count of problems each must give. */
export const UNPUBLISHED_INSTALL_SELF_CHECK = Object.freeze([
  unpublishedPlanted("a dev install of an unreleased package", 1, "pnpm add -D @qadi/cli"),
  unpublishedPlanted("an npx run of an unreleased package", 1, "npx @qadi/cli tail https://x"),
  unpublishedPlanted("pnpm i of an unreleased package", 1, "pnpm i @qadi/effect-ui"),
  unpublishedPlanted("bunx of an unreleased package", 1, "bunx @qadi/cli"),
  unpublishedPlanted("yarn dlx of an unreleased package", 1, "yarn dlx @qadi/cli"),
  unpublishedPlanted("npm install of an unreleased package", 1, "npm install @qadi/cli"),
  unpublishedPlanted("pnpm dlx of an unreleased package", 1, "pnpm dlx @qadi/cli"),
  unpublishedPlanted("yarn add of an unreleased package", 1, "yarn add @qadi/cli"),
  unpublishedPlanted("bun add of an unreleased package", 1, "bun add @qadi/cli"),
  unpublishedPlanted("npm i of an unreleased package", 1, "npm i @qadi/cli"),
  unpublishedPlanted("a released and an unreleased name on one line", 1, "pnpm add @qadi/core @qadi/effect-ui"),
  unpublishedPlanted("an unreleased name with a version", 1, "pnpm add @qadi/cli@0.1.0"),
  unpublishedPlanted("a flag before the verb", 1, "pnpm -D add @qadi/cli"),
  unpublishedPlanted("a flag with a value after a space", 1, "pnpm --filter web add @qadi/cli"),
  unpublishedPlanted("npm x of an unreleased package", 1, "npm x @qadi/cli"),
  unpublishedPlanted("bun x of an unreleased package", 1, "bun x @qadi/cli"),
  unpublishedPlanted("npm exec of an unreleased package", 1, "npm exec @qadi/cli"),
  unpublishedPlanted("pnpm exec of an unreleased package", 1, "pnpm exec @qadi/cli"),
  unpublishedPlanted("deno add of an unreleased package", 1, "deno add npm:@qadi/cli"),
  unpublishedPlanted("a command continued onto the next line", 1, "pnpm add -D \\", "@qadi/cli"),
  unpublishedProse("a command in prose", 1, "Run <code>npx @qadi/cli</code> to start."),
  unpublishedPlanted("a released package", 0, "pnpm add @qadi/core"),
  unpublishedPlanted("an unreleased name with no command", 0, "@qadi/cli reads a server's decisions"),
  unpublishedPlanted("a bare qadi command", 0, "qadi tail https://x"),
  unpublishedPlanted("a longer name that starts with the unreleased one", 0, "npx @qadi/clinic"),
  unpublishedPlanted("a name inside a longer path", 0, "pnpm add @other/@qadi/cli-x"),
  unpublishedProse("a command and the name in two sentences", 0, "Install it with npx. @qadi/cli is not on npm yet."),
]);

/** The labels of the planted pages that were not judged as stated; an emptied table is itself one. */
export const runUnpublishedInstallSelfCheck = () =>
  UNPUBLISHED_INSTALL_SELF_CHECK.length === 0
    ? ["no planted case"]
    : UNPUBLISHED_INSTALL_SELF_CHECK.filter(
        ({ input, expect }) => checkUnpublishedInstall(input).problems.length !== expect,
      ).map(({ label }) => label);

// A spec record id: a decision, an invariant, a behaviour or a change request.
const SPEC_ID = /\b(?:ADR|INV|BEH|CCR)-QD-\d{3,}\b/g;
const CODE_BLOCK = /<pre\b[\s\S]*?<\/pre>/g;
const RECORDS_SECTION = /<section\b[^>]*\bdata-design-records\b[\s\S]*?<\/section>/g;

/**
 * Finds every spec id in the prose of a built docs page (D-30, LEARN-06).
 *
 * A reader learns from the sentence, so a page states a decision in words and keeps the id in its "Design records"
 * list. The visible text is read with every `<pre>` block and the records section removed; inline code inside a
 * sentence is prose. A page outside `/docs/` is not read.
 *
 * @param {{ pages: Map<string, string> }} input
 * @returns {{ problems: string[], read: number }}
 */
export const checkSpecIdsInProse = ({ pages }) => {
  const problems = [];
  let read = 0;
  for (const [path, html] of [...pages].sort(([a], [b]) => compareCodeUnits(a, b))) {
    if (!path.startsWith("/docs/")) continue;
    read += 1;
    const prose = html.replace(RECORDS_SECTION, " ").replace(CODE_BLOCK, " ");
    for (const block of visibleBlocks(prose)) {
      for (const [id] of block.matchAll(SPEC_ID)) problems.push(`[spec-id-in-prose] ${path}: ${id}`);
    }
  }
  return { problems, read };
};

const specIdPlanted = (label, expect, body, path = "/docs/x/index.html") => ({
  label,
  input: { pages: new Map([[path, page("", body)]]) },
  expect,
});

/** The planted pages `checkSpecIdsInProse` must judge as stated: `expect` is the count of problems each must give. */
export const SPEC_ID_IN_PROSE_SELF_CHECK = Object.freeze([
  specIdPlanted("a decision id in a paragraph", 1, paragraphs("The decision is ADR-QD-099.")),
  specIdPlanted("an invariant id in a paragraph", 1, paragraphs("It holds INV-QD-007.")),
  specIdPlanted("a behaviour id in a paragraph", 1, paragraphs("See BEH-QD-012.")),
  specIdPlanted("a change request id in a paragraph", 1, paragraphs("Recorded in CCR-QD-123.")),
  specIdPlanted("an id in inline code inside a paragraph", 1, "<p>The decision is <code>ADR-QD-099</code>.</p>"),
  specIdPlanted("an id in a link's text", 1, '<p>See <a href="https://example.com">ADR-QD-099</a>.</p>'),
  specIdPlanted("an id in a list item", 1, "<ul><li>ADR-QD-099</li></ul>"),
  specIdPlanted("two ids in one paragraph", 2, paragraphs("ADR-QD-099 and INV-QD-001")),
  specIdPlanted("an id in a code block", 0, '<pre><div class="ec-line">// ADR-QD-099</div></pre>'),
  specIdPlanted(
    "an id in the design records section",
    0,
    '<section class="design-records" data-design-records><ul><li><a href="x"><span>ADR-QD-099</span><span>A title</span></a></li></ul></section>',
  ),
  specIdPlanted(
    "an id beside the design records section",
    1,
    '<p>ADR-QD-099</p><section class="design-records" data-design-records><ul><li>ADR-QD-099</li></ul></section>',
  ),
  specIdPlanted("an id beside a code block", 1, '<pre>ADR-QD-099</pre><p>INV-QD-001</p>'),
  specIdPlanted("an id on a page outside the docs", 0, paragraphs("ADR-QD-099"), "/blog/x/index.html"),
  specIdPlanted("a longer token that is not an id", 0, paragraphs("ADR-QD-09 and XADR-QD-099y")),
  specIdPlanted("a docs page with no id", 0, paragraphs("The decision is that a seed is its own type.")),
]);

/** The labels of the planted pages that were not judged as stated; an emptied table is itself one. */
export const runSpecIdInProseSelfCheck = () =>
  SPEC_ID_IN_PROSE_SELF_CHECK.length === 0
    ? ["no planted case"]
    : SPEC_ID_IN_PROSE_SELF_CHECK.filter(({ input, expect }) => checkSpecIdsInProse(input).problems.length !== expect).map(
        ({ label }) => label,
      );

// A passage about the library this one replaced: history, which a reader meets after the teaching, in a "Design note".
const PREDECESSOR_PHRASES = Object.freeze([
  ["predecessor", /\bpredecessor/i],
  ["the previous implementation", /\bthe previous implementation\b/i],
  ["the old implementation", /\bthe old implementation\b/i],
  ["the old library", /\bthe old library\b/i],
  ["rewritten to fix", /\brewritten to fix\b/i],
]);
const DESIGN_NOTE = /<aside\b[^>]*\baria-label="Design note"[^>]*>[\s\S]*?<\/aside\s*>/g;

/**
 * Finds every passage about the predecessor library that sits outside a "Design note" aside (D-31, LEARN-06).
 *
 * A reader learns from the sentence, so the history of what this library replaced follows the teaching in a Starlight
 * `note` aside titled "Design note". The visible text is read with every `<pre>` block and every such aside removed; a
 * `note` aside with another title is prose. A page outside `/docs/` is not read.
 *
 * @param {{ pages: Map<string, string> }} input
 * @returns {{ problems: string[], read: number }}
 */
export const checkPredecessorInProse = ({ pages }) => {
  const problems = [];
  let read = 0;
  for (const [path, html] of [...pages].sort(([a], [b]) => compareCodeUnits(a, b))) {
    if (!path.startsWith("/docs/")) continue;
    read += 1;
    const prose = html.replace(DESIGN_NOTE, " ").replace(CODE_BLOCK, " ");
    for (const block of visibleBlocks(prose)) {
      for (const [phrase, re] of PREDECESSOR_PHRASES) if (re.test(block)) problems.push(`[predecessor-in-prose] ${path}: "${phrase}"`);
    }
  }
  return { problems, read };
};

const aside = (title, text) =>
  `<aside aria-label="${title}" class="starlight-aside starlight-aside--note"><p class="starlight-aside__title" aria-hidden="true">${title}</p><div class="starlight-aside__content"><p>${text}</p></div></aside>`;

/** The planted pages `checkPredecessorInProse` must judge as stated: `expect` is the count of problems each must give. */
export const PREDECESSOR_IN_PROSE_SELF_CHECK = Object.freeze([
  specIdPlanted("the predecessor library in a paragraph", 1, paragraphs("The predecessor library had two paths.")),
  specIdPlanted("a possessive predecessor in a paragraph", 1, paragraphs("The predecessor's serializer dropped it.")),
  specIdPlanted("a capitalised predecessor in a paragraph", 1, paragraphs("Predecessors dropped it.")),
  specIdPlanted("the previous implementation in a paragraph", 1, paragraphs("The previous implementation had two paths.")),
  specIdPlanted("the old implementation in a paragraph", 1, paragraphs("The old implementation had two paths.")),
  specIdPlanted("the old library in a paragraph", 1, paragraphs("The old library had two paths.")),
  specIdPlanted("rewritten to fix in a paragraph", 1, paragraphs("This library was rewritten to fix that.")),
  specIdPlanted("a predecessor in a list item", 1, "<ul><li>The predecessor kept three artifacts.</li></ul>"),
  specIdPlanted("a predecessor in inline code inside a paragraph", 1, "<p>It is <code>predecessor</code> here.</p>"),
  specIdPlanted("a predecessor inside a design note", 0, aside("Design note", "The predecessor library had two paths.")),
  specIdPlanted(
    "a predecessor beside a design note",
    1,
    `<p>The predecessor library had two paths.</p>${aside("Design note", "The predecessor library had two paths.")}`,
  ),
  specIdPlanted("a predecessor inside a note titled otherwise", 1, aside("Note", "The predecessor library had two paths.")),
  specIdPlanted("a predecessor in a code block", 0, '<pre><div class="ec-line">// predecessor</div></pre>'),
  specIdPlanted("a predecessor on a page outside the docs", 0, paragraphs("The predecessor library."), "/blog/x/index.html"),
  specIdPlanted("a docs page that teaches in the present tense", 0, paragraphs("A policy is one value, and one codec reads it.")),
]);

/** The labels of the planted pages that were not judged as stated; an emptied table is itself one. */
export const runPredecessorInProseSelfCheck = () =>
  PREDECESSOR_IN_PROSE_SELF_CHECK.length === 0
    ? ["no planted case"]
    : PREDECESSOR_IN_PROSE_SELF_CHECK.filter(({ input, expect }) => checkPredecessorInProse(input).problems.length !== expect).map(
        ({ label }) => label,
      );

// What `llms.txt`'s details say of the release state (`apps/website/src/data/llms-details.js`), as the page chrome says it.
const LLMS_BANNER = /These docs track `main`\. The last npm release is `([^`]*)`/;
const LLMS_UNPUBLISHED = /^Not on npm yet: (.+); their pages describe `main`\.$/m;

/**
 * Every problem with the text of the three `llms` files, and the fact literals they state (D-42, D-43, LEARN-09).
 *
 * Each file is read as a page is: the fact families over its lines, the command for an unpublished package in prose or a
 * fence (D-28), and a spec id in prose, where a fenced block is code and is not read for ids. `llms.txt` also carries the
 * page chrome's two release-state lines exactly when the chrome does: the docs-track-main line while changes are pending
 * and the line naming each package not on npm. `files` maps each of `LLMS_FILES` to its text, `undefined` when not built;
 * `facts` is `checkClaims`'s, with `unreleasedNames` (the public names, where `unreleasedDirs` has the directories).
 *
 * @param {{ files: Record<string, string | undefined>, facts: { version: string, pendingChanges: number,
 *   unreleasedNames: readonly string[] } }} input
 * @returns {{ problems: string[], literals: number }}
 */
export const checkLlmsText = ({ files, facts }) => {
  const problems = [];
  let literals = 0;
  const named = facts.unreleasedNames.map(namedPattern);
  for (const name of LLMS_FILES) {
    const text = files[name];
    const path = `/${name}`;
    if (text === undefined) {
      problems.push(`[llms-text] ${path} is not built`);
      continue;
    }
    const lines = text.split("\n").map((line) => line.trim()).filter((line) => line !== "");
    const read = factLiterals(lines.join("\n"), facts, path);
    literals += read.literals;
    problems.push(...read.found.sort((a, b) => a.at - b.at).map(({ problem }) => problem));
    problems.push(...unpublishedIn(path, lines, named));
    for (const line of unfencedLines(text)) {
      for (const [id] of line.matchAll(SPEC_ID)) problems.push(`[spec-id-in-prose] ${path}: ${id}`);
    }
  }
  const index = files["llms.txt"];
  if (index !== undefined) {
    const banner = LLMS_BANNER.exec(index);
    if (facts.pendingChanges > 0 && banner === null) {
      problems.push(`[llms-chrome] /llms.txt: the docs-track-main line is missing (${facts.pendingChanges} pending)`);
    } else if (facts.pendingChanges === 0 && banner !== null) {
      problems.push("[llms-chrome] /llms.txt: the docs-track-main line shows with nothing pending");
    } else if (banner !== null && banner[1] !== facts.version) {
      problems.push(`[llms-chrome] /llms.txt: the docs-track-main line names ${banner[1]}, the facts say ${facts.version}`);
    }
    const listed = [...(LLMS_UNPUBLISHED.exec(index)?.[1].matchAll(/`([^`]+)`/g) ?? [])].map((m) => m[1]);
    if (facts.unreleasedNames.length > 0 && listed.length === 0) {
      problems.push("[llms-chrome] /llms.txt: the line naming the packages not on npm is missing");
    } else if (facts.unreleasedNames.length === 0 && LLMS_UNPUBLISHED.test(index)) {
      problems.push("[llms-chrome] /llms.txt: the line naming packages not on npm shows with every package released");
    }
    for (const name of facts.unreleasedNames) {
      if (listed.length > 0 && !listed.includes(name)) problems.push(`[llms-chrome] /llms.txt: ${name} is not on npm and the line omits it`);
    }
    for (const name of listed) {
      if (!facts.unreleasedNames.includes(name)) problems.push(`[llms-chrome] /llms.txt: ${name} is on npm and the line says it is not`);
    }
  }
  return { problems, literals };
};

const LLMS_FACTS = Object.freeze({ ...FACTS, unreleasedNames: Object.freeze(["@qadi/new"]) });
const LLMS_INDEX =
  "# Qadi\n\nThese docs track `main`. The last npm release is `0.4.2`; [`2` pending changes](https://example.com) will ship in the next release.\n\n" +
  "Not on npm yet: `@qadi/new`; their pages describe `main`.\n\nThe documentation pages:\n\n- [Docs](https://qadi.dev/docs/)\n";
const llmsPlanted = (label, expect, patch = {}, facts = LLMS_FACTS) => ({
  label,
  input: {
    files: { "llms.txt": LLMS_INDEX, "llms-full.txt": "# Quickstart\n\nRun it.\n", "llms-small.txt": "# Quickstart\n", ...patch },
    facts,
  },
  expect,
});

/** The planted files `checkLlmsText` must judge as stated: `expect` is the tag of the problem each must give, or `0` for none. */
export const LLMS_TEXT_SELF_CHECK = Object.freeze([
  llmsPlanted("files that state the facts and the chrome", 0),
  llmsPlanted("a Node floor that disagrees in llms-full.txt", "[fact-literal] /llms-full.txt", {
    "llms-full.txt": "Qadi needs Node.js 18 or later.\n",
  }),
  llmsPlanted("a package count that disagrees in llms-small.txt", "[fact-literal] /llms-small.txt", {
    "llms-small.txt": "Qadi ships nine packages.\n",
  }),
  llmsPlanted("an install of an unreleased package in prose", "[unpublished-install] /llms-full.txt", {
    "llms-full.txt": "Install it with `pnpm add @qadi/new` first.\n",
  }),
  llmsPlanted("an install of an unreleased package in a fence", "[unpublished-install] /llms-full.txt", {
    "llms-full.txt": "```sh\npnpm add @qadi/new\n```\n",
  }),
  llmsPlanted("an install of a released package", 0, { "llms-full.txt": "```sh\npnpm add @qadi/core\n```\n" }),
  llmsPlanted("a spec id in prose", "[spec-id-in-prose] /llms-full.txt", { "llms-full.txt": "The decision is ADR-QD-099.\n" }),
  llmsPlanted("a spec id in a fence", 0, { "llms-full.txt": "```ts\n// ADR-QD-099\n```\n" }),
  llmsPlanted("a file that is not built", "[llms-text] /llms-small.txt", { "llms-small.txt": undefined }),
  llmsPlanted("no docs-track-main line while changes are pending", "[llms-chrome] /llms.txt: the docs-track-main line is missing", {
    "llms.txt": LLMS_INDEX.replace(/These docs track[^\n]*\n\n/, ""),
  }),
  llmsPlanted("the docs-track-main line with nothing pending", "[llms-chrome] /llms.txt: the docs-track-main line shows", {}, { ...LLMS_FACTS, pendingChanges: 0 }),
  llmsPlanted("a docs-track-main line naming another version", "[llms-chrome] /llms.txt: the docs-track-main line names", {
    "llms.txt": LLMS_INDEX.replace("`0.4.2`", "`0.3.0`"),
  }),
  llmsPlanted("no line for the unpublished packages", "[llms-chrome] /llms.txt: the line naming the packages not on npm is missing", {
    "llms.txt": LLMS_INDEX.replace(/Not on npm yet[^\n]*\n\n/, ""),
  }),
  llmsPlanted("an unpublished package the line omits", "[llms-chrome] /llms.txt: @qadi/other is not on npm and the line omits it", {}, {
    ...LLMS_FACTS,
    unreleasedNames: ["@qadi/new", "@qadi/other"],
  }),
  llmsPlanted("a released package the line names", "[llms-chrome] /llms.txt: @qadi/core is on npm", {
    "llms.txt": LLMS_INDEX.replace("`@qadi/new`", "`@qadi/new`, `@qadi/core`"),
  }),
  llmsPlanted("the unpublished line with every package released", "[llms-chrome] /llms.txt: the line naming packages not on npm shows", {}, {
    ...LLMS_FACTS,
    unreleasedNames: [],
  }),
]);

/** The labels of the planted files that were not judged as stated; an emptied table is itself one. */
export const runLlmsTextSelfCheck = () =>
  LLMS_TEXT_SELF_CHECK.length === 0
    ? ["no planted case"]
    : LLMS_TEXT_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkLlmsText(input);
        return expect === 0 ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);
