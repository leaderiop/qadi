import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Hash from "effect/Hash";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { subjectEquivalence } from "../src/AuthSubject.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { eq, subjectId } from "../src/Matcher.ts";
import { allOf, hasAction, hasResourceAttribute, hasRole, makeRoleName } from "../src/Policy.ts";
import type { Policy, RoleName } from "../src/Policy.ts";
import { toPredicate } from "../src/Predicate.ts";
import { canonicalKey } from "../src/PortKey.ts";
import { QUESTION_KEY_BOUND, questionKey, questionOf } from "../src/Question.ts";
import { questionKeyParts } from "../src/Question.ts";
import type { EvaluateOptions, Question, QuestionOptions } from "../src/Question.ts";
import type { Resource } from "../src/Resource.ts";
import { policyArbitrary, subjectWith, testLayer } from "./helpers.ts";

const subject = subjectWith({});
const policy = hasRole("admin");

/**
 * Two distinct values per `EvaluateOptions` field. Typed over the key set, so
 * adding an option without classifying it here is a compile error (TS2741).
 */
const samples: { readonly [K in keyof EvaluateOptions]-?: readonly [EvaluateOptions[K], EvaluateOptions[K]] } = {
  resource: [{ id: "a" }, { id: "b" }],
  action: ["read", "write"],
  maxDepth: [3, 10],
  concurrency: [undefined, "unbounded"],
  evaluationId: [undefined, "x"],
};

/** Whether the option can change the answer, and so belongs in the `Question`. */
const inQuestion: { readonly [K in keyof EvaluateOptions]-?: boolean } = {
  resource: true,
  action: true,
  maxDepth: true,
  concurrency: false,
  evaluationId: false,
};

/**
 * How each `QuestionOptions` key reaches `toPredicate`. Typed over the key set,
 * so adding an option without deciding this is a compile error (TS2741) — the
 * one place a new answer-changing option cannot be forgotten by the translator
 * (ARCH-41). `"folds"`: the option changes the translation's output;
 * `"bounds"`: it bounds the walk (INV-QD-037's differential covers it);
 * `"absent-by-design"`: a predicate filters rows not yet loaded, so it has none.
 */
const inTranslation: {
  readonly [K in keyof QuestionOptions]-?: "folds" | "bounds" | "absent-by-design";
} = {
  resource: "absent-by-design",
  action: "folds",
  maxDepth: "bounds",
};

describe("toPredicate takes its options from QuestionOptions", () => {
  const translate = (policy: Policy, options?: object) =>
    toPredicate(policy, options).pipe(Effect.provide(testLayer(subject)));

  it.effect("action folds: varying it changes the translation of a policy that reads it", () =>
    Effect.gen(function* () {
      assert.strictEqual(inTranslation.action, "folds");
      assert.deepStrictEqual(yield* translate(hasAction("publish"), { action: "publish" }), {
        _tag: "True",
      });
      assert.deepStrictEqual(yield* translate(hasAction("publish"), { action: "read" }), {
        _tag: "False",
      });
    }));

  it.effect("resource is absent by design: an untyped options object carrying one translates as without", () =>
    Effect.gen(function* () {
      // A hand-built object defeats the type, which forbids the key. The
      // question is still resource-free, so the resource attribute stays a
      // column and is never folded against the caller's value.
      assert.strictEqual(inTranslation.resource, "absent-by-design");
      const policy = hasResourceAttribute("ownerId", eq(subjectId()));
      const without = yield* translate(policy);
      const untyped: object = { resource: { id: "r", ownerId: "u1" } };
      assert.deepStrictEqual(yield* translate(policy, untyped), without);
      assert.notDeepEqual(without, { _tag: "True" });
      assert.notDeepEqual(without, { _tag: "False" });
    }));
});

describe("questionOf", () => {
  for (const key of Record.keys(samples)) {
    it(`${key} ${inQuestion[key] ? "changes" : "does not change"} the question`, () => {
      const [a, b] = samples[key];
      const q1 = questionOf(subject, policy, { [key]: a });
      const q2 = questionOf(subject, policy, { [key]: b });
      assert.strictEqual(Equal.equals(q1, q2), !inQuestion[key]);
      assert.strictEqual(key in q1, inQuestion[key]);
    });
  }

  it("defaults maxDepth to 64 and honours a supplied one, including 0", () => {
    assert.strictEqual(questionOf(subject, policy).maxDepth, 64);
    assert.strictEqual(questionOf(subject, policy, { maxDepth: 3 }).maxDepth, 3);
    assert.strictEqual(questionOf(subject, policy, { maxDepth: 0 }).maxDepth, 0);
  });

  it("always carries all five keys, absent resource and action as undefined", () => {
    const q = questionOf(subject, policy);
    for (const key of ["subject", "policy", "resource", "action", "maxDepth"]) {
      assert.isTrue(Object.hasOwn(q, key), key);
    }
    assert.isUndefined(q.resource);
    assert.isUndefined(q.action);
  });

  it("two questions about equal-but-distinct subjects are equal and hash alike", () => {
    const q1 = questionOf(subjectWith({ roles: ["admin"] }), policy);
    const q2 = questionOf(subjectWith({ roles: ["admin"] }), policy);
    assert.isTrue(Equal.equals(q1, q2));
    assert.strictEqual(Hash.hash(q1), Hash.hash(q2));
  });
});

describe("questionKey (ADR-QD-216)", () => {
  it("keys a question as the canonicalKey of its five-part tuple", () => {
    const question = questionOf(subject, policy, { resource: { id: "d1" }, action: "read" });
    const tuple = canonicalKey([question.policy, question.subject, question.resource, question.action, question.maxDepth]);
    assert.isTrue(Result.isSuccess(tuple));
    assert.deepStrictEqual(questionKey(question), tuple);
  });

  it("refuses a question whose key would pass the bound, naming the bound", () => {
    const question = questionOf(subject, policy, { resource: { id: "x".repeat(QUESTION_KEY_BOUND) } });
    const key = questionKey(question);
    assert.isTrue(Result.isFailure(key));
    if (Result.isFailure(key)) {
      assert.strictEqual(key.failure._tag, "TooLarge");
      if (key.failure._tag === "TooLarge") assert.strictEqual(key.failure.limit, QUESTION_KEY_BOUND);
    }
  });

  it("keys equal questions alike, and each option that is in the question changes the key", () => {
    for (const key of Record.keys(samples)) {
      const [a, b] = samples[key];
      const q1 = questionKey(questionOf(subject, policy, { [key]: a }));
      const q2 = questionKey(questionOf(subject, policy, { [key]: b }));
      assert.isTrue(Result.isSuccess(q1) && Result.isSuccess(q2));
      assert.strictEqual(Equal.equals(q1, q2), !inQuestion[key], key);
    }
  });

  describe("agrees with the tuple's canonicalKey", () => {
    class Plain {
      readonly n = 1;
    }
    class Roles extends Set<RoleName> {}
    const shared = { s: 1 };
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    const overBound = "L".repeat(QUESTION_KEY_BOUND);
    const throwing = {
      get boom(): number {
        throw new Error("boom");
      },
    };

    const cell: FastCheck.Arbitrary<unknown> = FastCheck.oneof(
      { arbitrary: FastCheck.constantFrom("a", "b", 1, 0, null, undefined, true), weight: 10 },
      { arbitrary: FastCheck.constant(shared), weight: 3 },
      { arbitrary: FastCheck.constant([shared, shared]), weight: 2 },
      { arbitrary: FastCheck.constant(new Set([1, 2])), weight: 2 },
      { arbitrary: FastCheck.constant(new Map([["k", shared]])), weight: 2 },
      { arbitrary: FastCheck.constant({ k: undefined }), weight: 2 },
      { arbitrary: FastCheck.constant(new Plain()), weight: 2 },
      { arbitrary: FastCheck.constant(overBound), weight: 2 },
      { arbitrary: FastCheck.constant(cyclic), weight: 1 },
      { arbitrary: FastCheck.constant(throwing), weight: 1 },
    );

    const members = FastCheck.constantFrom("admin", "member", "editor");

    const subjectDraw: FastCheck.Arbitrary<AuthSubject> = FastCheck.record({
      id: FastCheck.constantFrom("u1", "u2"),
      roles: FastCheck.array(members, { maxLength: 2 }),
      attributes: FastCheck.dictionary(FastCheck.constantFrom("a", "b"), cell, { maxKeys: 2 }),
      subclass: FastCheck.boolean(),
    }).map(({ id, roles, attributes, subclass }) => ({
      ...subjectWith({ id, roles, attributes }),
      ...(subclass ? { roles: new Roles(roles.map(makeRoleName)) } : {}),
    }));

    const resourceDraw: FastCheck.Arbitrary<Resource | undefined> = FastCheck.option(
      FastCheck.dictionary(FastCheck.constantFrom("id", "a", "b"), cell, { maxKeys: 3 }),
      { nil: undefined },
    );

    /** The cases a drawn question holds, read from the values drawn into its attributes. */
    const held = (question: Question): ReadonlyArray<string> => {
      const values = [
        ...Object.values(question.subject.attributes),
        ...Object.values(question.resource ?? {}),
      ];
      return [
        ...(values.includes(shared) ? ["shared"] : []),
        ...(values.some((v) => v instanceof Plain) ? ["instance"] : []),
        ...(values.some((v) => v instanceof Set) ? ["set"] : []),
        ...(values.some((v) => v instanceof Map) ? ["map"] : []),
        ...(values.some((v) => typeof v === "object" && v !== null && "k" in v && v.k === undefined)
          ? ["undefined-valued"]
          : []),
        ...(values.includes(overBound) ? ["over-bound"] : []),
        ...(values.includes(cyclic) ? ["cycle"] : []),
        ...(question.subject.roles instanceof Roles ? ["subclass"] : []),
      ];
    };

    it("over drawn policies, subjects and resources, the success, the refusal and the bound agree", () => {
      const seen = new Map<string, number>();
      const note = (name: string) => seen.set(name, (seen.get(name) ?? 0) + 1);
      FastCheck.assert(
        FastCheck.property(
          policyArbitrary(),
          subjectDraw,
          resourceDraw,
          FastCheck.constantFrom(undefined, "read", "write"),
          FastCheck.constantFrom(0, 3, 64),
          (policy, subject, resource, action, maxDepth) => {
            const question = questionOf(subject, policy, {
              ...(resource === undefined ? {} : { resource }),
              ...(action === undefined ? {} : { action }),
              maxDepth,
            });
            for (const name of held(question)) note(name);
            const tuple = canonicalKey([policy, subject, resource, action, maxDepth]);
            const got = questionKey(question);
            if (Result.isSuccess(got)) {
              note("success");
              assert.deepStrictEqual(Result.isSuccess(tuple) ? tuple.success : undefined, got.success);
            } else if (got.failure._tag === "TooLarge") {
              note("too-large");
              assert.strictEqual(got.failure.limit, QUESTION_KEY_BOUND);
              assert.isTrue(Result.isFailure(tuple) || tuple.success.length > QUESTION_KEY_BOUND);
            } else {
              note(`refused-${got.failure._tag}`);
              assert.deepStrictEqual(Result.isFailure(tuple) ? tuple.failure : undefined, got.failure);
            }
            if (Result.isFailure(tuple)) assert.isTrue(Result.isFailure(got), "a tuple with no key has none");
            if (Result.isSuccess(tuple) && tuple.success.length <= QUESTION_KEY_BOUND) {
              assert.isTrue(Result.isSuccess(got), "a tuple within the bound is keyed");
            }
          },
        ),
        { numRuns: 1500 },
      );
      // A property whose generator never draws a case proves nothing about it.
      const floors: ReadonlyArray<readonly [string, number]> = [
        ["success", 100],
        ["too-large", 20],
        ["refused-Unkeyable", 20],
        ["refused-Circular", 5],
        ["refused-Unreadable", 5],
        ["shared", 50],
        ["instance", 50],
        ["set", 50],
        ["map", 50],
        ["undefined-valued", 50],
        ["over-bound", 50],
        ["cycle", 20],
        ["subclass", 50],
      ];
      for (const [name, floor] of floors) assert.isAtLeast(seen.get(name) ?? 0, floor, name);
    });
  });

  describe("remembers the policy and nothing else", () => {
    /** A policy behind a proxy that counts every property read of it. */
    const counted = (source: Policy) => {
      const reads = { count: 0 };
      const policy = new Proxy(source, {
        get: (target, key, receiver) => {
          reads.count++;
          return Reflect.get(target, key, receiver);
        },
      });
      return { policy, reads };
    };

    it("reads a policy object once, however often it is asked", () => {
      const { policy, reads } = counted(hasRole("admin"));
      const first = questionKey(questionOf(subject, policy));
      assert.isTrue(Result.isSuccess(first));
      const afterFirst = reads.count;
      assert.isAbove(afterFirst, 0);
      assert.isTrue(Result.isSuccess(questionKey(questionOf(subject, policy, { action: "read" }))));
      assert.strictEqual(reads.count, afterFirst);
    });

    it("reads a fresh but equal policy again, and keys it to the same text", () => {
      const one = counted(hasRole("admin"));
      const two = counted(hasRole("admin"));
      const first = questionKey(questionOf(subject, one.policy));
      const second = questionKey(questionOf(subject, two.policy));
      assert.isAbove(two.reads.count, 0);
      assert.deepStrictEqual(second, first);
    });

    it("keys a policy that differs in one leaf differently", () => {
      const admin = questionKey(questionOf(subject, hasRole("admin")));
      const editor = questionKey(questionOf(subject, hasRole("editor")));
      assert.isTrue(Result.isSuccess(admin) && Result.isSuccess(editor));
      assert.notDeepEqual(admin, editor);
    });

    it("remembers a refusal too: a policy whose read threw is read once", () => {
      const reads = { count: 0 };
      const unreadable: Policy = Object.defineProperty(hasRole("admin"), "role", {
        get: () => {
          reads.count++;
          throw new Error("unreadable policy");
        },
      });
      const first = questionKey(questionOf(subject, unreadable));
      assert.isTrue(Result.isFailure(first) && first.failure._tag === "Unreadable");
      const second = questionKey(questionOf(subject, unreadable));
      assert.strictEqual(second, first);
      assert.strictEqual(reads.count, 1);
    });

    it("reads the subject and the resource on every call", () => {
      const reads = { count: 0 };
      const resource = new Proxy(
        { id: "d1" },
        {
          get: (target, key, receiver) => {
            reads.count++;
            return Reflect.get(target, key, receiver);
          },
        },
      );
      const question = questionOf(subject, policy, { resource });
      questionKey(question);
      const afterFirst = reads.count;
      assert.isAbove(afterFirst, 0);
      questionKey(question);
      assert.strictEqual(reads.count, 2 * afterFirst);
    });

    it("answers for an object changed in place at the next call", () => {
      const resource: { id: string; ownerId: string } = { id: "d1", ownerId: "alice" };
      const question = questionOf(subject, policy, { resource });
      const before = questionKey(question);
      resource.ownerId = "bob";
      const after = questionKey(question);
      assert.deepStrictEqual(after, questionKey(questionOf(subject, policy, { resource: { id: "d1", ownerId: "bob" } })));
      assert.notDeepEqual(after, before);
    });

    it("refuses a depth-20 allOf of one policy three times over, and remembers the refusal", () => {
      let nested: Policy = hasRole("admin");
      for (let depth = 0; depth < 20; depth++) nested = allOf([nested, nested, nested]);
      const first = questionKey(questionOf(subject, nested));
      assert.isTrue(Result.isFailure(first) && first.failure._tag === "TooLarge");
      assert.strictEqual(questionKey(questionOf(subject, nested, { action: "read" })), first);
    });
  });

  describe("the bound", () => {
    const keyLength = (question: Question): number => {
      const key = questionKey(question);
      return Result.isSuccess(key) ? key.success.length : -1;
    };
    const withId = (id: string): Question => questionOf(subject, policy, { resource: { id } });
    const withRole = (role: string): Question => questionOf(subject, hasRole(role));

    const growers: ReadonlyArray<readonly [string, (text: string) => Question]> = [
      ["the resource", withId],
      ["the policy", withRole],
    ];
    for (const [name, grow] of growers) {
      it(`keys a question of bound - 1 and bound code units and refuses bound + 1, growing ${name}`, () => {
        const empty = keyLength(grow(""));
        assert.isAbove(empty, 0);
        for (const length of [QUESTION_KEY_BOUND - 1, QUESTION_KEY_BOUND]) {
          assert.strictEqual(keyLength(grow("x".repeat(length - empty))), length);
        }
        const key = questionKey(grow("x".repeat(QUESTION_KEY_BOUND + 1 - empty)));
        assert.isTrue(Result.isFailure(key) && key.failure._tag === "TooLarge");
        if (Result.isFailure(key) && key.failure._tag === "TooLarge") {
          assert.strictEqual(key.failure.limit, QUESTION_KEY_BOUND);
        }
      });
    }

    it("counts UTF-16 code units: an astral character is two, so the bound is reached at half as many", () => {
      const empty = keyLength(withId(""));
      const pad = (QUESTION_KEY_BOUND - empty) % 2 === 0 ? "" : "a";
      const astral = (QUESTION_KEY_BOUND - empty - pad.length) / 2;
      const atBound = questionKey(withId(`${pad}${"\u{1F600}".repeat(astral)}`));
      assert.isTrue(Result.isSuccess(atBound));
      if (Result.isSuccess(atBound)) {
        assert.strictEqual(atBound.success.length, QUESTION_KEY_BOUND);
        assert.isBelow([...atBound.success].length, QUESTION_KEY_BOUND - astral + 1);
      }
      const over = questionKey(withId(`${pad}${"\u{1F600}".repeat(astral + 1)}`));
      assert.isTrue(Result.isFailure(over) && over.failure._tag === "TooLarge");
    });

    it("refuses a resource attribute of a million elements after reading at most the bound of them", () => {
      const reads = { indexes: 0 };
      const million = new Proxy(
        Array.from({ length: 1_000_000 }, () => 1),
        {
          get: (target, key, receiver) => {
            if (typeof key === "string" && /^\d+$/.test(key)) reads.indexes++;
            return Reflect.get(target, key, receiver);
          },
        },
      );
      const key = questionKey(questionOf(subject, policy, { resource: { scores: million } }));
      assert.isTrue(Result.isFailure(key) && key.failure._tag === "TooLarge");
      assert.isAtMost(reads.indexes, QUESTION_KEY_BOUND);
    });

    it("refuses a resource of 100,000 Set members without iterating one", () => {
      const iterated = { count: 0 };
      class CountingSet extends Set<number> {
        override [Symbol.iterator](): SetIterator<number> {
          iterated.count++;
          return super[Symbol.iterator]();
        }
      }
      const members = new CountingSet(Array.from({ length: 100_000 }, (_, i) => i));
      const key = questionKey(questionOf(subject, policy, { resource: { members } }));
      assert.isTrue(Result.isFailure(key) && key.failure._tag === "TooLarge");
      assert.strictEqual(iterated.count, 0);
    });

    it("refuses a resource with a sub-object shared at each of 20 levels after at most twice the bound of reads", () => {
      const reads = { count: 0 };
      let level: unknown = 1;
      for (let depth = 0; depth < 20; depth++) {
        const below = level;
        const read = {
          enumerable: true,
          get: () => {
            reads.count++;
            return below;
          },
        };
        level = Object.defineProperties({}, { a: read, b: read });
      }
      const key = questionKey(questionOf(subject, policy, { resource: { level } }));
      assert.isTrue(Result.isFailure(key) && key.failure._tag === "TooLarge");
      assert.isAbove(reads.count, 0);
      assert.isAtMost(reads.count, 2 * QUESTION_KEY_BOUND);
    });

    it("keys two strings that differ only by a lone surrogate apart, and apart from the replacement character", () => {
      const keys = ["\ud800", "\ud801", "\udc00", "\ufffd"].map((id) => questionKey(withId(id)));
      assert.isTrue(keys.every(Result.isSuccess));
      assert.strictEqual(new Set(keys.map((key) => (Result.isSuccess(key) ? key.success : ""))).size, 4);
    });
  });

  describe("keys what is empty", () => {
    const keyOf = (question: Question): string => {
      const key = questionKey(question);
      return Result.isSuccess(key) ? key.success : assert.fail(`refused: ${key.failure._tag}`);
    };

    it("keeps an undefined resource, an empty one and one with an undefined field apart", () => {
      const keys = [
        questionOf(subject, policy),
        questionOf(subject, policy, { resource: {} }),
        questionOf(subject, policy, { resource: { field: undefined } }),
      ].map(keyOf);
      assert.strictEqual(new Set(keys).size, keys.length);
    });

    it("keys an empty roles Set, permissions and attributes, an undefined action and a maxDepth of 0, each apart", () => {
      const keys = [
        questionOf(subjectWith({}), policy),
        questionOf(subjectWith({ roles: [""] }), policy),
        questionOf(subjectWith({ attributes: { a: undefined } }), policy),
        questionOf(subjectWith({ attributes: { a: [] } }), policy),
        questionOf(subject, policy, { action: "" }),
        questionOf(subject, policy, { maxDepth: 0 }),
      ].map(keyOf);
      assert.strictEqual(new Set(keys).size, keys.length);
    });
  });

  describe("does not depend on the order things were listed in", () => {
    it("keys a resource and a subject alike whatever order their keys and members were listed in", () => {
      const forward = questionOf(subjectWith({ roles: ["a", "b"], attributes: { x: 1, y: new Set([1, 2]) } }), policy, {
        resource: { a: 1, b: { c: 2, d: 3 } },
      });
      const backward = questionOf(subjectWith({ roles: ["b", "a"], attributes: { y: new Set([2, 1]), x: 1 } }), policy, {
        resource: { b: { d: 3, c: 2 }, a: 1 },
      });
      assert.deepStrictEqual(questionKey(forward), questionKey(backward));
    });
  });

  describe("never throws", () => {
    it("refuses a throwing getter in the resource and a throwing ownKeys trap in the subject as unreadable", () => {
      const resource = {
        get a(): number {
          throw new Error("boom");
        },
      };
      const trap: Record<string, unknown> = new Proxy(
        {},
        {
          ownKeys: () => {
            throw new Error("no keys");
          },
        },
      );
      const bad: AuthSubject = { ...subject, attributes: trap };
      const cases: ReadonlyArray<readonly [Question, ReadonlyArray<string | number>]> = [
        [questionOf(subject, policy, { resource }), [2, "a"]],
        [questionOf(bad, policy), [1, "attributes"]],
      ];
      for (const [question, path] of cases) {
        const key = questionKey(question);
        assert.isTrue(Result.isFailure(key) && key.failure._tag === "Unreadable");
        if (Result.isFailure(key) && key.failure._tag === "Unreadable") assert.deepStrictEqual(key.failure.path, path);
      }
    });
  });

  describe("keys subjects the way subjectEquivalence compares them", () => {
    const keyable: FastCheck.Arbitrary<unknown> = FastCheck.constantFrom(
      "a",
      1,
      null,
      undefined,
      [1],
      new Set([1, 2]),
      { k: "v" },
    );
    const draw: FastCheck.Arbitrary<AuthSubject> = FastCheck.record({
      id: FastCheck.constantFrom("u1", "u2"),
      roles: FastCheck.array(FastCheck.constantFrom("admin", "member"), { maxLength: 2 }),
      attributes: FastCheck.dictionary(FastCheck.constantFrom("a", "b"), keyable, { maxKeys: 2 }),
    }).map(subjectWith);
    /** The same subject, rebuilt with its roles and attributes listed the other way round. */
    const rebuilt = (source: AuthSubject): AuthSubject =>
      subjectWith({
        id: source.id,
        roles: [...source.roles].toReversed(),
        attributes: Object.fromEntries(Object.entries(source.attributes).toReversed()),
      });
    const pair = FastCheck.oneof(
      FastCheck.tuple(draw, draw),
      draw.map((source): readonly [AuthSubject, AuthSubject] => [source, rebuilt(source)]),
    );

    it("holds exactly when the two questions that differ only in subject key alike", () => {
      const seen = { same: 0, apart: 0 };
      FastCheck.assert(
        FastCheck.property(pair, ([a, b]) => {
          const keyA = questionKey(questionOf(a, policy));
          const keyB = questionKey(questionOf(b, policy));
          if (Result.isFailure(keyA) || Result.isFailure(keyB)) return assert.fail("a keyable subject has a key");
          const same = subjectEquivalence(a, b);
          seen[same ? "same" : "apart"]++;
          assert.strictEqual(keyA.success === keyB.success, same);
        }),
        { numRuns: 1500 },
      );
      assert.isAtLeast(seen.same, 100, "equivalent subjects drawn");
      assert.isAtLeast(seen.apart, 100, "different subjects drawn");
    });
  });
});

describe("questionKeyParts (ADR-QD-216)", () => {
  it("is the question's key in two pieces: the policy's text, the rest, and the whole", () => {
    const question = questionOf(subject, policy, { resource: { id: "d1" }, action: "read" });
    const parts = questionKeyParts(question);
    const key = questionKey(question);
    assert.isTrue(Result.isSuccess(parts) && Result.isSuccess(key));
    if (Result.isFailure(parts) || Result.isFailure(key)) return;
    assert.strictEqual(parts.success.key, key.success);
    assert.strictEqual(parts.success.key, `[${parts.success.policy},${parts.success.rest}]`);
    assert.strictEqual(parts.success.policy, Result.getOrThrow(canonicalKey(policy)));
  });

  it("keys two questions on one policy under one policy text, and a different policy under another", () => {
    const first = questionKeyParts(questionOf(subject, policy, { resource: { id: "d1" } }));
    const second = questionKeyParts(questionOf(subject, policy, { resource: { id: "d2" } }));
    const other = questionKeyParts(questionOf(subject, hasRole("editor"), { resource: { id: "d1" } }));
    if (Result.isFailure(first) || Result.isFailure(second) || Result.isFailure(other)) return assert.fail("keyable");
    assert.strictEqual(first.success.policy, second.success.policy);
    assert.notStrictEqual(first.success.rest, second.success.rest);
    assert.notStrictEqual(first.success.policy, other.success.policy);
    assert.strictEqual(first.success.rest, other.success.rest);
  });

  it("refuses what questionKey refuses, with the same refusal", () => {
    const refused = [
      questionOf(subject, policy, { resource: { n: new Number(1) } }),
      questionOf(subject, policy, { resource: { id: "x".repeat(QUESTION_KEY_BOUND) } }),
    ];
    for (const question of refused) {
      const parts = questionKeyParts(question);
      const key = questionKey(question);
      assert.isTrue(Result.isFailure(parts) && Result.isFailure(key));
      if (Result.isFailure(parts) && Result.isFailure(key)) assert.deepStrictEqual(parts.failure, key.failure);
    }
  });
});

describe("questionKey writes the subject and the resource without the walk's frames", () => {
  /** What `canonicalKey` says of the same tuple: the key, or the refusal. */
  const asTuple = (question: Question) =>
    canonicalKey([question.policy, question.subject, question.resource, question.action, question.maxDepth]);

  const wide: AuthSubject = subjectWith({
    id: "alice",
    roles: ["admin", "editor"],
    attributes: { tier: "gold", level: 7, active: true, profile: { team: "platform", manager: { id: "bob" } }, tags: ["a", "b"] },
  });

  it("keys a subject literal with a fifth own key, a getter on one of the four and a non-enumerable key as canonicalKey does", () => {
    const hidden = { ...wide };
    Object.defineProperty(hidden, "hidden", { value: 1, enumerable: false });
    const getter: AuthSubject = {
      ...wide,
      get id() {
        return wide.id;
      },
    };
    const extra = { ...wide, extra: "x" };
    const cases: ReadonlyArray<AuthSubject> = [extra, getter, hidden, wide];
    const texts = new Set<string>();
    for (const candidate of cases) {
      const question = questionOf(candidate, policy, { resource: { id: "d1", owner: "alice" }, action: "read" });
      const key = questionKey(question);
      assert.isTrue(Result.isSuccess(key));
      assert.deepStrictEqual(key, asTuple(question));
      if (Result.isSuccess(key)) texts.add(key.success);
    }
    assert.strictEqual(texts.size, 3, "the extra key and the hidden key each change the key, the getter does not");
  });

  it("refuses what the walk refuses when the shape is one it does not own", () => {
    const equalKey = "~effect/Equal";
    const questions = [
      questionOf({ ...wide, roles: new (class Roles extends Set<RoleName> {})(wide.roles) }, policy),
      questionOf({ ...wide, attributes: { [Symbol("s")]: 1 } }, policy),
      questionOf(wide, policy, { resource: { [equalKey]: () => true } }),
      questionOf(wide, policy, { resource: { when: new Date(0), pattern: /a/g, big: 10n, none: null, n: -0, nan: NaN } }),
      questionOf(Object.assign({}, wide, { permissions: new Set<unknown>([1, "a", { k: 1 }]) }), policy),
    ];
    for (const question of questions) assert.deepStrictEqual(questionKey(question), asTuple(question));
  });
});

describe("questionKey writes arrays and nested objects without the walk's frames", () => {
  const asTuple = (question: Question) =>
    canonicalKey([question.policy, question.subject, question.resource, question.action, question.maxDepth]);

  /** The key, or what refuses it, must be the tuple's whatever sits in the attributes and the resource. */
  const agrees = (question: Question): void => {
    const tuple = asTuple(question);
    const got = questionKey(question);
    if (Result.isSuccess(got)) {
      assert.deepStrictEqual(Result.isSuccess(tuple) ? tuple.success : undefined, got.success);
    } else if (got.failure._tag === "TooLarge") {
      assert.isTrue(Result.isFailure(tuple) || tuple.success.length > QUESTION_KEY_BOUND);
    } else {
      assert.deepStrictEqual(Result.isFailure(tuple) ? tuple.failure : undefined, got.failure);
    }
    if (Result.isFailure(tuple)) assert.isTrue(Result.isFailure(got), "a tuple with no key has none");
    if (Result.isSuccess(tuple) && tuple.success.length <= QUESTION_KEY_BOUND) {
      assert.isTrue(Result.isSuccess(got), "a tuple within the bound is keyed");
    }
  };

  const about = (attribute: unknown, resource?: unknown) =>
    questionOf(subjectWith({ attributes: { value: attribute } }), policy, {
      resource: { id: "d1", value: resource },
      action: "read",
    });

  /** `[<hole>, 1]`: an array whose index 0 is absent rather than `undefined`. */
  const holed = (): Array<unknown> => {
    const array: Array<unknown> = [];
    array[1] = 1;
    return array;
  };

  class Plain {
    readonly n = 1;
  }
  class Tags extends Array<string> {}

  const leaf: FastCheck.Arbitrary<unknown> = FastCheck.oneof(
    FastCheck.string({ maxLength: 6, unit: "binary" }),
    FastCheck.constantFrom(0, -0, 1, 1.5, NaN, Infinity, 10n, true, false, null, undefined, "", '"'),
  );

  const nested: FastCheck.Arbitrary<unknown> = FastCheck.letrec((tie) => ({
    value: FastCheck.oneof(
      { arbitrary: leaf, weight: 4 },
      { arbitrary: FastCheck.array(tie("value"), { maxLength: 4 }), weight: 4 },
      { arbitrary: FastCheck.dictionary(FastCheck.constantFrom("a", "b", "c", "~", "é"), tie("value"), { maxKeys: 4 }), weight: 4 },
      { arbitrary: FastCheck.array(leaf, { maxLength: 4 }).map((members) => new Set(members)), weight: 1 },
      // Shapes the encoder must hand back to the plain walk.
      { arbitrary: FastCheck.constant(new Date(0)), weight: 1 },
      { arbitrary: FastCheck.constant(new Map([["k", 1]])), weight: 1 },
      { arbitrary: FastCheck.constant(new Plain()), weight: 1 },
      { arbitrary: FastCheck.constant(Tags.from(["x"])), weight: 1 },
      { arbitrary: FastCheck.constant(Object.assign([1, 2], { extra: 1 })), weight: 1 },
      { arbitrary: FastCheck.constant(Object.assign(Object.create(null), { k: 1 })), weight: 1 },
    ),
  })).value;

  it("keys generated nested values as the tuple's canonicalKey does", () => {
    const seen = new Map<string, number>();
    const holds = (name: string, value: unknown) => {
      if (name === "array" ? Array.isArray(value) : value instanceof Set) seen.set(name, (seen.get(name) ?? 0) + 1);
    };
    FastCheck.assert(
      FastCheck.property(nested, nested, (attribute, resource) => {
        holds("array", attribute);
        holds("set", resource);
        const question = about(attribute, resource);
        agrees(question);
        if (Result.isSuccess(questionKey(question))) seen.set("success", (seen.get("success") ?? 0) + 1);
      }),
      { numRuns: 1500 },
    );
    // A property whose generator never draws a case proves nothing about it.
    assert.isAtLeast(seen.get("success") ?? 0, 500, "success");
    assert.isAtLeast(seen.get("array") ?? 0, 300, "array");
    assert.isAtLeast(seen.get("set") ?? 0, 30, "set");
  });

  it("keys an array of objects holding arrays, at depth, as the tuple does", () => {
    const attribute = { teams: [{ name: "a", members: ["x", "y", [1, 2, { deep: [true, null] }]] }, [], {}], flags: [undefined, 0n] };
    const question = about(attribute, [{ k: [1, [2, [3]]] }]);
    const key = questionKey(question);
    assert.isTrue(Result.isSuccess(key));
    assert.deepStrictEqual(key, asTuple(question));
  });

  it("keys a value nested past what the encoder writes as the tuple does", () => {
    const deep = (levels: number): unknown =>
      Array.from({ length: levels }).reduce<unknown>((inner, _, index) => (index % 2 === 0 ? [inner] : { k: inner }), "leaf");
    for (const levels of [31, 32, 33, 80]) {
      const question = about(deep(levels), deep(levels));
      assert.isTrue(Result.isSuccess(questionKey(question)), `${levels} levels`);
      assert.deepStrictEqual(questionKey(question), asTuple(question));
    }
    const tooDeep = about(deep(100_000));
    const refused = questionKey(tooDeep);
    assert.isTrue(Result.isFailure(refused) && refused.failure._tag === "TooLarge");
    agrees(tooDeep);
  });

  it("keys a sparse array as the tuple does, a hole as undefined", () => {
    const sparse: Array<unknown> = [1];
    sparse[2] = 3;
    const holeAndExtra = Object.assign(holed(), { extra: 1 });
    const empty: Array<unknown> = [];
    empty.length = 3;
    for (const attribute of [sparse, holeAndExtra, empty]) {
      const question = about(attribute);
      assert.isTrue(Result.isSuccess(questionKey(question)));
      assert.deepStrictEqual(questionKey(question), asTuple(question));
    }
  });

  it("refuses a cycle through an array or an object, as the tuple does", () => {
    const loop: Array<unknown> = [1];
    loop.push(loop);
    const node: { next?: unknown; list: Array<unknown> } = { list: [] };
    node.next = node;
    node.list.push(node);
    for (const attribute of [loop, node, [{ a: [loop] }]]) {
      const question = about(attribute);
      const key = questionKey(question);
      assert.isTrue(Result.isFailure(key) && key.failure._tag === "Circular");
      assert.deepStrictEqual(key, asTuple(question));
    }
  });

  it("refuses an array element whose read throws, as the tuple does", () => {
    const throwing = [1, { get boom(): number { throw new Error("boom"); } }];
    const element = [1];
    Object.defineProperty(element, 0, { get: () => { throw new Error("bang"); }, enumerable: true });
    for (const attribute of [throwing, element, { inner: [element] }]) {
      const question = about(attribute);
      const key = questionKey(question);
      assert.isTrue(Result.isFailure(key) && key.failure._tag === "Unreadable");
      assert.deepStrictEqual(key, asTuple(question));
    }
  });

  it("refuses a nested value over the bound with the walk's path, as the tuple does", () => {
    const attributes = [
      Array.from({ length: QUESTION_KEY_BOUND }, () => 1),
      ["L".repeat(QUESTION_KEY_BOUND)],
      Array.from({ length: 40 }, () => "m".repeat(2000)),
      { a: { b: [["L".repeat(QUESTION_KEY_BOUND)]] } },
    ];
    for (const attribute of attributes) {
      const question = about(attribute);
      const key = questionKey(question);
      assert.isTrue(Result.isFailure(key) && key.failure._tag === "TooLarge");
      assert.deepStrictEqual(Result.isFailure(key) ? key.failure._tag : "", "TooLarge");
      agrees(question);
    }
  });

  it("refuses what the walk refuses inside an array", () => {
    const equalKey = "~effect/Equal";
    const questions = [
      about([{ [equalKey]: () => true }]),
      about([new Plain()]),
      about([Symbol("s")]),
      about([() => 1]),
      about(Object.assign([1], { [equalKey]: () => true })),
      about(Object.assign(holed(), { [equalKey]: () => true })),
      about([{ [Symbol("k")]: 1 }]),
    ];
    for (const question of questions) {
      assert.isTrue(Result.isFailure(questionKey(question)));
      assert.deepStrictEqual(questionKey(question), asTuple(question));
    }
  });
});
