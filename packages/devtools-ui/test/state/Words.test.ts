import { describe, expect, it } from "vitest";
import { Decided } from "@qadi/core";
import {
  EVALUATION_ID_SHORT,
  decisionCountText,
  droppedParentsText,
  durationText,
  formatCount,
  inOrder,
  plural,
  resourceText,
  shortEvaluationId,
} from "../../src/state/Words.ts";
import { allow } from "../support/records.ts";

describe("plural and formatCount (INV-QD-478)", () => {
  it("picks the singular for exactly one and the plural for 0 and for more", () => {
    expect([0, 1, 2].map((count) => plural(count, "pair was", "pairs were"))).toEqual(["pairs were", "pair was", "pairs were"]);
  });

  it("groups thousands the en-US way", () => {
    expect([0, 1, 5000, 1234567].map(formatCount)).toEqual(["0", "1", "5,000", "1,234,567"]);
  });
});

describe("inOrder", () => {
  it("lists a closed table's members by position, whatever order the table is written in", () => {
    expect(inOrder({ c: 2, a: 0, b: 1 })).toEqual(["a", "b", "c"]);
  });
});

describe("shortEvaluationId", () => {
  it("keeps the first eight characters and leaves a shorter id whole", () => {
    expect(EVALUATION_ID_SHORT).toBe(8);
    expect(shortEvaluationId("0123456789abcdef")).toBe("01234567");
    expect(shortEvaluationId("short")).toBe("short");
  });
});

describe("resourceText", () => {
  it("names a resource by its string id, else by its field names", () => {
    expect(resourceText({ id: "doc-1", owner: "a" })).toBe("doc-1");
    expect(resourceText({ id: 7, owner: "a" })).toBe("id, owner");
  });
});

describe("the panels' sentences", () => {
  it("says a rail item's count in words, with the plural", () => {
    expect([0, 1, 2].map(decisionCountText)).toEqual(["never evaluated", "1 decision", "2 decisions"]);
  });

  it("names the dropped parents and pluralises the noun", () => {
    expect(droppedParentsText(["a"])).toBe("⚠ dropped unknown parent: a — those roles grant less than their author wrote.");
    expect(droppedParentsText(["a", "b"])).toBe("⚠ dropped unknown parents: a, b — those roles grant less than their author wrote.");
  });

  it("labels the simulator's duration by its clock, and says nothing for a run that decided nothing", () => {
    const decided = new Decided({ decision: allow({ evaluationId: "e" }) });

    expect(durationText(decided, "deterministic")).toBe("not measured — the deterministic clock does not advance");
    expect(durationText(decided, "live")).toBe(`${String(decided.decision.durationMillis)} ms in this browser, not in the deployment that logged the row`);
  });
});
