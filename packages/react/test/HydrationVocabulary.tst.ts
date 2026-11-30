/**
 * Pins the shapes of the hydration vocabulary as a consumer reads them from the
 * package root.
 *
 * The five types are public, so where each is declared is the package's own
 * business and what a consumer compiles against is not: a move of their
 * declarations between modules must leave every shape here as it is. The built
 * surface snapshot sees each name and its kind, never a generic default or a
 * member, so each shape is written out by hand and compared with `toBe`.
 */
import { describe, expect, test } from "tstyche";
import type {
  ClientHydrationDropReason,
  Decision,
  DehydrationDropReason,
  Policy,
  Resource,
} from "@qadi/core";
import type {
  DecisionEntry,
  HydrationDrop,
  HydrationDropReporter,
  HydrationMismatch,
  HydrationMismatchReporter,
  SeededDecision,
} from "../src/index.ts";

describe("the hydration vocabulary at the package root", () => {
  test("HydrationDrop defaults its reason to the hydrate side's and carries the reason, the entries and whether the payload was refused whole", () => {
    expect<HydrationDrop<DecisionEntry>>().type.toBe<HydrationDrop<DecisionEntry, ClientHydrationDropReason>>();
    expect<HydrationDrop<DecisionEntry>>().type.toBe<{
      readonly reason: ClientHydrationDropReason;
      readonly entries: ReadonlyArray<DecisionEntry>;
      readonly wholePayload: boolean;
    }>();
    expect<HydrationDrop<DecisionEntry, DehydrationDropReason>>().type.toBe<{
      readonly reason: DehydrationDropReason;
      readonly entries: ReadonlyArray<DecisionEntry>;
      readonly wholePayload: boolean;
    }>();
  });

  test("HydrationDropReporter is the hook handed one drop of the same entry and reason", () => {
    expect<HydrationDropReporter<DecisionEntry>>().type.toBe<
      (drop: HydrationDrop<DecisionEntry, ClientHydrationDropReason>) => void
    >();
    expect<HydrationDropReporter<DecisionEntry, DehydrationDropReason>>().type.toBe<
      (drop: HydrationDrop<DecisionEntry, DehydrationDropReason>) => void
    >();
  });

  test("HydrationMismatch carries the question, the server's seed and this client's decision", () => {
    expect<HydrationMismatch>().type.toBe<{
      readonly policy: Policy;
      readonly resource: Resource | undefined;
      readonly seeded: SeededDecision;
      readonly decided: Decision;
    }>();
  });

  test("HydrationMismatchReporter is the hook handed one mismatch", () => {
    expect<HydrationMismatchReporter>().type.toBe<(mismatch: HydrationMismatch) => void>();
  });

  test("DecisionEntry carries the policy, an optional resource and the decision", () => {
    expect<DecisionEntry>().type.toBe<{
      readonly policy: Policy;
      readonly resource?: Resource | undefined;
      readonly decision: Decision;
    }>();
  });
});
