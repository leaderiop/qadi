import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as C from "@qadi/core";
import * as Effect from "effect/Effect";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { extractCodeFences } from "../../../scripts/lib/extract-code-fences.mjs";

// The doc gates compile a fence and never run it, so a policy that answers the opposite of its prose compiles too.
// These cases run the page's own code and ask it the question the prose answers.

const docs = resolve(import.meta.dirname, "../src/content/docs/docs");

/** The `name` that each fence of the page declaring it holds, in page order. */
const everyFromPage = (page: string, name: string): ReadonlyArray<C.Policy> => {
  const fences = extractCodeFences(readFileSync(resolve(docs, page), "utf8"))
    .filter((block) => new RegExp(`const ${name} `).test(block.source));
  if (fences.length === 0) throw new Error(`${page}: no fence declares ${name}`);
  // The fence's names come from `@qadi/core`; anything else it imports is used only by code it never runs here.
  const scope = { ...C, Effect, compileSql: undefined };
  return fences.map((fence) => {
    const js = ts.transpileModule(fence.source, { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText;
    const body = js.replace(/^import [\s\S]*?;$/gm, "").replace(/^export (?:\{\};$)?/gm, "");
    return new Function(...Object.keys(scope), `${body}\nreturn ${name};`)(...Object.values(scope));
  });
};

const fromPage = (page: string, name: string): C.Policy | undefined => everyFromPage(page, name)[0];

/** The row filter a subject with these attributes gets: its tag, `False` selecting no row. */
const filterTag = (policy: C.Policy, attributes: Record<string, unknown>) =>
  Effect.runSync(
    C.toPredicate(policy).pipe(
      Effect.map((predicate) => predicate._tag),
      Effect.provide(C.currentSubjectLayer(C.makeSubject({ id: "u1", attributes }))),
      Effect.provide(C.EvaluationServicesNone),
    ),
  );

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

  it("multi-tenancy: every example of the page is guarded", () => {
    expect(everyFromPage("guides/multi-tenancy.md", "sameTenant")).toHaveLength(3);
  });
});
