/**
 * Checks that every API name the landing page shows is a root export of a public package.
 *
 * A name on the homepage is one a visitor copies into code. The one-line feature demos are
 * too fragmentary to compile, so their names are read as text and checked against the root
 * surface `scripts/lib/public-surface.mjs` reads for `node scripts/check-api-surface.mjs`;
 * there is no second list of what a package exports. The architecture scenarios' last trace
 * line must also name a call the hero sample makes, so the diagram and the code agree.
 */

/**
 * Names a demo declares itself, which are no export of any package. The typed-witness demo
 * (`handler(auth: Authorized<Write>)`) declares `handler`; nothing else is admitted here.
 */
const LOCAL_NAMES = Object.freeze(new Set(["handler"]));

const IDENT = "[A-Za-z_$][\\w$]*";
// A call: an identifier directly followed by `(`, not a member (`.check(`) or part of a longer word.
const CALL = new RegExp(`(?<![.\\w$])(${IDENT})\\(`, "g");
// A component: `<Name`, not a generic (`Authorized<P>`) or a closing tag (`</Can>`).
const COMPONENT = new RegExp(`(?<!\\w)<(${IDENT})`, "g");

const escapeRegExp = (text) => text.replace(/[$.*+?^{}()|[\]\\]/g, "\\$&");

/** Every `{ where, name }` the landing shows; an empty `name` is a label with an empty part. */
export const landingNames = ({ features, apiRows, featDemos }) => {
  const items = [];
  for (const [i, feature] of features.entries()) {
    for (const part of feature.api.split("·")) {
      items.push({ where: `features[${i}].api`, name: part.trim().replace(/<[^>]*>$/, "") });
    }
  }
  for (const [i, row] of apiRows.entries()) items.push({ where: `apiRows[${i}].call`, name: row.call });
  for (const [i, demo] of featDemos.entries()) {
    for (const re of [CALL, COMPONENT]) {
      for (const match of demo.matchAll(re)) {
        if (!LOCAL_NAMES.has(match[1])) items.push({ where: `featDemos[${i}]`, name: match[1] });
      }
    }
  }
  return items;
};

/** Every problem with `items` and `arch`; an empty array means every name is real and the scenarios agree. */
export const checkLandingNames = ({ items, exports, packageNames, arch, heroText }) => {
  const problems = [];
  if (items.length === 0) problems.push("[empty-input] no landing name was read");
  for (const { where, name } of items) {
    if (name === "") problems.push(`[empty-input] ${where}: an empty name`);
    else if (name.startsWith("@qadi/")) {
      if (!packageNames.has(name)) problems.push(`[unknown-package] ${where}: ${name}`);
    } else if (!exports.has(name)) problems.push(`[unknown-export] ${where}: ${name}`);
  }
  for (const scenario of arch) {
    const last = scenario.trace.at(-1)?.[0] ?? "";
    const name = new RegExp(`^${IDENT}`).exec(last)?.[0];
    if (name === undefined || !exports.has(name)) {
      problems.push(`[unknown-export] arch "${scenario.label}": ${name ?? last}`);
    } else if (!new RegExp(`(?<![\\w$])${escapeRegExp(name)}\\(`).test(heroText)) {
      problems.push(`[arch-disagrees] ${scenario.label}: ${name} is not a call the hero makes`);
    }
  }
  return problems;
};

const EXPORTS = new Set(["enforce", "enforceProjected", "guard", "Authorized", "obliged", "decide", "ObligationHandler"]);
const PACKAGES = new Set(["@qadi/core"]);
const HERO = "const view = enforceProjected(loadDocument, canReadTitle);";
const ARCH = [{ label: "subject: editor", trace: [["▶ evaluate", "c"], ["enforceProjected → { id, title }", "c"]] }];
const BASE = {
  features: [{ api: "enforceProjected" }, { api: "guard · Authorized<P>" }, { api: "@qadi/core" }],
  apiRows: [{ call: "decide" }],
  featDemos: ["obliged(x)", "await qadi.check(x)", "handler(auth)"],
  arch: ARCH,
  heroText: HERO,
};
const planted = (label, expect, change) => ({ label, input: { ...BASE, ...change }, expect });

/**
 * Planted inputs, each with the tag the problems must carry (`[]` for the control that must
 * pass); the website doc-example checker runs them every time, so a check that stops
 * refusing a bad name fails there rather than quietly passing the page.
 */
export const LANDING_NAMES_SELF_CHECK = Object.freeze([
  planted("every name real", [], {}),
  planted("an unexported option key in a label", "[unknown-export]", { features: [{ api: "obliged · onObligations" }] }),
  planted("a package that does not exist", "[unknown-package]", { features: [{ api: "@qadi/nope" }] }),
  planted("a demo calling an unexported name", "[unknown-export]", { featDemos: ["bogus(x)"] }),
  planted("a demo using an unexported component", "[unknown-export]", { featDemos: ["<Bogus x>"] }),
  planted("an arch line naming a call the hero does not make", "[arch-disagrees]", {
    arch: [{ label: "subject: anonymous", trace: [["enforce → AccessDenied", "c"]] }],
  }),
  planted("an arch line beginning with a non-export", "[unknown-export]", {
    arch: [{ label: "subject: anonymous", trace: [["bogus → AccessDenied", "c"]] }],
  }),
  planted("no labels at all", "[empty-input]", { features: [], apiRows: [], featDemos: [] }),
  planted("an empty part between two separators", "[empty-input]", { features: [{ api: "guard ·  · Authorized<P>" }] }),
]);

/** The labels of the planted cases that were not judged as expected. */
export const runLandingNamesSelfCheck = () =>
  LANDING_NAMES_SELF_CHECK.filter(({ input, expect }) => {
    const problems = checkLandingNames({
      items: landingNames(input),
      exports: EXPORTS,
      packageNames: PACKAGES,
      arch: input.arch,
      heroText: input.heroText,
    });
    return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
  }).map(({ label }) => label);
