import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as C from "@qadi/core";
import * as Effect from "effect/Effect";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { extractFences } from "../../../scripts/lib/extract-code-fences.mjs";

// The doc gates compile a fence and never run it, so a policy that answers the opposite of its prose compiles too.
// These cases run the page's own code and ask it the question the prose answers.

const docs = resolve(import.meta.dirname, "../src/content/docs/docs");

/** The `name` that each fence of the page declaring it holds, in page order. */
const everyFromPage = (page: string, name: string): ReadonlyArray<C.Policy> => {
  // `ts` too: a package README's example can be a fragment no doc gate compiles.
  const fences = extractFences(readFileSync(resolve(docs, page), "utf8"))
    .filter((block) => /^(?:ts|tsx|typescript)$/.test(block.lang) && new RegExp(`const ${name} `).test(block.source));
  if (fences.length === 0) throw new Error(`${page}: no fence declares ${name}`);
  // The fence's names come from `@qadi/core`; anything else it imports is used only by code it never runs here.
  const scope = { ...C, Effect, compileSql: undefined };
  return fences.map((fence) => {
    // Only up to the declaration asked for: what follows it runs the example, with layers and an `await`.
    const parsed = ts.createSourceFile("fence.ts", fence.source, ts.ScriptTarget.ESNext, true);
    const declaring = parsed.statements.find(
      (statement) =>
        ts.isVariableStatement(statement) &&
        statement.declarationList.declarations.some((declaration) => declaration.name.getText(parsed) === name),
    );
    if (declaring === undefined) throw new Error(`${page}: ${name} is not a top-level const`);
    const source = fence.source.slice(0, declaring.end);
    const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText;
    const body = js.replace(/^import [\s\S]*?;$/gm, "").replace(/^export (?:\{\};$)?/gm, "");
    return new Function(...Object.keys(scope), `${body}\nreturn ${name};`)(...Object.values(scope));
  });
};

const fromPage = (page: string, name: string): C.Policy | undefined => everyFromPage(page, name)[0];

/** The row filter a subject with these attributes gets. */
const filterOf = (policy: C.Policy, attributes: Record<string, unknown>) =>
  Effect.runSync(
    C.toPredicate(policy).pipe(
      Effect.provide(C.currentSubjectLayer(C.makeSubject({ id: "u1", attributes }))),
      Effect.provide(C.EvaluationServicesNone),
    ),
  );

/** Its tag, `False` selecting no row. */
const filterTag = (policy: C.Policy, attributes: Record<string, unknown>) => filterOf(policy, attributes)._tag;

const ask = (
  policy: C.Policy | undefined,
  subject: { id?: string; roles?: Array<string>; attributes?: Record<string, unknown> },
  resource: Record<string, unknown>,
) => {
  if (policy === undefined) throw new Error("the page declares no such policy");
  const who = C.fromRoles({
    id: subject.id ?? "u1",
    roles: (subject.roles ?? []).map((name) => C.role({ name, permissions: [] })),
    attributes: subject.attributes ?? {},
  });
  return Effect.runSync(
    C.decide(policy, { resource }).pipe(
      Effect.map((decision) => decision._tag),
      Effect.provide(C.currentSubjectLayer(who)),
      Effect.provide(C.EvaluationServicesNone),
    ),
  );
};

describe("the policies the docs teach answer what their prose says (LEARN-02)", () => {
  it("rule tables: a locked document refuses even its owner", () => {
    const documentAccess = fromPage("concepts/rule-tables.md", "documentAccess");
    expect(ask(documentAccess, { roles: ["owner"] }, { id: "d", locked: true })).toBe("Deny");
    expect(ask(documentAccess, { roles: ["owner"] }, { id: "d" })).toBe("Allow");
  });

  it.each(["ownsResource", "canEdit"])("matchers: %s reads the resource's owner, not the subject's", (name) => {
    const policy = fromPage("concepts/matchers.md", name);
    expect(ask(policy, { id: "u1" }, { owner: "u1" })).toBe("Allow");
    expect(ask(policy, { id: "u1", attributes: { owner: "u1" } }, { owner: "u2" })).toBe("Deny");
  });

  it.each([
    ["guides/multi-tenancy.md", "sameTenant", "tenantId", "tenant_id"],
    ["guides/migrating-from-opa.md", "include", "department", "department"],
    ["../../../../../../README.md", "sameTenant", "tenantId", "tenantId"],
  ] as const)("%s: no %s without a value on the subject, so null never matches null", (page, name, attribute, column) => {
    const policies = everyFromPage(page, name);
    const director = { role: "director" };
    for (const policy of policies) {
      for (const absent of [{ [attribute]: null }, {}]) {
        expect(ask(policy, { attributes: { ...director, ...absent } }, { [column]: null })).toBe("Deny");
        expect(filterTag(policy, { ...director, ...absent })).toBe("False");
      }
      const t1 = { ...director, [attribute]: "t-1" };
      expect(ask(policy, { attributes: t1 }, { [column]: "t-1" })).toBe("Allow");
      expect(ask(policy, { attributes: t1 }, { [column]: null })).toBe("Deny");
      expect(filterTag(policy, t1)).toBe("Compare");
    }
  });

  // The examples outside the docs site: each admits a matching row only, whatever else its policy asks.
  const root = "../../../../../../";
  it.each([
    [`${root}packages/predicate-prisma/README.md`, "visible", "tenantId", {}, {}],
    [`${root}spec/behaviors/16-predicates.md`, "visible", "tenantId", {}, { ownerId: "u1" }],
    [`${root}spec/behaviors/31-predicate-compilation.md`, "visible", "tenantId", {}, {}],
    [`${root}spec/models/02-abac.md`, "canWorkCase", "site", { clearance: 5 }, { state: "open" }],
    [`${root}spec/models/21-orbac.md`, "inSameOrganisation", "orgId", {}, {}],
    [`${root}spec/models/35-row-level.md`, "visible", "tenantId", {}, { ownerId: "u1" }],
  ] as const)("%s: %s never matches a null %s", (page, name, attribute, held, row) => {
    const policy = fromPage(page, name);
    if (policy === undefined) throw new Error(`${page}: no ${name}`);
    for (const absent of [{ [attribute]: null }, {}]) {
      expect(ask(policy, { attributes: { ...held, ...absent } }, { ...row, [attribute]: null })).toBe("Deny");
      expect(filterTag(policy, { ...held, ...absent })).toBe("False");
    }
    const at = { ...held, [attribute]: "t-1" };
    expect(ask(policy, { attributes: at }, { ...row, [attribute]: "t-1" })).toBe("Allow");
    expect(ask(policy, { attributes: at }, { ...row, [attribute]: null })).toBe("Deny");
    expect(C.evaluatePredicate(filterOf(policy, at), { ...row, [attribute]: "t-1" })).toBe(true);
    expect(C.evaluatePredicate(filterOf(policy, at), { ...row, [attribute]: null })).toBe(false);
  });

  it("spec models 30 and 32: null engagement and null region match nothing", () => {
    const committed = fromPage(`${root}spec/models/30-chinese-wall.md`, "committed");
    const engaged = (company: unknown) => ({ attributes: { wall: { "retail-banking": company } } });
    expect(ask(committed, engaged("bank-b"), { company: "bank-b" })).toBe("Allow");
    expect(ask(committed, engaged(null), { company: null })).toBe("Deny");
    expect(ask(committed, {}, { company: null })).toBe("Deny");

    const mayStream = fromPage(`${root}spec/models/32-ucon.md`, "mayStream");
    const viewer = (region: unknown) => ({
      roles: ["subscriber"],
      attributes: { region, viewsRemaining: 3, deviceAttested: true, networkZone: "vpn" },
    });
    expect(ask(mayStream, viewer("eu"), { licenseeId: "u1", region: "eu" })).toBe("Allow");
    expect(ask(mayStream, viewer(null), { licenseeId: "u1", region: null })).toBe("Deny");
  });

  // The rule the cases above check one page at a time: an example that compares a resource attribute with a
  // subject's asks that the subject has one. `unguarded` returns each comparison no `exists()` in its fence covers.
  const COMPARES = /hasResourceAttribute\(\s*"[^"]+",\s*eq\(subject\("([^"]+)"\)\),?\s*\)/g;
  const unguarded = (markdown: string) =>
    extractFences(markdown).flatMap(({ source }) =>
      [...source.matchAll(COMPARES)].flatMap(([, path = ""]) => {
        const [first = "", ...rest] = path.split(".");
        const matcher = rest.reduceRight((inner, field) => `fieldMatch("${field}", ${inner})`, "exists()");
        return source.includes(`hasAttribute("${first}", ${matcher})`) ? [] : [path];
      }),
    );

  it("no example in the docs, the spec or a README compares with a subject attribute it does not guard", () => {
    const repo = resolve(docs, root);
    const pages = globSync(["README.md", "packages/*/README.md", "examples/*/README.md", "spec/**/*.md", "apps/website/src/content/docs/**/*.{md,mdx}"], { cwd: repo });
    const found = pages.flatMap((page) =>
      unguarded(readFileSync(resolve(repo, page), "utf8")).map((path) => `${page}: ${path}`),
    );
    expect(found).toEqual([]);
    expect(pages.length).toBeGreaterThan(100);

    const bare = 'hasResourceAttribute("t", eq(subject("a.b")))';
    const fence = (code: string) => `\`\`\`typescript\n${code}\n\`\`\`\n`;
    expect(unguarded(fence(bare))).toEqual(["a.b"]);
    expect(unguarded(fence(`allOf([hasAttribute("a", fieldMatch("b", exists())), ${bare}])`))).toEqual([]);
  });

  it("multi-tenancy: every example of the page is guarded", () => {
    expect(everyFromPage("guides/multi-tenancy.md", "sameTenant")).toHaveLength(3);
  });
});
