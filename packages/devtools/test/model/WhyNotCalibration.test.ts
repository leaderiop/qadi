/**
 * A calibration refusal whose two verdicts are the same says what differs (BEH-QD-975, BEH-QD-976): "gave Deny where
 * the record says Deny" tells a reader nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  anyOf,
  currentSubjectLayer,
  Decided,
  Deny,
  evaluate,
  EvaluationServicesNone,
  hasRelationship,
  hasRole,
  labeled,
  makeSubject,
  not,
} from "@qadi/core";
import type { DecisionRecord, EvaluationError, Policy } from "@qadi/core";
import { unseededByReplay } from "../../src/model/Replay.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { prepareSource } from "../../src/model/SimulationSource.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { whyNot } from "../../src/model/WhyNot.ts";
import { evaluateAllBranches, verifyRemedies } from "../../src/model/WhyNotRun.ts";
import { whyNotText } from "../../src/model/WhyNotText.ts";
import { decisionRecord } from "../helpers.ts";
import { simulate } from "../../src/model/Simulation.ts";
import { entryOf } from "../simulationFixtures.ts";

const source = prepareSource("Fixtures", { ports: undefined, capture: undefined });

const policy = allOf([hasRole("a"), hasRole("b")]);

const recorded = (
  roles: ReadonlyArray<string>,
  erased?: DecisionRecord["erased"],
  asked: Policy = policy,
  resource?: Readonly<Record<string, unknown>>,
): Effect.Effect<TimelineEntry, EvaluationError> =>
  evaluate(asked, resource === undefined ? {} : { resource }).pipe(
    Effect.provide(
      Layer.mergeAll(
        currentSubjectLayer(makeSubject({ id: "alice", roles, permissions: [], attributes: {} })),
        EvaluationServicesNone,
      ),
    ),
    Effect.map((decision) =>
      entryOf(
        decisionRecord({
          policy: asked,
          outcome: new Decided({ decision }),
          ...(resource === undefined ? {} : { resource }),
          ...(erased === undefined ? {} : { erased }),
        }),
      ),
    ),
  );

const holding = (...roles: ReadonlyArray<string>): SimulationInput => ({ subject: { id: "alice", roles } });

/** The refusal and the difference of both runs over `entry`, whose why-not reading is taken from `denial`. */
const bothRuns = (entry: TimelineEntry, denial: TimelineEntry, input: SimulationInput) =>
  Effect.gen(function* () {
    const reading = whyNot(denial);
    if (reading._tag !== "Denied") return assert.fail(`expected Denied, read ${reading._tag}`);
    const all = yield* evaluateAllBranches(entry, reading, input, source);
    const remedies = yield* verifyRemedies(entry, reading, input, source);
    if (all._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${all._tag}`);
    if (remedies._tag !== "NotCalibrated") return assert.fail(`expected NotCalibrated, got ${remedies._tag}`);
    return [all, remedies];
  });

const unseeded = unseededByReplay.map((field) => field.field);

const fields = ` These fields were not seeded from the record: ${unseeded.join(", ")}.`;

const body = (sentence: string) =>
  `Replaying it with the same input also gave Deny, but not in the same way: ${sentence}. A branch result or remedy measured against it could be wrong.${fields}`;

/** Both runs' difference for `asked` recorded with `held` and replayed with none. */
const differing = (asked: Policy, held: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const entry = yield* recorded(held, undefined, asked);
    const runs = yield* bothRuns(entry, entry, holding());
    for (const run of runs) assert.strictEqual(run.difference?._tag, "Differs");
    return runs[0]?.difference?.sentence;
  });

describe("a calibration refusal says what differs when the verdicts are the same", () => {
  it.effect("names the first differing part by its label, path and both readings, then counts the others", () =>
    Effect.gen(function* () {
      // The record held role a and was denied at b; the replay holds no role and is denied at a.
      const entry = yield* recorded(["a"]);
      const sentence = "“a” at $.0 was allowed in the record and is denied in the replay; 1 more differs";
      for (const run of yield* bothRuns(entry, entry, holding())) {
        assert.deepStrictEqual(run.refusal, { simulated: "Deny", recorded: "Deny", unseeded });
        assert.deepStrictEqual(run.difference, { _tag: "Differs", sentence });
        assert.strictEqual(whyNotText.calibrationRefusal(run.refusal, run.difference).body, body(sentence));
      }
    }));

  it.effect("names the role leaf of a role holder denied elsewhere, and counts several others", () =>
    Effect.gen(function* () {
      const asked = anyOf([
        labeled("author, not suspended", allOf([hasRole("Author"), not(labeled("you are suspended", hasRole("Suspended")))])),
        labeled("you edit here", hasRole("Editor")),
      ]);
      assert.strictEqual(
        yield* differing(asked, ["Author", "Suspended"]),
        "“Author” at $.0.0.0 was allowed in the record and is denied in the replay; 3 more differ",
      );
    }));

  it.effect("names a part with no label of its own by its words, and an empty label by its path alone", () =>
    Effect.gen(function* () {
      assert.strictEqual(
        yield* differing(allOf([anyOf([hasRole("a"), hasRole("b")]), hasRole("c")]), ["a"]),
        "“any of” at $.0 was allowed in the record and is denied in the replay; 3 more differ",
      );
      assert.strictEqual(
        yield* differing(allOf([labeled("", hasRole("a")), hasRole("c")]), ["a"]),
        "the node at $.0 was allowed in the record and is denied in the replay; 2 more differ",
      );
    }));

  it.effect("words a part that could not be established so that it follows either verb", () =>
    Effect.gen(function* () {
      const asked = allOf([hasRelationship("owner")]);
      // The record's store said no; the replay has no rows, so the same question cannot be answered.
      const replayed: SimulationInput = { subject: { id: "alice" }, resource: { id: "doc-1" } };
      const made = yield* simulate(asked, { ...replayed, relationships: [] });
      if (made._tag !== "Decided") return assert.fail("no decision");
      const entry = entryOf(
        decisionRecord({
          policy: asked,
          resource: { id: "doc-1" },
          outcome: new Decided({ decision: made.decision }),
        }),
      );
      for (const run of yield* bothRuns(entry, entry, replayed)) {
        assert.include(
          run.difference?.sentence,
          "” at $.0 was denied in the record and is not established in the replay",
        );
      }
    }));

  it.effect("where no reading differs, says in what the first part differs", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(["a"]);
      if (entry._tag !== "TimelineDecision" || entry.decision.outcome._tag !== "Decided") return assert.fail("no decision");
      const { decision } = entry.decision.outcome;
      const [first, second] = decision.trace.children;
      if (first === undefined || second === undefined) return assert.fail("expected two parts");
      // The same verdicts, worded otherwise, as a record another version wrote would be.
      const reworded = entryOf(
        decisionRecord({
          policy,
          outcome: new Decided({
            decision: new Deny({
              ...decision,
              trace: { ...decision.trace, allowed: false, children: [first, { ...second, reason: "another version's words" }] },
            }),
          }),
        }),
      );
      for (const run of yield* bothRuns(reworded, reworded, holding("a"))) {
        assert.deepStrictEqual(run.difference, { _tag: "Differs", sentence: "differs in reasons at “b” ($.1)" });
      }
    }));

  it.effect("a truncated record keeps the reason it cannot be compared", () =>
    Effect.gen(function* () {
      const denial = yield* recorded([]);
      if (denial._tag !== "TimelineDecision" || denial.decision.outcome._tag !== "Decided") return assert.fail("no decision");
      const { decision } = denial.decision.outcome;
      const stub = entryOf(
        decisionRecord({
          policy,
          outcome: new Decided({ decision: new Deny({ ...decision, trace: { ...decision.trace, allowed: false, children: [] } }) }),
        }),
      );
      for (const run of yield* bothRuns(stub, denial, holding())) {
        assert.strictEqual(run.difference?._tag, "Differs");
        assert.include(run.difference?.sentence, "the logged trace stops at the root");
      }
    }));

  it.effect("a redacted record is said to be not compared, whatever the replay gave, and no field is asked for", () =>
    Effect.gen(function* () {
      const entry = yield* recorded(["a"], { resourceFields: 1 }, policy, { id: "r1", secret: "planted" });
      const allowed = yield* recorded(["a", "b"], { resourceFields: 1 });
      const denial = yield* recorded(["a"]);
      for (const [record, input] of [
        [entry, holding("a")],
        [entry, holding("a", "b")],
        [allowed, holding()],
      ] as const) {
        for (const run of yield* bothRuns(record, denial, input)) {
          const { difference } = run;
          if (difference === undefined) return assert.fail("expected a difference");
          assert.strictEqual(difference._tag, "NotCompared");
          assert.include(difference.sentence, "the record lacks 1 resource field");
          // No field to supply undoes a reduced record.
          assert.deepStrictEqual(run.refusal.unseeded, []);
          assert.notInclude(difference.sentence, "planted");
          assert.deepStrictEqual(whyNotText.calibrationRefusal(run.refusal, difference), {
            title: "The simulation does not reproduce this decision.",
            body: `This record was redacted, so it was not compared: ${difference.sentence}. A branch result or remedy measured against it could be wrong.`,
            fix: "Fix: ask for a record whose resource was kept.",
          });
        }
      }
    }));

  it.effect("verdicts that differ carry no difference, and the body is as before", () =>
    Effect.gen(function* () {
      const denied = yield* recorded(["a"]);
      const allowed = yield* recorded(["a", "b"]);
      const cases = [
        { entry: allowed, input: holding(), simulated: "Deny", record: "Allow" },
        { entry: denied, input: holding("a", "b"), simulated: "Allow", record: "Deny" },
      ] as const;
      for (const { entry, input, simulated, record } of cases) {
        for (const run of yield* bothRuns(entry, denied, input)) {
          assert.notProperty(run, "difference");
          assert.strictEqual(
            whyNotText.calibrationRefusal(run.refusal, run.difference).body,
            `Replaying it with the same input gave ${simulated} where the record says ${record}, so a branch result or remedy measured against it could be wrong.${fields}`,
          );
        }
      }
    }));
});
