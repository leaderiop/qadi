import { allOf, fromJsonValue, hasPermission, hasRole, permission, toJsonValue } from "@qadi/core";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { runPlayground } from "../src/playground/engine.js";
import { reference } from "./reference.ts";

type Outcome = Awaited<ReturnType<typeof run>>;
type Decided = Extract<Outcome, { readonly _tag: "Decided" }>;

const run = (input: { policy: string; subject: string; resource: string; action: string }) =>
  Effect.runPromise(runPlayground(input));

/** Narrows an outcome to a decision, failing the test with the outcome shown when it is not one. */
const decided = (outcome: Outcome): Decided => {
  if (outcome._tag !== "Decided") throw new Error(`expected a decision, got ${JSON.stringify(outcome)}`);
  return outcome;
};

const heroPolicy = allOf([
  hasRole("editor"),
  hasPermission(permission("doc", "read"), { fields: ["id", "title"] }),
]);
const heroPolicyValue = await Effect.runPromise(toJsonValue(heroPolicy));

const resourceValue = { id: "doc-1", title: "Quarterly report", internalNotes: "Draft figures" };
const scenarios = {
  editor: {
    subject: { id: "u1", roles: ["editor"], permissions: ["doc:read"], attributes: {} },
    action: "read",
  },
  anonymous: {
    subject: { id: "anonymous", roles: [], permissions: [], attributes: {} },
    action: "read",
  },
};

const runScenario = (name: keyof typeof scenarios) => {
  const { subject, action } = scenarios[name];
  return run({
    policy: JSON.stringify(heroPolicyValue),
    subject: JSON.stringify(subject),
    resource: JSON.stringify(resourceValue),
    action,
  });
};

describe("runPlayground equals core (PLAY-01)", () => {
  for (const name of ["editor", "anonymous"] as const) {
    it(`the ${name} scenario matches the reference on verdict, trace, explanation, fields and reason`, async () => {
      const outcome = decided(await runScenario(name));
      const expected = await Effect.runPromise(
        reference({
          policy: heroPolicyValue,
          subject: scenarios[name].subject,
          resource: resourceValue,
          action: scenarios[name].action,
        }),
      );
      expect({
        verdict: outcome.verdict,
        trace: outcome.trace,
        explanation: outcome.explanation,
        visibleFields: outcome.visibleFields,
        reason: outcome.reason,
      }).toStrictEqual(expected);
    });
  }

  it("starts from a hero policy that core itself decodes back unchanged", async () => {
    expect(await Effect.runPromise(fromJsonValue(heroPolicyValue))).toStrictEqual(heroPolicy);
  });

  it("allows the editor with the fields the policy names", async () => {
    const outcome = decided(await runScenario("editor"));
    expect(outcome.verdict).toBe("Allow");
    expect(outcome.visibleFields).toStrictEqual(["id", "title"]);
  });

  it("denies the anonymous subject and says which role it lacks", async () => {
    const outcome = decided(await runScenario("anonymous"));
    expect(outcome.verdict).toBe("Deny");
    expect(outcome.reason).toBe("subject lacks role 'editor'");
  });

  it("answers in plain data that survives structuredClone, with no timing or evaluation id", async () => {
    for (const name of ["editor", "anonymous"] as const) {
      const outcome = await runScenario(name);
      expect(structuredClone(outcome)).toStrictEqual(outcome);
      expect(Object.keys(outcome)).not.toContain("durationMillis");
      expect(Object.keys(outcome)).not.toContain("evaluationId");
    }
  });
});
