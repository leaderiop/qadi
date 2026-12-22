import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as C from "@qadi/core";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { extractCodeFences } from "../../../scripts/lib/extract-code-fences.mjs";

// The doc gates compile a fence and never run it, so a policy that answers the opposite of its prose compiles too.
// These cases run the page's own code and ask it the question the prose answers.

const docs = resolve(import.meta.dirname, "../src/content/docs/docs");

/** The names `names` declared by the page's first fence that declares `names[0]`. */
const fromPage = (page: string, ...names: [string, ...Array<string>]): Record<string, C.Policy> => {
  const fence = extractCodeFences(readFileSync(resolve(docs, page), "utf8"))
    .find((block) => new RegExp(`const ${names[0]} `).test(block.source));
  if (fence === undefined) throw new Error(`${page}: no fence declares ${names[0]}`);
  const body = fence.source.replace(/^import [\s\S]*?;$/gm, "").replace(/^export /gm, "");
  // The fence's names come from `@qadi/core`; anything else it imports is used only by code it never runs here.
  const scope = { ...C, Effect, compileSql: undefined };
  return new Function(...Object.keys(scope), `${body}\nreturn { ${names.join(", ")} };`)(...Object.values(scope));
};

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
    const { documentAccess } = fromPage("concepts/rule-tables.md", "documentAccess");
    expect(ask(documentAccess, { roles: ["owner"] }, { id: "d", locked: true })).toBe("Deny");
    expect(ask(documentAccess, { roles: ["owner"] }, { id: "d" })).toBe("Allow");
  });

  it.each(["ownsResource", "canEdit"])("matchers: %s reads the resource's owner, not the subject's", (name) => {
    const policy = fromPage("concepts/matchers.md", name)[name];
    expect(ask(policy, { id: "u1" }, { owner: "u1" })).toBe("Allow");
    expect(ask(policy, { id: "u1", attributes: { owner: "u1" } }, { owner: "u2" })).toBe("Deny");
  });
});
