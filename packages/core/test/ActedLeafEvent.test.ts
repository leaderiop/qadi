/**
 * What the acted judgement does with a leaf whose `event` cannot be read.
 *
 * An untyped caller can hand over a leaf whose `event` getter throws. Building the
 * request reads the event, so the judgement refuses it, and the refusal reads the
 * event again for the error it builds. That read is guarded too, so the judgement
 * answers a typed `DecisionHistoryUnavailable` that names the leaf's event as what
 * could not be read, carries no `event` of its own, and never throws.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import { actedOutcomeFromEvents } from "../src/DecisionHistory.ts";
import type { ReadSite } from "../src/PortDescription.ts";
import { causeText, HOSTILE_RECORDS, SITES } from "./fixtureJudgement.ts";
import { leafOf } from "./helpers.ts";

/** An acted leaf of `scope` whose `event` getter throws `boom`. */
const throwingEvent = (scope: "Resource" | "Any") =>
  leafOf("HasActed", HOSTILE_RECORDS.throwingGetter(JSON.stringify({ _tag: "HasActed", scope }), "event", "boom"));

const ROWS: ReadonlyArray<{ readonly scope: "Resource" | "Any"; readonly site: keyof typeof SITES }> = [
  { scope: "Resource", site: "withId" },
  { scope: "Resource", site: "withoutId" },
  { scope: "Resource", site: "withoutResource" },
  { scope: "Any", site: "withId" },
  { scope: "Any", site: "withoutResource" },
];

describe("an acted leaf whose event getter throws", () => {
  it("fails the judgement typed, naming the event as unreadable, at every scope and site", () => {
    for (const { scope, site } of ROWS) {
      const name = `${scope} ${site}`;
      const at: ReadSite = SITES[site];
      const judged = actedOutcomeFromEvents([{ subjectId: "alice", event: "approved", resourceId: "doc-1" }], throwingEvent(scope), at);
      if (Result.isSuccess(judged)) return assert.fail(`${name}: answered`);
      if (judged.failure._tag !== "DecisionHistoryUnavailable") {
        return assert.fail(`${name}: ${judged.failure._tag}`);
      }
      assert.isFalse(Object.hasOwn(judged.failure, "event"), name);
      assert.strictEqual(causeText(judged.failure), "leaf.event: reading it threw: boom", name);
    }
  });
});
