/** Sandbox lane entries for the lane's tests: the entry the lane sink builds for a record, and the origin it was decided under. */
import * as HashMap from "effect/HashMap";
import { SandboxOrigin, TimelineDecision } from "@qadi/devtools";
import type { SandboxLaneEntry } from "@qadi/devtools";
import { stored } from "./timelines.ts";
import type { Outcome } from "./timelines.ts";

/** The environment label the lane gives every entry. */
export const LANE_ENVIRONMENT = "devtools sandbox";

/** An origin: any subject holding role editor, no faults, no holds, activated by this page. */
export const originOf = (fields: Partial<ConstructorParameters<typeof SandboxOrigin>[0]> = {}): SandboxOrigin =>
  new SandboxOrigin({
    subjectPhrase: "any subject holding role editor",
    faults: HashMap.empty(),
    holds: HashMap.empty(),
    activatedAt: 1000,
    operator: "this page",
    ...fields,
  });

/** One lane entry: the decision `id` at `at`, in the sandbox's own environment. */
export const laneEntry = (id: string, at: number, outcome: Outcome = "allow", origin: SandboxOrigin = originOf()): SandboxLaneEntry => {
  const { record } = stored(id, at, outcome);
  if (record._tag !== "Decision") throw new Error("the fixture is a decision");
  return {
    entry: new TimelineDecision({ evaluationId: record.evaluationId, environment: LANE_ENVIRONMENT, at: record.at, decision: record, obligations: undefined }),
    origin,
  };
};
