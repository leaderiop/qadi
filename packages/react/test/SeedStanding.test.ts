/**
 * The seed's standing rule, exercised without rendering: every cell of `stepSeed`, and that a
 * spent seed never comes back.
 *
 * `stepSeed` is a pure function over a closed standing, so each cell is one row and no runtime
 * is needed (AGENTS.md §13, "test the graph, not the DOM"; ADR-QD-217). The expected values are
 * written out from the rule's table, not computed by calling the function under test. This file
 * is the mutation gate's covering test for `SeedStanding.ts`.
 *
 * It also covers the record of the subjects a registry has held: every cell of `holdSubject`, each
 * record of `spendsSeed`, the composed `stepSeedIn`, and three properties over any sequence of
 * writes. It is a covering test for `SubjectAtom.ts` too, which only folds into that record.
 */
import { makeSubjectId } from "@qadi/core";
import type { SubjectId } from "@qadi/core";
import * as FastCheck from "fast-check";
import { describe, expect, it } from "vitest";
import type { SeedStanding, SubjectsHeld } from "../src/SeedStanding.ts";
import { holdSubject, spendsSeed, stepSeed, stepSeedIn } from "../src/SeedStanding.ts";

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

type HoldRow = readonly [
  held: SubjectsHeld,
  previous: SubjectId | undefined,
  next: SubjectId | undefined,
  result: SubjectsHeld,
];

const holdRows: ReadonlyArray<HoldRow> = [
  // From a registry that has held nothing.
  [{ _tag: "None" }, undefined, undefined, { _tag: "None" }],
  [{ _tag: "None" }, undefined, x, { _tag: "One", id: x }],
  [{ _tag: "None" }, undefined, y, { _tag: "One", id: y }],
  [{ _tag: "None" }, x, undefined, { _tag: "Changed" }],
  [{ _tag: "None" }, x, x, { _tag: "One", id: x }],
  [{ _tag: "None" }, x, y, { _tag: "Changed" }],
  [{ _tag: "None" }, y, undefined, { _tag: "Changed" }],
  [{ _tag: "None" }, y, x, { _tag: "Changed" }],
  [{ _tag: "None" }, y, y, { _tag: "One", id: y }],
  // From a registry that has held `x`.
  [{ _tag: "One", id: x }, undefined, undefined, { _tag: "One", id: x }],
  [{ _tag: "One", id: x }, undefined, x, { _tag: "One", id: x }],
  [{ _tag: "One", id: x }, undefined, y, { _tag: "Changed" }],
  [{ _tag: "One", id: x }, x, undefined, { _tag: "Changed" }],
  [{ _tag: "One", id: x }, x, x, { _tag: "One", id: x }],
  [{ _tag: "One", id: x }, x, y, { _tag: "Changed" }],
  [{ _tag: "One", id: x }, y, undefined, { _tag: "Changed" }],
  [{ _tag: "One", id: x }, y, x, { _tag: "Changed" }],
  [{ _tag: "One", id: x }, y, y, { _tag: "Changed" }],
  // From a registry that has held more than one: nothing returns.
  [{ _tag: "Changed" }, undefined, undefined, { _tag: "Changed" }],
  [{ _tag: "Changed" }, undefined, x, { _tag: "Changed" }],
  [{ _tag: "Changed" }, undefined, y, { _tag: "Changed" }],
  [{ _tag: "Changed" }, x, undefined, { _tag: "Changed" }],
  [{ _tag: "Changed" }, x, x, { _tag: "Changed" }],
  [{ _tag: "Changed" }, x, y, { _tag: "Changed" }],
  [{ _tag: "Changed" }, y, undefined, { _tag: "Changed" }],
  [{ _tag: "Changed" }, y, x, { _tag: "Changed" }],
  [{ _tag: "Changed" }, y, y, { _tag: "Changed" }],
];

describe("holdSubject, one row per cell (ADR-QD-217)", () => {
  it.each(holdRows)("%j, previous %s, next %s", (held, previous, next, result) => {
    expect(holdSubject(held, previous, next)).toEqual(result);
  });

  it("an id differing from the held one only in case is another subject", () => {
    expect(holdSubject({ _tag: "One", id: x }, x, makeSubjectId("X"))).toEqual({ _tag: "Changed" });
  });
});

describe("spendsSeed, one row per record (ADR-QD-217)", () => {
  const spendRows: ReadonlyArray<readonly [string, SubjectsHeld, boolean]> = [
    ["None", { _tag: "None" }, false],
    ["One, the seed's own id", { _tag: "One", id: x }, false],
    ["One, another id", { _tag: "One", id: y }, true],
    ["Changed", { _tag: "Changed" }, true],
  ];

  it.each(spendRows)("%s, for a seed made for x", (_name, held, spent) => {
    expect(spendsSeed(held, x)).toBe(spent);
  });

  it("a record of an id differing from the seed's only in case spends it", () => {
    expect(spendsSeed({ _tag: "One", id: makeSubjectId("X") }, x)).toBe(true);
  });
});

type InRow = readonly [
  name: string,
  held: SubjectsHeld,
  standing: SeedStanding,
  subjectId: SubjectId | undefined,
  seededFor: SubjectId | undefined,
  answered: boolean,
  next: SeedStanding,
  announce: boolean,
];

const inRows: ReadonlyArray<InRow> = [
  ["Changed spends from Unclaimed", { _tag: "Changed" }, "Unclaimed", x, x, false, "Spent", false],
  ["Changed spends silently when answered", { _tag: "Changed" }, "Held", x, x, true, "Spent", false],
  ["One of another id spends", { _tag: "One", id: y }, "Held", x, x, false, "Spent", false],
  ["One of the seed's id steps by the table: held", { _tag: "One", id: x }, "Held", x, x, false, "Held", false],
  ["One of the seed's id steps by the table: answer", { _tag: "One", id: x }, "Unclaimed", x, x, true, "Spent", true],
  ["None steps by the table: nothing seen", { _tag: "None" }, "Unclaimed", undefined, x, false, "Unclaimed", false],
  ["None steps by the table: another subject", { _tag: "None" }, "Held", y, x, false, "Spent", false],
  ["Changed with no seed steps by the table", { _tag: "Changed" }, "Unclaimed", x, undefined, false, "Unclaimed", false],
  ["One of another id with no seed steps by the table", { _tag: "One", id: y }, "Unclaimed", y, undefined, false, "Unclaimed", false],
  ["Spent stays Spent", { _tag: "One", id: x }, "Spent", x, x, false, "Spent", false],
];

describe("stepSeedIn, the record before the table (ADR-QD-217)", () => {
  it.each(inRows)("%s", (_name, held, standing, subjectId, seededFor, answered, next, announce) => {
    expect(stepSeedIn(held, standing, { subjectId, seededFor, answered })).toEqual({ next, announce });
  });
});

describe("the record over any sequence of writes (ADR-QD-217)", () => {
  const id = FastCheck.constantFrom<SubjectId | undefined>(undefined, x, y, makeSubjectId("X"));
  const writes = FastCheck.array(FastCheck.record({ previous: id, next: id }));

  it("once Changed, every later fold stays Changed", () => {
    FastCheck.assert(
      FastCheck.property(writes, (sequence) => {
        let held: SubjectsHeld = { _tag: "Changed" };
        for (const w of sequence) {
          held = holdSubject(held, w.previous, w.next);
          if (held._tag !== "Changed") return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });

  it("a fold applied twice with the same pair equals the fold applied once", () => {
    FastCheck.assert(
      FastCheck.property(
        FastCheck.constantFrom<SubjectsHeld>({ _tag: "None" }, { _tag: "One", id: x }, { _tag: "One", id: y }, { _tag: "Changed" }),
        id,
        id,
        (held, previous, next) => {
          const once = holdSubject(held, previous, next);
          expect(holdSubject(once, previous, next)).toEqual(once);
          return true;
        },
      ),
      { numRuns: 200 },
    );
  });

  it("once a record spends a seed made for x, every later record spends it too", () => {
    FastCheck.assert(
      FastCheck.property(writes, (sequence) => {
        let held: SubjectsHeld = { _tag: "None" };
        let spent = false;
        for (const w of sequence) {
          held = holdSubject(held, w.previous, w.next);
          if (spent && !spendsSeed(held, x)) return false;
          if (spendsSeed(held, x)) spent = true;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
