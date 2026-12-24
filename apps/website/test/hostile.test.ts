import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { makeDiffSession, runAssertions, runPlayground, runWhoCan } from "../src/playground/engine.js";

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

const subjectWith = (attributes: string) =>
  `{"id":"u1","roles":["editor"],"permissions":[],"attributes":${attributes}}`;
const subjectOfLength = (length: number) => {
  const shell = subjectWith(`{"bio":""}`).length;
  return subjectWith(`{"bio":"${"a".repeat(length - shell)}"}`);
};
const proto = `{"__proto__":{"admin":true},"id":"u1","roles":[],"permissions":[],"attributes":{}}`;
const nestedAnyOf = (levels: number) =>
  `${`{"_tag":"AnyOf","fieldStrategy":"Union","policies":[`.repeat(levels)}${policy}${"]}".repeat(levels)}`;

const shared = { policy, resource, action: "read" };

type Row = { readonly _tag: string; readonly index?: number; readonly reason?: string };

const assertionRows = (outcome: unknown): ReadonlyArray<Row> => {
  expect(outcome).toMatchObject({ _tag: "Asserted" });
  return outcome !== null && typeof outcome === "object" && "rows" in outcome && Array.isArray(outcome.rows)
    ? outcome.rows
    : [];
};

interface InputVector {
  readonly name: string;
  /** Built before the clock starts and returns the call to time, so only the engine is timed. */
  readonly prepare: () => () => Promise<unknown>;
  readonly check: (outcome: unknown) => void;
}

/** One row per hostile input of the workbench tabs, each naming the outcome it must resolve to. */
const INPUT_VECTORS: ReadonlyArray<InputVector> = [
  {
    name: "assertions: 20 rows of 65,000 characters",
    prepare: () => {
      const rows = Array.from({ length: 20 }, () => ({ subject: subjectOfLength(65_000) }));
      return () => Effect.runPromise(runAssertions({ ...shared, rows }));
    },
    check: (outcome) => {
      const rows = assertionRows(outcome);
      expect(rows).toHaveLength(20);
      expect(rows.every((row) => row._tag === "RowDecided")).toBe(true);
    },
  },
  {
    name: "assertions: 20 rows of 30,000 nested arrays",
    prepare: () => {
      const rows = Array.from({ length: 20 }, () => ({ subject: nestedArrays(30_000) }));
      return () => Effect.runPromise(runAssertions({ ...shared, rows }));
    },
    check: (outcome) => {
      const rows = assertionRows(outcome);
      expect(rows).toHaveLength(20);
      expect(rows.every((row) => row._tag === "RowRefused" && row.reason === "TooDeep")).toBe(true);
    },
  },
  {
    name: "assertions: one row of 70,000 characters",
    prepare: () => {
      const rows = [{ subject: "a".repeat(70_000) }];
      return () => Effect.runPromise(runAssertions({ ...shared, rows }));
    },
    check: (outcome) => expect(assertionRows(outcome)).toMatchObject([{ _tag: "RowRefused", reason: "TooLarge" }]),
  },
  {
    name: "assertions: a __proto__ key in a row's subject",
    prepare: () => () => Effect.runPromise(runAssertions({ ...shared, rows: [{ subject: proto }, { subject }] })),
    check: (outcome) =>
      expect(assertionRows(outcome)).toMatchObject([{ _tag: "RowRefused", reason: "Malformed" }, { _tag: "RowDecided" }]),
  },
  {
    name: "subjects: a 5 MB string",
    prepare: () => {
      const subjects = `"${"a".repeat(5_000_000)}"`;
      return () => Effect.runPromise(runWhoCan({ ...shared, subjects }));
    },
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "subjects", reason: "TooLarge" }),
  },
  {
    name: "subjects: 30,000 nested arrays",
    prepare: () => {
      const subjects = nestedArrays(30_000);
      return () => Effect.runPromise(runWhoCan({ ...shared, subjects }));
    },
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "subjects", reason: "TooDeep" }),
  },
  {
    name: "subjects: 9,000 empty objects",
    prepare: () => {
      const subjects = `[${Array.from({ length: 9_000 }, () => "{}").join(",")}]`;
      return () => Effect.runPromise(runWhoCan({ ...shared, subjects }));
    },
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "subjects", reason: "TooMany" }),
  },
  {
    name: "subjects: 100 subjects of 600 characters",
    prepare: () => {
      const subjects = `[${Array.from({ length: 100 }, () => subjectOfLength(600)).join(",")}]`;
      return () => Effect.runPromise(runWhoCan({ ...shared, subjects }));
    },
    check: (outcome) => {
      expect(outcome).toMatchObject({ _tag: "Answered", failed: [] });
      expect(outcome).toHaveProperty("decided.length", 100);
    },
  },
  {
    name: "subjects: a __proto__ key at the top of an element",
    prepare: () => () => Effect.runPromise(runWhoCan({ ...shared, subjects: `[${proto}]` })),
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "subjects", reason: "Malformed" }),
  },
  {
    name: "subjects: a __proto__ key under an element's attributes",
    prepare: () => () =>
      Effect.runPromise(runWhoCan({ ...shared, subjects: `[${subjectWith(`{"__proto__":{"admin":true}}`)}]` })),
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Answered", decided: [{ position: 1, verdict: "Allow" }] }),
  },
  {
    name: "baseline: a 200-deep policy",
    prepare: () => () => Effect.runPromise(makeDiffSession().pin({ ...base, policy: nestedAnyOf(200) })),
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "policy", reason: "TooDeep" }),
  },
  {
    name: "baseline: a 5 MB policy",
    prepare: () => {
      const hostile = { ...base, policy: `"${"a".repeat(5_000_000)}"` };
      return () => Effect.runPromise(makeDiffSession().pin(hostile));
    },
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "policy", reason: "TooLarge" }),
  },
  {
    name: "baseline: a __proto__ key in the policy",
    prepare: () => () =>
      Effect.runPromise(
        makeDiffSession().pin({ ...base, policy: `{"_tag":"HasRole","role":"editor","__proto__":{"admin":true}}` }),
      ),
    check: (outcome) => expect(outcome).toMatchObject({ _tag: "Refused", input: "policy", reason: "Malformed" }),
  },
];

describe("the workbench inputs' hostile vectors finish within 1,000 ms (PLAY-06 to PLAY-08)", () => {
  for (const vector of INPUT_VECTORS) {
    it(`${vector.name} resolves to its outcome in time`, async () => {
      const call = vector.prepare();
      const prototypeBefore = Object.getOwnPropertyNames(Object.prototype);
      const started = performance.now();
      const outcome = await call();
      const elapsed = performance.now() - started;
      console.info(`vector "${vector.name}": ${elapsed.toFixed(1)} ms`);
      vector.check(outcome);
      expect(elapsed).toBeLessThan(BOUND_MILLIS);
      expect(Object.getOwnPropertyNames(Object.prototype)).toStrictEqual(prototypeBefore);
      expect(Object.prototype).not.toHaveProperty("admin");
    });
  }
});
