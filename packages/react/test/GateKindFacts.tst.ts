/**
 * Pins the shape of the per-kind facts: one record keyed by exactly the gate kinds, each
 * row exactly the facts type, and a record missing a kind refused.
 *
 * The negative is a `@ts-expect-error` checked twice, as in `GateWriter.reconcile.tst.ts`:
 * under `pnpm typecheck` an unused directive is TS2578, and under `pnpm test:tstyche` the
 * text after it is a fragment of the one suppressed error's message. It is held in a
 * `const` that `expect` reads, and differs from its accepted twin in one thing: the
 * `useQuestions` row is absent.
 */
import { expect, test } from "tstyche";
import { KIND_FACTS } from "../src/GateWriter.ts";
import type { GateKind, KindFacts } from "../src/GateWriter.ts";

test("the record's keys are exactly the gate kinds", () => {
  expect<keyof typeof KIND_FACTS>().type.toBe<GateKind>();
  expect<keyof typeof KIND_FACTS>().type.toBeAssignableTo<GateKind>();
  expect<GateKind>().type.toBeAssignableTo<keyof typeof KIND_FACTS>();
});

test("its rows are exactly the facts type and the whole is a readonly record over the kinds", () => {
  expect<(typeof KIND_FACTS)[GateKind]>().type.toBe<KindFacts>();
  expect<typeof KIND_FACTS>().type.toBe<Readonly<Record<GateKind, KindFacts>>>();
});

test("the facts type has exactly the wraps and grouped members", () => {
  expect<keyof KindFacts>().type.toBe<"wraps" | "grouped">();
});

test("a record missing a kind is refused beside the same record with all eight", () => {
  const complete: Readonly<Record<GateKind, KindFacts>> = {
    Can: { wraps: true, grouped: false },
    Cannot: { wraps: true, grouped: false },
    useCan: { wraps: false, grouped: false },
    useDecision: { wraps: false, grouped: false },
    useDecisionSuspense: { wraps: false, grouped: false },
    usePolicies: { wraps: false, grouped: true },
    useProjected: { wraps: false, grouped: false },
    useQuestions: { wraps: false, grouped: true },
  };
  // @ts-expect-error Property 'useQuestions' is missing
  const missing: Readonly<Record<GateKind, KindFacts>> = {
    Can: { wraps: true, grouped: false },
    Cannot: { wraps: true, grouped: false },
    useCan: { wraps: false, grouped: false },
    useDecision: { wraps: false, grouped: false },
    useDecisionSuspense: { wraps: false, grouped: false },
    usePolicies: { wraps: false, grouped: true },
    useProjected: { wraps: false, grouped: false },
  };
  expect(complete).type.toBe<Readonly<Record<GateKind, KindFacts>>>();
  expect(missing).type.toBe<Readonly<Record<GateKind, KindFacts>>>();
});
