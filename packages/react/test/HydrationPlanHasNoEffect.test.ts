/**
 * Pins that planning a hydration payload has no effect, and that `hydrateWith` is where a question is opened and a seed held.
 *
 * Written before the change that made it hold, against a real question book whose handle records each seed
 * it is asked to hold. The expectation of each test is a literal, and the part between the two adapter marker
 * lines is the only part a later change to the planner's own signature may edit, as in `HydrationPlan.test.ts`:
 * the book-backed lookup, written as the atom set writes it, and the planner call.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone } from "@qadi/core";
import * as Atom from "effect/reactivity/Atom";
import { hydrateDecisions, hydrateWith, planHydration } from "../src/HydrationEngine.ts";
import type { HydrationPlan } from "../src/HydrationEngine.ts";
import { makeQadiAtoms } from "../src/QadiAtoms.ts";
import { makeQuestionBook } from "../src/QuestionBook.ts";
import type { AskedQuestion, QuestionBook } from "../src/QuestionBook.ts";
import type { SeededDecision } from "../src/SeededDecision.ts";
import type { HydrationSeedLookup, SeedSlot } from "../src/SeededQuestion.ts";
import { alice, envelope, good, malformed } from "./support/hydrationPlan.ts";

interface Handle {
  readonly seed: SeedSlot;
}

// ---- adapter ----
const lookupOf = (book: QuestionBook<Handle>): HydrationSeedLookup => (policy, resource) =>
  book.open({ policy, resource }).seed;

const planOf = (book: QuestionBook<Handle>, payload: unknown): HydrationPlan =>
  planHydration(lookupOf(book), payload, alice);
// ---- end adapter ----

/** A real book whose every handle's seed slot records the evaluation id of each seed it holds, in order. */
const ledger = (): { readonly held: Array<string>; readonly book: QuestionBook<Handle> } => {
  const held: Array<string> = [];
  const book = makeQuestionBook<Handle>({
    capacity: 100,
    build: () => {
      const seed: SeedSlot = {
        hold: (decision) => {
          held.push(decision.evaluationId);
          return [Atom.make<SeededDecision | undefined>(undefined), decision];
        },
      };
      return { seed };
    },
  });
  return { held, book };
};

/** The questions a book or an atom set has been asked, as records a literal compares with. */
const askedRecords = (source: { readonly asked: () => ReadonlyArray<AskedQuestion> }) =>
  source.asked().map((question) => ({
    policyTag: question.policy._tag,
    ...(question.resource === undefined ? {} : { resource: question.resource }),
  }));

describe("a hydration payload", () => {
  it("planning one payload twice opens no question and holds no seed", () => {
    const { held, book } = ledger();
    const payload = envelope([good("e1")]);
    const first = planOf(book, payload);
    const second = planOf(book, payload);
    assert.deepStrictEqual({ asked: askedRecords(book), held }, { asked: [], held: [] });
    assert.deepStrictEqual(second, first);
  });

  it("hydrateWith opens each planned question and holds each planned seed once", () => {
    const { held, book } = ledger();
    const pairs = hydrateWith(lookupOf(book), envelope([good("e1"), good("e2")]), alice);
    assert.deepStrictEqual(
      { asked: askedRecords(book), held, pairs: [...pairs].length },
      { asked: [{ policyTag: "HasRole" }], held: ["e1", "e2"], pairs: 2 },
    );
  });

  it("every planned seed is held before any drop is reported", () => {
    const { held, book } = ledger();
    const seen: Array<{ readonly asked: ReadonlyArray<unknown>; readonly held: ReadonlyArray<string> }> = [];
    hydrateWith(lookupOf(book), envelope([good("e1"), malformed("e2")]), alice, {
      onDropped: () => seen.push({ asked: askedRecords(book), held: [...held] }),
    });
    assert.deepStrictEqual(seen, [{ asked: [{ policyTag: "HasRole" }], held: ["e1"] }]);
  });

  it("hydrateDecisions opens each verified entry's question in its atom set, in payload order", () => {
    const atoms = makeQadiAtoms(EvaluationServicesNone);
    const withResource = { ...good("e2"), resource: { id: "d1" } };
    hydrateDecisions(atoms, JSON.parse(JSON.stringify(envelope([good("e1"), withResource]))), alice);
    assert.deepStrictEqual(askedRecords(atoms), [
      { policyTag: "HasRole" },
      { policyTag: "HasRole", resource: { id: "d1" } },
    ]);
  });
});
