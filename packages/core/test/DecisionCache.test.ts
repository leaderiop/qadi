import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Hash from "effect/Hash";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Ref from "effect/Ref";
import * as Result from "effect/Result";
import * as Scheduler from "effect/Scheduler";
import { vi } from "vitest";
import { AttributeResolver, attributeResolverPort } from "../src/AttributeResolver.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { DecisionCache, decisionCacheLayer } from "../src/DecisionCache.ts";
import { isAllowed } from "../src/Decision.ts";
import { questionOf } from "../src/Question.ts";
import { QUESTION_KEY_BOUND, questionKeyParts } from "../src/Question.ts";
import type { Question } from "../src/Question.ts";
import { AttributeResolveError } from "../src/Errors.ts";
import { evaluate } from "../src/Evaluate.ts";
import { decisionCacheLookupsTotal } from "../src/EvaluationMetrics.ts";
import { makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { forkAllAndSettle, isolatedMetrics, subjectWith, testLayer } from "./helpers.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { PortReply } from "../src/PortDescription.ts";

describe("DecisionCache", () => {
  /** Answerable only through the resolver, so lookups are countable. */
  const needsLookup = P.hasAttribute("clearance", M.gte(1));

  const counting = (calls: Array<string>, answer = 5) =>
    Layer.succeed(AttributeResolver, {
      resolve: (id: string, attribute: string) =>
        Effect.sync(() => {
          calls.push(`${id}:${attribute}`);
          return answer;
        }),
    });

  const alice = subjectWith({ id: "u-1" });
  const bob = subjectWith({ id: "u-2" });

  it.effect("absent by default: the same question costs the same lookups twice", () =>
    Effect.gen(function* () {
      // The baseline that makes the option honest — no cache means no change.
      const calls: Array<string> = [];
      yield* Effect.gen(function* () {
        yield* evaluate(needsLookup);
        yield* evaluate(needsLookup);
      }).pipe(Effect.provide(testLayer(alice, { AttributeResolver: counting(calls) })));

      assert.deepStrictEqual(calls, ["u-1:clearance", "u-1:clearance"]);
    }));

  it.effect("with a cache around the request, the second ask performs no lookup", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const [first, second] = yield* Effect.gen(function* () {
        return [yield* evaluate(needsLookup), yield* evaluate(needsLookup)] as const;
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.isTrue(isAllowed(first));
      assert.isTrue(isAllowed(second));
      assert.deepStrictEqual(calls, ["u-1:clearance"]);
    }));

  it.effect("A CACHE PROVIDED PER EVALUATION CACHES NOTHING, which is the usage trap", () =>
    Effect.gen(function* () {
      // Worth an assertion rather than a doc comment. `Effect.provide` builds the
      // layer per execution, so a caller who pipes the cache onto each `evaluate`
      // gets a fresh empty cache every time — and pays for it in code that looks
      // right. The layer has to wrap the unit of work, which for a caller is the
      // request.
      const calls: Array<string> = [];
      const perEvaluation = () =>
        evaluate(needsLookup).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: counting(calls) }),
              decisionCacheLayer(),
            ),
          ),
        );

      yield* perEvaluation();
      yield* perEvaluation();
      assert.deepStrictEqual(calls, ["u-1:clearance", "u-1:clearance"]);
    }));

  it.effect("a hit is identical to a miss, EXCEPT for the evaluation id", () =>
    Effect.gen(function* () {
      // The design point. Caching the `Decision` whole would hand two evaluations
      // the same `evaluationId`, so two log lines would claim to be one event and
      // correlation — the one thing an identifier is for — would stop working. The
      // TRACE is cached and the id is re-stamped per call.
      const [miss, hit] = yield* Effect.gen(function* () {
        const opts = { resource: { id: "doc-1" } };
        return [yield* evaluate(needsLookup, opts), yield* evaluate(needsLookup, opts)] as const;
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting([]) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.deepStrictEqual(hit.trace, miss.trace);
      assert.strictEqual(isAllowed(hit), isAllowed(miss));
      assert.strictEqual(hit.subjectId, miss.subjectId);
      // Asserted as INEQUALITY, because equality here would be the defect.
      assert.notStrictEqual(hit.evaluationId, miss.evaluationId);
    }));

  it.effect("THE KEY INCLUDES THE SUBJECT, so one subject's allow is not another's", () =>
    Effect.gen(function* () {
      // The security boundary. A cache keyed on the policy alone would serve
      // alice's allow to bob. One cache, two subjects, and the resolver answers
      // differently for each — so a leak would show as bob being allowed.
      const calls: Array<string> = [];
      const resolver = Layer.succeed(AttributeResolver, {
        resolve: (id: string, attribute: string) =>
          Effect.sync(() => {
            calls.push(`${id}:${attribute}`);
            return id === "u-1" ? 5 : 0; // only alice clears the bar
          }),
      });

      const [forAlice, forBob] = yield* Effect.gen(function* () {
        const a = yield* evaluate(needsLookup).pipe(
          Effect.provide(testLayer(alice, { AttributeResolver: resolver })),
        );
        const b = yield* evaluate(needsLookup).pipe(
          Effect.provide(testLayer(bob, { AttributeResolver: resolver })),
        );
        return [a, b] as const;
      }).pipe(Effect.provide(decisionCacheLayer()));

      assert.isTrue(isAllowed(forAlice));
      assert.isFalse(isAllowed(forBob));
      // Both were asked: bob did not read alice's entry.
      assert.deepStrictEqual(calls, ["u-1:clearance", "u-2:clearance"]);
    }));

  it.effect("the resource is part of the question", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("tenantId", M.eq(M.literal("t-1")));

      const [first, second] = yield* Effect.gen(function* () {
        const a = yield* evaluate(policy, { resource: { id: "a", tenantId: "t-1" } });
        const b = yield* evaluate(policy, { resource: { id: "b", tenantId: "t-2" } });
        return [a, b] as const;
      }).pipe(
        Effect.provide(Layer.mergeAll(testLayer(alice), decisionCacheLayer())),
      );

      // Same subject, same policy, different resource — different answers.
      assert.isTrue(isAllowed(first));
      assert.isFalse(isAllowed(second));
    }));

  it.effect("the action is part of the question", () =>
    Effect.gen(function* () {
      const policy = P.hasAction("read");

      const [read, write] = yield* Effect.gen(function* () {
        const a = yield* evaluate(policy, { action: "read" });
        const b = yield* evaluate(policy, { action: "write" });
        return [a, b] as const;
      }).pipe(
        Effect.provide(Layer.mergeAll(testLayer(alice), decisionCacheLayer())),
      );

      assert.isTrue(isAllowed(read));
      assert.isFalse(isAllowed(write));
    }));

  it.effect("maxDepth is part of the question — a shallower limit is not a cache hit", () =>
    Effect.gen(function* () {
      // The key documents itself as "everything that can change an answer",
      // and maxDepth can: the same subject, policy, resource and action can
      // still turn Allow into PolicyTooDeep under a shallower limit. Three
      // levels of Not evaluates fine at maxDepth 3 and overflows at maxDepth 2.
      let policy: P.Policy = P.hasRole("a");
      for (let i = 0; i < 3; i++) policy = P.not(policy);
      const subject = subjectWith({ id: "u-1", roles: ["a"] });

      const [atLimit, shallower] = yield* Effect.gen(function* () {
        const a = yield* Effect.result(evaluate(policy, { maxDepth: 3 }));
        const b = yield* Effect.result(evaluate(policy, { maxDepth: 2 }));
        return [a, b] as const;
      }).pipe(Effect.provide(Layer.mergeAll(testLayer(subject), decisionCacheLayer())));

      assert.strictEqual(atLimit._tag, "Success");
      // Under the bug, this hit the entry the first ask left behind instead of
      // re-evaluating under its own (shallower) limit.
      assert.strictEqual(shallower._tag, "Failure");
      if (shallower._tag !== "Failure") return;
      assert.strictEqual(shallower.failure._tag, "PolicyTooDeep");
      if (shallower.failure._tag !== "PolicyTooDeep") return;
      assert.strictEqual(shallower.failure.maxDepth, 2);
    }));

  it.effect("a denial is cached too, and stays a denial", () =>
    Effect.gen(function* () {
      // A cache that only remembered allows would re-ask every denial, which is the
      // expensive case in a library whose defaults deny.
      const calls: Array<string> = [];
      const [first, second] = yield* Effect.gen(function* () {
        return [yield* evaluate(needsLookup), yield* evaluate(needsLookup)] as const;
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls, 0) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.isFalse(isAllowed(first));
      assert.isFalse(isAllowed(second));
      assert.deepStrictEqual(calls, ["u-1:clearance"]);
    }));

  it.effect("obligations and visible fields survive a hit intact", () =>
    Effect.gen(function* () {
      const policy = P.obliged(
        obligation("audit.log"),
        P.hasPermission(permission("doc", "read"), { fields: ["id", "title"] }),
      );
      const subject = subjectWith({ id: "u-1", permissions: ["doc:read"] });

      const [miss, hit] = yield* Effect.gen(function* () {
        return [yield* evaluate(policy), yield* evaluate(policy)] as const;
      }).pipe(Effect.provide(Layer.mergeAll(testLayer(subject), decisionCacheLayer())));

      assert.isTrue(isAllowed(miss));
      assert.isTrue(isAllowed(hit));
      if (!isAllowed(miss) || !isAllowed(hit)) return;

      assert.deepStrictEqual(hit.visibleFields, ["id", "title"]);
      assert.deepStrictEqual(
        hit.obligations.map((o) => o.id),
        miss.obligations.map((o) => o.id),
      );
    }));

  it.effect("a resource whose keys differ in order is the SAME question", () =>
    Effect.gen(function* () {
      // It used to miss, and that was defended as the safe direction of a
      // stringified key. The key is now `canonicalKey`'s text of the question,
      // which writes an object's keys sorted, so property order is not a
      // property of the question and this hits.
      const calls: Array<string> = [];
      yield* Effect.gen(function* () {
        yield* evaluate(needsLookup, { resource: { a: 1, b: 2 } });
        yield* evaluate(needsLookup, { resource: { b: 2, a: 1 } });
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.strictEqual(calls.length, 1, "same question, one evaluation");
    }));

  it.effect("TWO TOKENS FOR ONE USER ARE TWO QUESTIONS", () =>
    Effect.gen(function* () {
      // The key held `subject.id` alone, which is enough only if an id
      // determines the subject's grants. It does not: @qadi/http rebuilds an
      // AuthSubject per request from a token, so a scoped token and a full
      // token for one user share an id and hold different permissions. Under
      // an application-scoped cache the first verdict won, permanently, in
      // whichever direction it happened to be asked first (INV-QD-033).
      const canRead = P.hasPermission(permission("doc", "read"));
      const full: AuthSubject = subjectWith({ id: "alice", permissions: ["doc:read"] });
      const scoped: AuthSubject = subjectWith({ id: "alice" });

      const both = (first: AuthSubject, second: AuthSubject) =>
        Effect.gen(function* () {
          const a = yield* evaluate(canRead).pipe(
            Effect.provide(testLayer(first)),
          );
          const b = yield* evaluate(canRead).pipe(
            Effect.provide(testLayer(second)),
          );
          return [isAllowed(a), isAllowed(b)] as const;
        }).pipe(Effect.provide(decisionCacheLayer()));

      // Escalation: the scoped token used to inherit the full token's allow.
      assert.deepStrictEqual(yield* both(full, scoped), [true, false]);
      // And the mirror: the full token used to inherit the scoped denial.
      assert.deepStrictEqual(yield* both(scoped, full), [false, true]);
    }));

  it.effect(
    "equal grants held in different Set objects still hit — not a HashSet, but Effect treats built-in Set structurally",
    () =>
      Effect.gen(function* () {
        // DecisionCache.ts's own doc comment used to call this field
        // `HashSet`. It is not: `AuthSubject.roles`/`.permissions` are the
        // built-in JS `Set` (`ReadonlySet<RoleName>` / `ReadonlySet<PermissionKey>`).
        // What actually makes two subjects with equal-content grants the same
        // cache key is that `canonicalKey` writes a built-in `Set`'s members
        // sorted, so two `Set` objects with one content have one text. A naive
        // audit of "is this a HashSet?" would answer "no" and wrongly conclude
        // this degrades to reference equality (a cache-miss-only failure mode,
        // but still a wrong diagnosis worth pinning against regressing either
        // way: if the key stopped writing a `Set` by its content, this test
        // starts failing where it used to pass, not silently degrading).
        const calls: Array<string> = [];
        // Two independently-built subjects: same content, but `makeSubject`
        // allocates a fresh `Set` on every call, so `roles`/`permissions` are
        // never the same object between them.
        const rebuilt = () =>
          subjectWith({ id: "alice", roles: ["admin"], permissions: ["doc:read"] });
        const first = rebuilt();
        const second = rebuilt();
        assert.notStrictEqual(first.roles, second.roles, "must be two distinct Set objects");
        assert.notStrictEqual(
          first.permissions,
          second.permissions,
          "must be two distinct Set objects",
        );

        yield* Effect.gen(function* () {
          yield* evaluate(needsLookup).pipe(
            Effect.provide(testLayer(first, { AttributeResolver: counting(calls) })),
          );
          yield* evaluate(needsLookup).pipe(
            Effect.provide(testLayer(second, { AttributeResolver: counting(calls) })),
          );
        }).pipe(Effect.provide(decisionCacheLayer()));

        assert.strictEqual(
          calls.length,
          1,
          "equal-content grants in different Set objects must still hit",
        );
      }),
  );

  it.effect("the same subject still hits, so the cache still caches", () =>
    Effect.gen(function* () {
      // The control. Keying on the whole subject would be worthless if two
      // requests carrying equal subjects missed — the key covers the subject's
      // content, grants included (a built-in `Set` is keyed by its members —
      // see the dedicated test above), so a subject
      // rebuilt per request from the same token is the same key.
      //
      // The resolver has to be reachable from THIS layer, not an outer one:
      // `Effect.provide` merges the provided context OVER the ambient one, so
      // an outer counting resolver would be shadowed by whatever the inner
      // `testLayer` supplies by default (`AttributeResolverNone`) and could
      // never be asked at all — the vacuous shape this test used to have.
      const calls: Array<string> = [];
      const rebuilt = () => subjectWith({ id: "alice", attributes: { tier: "gold" } });

      yield* Effect.gen(function* () {
        yield* evaluate(needsLookup).pipe(
          Effect.provide(testLayer(rebuilt(), { AttributeResolver: counting(calls) })),
        );
        yield* evaluate(needsLookup).pipe(
          Effect.provide(testLayer(rebuilt(), { AttributeResolver: counting(calls) })),
        );
      }).pipe(Effect.provide(decisionCacheLayer()));

      assert.strictEqual(calls.length, 1, "first ask misses and resolves; second hits and does not");
    }));

  it.effect("TWO DIFFERENT QUESTIONS NEVER SHARE A KEY", () =>
    Effect.gen(function* () {
      // The defect the reordering test's old comment claimed was impossible.
      // `JSON.stringify` maps a Date onto its ISO string, so these two resources
      // produced one key — and the second caller was handed the first's verdict.
      // A collision serves one question's decision as another's answer, which is
      // INV-QD-025 broken, not merely a cache inefficiency.
      const calls: Array<string> = [];
      yield* Effect.gen(function* () {
        yield* evaluate(needsLookup, { resource: { d: new Date(0) } });
        yield* evaluate(needsLookup, { resource: { d: "1970-01-01T00:00:00.000Z" } });
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.strictEqual(calls.length, 2, "a Date is not its ISO string");
    }));

  it.effect("an undefined-valued property is not an absent one", () =>
    Effect.gen(function* () {
      // The second stringify collision: `JSON.stringify` drops
      // `undefined`-valued properties outright, so `{a: 1, b: undefined}` and
      // `{a: 1}` produced one key.
      const calls: Array<string> = [];
      yield* Effect.gen(function* () {
        yield* evaluate(needsLookup, { resource: { a: 1, b: undefined } });
        yield* evaluate(needsLookup, { resource: { a: 1 } });
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.strictEqual(calls.length, 2, "an explicit undefined is part of the question");
    }));

  it.effect("size reports what is held, so a caller can measure its own hit rate", () =>
    Effect.gen(function* () {
      const held = yield* Effect.gen(function* () {
        yield* evaluate(needsLookup);
        yield* evaluate(needsLookup); // hit, so no new entry
        yield* evaluate(needsLookup, { resource: { id: "doc-1" } }); // a different question
        return yield* DecisionCache.use((c) => c.size);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting([]) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.strictEqual(held, 2);
    }));

  it.effect(
    "a cache hit never runs evaluateNode at all, not even the leaf-level synchronous work",
    () =>
      Effect.gen(function* () {
        // `HasRole` decides via `subject.roles.has(...)` synchronously, inline
        // in evaluateNode's own switch — not deferred behind an Effect the
        // way HasAttribute's resolver call is. A `Set` subclass that counts
        // `.has()` calls makes that synchronous work observable from outside.
        class CountingRoles extends Set<P.RoleName> {
          hasCalls = 0;
          override has(value: P.RoleName): boolean {
            this.hasCalls++;
            return super.has(value);
          }
        }
        const roles = new CountingRoles([P.makeRoleName("admin")]);
        const subject: AuthSubject = {
          id: makeSubjectId("u1"),
          roles,
          permissions: new Set(),
          attributes: {},
        };

        yield* Effect.gen(function* () {
          yield* evaluate(P.hasRole("admin")); // miss: evaluateNode runs, roles.has called once
          yield* evaluate(P.hasRole("admin")); // hit: must not call roles.has again
        }).pipe(Effect.provide(Layer.mergeAll(testLayer(subject), decisionCacheLayer())));

        assert.strictEqual(
          roles.hasCalls,
          1,
          "the cache hit re-ran evaluateNode's synchronous leaf work instead of skipping it",
        );
      }),
  );

  it.effect("concurrency and the cache compose without either changing the answer", () =>
    Effect.gen(function* () {
      const policy = P.allOf([needsLookup, P.hasAttribute("other", M.gte(1))]);
      const calls: Array<string> = [];

      const [sequential, concurrent] = yield* Effect.gen(function* () {
        const a = yield* evaluate(policy);
        const b = yield* evaluate(policy, { concurrency: "unbounded" });
        return [a, b] as const;
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls) }),
            decisionCacheLayer(),
          ),
        ),
      );

      // The second ask differs only in `concurrency`, which is NOT part of the key —
      // it cannot change the answer (INV-QD-020), so it must not split the entry.
      assert.deepStrictEqual(concurrent.trace, sequential.trace);
      assert.deepStrictEqual(calls, ["u-1:clearance", "u-1:other"]);
    }));

  it.effect("the same question asked with two concurrencies is one entry, in both orders", () =>
    Effect.gen(function* () {
      // `concurrency` is how the walk runs, not what it answers (ADR-QD-031,
      // INV-QD-020), so it never splits an entry, whichever ask comes first.
      const policy = P.allOf([needsLookup, P.hasAttribute("other", M.gte(1))]);
      const unbounded = { concurrency: "unbounded" } as const;
      const orders = [
        [undefined, unbounded],
        [unbounded, undefined],
      ] as const;
      for (const [first, second] of orders) {
        const calls: Array<string> = [];
        const seen = yield* isolatedMetrics(
          Effect.gen(function* () {
            const earlier = yield* evaluate(policy, first);
            const later = yield* evaluate(policy, second);
            return {
              earlier,
              later,
              size: yield* DecisionCache.use((c) => c.size),
              lookups: yield* Metric.value(decisionCacheLookupsTotal),
            };
          }).pipe(
            Effect.provide(
              Layer.mergeAll(
                testLayer(alice, { AttributeResolver: counting(calls) }),
                decisionCacheLayer(),
              ),
            ),
          ),
        );

        assert.deepStrictEqual(seen.later.trace, seen.earlier.trace);
        assert.strictEqual(seen.size, 1);
        assert.strictEqual(seen.lookups.occurrences.get("miss"), 1);
        assert.strictEqual(seen.lookups.occurrences.get("hit"), 1);
        assert.deepStrictEqual(calls, ["u-1:clearance", "u-1:other"]);
      }
    }));

  it.effect("concurrency crosses the cache into the walk; a sequential ask then hits", () =>
    Effect.gen(function* () {
      // The first child denies, so a sequential walk asks only `a` and an
      // unbounded one asks both (INV-QD-005, ADR-QD-026): `b` being asked shows
      // the caller's `concurrency` crossed the cache into the walk.
      const policy = P.allOf([P.hasAttribute("a", M.gte(1)), P.hasAttribute("b", M.gte(1))]);
      const calls: Array<string> = [];

      const seen = yield* Effect.gen(function* () {
        yield* evaluate(policy, { concurrency: "unbounded" });
        const walked = calls.toSorted();
        yield* evaluate(policy);
        return { walked, size: yield* DecisionCache.use((c) => c.size) };
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: counting(calls, 0) }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.deepStrictEqual(seen.walked, ["u-1:a", "u-1:b"]);
      // The sequential ask after it is a hit: no lookup, and still one entry.
      assert.deepStrictEqual(calls.toSorted(), ["u-1:a", "u-1:b"]);
      assert.strictEqual(seen.size, 1);
    }));

  it.effect(
    "a coalesced joiner's concurrency is unused: the claimant's governs the one walk, in both orders",
    () =>
      Effect.gen(function* () {
        // `concurrency` cannot change the answer (INV-QD-020), so a joiner shares
        // the claimant's walk, run with the claimant's option.
        const policy = P.allOf([P.hasAttribute("a", M.gte(1)), P.hasAttribute("b", M.gte(1))]);
        const unbounded = { concurrency: "unbounded" } as const;
        const cases = [
          { claimant: unbounded, joiner: undefined, asked: ["u-1:a", "u-1:b"] },
          { claimant: undefined, joiner: unbounded, asked: ["u-1:a"] },
        ];
        for (const { claimant, joiner, asked } of cases) {
          const calls: Array<string> = [];
          const gate = yield* Deferred.make<void>();
          // Every lookup waits on one gate, so the joiner arrives while the
          // claimant's walk is in flight; the first child then denies.
          const latched = Layer.succeed(AttributeResolver, {
            resolve: (id: string, attribute: string) =>
              Effect.sync(() => calls.push(`${id}:${attribute}`)).pipe(
                Effect.flatMap(() => Deferred.await(gate)),
                Effect.as(0),
              ),
          });

          const lookups = yield* isolatedMetrics(
            Effect.gen(function* () {
              const claiming = yield* forkAllAndSettle([evaluate(policy, claimant)]);
              const joining = yield* forkAllAndSettle([evaluate(policy, joiner)]);
              yield* Deferred.succeed(gate, undefined);
              yield* Effect.forEach([...claiming, ...joining], Fiber.join);
              return yield* Metric.value(decisionCacheLookupsTotal);
            }).pipe(
              Effect.provide(
                Layer.mergeAll(
                  testLayer(alice, { AttributeResolver: latched }),
                  decisionCacheLayer(),
                ),
              ),
            ),
          );

          assert.deepStrictEqual(calls.toSorted(), asked);
          assert.strictEqual(lookups.occurrences.get("miss"), 1);
          assert.strictEqual(lookups.occurrences.get("coalesced"), 1);
        }
      }),
  );

  it.effect(
    "N concurrent identical asks coalesce into one compute — the resolver is invoked once",
    () =>
      Effect.gen(function* () {
        const invocations = yield* Ref.make(0);
        const gate = yield* Deferred.make<void>();
        // Blocks every caller on the same gate, so all N asks are genuinely
        // in flight together rather than finishing one at a time.
        const blockingResolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.update(invocations, (n) => n + 1).pipe(
              Effect.flatMap(() => Deferred.await(gate)),
              Effect.as(5),
            ),
        });

        const decisions = yield* Effect.gen(function* () {
          const fibers = yield* forkAllAndSettle(
            Array.from({ length: 5 }, () => evaluate(needsLookup)),
          );
          // Every fiber is now blocked inside the resolver, on the gate — if
          // coalescing worked, that's one fiber, not five.
          assert.strictEqual(
            yield* Ref.get(invocations),
            1,
            "only the fiber that claimed the key should have reached the resolver",
          );
          yield* Deferred.succeed(gate, undefined);
          return yield* Effect.forEach(fibers, Fiber.join);
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: blockingResolver }),
              decisionCacheLayer(),
            ),
          ),
        );

        for (const decision of decisions) assert.isTrue(isAllowed(decision));
        assert.strictEqual(yield* Ref.get(invocations), 1);
      }),
  );

  it.effect("a failed compute is not cached — the next ask, once nothing is in flight, retries", () =>
    Effect.gen(function* () {
      let attempt = 0;
      const alwaysFails = scriptedPort(attributeResolverPort, () =>
        PortReply.fail(`down (attempt ${++attempt})`),
      );

      const [first, second, size] = yield* Effect.gen(function* () {
        const a = yield* Effect.result(evaluate(needsLookup));
        const b = yield* Effect.result(evaluate(needsLookup));
        return [a, b, yield* DecisionCache.use((c) => c.size)] as const;
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(alice, { AttributeResolver: alwaysFails.layer }),
            decisionCacheLayer(),
          ),
        ),
      );

      assert.strictEqual(first._tag, "Failure");
      assert.strictEqual(second._tag, "Failure");
      // Not memoized: the second ask re-ran the resolver rather than replaying
      // the first ask's failure from a stale entry.
      assert.strictEqual(alwaysFails.calls.length, 2);
      // And nothing failed ever becomes a completed entry.
      assert.strictEqual(size, 0);
    }));

  it.effect(
    "N concurrent identical asks share a genuine failure — the resolver is invoked once",
    () =>
      Effect.gen(function* () {
        const invocations = yield* Ref.make(0);
        const gate = yield* Deferred.make<void>();
        const failingResolver = Layer.succeed(AttributeResolver, {
          resolve: (_id, attribute) =>
            Ref.update(invocations, (n) => n + 1).pipe(
              Effect.flatMap(() => Deferred.await(gate)),
              Effect.flatMap(() =>
                Effect.fail(new AttributeResolveError({ attribute, cause: "down" })),
              ),
            ),
        });

        const results = yield* Effect.gen(function* () {
          const fibers = yield* forkAllAndSettle(
            Array.from({ length: 5 }, () => evaluate(needsLookup)),
          );
          assert.strictEqual(
            yield* Ref.get(invocations),
            1,
            "only the fiber that claimed the key should have reached the resolver",
          );
          yield* Deferred.succeed(gate, undefined);
          return yield* Effect.forEach(fibers, (f) => Effect.result(Fiber.join(f)));
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: failingResolver }),
              decisionCacheLayer(),
            ),
          ),
        );

        for (const result of results) assert.strictEqual(result._tag, "Failure");
        assert.strictEqual(
          yield* Ref.get(invocations),
          1,
          "the failure was shared, not independently retried by each waiter",
        );
      }),
  );

  it.effect(
    "an interrupted claimant still resolves the shared claim — a later ask does not hang forever",
    () =>
      Effect.gen(function* () {
        const started = yield* Deferred.make<void>();
        const release = yield* Deferred.make<void>();
        const invocations = yield* Ref.make(0);
        // Only the FIRST call blocks (and signals `started` once it's inside
        // the block, so the test knows the claimant genuinely holds the claim
        // before interrupting it). Every later call answers immediately, so a
        // correctly-cleared claim resolves fast and a stuck one times out.
        const resolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.updateAndGet(invocations, (n) => n + 1).pipe(
              Effect.flatMap((n) =>
                n === 1
                  ? Deferred.succeed(started, undefined).pipe(
                      Effect.flatMap(() => Deferred.await(release)),
                      Effect.as(5),
                    )
                  : Effect.succeed(5),
              ),
            ),
        });

        const outcome = yield* Effect.gen(function* () {
          const claimant = yield* Effect.forkChild(evaluate(needsLookup));
          // Wait until the claimant is genuinely holding the claim, blocked
          // inside `compute` — not merely forked.
          yield* Deferred.await(started);
          // `Fiber.interrupt` waits for the target fiber to fully settle, but
          // that is not enough on its own — confirmed empirically, not
          // assumed: a fiber interrupted while suspended inside `compute`
          // never returns control to code sequenced *after* an
          // `Effect.exit(compute)` yield at all, even code wrapped in
          // `Effect.uninterruptible`. Only a finalizer attached via
          // `Effect.onExit` (what `getOrCompute` actually uses) is guaranteed
          // to run on every path `compute` can end on, interruption included.
          yield* Fiber.interrupt(claimant);

          // A later ask for the exact same question. Under the bug, the
          // claimant's Deferred was never resolved and its key was never
          // cleared from `inFlight`, so this would await a Deferred that can
          // never complete — a permanent hang, not just a slow answer.
          return yield* Effect.timeoutOption(500)(Effect.exit(evaluate(needsLookup)));
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: resolver }),
              decisionCacheLayer(),
            ),
          ),
        );

        assert.strictEqual(
          outcome._tag,
          "Some",
          "the later ask timed out — the interrupted claimant's entry was left stuck in DecisionCache",
        );
      }),
  );

  it.effect(
    "a coalesced waiter's interruption does not interrupt the shared compute — the other waiter still gets a result",
    () =>
      Effect.gen(function* () {
        // The bug this pins: `compute` used to run directly on whichever
        // fiber claimed the key, so interrupting THAT ONE caller interrupted
        // `compute` itself — and every other fiber coalesced onto the same
        // claim inherited that same, unwanted interruption instead of the
        // answer it was waiting for.
        const invocations = yield* Ref.make(0);
        const gate = yield* Deferred.make<void>();
        const blockingResolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.update(invocations, (n) => n + 1).pipe(
              Effect.flatMap(() => Deferred.await(gate)),
              Effect.as(5),
            ),
        });

        const survivorResult = yield* Effect.gen(function* () {
          const fiberA = yield* Effect.forkChild(evaluate(needsLookup));
          const fiberB = yield* Effect.forkChild(evaluate(needsLookup));
          // Give both fibers enough scheduler turns to actually reach the
          // gate inside the resolver, so they are genuinely coalesced
          // rather than one still queued to start.
          for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
          // Both askers are now coalesced onto the same in-flight compute —
          // one resolver call, not two.
          assert.strictEqual(
            yield* Ref.get(invocations),
            1,
            "both askers should have coalesced onto a single compute",
          );

          // Interrupt ONE of the two. Which of them physically claimed the
          // key and which merely joined is an implementation detail the fix
          // must not depend on — either way, the other must be unaffected.
          yield* Fiber.interrupt(fiberA);

          // The shared compute is still wanted by fiberB, so it must still
          // be running — release it and confirm fiberB gets a real answer
          // rather than also being interrupted.
          yield* Deferred.succeed(gate, undefined);
          return yield* Fiber.join(fiberB);
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: blockingResolver }),
              decisionCacheLayer(),
            ),
          ),
        );

        assert.isTrue(isAllowed(survivorResult));
        // The resolver was invoked exactly once — fiberA's interruption
        // neither killed fiberB's answer nor forced an independent,
        // uncoalesced recompute for it.
        assert.strictEqual(yield* Ref.get(invocations), 1);
      }),
  );

  it.effect(
    "a clear mid-compute is not undone by that compute finishing last, with the stale answer",
    () =>
      Effect.gen(function* () {
        const started1 = yield* Deferred.make<void>();
        const release1 = yield* Deferred.make<void>();
        const started2 = yield* Deferred.make<void>();
        const release2 = yield* Deferred.make<void>();
        const invocations = yield* Ref.make(0);
        // Invocation 1 (the pre-clear, stale compute) answers ALLOW-eligible;
        // invocation 2 (the post-clear, fresh compute) answers DENY-eligible
        // — deliberately different outcomes, so whichever one's write wins
        // the cache is observable from a later hit's own verdict, not just
        // from the cache's size.
        const resolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.updateAndGet(invocations, (n) => n + 1).pipe(
              Effect.flatMap((n) =>
                n === 1
                  ? Deferred.succeed(started1, undefined).pipe(
                      Effect.flatMap(() => Deferred.await(release1)),
                      Effect.as(5),
                    )
                  : Deferred.succeed(started2, undefined).pipe(
                      Effect.flatMap(() => Deferred.await(release2)),
                      Effect.as(0),
                    ),
              ),
            ),
        });

        yield* Effect.gen(function* () {
          // First ask: claims the key, blocks inside the resolver on release1.
          const claimant = yield* Effect.forkChild(evaluate(needsLookup));
          yield* Deferred.await(started1);

          // Flushed while that compute is still in flight.
          yield* DecisionCache.use((c) => c.clear);

          // A second ask for the exact same question, made after the flush
          // and before the first compute has finished. Under the bug this
          // would coalesce onto the stale in-flight claim and never even
          // reach the resolver a second time.
          const second = yield* Effect.forkChild(evaluate(needsLookup));
          yield* Deferred.await(started2);

          // Let the SECOND (fresh) compute finish and cache its answer
          // first, then the FIRST (stale) compute finish and settle last —
          // the ordering under which the bug's unconditional `entries` write
          // would let the stale result overwrite the fresh one.
          yield* Deferred.succeed(release2, undefined);
          const secondResult = yield* Fiber.join(second);
          yield* Deferred.succeed(release1, undefined);
          yield* Fiber.join(claimant);

          assert.isFalse(isAllowed(secondResult), "the fresh, post-clear compute correctly denies");

          // A third ask should hit the cache — and read back the fresh
          // DENY, never the stale ALLOW the first compute settled with last.
          const third = yield* evaluate(needsLookup);
          assert.strictEqual(yield* Ref.get(invocations), 2, "the third ask was a cache hit, not a third compute");
          assert.isFalse(isAllowed(third), "a clear mid-compute must not let that compute's stale result win");
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: resolver }),
              decisionCacheLayer(),
            ),
          ),
        );
      }),
  );

  it.effect(
    "a third ask made while the post-clear compute is still in flight coalesces onto it, " +
      "not a third compute — the stale finalizer's inFlight removal is identity-checked",
    () =>
      Effect.gen(function* () {
        // The mutant this pins: `getOrCompute`'s onExit finalizer only
        // removes its own claim from `inFlight` if it is STILL the claim at
        // `key` (`current.value === claim`). A mutant that drops that check
        // — unconditionally removing whatever sits at `key` — is invisible
        // to every other test here, because they never have a SECOND ask
        // arrive after the guard would have wrongly fired. This one does.
        const started1 = yield* Deferred.make<void>();
        const release1 = yield* Deferred.make<void>();
        const started2 = yield* Deferred.make<void>();
        const release2 = yield* Deferred.make<void>();
        const invocations = yield* Ref.make(0);
        // Invocation 1 is the pre-clear, stale claimant, gated on release1.
        // Every later invocation — the legitimate post-clear claimant, and
        // any erroneous extra compute a broken guard would let through — is
        // gated on release2, so a duplicate compute is observable purely as
        // an extra count in `invocations`, not as a hang or a crash.
        const resolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.updateAndGet(invocations, (n) => n + 1).pipe(
              Effect.flatMap((n) =>
                n === 1
                  ? Deferred.succeed(started1, undefined).pipe(
                      Effect.flatMap(() => Deferred.await(release1)),
                      Effect.as(5),
                    )
                  : Deferred.succeed(started2, undefined).pipe(
                      Effect.flatMap(() => Deferred.await(release2)),
                      Effect.as(0),
                    ),
              ),
            ),
        });

        yield* Effect.gen(function* () {
          // Ask 1: claims the key, blocks in the resolver.
          const claimant = yield* Effect.forkChild(evaluate(needsLookup));
          yield* Deferred.await(started1);

          // Flushed while ask 1 is still in flight. `clear` resets the shared
          // computation, which supersedes ask 1's claim and takes it out of
          // `inFlight`, so it is no longer the claim at `key` and nothing it
          // computes is written into the emptied cache.
          yield* DecisionCache.use((c) => c.clear);

          // Ask 2: the fresh, post-clear claimant for the exact same
          // question — claims `key` again since `clear` emptied `inFlight`.
          const second = yield* Effect.forkChild(evaluate(needsLookup));
          yield* Deferred.await(started2);

          // Let ask 1 (stale) finish and fully settle BEFORE ask 2 does.
          // Its `onExit` finalizer now runs its inFlight-removal check while
          // ask 2's claim — not its own — sits at `key`. Under an
          // unconditional (unguarded) removal, this erases ask 2's claim
          // from `inFlight` right here, even though ask 2's compute is still
          // genuinely running.
          yield* Deferred.succeed(release1, undefined);
          yield* Fiber.join(claimant);

          assert.strictEqual(
            yield* Ref.get(invocations),
            2,
            "only ask 1 and ask 2 should have reached the resolver so far",
          );

          // Ask 3: a THIRD concurrent ask for the same question, issued now
          // — while ask 2's compute is still blocked on release2. Correct
          // behaviour: ask 3 finds ask 2's claim still in `inFlight` and
          // coalesces onto it without touching the resolver. Under the bug,
          // ask 1's finalizer already erased that claim, so ask 3 finds
          // nothing at `key` and starts a third, duplicate compute.
          const third = yield* Effect.forkChild(evaluate(needsLookup));
          for (let i = 0; i < 20; i++) yield* Effect.yieldNow;

          assert.strictEqual(
            yield* Ref.get(invocations),
            2,
            "a third ask while ask 2 is in flight must coalesce onto it, not start a third compute",
          );

          // Release ask 2 (and, if the guard failed, the spurious third
          // compute riding the same gate) and confirm both later askers
          // actually observed its answer.
          yield* Deferred.succeed(release2, undefined);
          const secondResult = yield* Fiber.join(second);
          const thirdResult = yield* Fiber.join(third);
          assert.isFalse(isAllowed(secondResult));
          assert.isFalse(isAllowed(thirdResult));

          // A fourth ask, now that nothing is in flight, is a clean cache
          // hit — no further resolver call.
          const fourth = yield* evaluate(needsLookup);
          assert.isFalse(isAllowed(fourth));
          assert.strictEqual(
            yield* Ref.get(invocations),
            2,
            "the fourth ask should hit the entry ask 2 left behind, not recompute",
          );
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: resolver }),
              decisionCacheLayer(),
            ),
          ),
        );
      }),
  );

  describe("capacity", () => {
    it.effect("rejects a negative capacity rather than retaining nothing", () =>
      Effect.gen(function* () {
        // Unguarded, a negative capacity would leave eviction running while
        // more than `capacity` entries are held, which is every entry: a cache
        // that retains nothing, not a small one.
        const exit = yield* Effect.exit(
          evaluate(needsLookup).pipe(
            Effect.provide(
              Layer.mergeAll(
                testLayer(alice, { AttributeResolver: counting([]) }),
                decisionCacheLayer({ capacity: -1 }),
              ),
            ),
          ),
        );
        assert.strictEqual(exit._tag, "Failure");
        if (exit._tag !== "Failure") return;
        const defect = Cause.squash(exit.cause);
        assert.instanceOf(defect, Error);
        if (!(defect instanceof Error)) return;
        assert.match(defect.message, /capacity/i);
      }));

    it.effect("rejects a NaN capacity rather than silently disabling eviction", () =>
      Effect.gen(function* () {
        // Unguarded, a NaN capacity makes every comparison of the entries held
        // against it false, so the eviction loop would evict every entry as it
        // settled, a cache that retains nothing.
        const exit = yield* Effect.exit(
          evaluate(needsLookup).pipe(
            Effect.provide(
              Layer.mergeAll(
                testLayer(alice, { AttributeResolver: counting([]) }),
                decisionCacheLayer({ capacity: Number.NaN }),
              ),
            ),
          ),
        );
        assert.strictEqual(exit._tag, "Failure");
      }));

    it.effect("rejects a fractional capacity, not just NaN", () =>
      Effect.gen(function* () {
        // The guard is `Number.isInteger(options.capacity) && options.capacity
        // >= 0` — one check covering two distinct reasons: NaN makes the
        // eviction count NaN, which evicts nothing (above), while a genuine
        // fraction like `1.5` isn't discussed by the doc comment at all, only
        // implied by `Number.isInteger`. Exercised separately so a future
        // change that narrows the guard to "finite and non-negative" (fixing
        // NaN) without also requiring an integer would slip through unnoticed.
        const exit = yield* Effect.exit(
          evaluate(needsLookup).pipe(
            Effect.provide(
              Layer.mergeAll(
                testLayer(alice, { AttributeResolver: counting([]) }),
                decisionCacheLayer({ capacity: 1.5 }),
              ),
            ),
          ),
        );
        assert.strictEqual(exit._tag, "Failure");
        if (exit._tag !== "Failure") return;
        const defect = Cause.squash(exit.cause);
        assert.instanceOf(defect, Error);
        if (!(defect instanceof Error)) return;
        assert.match(defect.message, /capacity/i);
      }));

    it.effect("capacity: 0 is a legal, degenerate cache that retains nothing", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        yield* Effect.gen(function* () {
          yield* evaluate(needsLookup);
          yield* evaluate(needsLookup);
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: counting(calls) }),
              decisionCacheLayer({ capacity: 0 }),
            ),
          ),
        );

        assert.deepStrictEqual(calls, ["u-1:clearance", "u-1:clearance"]);
      }));

    it.effect("unset, still unbounded — the existing behaviour every prior test assumes", () =>
      Effect.gen(function* () {
        const held = yield* Effect.gen(function* () {
          yield* evaluate(needsLookup, { resource: { id: "doc-1" } });
          yield* evaluate(needsLookup, { resource: { id: "doc-2" } });
          yield* evaluate(needsLookup, { resource: { id: "doc-3" } });
          return yield* DecisionCache.use((c) => c.size);
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: counting([]) }),
              decisionCacheLayer(),
            ),
          ),
        );

        assert.strictEqual(held, 3);
      }));

    it.effect("evicts the oldest completed entry once exceeded, insertion order (FIFO)", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const ask = (id: string) => evaluate(needsLookup, { resource: { id } });

        yield* Effect.gen(function* () {
          yield* ask("doc-1");
          yield* ask("doc-2");
          // Capacity 2: inserting doc-3 pushes size to 3, so doc-1 — the
          // oldest — is evicted immediately after.
          yield* ask("doc-3");
          const afterThird = yield* DecisionCache.use((c) => c.size);
          assert.strictEqual(afterThird, 2, "capacity must never be exceeded, not even transiently");

          yield* ask("doc-2"); // still held — a hit, no resolver call
          yield* ask("doc-1"); // evicted — a miss, one more resolver call
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: counting(calls) }),
              decisionCacheLayer({ capacity: 2 }),
            ),
          ),
        );

        assert.deepStrictEqual(calls, [
          "u-1:clearance", // doc-1: miss
          "u-1:clearance", // doc-2: miss
          "u-1:clearance", // doc-3: miss, evicts doc-1
          "u-1:clearance", // doc-1 again: miss — it was evicted
        ]);
      }));

    it.effect("never evicts a key with a compute still in flight", () =>
      Effect.gen(function* () {
        // A capacity of 1 under two genuinely concurrent, DIFFERENT questions
        // is the case eviction must not touch: neither claim is a completed
        // entry yet, so there is nothing eviction is entitled to remove.
        const gate = yield* Deferred.make<void>();
        const blockingResolver = Layer.succeed(AttributeResolver, {
          resolve: () => Deferred.await(gate).pipe(Effect.as(5)),
        });

        const [first, second] = yield* Effect.gen(function* () {
          const fiberA = yield* Effect.forkChild(evaluate(needsLookup, { resource: { id: "doc-1" } }));
          const fiberB = yield* Effect.forkChild(evaluate(needsLookup, { resource: { id: "doc-2" } }));
          for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
          yield* Deferred.succeed(gate, undefined);
          return [yield* Fiber.join(fiberA), yield* Fiber.join(fiberB)] as const;
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(alice, { AttributeResolver: blockingResolver }),
              decisionCacheLayer({ capacity: 1 }),
            ),
          ),
        );

        assert.isTrue(isAllowed(first));
        assert.isTrue(isAllowed(second));
      }));

    /**
     * ARCH-45 I5. A joiner that checks `entries` (a miss), is preempted, and then
     * finds the owner finished (`entries[K]` set, `inFlight[K]` gone) used to claim
     * `K` afresh: `K` walked twice, entered in the eviction order twice, and a
     * later pop of the stale copy evicted a freshly walked `K`. The fix makes
     * hit check, join and claim one synchronous step.
     *
     * The cache is asked each question alone, as every caller asks it
     * (ADR-QD-174). The owner's walk spins in its resolver, which also counts the
     * walks of `K`. At each budget the joiner is forked after a gap of yields that
     * grows from none until some joiner has landed while the owner is in flight
     * (`coalesced`) and some after it finished (`hit`), and then for a few gaps
     * more. The gap where the side changes is found by the loop, not written into
     * it, so a walk that takes more or fewer steps moves it without breaking the
     * test. Every run asserts one walk of `K` and exact FIFO, and the test asserts
     * both sides at every budget: it cannot pass without racing.
     *
     * The red is scheduler-dependent (it needs the run loop to yield in a window
     * a few turns wide, so it appears only under a small `MaxOpsBeforeYield`),
     * and the green is not: a later change that never yields there keeps this
     * test green for the right reason.
     */
    it.effect(
      "a joiner racing its owner's completion never recomputes the key, and FIFO stays exact",
      () =>
        Effect.gen(function* () {
          const subject = subjectWith({ id: "u-1" });
          const K = questionOf(subject, P.hasAttribute("k", M.gte(1)));
          const X = questionOf(subject, P.hasAttribute("x", M.gte(1)));
          const Y = questionOf(subject, P.hasAttribute("y", M.gte(1)));
          const raced: Array<string> = [];
          const capped: Array<string> = [];
          // A cap and a margin, not measurements: a budget that has not landed on
          // both sides within `cap` gaps fails, and `margin` more gaps run past the
          // first gap at which it has.
          const cap = 512;
          const margin = 3;

          for (const budget of [3, 4, 5, 6]) {
            const seen = { coalesced: 0, hit: 0, miss: 0 };
            let end = cap;
            for (let gap = 0; gap < end; gap++) {
              // Each walk records the attribute it asks; only the owner's walk of
              // `K` spins, so it finishes a few yields after it claims.
              const walks: Array<string> = [];
              let ownerSpin = 3;
              const spinning = Layer.succeed(AttributeResolver, {
                resolve: (_id: string, attribute: string) =>
                  Effect.gen(function* () {
                    walks.push(attribute);
                    const spin = attribute === "k" ? ownerSpin : 0;
                    ownerSpin = 0;
                    for (let i = 0; i < spin; i++) yield* Effect.yieldNow;
                    return 5;
                  }),
              });
              const outcomes = yield* Effect.gen(function* () {
                const cache = yield* DecisionCache;
                const lookup = (question: Question) => cache.getOrCompute(question);
                // The owner claims K and finishes after a few yields.
                const owner = yield* Effect.forkChild(lookup(K));
                for (let i = 0; i < gap; i++) yield* Effect.yieldNow;
                // The joiner asks K while the owner is (maybe) still in flight.
                const joiner = yield* Effect.forkChild(lookup(K));
                yield* Fiber.join(owner);
                const joined = (yield* Fiber.join(joiner)).outcome;
                const kWalks = walks.filter((attribute) => attribute === "k").length;
                const followOn = [
                  (yield* lookup(X)).outcome,
                  (yield* lookup(Y)).outcome,
                  (yield* lookup(K)).outcome,
                  (yield* lookup(K)).outcome,
                ];
                return { joined, kWalks, followOn };
              }).pipe(
                Effect.provide(
                  Layer.mergeAll(
                    testLayer(subject, { AttributeResolver: spinning }),
                    decisionCacheLayer({ capacity: 2 }),
                  ),
                ),
                Effect.provideService(Scheduler.MaxOpsBeforeYield, budget),
              );
              seen[outcomes.joined] += 1;
              // Capacity 2: X, Y evict K (FIFO), so K misses, then hits.
              if (outcomes.kWalks !== 1 || outcomes.followOn.join(",") !== "miss,miss,miss,hit") {
                raced.push(`budget ${budget} gap ${gap}: ${JSON.stringify(outcomes)}`);
              }
              if (end === cap && seen.coalesced > 0 && seen.hit > 0) end = gap + 1 + margin;
            }
            if (seen.coalesced === 0 || seen.hit === 0) {
              capped.push(`budget ${budget}: ${JSON.stringify(seen)} in ${cap} gaps`);
            }
          }
          assert.deepStrictEqual(raced, []);
          assert.deepStrictEqual(capped, []);
        }),
      // Up to `cap` runs a budget, each building its own layers, when a budget
      // never lands on both sides: the timeout leaves room for that failure to be
      // reported on a loaded runner rather than cut short.
      30_000,
    );
  });

  describe("qadi_decision_cache_lookups_total", () => {
    it.effect("counts a miss, then a hit, under separate outcomes", () =>
      Effect.gen(function* () {
        const lookups = yield* isolatedMetrics(
          Effect.gen(function* () {
            yield* evaluate(needsLookup);
            yield* evaluate(needsLookup);
            return yield* Metric.value(decisionCacheLookupsTotal);
          }).pipe(
            Effect.provide(
              Layer.mergeAll(
                testLayer(alice, { AttributeResolver: counting([]) }),
                decisionCacheLayer(),
              ),
            ),
          ),
        );

        assert.strictEqual(lookups.occurrences.get("miss"), 1);
        assert.strictEqual(lookups.occurrences.get("hit"), 1);
        // Not "undefined" — `preregisteredWords` puts every outcome in the
        // snapshot at zero once the metric is touched at all, `coalesced`
        // included, rather than letting it stay a silently missing word.
        assert.strictEqual(lookups.occurrences.get("coalesced"), 0);
      }));

    it.effect("counts a coalesced join separately from the claiming miss", () =>
      Effect.gen(function* () {
        const invocations = yield* Ref.make(0);
        const gate = yield* Deferred.make<void>();
        const blockingResolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.update(invocations, (n) => n + 1).pipe(
              Effect.flatMap(() => Deferred.await(gate)),
              Effect.as(5),
            ),
        });

        const lookups = yield* isolatedMetrics(
          Effect.gen(function* () {
            const fibers = yield* forkAllAndSettle(
              Array.from({ length: 2 }, () => evaluate(needsLookup)),
            );
            yield* Deferred.succeed(gate, undefined);
            yield* Effect.forEach(fibers, Fiber.join);
            return yield* Metric.value(decisionCacheLookupsTotal);
          }).pipe(
            Effect.provide(
              Layer.mergeAll(
                testLayer(alice, { AttributeResolver: blockingResolver }),
                decisionCacheLayer(),
              ),
            ),
          ),
        );

        assert.strictEqual(lookups.occurrences.get("miss"), 1);
        assert.strictEqual(lookups.occurrences.get("coalesced"), 1);
      }));
  });

  it.effect(
    "a fresh ask racing the last waiter's interrupt decision never inherits that " +
      "interruption — REGRESSION PIN for issue #64",
    () =>
      Effect.gen(function* () {
        // issue #64 (a Low/Info re-audit finding, part of the #33 wayfinder map)
        // read `awaitShared`'s onInterrupt handler as racy: the last waiter's
        // `waiters === 0` snapshot is taken in one `Effect.sync`, and
        // `Fiber.interrupt(entry.fiber)` is only actually called in a later
        // `Effect.flatMap` step — read as source text, that looks like a gap a
        // brand-new joiner could land in, re-attaching to `entry.claim` after
        // the decision to interrupt was already made but before the compute's
        // own finalizer had removed the entry from `inFlight`.
        //
        // It is not exploitable **in the regime this test exercises**, and
        // this pins why rather than just asserting the outcome. Verified
        // against the installed `effect@4.0.0-rc.116` (checked 2026-09-19;
        // re-check on the next `effect` bump — `FiberImpl.interruptUnsafe`,
        // `node_modules/effect/src/internal/effect.ts`): it evaluates an
        // interrupted fiber's continuation **synchronously, in the same JS
        // call stack**, only when that fiber is both idle (not currently
        // `_running`) and interruptible — which `awaitShared`'s own fiber,
        // suspended in `Deferred.await`, always is, and which is also the
        // state `compute`'s fiber is in below, since this test's blocking
        // resolver parks in a bare `Deferred.await` with no uninterruptible
        // region. So the last waiter's decrement, its decision, the nested
        // `Fiber.interrupt(entry.fiber)` call, and that compute fiber's own
        // `onExit` finalizer (removing `inFlight`, settling `claim`) all run
        // as ONE uninterrupted synchronous cascade — there is no scheduler
        // dispatch boundary in the middle of it for a separately-scheduled
        // joiner to be interleaved into, because JS has one call stack and
        // Effect only yields at an actual async suspension or an op-count
        // budget neither of which this short cascade can reach. A resolver
        // that parks `compute` inside an uninterruptible region instead is a
        // materially different regime this test does not cover — see
        // `awaitShared`'s doc comment in `DecisionCache.ts` for the open gap
        // there.
        //
        // Tried across every interleaving this suite can force — both
        // orders of "fork the joiner" vs. "fork the interrupt", and eight
        // amounts of extra `Effect.yieldNow` slack in between — and,
        // separately, across fully independent `Effect.runFork` roots raced
        // via real Node.js `setImmediate` macrotasks rather than nested
        // fibers sharing one scheduler queue (so this is not an artifact of
        // one particular scheduler). Neither ever produced the interrupted
        // outcome the finding describes; this loop is the surviving,
        // deterministic half of that exploration.
        for (let shift = 0; shift < 8; shift++) {
          for (const forkJoinerFirst of [true, false]) {
            const invocations = yield* Ref.make(0);
            const gate = yield* Deferred.make<void>();
            const blockingResolver = Layer.succeed(AttributeResolver, {
              resolve: () =>
                Ref.update(invocations, (n) => n + 1).pipe(
                  Effect.flatMap(() => Deferred.await(gate)),
                  Effect.as(5),
                ),
            });

            const joinerResult = yield* Effect.gen(function* () {
              const fiberA = yield* Effect.forkChild(evaluate(needsLookup));
              const fiberB = yield* Effect.forkChild(evaluate(needsLookup));
              for (let i = 0; i < 20; i++) yield* Effect.yieldNow;

              // fiberA leaves first — fiberB becomes the sole remaining waiter.
              yield* Fiber.interrupt(fiberA);

              // A brand-new ask for the exact same key, raced against
              // interrupting fiberB (the now-last waiter). Which is forked
              // first is exactly the ordering the finding's window depends
              // on, so both are tried.
              const [joinerFiber, interruptingFiber] = forkJoinerFirst
                ? yield* Effect.gen(function* () {
                    const j = yield* Effect.forkChild(evaluate(needsLookup));
                    const i = yield* Effect.forkChild(Fiber.interrupt(fiberB));
                    return [j, i] as const;
                  })
                : yield* Effect.gen(function* () {
                    const i = yield* Effect.forkChild(Fiber.interrupt(fiberB));
                    const j = yield* Effect.forkChild(evaluate(needsLookup));
                    return [j, i] as const;
                  });
              for (let i = 0; i < shift; i++) yield* Effect.yieldNow;

              // Let any surviving or freshly-started compute actually finish.
              yield* Deferred.succeed(gate, undefined);

              yield* Fiber.join(interruptingFiber);
              return yield* Effect.result(Fiber.join(joinerFiber));
            }).pipe(
              Effect.provide(
                Layer.mergeAll(
                  testLayer(alice, { AttributeResolver: blockingResolver }),
                  decisionCacheLayer(),
                ),
              ),
            );

            // The joiner asked fresh and was never itself interrupted, so it
            // must get a real answer — either the surviving shared compute's
            // result, or its own uncoalesced fresh compute — and never an
            // interruption inherited from fiberB's unrelated decision.
            assert.strictEqual(
              joinerResult._tag,
              "Success",
              `shift=${shift} forkJoinerFirst=${forkJoinerFirst}: joiner got ${JSON.stringify(joinerResult)} instead of a real answer`,
            );
          }
        }
      }),
  );

  it(
    "a fresh ask racing the last waiter's interrupt across independent runtimes " +
      "still never inherits that interruption — REGRESSION PIN for issue #64",
    async () => {
      // The same property as the test above, forced through real Node.js
      // event-loop scheduling instead of Effect's in-process fiber scheduler:
      // two fully independent `ManagedRuntime` roots, so the joiner's ask and
      // fiberB's interrupt are literally separate `Effect.runPromise`
      // invocations raced via `setImmediate`, not two fibers sharing one
      // scheduler queue. Confirms the safety argument in the test above is
      // not an artifact of nested-fiber scheduling specifically.
      const ManagedRuntime = await import("effect/ManagedRuntime");

      for (const joinerDelay of [0, 1, 2, 3, 5, 10]) {
        const invocations = { n: 0 };
        const gate = Deferred.makeUnsafe<void>();
        const blockingResolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Effect.sync(() => {
              invocations.n += 1;
            }).pipe(
              Effect.flatMap(() => Deferred.await(gate)),
              Effect.as(5),
            ),
        });

        const runtime = ManagedRuntime.make(
          Layer.mergeAll(testLayer(alice, { AttributeResolver: blockingResolver }), decisionCacheLayer()),
        );

        const fiberA = runtime.runFork(evaluate(needsLookup));
        const fiberB = runtime.runFork(evaluate(needsLookup));
        for (let i = 0; i < 3; i++) await new Promise((resolve) => setImmediate(resolve));

        await Effect.runPromise(Fiber.interrupt(fiberA));

        // The interrupt fires on the very next macrotask; the joiner is
        // delayed by `joinerDelay` further macrotask turns on top of that,
        // trying to land its claim-or-join check inside the window between
        // "interrupt signal sent to the compute fiber" and "the compute
        // fiber's own finalizer removes the entry from inFlight".
        const interrupted = new Promise<void>((resolve) => {
          setImmediate(() => {
            void Effect.runPromise(Fiber.interrupt(fiberB)).then(() => resolve());
          });
        });
        const joined = new Promise<string>((resolve) => {
          let remaining = joinerDelay;
          const step = () => {
            if (remaining <= 0) {
              runtime.runPromiseExit(evaluate(needsLookup)).then((exit) => resolve(exit._tag));
              return;
            }
            remaining -= 1;
            setImmediate(step);
          };
          setImmediate(step);
        });

        // Only await the interrupt here — the joiner may have coalesced onto
        // a compute that is still legitimately blocked on the gate, and
        // awaiting it before releasing the gate would deadlock this test.
        await interrupted;
        for (let i = 0; i < 5; i++) await new Promise((resolve) => setImmediate(resolve));
        await Effect.runPromise(Deferred.succeed(gate, undefined));

        // No wall-clock watchdog here (previously a 2000ms `Promise.race`,
        // 100-lens audit john-carmack JC-01): the property under test —
        // concurrent identical asks coalesce onto one compute — is
        // timing-free once the gate above is released, so racing it against
        // a fixed real-time budget only added a way for a loaded CI runner
        // to fail this spuriously with no bug present. A genuine regression
        // that leaves `joined` unsettled still fails the test, via this
        // `it`'s own 30000ms framework timeout below, reported as a timeout
        // rather than a misleading "TIMEOUT" vs "Success" assertion mismatch.
        const joinerTag = await joined;
        await runtime.dispose();

        assert.strictEqual(
          joinerTag,
          "Success",
          `joinerDelay=${joinerDelay}: joiner got ${joinerTag} instead of a real answer`,
        );
      }
    },
    30000,
  );

  /**
   * The uninterruptible-regime companion to the two REGRESSION PIN tests above.
   *
   * Those park their resolver in a bare `Deferred.await`, so the compute fiber is
   * idle and interruptible when the last waiter leaves and the whole
   * interrupt-and-settle cascade runs synchronously. Here the resolver parks inside
   * `Effect.uninterruptible`, the state a connection checkout or an
   * `acquireUseRelease` acquire leaves a real port in: the last leaver's
   * `Fiber.interrupt` can only record the interrupt, so the entry stays in flight
   * and a fresh ask can join it. That fresh ask was never interrupted, so it must
   * get a real answer (issue #64 follow-up, ARCH-68).
   */
  it.effect(
    "a fresh ask joining a compute abandoned inside a port's uninterruptible region gets a " +
      "real answer — issue #64, uninterruptible regime",
    () =>
      Effect.gen(function* () {
        const gate = yield* Deferred.make<void>();
        const started = yield* Deferred.make<void>();
        const invocations = yield* Ref.make(0);
        const parkedResolver = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.update(invocations, (n) => n + 1).pipe(
              Effect.andThen(
                Effect.uninterruptible(Deferred.succeed(started, undefined).pipe(Effect.andThen(Deferred.await(gate)))),
              ),
              Effect.as(5),
            ),
        });

        const { exitB, invocationsBeforeGate } = yield* Effect.gen(function* () {
          const fiberA = yield* Effect.forkChild(evaluate(needsLookup));
          // The compute is now parked inside the port's uninterruptible region.
          yield* Deferred.await(started);

          // Forked, not awaited: `Fiber.interrupt` waits for A's exit, and A's
          // `onInterrupt` waits on the parked compute, so awaiting it here would
          // deadlock until the gate opens.
          const interrupter = yield* Effect.forkChild(Fiber.interrupt(fiberA));
          for (let i = 0; i < 20; i++) yield* Effect.yieldNow;

          const fiberB = yield* Effect.forkChild(evaluate(needsLookup));
          for (let i = 0; i < 20; i++) yield* Effect.yieldNow;
          const invocationsBeforeGate = yield* Ref.get(invocations);

          yield* Deferred.succeed(gate, undefined);
          const exitB = yield* Fiber.await(fiberB);
          yield* Fiber.join(interrupter);
          return { exitB, invocationsBeforeGate };
        }).pipe(
          Effect.provide(
            Layer.mergeAll(testLayer(alice, { AttributeResolver: parkedResolver }), decisionCacheLayer()),
          ),
        );

        assert.isTrue(
          Exit.isSuccess(exitB) && isAllowed(exitB.value),
          `fresh ask B got ${Exit.isSuccess(exitB) ? "a non-allow" : `a failure (interrupts only: ${Cause.hasInterruptsOnly(exitB.cause)})`}; ` +
            `resolver invocations before the gate opened: ${invocationsBeforeGate}`,
        );
      }),
  );
});

describe("an object changed in place is a new question at the next lookup (ADR-QD-216)", () => {
  // The cache is keyed on the question as it stood at the lookup. A resource or a
  // subject the caller keeps and edits is the same object the second time and a
  // different question, so an answer stored for the first state is not the second's.
  const alice = subjectWith({ id: "u-1" });

  it.effect("a resource changed in place after an allow is checked again", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("ownerId", M.eq(M.subjectId()));
      const doc: Record<string, unknown> = { id: "d1", ownerId: alice.id };

      const [before, after] = yield* Effect.gen(function* () {
        const first = yield* evaluate(policy, { resource: doc });
        doc.ownerId = "u-2";
        const second = yield* evaluate(policy, { resource: doc });
        return [first, second] as const;
      }).pipe(Effect.provide(Layer.mergeAll(testLayer(alice), decisionCacheLayer())));

      assert.isTrue(isAllowed(before));
      assert.isFalse(isAllowed(after));
    }));

  it.effect("a reused subject whose attributes object changes in place is checked again", () =>
    Effect.gen(function* () {
      const policy = P.hasAttribute("tier", M.eq(M.literal("gold")));
      const attributes: { tier: string } = { tier: "gold" };
      const subject: AuthSubject = { ...alice, attributes };

      const [before, after] = yield* Effect.gen(function* () {
        const first = yield* evaluate(policy);
        attributes.tier = "silver";
        const second = yield* evaluate(policy);
        return [first, second] as const;
      }).pipe(Effect.provide(Layer.mergeAll(testLayer(subject), decisionCacheLayer())));

      assert.isTrue(isAllowed(before));
      assert.isFalse(isAllowed(after));
    }));

  it.effect("a subject whose roles set gains a role in place is checked again", () =>
    Effect.gen(function* () {
      const policy = P.hasRole("admin");
      const roles = new Set<P.RoleName>();
      const subject: AuthSubject = { ...alice, roles };

      const [before, after] = yield* Effect.gen(function* () {
        const first = yield* evaluate(policy);
        roles.add(P.makeRoleName("admin"));
        const second = yield* evaluate(policy);
        return [first, second] as const;
      }).pipe(Effect.provide(Layer.mergeAll(testLayer(subject), decisionCacheLayer())));

      assert.isFalse(isAllowed(before));
      assert.isTrue(isAllowed(after));
    }));
});

describe("colliding keys do not make a lookup compare stored questions (ADR-QD-216)", () => {
  /**
   * `"aA"` and `"FF"` have one `Hash.string`, and a concatenation of either keeps it, so
   * every id built from `blocks` of them hashes alike: 2^blocks distinct ids, one bucket.
   */
  const collidingIds = (blocks: number): ReadonlyArray<string> => {
    let ids: ReadonlyArray<string> = [""];
    for (let i = 0; i < blocks; i++) ids = ids.flatMap((id) => [`${id}aA`, `${id}FF`]);
    return ids;
  };

  /** A resource whose `id` counts each read, so a lookup's work is a number and not a time. */
  const countingResource = (id: string, reads: { count: number }): Record<string, unknown> => ({
    get id() {
      reads.count += 1;
      return id;
    },
  });

  it.effect("the reads one further colliding lookup makes do not grow with the stored questions", () =>
    Effect.gen(function* () {
      const ids = collidingIds(7);
      assert.strictEqual(new Set(ids).size, ids.length, "the ids must be distinct");
      assert.strictEqual(
        new Set(ids.map((id) => Hash.hash({ id }))).size,
        1,
        "the fixture's ids must share one hash, or there is no collision to scan",
      );

      const policy = P.hasRole("admin");
      const subject = subjectWith({ id: "u-1" });
      const readsAfterStoring = (stored: number) =>
        Effect.gen(function* () {
          const reads = { count: 0 };
          for (const id of ids.slice(0, stored)) {
            yield* evaluate(policy, { resource: countingResource(id, reads) });
          }
          const cache = yield* DecisionCache;
          assert.strictEqual(yield* cache.size, stored, "every stored question is its own entry");
          reads.count = 0;
          yield* evaluate(policy, { resource: countingResource(ids[stored] ?? "", reads) });
          return reads.count;
        }).pipe(Effect.provide(Layer.mergeAll(testLayer(subject), decisionCacheLayer())));

      const small = yield* readsAfterStoring(16);
      const large = yield* readsAfterStoring(64);
      assert.strictEqual(
        large,
        small,
        `one lookup read the id ${small} times beside 16 stored questions and ${large} beside 64`,
      );
    }));
});

describe("a question the key cannot read is walked unshared and reported as a miss (ADR-QD-216)", () => {
  const needsLookup = P.hasAttribute("clearance", M.gte(1));
  const alice = subjectWith({ id: "u-1" });

  const counting = (calls: Array<string>) =>
    Layer.succeed(AttributeResolver, {
      resolve: (id: string, attribute: string) =>
        Effect.sync(() => {
          calls.push(`${id}:${attribute}`);
          return 5;
        }),
    });

  it.effect("two resources holding different boxed numbers are two questions", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      yield* Effect.gen(function* () {
        yield* evaluate(needsLookup, { resource: { n: new Number(1) } });
        yield* evaluate(needsLookup, { resource: { n: new Number(2) } });
      }).pipe(
        Effect.provide(
          Layer.mergeAll(testLayer(alice, { AttributeResolver: counting(calls) }), decisionCacheLayer()),
        ),
      );

      assert.deepStrictEqual(calls, ["u-1:clearance", "u-1:clearance"]);
    }));

  it.effect("a refused question asked twice at once is walked twice, each reported as a miss", () =>
    Effect.gen(function* () {
      const invocations = yield* Ref.make(0);
      const gate = yield* Deferred.make<void>();
      const held = Layer.succeed(AttributeResolver, {
        resolve: () =>
          Ref.update(invocations, (n) => n + 1).pipe(
            Effect.flatMap(() => Deferred.await(gate)),
            Effect.as(5),
          ),
      });
      const question = questionOf(alice, needsLookup, { resource: { n: new Number(1) } });

      const outcomes = yield* Effect.gen(function* () {
        const cache = yield* DecisionCache;
        const fibers = yield* forkAllAndSettle([
          cache.getOrCompute(question),
          cache.getOrCompute(question),
        ]);
        yield* Deferred.succeed(gate, undefined);
        const settled = yield* Effect.forEach(fibers, Fiber.join);
        return settled.map((found) => found.outcome);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(testLayer(alice, { AttributeResolver: held }), decisionCacheLayer()),
        ),
      );

      assert.strictEqual(yield* Ref.get(invocations), 2);
      assert.deepStrictEqual(outcomes, ["miss", "miss"]);
    }));

  it.effect("a refused question asked twice reports two misses and no hit", () =>
    Effect.gen(function* () {
      const resource = { n: new Number(1) };
      const lookups = yield* isolatedMetrics(
        Effect.gen(function* () {
          yield* evaluate(needsLookup, { resource });
          yield* evaluate(needsLookup, { resource });
          return yield* Metric.value(decisionCacheLookupsTotal);
        }).pipe(
          Effect.provide(
            Layer.mergeAll(testLayer(alice, { AttributeResolver: counting([]) }), decisionCacheLayer()),
          ),
        ),
      );

      assert.strictEqual(lookups.occurrences.get("miss"), 2);
      assert.isTrue((lookups.occurrences.get("hit") ?? 0) === 0);
    }));
});

describe("the snapshot key (ADR-QD-216)", () => {
  const needsLookup = P.hasAttribute("clearance", M.gte(1));
  const alice = subjectWith({ id: "u-1" });

  const counting = (calls: Array<string>) =>
    Layer.succeed(AttributeResolver, {
      resolve: (id: string, attribute: string) =>
        Effect.sync(() => {
          calls.push(`${id}:${attribute}`);
          return 5;
        }),
    });

  const cacheOf = (calls: Array<string>, capacity?: number) =>
    Layer.mergeAll(
      testLayer(alice, { AttributeResolver: counting(calls) }),
      decisionCacheLayer(capacity === undefined ? undefined : { capacity }),
    );

  /** A lookup of `needsLookup` on a resource named `id`, as the cache is asked it. */
  const ask = (id: string, policy: P.Policy = needsLookup) =>
    DecisionCache.use((cache) => cache.getOrCompute(questionOf(alice, policy, { resource: { id } })));

  describe("eviction at the capacity", () => {
    it.effect("capacity 0 keeps nothing", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const sizes = yield* Effect.gen(function* () {
          yield* ask("d0");
          const afterOne = yield* DecisionCache.use((c) => c.size);
          const again = yield* ask("d0");
          return { afterOne, again: again.outcome };
        }).pipe(Effect.provide(cacheOf(calls, 0)));

        assert.strictEqual(sizes.afterOne, 0);
        assert.strictEqual(sizes.again, "miss");
        assert.strictEqual(calls.length, 2);
      }));

    for (const capacity of [1, 2]) {
      it.effect(`capacity ${capacity} holds ${capacity} and the oldest settled entry leaves first`, () =>
        Effect.gen(function* () {
          const calls: Array<string> = [];
          const ids = Array.from({ length: capacity + 1 }, (_, n) => `d${n}`);
          const seen = yield* Effect.gen(function* () {
            for (const id of ids) yield* ask(id);
            const size = yield* DecisionCache.use((c) => c.size);
            const newest = yield* ask(ids[capacity] ?? "");
            const oldest = yield* ask(ids[0] ?? "");
            return { size, newest: newest.outcome, oldest: oldest.outcome };
          }).pipe(Effect.provide(cacheOf(calls, capacity)));

          assert.strictEqual(seen.size, capacity);
          assert.strictEqual(seen.newest, "hit");
          assert.strictEqual(seen.oldest, "miss");
        }));
    }

    it.effect("a hit does not move an entry: the first one asked leaves first however often it is read", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const seen = yield* Effect.gen(function* () {
          yield* ask("d0");
          yield* ask("d1");
          yield* ask("d0");
          yield* ask("d2");
          const oldest = yield* ask("d0");
          return oldest.outcome;
        }).pipe(Effect.provide(cacheOf(calls, 2)));

        assert.strictEqual(seen, "miss");
      }));

    it.effect("a cleared cache keeps no handle of what it held, so the entries asked next are not evicted in their place", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const seen = yield* Effect.gen(function* () {
          const cache = yield* DecisionCache;
          yield* ask("d0");
          yield* ask("d1");
          yield* cache.clear;
          yield* ask("d2");
          yield* ask("d3");
          const size = yield* cache.size;
          const third = yield* ask("d2");
          const fourth = yield* ask("d3");
          return { size, third: third.outcome, fourth: fourth.outcome };
        }).pipe(Effect.provide(cacheOf(calls, 2)));

        assert.strictEqual(seen.size, 2);
        assert.strictEqual(seen.third, "hit");
        assert.strictEqual(seen.fourth, "hit");
      }));

    it.effect("the entry that was a policy's last takes the policy's bucket with it", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const other = P.hasAttribute("tier", M.gte(1));
        const parts = questionKeyParts(questionOf(alice, needsLookup, { resource: { id: "d0" } }));
        if (Result.isFailure(parts)) return assert.fail("keyable");
        const dropped = vi.spyOn(Map.prototype, "delete");
        const keysDropped = yield* Effect.gen(function* () {
          yield* ask("d0");
          const before = dropped.mock.calls.filter(([key]) => key === parts.success.policy).length;
          yield* ask("d1", other);
          return dropped.mock.calls.filter(([key]) => key === parts.success.policy).length - before;
        }).pipe(
          Effect.provide(cacheOf(calls, 1)),
          Effect.ensuring(Effect.sync(() => dropped.mockRestore())),
        );

        assert.strictEqual(keysDropped, 1);
      }));

    it.effect("an entry leaves one policy's entries without taking the policy's others", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const other = P.hasAttribute("tier", M.gte(1));
        const seen = yield* Effect.gen(function* () {
          yield* ask("d0");
          yield* ask("d1");
          yield* ask("d2", other);
          const size = yield* DecisionCache.use((c) => c.size);
          const kept = yield* ask("d1");
          const left = yield* ask("d0");
          return { size, kept: kept.outcome, left: left.outcome };
        }).pipe(Effect.provide(cacheOf(calls, 2)));

        assert.strictEqual(seen.size, 2);
        assert.strictEqual(seen.kept, "hit");
        assert.strictEqual(seen.left, "miss");
      }));
  });

  describe("a question the key refuses or bounds", () => {
    it.effect("leaves the cache empty and a stored entry as it was", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const refused = questionOf(alice, needsLookup, { resource: { n: new Number(1) } });
        const seen = yield* Effect.gen(function* () {
          const cache = yield* DecisionCache;
          const emptied = yield* cache.getOrCompute(refused);
          const sizeAfterRefused = yield* cache.size;
          yield* ask("d0");
          yield* cache.getOrCompute(refused);
          const stored = yield* ask("d0");
          return { emptied: emptied.outcome, sizeAfterRefused, size: yield* cache.size, stored: stored.outcome };
        }).pipe(Effect.provide(cacheOf(calls)));

        assert.strictEqual(seen.emptied, "miss");
        assert.strictEqual(seen.sizeAfterRefused, 0);
        assert.strictEqual(seen.size, 1);
        assert.strictEqual(seen.stored, "hit");
      }));

    it.effect("a question whose key passes the bound is walked on every ask and reported as a miss", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const huge = questionOf(alice, needsLookup, { resource: { id: "x".repeat(QUESTION_KEY_BOUND) } });
        const seen = yield* Effect.gen(function* () {
          const cache = yield* DecisionCache;
          const first = yield* cache.getOrCompute(huge);
          const second = yield* cache.getOrCompute(huge);
          return { outcomes: [first.outcome, second.outcome], size: yield* cache.size };
        }).pipe(Effect.provide(cacheOf(calls)));

        assert.deepStrictEqual(seen.outcomes, ["miss", "miss"]);
        assert.strictEqual(seen.size, 0);
        assert.strictEqual(calls.length, 2);
      }));

    it.effect("two concurrent asks for it are neither joined nor interrupted together", () =>
      Effect.gen(function* () {
        const invocations = yield* Ref.make(0);
        const gate = yield* Deferred.make<void>();
        const held = Layer.succeed(AttributeResolver, {
          resolve: () =>
            Ref.update(invocations, (n) => n + 1).pipe(
              Effect.flatMap(() => Deferred.await(gate)),
              Effect.as(5),
            ),
        });
        const refused = questionOf(alice, needsLookup, { resource: { n: new Number(1) } });

        const finished = yield* Effect.gen(function* () {
          const cache = yield* DecisionCache;
          const [first, second] = yield* forkAllAndSettle([
            cache.getOrCompute(refused),
            cache.getOrCompute(refused),
          ]);
          if (first === undefined || second === undefined) return undefined;
          yield* Fiber.interrupt(first);
          yield* Deferred.succeed(gate, undefined);
          return yield* Fiber.join(second);
        }).pipe(Effect.provide(Layer.mergeAll(testLayer(alice, { AttributeResolver: held }), decisionCacheLayer())));

        assert.strictEqual(finished?.outcome, "miss");
        assert.strictEqual(yield* Ref.get(invocations), 2);
      }));

    it.effect("a clear while it is walked leaves the cache empty once it settles", () =>
      Effect.gen(function* () {
        const gate = yield* Deferred.make<void>();
        const held = Layer.succeed(AttributeResolver, {
          resolve: () => Deferred.await(gate).pipe(Effect.as(5)),
        });
        const refused = questionOf(alice, needsLookup, { resource: { n: new Number(1) } });

        const size = yield* Effect.gen(function* () {
          const cache = yield* DecisionCache;
          const [walking] = yield* forkAllAndSettle([cache.getOrCompute(refused)]);
          if (walking === undefined) return -1;
          yield* cache.clear;
          yield* Deferred.succeed(gate, undefined);
          yield* Fiber.join(walking);
          return yield* cache.size;
        }).pipe(Effect.provide(Layer.mergeAll(testLayer(alice, { AttributeResolver: held }), decisionCacheLayer())));

        assert.strictEqual(size, 0);
      }));
  });

  describe("the key is taken when the lookup runs", () => {
    it.effect("one effect run twice, its resource changed in place between, misses the second time", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const resource: Record<string, unknown> = { id: "d1" };
        const lookup = DecisionCache.use((cache) =>
          cache.getOrCompute(questionOf(alice, needsLookup, { resource })),
        );

        const outcomes = yield* Effect.gen(function* () {
          const first = yield* lookup;
          resource.id = "d2";
          const second = yield* lookup;
          const third = yield* lookup;
          return [first.outcome, second.outcome, third.outcome];
        }).pipe(Effect.provide(cacheOf(calls)));

        assert.deepStrictEqual(outcomes, ["miss", "miss", "hit"]);
      }));
  });

  describe("an empty cache", () => {
    it.effect("answers miss, holds nothing, and clear leaves it empty with the next ask claiming afresh", () =>
      Effect.gen(function* () {
        const calls: Array<string> = [];
        const seen = yield* Effect.gen(function* () {
          const cache = yield* DecisionCache;
          const before = yield* cache.size;
          yield* cache.clear;
          const afterClear = yield* cache.size;
          const first = yield* ask("d0");
          return { before, afterClear, first: first.outcome, size: yield* cache.size };
        }).pipe(Effect.provide(cacheOf(calls)));

        assert.deepStrictEqual(seen, { before: 0, afterClear: 0, first: "miss", size: 1 });
        assert.strictEqual(calls.length, 1);
      }));
  });

  describe("the key compares code units, with no normalisation", () => {
    it.effect("the composed and the decomposed forms of one accented letter are two questions", () =>
      Effect.gen(function* () {
        const composed = "\u00e9";
        const decomposed = "e\u0301";
        assert.notStrictEqual(composed, decomposed);
        assert.strictEqual(composed.normalize("NFD"), decomposed);
        const calls: Array<string> = [];
        const size = yield* Effect.gen(function* () {
          yield* ask(composed);
          yield* ask(decomposed);
          return yield* DecisionCache.use((c) => c.size);
        }).pipe(Effect.provide(cacheOf(calls)));

        assert.strictEqual(size, 2);
        assert.strictEqual(calls.length, 2);
      }));
  });
});
