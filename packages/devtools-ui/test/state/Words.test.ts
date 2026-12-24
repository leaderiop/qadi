import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { Decided, hasRole, policyHashOf } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { PolicySighting } from "@qadi/devtools";
import {
  EVALUATION_ID_SHORT,
  decisionCountText,
  droppedParentsText,
  durationText,
  formatCount,
  inOrder,
  railRevisions,
  resourceText,
  shortEvaluationId,
  simulatedDurationText,
} from "../../src/state/Words.ts";
import { allow } from "../support/records.ts";

describe("formatCount (INV-QD-478)", () => {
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

describe("the duration a deterministic run shows", () => {
  const decidedIn = (durationMillis: number) =>
    new Decided({ decision: allow({ evaluationId: "e", durationMillis }) });

  it("names a virtual duration as virtual, and leaves a zero run and a live run as durationText says them", () => {
    expect(simulatedDurationText(decidedIn(600000), "deterministic")).toBe(
      "600000 virtual ms — the deterministic clock counts the delays slept, not the time taken",
    );
    for (const [outcome, clock] of [
      [decidedIn(0), "deterministic"],
      [decidedIn(7), "live"],
    ] as const) {
      expect(simulatedDurationText(outcome, clock)).toBe(durationText(outcome, clock));
    }
  });
});

describe("railRevisions (NEW-15)", () => {
  const sighting = (label: string, policy: Policy, count: number): PolicySighting => ({
    policy,
    label,
    count,
    allows: count,
    denies: 0,
    errors: 0,
    lastAt: undefined,
    firstAt: undefined,
  });

  it("names a row's short revision only when another row of the rail shares its label, so three rows of one name tell themselves apart", () => {
    const first = hasRole("reviewer");
    const second = hasRole("editor");
    const rail = [sighting("docReview", first, 1), sighting("docRead", hasRole("reader"), 2), sighting("docReview", second, 1), sighting("docReview", hasRole("admin"), 0)];
    const revisions = railRevisions(rail);
    const hashOf = (policy: Policy): string => `#${Option.getOrThrow(policyHashOf(policy))}`;

    expect(revisions).toEqual([hashOf(first), undefined, hashOf(second), hashOf(rail[3]?.policy ?? first)]);
    expect(new Set(revisions.filter((one) => one !== undefined)).size).toBe(3);
  });

  it("names none for a rail whose labels are all different", () => {
    expect(railRevisions([sighting("a", hasRole("a"), 1), sighting("b", hasRole("b"), 1)])).toEqual([undefined, undefined]);
  });
});
