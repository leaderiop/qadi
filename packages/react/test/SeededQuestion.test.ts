import {
  AttributeResolver,
  EvaluationIdLive,
  EvaluationServicesNone,
  eq,
  hasAttribute,
  hasRole,
  hydrationRechecksTotal,
  isAllowed,
  literal,
  makeSubject,
  makeSubjectId,
} from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { afterEach } from "vitest";
import type { HydrationMismatch } from "../src/DeveloperSignals.ts";
import { SeededAllow, SeededDeny, permits } from "../src/SeededDecision.ts";
import { makeSeededQuestion, makeSubjectDecisions } from "../src/SeededQuestion.ts";
import { makeSubjectAtom } from "../src/SubjectAtom.ts";
import { settle } from "./support/settle.ts";

const subjectId = makeSubjectId("u1");
const policy = hasRole("admin");
const allow = new SeededAllow({
  evaluationId: "e1",
  subjectId,
  durationMillis: 0,
  obligations: [],
  disclosure: { _tag: "Withheld" },
});

/** A real atom runtime and a real subject atom: the way an atom set builds every question. */
const runtime = Atom.runtime(EvaluationServicesNone);
const admin = makeSubject({ id: "u1", roles: ["admin"] });
const visitor = makeSubject({ id: "u1" });

const registries: Array<AtomRegistry.AtomRegistry> = [];
const makeRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => {
  const registry = AtomRegistry.make(options);
  registries.push(registry);
  return registry;
};
afterEach(() => {
  for (const registry of registries.splice(0)) registry.dispose();
});

const questionOf = (input?: {
  readonly report?: (m: HydrationMismatch) => void;
  readonly live?: () => () => void;
}) => {
  const { atom: subject, heldIn } = makeSubjectAtom();
  const q = makeSeededQuestion({
    policy,
    resource: undefined,
    runtime,
    subject,
    heldIn,
    report: input?.report,
    live: input?.live ?? (() => () => {}),
  });
  return { q, subject };
};

const decisionIn = (registry: AtomRegistry.AtomRegistry, q: ReturnType<typeof questionOf>["q"]) => {
  const result = registry.get(q.read);
  return AsyncResult.isSuccess(result) ? result.value : undefined;
};

describe("makeSeededQuestion, through a real atom runtime", () => {
  it("counts the question live before its computation reads the subject, once per computation", () => {
    const order: Array<string> = [];
    const registry = makeRegistry();
    const { q, subject } = questionOf({
      live: () => {
        order.push(registry.getNodes().has(subject) ? "live after subject" : "live");
        return () => order.push("release");
      },
    });
    registry.mount(q.read);
    assert.deepStrictEqual(order, ["live"]);
    registry.set(subject, visitor);
    registry.get(q.read);
    // A subject change rebuilds the reader twice, once through its computation and once through its own
    // subscribed subject read, each a release then a live.
    assert.deepStrictEqual(order, ["live", "release", "live after subject", "release", "live after subject"]);
  });

  it("announces a disagreement once per registry, not once per question", () => {
    const reports: Array<HydrationMismatch> = [];
    const { q, subject } = questionOf({ report: (m) => reports.push(m) });
    const first = makeRegistry({ initialValues: [q.seed.hold(allow), [subject, visitor]] });
    const second = makeRegistry({ initialValues: [q.seed.hold(allow), [subject, visitor]] });
    first.mount(q.read);
    second.mount(q.read);
    first.get(q.read);
    first.get(q.read);

    assert.strictEqual(reports.length, 2);
    assert.strictEqual(reports[0]?.seeded, allow);
    assert.isFalse(reports[0] === undefined || isAllowed(reports[0].decided));
  });

  it("reads the seed while the subject is unknown, and drops it once the client answers", () => {
    const { q, subject } = questionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(allow)] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), allow);

    registry.set(subject, visitor);
    const after = decisionIn(registry, q);
    assert.isDefined(after);
    assert.isFalse(after === undefined ? true : permits(after));
  });

  it("carries the seed's evaluation id into the client's own evaluation (BEH-QD-186)", () => {
    const { q, subject } = questionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(allow), [subject, admin]] });
    registry.mount(q.read);
    const decided = decisionIn(registry, q);
    assert.strictEqual(decided?.evaluationId, "e1");
    assert.isTrue(decided === undefined ? false : permits(decided));
  });

  it("a seed given after the first read does not re-run the computation", () => {
    let lives = 0;
    const { q, subject } = questionOf({
      live: () => {
        lives += 1;
        return () => {};
      },
    });
    const registry = makeRegistry({ initialValues: [[subject, admin]] });
    registry.mount(q.read);
    const first = decisionIn(registry, q);
    const [grantAtom, grant] = q.seed.hold(allow);
    // The grant arrives in a registry that has already answered: a late seed.
    if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
    registry.set(grantAtom, grant);
    assert.strictEqual(decisionIn(registry, q), first);
    assert.strictEqual(lives, 1);
  });

  it("an unhydrated question leaves no grant node, after a computation has run", () => {
    const { q, subject } = questionOf();
    const [grantAtom] = q.seed.hold(allow);
    const registry = makeRegistry({ initialValues: [[subject, admin]] });
    registry.mount(q.read);
    assert.isDefined(decisionIn(registry, q));
    assert.isFalse(registry.getNodes().has(grantAtom));
  });
});

describe("a seed slot gives each registry its own grant", () => {
  it("returns one grant atom for a question and a distinct grant per call", () => {
    const { q } = questionOf();
    const [atomA, grantA] = q.seed.hold(allow);
    const [atomB, grantB] = q.seed.hold(allow);
    assert.strictEqual(atomA, atomB);
    assert.notStrictEqual(grantA, grantB);
  });

  it("reads the decision of the grant a registry was given", () => {
    const { q } = questionOf();
    const other = new SeededDeny({
      evaluationId: "e3",
      subjectId,
      durationMillis: 0,
      disclosure: { _tag: "Withheld" },
    });
    const first = makeRegistry({ initialValues: [q.seed.hold(allow)] });
    const second = makeRegistry({ initialValues: [q.seed.hold(other)] });
    assert.strictEqual(decisionIn(first, q), allow);
    assert.strictEqual(decisionIn(second, q), other);
  });

  it("reads none in a registry given no grant, and creates no node for it", () => {
    const { q } = questionOf();
    const [grantAtom] = q.seed.hold(allow);
    const unseeded = makeRegistry();
    assert.isUndefined(decisionIn(unseeded, q));
    assert.isFalse(unseeded.getNodes().has(grantAtom));
  });
});

/**
 * A policy whose answer waits on a resolver that never answers: a check that stays pending, so the
 * seed is what a question reads until the registry's subject says otherwise.
 */
const goodStanding = hasAttribute("standing", eq(literal("good")));
const neverAnswering = Atom.runtime(
  Layer.merge(
    Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve: () => Effect.never })),
    EvaluationIdLive,
  ),
);
const x = makeSubject({ id: "x" });
const y = makeSubject({ id: "y" });
const seedForX = new SeededAllow({
  evaluationId: "ex",
  subjectId: makeSubjectId("x"),
  durationMillis: 0,
  obligations: [],
  disclosure: { _tag: "Withheld" },
});

const pendingQuestionOf = () => {
  const { atom: subject, heldIn } = makeSubjectAtom();
  const q = makeSeededQuestion({
    policy: goodStanding,
    resource: undefined,
    runtime: neverAnswering,
    subject,
    heldIn,
    report: undefined,
    live: () => () => {},
  });
  return { q, subject };
};

describe("a seed is spent when its registry's subject is another, or leaves (ADR-QD-217)", () => {
  it("a seed for one subject is not read once the subject becomes another while its check is pending", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.set(subject, y);
    assert.isUndefined(decisionIn(registry, q));
  });

  it.live("a seed is not read once its subject leaves, and not after a real turn either", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      registry.set(subject, undefined);
      assert.isUndefined(decisionIn(registry, q));
      // A real turn, not `TestClock`: the registry's idle removal is a real macrotask no test clock controls.
      yield* Effect.sleep("30 millis");
      assert.isUndefined(decisionIn(registry, q));
    }),
  );

  it("a seed spent by another subject does not come back when its own subject returns", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.set(subject, y);
    assert.isUndefined(decisionIn(registry, q));
    registry.set(subject, x);
    assert.isUndefined(decisionIn(registry, q));
  });

  it("a registry whose subject is another from the start never reads the seed", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, y]] });
    registry.mount(q.read);
    assert.isUndefined(decisionIn(registry, q));
  });

  it("a seed is not read once a subject unknown at first arrives as another", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX)] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.set(subject, y);
    assert.isUndefined(decisionIn(registry, q));
  });

  it("an answer for another subject is neither reported as a mismatch nor counted as a re-check", () => {
    const reports: Array<HydrationMismatch> = [];
    const { q, subject } = questionOf({ report: (m) => reports.push(m) });
    const registry = makeRegistry({ initialValues: [q.seed.hold(allow)] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), allow);

    const rechecks = () => Effect.runSync(Metric.value(hydrationRechecksTotal)).count;
    const before = rechecks();
    registry.set(subject, makeSubject({ id: "u2" }));
    decisionIn(registry, q);

    assert.strictEqual(rechecks(), before);
    assert.deepStrictEqual(reports, []);
    assert.notStrictEqual(decisionIn(registry, q), allow);
  });
});

describe("a seed still covers its own subject's first frames (ADR-QD-217)", () => {
  it("a subject unknown at first and then the seed's own keeps the seed while its check is pending", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX)] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.set(subject, x);
    assert.strictEqual(decisionIn(registry, q), seedForX);
  });

  it("a fresh subject object with the seed's id keeps the seed", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.set(subject, makeSubject({ id: "x" }));
    assert.strictEqual(decisionIn(registry, q), seedForX);
  });

  it.live("a fresh subject object with the seed's id, written while nothing reads the question, keeps the seed", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      const unmount = registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      unmount();
      yield* Effect.sleep("30 millis");
      registry.set(subject, makeSubject({ id: "x" }));
      registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);
    }),
  );

  it.live("a subject unknown at first and then the seed's own, written while nothing reads the question, keeps the seed", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX)] });
      const unmount = registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      unmount();
      yield* Effect.sleep("30 millis");
      registry.set(subject, x);
      registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);
    }),
  );
});

describe("a seed's standing is kept per registry (ADR-QD-217)", () => {
  it("another subject in one registry leaves another registry's seed in place", () => {
    const { q, subject } = pendingQuestionOf();
    const first = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
    const second = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
    first.mount(q.read);
    second.mount(q.read);

    first.set(subject, y);
    assert.isUndefined(decisionIn(first, q));
    assert.strictEqual(decisionIn(second, q), seedForX);
  });
});

describe("a seed is spent by every subject its registry has held, whether or not its question was read at the time (ADR-QD-217)", () => {
  // The registry removes a reader one macrotask after its last holder leaves, a real turn no test clock controls.
  const unobserved = (unmount: () => void) =>
    Effect.gen(function* () {
      unmount();
      yield* Effect.sleep("30 millis");
    });

  it.live("a subject change made and undone while nothing reads the question spends the seed", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      const unmount = registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      yield* unobserved(unmount);
      registry.set(subject, y);
      registry.set(subject, x);
      registry.mount(q.read);
      assert.isUndefined(decisionIn(registry, q));
    }),
  );

  it.live("a subject change seen only by the next read spends the seed for good", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      const unmount = registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      yield* unobserved(unmount);
      registry.set(subject, y);
      registry.mount(q.read);
      assert.isUndefined(decisionIn(registry, q));
      registry.set(subject, x);
      assert.isUndefined(decisionIn(registry, q));
    }),
  );

  it.live("a sign-out and a return made while nothing reads the question spend the seed", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      const unmount = registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      yield* unobserved(unmount);
      registry.set(subject, undefined);
      registry.set(subject, x);
      registry.mount(q.read);
      assert.isUndefined(decisionIn(registry, q));
    }),
  );

  it.live("a change made while nothing reads the question still spends the seed after a recycle", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const [grantAtom, grant] = q.seed.hold(seedForX);
      if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
      const registry = makeRegistry({ initialValues: [[grantAtom, grant], [subject, x]] });
      const unmount = registry.mount(q.read);
      assert.strictEqual(decisionIn(registry, q), seedForX);

      yield* unobserved(unmount);
      registry.set(subject, y);
      registry.reset();
      registry.set(grantAtom, grant);
      registry.set(subject, x);
      registry.mount(q.read);
      assert.isUndefined(decisionIn(registry, q));
    }),
  );

  it("a host refresh of the subject keeps the subject, and the seed still covers it", () => {
    const { q, subject } = pendingQuestionOf();
    const registry = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.refresh(subject);
    assert.strictEqual(registry.get(subject), x);
    assert.strictEqual(decisionIn(registry, q), seedForX);
  });

  it("a subject read as another before a recycle spends the seed given again after it", () => {
    const { q, subject } = pendingQuestionOf();
    const [grantAtom, grant] = q.seed.hold(seedForX);
    if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
    const registry = makeRegistry({ initialValues: [[grantAtom, grant], [subject, y]] });
    // A host read: the question itself is never read while the subject is another.
    assert.strictEqual(registry.get(subject), y);

    registry.reset();
    registry.set(grantAtom, grant);
    registry.set(subject, x);
    registry.mount(q.read);
    assert.isUndefined(decisionIn(registry, q));
  });

  it.live("a change made while nothing reads the question in one registry leaves another registry's seed in place", () =>
    Effect.gen(function* () {
      const { q, subject } = pendingQuestionOf();
      const first = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      const second = makeRegistry({ initialValues: [q.seed.hold(seedForX), [subject, x]] });
      const unmount = first.mount(q.read);
      second.mount(q.read);
      assert.strictEqual(decisionIn(first, q), seedForX);
      assert.strictEqual(decisionIn(second, q), seedForX);

      yield* unobserved(unmount);
      first.set(subject, y);
      first.set(subject, x);
      first.mount(q.read);
      assert.isUndefined(decisionIn(first, q));
      assert.strictEqual(decisionIn(second, q), seedForX);
    }),
  );

  it("the seed's own subject written again after a reset keeps the seed given again after it", () => {
    const { q, subject } = pendingQuestionOf();
    const [grantAtom, grant] = q.seed.hold(seedForX);
    if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
    const registry = makeRegistry({ initialValues: [[grantAtom, grant]] });
    registry.set(subject, x);

    registry.reset();
    registry.set(grantAtom, grant);
    registry.set(subject, x);
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);
  });

  it("a sign-out written after a reset spends the seed given again after it", () => {
    const { q, subject } = pendingQuestionOf();
    const [grantAtom, grant] = q.seed.hold(seedForX);
    if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
    const registry = makeRegistry({ initialValues: [[grantAtom, grant]] });
    registry.set(subject, x);

    registry.reset();
    registry.set(grantAtom, grant);
    registry.set(subject, undefined);
    registry.set(subject, x);
    registry.mount(q.read);
    assert.isUndefined(decisionIn(registry, q));
  });
});

describe("a spent seed stays spent through a recycle (ADR-QD-217)", () => {
  it("a registry reset and given its grant again still does not read the seed", () => {
    const { q, subject } = pendingQuestionOf();
    const [grantAtom, grant] = q.seed.hold(seedForX);
    if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
    const registry = makeRegistry({ initialValues: [[grantAtom, grant], [subject, x]] });
    registry.mount(q.read);
    assert.strictEqual(decisionIn(registry, q), seedForX);

    registry.set(subject, y);
    assert.isUndefined(decisionIn(registry, q));

    registry.reset();
    registry.set(grantAtom, grant);
    registry.set(subject, x);
    registry.mount(q.read);
    assert.isUndefined(decisionIn(registry, q));
  });
});

// The identity row fails against a family keyed by reference (React's retry would open a
// new atom and never settle); the `undefined` row fails if the no-subject rule were dropped.
describe("makeSubjectDecisions, the decision of a question for a named subject (ADR-QD-218)", () => {
  const decisionOf = (
    registry: AtomRegistry.AtomRegistry,
    atom: ReturnType<ReturnType<typeof makeSubjectDecisions>>,
  ) => {
    const result = registry.get(atom);
    return AsyncResult.isSuccess(result) ? result.value : undefined;
  };

  it("opens one atom for an equal question and subject, built separately", () => {
    const open = makeSubjectDecisions(runtime);
    const first = open({ policy: hasRole("admin") }, makeSubject({ id: "u1", roles: ["admin"] }));
    const second = open({ policy: hasRole("admin") }, makeSubject({ id: "u1", roles: ["admin"] }));
    assert.strictEqual(first, second);
    assert.notStrictEqual(first, open({ policy: hasRole("admin") }, visitor));
  });

  it("settles to the allow or the deny of the subject it was asked for", () => {
    const open = makeSubjectDecisions(runtime);
    const registry = makeRegistry();
    const asAdmin = open({ policy }, admin);
    const asVisitor = open({ policy }, visitor);
    registry.mount(asAdmin);
    registry.mount(asVisitor);
    const allowed = decisionOf(registry, asAdmin);
    const denied = decisionOf(registry, asVisitor);
    assert.isTrue(allowed !== undefined && permits(allowed));
    assert.isTrue(denied !== undefined && !permits(denied));
  });

  it("opens one atom for every question with no subject, so a sign-out retains nothing per question", () => {
    const open = makeSubjectDecisions(runtime);
    const first = open({ policy: hasRole("admin") }, undefined);
    const second = open({ policy: hasRole("editor"), resource: { id: "r1" } }, undefined);
    assert.strictEqual(first, second);
    assert.notStrictEqual(first, open({ policy: hasRole("admin") }, visitor));
  });

  it("stays initial for no subject, after the registry has had real turns", async () => {
    const open = makeSubjectDecisions(runtime);
    const registry = makeRegistry();
    const nobody = open({ policy }, undefined);
    registry.mount(nobody);
    await settle();
    assert.isTrue(AsyncResult.isInitial(registry.get(nobody)));
  });
});
