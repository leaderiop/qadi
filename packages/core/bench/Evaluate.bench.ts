/**
 * What a whole evaluation costs, so a dispatch measurement can be put in
 * proportion.
 *
 * `Dispatch.bench.ts` compares `switch` against `Match` for one dispatcher. On
 * its own that ratio decides nothing: if dispatch is a small fraction of an
 * evaluation, then even a large relative regression there is invisible to a
 * caller, and AGENTS.md §5a's exception is not worth the words it takes to
 * describe. This file supplies the denominator.
 *
 * The workloads below were chosen because each stresses a different part of the
 * evaluator rather than because they are realistic policies:
 *
 *   one node          the floor — how much of an evaluation is fixed overhead
 *   wide              `allOf` of 8, the shared-fold path
 *   deep              nesting 10 levels, the recursion path
 *   matcher-heavy     three refs, the only workload that reaches `resolveRef`
 *   field-heavy       `allOf` of 8 under `Intersection`, the only workload
 *                     that reaches `mergeFields`/`intersectFields` —
 *                     O(|a|·|b|) pairwise `compareFieldPaths`, on the same
 *                     per-node path §5a protects with a switch budget
 *   field-heavy Union the same eight arms in an `anyOf` under `Union`, the
 *                     only workload whose merge accumulates field sets
 *                     (ARCH-12 T4)
 *   obligation-heavy  `allOf` of 8 distinct `Obliged` children, the only
 *                     workload that folds `unionObligations`'s linear
 *                     `.some(Equal.equals(...))` scan over several obligations
 *                     per node instead of the usual zero or one (CCR-QD-119)
 *   per element       `filter`/`decideSubjects` over 500 items, where §5a's
 *                     "once per element on top of that" actually happens —
 *                     both sites AGENTS.md names have a row here
 *   resolver miss     the port path, and the only workload that emits a
 *                     `qadi.attribute` span
 *   anyOf First       `anyOf` of 8 whose last child allows — the anyOf fold's
 *                     longest `First` walk (ARCH-13 T1)
 *   anyOf Union       `anyOf` of 8 that all allow, under `Union` — the
 *                     exhaustive anyOf path, which never stops early
 *   rules First…      `FirstApplicable` over 8 rows, only the last applying
 *   rules DenyOv…     `DenyOverrides` over 8 applying permits — must ask every
 *                     row, because a later deny would win (INV-QD-017)
 *   rules PermitOv…   `PermitOverrides` over 8 applying denies — must ask every
 *                     row, the mirror image
 *   deep rules        10 levels alternating `rules([permitWhen(inner)])` with
 *                     `allOf`, the rules recursion path
 *   leaf-heavy        `allOf` of 8 leaves, matchers referencing the action and
 *                     the resource, against the control whose matchers
 *                     reference neither — the checks the `HasAttribute`,
 *                     `HasResourceAttribute` and `HasAction` arms make before
 *                     they read anything (ARCH-97, ADR-QD-163)
 *   scoped-heavy      `allOf` of 8 port leaves that ask a history, a
 *                     relationship or a signature port, once with the
 *                     resource's id present and once at `scope: "Any"` with no
 *                     resource — the read every scoped leaf takes before its
 *                     port is asked (ADR-QD-163, ADR-QD-203)
 *
 * The last six exist because `allOf` was the only combinator measured on its
 * own: `anyOf` appeared only inside `deep`, always `First` with two children,
 * and `rules` not at all, so a change to either of their folds was invisible
 * here (ARCH-13 C8).
 *
 * The layers are the deterministic ones, so nothing here measures I/O: no
 * attribute store, no relationship graph. That is deliberate — a benchmark whose
 * variance is dominated by a resolver would answer a different question, and the
 * resolvers are ports whose cost belongs to whoever implements them.
 *
 * **The resolver-miss workload is the exception, and it is deliberately
 * unrealistic.** Its resolver answers from a record synchronously, so the port
 * costs nothing at all — which makes the span and annotations that path emits
 * (CCR-QD-071) as large a fraction of the total as they can ever be. Against a
 * store that does any real work the fraction only shrinks, so this is an upper
 * bound rather than an estimate. Every other attribute workload here reads from
 * the *subject*, which asks no port and emits no span; without this one, nothing
 * would measure the port path at all.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";
import { assert, test } from "vitest";
import { AttributeResolver } from "../src/AttributeResolver.ts";
import { fromRoles } from "../src/AuthSubject.ts";
import { currentSubjectLayer } from "../src/CurrentSubject.ts";
import { EvaluationIdLive } from "../src/EvaluationId.ts";
import { isAllowed } from "../src/Decision.ts";
import { evaluate } from "../src/Evaluate.ts";
import { EvaluationServicesNone } from "../src/EvaluationServicesNone.ts";
import {
  action,
  eq,
  everyMatch,
  fieldMatch,
  gte,
  literal,
  neq,
  resource,
  size,
  someMatch,
  subject,
  subjectId,
} from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import {
  allOf,
  anyOf,
  denyWhen,
  hasActed,
  hasAction,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasSignature,
  labeled,
  not,
  obliged,
  permitWhen,
  rules,
} from "../src/Policy.ts";
import type { Policy } from "../src/Policy.ts";
import { toPredicate } from "../src/Predicate.ts";
import type { Predicate } from "../src/Predicate.ts";
import { fixturePortsLayer, portsLayer } from "../src/Ports.ts";
import { filter } from "../src/Qadi.ts";
import { decideSubjects } from "../src/SubjectSet.ts";
// `RelationshipResolver.ts` used to contain literal NUL bytes as a key
// separator, which made `grep` treat it as binary and find nothing in it — the
// finding that made gate 9 read files with `readFileSync` rather than shelling
// out (CCR-QD-034). The NUL bytes are gone (see check-api-surface.mjs's
// `exportsOf`), but the `readFileSync` choice there stands regardless.
import { role } from "../src/Role.ts";

const read = permission("document", "read");
const write = permission("document", "write");

const editor = role({ name: "editor", permissions: [read] });
const alice = fromRoles({
  id: "alice",
  roles: [editor],
  // Present, so the matchers resolve rather than short-circuiting on an absent
  // attribute — a denial that skips the work is not the path being measured.
  attributes: {
    department: "cardiology",
    clearance: { level: 3 },
    // Eight numbers, every one comparable, for the composite matcher workloads below.
    readings: [1, 2, 3, 4, 5, 6, 7, 8],
  },
});

const services = Layer.mergeAll(EvaluationServicesNone, currentSubjectLayer(alice));

/**
 * The same environment with an attribute resolver that actually answers.
 *
 * `alice` carries no `tier`, so `readAttribute` misses the subject and asks the
 * port — the path a subject hit never reaches.
 */
const resolving = Layer.mergeAll(
  portsLayer({
    AttributeResolver: Layer.succeed(AttributeResolver, {
      name: "record",
      resolve: (_subjectId, attribute: string) =>
        Effect.succeed(attribute === "tier" ? 5 : undefined),
    }),
  }),
  EvaluationIdLive,
  currentSubjectLayer(alice),
);

/**
 * Built once, outside the benchmarked function. `Effect.provide` constructs the
 * layer per execution, so provisioning inside the measured body would time layer
 * construction and call it evaluation — the same mistake the decision cache
 * tests had to assert against.
 */
const runtime = ManagedRuntime.make(services);
const resolvingRuntime = ManagedRuntime.make(resolving);

/**
 * The same environment with the three scoped ports answering from data, so a
 * scoped leaf asks a port that holds something rather than one at its
 * fail-closed default.
 *
 * `alice` owns and may read `doc-1`, has raised and viewed it and signed it
 * `approved`, and has not approved it. The last signature row names no resource:
 * it is the one an `Any`-scoped signature leaf finds.
 */
const scopedFixtures = Layer.mergeAll(
  fixturePortsLayer({
    RelationshipResolver: {
      answers: [
        { subjectId: "alice", relation: "owner", resourceId: "doc-1" },
        { subjectId: "alice", relation: "reader", resourceId: "doc-1" },
      ],
    },
    DecisionHistory: {
      answers: [
        { subjectId: "alice", event: "raised", resourceId: "doc-1" },
        { subjectId: "alice", event: "viewed", resourceId: "doc-1" },
      ],
    },
    SignatureHistory: {
      answers: [
        { subjectId: "alice", resourceId: "doc-1", meaning: "approved" },
        { subjectId: "alice", meaning: "approved" },
      ],
    },
  }),
  EvaluationIdLive,
  currentSubjectLayer(alice),
);
const scopedRuntime = ManagedRuntime.make(scopedFixtures);

/**
 * The environment `customHeavy` evaluates in: the custom-predicate port
 * answering from its fixture, which registers each of the eight names that
 * workload asks and answers true for every one, so each `HasCustom` leaf reads
 * the port and holds.
 */
const customRuntime = ManagedRuntime.make(
  Layer.mergeAll(
    fixturePortsLayer({
      CustomPredicate: {
        answers: {
          "is-on-call": true,
          "in-office-hours": true,
          "has-training": true,
          "is-not-suspended": true,
          "is-in-region": true,
          "has-device": true,
          "has-mfa": true,
          "is-employee": true,
        },
      },
    }),
    EvaluationIdLive,
    currentSubjectLayer(alice),
  ),
);

/**
 * The environment `translated` is compiled in: the attribute port answering
 * `tier` with 5 from its fixture, and the history port holding alice's rows, so
 * the translator's attribute read and its `Any`-scoped acted reads each ask a
 * port that holds the answer rather than one at its fail-closed default.
 */
const translateRuntime = ManagedRuntime.make(
  Layer.mergeAll(
    fixturePortsLayer({
      AttributeResolver: { answers: { tier: 5 } },
      DecisionHistory: {
        answers: [
          { subjectId: "alice", event: "raised", resourceId: "doc-1" },
          { subjectId: "alice", event: "viewed", resourceId: "doc-1" },
        ],
      },
    }),
    EvaluationIdLive,
    currentSubjectLayer(alice),
  ),
);

const run = (policy: Policy): void => {
  runtime.runSync(evaluate(policy));
};

// --- workloads -------------------------------------------------------------

const one = hasPermission(read);

const wide = allOf([
  hasPermission(read),
  hasPermission(read),
  hasPermission(read),
  hasPermission(read),
  hasPermission(read),
  hasPermission(read),
  hasPermission(read),
  hasPermission(read),
]);

/**
 * Alternates the combinators so no single arm is measured twice, parametrized
 * by depth so the scaling sweep below and the fixed `deep` workload above it
 * share one construction (CO-03).
 */
const buildDeep = (levels: number): Policy =>
  Array.from({ length: levels }).reduce<Policy>(
    (inner, _, index) =>
      index % 2 === 0 ? allOf([inner, hasPermission(read)]) : anyOf([inner, not(hasPermission(write))]),
    hasPermission(read),
  );

/** Ten levels — one fixed point on `buildDeep`'s curve. */
const deep: Policy = buildDeep(10);

/** An `allOf` of `arms` `hasPermission` children, parametrized for the same reason. */
const buildWide = (arms: number): Policy =>
  allOf(Array.from({ length: arms }, () => hasPermission(read)));

/**
 * The workload that actually reaches `resolveRef`, which is the dispatcher
 * `Dispatch.bench.ts` measures. Everything above is built from `hasPermission`,
 * which carries no matcher and so dispatches through `evaluateNode` only — a
 * denominator taken from those alone would be answering about the wrong path.
 *
 * `eq(subject(...))`, `neq(literal(...))` and `eq(subjectId())` each resolve a
 * ref per evaluation — three in total. `fieldMatch("level", gte(2))` nests a
 * second dispatch inside the first, but `gte` compares its literal `number`
 * directly and never calls `resolveRef`, so it does not add a fourth.
 */
const matchers = allOf([
  hasAttribute("department", eq(subject("department"))),
  hasAttribute("department", neq(literal("oncology"))),
  hasAttribute("clearance", fieldMatch("level", gte(2))),
  hasAttribute("department", eq(subjectId())),
]);

/**
 * The composite matchers over an 8-element array, each determined: no absent reference and no
 * incomparable element, so each measures the element loop and nothing that refuses.
 * `someMatch` reaches its holding element last, `everyMatch` visits all eight, and `size`
 * compares the length once.
 */
const someMatchLast = hasAttribute("readings", someMatch(gte(8)));
const everyMatchAll = hasAttribute("readings", everyMatch(gte(1)));
const sizeEight = hasAttribute("readings", size(eq(literal(8))));

/** Absent from the subject, so the port is asked. */
const missed = hasAttribute("tier", gte(3));

/**
 * Eight `hasPermission` arms, each restricted to a distinct, overlapping field
 * set, folded under `Intersection` — the only combination that reaches
 * `mergeFields`'s `Intersection` row and, through it, `intersectFields`'s
 * O(|a|·|b|) pairwise `compareFieldPaths` over eight arrays instead of the
 * single-array case `wide` above exercises with no field restriction at all.
 */
const fieldHeavy = allOf(
  Array.from({ length: 8 }, (_, index) =>
    hasPermission(read, { fields: [`id`, `field${index}`, `shared.a`, `shared.b`] }),
  ),
  { fieldStrategy: "Intersection" },
);

/**
 * The same eight field-restricted arms as `fieldHeavy`, folded by an `anyOf`
 * under `Union` — the only workload that reaches `mergeFields`'s single-pass `Union`
 * path with field sets to accumulate (`anyOfUnion` below carries no `fields`,
 * so its merge returns at the first unrestricted set). Added for ARCH-12
 * (ADR-QD-092), which moves that path into `FieldLattice.ts`'s law table.
 */
const fieldHeavyUnion = anyOf(
  Array.from({ length: 8 }, (_, index) =>
    hasPermission(read, { fields: [`id`, `field${index}`, `shared.a`, `shared.b`] }),
  ),
  { fieldStrategy: "Union" },
);

/**
 * Eight `Obliged` arms, each carrying a distinct obligation, folded under
 * `AllOf` — the only workload that gives `stepAllOf`'s
 * `unionObligations(fold.obligations, trace.obligations)` fold more than
 * zero or one obligation to scan against. `unionObligations` dedupes with a
 * linear `.some(Equal.equals(...))` scan per incoming obligation, so this is
 * O(n²) in the obligation count per node — the same cost profile `fieldHeavy`
 * above measures for `mergeFields`/`intersectFields`, previously unmeasured
 * here (CCR-QD-119).
 */
const obligationHeavy = allOf(
  Array.from({ length: 8 }, (_, index) =>
    obliged(obligation(`log-${index}`, { field: `value${index}` }), hasPermission(read)),
  ),
);

/**
 * Ten nested wrappers, cycling `labeled`/`not`/`obliged` — the only workload
 * whose nodes are *all* single-child wrappers. `deep` above is built from
 * `allOf`/`anyOf`/`not` only, so it under-samples the `Labeled`/`Obliged` arms
 * of `evaluateNode`, and those are the arms whose child call ARCH-02 T14
 * suspends; without this the change would be unmeasured where it lands.
 */
const wrapperHeavy: Policy = Array.from({ length: 10 }).reduce<Policy>(
  (inner, _, index) =>
    index % 3 === 0
      ? labeled(`level-${index}`, inner)
      : index % 3 === 1
        ? not(inner)
        : obliged(obligation(`duty-${index}`), inner),
  hasPermission(read),
);

/**
 * `anyOf` of 8 under `First`, whose first seven children deny (`alice` holds
 * `read`, not `write`) and whose last allows — the longest walk `First` can take
 * before it stops, so every step of the anyOf fold runs.
 */
const anyOfFirst = anyOf([
  ...Array.from({ length: 7 }, () => hasPermission(write)),
  hasPermission(read),
]);

/**
 * `anyOf` of 8 that all allow, under `Union` — the anyOf path that never stops
 * early, because every allowing child widens the field set.
 */
const anyOfUnion = anyOf(
  Array.from({ length: 8 }, () => hasPermission(read)),
  { fieldStrategy: "Union" },
);

/** `FirstApplicable` over 8 rows where only the last applies — the longest first-applicable walk. */
const rulesFirstApplicable = rules([
  ...Array.from({ length: 7 }, () => permitWhen(hasPermission(write))),
  permitWhen(hasPermission(read)),
]);

/**
 * `DenyOverrides` over 8 applying permits. No row can settle the table before
 * the last, because a later applying deny would override (INV-QD-017).
 */
const rulesDenyOverrides = rules(
  Array.from({ length: 8 }, () => permitWhen(hasPermission(read))),
  { combining: "DenyOverrides" },
);

/** `PermitOverrides` over 8 applying denies — the mirror image, which also asks every row. */
const rulesPermitOverrides = rules(
  Array.from({ length: 8 }, () => denyWhen(hasPermission(read))),
  { combining: "PermitOverrides" },
);

/**
 * Ten levels alternating a one-row `rules` table with an `allOf`, so the rules
 * dispatcher's recursion is measured the way `deep` measures `allOf`/`anyOf`'s.
 */
const deepRules: Policy = Array.from({ length: 10 }).reduce<Policy>(
  (inner, _, index) =>
    index % 2 === 0 ? rules([permitWhen(inner)]) : allOf([inner, hasPermission(read)]),
  hasPermission(read),
);

/**
 * What the leaf-needs checks cost where they run (ARCH-97, ADR-QD-163). Every
 * workload above is built from `hasPermission`, or from a `hasAttribute` whose
 * matcher references neither the action nor the resource, so none of them
 * stresses the checks `evaluateNode`'s `HasAttribute`, `HasResourceAttribute`
 * and `HasAction` arms make before they read anything.
 *
 * Eight leaves whose matchers reference the action (`neq(action())`) and the
 * resource (`eq(resource(...))`), beside the two own-input leaves
 * (`hasResourceAttribute`, `hasAction`), and every one holds so the whole fold
 * runs. The request supplies both inputs: the checks are on the hot path whether
 * or not they fire, and the failing path is not the one measured.
 */
const leafHeavy = allOf([
  hasAttribute("department", neq(action())),
  hasAttribute("department", eq(resource("department"))),
  hasResourceAttribute("owner", eq(subjectId())),
  hasResourceAttribute("department", neq(action())),
  hasResourceAttribute("department", eq(subject("department"))),
  hasAction("read"),
  hasAttribute("department", neq(action())),
  hasAttribute("department", eq(resource("department"))),
]);

/**
 * The same eight tags and the same request, with matchers that reference
 * neither input. The request supplies both inputs, so in neither workload does
 * the absence check ask a matcher what it references: the two take the same
 * path, and the delta they share is the table read with both inputs present.
 */
const leafHeavyPlain = allOf([
  hasAttribute("department", eq(subject("department"))),
  hasAttribute("clearance", fieldMatch("level", gte(2))),
  hasAttribute("department", neq(subjectId())),
  hasResourceAttribute("owner", eq(subjectId())),
  hasResourceAttribute("department", eq(subject("department"))),
  hasResourceAttribute("owner", eq(literal("alice"))),
  hasAction("read"),
  hasAttribute("department", neq(literal("oncology"))),
]);

/** The request the two `leafHeavy` workloads evaluate against. */
const leafRequest = {
  action: "read",
  resource: { id: "doc-1", department: "cardiology", owner: "alice" },
} as const;

/**
 * What the read every scoped leaf takes costs (ADR-QD-163, ADR-QD-203): the
 * history, relationship and signature leaves, whose port is asked only after the
 * leaf's own row says whether a resource id is needed. Every workload above is
 * built from leaves that ask no port, so none reaches it.
 *
 * Eight resource-scoped leaves over the three ports, and every one holds so the
 * whole fold runs; the request supplies the resource's id.
 */
const scopedHeavy = allOf([
  hasActed("raised"),
  hasActed("viewed"),
  hasNotActed("approved"),
  hasRelationship("owner"),
  hasRelationship("reader"),
  hasSignature("approved"),
  hasActed("raised"),
  hasRelationship("owner"),
]);

/** The request `scopedHeavy` evaluates against. */
const scopedRequest = { resource: { id: "doc-1" } } as const;

/**
 * Eight leaves at `scope: "Any"` over the two ports that take one, so no leaf
 * needs a resource id and the request supplies none: the other arm of the row the
 * read consults.
 */
const scopedHeavyAny = allOf([
  hasActed("raised", { scope: "Any" }),
  hasActed("viewed", { scope: "Any" }),
  hasNotActed("approved", { scope: "Any" }),
  hasSignature("approved", { scope: "Any" }),
  hasActed("raised", { scope: "Any" }),
  hasActed("viewed", { scope: "Any" }),
  hasNotActed("approved", { scope: "Any" }),
  hasSignature("approved", { scope: "Any" }),
]);

/**
 * What the custom read costs: eight `HasCustom` leaves over distinct names, each
 * asking the custom-predicate port, which holds for every one so the whole fold
 * runs. No workload above carries a `HasCustom` leaf, so none reaches that read.
 */
const customHeavy = allOf([
  hasCustom("is-on-call"),
  hasCustom("in-office-hours"),
  hasCustom("has-training"),
  hasCustom("is-not-suspended"),
  hasCustom("is-in-region"),
  hasCustom("has-device"),
  hasCustom("has-mfa"),
  hasCustom("is-employee"),
]);

/**
 * What the acted read costs through `evaluate` with both of its leaves' scopes:
 * eight history leaves, both polarities, three at `Resource` scope with the
 * request's resource id present and five at `scope: "Any"`, and every one holds
 * so the whole fold runs. The scoped-heavy workloads mix the history leaves with
 * relationship and signature leaves; this one asks the history port alone.
 */
const actedHeavy = allOf([
  hasActed("raised"),
  hasActed("viewed"),
  hasNotActed("approved"),
  hasActed("raised", { scope: "Any" }),
  hasActed("viewed", { scope: "Any" }),
  hasNotActed("approved", { scope: "Any" }),
  hasNotActed("rejected", { scope: "Any" }),
  hasNotActed("archived", { scope: "Any" }),
]);

/**
 * What the translator's two port reads cost: `toPredicate` over an attribute the
 * subject lacks, which the attribute port answers, and four `Any`-scoped acted
 * leaves, which the history port answers. Every one holds, so the translation
 * folds to the constant-true predicate and no read is pruned. No workload above
 * runs `toPredicate`, so neither read is measured anywhere else.
 */
const translated = allOf([
  hasAttribute("tier", gte(3)),
  hasActed("raised", { scope: "Any" }),
  hasActed("viewed", { scope: "Any" }),
  hasNotActed("approved", { scope: "Any" }),
  hasNotActed("rejected", { scope: "Any" }),
]);

/** What `translated` must compile to: the predicate that admits every row. */
const admitsEveryRow: Predicate = { _tag: "True" };

/**
 * What the attribute read costs when the subject carries the attribute: eight
 * `HasAttribute` leaves over `department` and `clearance`, which alice holds, so
 * every read is answered from the subject, no port is asked and no span is
 * opened. Every one holds so the whole fold runs.
 */
const attributeHit = allOf([
  hasAttribute("department", eq(literal("cardiology"))),
  hasAttribute("department", neq(literal("oncology"))),
  hasAttribute("department", eq(subject("department"))),
  hasAttribute("department", neq(subjectId())),
  hasAttribute("clearance", fieldMatch("level", gte(3))),
  hasAttribute("clearance", fieldMatch("level", gte(1))),
  hasAttribute("clearance", fieldMatch("level", eq(literal(3)))),
  hasAttribute("department", neq(literal("radiology"))),
]);

const items = Array.from({ length: 500 }, (_, index) => ({
  id: `doc-${index}`,
  ownerId: index % 2 === 0 ? "alice" : "bob",
}));

const subjects = Array.from({ length: 500 }, (_, index) =>
  fromRoles({ id: `subject-${index}`, roles: index % 2 === 0 ? [editor] : [] }),
);

const options = { time: 1000, warmupTime: 300 };

test("evaluate", async ({ bench }) => {
  // A workload that fails throws out of `runSync`; one that denies fails here, so
  // neither is ever timed as a fast path.
  assert(
    isAllowed(runtime.runSync(evaluate(leafHeavy, leafRequest))),
    "leaf-heavy (action and resource) must decide Allow",
  );
  assert(
    isAllowed(runtime.runSync(evaluate(leafHeavyPlain, leafRequest))),
    "leaf-heavy (neither) must decide Allow",
  );
  assert(
    isAllowed(scopedRuntime.runSync(evaluate(scopedHeavy, scopedRequest))),
    "scoped-heavy (resource-scoped) must decide Allow",
  );
  assert(
    isAllowed(scopedRuntime.runSync(evaluate(scopedHeavyAny))),
    "scoped-heavy (Any-scoped) must decide Allow",
  );
  assert(isAllowed(customRuntime.runSync(evaluate(customHeavy))), "custom-heavy must decide Allow");
  assert(
    isAllowed(scopedRuntime.runSync(evaluate(actedHeavy, scopedRequest))),
    "acted-heavy must decide Allow",
  );
  assert.deepStrictEqual(
    translateRuntime.runSync(toPredicate(translated)),
    admitsEveryRow,
    "translate must compile to the predicate that admits every row",
  );
  assert(isAllowed(runtime.runSync(evaluate(attributeHit))), "attribute-hit must decide Allow");
  assert(isAllowed(runtime.runSync(evaluate(someMatchLast))), "someMatch (last holds) must decide Allow");
  assert(isAllowed(runtime.runSync(evaluate(everyMatchAll))), "everyMatch (every holds) must decide Allow");
  assert(isAllowed(runtime.runSync(evaluate(sizeEight))), "size (8 elements) must decide Allow");
  await bench.compare(
    bench("one node", () => run(one)),
    bench("wide — allOf of 8", () => run(wide)),
    bench("deep — 10 levels", () => run(deep)),
    bench("wrapper-heavy — 10 nested labeled/not/obliged", () => run(wrapperHeavy)),
    bench("matcher-heavy — 3 refs", () => run(matchers)),
    bench("field-heavy — allOf of 8 under Intersection", () => run(fieldHeavy)),
    bench("field-heavy — anyOf of 8 under Union", () => run(fieldHeavyUnion)),
    bench("obligation-heavy — allOf of 8 distinct obligations", () => run(obligationHeavy)),
    bench("resolver miss — one port call", () => {
      resolvingRuntime.runSync(evaluate(missed));
    }),
    bench("anyOf First — 8, last allows", () => run(anyOfFirst)),
    bench("anyOf Union — 8", () => run(anyOfUnion)),
    bench("rules FirstApplicable — 8, last applies", () => run(rulesFirstApplicable)),
    bench("rules DenyOverrides — 8 permits", () => run(rulesDenyOverrides)),
    bench("rules PermitOverrides — 8 denies", () => run(rulesPermitOverrides)),
    bench("deep rules — 10 nested", () => run(deepRules)),
    bench("leaf-heavy — allOf of 8, matchers reference action and resource", () => {
      runtime.runSync(evaluate(leafHeavy, leafRequest));
    }),
    bench("leaf-heavy — allOf of 8, matchers reference neither", () => {
      runtime.runSync(evaluate(leafHeavyPlain, leafRequest));
    }),
    bench("scoped-heavy — allOf of 8 resource-scoped port leaves, id present", () => {
      scopedRuntime.runSync(evaluate(scopedHeavy, scopedRequest));
    }),
    bench("scoped-heavy — allOf of 8 Any-scoped port leaves", () => {
      scopedRuntime.runSync(evaluate(scopedHeavyAny));
    }),
    bench("custom-heavy — allOf of 8 HasCustom leaves", () => {
      customRuntime.runSync(evaluate(customHeavy));
    }),
    bench("acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any", () => {
      scopedRuntime.runSync(evaluate(actedHeavy, scopedRequest));
    }),
    bench("translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves", () => {
      translateRuntime.runSync(toPredicate(translated));
    }),
    bench("attribute-hit — allOf of 8 HasAttribute leaves the subject carries", () => {
      runtime.runSync(evaluate(attributeHit));
    }),
    bench("someMatch — 8 elements, the last holds", () => run(someMatchLast)),
    bench("everyMatch — 8 elements, every one holds", () => run(everyMatchAll)),
    bench("size — an 8-element array", () => run(sizeEight)),
    options,
  );
});

test("filter — 500 items", async ({ bench }) => {
  await bench("hasPermission", () => {
    runtime.runSync(filter(one, items));
  }).run(options);
});

test("decideSubjects — 500 subjects", async ({ bench }) => {
  await bench("hasPermission", () => {
    runtime.runSync(decideSubjects(one, subjects));
  }).run(options);
});

/**
 * **CO-03: a scaling curve, not one fixed point.** Every workload above is
 * exactly one shape — `deep` is exactly 10 levels, `wide` is exactly 8 arms —
 * so none of them says how cost grows with policy depth or width past that
 * single measured point. The expected shape is O(nodes visited) per
 * evaluation; these two sweeps make that a checked claim instead of an
 * assumption; a future change that made either scale worse than linear moves
 * a number here instead of going unnoticed.
 */
test("evaluate — depth scaling", async ({ bench }) => {
  await bench.compare(
    bench("depth 5", () => run(buildDeep(5))),
    bench("depth 10", () => run(buildDeep(10))),
    bench("depth 20", () => run(buildDeep(20))),
    bench("depth 40", () => run(buildDeep(40))),
    options,
  );
});

test("evaluate — width scaling", async ({ bench }) => {
  await bench.compare(
    bench("width 4", () => run(buildWide(4))),
    bench("width 8", () => run(buildWide(8))),
    bench("width 16", () => run(buildWide(16))),
    bench("width 32", () => run(buildWide(32))),
    options,
  );
});

/**
 * **SM-02: the concurrent path this library ships, actually measured.**
 * Every workload above runs at `EvaluateOptions`'s sequential default; ADR-QD-026
 * advertises a round-trip win under concurrency and nothing here checked it.
 * `wide`'s `allOf` fans its 8 children out, and `filter`'s 500 items fan out
 * across the array — the two "an item's fate does not depend on which
 * finished first" sites AGENTS.md §5a and this file's own top comment both
 * name. `decideSubjects` is deliberately excluded: its cross-subject fan-out
 * is sequential unconditionally (`SubjectSet.ts`'s own doc comment), so
 * `options.concurrency` cannot change what is measured there.
 */
test("evaluate — wide, concurrency", async ({ bench }) => {
  await bench.compare(
    bench("sequential (default)", () => run(wide)),
    bench("concurrency: unbounded", () => {
      runtime.runSync(evaluate(wide, { concurrency: "unbounded" }));
    }),
    options,
  );
});

/**
 * The same comparison for the other two combinators, so each of the three
 * concurrent branches — which ADR-QD-026 requires to fold in declaration order
 * — is measured, not only `allOf`'s (ARCH-13 T1).
 */
test("evaluate — anyOf Union 8, concurrency", async ({ bench }) => {
  await bench.compare(
    bench("sequential (default)", () => run(anyOfUnion)),
    bench("concurrency: unbounded", () => {
      runtime.runSync(evaluate(anyOfUnion, { concurrency: "unbounded" }));
    }),
    options,
  );
});

test("evaluate — rules DenyOverrides 8, concurrency", async ({ bench }) => {
  await bench.compare(
    bench("sequential (default)", () => run(rulesDenyOverrides)),
    bench("concurrency: unbounded", () => {
      runtime.runSync(evaluate(rulesDenyOverrides, { concurrency: "unbounded" }));
    }),
    options,
  );
});

test("filter — 500 items, concurrency", async ({ bench }) => {
  await bench.compare(
    bench("sequential (default)", () => {
      runtime.runSync(filter(one, items));
    }),
    bench("concurrency: unbounded", () => {
      runtime.runSync(filter(one, items, { concurrency: "unbounded" }));
    }),
    options,
  );
});
