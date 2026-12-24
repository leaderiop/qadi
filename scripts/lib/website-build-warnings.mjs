/**
 * The `[build-warning]` family of step 26 (`scripts/check-website-build.mjs`), over the output of the app's own
 * check: the site's build may print only the warnings listed here, each with the reason it is accepted.
 *
 * The list is exact and checked in both directions, the way the house's budgets are. A warning the build prints
 * that is not listed fails, so a new one cannot arrive unseen; a listed line the build no longer prints fails
 * too, so the list cannot keep an exemption nobody needs. A warning is read wherever it sits in a line, because
 * Astro prints the route table and the next warning without a newline between them
 * (`├─ /404.html12:39:24 [WARN] [content] …`), which is how the 404's own warning slipped past a line-start match.
 * Colour codes are removed first, so a coloured run and a plain one read alike. A timestamp is not removed: it is the
 * delimiter that ends one warning where the next begins.
 *
 * Pure: the text comes in as a string, so the self-check plants its own text and needs no build.
 */

/** Removes ANSI colour and cursor codes. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;?]*[A-Za-z]`, "g");
const stripAnsi = (text) => text.replace(ANSI, "");

// A warning runs to the end of its line, or to where the next timestamp and `[WARN]` begin. Its `[tag]` is optional:
// Astro's logger leaves it out when the label is null (`12:39:24 [WARN] Internal Warning: …`), as Astro itself does for
// a route-cache overwrite and every integration's runtime logger does.
const WARNING = /\[WARN\]\s+(?:(\[[^\]\n]+\])\s+)?(.*?)(?=\d{2}:\d{2}:\d{2}\s+\[WARN\]|$)/gm;

/** Every `[WARN] [tag] message` (the tag when there is one) in `text`, colour codes removed, trimmed, in order of appearance. */
export const warningsOf = (text) =>
  [...stripAnsi(text).matchAll(WARNING)].map(([, tag, message]) => `[WARN] ${tag === undefined ? "" : `${tag} `}${message.trim()}`);

/**
 * The warnings the build prints today, each with its reason: none. Any warning that is not here is a failure, and the
 * entry that accepts one is a reviewed edit. The 404 had the one entry: Starlight's own `/404` route and its catch-all,
 * which lists `docs/404.md`, both claimed the page. `disable404Route: true` (`astro.config.mjs`) leaves the catch-all as
 * the only owner, and it builds `dist/404.html` all the same.
 */
export const BUILD_WARNING_ALLOW = Object.freeze([]);

const allowedLines = (allow) => allow.map(({ line }) => line);

/**
 * The problems in the app check's captured output, each starting with its tag: `[empty-input]` for no output at
 * all, `[build-warning] not allowed: <line>` for a warning not listed, and
 * `[build-warning] allowed but not printed: <line>` for a listed line the build did not print.
 */
export const checkBuildWarnings = (text, allow = BUILD_WARNING_ALLOW) => {
  if (text.trim().length === 0) return { problems: ["[empty-input] the app check printed nothing"], count: 0 };
  const printed = new Set(warningsOf(text));
  const listed = new Set(allowedLines(allow));
  return {
    count: printed.size,
    problems: [
      ...[...printed].filter((line) => !listed.has(line)).map((line) => `[build-warning] not allowed: ${line}`),
      ...[...listed].filter((line) => !printed.has(line)).map((line) => `[build-warning] allowed but not printed: ${line}`),
    ],
  };
};

// The planted cases use their own list, so a later edit to the real one cannot change what they prove.
const PLANTED_LINE = "[WARN] [content] Planted but allowed.";
const PLANTED_ALLOW = Object.freeze([Object.freeze({ line: PLANTED_LINE, reason: "planted" })]);
const ALLOWED_TEXT = "12:39:24 [WARN] [content] Planted but allowed.\n";
const MID_LINE_404 = "12:39:24   ├─ /404.html12:39:24 [WARN] [content] Entry docs → 404 was not found.\n";

/**
 * The planted outputs and what each must judge to: a string a problem must start with, or `[]` for output that
 * must pass. The mid-line row is the verbatim text the build printed for the 404; the gate runs every row on every
 * invocation, before it may skip, so a matcher that stops finding such a line fails there.
 */
export const BUILD_WARNING_SELF_CHECK = Object.freeze([
  { label: "exactly the allowed warning", text: ALLOWED_TEXT, expect: [] },
  { label: "a coloured allowed warning", text: "\u001b[33m12:39:24 [WARN] [content] Planted but allowed.\u001b[39m\n", expect: [] },
  { label: "the allowed warning among other output", text: `building\n${ALLOWED_TEXT}done\n`, expect: [] },
  { label: "the 404 warning in the middle of a line", text: ALLOWED_TEXT + MID_LINE_404, expect: "[build-warning] not allowed: [WARN] [content] Entry docs → 404 was not found." },
  {
    label: "the 404 route conflict",
    text: ALLOWED_TEXT + "12:39:24 [WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.\n",
    expect: "[build-warning] not allowed: [WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.",
  },
  { label: "a warning that is not listed",text: ALLOWED_TEXT + "12:39:24 [WARN] [build] Something new.\n", expect: "[build-warning] not allowed: [WARN] [build] Something new." },
  { label: "a tagless warning", text: ALLOWED_TEXT + "12:39:24 [WARN] Internal Warning: x.\n", expect: "[build-warning] not allowed: [WARN] Internal Warning: x." },
  { label: "a tagless warning in the middle of a line", text: ALLOWED_TEXT + "12:39:24   ├─ /404.html12:39:24 [WARN] Route cache overwritten.\n", expect: "[build-warning] not allowed: [WARN] Route cache overwritten." },
  { label: "two warnings on one line", text: `${ALLOWED_TEXT.trim()}12:39:25 [WARN] [build] Second.\n`, expect: "[build-warning] not allowed: [WARN] [build] Second." },
  { label: "clean output with a warning listed", text: "building\ndone\n", expect: `[build-warning] allowed but not printed: ${PLANTED_LINE}` },
  { label: "empty output", text: "", expect: "[empty-input]" },
]);

/** The labels of the planted outputs not judged as expected; an emptied table is itself one. */
export const runBuildWarningSelfCheck = () =>
  BUILD_WARNING_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : !BUILD_WARNING_SELF_CHECK.some(({ expect }) => Array.isArray(expect))
      ? ["no planted control"]
      : [
          ...BUILD_WARNING_SELF_CHECK.filter(({ text, expect }) => {
            const { problems } = checkBuildWarnings(text, PLANTED_ALLOW);
            return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
          }).map(({ label }) => label),
          ...BUILD_WARNING_ALLOW.filter(({ line, reason }) => reason.trim().length === 0 || !line.startsWith("[WARN] [")).map(
            ({ line }) => `an allow-list entry with no reason or a malformed line: ${line}`,
          ),
        ];
