import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Hash from "effect/Hash";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { vi } from "vitest";
import { subjectEquivalence } from "../src/AuthSubject.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { eq, subjectId } from "../src/Matcher.ts";
import { allOf, hasAction, hasResourceAttribute, hasRole, makeRoleName } from "../src/Policy.ts";
import type { Policy, RoleName } from "../src/Policy.ts";
import { KeyRefusal } from "../src/PortDescription.ts";
import { toPredicate } from "../src/Predicate.ts";
import { canonicalKey, walkKey } from "../src/PortKey.ts";
import { QUESTION_KEY_BOUND, questionEncoder, questionKey, questionOf } from "../src/Question.ts";
import { questionKeyParts } from "../src/Question.ts";
import type { EvaluateOptions, Question, QuestionOptions } from "../src/Question.ts";
import type { Resource } from "../src/Resource.ts";
import { policyArbitrary, subjectWith, testLayer } from "./helpers.ts";
import { coercingLength, lyingMap, lyingSet } from "./hostileKeys.ts";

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

describe("the encoder behind questionKey (ADR-QD-216)", () => {
  /** What the encoder hands over, in place of the plain walk's text, so the table can see where it did. */
  const handed = "<walk>";
  const standIn = questionEncoder(() => handed);

  /** The plain walk as the question runs it: the text within the limit, or nothing. */
  const plainWalk = (value: unknown, limit: number): string | undefined => {
    const key = walkKey(value, [], { limit, overflow: () => "over" });
    return Result.isSuccess(key) ? key.success : undefined;
  };
  const real = questionEncoder(plainWalk);

  class Plain {
    readonly n = 1;
  }
  class Tags extends Array<string> {}
  class Roles extends Set<number> {}

  /** `[<hole>, 1]`: index 0 absent rather than `undefined`. */
  const holed = (): Array<unknown> => {
    const array: Array<unknown> = [];
    array[1] = 1;
    return array;
  };
  /** The same, with an own key beyond the indices that makes the key count look dense. */
  const holedWithExtraKey = (): Array<unknown> => Object.assign(holed(), { extra: 1 });

  const nest = (levels: number, wrap: (inner: unknown) => unknown, seed: unknown = 1): unknown => {
    let value: unknown = seed;
    for (let level = 0; level < levels; level++) value = wrap(value);
    return value;
  };

  describe("writes the shapes it owns and hands over the rest", () => {
    const written: ReadonlyArray<readonly [string, unknown, string]> = [
      ["undefined", undefined, "u"],
      ["null", null, "n"],
      ["true", true, "t"],
      ["false", false, "f"],
      ["a number", 1.5, "d1.5;"],
      ["a bigint", 10n, "b10;"],
      ["a string", "ab", 's"ab"'],
      ["an empty array", [], "[]"],
      ["an array", [1, [2], "a"], '[d1;,[d2;],s"a"]'],
      ["an empty plain object", {}, "{}"],
      ["a plain object, its entries sorted", { b: 1, a: [true] }, '{"a":[t],"b":d1;}'],
      ["a plain object with no prototype", Object.assign(Object.create(null), { k: 1 }), '{"k":d1;}'],
      ["an empty Set", new Set(), "S{}"],
      ["a Set of primitives, its members sorted", new Set<unknown>(["a", 1, null]), 'S{d1;,n,s"a"}'],
    ];
    for (const [name, value, text] of written) {
      it(`writes ${name} itself`, () => {
        assert.strictEqual(standIn.value(value, 1000), text);
      });
    }

    const passedOn: ReadonlyArray<readonly [string, unknown]> = [
      ["a Date", new Date(0)],
      ["a Map", new Map([["k", 1]])],
      ["a RegExp", /a/g],
      ["a class instance", new Plain()],
      ["a subclass of Array", Tags.from(["x"])],
      ["an array with an own key beyond its indices", Object.assign([1, 2], { extra: 1 })],
      ["an array with a hole and a key that hides it", holedWithExtraKey()],
      ["an array with a hole", holed()],
      ["a subclass of Set", new Roles([1])],
      ["a Set with an own key", Object.assign(new Set([1]), { extra: 1 })],
      ["a Set of a member that is not a primitive", new Set([{}])],
      ["a Set whose member is a symbol", new Set([Symbol("s")])],
    ];
    for (const [name, value] of passedOn) {
      it(`hands ${name} to the plain walk`, () => {
        assert.strictEqual(standIn.value(value, 1000), handed);
      });
    }

    it("hands a value nested past the depth it writes to the plain walk, at the thirty-third container", () => {
      for (const levels of [1, 31, 32, 33, 34, 80]) {
        const kept = Math.min(levels, 32);
        const inner = levels > 32 ? handed : "d1;";
        assert.strictEqual(
          standIn.value(nest(levels, (value) => [value]), 10_000),
          `${"[".repeat(kept)}${inner}${"]".repeat(kept)}`,
        );
        assert.strictEqual(
          standIn.value(nest(levels, (value) => ({ a: value })), 10_000),
          `${'{"a":'.repeat(kept)}${inner}${"}".repeat(kept)}`,
        );
      }
    });

    it("writes a Set below the depth it stops writing arrays and objects", () => {
      assert.strictEqual(
        standIn.value(nest(32, (value) => ({ a: value }), new Set([1])), 10_000),
        `${'{"a":'.repeat(32)}S{d1;}${"}".repeat(32)}`,
      );
    });

    it("answers nothing for what the plain walk would refuse and what it cannot read", () => {
      const cycle: Array<unknown> = [];
      cycle.push(cycle);
      const withSymbolKey = { [Symbol("k")]: 1 };
      const nullPrototypeFunction = Object.setPrototypeOf(() => 1, null);
      assert.strictEqual(standIn.value(withSymbolKey, 1000), undefined);
      assert.strictEqual(standIn.value(Symbol("s"), 1000), undefined);
      assert.strictEqual(standIn.value(() => 1, 1000), undefined);
      assert.strictEqual(standIn.value(nullPrototypeFunction, 1000), undefined);
      assert.strictEqual(standIn.value(null, 0), undefined);
      assert.strictEqual(standIn.value("x".repeat(2000), 1000), undefined);
      assert.strictEqual(standIn.value(cycle, 10_000), `${"[".repeat(32)}${handed}${"]".repeat(32)}`);
    });
  });

  describe("a bigint is written only when its text can fit the limit", () => {
    // `b`, its digits with any sign, and `;`.
    const LIMIT = 1000;
    const digits = LIMIT - 2;

    it("writes the longest bigint that fits, positive and negative", () => {
      const positive = 10n ** BigInt(digits) - 1n;
      const negative = -(10n ** BigInt(digits - 1) - 1n);
      assert.strictEqual(standIn.value(positive, LIMIT), `b${positive};`);
      assert.strictEqual(standIn.value(negative, LIMIT), `b${negative};`);
    });

    it("answers nothing for the next bigint, one digit longer, whose text is one over", () => {
      assert.strictEqual(standIn.value(10n ** BigInt(digits), LIMIT), undefined);
      assert.strictEqual(standIn.value(-(10n ** BigInt(digits - 1)), LIMIT), undefined);
    });

    it("answers nothing for a bigint of 2^28 bits at once, as the runner's timeout is what fails a text written first", () => {
      // Writing its text takes about 25 s and answers the same, so nothing here is timed.
      const huge = 1n << (2n ** 28n - 1n);
      assert.strictEqual(standIn.value(huge, QUESTION_KEY_BOUND), undefined);
      assert.strictEqual(real.value(-huge, QUESTION_KEY_BOUND), undefined);
    });

    it("refuses a question whose subject holds a bigint of 2^28 bits, at the bigint, with the question's bound", () => {
      const huge = 1n << (2n ** 28n - 1n);
      const asked = questionOf(subjectWith({ attributes: { n: huge } }), policy);
      const refused = questionKey(asked);
      assert.isTrue(Result.isFailure(refused));
      assert.deepStrictEqual(
        Result.isFailure(refused) ? refused.failure : undefined,
        KeyRefusal.TooLarge({ path: [1, "attributes", "n"], limit: QUESTION_KEY_BOUND }),
      );
    });
  });

  describe("answers exactly when the text fits", () => {
    const corpus: ReadonlyArray<readonly [string, unknown]> = [
      ["undefined", undefined],
      ["null", null],
      ["a boolean", true],
      ["a number", -12.5],
      ["a bigint", 123456789n],
      ["a string", "abcdef"],
      ["a string that needs escapes", 'a"b\\c\n'],
      ["an empty string", ""],
      ["an empty array", []],
      ["an array", [1, "two", [3n, [null]], undefined]],
      ["an empty object", {}],
      ["an object", { b: "x", a: { c: [1, 2], d: "q" }, "e\"": true }],
      ["a key that needs escapes", { 'k"\\': 1 }],
      ["an empty Set", new Set()],
      ["a Set", new Set<unknown>([3, "a", null, 2n, true, undefined])],
      ["a Set with a string that needs escapes", new Set(['a"'])],
      ["an object holding a Set and an array", { s: new Set([1, 2]), a: [new Set(["z"])] }],
      ["a Date", new Date(0)],
      ["a Map", new Map([["k", [1]]])],
      ["an array holding a Date", [new Date(0), 1]],
      ["an array with a hole", holed()],
      ["an array subclass", Tags.from(["x", "y"])],
      ["a Set subclass", new Roles([1, 2])],
      ["a class instance", new Plain()],
      ["a symbol", Symbol("s")],
      ["an object with a symbol key", { [Symbol("k")]: 1, a: 1 }],
      ["a value nested thirty-four arrays deep", nest(34, (value) => [value])],
      ["a value nested thirty-four objects deep", nest(34, (value) => ({ a: value }))],
    ];
    for (const [name, value] of corpus) {
      it(`${name}: a text of n code units is written at every limit from n up and at none below`, () => {
        const full = canonicalKey(value);
        const length = Result.isSuccess(full) ? full.success.length : Number.POSITIVE_INFINITY;
        for (let limit = 0; limit <= Math.min(length, 400) + 3; limit++) {
          assert.strictEqual(
            real.value(value, limit),
            Result.isSuccess(full) && length <= limit ? full.success : undefined,
            `at limit ${limit}`,
          );
        }
      });
    }

    it("joins the four parts of a question, their texts together at most the limit, with no comma counted", () => {
      const question = questionOf(subjectWith({ id: "alice", roles: ["admin"] }), policy, {
        resource: { id: "d1" },
        action: "read",
        maxDepth: 7,
      });
      const parts = [question.subject, question.resource, question.action, question.maxDepth].map((part) =>
        canonicalKey(part),
      );
      const texts = parts.map((part) => Result.getOrThrow(part));
      const total = texts.reduce((sum, text) => sum + text.length, 0);
      for (let limit = 0; limit <= total + 3; limit++) {
        assert.strictEqual(real.rest(question, limit), limit >= total ? texts.join(",") : undefined, `at limit ${limit}`);
      }
    });

    it("answers nothing for a question one of whose parts it cannot write", () => {
      const question = questionOf(subjectWith({}), policy, { resource: { when: Symbol("s") } });
      assert.strictEqual(real.rest(question, 10_000), undefined);
    });
  });

  describe("does no work it has no room for", () => {
    it("lists the keys of an array only when its length and two fit the limit", () => {
      const ownKeys = vi.spyOn(Reflect, "ownKeys");
      try {
        const listed = (length: number, limit: number): number => {
          const array = Array.from({ length }, () => 1);
          const before = ownKeys.mock.calls.filter(([target]) => target === array).length;
          real.value(array, limit);
          return ownKeys.mock.calls.filter(([target]) => target === array).length - before;
        };
        assert.strictEqual(listed(98, 100), 1);
        assert.strictEqual(listed(99, 100), 0);
        assert.strictEqual(listed(1_000_000, 1000), 0);
      } finally {
        ownKeys.mockRestore();
      }
    });

    it("measures a string before it writes it", () => {
      const stringify = vi.spyOn(JSON, "stringify");
      try {
        const written = (text: string, limit: number): number => {
          const before = stringify.mock.calls.filter(([argument]) => argument === text).length;
          real.value(text, limit);
          return stringify.mock.calls.filter(([argument]) => argument === text).length - before;
        };
        assert.strictEqual(written("abcde", 7), 0);
        assert.strictEqual(written("abcde", 8), 1);
        assert.strictEqual(written("x".repeat(1_000_000), 1000), 0);
        assert.strictEqual(real.value("abcde", 7), undefined);
        assert.strictEqual(real.value("abcde", 8), 's"abcde"');
        assert.strictEqual(real.value('a"', 5), undefined);
        assert.strictEqual(real.value('a"', 6), 's"a\\""');
      } finally {
        stringify.mockRestore();
      }
    });

    it("measures a key before it writes it, whichever entry the key is", () => {
      const stringify = vi.spyOn(JSON, "stringify");
      try {
        const written = (record: object, key: string, limit: number): number => {
          const before = stringify.mock.calls.filter(([argument]) => argument === key).length;
          real.value(record, limit);
          return stringify.mock.calls.filter(([argument]) => argument === key).length - before;
        };
        assert.strictEqual(written({ kkkk: 1 }, "kkkk", 9), 0);
        assert.strictEqual(written({ kkkk: 1 }, "kkkk", 10), 1);
        assert.strictEqual(written({ a: 1, kkkk: 1 }, "kkkk", 17), 0);
        assert.strictEqual(written({ a: 1, kkkk: 1 }, "kkkk", 18), 1);
      } finally {
        stringify.mockRestore();
      }
    });

    it("stops reading an array of numbers at the first one that does not fit", () => {
      const reads = { indexes: 0 };
      const counted = new Proxy(
        Array.from({ length: 900 }, () => 1),
        {
          get: (target, key, receiver) => {
            if (typeof key === "string" && /^\d+$/.test(key)) reads.indexes++;
            return Reflect.get(target, key, receiver);
          },
        },
      );
      assert.strictEqual(real.value(counted, 1000), undefined);
      assert.isAbove(reads.indexes, 0);
      assert.isAtMost(reads.indexes, 251);
    });

    it("stops reading an object of numbers at the first entry that does not fit", () => {
      const reads = { count: 0 };
      const wide: Record<string, unknown> = {};
      for (let index = 0; index < 400; index++) {
        Object.defineProperty(wide, `k${index}`, {
          enumerable: true,
          get: () => {
            reads.count++;
            return 1;
          },
        });
      }
      assert.strictEqual(real.value(wide, 1000), undefined);
      assert.isAbove(reads.count, 0);
      assert.isAtMost(reads.count, 101);
    });

    it("stops taking the members of a Set of numbers at the first that does not fit", () => {
      const members = new Set(Array.from({ length: 30_000 }, (_, index) => index));
      const iterator = vi.spyOn(Set.prototype, Symbol.iterator);
      try {
        assert.strictEqual(real.value(members, 1000), undefined);
        assert.isAtMost(
          iterator.mock.calls.length,
          // Once for the encoder's own pass; the plain walk then refuses the set from its size alone.
          1,
        );
      } finally {
        iterator.mockRestore();
      }
    });
  });

  describe("the key goes through it", () => {
    it("writes a subject and a resource that are plain without the walk's own listing of their keys", () => {
      const listed = vi.spyOn(Object, "getOwnPropertyNames");
      try {
        const question = questionOf(subjectWith({ id: "alice", roles: ["admin"] }), policy, {
          resource: { id: "d1", owner: "alice" },
          action: "read",
        });
        assert.isTrue(Result.isSuccess(questionKey(question)));
        const touched = listed.mock.calls.filter(
          ([target]) => target === question.subject || target === question.resource,
        );
        assert.strictEqual(touched.length, 0);
      } finally {
        listed.mockRestore();
      }
    });

    it("hands a Date in the subject's attributes to the plain walk alone, and writes the rest itself", () => {
      const question = questionOf(subjectWith({ id: "alice", attributes: { since: new Date(0), tier: "gold" } }), policy, {
        resource: { id: "d1", opened: new Date(5) },
        action: "read",
      });
      const expected = Result.getOrThrow(
        canonicalKey([question.policy, question.subject, question.resource, question.action, question.maxDepth]),
      );
      const listed = vi.spyOn(Object, "getOwnPropertyNames");
      try {
        assert.deepStrictEqual(questionKey(question), Result.succeed(expected));
        const touched = listed.mock.calls.filter(
          ([target]) => target === question.subject || target === question.resource,
        );
        assert.strictEqual(touched.length, 0);
      } finally {
        listed.mockRestore();
      }
    });

    it("takes its limit from what the policy's text left of the bound, to the last code unit", () => {
      const base = questionOf(subjectWith({ id: "alice" }), policy, { resource: { id: "" }, action: "read" });
      const parts = questionKeyParts(base);
      if (Result.isFailure(parts)) return assert.fail("keyable");
      const texts = [base.subject, base.resource, base.action, base.maxDepth].map((part) =>
        Result.getOrThrow(canonicalKey(part)),
      );
      const spare =
        QUESTION_KEY_BOUND - 6 - parts.success.policy.length - texts.reduce((sum, text) => sum + text.length, 0);
      const fitting = questionOf(base.subject, policy, { resource: { id: "x".repeat(spare) }, action: "read" });
      const over = questionOf(base.subject, policy, { resource: { id: "x".repeat(spare + 1) }, action: "read" });
      const listed = vi.spyOn(Object, "getOwnPropertyNames");
      try {
        assert.isTrue(Result.isSuccess(questionKey(fitting)));
        assert.strictEqual(listed.mock.calls.filter(([target]) => target === base.subject).length, 0);
      } finally {
        listed.mockRestore();
      }
      const refused = questionKey(over);
      assert.isTrue(Result.isFailure(refused) && refused.failure._tag === "TooLarge");
    });

    it("keys the question by the plain walk when the encoder's own read of it throws once and the walk's does not", () => {
      const steady = subjectWith({ id: "alice", roles: ["admin"] });
      const reads = { count: 0 };
      const flaky: AuthSubject = {
        ...steady,
        get id() {
          reads.count++;
          if (reads.count === 1) throw new Error("unreadable once");
          return steady.id;
        },
      };
      const asked = questionOf(flaky, policy, { resource: { id: "d1" }, action: "read" });
      const expected = questionKey(questionOf(steady, policy, { resource: { id: "d1" }, action: "read" }));
      assert.isTrue(Result.isSuccess(expected));
      assert.deepStrictEqual(questionKey(asked), expected);
      assert.strictEqual(reads.count, 2);
    });
  });

  describe("the policy has its own share of the bound", () => {
    it("refuses a policy of exactly the bound minus the tuple's own six code units at the rest, and one longer at the policy", () => {
      const policyOf = (length: number) => hasRole(makeRoleName("r".repeat(length)));
      const tokenLength = (length: number) => Result.getOrThrow(canonicalKey(policyOf(length))).length;
      const extra = QUESTION_KEY_BOUND - 6 - tokenLength(0);
      assert.strictEqual(tokenLength(extra), QUESTION_KEY_BOUND - 6);
      const refusalSlot = (length: number): unknown => {
        const key = questionKey(questionOf(subject, policyOf(length)));
        if (Result.isSuccess(key) || key.failure._tag !== "TooLarge") return assert.fail("a bound refusal");
        return key.failure.path[0];
      };
      assert.strictEqual(refusalSlot(extra), 1);
      assert.strictEqual(refusalSlot(extra + 1), 0);
    });

    it("hands questionKeyParts a refused policy's refusal, as questionKey does", () => {
      const unreadable: Policy = Object.defineProperty(hasRole("admin"), "role", {
        get: () => {
          throw new Error("unreadable policy");
        },
      });
      const question = questionOf(subject, unreadable);
      const parts = questionKeyParts(question);
      const key = questionKey(question);
      assert.isTrue(Result.isFailure(parts) && Result.isFailure(key));
      if (Result.isFailure(parts) && Result.isFailure(key)) assert.deepStrictEqual(parts.failure, key.failure);
    });
  });
});

describe("the question key reads an array length once", () => {
  const COERCED = "an array length was coerced more than once";

  it("a subject attribute whose array length coerces anew on every read is coerced once", () => {
    const { array, coercions } = coercingLength([1, 2, 3], () => 3);
    const key = questionKey(questionOf(subjectWith({ attributes: { list: array } }), policy));
    assert.strictEqual(coercions.count, 1, COERCED);
    assert.deepStrictEqual(key, questionKey(questionOf(subjectWith({ attributes: { list: [1, 2, 3] } }), policy)));
  });
});

describe("the question key lists a part's own keys once", () => {
  it("a Date among a subject's and a resource's values goes to the plain walk alone, so each part is listed once", () => {
    const question = questionOf(subjectWith({ id: "alice", attributes: { since: new Date(0), tier: "gold" } }), policy, {
      resource: { id: "d1", opened: new Date(5) },
      action: "read",
    });
    const listed = vi.spyOn(Reflect, "ownKeys");
    try {
      assert.isTrue(Result.isSuccess(questionKey(question)));
      for (const part of [question.subject, question.resource]) {
        assert.strictEqual(listed.mock.calls.filter(([target]) => target === part).length, 1);
      }
    } finally {
      listed.mockRestore();
    }
  });
});

describe("the question key reads an array's length and a Set's size as the walk does", () => {
  /** `target` as a host value that answers `length` with `claimed`, and everything else as the array does. */
  const claiming = (target: Array<unknown>, claimed: unknown): Array<unknown> =>
    new Proxy(target, { get: (t, key, receiver) => (key === "length" ? claimed : Reflect.get(t, key, receiver)) });

  /** `target` as a host value whose `size` is `claimed()`, and whose methods work on the real Set. */
  const sizing = (target: Set<unknown>, claimed: () => unknown): Set<unknown> =>
    new Proxy(target, {
      get: (t, key) => {
        if (key === "size") return claimed();
        const read: unknown = Reflect.get(t, key, t);
        return typeof read === "function" ? read.bind(t) : read;
      },
    });

  const tupleOf = (question: Question): unknown => [
    question.policy,
    question.subject,
    question.resource,
    question.action,
    question.maxDepth,
  ];
  const resourceHolding = (items: unknown): Question => questionOf(subject, policy, { resource: { id: "r", items } });

  /** The question's key is refused as the tuple's `canonicalKey` refuses it, with the tag the walk gives. */
  const refusedAsTheWalkDoes = (question: Question, tag: string): void => {
    const key = questionKey(question);
    assert.isTrue(Result.isFailure(key));
    if (Result.isFailure(key)) assert.strictEqual(key.failure._tag, tag);
    assert.deepStrictEqual(key, canonicalKey(tupleOf(question)));
  };

  const handed = "<walk>";
  const standIn = questionEncoder(() => handed);

  describe("an array", () => {
    it("whose length is a bigint is refused, as the walk refuses it, and is not keyed as the real array is", () => {
      const real = questionKey(resourceHolding([1, 2, 3, 4, 5]));
      assert.isTrue(Result.isSuccess(real));
      refusedAsTheWalkDoes(resourceHolding(claiming([1, 2, 3, 4, 5], 5n)), "Unreadable");
    });

    it("whose length coerces to a bigint is refused in a subject attribute too", () => {
      const claimed = claiming([1, 2, 3], { [Symbol.toPrimitive]: () => 3n });
      refusedAsTheWalkDoes(questionOf(subjectWith({ attributes: { list: claimed } }), policy), "Unreadable");
    });

    it("whose length is a bigint makes the encoder throw, which sends the question to the plain walk", () => {
      assert.throws(() => standIn.value(claiming([1, 2, 3, 4, 5], 5n), 1000));
    });
  });

  describe("a Set", () => {
    const throwingSize = (): unknown => {
      throw new Error("size down");
    };
    const handedSizes: ReadonlyArray<readonly [string, () => unknown]> = [
      ["a bigint", () => 2n],
      ["a symbol", () => Symbol("size")],
    ];
    const refusedSizes: ReadonlyArray<readonly [string, () => unknown]> = [
      ...handedSizes,
      ["a getter that throws", throwingSize],
    ];
    for (const [name, claimed] of refusedSizes) {
      it(`whose size is ${name} is refused, as the walk refuses it`, () => {
        refusedAsTheWalkDoes(resourceHolding(sizing(new Set([1, 2]), claimed)), "Unreadable");
      });
    }

    it("whose size claims more than the bound holds is refused as too large, whichever path writes it", () => {
      const lying = (): Set<unknown> => sizing(new Set([1, 2]), () => 1e9);
      const shallow = questionKey(resourceHolding(lying()));
      let deep: unknown = lying();
      for (let level = 0; level < 40; level++) deep = [deep];
      const walked = questionKey(resourceHolding(deep));
      for (const key of [shallow, walked]) {
        assert.isTrue(Result.isFailure(key));
        if (Result.isFailure(key)) assert.strictEqual(key.failure._tag, "TooLarge");
      }
    });

    it("is keyed as before when its size is a number the bound holds, a real Set among them", () => {
      const real = questionKey(resourceHolding(new Set([1, 2])));
      assert.isTrue(Result.isSuccess(real));
      assert.deepStrictEqual(questionKey(resourceHolding(sizing(new Set([1, 2]), () => 2))), real);
    });

    it("is handed to the plain walk when its size is not a number, and is not read twice", () => {
      for (const [, claimed] of handedSizes) {
        assert.strictEqual(standIn.value(sizing(new Set([1, 2]), claimed), 1000), handed);
      }
      assert.throws(() => standIn.value(sizing(new Set([1, 2]), throwingSize), 1000));
      const reads = { size: 0 };
      const counted = sizing(new Set([1, 2]), () => {
        reads.size++;
        return 2;
      });
      assert.strictEqual(standIn.value(counted, 1000), "S{d1;,d2;}");
      assert.strictEqual(reads.size, 1);
    });

    it("reads its size before its members", () => {
      const events: Array<string> = [];
      const target = new Set([1, 2]);
      const ordered = new Proxy(target, {
        get: (t, key) => {
          if (key === "size") events.push("size");
          if (key === Symbol.iterator) events.push("members");
          const read: unknown = Reflect.get(t, key, t);
          return typeof read === "function" ? read.bind(t) : read;
        },
      });
      assert.strictEqual(standIn.value(ordered, 1000), "S{d1;,d2;}");
      assert.deepStrictEqual(events, ["size", "members"]);
    });

    for (const claimed of [2, 5]) {
      it(`whose size is ${claimed} and which yields 3 members is refused, as the walk refuses it`, () => {
        const members = (): Set<unknown> => sizing(new Set([1, 2, 3]), () => claimed);
        refusedAsTheWalkDoes(resourceHolding(members()), "Unkeyable");
        refusedAsTheWalkDoes(questionOf(subjectWith({ attributes: { list: members() } }), policy), "Unkeyable");
        refusedAsTheWalkDoes(resourceHolding(lyingSet(claimed, 3).set), "Unkeyable");
        refusedAsTheWalkDoes(questionOf(subjectWith({ attributes: { list: lyingSet(claimed, 3).set } }), policy), "Unkeyable");
      });

      it(`whose size is ${claimed} and which yields 3 members is handed to the plain walk, once read`, () => {
        const reads = { size: 0 };
        const counted = sizing(new Set([1, 2, 3]), () => {
          reads.size++;
          return claimed;
        });
        assert.strictEqual(standIn.value(counted, 1000), handed);
        assert.strictEqual(reads.size, 1);
      });
    }

    it("is keyed as before when its size is the number of its members", () => {
      const real = questionKey(resourceHolding(new Set([1, 2, 3])));
      assert.isTrue(Result.isSuccess(real));
      assert.deepStrictEqual(questionKey(resourceHolding(sizing(new Set([1, 2, 3]), () => 3))), real);
      assert.deepStrictEqual(
        questionKey(resourceHolding(lyingSet(3, 3).set)),
        questionKey(resourceHolding(new Set([0, 1, 2]))),
      );
      assert.strictEqual(standIn.value(sizing(new Set([1, 2, 3]), () => 3), 1000), "S{d1;,d2;,d3;}");
    });

    it("is written by the encoder at the least limit its members fit, and handed over one below", () => {
      const members = new Set<unknown>([null, true, false]);
      assert.strictEqual(standIn.value(sizing(members, () => 3), 8), "S{f,n,t}");
      assert.strictEqual(standIn.value(sizing(members, () => 3), 7), handed);
      assert.strictEqual(standIn.value(sizing(members, () => 4), 5), handed);
      assert.strictEqual(standIn.value(sizing(members, () => 1e9), 1000), handed);
    });

    it("begins to read its members at the limit its size and two make, and not one below", () => {
      const members = new Set<unknown>([null, true, false]);
      const begun = (limit: number): boolean => {
        const events: Array<string> = [];
        const watched = new Proxy(members, {
          get: (t, key) => {
            if (key === Symbol.iterator) events.push("members");
            const read: unknown = key === "size" ? t.size : Reflect.get(t, key, t);
            return typeof read === "function" ? read.bind(t) : read;
          },
        });
        standIn.value(watched, limit);
        return events.length > 0;
      };
      assert.isTrue(begun(5));
      assert.isFalse(begun(4));
    });
  });

  describe("a Map", () => {
    for (const claimed of [0, 5]) {
      it(`whose size is ${claimed} and which yields 3 entries is refused, as the walk refuses it`, () => {
        refusedAsTheWalkDoes(resourceHolding(lyingMap(claimed, 3).map), "Unkeyable");
        refusedAsTheWalkDoes(questionOf(subjectWith({ attributes: { list: lyingMap(claimed, 3).map } }), policy), "Unkeyable");
      });
    }

    it("is keyed as before when its size is the number of its entries", () => {
      const real = questionKey(resourceHolding(new Map([[0, 0], [1, 1], [2, 2]])));
      assert.isTrue(Result.isSuccess(real));
      assert.deepStrictEqual(
        questionKey(resourceHolding(lyingMap(3, 3).map)),
        questionKey(resourceHolding(new Map([[0, 0], [1, 1], [2, 2]]))),
      );
    });
  });
});
