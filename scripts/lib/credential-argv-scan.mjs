/**
 * The documented-`qadi`-command reading behind `scripts/check-house-style.mjs`'s `credential-on-argv` rule.
 *
 * A command line a user copies from a README or a docs page must not put a credential on argv, because argv lands in shell
 * history and `ps` (T-127-04). The words are the CLI's own refusals (`packages/cli/src/Credentials.ts`, `Upstream.ts`, and
 * `cliText.startup.credentialOnArgv` / `credentialInUrl`), and this reads them the same way:
 *
 * - a `--header` (or `--header=`) whose value, split at its first `:`, names a credential header once trimmed and lowercased
 *   (`CREDENTIAL_HEADERS`, passed in by the parent from the CLI's own source), whatever follows the colon and even when it is a
 *   shell variable, because the shell expands it before `qadi` starts;
 * - a URL argument with userinfo (`scheme://user@host`, `scheme://user:password@host`), which `Upstream.ts` refuses when
 *   `url.username` or `url.password` is not empty.
 *
 * Not on argv, and not read: a header passed through `QADI_HEADERS` or `QADI_TOKEN`, a variable filled by `read -rs`, and any
 * `--header` of a command that is not `qadi`. A command is a line, or lines joined by a trailing `\`, of a fenced block or of an
 * inline code span, in which `qadi` (or `@qadi/cli`, as `npx @qadi/cli` runs it) stands as a word. What follows it up to a
 * `&&`, `||`, `;` or `|` outside quotes is its argv. Pure text in, so the parent can plant and check it.
 */

/** The shell words of one command's text: single and double quotes group, a backslash escapes outside single quotes. */
const tokens = (text) => {
  const words = [];
  let current = "";
  let open = false;
  let quote = "";
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quote === "'") {
      if (char === "'") quote = "";
      else current += char;
    } else if (quote === '"') {
      if (char === '"') quote = "";
      else if (char === "\\" && i + 1 < text.length) current += text[(i += 1)];
      else current += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      open = true;
    } else if (char === "\\" && i + 1 < text.length) {
      current += text[(i += 1)];
      open = true;
    } else if (/\s/.test(char)) {
      if (open || current !== "") words.push(current);
      current = "";
      open = false;
    } else if (char === "&" || char === ";" || char === "|") {
      // A command separator outside quotes ends this command's argv.
      if (open || current !== "") words.push(current);
      words.push("\u0000");
      return words;
    } else {
      current += char;
      open = true;
    }
  }
  if (open || current !== "") words.push(current);
  return words;
};

const URL_USERINFO = /^[A-Za-z][A-Za-z0-9+.-]*:\/\/[^/\s@]+@/;

/**
 * Every credential a command's argv carries, as short descriptions: `--header <name>` or `a URL with userinfo`.
 * `rest` is the text after the `qadi` word.
 */
const argvOf = (rest, credentialHeaders) => {
  const found = [];
  const words = tokens(rest);
  const end = words.indexOf("\u0000");
  const argv = end < 0 ? words : words.slice(0, end);
  const named = (value) => {
    const colon = value.indexOf(":");
    if (colon < 0) return;
    const name = value.slice(0, colon).trim().toLowerCase();
    if (credentialHeaders.includes(name)) found.push(`--header ${name}`);
  };
  argv.forEach((word, index) => {
    if (word === "--header") named(argv[index + 1] ?? "");
    else if (word.startsWith("--header=")) named(word.slice("--header=".length));
    else if (URL_USERINFO.test(word)) found.push("a URL with userinfo");
  });
  return found;
};

/** `qadi`, or `@qadi/cli` (with a version) as `npx` runs it, standing as a word of a command line. */
const COMMAND_WORD = /(?:^|[\s;&|(`/])(?:qadi|@qadi\/cli(?:@[^\s]+)?)(?=\s|$)/g;

/** The logical command lines of a Markdown text: each fenced block's lines with a trailing `\` joined, then each inline span. */
const commandLines = (text) => {
  const lines = text.split("\n");
  const out = [];
  let fenced = false;
  let pending = "";
  let pendingLine = 0;
  lines.forEach((raw, index) => {
    if (/^\s*(```|~~~)/.test(raw)) {
      if (pending !== "") out.push({ line: pendingLine, text: pending });
      pending = "";
      fenced = !fenced;
      return;
    }
    if (fenced) {
      if (pending === "") pendingLine = index + 1;
      if (/\\\s*$/.test(raw)) {
        pending += `${raw.replace(/\\\s*$/, "")} `;
        return;
      }
      out.push({ line: pendingLine, text: pending + raw });
      pending = "";
      return;
    }
    for (const span of raw.matchAll(/`([^`]+)`/g)) out.push({ line: index + 1, text: span[1] ?? "" });
  });
  if (pending !== "") out.push({ line: pendingLine, text: pending });
  return out;
};

/**
 * Each place a documented `qadi` command puts a credential on argv, as `{ line, what }`.
 *
 * @param {string} text the Markdown (or MDX) of one file
 * @param {ReadonlyArray<string>} credentialHeaders the CLI's `CREDENTIAL_HEADERS`, lowercased
 */
export const credentialsOnArgv = (text, credentialHeaders) => {
  const hits = [];
  for (const { line, text: command } of commandLines(text)) {
    for (const match of command.matchAll(COMMAND_WORD)) {
      const rest = command.slice((match.index ?? 0) + match[0].length);
      for (const what of argvOf(rest, credentialHeaders)) hits.push({ line, what });
    }
  }
  return hits;
};

/** How many `qadi` commands the text documents, so a reading that finds none anywhere can be told from a clean one. */
export const qadiCommandCount = (text) =>
  commandLines(text).reduce((count, { text: command }) => count + [...command.matchAll(COMMAND_WORD)].length, 0);
