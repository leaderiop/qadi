/**
 * `candidatesOf` over random role, typed and directory lists (BEH-QD-1020, DVEXR-02).
 *
 * The expectation is a small reference model written beside the property, not `candidatesOf`'s own steps: the
 * sources in order, a directory id kept once, a typed subject equal to an earlier one kept once (these subjects differ by id
 * alone, so a repeated id is an equal subject), then the first `CANDIDATE_BOUND`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import { makeSubject, role } from "@qadi/core";
import { CANDIDATE_BOUND, candidatesOf, CandidateSubject, DirectoryState } from "../../src/model/Candidates.ts";

/** Ids drawn from 301 names, so a list of 260 repeats some, a typed id meets a directory id, and the bound is crossed. */
const idArbitrary = FastCheck.integer({ min: 0, max: 300 }).map((index) => `s${index}`);
const manyIds = FastCheck.array(idArbitrary, { maxLength: 260 });

const scenario = FastCheck.record({
  roles: FastCheck.integer({ min: 0, max: 260 }),
  typed: manyIds,
  directory: manyIds,
  directoryOmitted: FastCheck.integer({ min: 0, max: 30 }),
  seen: FastCheck.array(idArbitrary, { maxLength: 100 }),
});

const label = (candidate: CandidateSubject): string =>
  CandidateSubject.$match(candidate, {
    Role: ({ role }) => `Role:${role.name}`,
    NoRole: () => "NoRole",
    Typed: ({ subject }) => `Typed:${subject.id}`,
    Directory: ({ subject, seenInLog }) => `Directory:${subject.id}:${seenInLog}`,
  });

describe("candidatesOf over random sources", () => {
  it(
    "bounds the set, accounts for every input entry, and keeps source order",
    () => {
      FastCheck.assert(
        FastCheck.property(scenario, ({ roles, typed, directory, directoryOmitted, seen }) => {
          const declared = Array.from({ length: roles }, (_, index) => role({ name: `r${index}` }));
          const { candidates, omitted } = candidatesOf({
            catalogue: { roles: declared },
            typed: typed.map((id) => makeSubject({ id })),
            directory: DirectoryState.Loaded({ subjects: directory.map((id) => makeSubject({ id })), omitted: directoryOmitted }),
            seen: (id) => seen.includes(id),
          });

          // Reference model: sources in order, the first of a repeated directory or typed id, then the bound.
          const firstOnly = directory.filter((id, index) => directory.indexOf(id) === index);
          const typedOnce = typed.filter((id, index) => typed.indexOf(id) === index);
          const expected = [
            ...declared.map((one) => `Role:${one.name}`),
            ...(roles === 0 ? [] : ["NoRole"]),
            ...typedOnce.map((id) => `Typed:${id}`),
            ...firstOnly.map((id) => `Directory:${id}:${seen.includes(id)}`),
          ];

          assert.isAtMost(candidates.length, CANDIDATE_BOUND);
          assert.deepStrictEqual(candidates.map(label), expected.slice(0, CANDIDATE_BOUND));
          const inputEntries = roles + (roles === 0 ? 0 : 1) + typed.length + directory.length + directoryOmitted;
          assert.strictEqual(candidates.length + omitted, inputEntries);
        }),
        { numRuns: 300 },
      );
    },
    60_000,
  );
});
