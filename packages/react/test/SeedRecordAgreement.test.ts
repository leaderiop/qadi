/**
 * Whether the registry's record of the subjects it has held alone decides every seed the
 * per-question standing decides.
 *
 * A seed is read only by its own subject, and two pieces of state keep that: the registry's
 * record of the subjects it has held (`SubjectAtom.ts`, folded by `holdSubject`) and each
 * question's own standing in a registry (`SeededQuestion.ts`). The two look redundant on
 * paper, and a reading is not evidence.
 *
 * This file was written on the unchanged source, before any change to it. Part (a)
 * characterises: one scenario per row, each read a literal output and a literal count of
 * re-checks announced. Part (b) compares the source with one rule fixed in advance and written
 * out below, `admitModel`, replayed over every observation that followed a build of the reading
 * atom. Every expectation is a literal, written from the first run and never computed from the
 * code under test. A row that reads otherwise later is a behaviour change, not a stale literal.
 *
 * An observation is one read of the question's atom by this file; the model is stepped once
 * per such observation, not once per build of the atom (a subject change rebuilds it twice). A
 * read after which the reading atom was not rebuilt answers from the previous build, so the
 * base took no step and nothing is replayed. A disagreement is sound and an agreement holds
 * over these scenarios only.
 */
import {
  AttributeResolver,
  EvaluationIdLive,
  EvaluationServicesNone,
  eq,
  hasAttribute,
  hasRole,
  hydrationRechecksTotal,
  literal,
  makeSubject,
  makeSubjectId,
} from "@qadi/core";
import type { SubjectId } from "@qadi/core";
import { assert, describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { afterEach } from "vitest";
import type { HydrationMismatch } from "../src/HydrationEvent.ts";
import { holdSubject, spendsSeed } from "../src/SeedStanding.ts";
import type { SeedObservation, SubjectsHeld } from "../src/SeedStanding.ts";
import { SeededAllow, isSeeded } from "../src/SeededDecision.ts";
import { makeSeededQuestion } from "../src/SeededQuestion.ts";
import type { SeededQuestion } from "../src/SeededQuestion.ts";
import { makeSubjectAtom } from "../src/SubjectAtom.ts";
import type { SubjectAtom } from "../src/SubjectAtom.ts";

// ---------------------------------------------------------------------------------------------
// The reference model: the one rule the records are compared with, fixed before the first run.
// ---------------------------------------------------------------------------------------------

type Standing = "Open" | "Spent";

/**
 * The rule under test: the registry's record, with the current subject folded into it, decides
 * whose seed it is; the only per-question fact kept is whether the question is spent.
 */
const admitModel = (
  held: SubjectsHeld,
  standing: Standing,
  observation: SeedObservation,
): { readonly next: Standing; readonly announce: boolean } => {
  const { subjectId, seededFor, answered } = observation;
  if (standing === "Spent") return { next: "Spent", announce: false };
  if (seededFor === undefined) return { next: answered ? "Spent" : "Open", announce: false };
  if (spendsSeed(holdSubject(held, undefined, subjectId), seededFor)) {
    return { next: "Spent", announce: false };
  }
  if (answered) return { next: "Spent", announce: true };
  return { next: "Open", announce: false };
};

// ---------------------------------------------------------------------------------------------
// The harness: the atom graph as an atom set builds it, a real registry per scenario.
// ---------------------------------------------------------------------------------------------

/** A policy whose answer waits on a resolver that never answers, so the seed is what a question reads. */
const goodStanding = hasAttribute("standing", eq(literal("good")));
const neverAnswering = Atom.runtime(
  Layer.merge(
    Layer.merge(EvaluationServicesNone, Layer.succeed(AttributeResolver, { resolve: () => Effect.never })),
    EvaluationIdLive,
  ),
);
const answering = Atom.runtime(EvaluationServicesNone);

const x = makeSubject({ id: "x" });
const y = makeSubject({ id: "y" });
const u2 = makeSubject({ id: "u2" });
const X = makeSubjectId("x");
const Y = makeSubjectId("y");
const U1 = makeSubjectId("u1");

const seedOf = (evaluationId: string, subjectId: SubjectId) =>
  new SeededAllow({
    evaluationId,
    subjectId,
    durationMillis: 0,
    obligations: [],
    disclosure: { _tag: "Withheld" },
  });
const seedForX = seedOf("ex", X);
const secondSeedForX = seedOf("ex2", X);
const seedForY = seedOf("ey", Y);
const seedForU1 = seedOf("e1", U1);

const registries: Array<AtomRegistry.AtomRegistry> = [];
const makeRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => {
  const registry = AtomRegistry.make(options);
  registries.push(registry);
  return registry;
};
const disposeAll = () => {
  for (const registry of registries.splice(0)) registry.dispose();
};
afterEach(disposeAll);

/** A question that also counts the builds of its reading atom: the question book's `live` runs once per build. */
interface CountedQuestion extends SeededQuestion {
  readonly builds: () => number;
}

const questionIn = (
  runtime: typeof neverAnswering,
  set: SubjectAtom,
  report?: (m: HydrationMismatch) => void,
): CountedQuestion => {
  const counter = { builds: 0 };
  const question = makeSeededQuestion({
    policy: runtime === neverAnswering ? goodStanding : hasRole("admin"),
    resource: undefined,
    runtime,
    subject: set.atom,
    heldIn: set.heldIn,
    report,
    live: () => {
      counter.builds += 1;
      return () => {};
    },
  });
  return { ...question, builds: () => counter.builds };
};

/** A question that never answers, with its own atom set. */
const pending = () => {
  const set = makeSubjectAtom();
  return { set, question: questionIn(neverAnswering, set) };
};

/** A question the client answers synchronously, with its own atom set. */
const answered = (report?: (m: HydrationMismatch) => void) => {
  const set = makeSubjectAtom();
  return { set, question: questionIn(answering, set, report) };
};

/** A host's re-grant after a reset: the grant atom is written, as the provider's recycle does. */
const give = (
  registry: AtomRegistry.AtomRegistry,
  question: SeededQuestion,
  seed: SeededAllow,
): void => {
  const [grantAtom, grant] = question.seed.hold(seed);
  if (!Atom.isWritable(grantAtom)) return assert.fail("the grant atom is writable");
  registry.set(grantAtom, grant);
};

/** Nothing reads the question: the registry removes a reader one real macrotask after its last holder leaves. */
const unobserved = (unmount: () => void) =>
  Effect.sync(unmount).pipe(Effect.andThen(Effect.sleep("30 millis")));

const rechecks = () => Number(Effect.runSync(Metric.value(hydrationRechecksTotal)).count);

interface Observation {
  readonly key: string;
  /** What the read returned: `seed <evaluation id>`, `Initial`, a success's tag, or `Failure`. */
  readonly out: string;
  readonly held: SubjectsHeld;
  readonly subjectId: SubjectId | undefined;
  readonly seededFor: SubjectId | undefined;
  /** The subject of the seed the read served, read from the served value; undefined when it served none. */
  readonly servedFor: SubjectId | undefined;
  readonly answered: boolean;
  /** Re-checks announced in this scenario so far. */
  readonly announced: number;
  /**
   * The reading atom was built since this key's previous observation. A read that was not
   * answers from its last build, so the base took no step at it and nothing is replayed.
   */
  readonly rebuilt: boolean;
}

interface Run {
  readonly observations: Array<Observation>;
  /** A reader of one question in one registry: each call is one observation, given the seed's subject. */
  readonly watch: (
    key: string,
    registry: AtomRegistry.AtomRegistry,
    question: CountedQuestion,
    set: SubjectAtom,
  ) => (seededFor: SubjectId | undefined) => void;
}

const makeRun = (): Run => {
  const observations: Array<Observation> = [];
  const baseline = rechecks();
  const watch: Run["watch"] = (key, registry, question, set) => {
    let seenBuilds = -1;
    return (seededFor) => {
      const result = registry.get(question.read);
      const rebuilt = question.builds() !== seenBuilds;
      seenBuilds = question.builds();
      const servedSeed = AsyncResult.isSuccess(result) && isSeeded(result.value) ? result.value : undefined;
      const out = AsyncResult.isSuccess(result)
        ? isSeeded(result.value)
          ? `seed ${result.value.evaluationId}`
          : result.value._tag
        : AsyncResult.isInitial(result)
          ? "Initial"
          : "Failure";
      observations.push({
        key,
        out,
        held: set.heldIn(registry),
        subjectId: registry.get(set.atom)?.id,
        seededFor,
        servedFor: servedSeed?.subjectId,
        answered: servedSeed === undefined && !AsyncResult.isInitial(result),
        announced: rechecks() - baseline,
        rebuilt,
      });
    };
  };
  return { observations, watch };
};

// ---------------------------------------------------------------------------------------------
// The scenarios: part (a) pins each one's literal reads, part (b) replays them all.
// ---------------------------------------------------------------------------------------------

interface Scenario {
  readonly title: string;
  /** The scenario waits for a real macrotask (the registry's removal of an unobserved reader, or a real turn), so it needs the real clock. */
  readonly live?: true;
  /** Per observation: what the read returned, and the re-checks announced so far. */
  readonly expected: ReadonlyArray<readonly [string, number]>;
  readonly run: (run: Run) => Effect.Effect<void>;
}

const SEED = "seed ex";
const NONE = "Initial";

const scenarios: ReadonlyArray<Scenario> = [
  {
    title: "a seed is not read once its registry's subject becomes another",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, y);
        seen(X);
      }),
  },
  {
    title: "a seed is not read once its subject signs out, and not after a real turn either",
    live: true,
    expected: [[SEED, 0], [NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.gen(function* () {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, undefined);
        seen(X);
        yield* Effect.sleep("30 millis");
        seen(X);
      }),
  },
  {
    title: "a seed read while the subject is unknown is spent when another subject arrives",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX)] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, y);
        seen(X);
      }),
  },
  {
    title: "a seed spent by another subject does not return when its own subject does",
    expected: [[SEED, 0], [NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, y);
        seen(X);
        registry.set(set.atom, x);
        seen(X);
      }),
  },
  {
    title: "a registry whose subject is another from the start never reads the seed",
    expected: [[NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, y]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a seed read while the subject is unknown is kept when the seed's own subject arrives",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX)] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, x);
        seen(X);
      }),
  },
  {
    title: "a fresh subject object with the seed's id keeps the seed",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, makeSubject({ id: "x" }));
        seen(X);
      }),
  },
  {
    title: "a subject changed and changed back while nothing reads the question spends the seed",
    live: true,
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.gen(function* () {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        const unmount = registry.mount(question.read);
        seen(X);
        yield* unobserved(unmount);
        registry.set(set.atom, y);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a sign-out and a return while nothing reads the question spend the seed",
    live: true,
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.gen(function* () {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        const unmount = registry.mount(question.read);
        seen(X);
        yield* unobserved(unmount);
        registry.set(set.atom, undefined);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a fresh subject object with the seed's id, written while nothing reads the question, keeps the seed",
    live: true,
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.gen(function* () {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        const unmount = registry.mount(question.read);
        seen(X);
        yield* unobserved(unmount);
        registry.set(set.atom, makeSubject({ id: "x" }));
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a change and its undo inside one batch spend the seed",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        Atom.batch(() => {
          registry.set(set.atom, y);
          registry.set(set.atom, x);
        });
        seen(X);
      }),
  },
  {
    title: "a host refresh of the subject keeps the seed",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.refresh(set.atom);
        seen(X);
      }),
  },
  {
    title: "a question read while its own subject was held, and read again after a reset with no subject written",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.reset();
        give(registry, question, seedForX);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a question never read while its own subject was held, and read after a reset with no subject written",
    expected: [[SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX)] });
        const seen = run.watch("q", registry, question, set);
        registry.set(set.atom, x);
        registry.reset();
        give(registry, question, seedForX);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "the seed's own subject written again after a reset keeps the seed of a question read before it",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.reset();
        give(registry, question, seedForX);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a sign-out written after a reset spends the seed of a question read before it",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.reset();
        give(registry, question, seedForX);
        registry.set(set.atom, undefined);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a subject a registry was built with, never read or written before a reset, spends nothing afterwards",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, y]] });
        const seen = run.watch("q", registry, question, set);
        registry.reset();
        give(registry, question, seedForX);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, x);
        seen(X);
      }),
  },
  {
    title: "a subject given as a second initial value, never written before a reset, spends nothing afterwards",
    expected: [[SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({
          initialValues: [question.seed.hold(seedForX), [set.atom, y], [set.atom, y]],
        });
        const seen = run.watch("q", registry, question, set);
        registry.reset();
        give(registry, question, seedForX);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a second initial value naming another subject spends the seed at the first read",
    expected: [[NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({
          initialValues: [question.seed.hold(seedForX), [set.atom, y], [set.atom, y]],
        });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a second initial value naming the seed's subject, read and then reset with no subject written",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({
          initialValues: [question.seed.hold(seedForX), [set.atom, x], [set.atom, x]],
        });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.reset();
        give(registry, question, seedForX);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a seed spent by another subject stays spent through a reset and the seed's own subject returning",
    expected: [[SEED, 0], [NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, y);
        seen(X);
        registry.reset();
        give(registry, question, seedForX);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a subject read by the host as another before a reset spends the seed given again after it",
    expected: [[NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, y]] });
        const seen = run.watch("q", registry, question, set);
        registry.get(set.atom);
        registry.reset();
        give(registry, question, seedForX);
        registry.set(set.atom, x);
        registry.mount(question.read);
        seen(X);
      }),
  },
  {
    title: "a second seed for the same subject, given after the first read, is not read before the next build",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        give(registry, question, secondSeedForX);
        seen(X);
      }),
  },
  {
    title: "a subject change spends the seed, and a seed given for the new subject after it is not read before the next build",
    expected: [[SEED, 0], [NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, y);
        seen(X);
        give(registry, question, seedForY);
        seen(Y);
      }),
  },
  {
    title: "a second seed given after the client answered leaves the answer in place until the next build",
    expected: [["Deny", 1], ["Deny", 1]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = answered();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        give(registry, question, secondSeedForX);
        seen(X);
      }),
  },
  {
    title: "a seed given to a registry whose question was already read is not read before the next build",
    expected: [[NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [[set.atom, y]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(undefined);
        give(registry, question, seedForY);
        seen(Y);
      }),
  },
  {
    title: "a seed given after the registry's subject went from another to the seed's own is not read before the next build",
    expected: [[NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [[set.atom, y]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(undefined);
        registry.set(set.atom, x);
        give(registry, question, seedForX);
        // The write rebuilt the reader before the grant, so that build saw no seed.
        seen(undefined);
      }),
  },
  {
    title: "a question whose atom set never wrote reads the seed of the subject another atom set wrote",
    expected: [[SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const first = makeSubjectAtom();
        const second = pending();
        const registry = makeRegistry({ initialValues: [second.question.seed.hold(seedForX)] });
        const seen = run.watch("B", registry, second.question, second.set);
        registry.set(first.atom, x);
        registry.mount(second.question.read);
        seen(X);
      }),
  },
  {
    title: "atom sets holding different subjects in one registry spend each other's seeds",
    expected: [[NONE, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const first = pending();
        const second = pending();
        const registry = makeRegistry({
          initialValues: [first.question.seed.hold(seedForX), second.question.seed.hold(seedForY)],
        });
        const seenFirst = run.watch("A", registry, first.question, first.set);
        const seenSecond = run.watch("B", registry, second.question, second.set);
        registry.set(first.set.atom, x);
        registry.set(second.set.atom, y);
        registry.mount(first.question.read);
        registry.mount(second.question.read);
        seenSecond(Y);
        seenFirst(X);
      }),
  },
  {
    title: "a seed read through an atom set that never wrote, then a reset with no subject written",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const first = makeSubjectAtom();
        const second = pending();
        const registry = makeRegistry({ initialValues: [second.question.seed.hold(seedForX)] });
        const seen = run.watch("B", registry, second.question, second.set);
        registry.set(first.atom, x);
        registry.mount(second.question.read);
        seen(X);
        registry.reset();
        give(registry, second.question, seedForX);
        registry.mount(second.question.read);
        seen(X);
      }),
  },
  {
    title: "a subject change in one registry leaves another registry's seed in place",
    expected: [[SEED, 0], [SEED, 0], [NONE, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const first = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const second = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seenFirst = run.watch("1", first, question, set);
        const seenSecond = run.watch("2", second, question, set);
        first.mount(question.read);
        second.mount(question.read);
        seenFirst(X);
        seenSecond(X);
        first.set(set.atom, y);
        seenFirst(X);
        seenSecond(X);
      }),
  },
  {
    title: "a write through a derived copy of the subject atom records the change but does not rebuild the reader",
    expected: [[SEED, 0], [SEED, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const copy = Atom.keepAlive(set.atom);
        if (!Atom.isWritable(copy) || copy === set.atom) return assert.fail("the copy is a writable other atom");
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(copy, y);
        seen(X);
      }),
  },
  {
    title: "a seed is read while the subject is unknown, and the client's answer is announced once",
    expected: [[SEED, 0], ["Deny", 1], ["Deny", 1]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = answered();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX)] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, x);
        seen(X);
        seen(X);
      }),
  },
  {
    title: "a seed is not read again after the client has answered, whatever the subject does",
    expected: [[SEED, 0], ["Deny", 1], ["Deny", 1], ["Deny", 1]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = answered();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX)] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.set(set.atom, x);
        seen(X);
        seen(X);
        registry.set(set.atom, undefined);
        registry.set(set.atom, x);
        seen(X);
      }),
  },
  {
    title: "an answer for another subject is neither counted as a re-check nor reported as a mismatch",
    expected: [["seed e1", 0], ["Deny", 0]],
    run: (run) =>
      Effect.sync(() => {
        const reports: Array<HydrationMismatch> = [];
        const { set, question } = answered((m) => {
          reports.push(m);
        });
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForU1)] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(U1);
        registry.set(set.atom, u2);
        seen(U1);
        assert.deepStrictEqual(reports, []);
      }),
  },
  {
    title: "each registry announces its own first answer once",
    expected: [["Deny", 1], ["Deny", 2], ["Deny", 2]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = answered();
        const first = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const second = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seenFirst = run.watch("1", first, question, set);
        const seenSecond = run.watch("2", second, question, set);
        first.mount(question.read);
        seenFirst(X);
        second.mount(question.read);
        seenSecond(X);
        seenFirst(X);
      }),
  },
  {
    title: "another subject written after a reset spends the seed of a question read before it",
    expected: [[SEED, 0], [NONE, 0]],
    run: (run) =>
      Effect.sync(() => {
        const { set, question } = pending();
        const registry = makeRegistry({ initialValues: [question.seed.hold(seedForX), [set.atom, x]] });
        const seen = run.watch("q", registry, question, set);
        registry.mount(question.read);
        seen(X);
        registry.reset();
        give(registry, question, seedForX);
        registry.set(set.atom, y);
        registry.mount(question.read);
        seen(X);
      }),
  },
];

const observationsOf = (scenario: Scenario) =>
  Effect.suspend(() => {
    const run = makeRun();
    return scenario.run(run).pipe(Effect.as(run.observations));
  }).pipe(Effect.ensuring(Effect.sync(disposeAll)));

// ---------------------------------------------------------------------------------------------
// Part (b): the comparison, over the same scenarios.
// ---------------------------------------------------------------------------------------------

const heldText = (held: SubjectsHeld): string => (held._tag === "One" ? `One ${held.id}` : held._tag);
const served = (value: boolean): string => (value ? "seed" : "none");

interface Replayed {
  readonly location: string;
  readonly inputs: string;
  readonly answeredYet: boolean;
  readonly base: string;
  readonly model: string;
  /** What the base served at this observation and the re-checks it announced at it: the collision diagnostic's output. */
  readonly output: string;
}

/** Every observation of a scenario, beside what the model decides for it. */
const replay = (title: string, observations: ReadonlyArray<Observation>): ReadonlyArray<Replayed> => {
  const standings = new Map<string, Standing>();
  const answeredBefore = new Set<string>();
  let modelAnnounced = 0;
  let previouslyAnnounced = 0;
  return observations.flatMap((observation, index) => {
    // A read that rebuilt nothing answers from the build before it: the base took no step here.
    if (!observation.rebuilt) return [];
    const { key, held, subjectId, seededFor, answered: answeredNow } = observation;
    const step = admitModel(held, standings.get(key) ?? "Open", { subjectId, seededFor, answered: answeredNow });
    standings.set(key, step.next);
    if (step.announce) modelAnnounced += 1;
    const inputs = `${heldText(held)}, ${subjectId ?? "-"}, ${seededFor ?? "-"}, ${answeredNow}`;
    const answeredYet = answeredBefore.has(key);
    if (answeredNow) answeredBefore.add(key);
    const base = `${served(observation.out.startsWith("seed "))}/${observation.announced}`;
    const model = `${served(step.next !== "Spent" && seededFor !== undefined)}/${modelAnnounced}`;
    const announcedHere = observation.announced - previouslyAnnounced;
    previouslyAnnounced = observation.announced;
    return [
      {
        location: `${title} #${index}`,
        inputs,
        answeredYet,
        base,
        model,
        output: `${served(observation.out.startsWith("seed "))}/${announcedHere}`,
      },
    ];
  });
};

describe("whether the registry's subject record alone decides every seed the per-question standing decides", () => {
  for (const scenario of scenarios) {
    (scenario.live === true ? it.live : it.effect)(scenario.title, () =>
      Effect.gen(function* () {
        const observations = yield* observationsOf(scenario);
        expect(observations.map((observation) => [observation.out, observation.announced])).toEqual(
          scenario.expected,
        );
      }),
    );
  }

  it.live("the record with the current subject folded in and the standing disagree on exactly two reads, and the base gives two answers on two input tuples", () =>
    Effect.gen(function* () {
      const disagreeing: Array<string> = [];
      const outputs = new Map<string, Map<string, Array<string>>>();
      let servedToAnother = 0;
      for (const scenario of scenarios) {
        const observations = yield* observationsOf(scenario);
        servedToAnother += observations.filter(
          (observation) =>
            observation.out.startsWith("seed ") &&
            observation.subjectId !== undefined &&
            observation.subjectId !== observation.servedFor,
        ).length;
        const rows = replay(scenario.title, observations);
        const first = rows.find((row) => row.base !== row.model);
        if (first !== undefined) {
          disagreeing.push(`${first.location}: (${first.inputs}) base ${first.base} model ${first.model}`);
        }
        for (const row of rows) {
          const tuple = `(${row.inputs}, ${row.answeredYet})`;
          const byOutput = outputs.get(tuple) ?? new Map<string, Array<string>>();
          const at = byOutput.get(row.output) ?? [];
          at.push(row.location);
          byOutput.set(row.output, at);
          outputs.set(tuple, byOutput);
        }
      }
      const collisions = [...outputs]
        .filter(([, byOutput]) => byOutput.size > 1)
        .map(
          ([tuple, byOutput]) =>
            `${tuple}: ${[...byOutput]
              .sort(([left], [right]) => (left < right ? -1 : 1))
              .map(([output, at]) => `${output} at ${at.sort().join(", ")}`)
              .join(" | ")}`,
        )
        .sort();
      // A seed is read only by its own subject: no read served a seed to a defined subject that is
      // another, the seed's subject read from the served value and not from what a row typed.
      expect(servedToAnother).toBe(0);
      expect(disagreeing).toEqual([
        "a question read while its own subject was held, and read again after a reset with no subject written #1: (One x, -, x, false) base none/0 model seed/0",
        "a second initial value naming the seed's subject, read and then reset with no subject written #1: (None, -, x, false) base none/0 model seed/0",
      ]);
      expect(collisions).toEqual([
        "(None, -, x, false, false): none/0 at a second initial value naming the seed's subject, read and then reset with no subject written #1 | seed/0 at a seed is not read again after the client has answered, whatever the subject does #0, a seed is read while the subject is unknown, and the client's answer is announced once #0, a seed read while the subject is unknown is kept when the seed's own subject arrives #0, a seed read while the subject is unknown is spent when another subject arrives #0, a subject a registry was built with, never read or written before a reset, spends nothing afterwards #0",
        "(One x, -, x, false, false): none/0 at a question read while its own subject was held, and read again after a reset with no subject written #1 | seed/0 at a question never read while its own subject was held, and read after a reset with no subject written #0, a question whose atom set never wrote reads the seed of the subject another atom set wrote #0, a seed read through an atom set that never wrote, then a reset with no subject written #0, a seed read through an atom set that never wrote, then a reset with no subject written #1",
      ]);
    }),
  );
});
