import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/** Every rule the scan applies; the planted table must expect each of them at least once. */
const RULES = [
  "json-parse",
  "schema-decode",
  "eval",
  "new-function",
  "inner-html",
  "outer-html",
  "insert-adjacent-html",
  "document-write",
  "set-attribute-on",
  "string-timer",
  "set-html",
  "set-html-unsafe",
  "contextual-fragment",
  "dom-parser",
  "srcdoc",
  "set-attribute-url",
  "set-attribute-dynamic",
] as const;
type Rule = (typeof RULES)[number];

type Kind = "js" | "astro";

/** The global objects whose own members are the same names a bare identifier reads: `window.eval` is `eval`. */
const GLOBAL_OBJECTS = ["window", "globalThis", "self"];

/** The name of `x`, `window.x` or `globalThis.x`, when `x` is a plain identifier. */
const globalName = (node: ts.Expression): string | undefined => {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && GLOBAL_OBJECTS.includes(node.expression.text)) {
    return node.name.text;
  }
  if (
    ts.isElementAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    GLOBAL_OBJECTS.includes(node.expression.text) &&
    ts.isStringLiteralLike(node.argumentExpression)
  ) {
    return node.argumentExpression.text;
  }
  return undefined;
};

/** The object and member name of `a.b` or `a["b"]`, when `a` is a plain identifier or `window.a`. */
const member = (node: ts.Node): { readonly object: string; readonly name: string } | undefined => {
  if (ts.isPropertyAccessExpression(node)) {
    const object = globalName(node.expression);
    return object === undefined ? undefined : { object, name: node.name.text };
  }
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    const object = globalName(node.expression);
    return object === undefined ? undefined : { object, name: node.argumentExpression.text };
  }
  return undefined;
};

/** The attributes whose value is a URL or a document, so a visitor value there is a script or a page of its own. */
const URL_ATTRIBUTES = ["srcdoc", "href", "src", "formaction", "xlink:href"];

/** The property name of `x.b` or `x["b"]` whatever `x` is, for the sinks that are named by the property alone. */
const propertyName = (node: ts.Node): string | undefined => {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    return node.argumentExpression.text;
  }
  return undefined;
};

const isStringArgument = (node: ts.Expression | undefined): boolean =>
  node !== undefined && (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node));

/** The rules a piece of code breaks, read from its syntax tree so prose in a comment or a string never counts. */
const findCodeSinks = (source: string): ReadonlyArray<Rule> => {
  const file = ts.createSourceFile("scan.ts", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found = new Set<Rule>();
  const visit = (node: ts.Node): void => {
    const access = member(node);
    const name = propertyName(node);
    if (access?.object === "JSON" && access.name === "parse") found.add("json-parse");
    if (access?.object === "Schema" && access.name.startsWith("decode")) found.add("schema-decode");
    if (access?.object === "document" && (access.name === "write" || access.name === "writeln")) {
      found.add("document-write");
    }
    if (name === "innerHTML") found.add("inner-html");
    if (name === "outerHTML") found.add("outer-html");
    if (name === "insertAdjacentHTML") found.add("insert-adjacent-html");
    if (name === "setHTMLUnsafe" || name === "parseHTMLUnsafe" || name === "setHTML") found.add("set-html-unsafe");
    if (name === "createContextualFragment") found.add("contextual-fragment");
    if (name === "srcdoc") found.add("srcdoc");
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const called = globalName(callee);
      const [first] = node.arguments;
      if (called === "eval") found.add("eval");
      if (called === "Function") found.add("new-function");
      if ((called === "setTimeout" || called === "setInterval") && isStringArgument(first)) found.add("string-timer");
      if (propertyName(callee) === "setAttribute" && first !== undefined) {
        if (!ts.isStringLiteralLike(first)) found.add("set-attribute-dynamic");
        else if (first.text.toLowerCase().startsWith("on")) found.add("set-attribute-on");
        else if (URL_ATTRIBUTES.includes(first.text.toLowerCase())) found.add("set-attribute-url");
      }
    }
    if (ts.isNewExpression(node)) {
      const constructed = globalName(node.expression);
      if (constructed === "Function") found.add("new-function");
      if (constructed === "DOMParser") found.add("dom-parser");
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return [...found];
};

/**
 * The rules a source breaks. A page (`astro`) is read as its frontmatter and each `<script>` body, as code,
 * plus its remaining template text for `set:html`.
 *
 * shortcut: a call through an alias (`const e = eval; e(x)`) is not followed, upgrade to a type-aware scan if the page grows one. `window.`, `globalThis.` and `self.` spellings are read as the bare name.
 */
const findSinks = (source: string, kind: Kind): ReadonlyArray<Rule> => {
  if (kind === "js") return findCodeSinks(source);
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  const scripts = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? "");
  const template = source
    .replace(frontmatter?.[0] ?? "", "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  const found = new Set<Rule>([...findCodeSinks(frontmatter?.[1] ?? ""), ...scripts.flatMap(findCodeSinks)]);
  if (/\bset:html\b/.test(template)) found.add("set-html");
  return [...found];
};

interface Planted {
  readonly label: string;
  readonly expect: ReadonlyArray<Rule>;
  readonly source: string;
  readonly kind: Kind;
}

const planted = (label: string, expect: Rule | "", source: string, kind: Kind = "js"): Planted => ({
  label,
  expect: expect === "" ? [] : [expect],
  source,
  kind,
});

const SINKS_SELF_CHECK: ReadonlyArray<Planted> = Object.freeze([
  planted("JSON.parse", "json-parse", "JSON.parse(x);"),
  planted("JSON.parse by key", "json-parse", `JSON["parse"](x);`),
  planted("Schema.decodeUnknownSync", "schema-decode", "Schema.decodeUnknownSync(s)(x);"),
  planted("eval", "eval", `eval("1");`),
  planted("new Function", "new-function", `new Function("x");`),
  planted("innerHTML", "inner-html", "el.innerHTML = x;"),
  planted("innerHTML by key", "inner-html", `el["innerHTML"] = x;`),
  planted("outerHTML", "outer-html", "el.outerHTML = x;"),
  planted("insertAdjacentHTML", "insert-adjacent-html", `el.insertAdjacentHTML("beforeend", x);`),
  planted("document.write", "document-write", "document.write(x);"),
  planted("setAttribute on handler", "set-attribute-on", `el.setAttribute("onclick", x);`),
  planted("window.eval", "eval", `window.eval("1");`),
  planted("globalThis.eval", "eval", `globalThis.eval("1");`),
  planted("globalThis.JSON.parse", "json-parse", "globalThis.JSON.parse(x);"),
  planted("window.JSON.parse by key", "json-parse", `window["JSON"]["parse"](x);`),
  planted("globalThis.Function", "new-function", `globalThis.Function("return 1")();`),
  planted("setHTMLUnsafe", "set-html-unsafe", "el.setHTMLUnsafe(x);"),
  planted("setHTML", "set-html-unsafe", "el.setHTML(x);"),
  planted("parseHTMLUnsafe", "set-html-unsafe", "Document.parseHTMLUnsafe(x);"),
  planted("createContextualFragment", "contextual-fragment", "range.createContextualFragment(x);"),
  planted("new DOMParser", "dom-parser", `new DOMParser().parseFromString(x, "text/html");`),
  planted("srcdoc property", "srcdoc", "frame.srcdoc = x;"),
  planted("setAttribute srcdoc", "set-attribute-url", `frame.setAttribute("srcdoc", x);`),
  planted("setAttribute href", "set-attribute-url", `link.setAttribute("href", x);`),
  planted("setAttribute src", "set-attribute-url", `img.setAttribute("SRC", x);`),
  planted("setAttribute formaction", "set-attribute-url", `button.setAttribute("formaction", x);`),
  planted("setAttribute with a computed name", "set-attribute-dynamic", "el.setAttribute(name, x);"),
  planted("setTimeout with a string", "string-timer", `setTimeout("go()", 1);`),
  planted("window.setTimeout with a string", "string-timer", `window.setTimeout("go()", 1);`),
  planted("setInterval with a template", "string-timer", "setInterval(`go()`, 1);"),
  planted("set:html in a page template", "set-html", "---\nconst x = 1;\n---\n<div set:html={x} />\n", "astro"),
  planted("a sink in a page script", "inner-html", "---\n---\n<script>el.innerHTML = x;</script>\n", "astro"),
  planted("a sink in page frontmatter", "json-parse", "---\nJSON.parse(x);\n---\n<p>hi</p>\n", "astro"),
  planted(
    "prose and safe calls are clean",
    "",
    [
      "// JSON.parse, eval(x), new Function, el.innerHTML, el.outerHTML, document.write and set:html are banned",
      "/* Schema.decodeUnknownSync(s) and setTimeout('go()', 1) too */",
      `const prose = "call JSON.parse never, nor el.innerHTML = x";`,
      "setTimeout(fn, 1);",
      `el.setAttribute("title", x);`,
    ].join("\n"),
  ),
]);

/** The labels of planted cases the scan misjudges; an empty table cannot prove anything, so it is a failure. */
const runSinksSelfCheck = (table: ReadonlyArray<Planted>): ReadonlyArray<string> =>
  table.length === 0
    ? ["no planted case"]
    : table
        .filter((c) => JSON.stringify([...findSinks(c.source, c.kind)].sort()) !== JSON.stringify([...c.expect].sort()))
        .map((c) => c.label);

const PLAYGROUND = new URL("../src/playground/", import.meta.url);
const PAGE = new URL("../src/pages/playground.astro", import.meta.url);

describe("the playground holds no code or HTML sink (PLAY-02)", () => {
  it("every planted sample is judged as expected before the real files are read", () => {
    expect(runSinksSelfCheck(SINKS_SELF_CHECK)).toStrictEqual([]);
  });

  it("every rule is expected by at least one planted sample", () => {
    const expected = new Set(SINKS_SELF_CHECK.flatMap((c) => c.expect));
    expect(RULES.filter((rule) => !expected.has(rule))).toStrictEqual([]);
  });

  it("an emptied table is a failure, and a misjudged sample is reported by its label", () => {
    expect(runSinksSelfCheck([])).toStrictEqual(["no planted case"]);
    expect(runSinksSelfCheck([planted("wrong", "eval", "JSON.parse(x);")])).toStrictEqual(["wrong"]);
  });

  it("the engine, worker, page script and page hold no banned form", () => {
    const files = [
      ...readdirSync(PLAYGROUND)
        .filter((name) => name.endsWith(".js"))
        .map((name) => ({ name, kind: "js" as const, url: new URL(name, PLAYGROUND) })),
      { name: "playground.astro", kind: "astro" as const, url: PAGE },
    ];
    // The floor is the twelve playground modules plus the page: a module that leaves `src/playground/` or stops
    // ending in `.js` fails here instead of slipping past the scan.
    expect(files.length).toBeGreaterThanOrEqual(13);
    for (const file of files) {
      expect({ file: file.name, sinks: findSinks(readFileSync(file.url, "utf8"), file.kind) }).toStrictEqual({
        file: file.name,
        sinks: [],
      });
    }
  });
});
