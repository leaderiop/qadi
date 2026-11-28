/**
 * The per-kind facts, read off the record itself.
 *
 * The expected rows are written out here, one per kind, and read nothing the code under
 * test computes: a golden derived from the record would agree with any row it holds.
 * `toStrictEqual` treats an `undefined` field as a difference, so a row emptied to `{}`
 * and a flipped boolean each fail.
 */
import { describe, expect, it } from "vitest";
import { KIND_FACTS } from "../src/GateWriter.ts";

describe("KIND_FACTS", () => {
  it("holds exactly the wrap and grouped facts of the eight kinds", () => {
    expect(KIND_FACTS).toStrictEqual({
      Can: { wraps: true, grouped: false },
      Cannot: { wraps: true, grouped: false },
      useCan: { wraps: false, grouped: false },
      useDecision: { wraps: false, grouped: false },
      useDecisionSuspense: { wraps: false, grouped: false },
      usePolicies: { wraps: false, grouped: true },
      useProjected: { wraps: false, grouped: false },
      useQuestions: { wraps: false, grouped: true },
    });
  });
});
