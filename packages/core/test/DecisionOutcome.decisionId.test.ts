/**
 * `decisionIdOf`, the one rule both bindings call to name the decision a gate renders
 * (DVISL-07, ADR-QD-243): the evaluation id of the `Allow`, `Deny` or settled seed an
 * `Allowed` or `Denied` outcome holds, and `undefined` for everything else.
 */
import * as Cause from "effect/Cause";
import { describe, expect, it } from "vitest";
import { Allow, Deny } from "../src/Decision.ts";
import { DecisionOutcome, decisionIdOf } from "../src/DecisionOutcome.ts";
import { makeSubjectId } from "../src/Identity.ts";
import { SeededAllow, SeededDeny } from "../src/SeededDecision.ts";

const subjectId = makeSubjectId("u1");
const allow = new Allow({
  evaluationId: "e-allow",
  subjectId,
  durationMillis: 1,
  trace: { policyTag: "HasAttribute", allowed: true, children: [], obligations: [] },
});
const deny = new Deny({
  evaluationId: "e-deny",
  subjectId,
  durationMillis: 1,
  trace: { policyTag: "HasAttribute", allowed: false, reason: "no", children: [], obligations: [] },
});
const seededAllow = new SeededAllow({
  evaluationId: "s-allow",
  subjectId,
  durationMillis: 0,
  obligations: [],
  disclosure: { _tag: "Withheld" },
});
const seededDeny = new SeededDeny({
  evaluationId: "s-deny",
  subjectId,
  durationMillis: 0,
  disclosure: { _tag: "Withheld" },
});

describe("decisionIdOf (DVISL-07, ADR-QD-243)", () => {
  it("answers the evaluation id of an Allowed Allow and a Denied Deny", () => {
    expect(decisionIdOf(DecisionOutcome.Allowed({ decision: allow }))).toBe("e-allow");
    expect(decisionIdOf(DecisionOutcome.Denied({ decision: deny }))).toBe("e-deny");
  });

  it("answers undefined for a pending, re-checking and failed outcome", () => {
    expect(decisionIdOf(DecisionOutcome.Pending())).toBeUndefined();
    expect(decisionIdOf(DecisionOutcome.Rechecking())).toBeUndefined();
    expect(decisionIdOf(DecisionOutcome.Failed({ cause: Cause.empty }))).toBeUndefined();
  });

  it("answers the evaluation id of a settled seed, the server's decision it was rebuilt from", () => {
    expect(decisionIdOf(DecisionOutcome.Allowed({ decision: seededAllow }))).toBe("s-allow");
    expect(decisionIdOf(DecisionOutcome.Denied({ decision: seededDeny }))).toBe("s-deny");
  });
});
