import {
  allOf,
  fromJsonValue,
  hasAction,
  hasPermission,
  hasRole,
  permission,
  toJsonValue,
} from "@qadi/core";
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

const LIMIT = 65_536;
const editorSubject = JSON.stringify(scenarios.editor.subject);
const anonymousSubject = JSON.stringify(scenarios.anonymous.subject);
const heroText = JSON.stringify(heroPolicyValue);
const resourceText = JSON.stringify(resourceValue);
const valid = { policy: heroText, subject: editorSubject, resource: resourceText, action: "read" };

/** A resource object padded so its text is exactly `length` UTF-16 code units. */
const resourceOfLength = (length: number): string => {
  const shell = JSON.stringify({ id: "doc-1", pad: "" });
  return JSON.stringify({ id: "doc-1", pad: "a".repeat(length - shell.length) });
};

/** `levels` nested `AllOf` policies around one `HasRole`, with a field strategy so they decode deeper. */
const nestedAllOf = (levels: number): string =>
  `${`{"_tag":"AllOf","policies":[`.repeat(levels)}{"_tag":"HasRole","role":"editor"}${`],"fieldStrategy":"Intersection"}`.repeat(levels)}`;

describe("refusals and bounds (PLAY-02)", () => {
  for (const field of ["policy", "subject", "resource"] as const) {
    it(`an empty ${field} is refused as not JSON and names the ${field}`, async () => {
      const outcome = await run({ ...valid, [field]: "" });
      expect(outcome).toMatchObject({ _tag: "Refused", input: field, reason: "NotJson" });
    });
  }

  it("an empty action means no action, and a policy that reads the action then fails", async () => {
    expect((await run({ ...valid, action: "" }))._tag).toBe("Decided");
    const needsAction = JSON.stringify(
      await Effect.runPromise(toJsonValue(allOf([hasRole("editor"), hasAction("publish")]))),
    );
    expect(await run({ ...valid, policy: needsAction, action: "" })).toMatchObject({
      _tag: "Failed",
      error: "MissingAction",
    });
    expect(decided(await run({ ...valid, policy: needsAction, action: "publish" })).verdict).toBe("Allow");
  });

  it("text that is not JSON is refused as not JSON", async () => {
    expect(await run({ ...valid, policy: "{" })).toMatchObject({ _tag: "Refused", input: "policy", reason: "NotJson" });
  });

  it("an excess policy key is malformed and the message names the key", async () => {
    const outcome = await run({ ...valid, policy: `{"_tag":"HasRole","role":"editor","extra":1}` });
    expect(outcome).toMatchObject({ _tag: "Refused", input: "policy", reason: "Malformed" });
    if (outcome._tag !== "Refused") return;
    expect(outcome.message).toContain("Expected no excess property");
    expect(outcome.message).toContain(`["extra"]`);
  });

  it("a permission without a colon is malformed and the message names its position", async () => {
    const subject = JSON.stringify({ id: "u1", roles: [], permissions: ["noColon"], attributes: {} });
    const outcome = await run({ ...valid, subject });
    expect(outcome).toMatchObject({ _tag: "Refused", input: "subject", reason: "Malformed" });
    if (outcome._tag !== "Refused") return;
    expect(outcome.message).toContain(`["permissions"][0]`);
  });

  it("an extra top-level subject key is malformed", async () => {
    const subject = JSON.stringify({ ...scenarios.editor.subject, admin: true });
    expect(await run({ ...valid, subject })).toMatchObject({ _tag: "Refused", input: "subject", reason: "Malformed" });
  });

  it("a policy nested past the decode bound is too deep and says how deep is allowed", async () => {
    const deep = `${"[".repeat(30_000)}${"]".repeat(30_000)}`;
    expect(await run({ ...valid, policy: deep })).toStrictEqual({
      _tag: "Refused",
      input: "policy",
      reason: "TooDeep",
      message: "Policy is nested deeper than 256 levels.",
    });
  });

  it("a resource nested past the decode bound is too deep and names the resource", async () => {
    const deep = `${"[".repeat(30_000)}${"]".repeat(30_000)}`;
    expect(await run({ ...valid, resource: deep })).toStrictEqual({
      _tag: "Refused",
      input: "resource",
      reason: "TooDeep",
      message: "Resource is nested deeper than 256 levels.",
    });
  });

  it("a policy that decodes but is deeper than evaluation allows is a failure, not a refusal", async () => {
    expect(await run({ ...valid, policy: nestedAllOf(70) })).toMatchObject({
      _tag: "Failed",
      error: "PolicyTooDeep",
    });
  });

  it("an input of exactly 65,536 code units is decoded", async () => {
    const resource = resourceOfLength(LIMIT);
    expect(resource.length).toBe(LIMIT);
    expect((await run({ ...valid, resource }))._tag).toBe("Decided");
  });

  it("an input of 65,537 code units is too large and the message gives both counts and the unit", async () => {
    const resource = resourceOfLength(LIMIT + 1);
    expect(resource.length).toBe(LIMIT + 1);
    expect(await run({ ...valid, resource })).toStrictEqual({
      _tag: "Refused",
      input: "resource",
      reason: "TooLarge",
      message: "Resource is 65,537 characters long, counted in UTF-16 code units; the limit is 65,536.",
    });
  });

  it("the bound counts UTF-16 code units, not code points", async () => {
    const atLimit = "\u{1F600}".repeat(32_768);
    expect(atLimit.length).toBe(LIMIT);
    expect(await run({ ...valid, resource: atLimit })).toMatchObject({ reason: "NotJson" });
    const over = `${atLimit}a`;
    expect([...over].length).toBe(32_769);
    expect(await run({ ...valid, resource: over })).toMatchObject({
      _tag: "Refused",
      input: "resource",
      reason: "TooLarge",
    });
  });

  it("an oversize action is refused as too large", async () => {
    expect(await run({ ...valid, action: "a".repeat(LIMIT + 1) })).toMatchObject({
      _tag: "Refused",
      input: "action",
      reason: "TooLarge",
    });
  });

  it("lengths are checked before any decode, so an oversize subject beats a policy that is not JSON", async () => {
    const outcome = await run({ ...valid, policy: "{", subject: "a".repeat(LIMIT + 1) });
    expect(outcome).toMatchObject({ _tag: "Refused", input: "subject", reason: "TooLarge" });
  });

  it("with every input oversize the policy is the one refused", async () => {
    const big = "a".repeat(LIMIT + 1);
    const outcome = await run({ policy: big, subject: big, resource: big, action: big });
    expect(outcome).toMatchObject({ input: "policy", reason: "TooLarge" });
  });

  it("decoding runs policy, subject, resource, so a broken subject beats a broken resource", async () => {
    const outcome = await run({ ...valid, subject: "{", resource: "{" });
    expect(outcome).toMatchObject({ _tag: "Refused", input: "subject", reason: "NotJson" });
    expect(await run({ ...valid, policy: "{", subject: "{" })).toMatchObject({ input: "policy" });
    expect(await run({ ...valid, subject: anonymousSubject, resource: "{" })).toMatchObject({
      input: "resource",
    });
  });
});
