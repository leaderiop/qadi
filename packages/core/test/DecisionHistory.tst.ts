/**
 * Pins `actedOutcomeFromEvents`'s result type: the closed-world outcome of the acted
 * row or the history read's two failures, nothing else. No deliberate compile error
 * lives here, because `tsconfig.test.json` also compiles every `*.tst.ts`.
 */
import type * as Result from "effect/Result";
import { expect, test } from "tstyche";
import { actedOutcomeFromEvents } from "../src/DecisionHistory.ts";
import type { DecisionHistoryUnavailable, MissingResourceId } from "../src/Errors.ts";
import type { LeafOf, ReadSite } from "../src/PortDescription.ts";

declare const leaf: LeafOf["HasActed"];
declare const site: ReadSite;

test("actedOutcomeFromEvents answers Held or NotPerformed, or fails as the history \
read fails", () => {
  expect(actedOutcomeFromEvents).type.toBeCallableWith(
    [{ subjectId: "alice", event: "approved", resourceId: "doc-1" }],
    leaf,
    site,
  );
  expect(actedOutcomeFromEvents([], leaf, site)).type.toBe<
    Result.Result<"Held" | "NotPerformed", MissingResourceId | DecisionHistoryUnavailable>
  >();
});
