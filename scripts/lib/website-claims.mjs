/**
 * Checks that what the built website claims agrees with the repository.
 *
 * Phase 129 renders the facts from one reader, but a figure typed into any page, a docs page
 * included, is only caught by reading the text a visitor reads. The functions are pure over
 * an in-memory page set (`Map<site path, html>`), so a planted page needs no disk.
 */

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
  attrs.get("property") === "og:description";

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
 * a value in sibling spans read as two words. Each description a page gives a search result
 * or link preview is a block of its own.
 */
export const visibleBlocks = (html) =>
  html
    .replace(INERT, " ")
    .replace(TAG, (whole, close, name, attrText) => {
      const tag = name.toLowerCase();
      if (tag === "meta" && close === "") {
        const attrs = attributesOf(attrText);
        if (isDescription(attrs)) return `${BREAK}${attrs.get("content") ?? ""}${BREAK}`;
      }
      return BLOCK_TAGS.has(tag) ? BREAK : " ";
    })
    .split(BREAK)
    .map(normalize)
    .filter((block) => block !== "");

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
const NUMBER = `\\d+|${[...WORDS.keys()].sort((a, b) => b.length - a.length || compareCodeUnits(a, b)).join("|")}`;
const valueOf = (raw) => (/^\d+$/.test(raw) ? Number(raw) : WORDS.get(raw.toLowerCase()));

const count = (fact, raw, expected) => {
  const value = valueOf(raw);
  return { fact, value, expected, agrees: value === expected };
};

/**
 * The shapes in which a page states a figure, each with the facts it is read against.
 *
 * A pattern is anchored to the words that make it a claim about Qadi, so an unrelated number
 * (an effect version, a history note) is not one.
 */
const FAMILIES = [
  {
    re: new RegExp(`\\bmerge[- ]gate (?:steps )?(${NUMBER})(?![\\w-]|\\.\\d)`, "gi"),
    read: (m, facts) => [count("gateCount", m[1], facts.gateCount)],
  },
  {
    re: new RegExp(`(?<![\\w.-])(?<!\\ball )(${NUMBER}) merge[- ]gate (?:steps|gates)\\b`, "gi"),
    read: (m, facts) => [count("gateCount", m[1], facts.gateCount)],
  },
  {
    re: new RegExp(`\\ball (${NUMBER}) (?:merge[- ])?gates\\b`, "gi"),
    read: (m, facts) => [count("gateCount", m[1], facts.gateCount)],
  },
];

/**
 * Every problem with a built site's claims, and the counts the gate prints.
 *
 * `pages` is `Map<site path, html>`, `facts` is `{ version, nodeFloor, packageCount,
 * releasedCount, gateCount }`, and `allowList` a set of whole sentences. A problem is
 * `[tag] <page>: <detail>`, sorted by page and then by position, so two runs print alike.
 */
export const checkClaims = ({ pages, facts }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"], literals: 0, allowed: 0 };
  const problems = [];
  let literals = 0;
  for (const page of [...pages.keys()].sort(compareCodeUnits)) {
    const found = [];
    // A post is framed in its own time, so its figures are not held to today's facts.
    if (!page.startsWith("/blog/")) {
      const text = visibleBlocks(pages.get(page)).join(" ");
      for (const { re, read } of FAMILIES) {
        for (const m of text.matchAll(re)) {
          for (const { fact, value, expected, agrees } of read(m, facts)) {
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
    }
    found.sort((a, b) => a.at - b.at);
    problems.push(...found.map(({ problem }) => problem));
  }
  return { problems, literals, allowed: 0 };
};
