import { describe, expect, it } from "vitest";
import type { TraceDifference, VerdictChanged } from "@qadi/core";
import {
  becameErrorText,
  differenceKinds,
  directionOf,
  flippedText,
  omittedPairsText,
  skippedRemedyText,
  stillFailedText,
  variationCountText,
  wasText,
} from "../../src/state/WhatIfView.ts";

const flip = (fields: Partial<VerdictChanged>): VerdictChanged => ({
  _tag: "VerdictChanged",
  path: [],
  policyTag: "HasPermission",
  before: true,
  after: false,
  ...fields,
});

const reason: TraceDifference = { _tag: "ReasonChanged", path: [], policyTag: "HasPermission" };

describe("what-if words (DVISL-05, INV-QD-478)", () => {
  it("says which way the verdict turned, and the label only when there is one", () => {
    expect(flippedText(flip({}))).toMatch(/^HasPermission at .* allowed → denied$/);
    expect(flippedText(flip({ before: false, after: true, label: "grant" }))).toMatch(/denied → allowed \(grant\)$/);
  });

  it("names each kind of difference once, in the order found", () => {
    expect(differenceKinds([reason, flip({}), reason])).toBe("reasons, verdicts");
    expect(differenceKinds([])).toBe("");
  });

  it("marks each direction with its own character and tooltip", () => {
    expect(directionOf("Weaken")).toEqual({ mark: "−", title: "takes something away" });
    expect(directionOf("Strengthen").mark).toBe("+");
    expect(directionOf("Mixed")).toEqual({ mark: "±", title: "both at once" });
  });

  it("words a broken evaluation and a repeated or changed failure", () => {
    expect(becameErrorText({ _tag: "MissingResource" })).toBe("broke the evaluation — MissingResource, so nothing was decided");
    expect(stillFailedText(true, { _tag: "A" }, { _tag: "A" })).toBe("still A");
    expect(stillFailedText(false, { _tag: "A" }, { _tag: "B" })).toBe("a different failure: A then, B now");
    expect(wasText("Allow")).toBe(" was Allow");
  });

  it("counts the pairs not tried and the variations with each plural", () => {
    expect(omittedPairsText(1)).toMatch(/^1 further pair was not tried/);
    expect(omittedPairsText(3)).toMatch(/^3 further pairs were not tried/);
    expect(variationCountText({ rows: [], evaluations: 1 })).toBe("0 variations of 1 evaluation");
    expect(variationCountText({ rows: new Array(1).fill(undefined), evaluations: 2 })).toBe("1 variation of 2 evaluations");
    expect(skippedRemedyText({ requirement: "needs a", reason: "no remedy" })).toBe("needs a — no remedy");
  });
});
