/**
 * The seed's standing rule, exercised without rendering: every cell of `stepSeed`, and that a
 * spent seed never comes back.
 *
 * `stepSeed` is a pure function over a closed standing, so each cell is one row and no runtime
 * is needed (AGENTS.md §13, "test the graph, not the DOM"; ADR-QD-217). The expected values are
 * written out from the rule's table, not computed by calling the function under test. This file
 * is the mutation gate's covering test for `SeedStanding.ts`.
 */
import { makeSubjectId } from "@qadi/core";
import type { SubjectId } from "@qadi/core";
import * as FastCheck from "fast-check";
import { describe, expect, it } from "vitest";
import type { SeedStanding } from "../src/SeedStanding.ts";
import { stepSeed } from "../src/SeedStanding.ts";

const x = makeSubjectId("x");
const y = makeSubjectId("y");

type Row = readonly [
  standing: SeedStanding,
  subjectId: SubjectId | undefined,
  seededFor: SubjectId | undefined,
  answered: boolean,
  next: SeedStanding,
  announce: boolean,
];

const rows: ReadonlyArray<Row> = [
  // A seed for `x`, from `Unclaimed`.
  ["Unclaimed", undefined, x, false, "Unclaimed", false],
  ["Unclaimed", undefined, x, true, "Spent", true],
  ["Unclaimed", x, x, false, "Held", false],
  ["Unclaimed", x, x, true, "Spent", true],
  ["Unclaimed", y, x, false, "Spent", false],
  ["Unclaimed", y, x, true, "Spent", false],
  // A seed for `x`, from `Held`.
  ["Held", undefined, x, false, "Spent", false],
  ["Held", undefined, x, true, "Spent", false],
  ["Held", x, x, false, "Held", false],
  ["Held", x, x, true, "Spent", true],
  ["Held", y, x, false, "Spent", false],
  ["Held", y, x, true, "Spent", false],
  // A seed for `x`, from `Spent`: nothing returns.
  ["Spent", undefined, x, false, "Spent", false],
  ["Spent", undefined, x, true, "Spent", false],
  ["Spent", x, x, false, "Spent", false],
  ["Spent", x, x, true, "Spent", false],
  ["Spent", y, x, false, "Spent", false],
  ["Spent", y, x, true, "Spent", false],
  // No seed: an answer closes the question silently, no answer keeps the standing.
  ["Unclaimed", undefined, undefined, false, "Unclaimed", false],
  ["Unclaimed", undefined, undefined, true, "Spent", false],
  ["Unclaimed", x, undefined, false, "Unclaimed", false],
  ["Unclaimed", x, undefined, true, "Spent", false],
  ["Held", undefined, undefined, false, "Held", false],
  ["Held", undefined, undefined, true, "Spent", false],
  ["Held", x, undefined, false, "Held", false],
  ["Held", x, undefined, true, "Spent", false],
  ["Spent", undefined, undefined, false, "Spent", false],
  ["Spent", undefined, undefined, true, "Spent", false],
  ["Spent", x, undefined, false, "Spent", false],
  ["Spent", x, undefined, true, "Spent", false],
];

describe("stepSeed, one row per cell (ADR-QD-217)", () => {
  it.each(rows)(
    "%s, subject %s, seed %s, answered %s",
    (standing, subjectId, seededFor, answered, next, announce) => {
      expect(stepSeed(standing, { subjectId, seededFor, answered })).toEqual({ next, announce });
    },
  );

  it("an id differing from the seed's only in case is another subject", () => {
    expect(
      stepSeed("Held", { subjectId: makeSubjectId("X"), seededFor: x, answered: false }),
    ).toEqual({ next: "Spent", announce: false });
  });
});

describe("stepSeed over any sequence of observations (ADR-QD-217)", () => {
  it("once Spent, every later step is Spent and never announces", () => {
    const observation = FastCheck.record({
      subjectId: FastCheck.constantFrom<SubjectId | undefined>(undefined, x, y, makeSubjectId("X")),
      seededFor: FastCheck.constantFrom<SubjectId | undefined>(undefined, x),
      answered: FastCheck.boolean(),
    });
    FastCheck.assert(
      FastCheck.property(
        FastCheck.constantFrom<SeedStanding>("Unclaimed", "Held", "Spent"),
        FastCheck.array(observation),
        (start, observations) => {
          let standing = start;
          let spent = false;
          for (const o of observations) {
            const step = stepSeed(standing, o);
            if (spent && (step.next !== "Spent" || step.announce)) return false;
            if (step.next === "Spent") spent = true;
            standing = step.next;
          }
          return true;
        },
      ),
      { numRuns: 200 },
    );
  });
});
