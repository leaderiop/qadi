/**
 * What `getOrCompute` costs on each of its three outcomes.
 *
 * ADR-QD-031 built the cache around a structural key — `Equal.equals` walks
 * subject, policy and resource whenever the reference shortcut misses — and
 * ADR-QD-051's own standard is that a claim carries a figure. This is the
 * figure: `Evaluate.bench.ts` measures a bare evaluation, this file measures
 * what the cache adds or saves around one.
 *
 * Five workloads over two of the three outcomes. A genuine `coalesced` join
 * needs two fibers racing on the same in-flight key, which is a different unit
 * of work from a single call and does not compare against `hit`/`miss` on the
 * same axis without its own separate baseline — DecisionCache.test.ts's own
 * `coalesced join` tests already prove the mechanism works, and a benchmark
 * that cannot be read against the other rows is not worth the words this
 * file's own precedent (`Evaluate.bench.ts`) would need to explain it.
 *
 *   hit            the same policy/subject/resource looked up again — every
 *                  comparison the structural key does, on the shortest path
 *                  through it; once with one node, once with an eight-leaf
 *                  tree, and once with a fresh-but-equal subject per lookup
 *   miss           a distinct policy per call, so every lookup inserts rather
 *                  than finds — the HashMap grows across the run, the way an
 *                  application-scoped cache serving many distinct requests does
 *   miss, bounded  the same, into a cache held at `capacity`, so once it is
 *                  full every insert evicts the oldest entry
 *
 * Five more `hit` shapes, each one that grows the key's cost along a different
 * axis, so a change to the key is read where it would be paid for:
 *
 *   an eight-attribute subject     a nested object and an array among the attributes
 *   an eight-field resource        the same, in the resource passed to `evaluate`
 *   a 64-row `rules` policy        one reference, so only the key's length grows
 *   a fresh-but-equal policy       rebuilt per lookup, so nothing remembered about
 *                                  the policy object can be reused
 *   1,024 colliding resource ids   ids that `Hash.string` hashes alike, one lookup
 *                                  among all of them
 *
 * Each of these checks at setup, outside the timed loop, that its question is
 * allowed and has a `canonicalKey`, so a workload a key refuses cannot pass for a hit.
 */
import * as Effect from "effect/Effect";
import * as Hash from "effect/Hash";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";
import * as Result from "effect/Result";
import { test } from "vitest";
import { assert } from "vitest";
import { fromRoles } from "../src/AuthSubject.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { currentSubjectLayer } from "../src/CurrentSubject.ts";
import { isAllowed } from "../src/Decision.ts";
import { decisionCacheLayer } from "../src/DecisionCache.ts";
import { evaluate } from "../src/Evaluate.ts";
import { EvaluationServicesNone } from "../src/EvaluationServicesNone.ts";
import { permission } from "../src/Permission.ts";
import { allOf, hasPermission, hasRole } from "../src/Policy.ts";
import { anyOf, permitWhen, rules } from "../src/Policy.ts";
import type { Policy } from "../src/Policy.ts";
import { canonicalKey } from "../src/PortKey.ts";
import { questionOf } from "../src/Question.ts";
import type { QuestionOptions } from "../src/Question.ts";
import { role } from "../src/Role.ts";

const read = permission("document", "read");
const editor = role({ name: "editor", permissions: [read] });
const alice = fromRoles({ id: "alice", roles: [editor] });

const services = Layer.mergeAll(EvaluationServicesNone, currentSubjectLayer(alice));

const options = { time: 1000, warmupTime: 300 };

/**
 * An eight-leaf `allOf` tree, not a single `HasPermission` node — the `hit`
 * workload below's own reason for existing (measuring "every comparison the
 * structural key does") is understated by a one-node policy, since
 * `Equal.equals`'s structural walk is exactly as deep as the tree it walks
 * (CO-04).
 */
const realisticTree: Policy = allOf([
  hasPermission(read),
  hasPermission(permission("document", "write")),
  hasRole("editor"),
  hasRole("reviewer"),
  hasPermission(permission("document", "archive")),
  hasPermission(permission("document", "share")),
  hasRole("admin"),
  hasPermission(permission("document", "delete")),
]);

test("DecisionCache.getOrCompute — hit", async ({ bench }) => {
  // One cache, built once — every iteration below looks up the *same* key,
  // structurally, so after the first call every one of these is a hit.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  const policy = hasPermission(read);
  runtime.runSync(evaluate(policy)); // warm the entry once, outside the timed loop

  await bench("repeated lookup, same subject/policy/resource", () => {
    runtime.runSync(evaluate(policy));
  }).run(options);
});

test("DecisionCache.getOrCompute — hit, realistic tree", async ({ bench }) => {
  // Same shape as the one-node `hit` bench above, against `realisticTree`
  // instead — same object reference every call, so this isolates tree size
  // from the "fresh object" cost the next bench measures separately (CO-04).
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  runtime.runSync(evaluate(realisticTree));

  await bench("repeated lookup, same subject/tree/resource", () => {
    runtime.runSync(evaluate(realisticTree));
  }).run(options);
});

test("DecisionCache.getOrCompute — hit, fresh-but-equal subject per lookup", async ({
  bench,
}) => {
  // The gap CO-04 named: `@qadi/http`'s `SubjectExtractor` rebuilds an
  // `AuthSubject` per request, so the normal shape in that deployment is a
  // NEW object, structurally equal to the previous one, on every lookup —
  // never the same reference twice. `getOrCompute`'s key is the whole
  // subject plus the whole policy (`DecisionCache.ts`), so a fresh subject
  // defeats the reference shortcut and pays the full structural hash+equals
  // walk every time, even though the two subjects are `Equal.equals`-equal.
  // effect rc.116 caches per-object hashes in a `WeakMap` and pairwise
  // equality results in an `equalityCache` (confirmed against the installed
  // build, `Hash.js`/`Equal.js`) — a recurring object is cheap after first
  // contact, but a genuinely fresh one on every call is not a "recurring
  // object" and cannot benefit from either cache. If a future `effect`
  // upgrade drops or narrows that memoization, this is the bench that would
  // show it, which is the point of measuring it rather than only asserting
  // it in a doc comment.
  // One runtime and one cache, reused across every iteration — only the
  // subject is rebuilt per call, via `Effect.provide` layered on top, so this
  // isolates "fresh subject" from "fresh cache"/"fresh runtime", which a
  // rebuilt-runtime-per-call version would conflate.
  const runtime = ManagedRuntime.make(Layer.mergeAll(EvaluationServicesNone, decisionCacheLayer()));
  const freshAlice = () => fromRoles({ id: "alice", roles: [editor] });
  runtime.runSync(evaluate(realisticTree).pipe(Effect.provide(currentSubjectLayer(freshAlice()))));

  await bench("distinct-but-equal subject object per call", () => {
    runtime.runSync(evaluate(realisticTree).pipe(Effect.provide(currentSubjectLayer(freshAlice()))));
  }).run(options);
});

test("DecisionCache.getOrCompute — miss", async ({ bench }) => {
  // One runtime, reused — only the cache's own HashMap grows per call, never
  // the layer. A distinct role name per policy makes each lookup structurally
  // new, so every call inserts rather than finds.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  let counter = 0;
  const nextPolicy = (): Policy => hasPermission(permission("document", `read-${counter++}`));

  await bench("distinct policy per call, cache grows across the run", () => {
    runtime.runSync(evaluate(nextPolicy()));
  }).run(options);
});

test("DecisionCache.getOrCompute — miss, capacity-bound", async ({ bench }) => {
  // The `miss` workload into a bounded cache: once `capacity` entries are
  // held, every insert evicts the oldest one, so each call pays for one
  // eviction as well as the walk and the insert.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer({ capacity: 64 })));
  let counter = 0;
  const nextPolicy = (): Policy => hasPermission(permission("document", `read-${counter++}`));

  await bench("distinct policy per call, each insert evicts the oldest", () => {
    runtime.runSync(evaluate(nextPolicy()));
  }).run(options);
});

/**
 * The question a lookup asks, in the five parts and the order `Question` holds them.
 *
 * What the cache keys on, so a workload whose question has no `canonicalKey` fails
 * here rather than being timed as a hit it is not.
 */
const assertKeyable = (
  label: string,
  subject: AuthSubject,
  policy: Policy,
  questionOptions?: QuestionOptions,
): void => {
  const question = questionOf(subject, policy, questionOptions);
  assert(
    Result.isSuccess(
      canonicalKey([question.policy, question.subject, question.resource, question.action, question.maxDepth]),
    ),
    `${label}: the question must have a canonicalKey`,
  );
};

test("DecisionCache.getOrCompute — hit, an eight-attribute subject", async ({ bench }) => {
  // The subject is the largest part of the question that `@qadi/http` builds per
  // request, and its attributes are whatever the identity provider put there:
  // here eight of them, a nested object and an array among them. Built once, so
  // this isolates the cost of a wide subject from the fresh-object cost above.
  const wide = fromRoles({
    id: "alice",
    roles: [editor],
    attributes: {
      tier: "gold",
      region: "eu-west",
      department: "engineering",
      level: 7,
      active: true,
      joined: "2024-03-01",
      profile: { team: "platform", site: "berlin", manager: { id: "bob", grade: 9 } },
      groups: ["staff", "oncall", "reviewers", "release"],
    },
  });
  const runtime = ManagedRuntime.make(
    Layer.mergeAll(EvaluationServicesNone, currentSubjectLayer(wide), decisionCacheLayer()),
  );
  const policy = hasPermission(read);
  assertKeyable("eight-attribute subject", wide, policy);
  assert(isAllowed(runtime.runSync(evaluate(policy))), "the eight-attribute subject must be allowed"); // also warms the entry

  await bench("repeated lookup, subject with nested object and array attributes", () => {
    runtime.runSync(evaluate(policy));
  }).run(options);
});

test("DecisionCache.getOrCompute — hit, an eight-field resource", async ({ bench }) => {
  // The resource is the other caller-supplied part of the question, and a record
  // read from a store is rarely one field wide. One object, passed every lookup.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  const policy = hasPermission(read);
  const resource = {
    id: "doc-17",
    ownerId: "alice",
    tenantId: "tenant-4",
    title: "Quarterly planning notes",
    status: "published",
    size: 20480,
    labels: ["planning", "q4", "internal"],
    storage: { bucket: "docs-eu", key: "2024/q4/doc-17", replicas: 3 },
  };
  assertKeyable("eight-field resource", alice, policy, { resource });
  assert(isAllowed(runtime.runSync(evaluate(policy, { resource }))), "the eight-field resource must be allowed"); // also warms the entry

  await bench("repeated lookup, same eight-field resource", () => {
    runtime.runSync(evaluate(policy, { resource }));
  }).run(options);
});

test("DecisionCache.getOrCompute — hit, a 64-row rules policy", async ({ bench }) => {
  // A long policy, held by one reference: its key is long and the lookup pays
  // for that length however the key is compared, with nothing about the policy
  // object itself changing between lookups. The last row is the one that permits.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  const policy = rules([
    ...Array.from({ length: 63 }, (_, row) => permitWhen(hasRole(`role-${row}`))),
    permitWhen(hasRole("editor")),
  ]);
  assertKeyable("64-row rules policy", alice, policy);
  assert(isAllowed(runtime.runSync(evaluate(policy))), "the 64-row policy must be allowed"); // also warms the entry

  await bench("repeated lookup, one 64-row policy reference", () => {
    runtime.runSync(evaluate(policy));
  }).run(options);
});

test("DecisionCache.getOrCompute — hit, fresh-but-equal policy per lookup", async ({ bench }) => {
  // A policy decoded from storage, or built inside a request handler, is a new
  // object on every lookup though equal to the last: nothing remembered about
  // the previous object helps, so this is the first lookup of each policy object.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  const freshTree = (): Policy =>
    anyOf([
      hasPermission(permission("document", "write")),
      hasRole("reviewer"),
      hasPermission(permission("document", "archive")),
      hasPermission(permission("document", "share")),
      hasRole("admin"),
      hasPermission(permission("document", "delete")),
      hasRole("auditor"),
      hasPermission(read),
    ]);
  assertKeyable("fresh-but-equal policy", alice, freshTree());
  assert(isAllowed(runtime.runSync(evaluate(freshTree()))), "the eight-leaf tree must be allowed"); // also warms the entry

  await bench("distinct-but-equal policy object per call", () => {
    runtime.runSync(evaluate(freshTree()));
  }).run(options);
});

test("DecisionCache.getOrCompute — hit among 1,024 colliding resource ids", async ({ bench }) => {
  // `Hash.string` is unseeded, and "aA" and "FF" hash alike, so every one of the
  // 1,024 ten-fold joins of the two does too, and so do the `{ id }` resources
  // holding them. A cache that compares keys structurally scans the colliding
  // entries on every lookup; this is one lookup among all of them. The ids are
  // asked once each at setup, so the timed loop only ever hits.
  const runtime = ManagedRuntime.make(Layer.mergeAll(services, decisionCacheLayer()));
  const policy = hasPermission(read);
  const ids = Array.from({ length: 1024 }, (_, n) =>
    Array.from({ length: 10 }, (_, bit) => ((n >> bit) & 1) === 0 ? "aA" : "FF").join(""),
  );
  const resources = ids.map((id) => ({ id }));
  assert(new Set(ids).size === 1024, "the 1,024 ids must be distinct");
  const [first] = resources;
  assert(first !== undefined, "there must be a first resource");
  assert(
    resources.every((resource) => Hash.hash(resource) === Hash.hash(first)),
    "the 1,024 resources must share one Hash.hash",
  );
  const asked = resources[512];
  assert(asked !== undefined, "there must be a 512th resource");
  assertKeyable("colliding resource ids", alice, policy, { resource: asked });
  for (const resource of resources) {
    assert(isAllowed(runtime.runSync(evaluate(policy, { resource }))), "each colliding resource must be allowed");
  }

  await bench("repeated lookup among colliding resource ids", () => {
    runtime.runSync(evaluate(policy, { resource: asked }));
  }).run(options);
});
