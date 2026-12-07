/**
 * `whyNot` over real recorded denials (BEH-QD-972, BEH-QD-973, DVEXP-01).
 *
 * Every tree comes out of `evaluate`, because the claim is that the ranking reads what the
 * evaluator measured: a hand-built trace proves only what its author assumed the evaluator does.
 * The few cases `evaluate` cannot produce (a truncated trace) say so where they are built.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  anyOf,
  currentSubjectLayer,
  Decided,
  evaluate,
  EvaluationServicesNone,
  eq,
  fromRoles,
  hasAttribute,
  hasRole,
  literal,
  role,
} from "@qadi/core";
import type { Decision, Policy } from "@qadi/core";
import { WHY_NOT_BRANCH_BOUND, whyNot } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { decisionRecord } from "../helpers.ts";

const viewer = fromRoles({
  id: "alice",
  roles: [role({ name: "viewer", permissions: [] })],
  attributes: { dept: "sales" },
});

/** A real decision, with the trace the evaluator actually produced. */
const decide = (policy: Policy): Promise<Decision> =>
  Effect.runPromise(
    evaluate(policy).pipe(
      Effect.provide(Layer.mergeAll(currentSubjectLayer(viewer), EvaluationServicesNone)),
    ),
  );

const entryOf = (stored: ReturnType<typeof decisionRecord>): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline(), [stored]).entries;
  if (entry === undefined) throw new Error("the timeline kept no entry");
  return entry;
};

/** The recorded entry of one real evaluation of `policy` for the viewer. */
const recorded = async (policy: Policy): Promise<TimelineEntry> =>
  entryOf(decisionRecord({ policy, outcome: new Decided({ decision: await decide(policy) }) }));

type DeniedReading = Extract<WhyNot, { readonly _tag: "Denied" }>;

const denied = (reading: WhyNot): DeniedReading => {
  if (reading._tag !== "Denied") throw new Error(`expected Denied, read ${reading._tag}`);
  return reading;
};

describe("whyNot ranks the alternatives of a real denial", () => {
  const policy = anyOf([
    hasRole("admin"),
    allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]),
  ]);

  it("lists the measured alternative first and the one the trace stopped short of second", async () => {
    const reading = denied(whyNot(await recorded(policy)));

    assert.deepStrictEqual(
      reading.branches.map((b) => ({
        rank: b.rank,
        path: b.path,
        label: b.label,
        measured: b.measured,
        denied: b.denied.map((n) => n.path),
        neverAsked: b.neverAsked.map((n) => n.path),
        undetermined: b.undetermined.map((n) => n.path),
        evaluatedOnRequest: b.evaluatedOnRequest,
      })),
      [
        {
          rank: 1,
          path: "$.0",
          label: "admin",
          measured: true,
          denied: ["$.0"],
          neverAsked: [],
          undetermined: [],
          evaluatedOnRequest: false,
        },
        {
          rank: 2,
          path: "$.1",
          label: "all of",
          measured: false,
          denied: ["$.1.0"],
          neverAsked: ["$.1.1"],
          undetermined: [],
          evaluatedOnRequest: false,
        },
      ],
    );
    assert.deepStrictEqual(reading.blockers, []);
    assert.strictEqual(reading.omitted, 0);
    assert.strictEqual(reading.bound, WHY_NOT_BRANCH_BOUND);
  });
});
