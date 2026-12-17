/**
 * JOB 5 ledger — E5.1 … E5.7.
 *
 * Two halves. `replayInput` seeds a form from a logged row, and the thing worth
 * testing hardest is what it **cannot** seed: a form that filled itself in
 * reads as a faithful reproduction when half of it was guessed. `baselineDiff`
 * checks the reconstruction back against the row, and the thing worth testing
 * hardest there is that it declines to claim a match it cannot attest to.
 *
 * The end-to-end case at the bottom is the one that proves the feature: a real
 * evaluation is logged, replayed, and reconstructed with the right grants —
 * with no live resolver anywhere, because the record already carries the trace.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  currentSubjectLayer,
  Decided,
  makeDecisionLog,
  evaluate,
  evaluationIdSequential,
  Failed,
  fromRoles,
  hasPermission,
  hasRole,
  MissingResource,
  role,
  portsLayer,
  Withheld,
} from "@qadi/core";
import type { AllowingTrace, DecisionRecord, EvaluationOutcome } from "@qadi/core";
import {
  baselineDiff,
  erasedInputOf,
  matchesBaseline,
  replayInput,
  unseededByReplay,
} from "../../src/model/Replay.ts";
import type { Baseline, Replay } from "../../src/model/Replay.ts";
import { simulate } from "../../src/model/Simulation.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { verdictOfOutcome } from "../../src/model/Verdict.ts";
import {
  allow,
  allowTrace,
  decisionRecord,
  deny,
  failedRecord,
  obligationRecord,
  read,
  readPolicy,
} from "../helpers.ts";
import { entryOf } from "../simulationFixtures.ts";

const replayable = (self: Replay) => {
  if (self._tag !== "Replayable") throw new Error(`expected Replayable: ${self.reason}`);
  return self;
};

const checked = (self: Baseline) => {
  if (self._tag !== "Checked") throw new Error(`expected Checked, got ${self._tag}`);
  return self;
};

describe("replayInput", () => {
  // E5.1
  it("seeds the policy, the subject id, the action and the resource", () => {
    const seeded = replayable(
      replayInput(
        entryOf(
          decisionRecord({
            evaluationId: "ev-91",
            policy: readPolicy,
            action: "read",
            resource: { id: "doc-1", owner: "bob" },
            outcome: new Decided({ decision: allow({ subjectId: "alice" }) }),
          }),
        ),
      ),
    );

    assert.strictEqual(seeded.evaluationId, "ev-91");
    assert.deepStrictEqual(seeded.policy, readPolicy);
    assert.strictEqual(seeded.input.subject.id, "alice");
    assert.strictEqual(seeded.input.action, "read");
    assert.deepStrictEqual(seeded.input.resource, { id: "doc-1", owner: "bob" });
  });

  it("leaves out an action or resource the row did not carry", () => {
    const seeded = replayable(replayInput(entryOf(decisionRecord({}))));

    // Absent, not present-and-undefined. The distinction is invisible to
    // `evaluate`, which reads `options?.action` either way, but it is exactly
    // what `exactOptionalPropertyTypes` is switched on to keep honest — and a
    // form binding to `"action" in input` would render an empty control for a
    // question the row never asked.
    assert.isFalse(Object.hasOwn(seeded.input, "action"));
    assert.isFalse(Object.hasOwn(seeded.input, "resource"));
  });

  /**
   * E5.2, and the point of the whole `unseeded` list. A record names the
   * subject by id and carries nothing else about them, and it carries what the
   * ports answered only inside its trace. Seeding the form and staying quiet
   * about that would present a reconstruction the reviewer largely invented as
   * a reproduction of what happened.
   */
  it("seeds no grant at all, and names every field it could not fill", () => {
    const seeded = replayable(replayInput(entryOf(decisionRecord({}))));

    assert.isUndefined(seeded.input.subject.roles);
    assert.isUndefined(seeded.input.subject.permissions);
    assert.isUndefined(seeded.input.subject.attributes);
    assert.isUndefined(seeded.input.attributes);
    assert.isUndefined(seeded.input.relationships);
    assert.isUndefined(seeded.input.history);
    assert.isUndefined(seeded.input.signatures);

    assert.deepStrictEqual(
      seeded.unseeded.map((one) => one.field),
      [
        "roles",
        "permissions",
        "subject attributes",
        "resolver attributes",
        "relationships",
        "history",
        "signatures",
      ],
    );
    assert.deepStrictEqual(
      seeded.unseeded.map((one) => one.key),
      ["roles", "permissions", "subjectAttributes", "attributes", "relationships", "history", "signatures"],
    );
    assert.isTrue(seeded.unseeded.every((one) => one.reason.length > 0));
    assert.deepStrictEqual(seeded.unseeded, unseededByReplay);
  });

  // The table's prose is a static literal the mutation gate does not run, so it
  // is pinned here in full: the field is the label the form shows it under.
  it("states each blank field with the reason its answerer gives", () => {
    const subject = "a record names the subject by id and carries nothing else about them";
    const ports =
      "a record carries what the ports answered inside its trace, never as fixtures a rerun could use";

    assert.deepStrictEqual(unseededByReplay, [
      { key: "roles", field: "roles", reason: subject },
      { key: "permissions", field: "permissions", reason: subject },
      { key: "subjectAttributes", field: "subject attributes", reason: subject },
      { key: "attributes", field: "resolver attributes", reason: ports },
      { key: "relationships", field: "relationships", reason: ports },
      { key: "history", field: "history", reason: ports },
      { key: "signatures", field: "signatures", reason: ports },
    ]);
  });

  /**
   * E5.5's first half, corrected: `subjectId` is top-level on `DecisionRecord`
   * for both outcomes (`DecisionRecord.ts`), so a `Failed` row names its
   * subject exactly as a `Decided` one does — there is nothing left blank here,
   * and `unseeded` is the same list either way.
   */
  it("names the subject id from the record even when the logged evaluation never decided", () => {
    const seeded = replayable(
      replayInput(entryOf(failedRecord({ evaluationId: "ev-7", subjectId: "carol" }))),
    );

    assert.strictEqual(seeded.input.subject.id, "carol");
    assert.deepStrictEqual(seeded.unseeded, unseededByReplay);
  });

  // E5.6
  it("refuses an orphan, which carries no policy to run", () => {
    const refused = replayInput(entryOf(obligationRecord({ evaluationId: "ev-orphan" })));

    assert.deepStrictEqual(refused, {
      _tag: "NotReplayable",
      reason: "this row is an obligation outcome with no decision on it, so it carries no policy",
    });
  });
});

describe("baselineDiff", () => {
  const simulated = (outcome: EvaluationOutcome) => outcome;

  // E5.3
  it("reports a reconstruction that matches, and names the row it matched", () => {
    const entry = entryOf(decisionRecord({ evaluationId: "ev-91" }));
    const result = baselineDiff(entry, new Decided({ decision: allow({ evaluationId: "ev-2" }) }));

    assert.strictEqual(checked(result).evaluationId, "ev-91");
    assert.strictEqual(checked(result).comparison._tag, "Compared");
    assert.isUndefined(checked(result).caveat);
    assert.isTrue(matchesBaseline(result));
  });

  // E5.4
  it("names the node when a reconstruction does not match, with before and after", () => {
    const entry = entryOf(decisionRecord({ evaluationId: "ev-91" }));
    const result = baselineDiff(entry, new Decided({ decision: deny() }));
    const comparison = checked(result).comparison;

    if (comparison._tag !== "Compared") throw new Error("expected Compared");
    assert.deepStrictEqual(comparison.flipped?.path, []);
    assert.strictEqual(comparison.flipped?.policyTag, "HasPermission");
    assert.isTrue(comparison.flipped?.before);
    assert.isFalse(comparison.flipped?.after);
    assert.isFalse(matchesBaseline(result));
  });

  /**
   * E5.5. The logged run produced no trace at all, so there is nothing to
   * compare against — and reproducing the *outcome* is not evidence of
   * reproducing the evaluation. The caveat is what stops the row reading as a
   * confirmed match.
   */
  it("caveats a comparison against a row that failed", () => {
    const entry = entryOf(failedRecord({}));
    const result = baselineDiff(
      entry,
      new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) }),
    );

    assert.deepStrictEqual(checked(result).caveat, {
      _tag: "BaselineFailed",
      reason: "the logged evaluation failed, so it produced no trace to compare against",
    });
    // The two failures agree, so nothing *differs* — and it still must not read
    // as a match, because the record cannot attest to one.
    assert.strictEqual(checked(result).comparison._tag, "StillFailed");
    assert.isFalse(matchesBaseline(result));
  });

  it("does not compare against a withheld baseline, and says so (BEH-QD-909)", () => {
    const entry = entryOf(
      decisionRecord({ evaluationId: "ev-w", outcome: new Withheld({ kept: "Deny" }) }),
    );
    const result = baselineDiff(entry, new Decided({ decision: deny() }));

    assert.deepStrictEqual(result, {
      _tag: "NotCompared",
      evaluationId: "ev-w",
      caveat: {
        _tag: "BaselineWithheld",
        reason:
          "the logged record was withheld by its sink's redaction, so there is no trace to compare against",
      },
    });
    // Agreeing verdicts must not read as a match either: nothing was compared.
    assert.isFalse(matchesBaseline(result));
  });

  describe("a record whose resource was reduced is not compared (BEH-QD-907, ADR-QD-235)", () => {
    const erasedRow = (erased: DecisionRecord["erased"]) =>
      entryOf(decisionRecord({ evaluationId: "ev-e", resource: { title: "Plan" }, erased }));

    it("names what was erased and runs no comparison, whether the verdicts agree or not", () => {
      for (const simulated of [allow(), deny()]) {
        const result = baselineDiff(erasedRow({ resourceFields: 2, resourceId: 1 }), new Decided({ decision: simulated }));
        assert.deepStrictEqual(result, {
          _tag: "NotCompared",
          evaluationId: "ev-e",
          caveat: {
            _tag: "BaselineErased",
            reason:
              "the logged record had 2 resource fields and the resource id erased by its sink's redaction, so the replay's input is not the one it was decided on and nothing was compared",
          },
        });
        assert.isFalse(matchesBaseline(result));
      }
    });

    it("a record with only text erased still compares: the input is the original", () => {
      const result = baselineDiff(erasedRow({ text: 3, paths: ["meta.owner"] }), new Decided({ decision: allow() }));
      assert.strictEqual(result._tag, "Checked");
    });

    it("erasedInputOf words each class that changes the input, and nothing else", () => {
      assert.isUndefined(erasedInputOf(undefined));
      assert.isUndefined(erasedInputOf({ text: 1, paths: ["a"] }));
      assert.isUndefined(erasedInputOf({ resourceFields: 0 }));
      assert.strictEqual(erasedInputOf({ resourceFields: 1 }), "1 resource field");
      assert.strictEqual(erasedInputOf({ resourceId: 1 }), "the resource id");
      assert.strictEqual(
        erasedInputOf({ total: true, resourceFields: 2, resourceId: 1 }),
        "the whole record and 2 resource fields and the resource id",
      );
    });
  });

  it("reports a reconstruction that decided where the logged run broke", () => {
    const result = baselineDiff(
      entryOf(failedRecord({})),
      new Decided({ decision: allow() }),
    );

    assert.strictEqual(checked(result).comparison._tag, "Recovered");
    assert.isFalse(matchesBaseline(result));
  });

  it("reports a reconstruction that broke where the logged run decided", () => {
    const result = baselineDiff(
      entryOf(decisionRecord({})),
      new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) }),
    );

    assert.strictEqual(checked(result).comparison._tag, "BecameError");
    assert.isUndefined(checked(result).caveat);
    assert.isFalse(matchesBaseline(result));
  });

  /**
   * E5.7. `dehydrateDecisions` ships a reduced trace unless `includeTrace` is
   * set, so a hydrated row arrives with a root and no children. Diffing that
   * against a full reconstruction reports a shape change — which reads as
   * behavioural to anybody not told it is a disclosure boundary. The caveat
   * tells them, and `matchesBaseline` refuses to claim either way.
   */
  it("caveats a comparison against a trace that was truncated before it arrived", () => {
    const policy = allOf([hasPermission(read), hasRole("editor")]);
    const rootOnly: AllowingTrace = {
      policyTag: "AllOf",
      allowed: true,
      children: [],
      obligations: [],
    };
    const entry = entryOf(
      decisionRecord({
        evaluationId: "ev-91",
        policy,
        outcome: new Decided({ decision: allow({ trace: rootOnly }) }),
      }),
    );

    const result = baselineDiff(
      entry,
      new Decided({
        decision: allow({
          trace: {
            policyTag: "AllOf",
            allowed: true,
            obligations: [],
            children: [allowTrace, { ...allowTrace, policyTag: "HasRole" }],
          },
        }),
      }),
    );

    assert.deepStrictEqual(checked(result).caveat, {
      _tag: "TraceUndisclosed",
      reason:
        "the logged trace stops at the root, so any difference below it is a disclosure boundary rather than a change",
    });
    assert.isFalse(matchesBaseline(result));
  });

  /**
   * The near miss the caveat must not fire on: a genuine leaf also has no
   * children, and calling that "undisclosed" would put a warning on every
   * single-requirement policy in the log.
   */
  it("does not caveat a leaf policy, whose trace has no children to disclose", () => {
    const result = baselineDiff(
      entryOf(decisionRecord({})),
      new Decided({ decision: allow() }),
    );

    assert.isUndefined(checked(result).caveat);
    assert.isTrue(matchesBaseline(result));
  });

  it("is unavailable for an orphan", () => {
    const result = baselineDiff(
      entryOf(obligationRecord({})),
      new Decided({ decision: allow() }),
    );

    assert.deepStrictEqual(result, {
      _tag: "Unavailable",
      reason: "an orphan carries no decision to compare against",
    });
    assert.isFalse(matchesBaseline(result));
  });

  it("compares whatever it is given, decided or not", () => {
    assert.isFalse(matchesBaseline({ _tag: "Unavailable", reason: "anything" }));
    assert.strictEqual(
      verdictOfOutcome(simulated(new Decided({ decision: deny() }))),
      "Deny",
    );
  });

  it("a checked baseline carries its reading, decided once", () => {
    const entry = entryOf(decisionRecord({ evaluationId: "ev-91" }));

    assert.deepStrictEqual(checked(baselineDiff(entry, new Decided({ decision: allow() }))).reading, {
      matches: true,
      sentence: "matches — this reconstruction reproduces the logged decision",
    });

    const flipped = checked(baselineDiff(entry, new Decided({ decision: deny() }))).reading;
    assert.isFalse(flipped.matches);
    assert.isTrue(flipped.sentence.startsWith("differs"));
  });
});

/**
 * The end-to-end proof, and the workflow the module exists for: a real
 * evaluation is logged, the row is replayed, the reviewer supplies the grants
 * they believe the subject held, and the diff says whether that belief
 * reproduces what happened.
 *
 * **No live resolver takes part.** The record carries the trace, so the thing
 * to compare against is already in hand — which is why replay needs no capture
 * and no snapshot.
 */
describe("replay, reconstruct, and check — end to end", () => {
  const reader = role({ name: "reader", permissions: [read] });
  const policy = hasPermission(read);

  const logged = (subject: ReturnType<typeof fromRoles>): Effect.Effect<TimelineEntry> =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });

      yield* evaluate(policy).pipe(
        Effect.result,
        Effect.provide(
          Layer.mergeAll(
            portsLayer(),
            log.layer,
            currentSubjectLayer(subject),
            evaluationIdSequential("ev"),
          ),
        ),
      );

      const [record] = yield* log.snapshot;
      if (record === undefined) throw new Error("expected a record");
      return entryOf(record);
    });

  it.effect("confirms a reconstruction with the right grant", () =>
    Effect.gen(function* () {
      const entry = yield* logged(fromRoles({ id: "alice", roles: [reader] }));
      const seeded = replayable(replayInput(entry));

      // The reviewer's guess: the one grant the policy names. Everything else
      // the form left blank, because a record could not fill it.
      const rerun = yield* simulate(seeded.policy, {
        ...seeded.input,
        subject: { ...seeded.input.subject, permissions: ["doc:read"] },
      });

      const result = baselineDiff(entry, rerun);

      assert.strictEqual(verdictOfOutcome(rerun), "Allow");
      assert.isTrue(matchesBaseline(result), JSON.stringify(checked(result).comparison));
    }));

  it.effect("refutes a reconstruction with the wrong grant", () =>
    Effect.gen(function* () {
      const entry = yield* logged(fromRoles({ id: "alice", roles: [reader] }));
      const seeded = replayable(replayInput(entry));

      // The reviewer guessed a neighbouring permission. The verdict flips, and
      // the diff names the node it flipped at.
      const rerun = yield* simulate(seeded.policy, {
        ...seeded.input,
        subject: { ...seeded.input.subject, permissions: ["doc:write"] },
      });

      const result = baselineDiff(entry, rerun);

      assert.isFalse(matchesBaseline(result));
      const comparison = checked(result).comparison;
      if (comparison._tag !== "Compared") throw new Error("expected Compared");
      assert.deepStrictEqual(comparison.flipped?.path, []);
    }));

  it.effect("reproduces a logged denial exactly", () =>
    Effect.gen(function* () {
      const entry = yield* logged(fromRoles({ id: "bob", roles: [] }));
      const seeded = replayable(replayInput(entry));
      const rerun = yield* simulate(seeded.policy, seeded.input);

      assert.strictEqual(verdictOfOutcome(rerun), "Deny");
      assert.isTrue(matchesBaseline(baselineDiff(entry, rerun)));
    }));
});
