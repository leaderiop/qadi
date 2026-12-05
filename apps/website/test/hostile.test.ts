import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { runPlayground } from "../src/playground/engine.js";

const BOUND_MILLIS = 1_000;

const policy = `{"_tag":"HasRole","role":"editor"}`;
const subject = `{"id":"u1","roles":["editor"],"permissions":[],"attributes":{}}`;
const resource = `{"id":"doc-1"}`;
const base = { policy, subject, resource, action: "read" };

const nestedArrays = (levels: number) => `${"[".repeat(levels)}${"]".repeat(levels)}`;
const nestedAllOf = (levels: number) =>
  `${`{"_tag":"AllOf","policies":[`.repeat(levels)}${policy}${"]}".repeat(levels)}`;

interface Vector {
  readonly name: string;
  /** Built before the clock starts, so only the engine is timed. */
  readonly input: () => { policy: string; subject: string; resource: string; action: string };
  readonly expect: Readonly<Record<string, string>>;
}

/** One row per hostile input, so a change in the count is visible in review. */
const VECTORS: ReadonlyArray<Vector> = [
  {
    name: "an excess property in the policy",
    input: () => ({ ...base, policy: `{"_tag":"HasRole","role":"editor","extra":1}` }),
    expect: { _tag: "Refused", input: "policy", reason: "Malformed" },
  },
  {
    name: "50,000 nested arrays",
    input: () => ({ ...base, policy: nestedArrays(50_000) }),
    expect: { _tag: "Refused", input: "policy", reason: "TooLarge" },
  },
  {
    name: "50,000 nested AllOf objects",
    input: () => ({ ...base, policy: nestedAllOf(50_000) }),
    expect: { _tag: "Refused", input: "policy", reason: "TooLarge" },
  },
  {
    name: "30,000 nested arrays, under the length cap",
    input: () => ({ ...base, policy: nestedArrays(30_000) }),
    expect: { _tag: "Refused", input: "policy", reason: "TooDeep" },
  },
  {
    name: "200 nested AllOf objects, under the length cap",
    input: () => ({ ...base, policy: nestedAllOf(200) }),
    expect: { _tag: "Refused", input: "policy", reason: "TooDeep" },
  },
  {
    name: "a 5 MB string",
    input: () => ({ ...base, policy: `"${"a".repeat(5_000_000)}"` }),
    expect: { _tag: "Refused", input: "policy", reason: "TooLarge" },
  },
  {
    name: "a 60,000-character role",
    input: () => ({ ...base, policy: `{"_tag":"HasRole","role":"${"a".repeat(60_000)}"}` }),
    expect: { _tag: "Decided", verdict: "Deny" },
  },
  {
    name: "text that is not JSON",
    input: () => ({ ...base, policy: "not json" }),
    expect: { _tag: "Refused", input: "policy", reason: "NotJson" },
  },
  {
    name: "a __proto__ key in the policy",
    input: () => ({ ...base, policy: `{"_tag":"HasRole","role":"editor","__proto__":{"x":1}}` }),
    expect: { _tag: "Refused", input: "policy", reason: "Malformed" },
  },
  {
    name: "a __proto__ key in the subject's attributes",
    input: () => ({
      ...base,
      subject: `{"id":"u1","roles":["editor"],"permissions":[],"attributes":{"__proto__":{"admin":true}}}`,
    }),
    expect: { _tag: "Decided", verdict: "Allow" },
  },
];

describe("hostile vectors finish within 1,000 ms (PLAY-02)", () => {
  for (const vector of VECTORS) {
    it(`${vector.name} resolves to its outcome in time`, async () => {
      const input = vector.input();
      const prototypeBefore = Object.getOwnPropertyNames(Object.prototype);
      const started = performance.now();
      const outcome = await Effect.runPromise(runPlayground(input));
      const elapsed = performance.now() - started;
      console.info(`vector "${vector.name}": ${elapsed.toFixed(1)} ms`);
      expect(outcome).toMatchObject(vector.expect);
      expect(elapsed).toBeLessThan(BOUND_MILLIS);
      expect(Object.getOwnPropertyNames(Object.prototype)).toStrictEqual(prototypeBefore);
      expect(Object.prototype).not.toHaveProperty("admin");
      expect(Object.prototype).not.toHaveProperty("x");
    });
  }
});
