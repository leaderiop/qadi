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
import * as FastCheck from "fast-check";
import {
  allOf,
  anyOf,
  currentSubjectLayer,
  Decided,
  denyWhen,
  evaluate,
  EvaluationServicesNone,
  eq,
  fromRoles,
  hasAttribute,
  hasRelationship,
  hasRole,
  labeled,
  literal,
  not,
  obligation,
  obliged,
  permitWhen,
  role,
  rules,
  Withheld,
} from "@qadi/core";
import type { Decision, Policy } from "@qadi/core";
import { flattenTree, inspect } from "../../src/model/Inspect.ts";
import { WHY_NOT_BRANCH_BOUND, whyNot, whyNotOf, WhyNotBlocker } from "../../src/model/WhyNot.ts";
import type { WhyNot } from "../../src/model/WhyNot.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { decisionRecord, deny, failedRecord, obligationRecord } from "../helpers.ts";

const viewer = fromRoles({
  id: "alice",
  roles: [role({ name: "viewer", permissions: [] })],
  attributes: { dept: "sales" },
});

/** A real decision, with the trace the evaluator actually produced. */
const decide = (policy: Policy, resource?: Record<string, unknown>): Promise<Decision> =>
  Effect.runPromise(
    evaluate(policy, resource === undefined ? {} : { resource }).pipe(
      Effect.provide(Layer.mergeAll(currentSubjectLayer(viewer), EvaluationServicesNone)),
    ),
  );

const entryOf = (stored: ReturnType<typeof decisionRecord>): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline(), [stored]).entries;
  if (entry === undefined) throw new Error("the timeline kept no entry");
  return entry;
};

/** The recorded entry of one real evaluation of `policy` for the viewer. */
const recorded = async (
  policy: Policy,
  resource?: Record<string, unknown>,
): Promise<TimelineEntry> =>
  entryOf(
    decisionRecord({
      policy,
      outcome: new Decided({ decision: await decide(policy, resource) }),
    }),
  );

/** What a branch says, with its leaves as paths. */
const summarised = (reading: DeniedReading) =>
  reading.branches.map((b) => ({
    rank: b.rank,
    path: b.path,
    label: b.label,
    measured: b.measured,
    denied: b.denied.map((n) => n.path),
    neverAsked: b.neverAsked.map((n) => n.path),
    undetermined: b.undetermined.map((n) => n.path),
  }));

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

describe("whyNot reads a blocker apart from a branch", () => {
  it("a deny row that matched is a blocker, and the permit rows the table never reached are branches", async () => {
    const reading = denied(
      whyNot(
        await recorded(
          rules([denyWhen(hasRole("viewer")), permitWhen(hasRole("admin")), permitWhen(hasRole("editor"))], {
            combining: "DenyOverrides",
          }),
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, [
      WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "viewer" }),
    ]);
    assert.deepStrictEqual(summarised(reading), [
      { rank: 1, path: "$.1", label: "admin", measured: false, denied: [], neverAsked: ["$.1"], undetermined: [] },
      { rank: 2, path: "$.2", label: "editor", measured: false, denied: [], neverAsked: ["$.2"], undetermined: [] },
    ]);
  });

  it("permit rows that were asked and did not hold are measured branches, ordered by path", async () => {
    const reading = denied(
      whyNot(await recorded(rules([permitWhen(hasRole("editor")), permitWhen(hasRole("admin"))]))),
    );

    assert.deepStrictEqual(reading.blockers, []);
    assert.deepStrictEqual(summarised(reading), [
      { rank: 1, path: "$.0", label: "editor", measured: true, denied: ["$.0"], neverAsked: [], undetermined: [] },
      { rank: 2, path: "$.1", label: "admin", measured: true, denied: ["$.1"], neverAsked: [], undetermined: [] },
    ]);
  });

  it("a negated requirement that held is a blocker with the inner label, and there is no branch", async () => {
    const reading = denied(whyNot(await recorded(not(hasRole("viewer")))));

    assert.deepStrictEqual(reading.blockers, [WhyNotBlocker.NegatedHeld({ path: "$", label: "viewer" })]);
    assert.deepStrictEqual(reading.branches, []);
    assert.strictEqual(reading.omitted, 0);
  });

  it("a blocker inside a nested alternative is listed with its own path", async () => {
    const reading = denied(
      whyNot(await recorded(anyOf([hasRole("admin"), allOf([hasRole("viewer"), not(hasRole("viewer"))])]))),
    );

    assert.deepStrictEqual(reading.blockers, [WhyNotBlocker.NegatedHeld({ path: "$.1.1", label: "viewer" })]);
  });

  it("a deny row that could not be established is a blocker, and the permit rows after it are never-asked branches", async () => {
    // No relationship resolver is wired, so the deny row cannot be established and the table
    // refuses before any permit row runs (ADR-QD-214).
    const reading = denied(
      whyNot(
        await recorded(
          rules(
            [
              denyWhen(hasRelationship("blocked")),
              permitWhen(hasRole("reader")),
              permitWhen(hasRole("admin")),
            ],
            { combining: "DenyOverrides" },
          ),
          { id: "r1" },
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, [
      WhyNotBlocker.DenyRowUndetermined({ path: "$.0", label: "the subject is blocked of the resource" }),
    ]);
    assert.deepStrictEqual(summarised(reading), [
      { rank: 1, path: "$.1", label: "reader", measured: false, denied: [], neverAsked: ["$.1"], undetermined: [] },
      { rank: 2, path: "$.2", label: "admin", measured: false, denied: [], neverAsked: ["$.2"], undetermined: [] },
    ]);
  });

  it("an established deny row before an undetermined one is not a blocker, the undetermined one is", async () => {
    const reading = denied(
      whyNot(
        await recorded(
          rules([denyWhen(hasRole("banned")), denyWhen(hasRelationship("blocked")), permitWhen(hasRole("admin"))], {
            combining: "DenyOverrides",
          }),
          { id: "r1" },
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, [
      WhyNotBlocker.DenyRowUndetermined({ path: "$.1", label: "the subject is blocked of the resource" }),
    ]);
  });

  it("a matched deny row stops the table, so an undetermined one after it is never asked and not a blocker", async () => {
    // The evaluator cannot produce a table with both a matched and an undetermined deny row:
    // the first stops the walk, and the second is never reached.
    const reading = denied(
      whyNot(
        await recorded(
          rules([denyWhen(hasRole("viewer")), denyWhen(hasRelationship("blocked")), permitWhen(hasRole("admin"))], {
            combining: "DenyOverrides",
          }),
          { id: "r1" },
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, [WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "viewer" })]);
  });

  it("a deny row whose condition did not hold is neither a blocker nor a branch", async () => {
    const reading = denied(
      whyNot(await recorded(rules([denyWhen(hasRole("banned")), permitWhen(hasRole("admin"))]))),
    );

    assert.deepStrictEqual(reading.blockers, []);
    assert.deepStrictEqual(
      reading.branches.map((b) => b.path),
      ["$.1"],
    );
  });
});

describe("whyNot reads blockers only through denied nodes, and never into a Deny row", () => {
  /** An alternative that allows although its first child is a denied negation: `viewer` is held, so `not(viewer)` is denied. */
  const allowedThroughSecond = anyOf([not(hasRole("viewer")), hasRole("viewer")]);

  it("a denied negation inside an allowed anyOf under a denied allOf blocks nothing", async () => {
    const reading = denied(whyNot(await recorded(allOf([allowedThroughSecond, hasRole("zzz")]))));

    assert.deepStrictEqual(reading.blockers, []);
    assert.deepStrictEqual(
      reading.branches.map((b) => b.denied.map((n) => n.path)),
      [["$.1"]],
    );
  });

  it("a denied table lists its Deny row and reads no blocker inside its allowed permit rows", async () => {
    const reading = denied(
      whyNot(
        await recorded(
          rules([denyWhen(hasRole("viewer")), permitWhen(allowedThroughSecond)], { combining: "DenyOverrides" }),
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, [WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "viewer" })]);
  });

  it("a Deny row whose condition holds a denied negation is neither a blocker nor a place to read one", async () => {
    const reading = denied(
      whyNot(
        await recorded(
          rules([denyWhen(allOf([hasRole("viewer"), not(hasRole("viewer"))])), permitWhen(hasRole("admin"))]),
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, []);
    assert.deepStrictEqual(
      reading.branches.map((b) => b.path),
      ["$.1"],
    );
  });

  it("a permit row that was asked and held is never listed as a blocker beside the Deny row that overrode it", async () => {
    const reading = denied(
      whyNot(
        await recorded(
          rules([permitWhen(hasRole("viewer")), denyWhen(hasRole("viewer"))], { combining: "DenyOverrides" }),
        ),
      ),
    );

    assert.deepStrictEqual(reading.blockers, [WhyNotBlocker.DenyRowMatched({ path: "$.1", label: "viewer" })]);
  });
});

describe("whyNot never ranks a guess as close", () => {
  it("a branch with a leaf that could not be established reads measured false and follows every measured one", async () => {
    // No relationship resolver is wired, so the first part cannot be established (ADR-QD-214).
    const reading = denied(
      whyNot(await recorded(anyOf([hasRelationship("blocked"), hasRole("admin")]), { id: "r1" })),
    );

    assert.deepStrictEqual(summarised(reading), [
      { rank: 1, path: "$.1", label: "admin", measured: true, denied: ["$.1"], neverAsked: [], undetermined: [] },
      {
        rank: 2,
        path: "$.0",
        label: "the subject is blocked of the resource",
        measured: false,
        denied: [],
        neverAsked: [],
        undetermined: ["$.0"],
      },
    ]);
  });

  it("among the not fully measured, fewer denied leaves rank first, then fewer unknown ones, then the path", async () => {
    // The first alternative stops after its first denial, leaving one leaf never asked;
    // the second is a single requirement asked in full.
    const reading = denied(
      whyNot(
        await recorded(
          anyOf([allOf([hasRole("a"), hasRole("b"), hasRole("c")]), allOf([hasRole("d"), hasRole("e")]), hasRole("f")]),
        ),
      ),
    );

    assert.deepStrictEqual(
      reading.branches.map((b) => [b.rank, b.path, b.measured, b.denied.length, b.neverAsked.length]),
      [
        [1, "$.2", true, 1, 0],
        [2, "$.1", false, 1, 1],
        [3, "$.0", false, 1, 2],
      ],
    );
  });

  it("a part the trace never reached is never asked, not denied", async () => {
    const reading = denied(whyNot(await recorded(allOf([hasRole("a"), hasRole("b")]))));

    assert.deepStrictEqual(summarised(reading), [
      { rank: 1, path: "$", label: "all of", measured: false, denied: ["$.0"], neverAsked: ["$.1"], undetermined: [] },
    ]);
  });
});

describe("whyNot flattens nested alternatives", () => {
  it("an anyOf inside an anyOf lists the inner parts as branches, not the inner anyOf as one", async () => {
    const reading = denied(
      whyNot(await recorded(anyOf([hasRole("a"), anyOf([hasRole("b"), hasRole("c")])]))),
    );

    assert.deepStrictEqual(
      reading.branches.map((b) => [b.rank, b.path, b.label]),
      [
        [1, "$.0", "a"],
        [2, "$.1.0", "b"],
        [3, "$.1.1", "c"],
      ],
    );
  });

  it("a named and an obliged wrapper are read through, and an inner all keeps its leaves through them", async () => {
    const policy = anyOf([
      labeled("editors", obliged(obligation("audit"), allOf([labeled("is editor", hasRole("editor")), allOf([hasRole("admin")])]))),
    ]);
    const reading = denied(whyNot(await recorded(policy)));

    const tree = inspect(policy, (await decide(policy)).trace);
    const kinds = flattenTree(tree).map((n) => n.kind);
    assert.deepStrictEqual(kinds.slice(0, 3), ["Any", "Named", "Owing"]);
    assert.deepStrictEqual(
      reading.branches.map((b) => [b.path, b.label, b.denied.map((n) => n.label), b.neverAsked.map((n) => n.label)]),
      [["$.0.0.0", "all of", ["editor"], ["admin"]]],
    );
  });
});

describe("whyNot answers NotADenial for anything but a recorded denial", () => {
  it("an allow", async () => {
    assert.deepStrictEqual(whyNot(await recorded(hasRole("viewer"))), { _tag: "NotADenial", reason: "Allowed" });
  });

  it("a failed record", () => {
    assert.deepStrictEqual(whyNot(entryOf(failedRecord())), { _tag: "NotADenial", reason: "Failed" });
  });

  it("a withheld record", () => {
    const entry = entryOf(decisionRecord({ outcome: new Withheld({ kept: "Deny" }) }));
    assert.deepStrictEqual(whyNot(entry), { _tag: "NotADenial", reason: "Withheld" });
  });

  it("an orphan", () => {
    assert.deepStrictEqual(whyNot(entryOf(obligationRecord())), { _tag: "NotADenial", reason: "Orphan" });
  });
});

describe("whyNot on a trace that was not disclosed", () => {
  it("a denial whose trace stops at the root is Undisclosed, and lists no branch", () => {
    // A hydrated record ships a root and no children unless the server sent the trace.
    const entry = entryOf(
      decisionRecord({
        policy: anyOf([hasRole("a"), hasRole("b")]),
        outcome: new Decided({
          decision: deny({
            trace: {
              policyTag: "AnyOf",
              allowed: false,
              reason: "no part allowed",
              children: [],
              obligations: [],
            },
          }),
        }),
      }),
    );

    assert.deepStrictEqual(whyNot(entry), { _tag: "Undisclosed" });
  });
});

describe("whyNot bounds the list and says what it left out", () => {
  it("an anyOf of 60 denied requirements lists 50 branches, omits 10 and carries the bound", async () => {
    const parts = Array.from({ length: 60 }, (_, i) => hasRole(`r${i}`));
    const reading = denied(whyNot(await recorded(anyOf(parts))));

    assert.strictEqual(reading.branches.length, 50);
    assert.strictEqual(reading.omitted, 10);
    assert.strictEqual(reading.bound, 50);
    assert.strictEqual(reading.bound, WHY_NOT_BRANCH_BOUND);
    assert.deepStrictEqual(
      reading.branches.map((b) => b.rank),
      Array.from({ length: 50 }, (_, i) => i + 1),
    );
  });

  it("exactly the bound omits nothing", async () => {
    const parts = Array.from({ length: 50 }, (_, i) => hasRole(`r${i}`));
    const reading = denied(whyNot(await recorded(anyOf(parts))));

    assert.strictEqual(reading.branches.length, 50);
    assert.strictEqual(reading.omitted, 0);
  });
});

describe("whyNot over generated policies", () => {
  const names = ["a", "b", "c", "d"];
  const policyArb: FastCheck.Arbitrary<Policy> = FastCheck.letrec<{ policy: Policy }>((tie) => ({
    policy: FastCheck.oneof(
      { depthSize: "small", maxDepth: 4 },
      FastCheck.constantFrom(...names).map((n) => hasRole(n)),
      FastCheck.array(tie("policy"), { minLength: 1, maxLength: 4 }).map((ps) => anyOf(ps)),
      FastCheck.array(tie("policy"), { minLength: 1, maxLength: 4 }).map((ps) => allOf(ps)),
      tie("policy").map((p) => not(p)),
      FastCheck.array(FastCheck.tuple(FastCheck.boolean(), tie("policy")), { minLength: 1, maxLength: 3 }).map(
        (rows) => rules(rows.map(([permit, p]) => (permit ? permitWhen(p) : denyWhen(p)))),
      ),
    ),
  })).policy;
  const subjectArb = FastCheck.subarray(names);

  it("ranks are 1-based indices, measured branches come first, and no unreached node is called denied", () => {
    FastCheck.assert(
      FastCheck.property(policyArb, subjectArb, (policy, held) => {
        const subject = fromRoles({
          id: "alice",
          roles: held.map((name) => role({ name, permissions: [] })),
        });
        const decision = Effect.runSync(
          evaluate(policy).pipe(
            Effect.provide(Layer.mergeAll(currentSubjectLayer(subject), EvaluationServicesNone)),
          ),
        );
        const reading = whyNot(
          entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) })),
        );
        if (reading._tag !== "Denied") return;

        assert.deepStrictEqual(
          reading.branches.map((b) => b.rank),
          reading.branches.map((_, i) => i + 1),
        );
        const firstUnmeasured = reading.branches.findIndex((b) => !b.measured);
        if (firstUnmeasured !== -1) {
          assert.isTrue(reading.branches.slice(firstUnmeasured).every((b) => !b.measured));
        }
        for (const branch of reading.branches) {
          assert.isTrue(branch.denied.every((n) => n.status !== "NeverResolved"));
          assert.isTrue(branch.neverAsked.every((n) => n.status === "NeverResolved"));
          assert.strictEqual(
            branch.measured,
            branch.neverAsked.length === 0 && branch.undetermined.length === 0,
          );
        }
      }),
    );
  });
});

describe("whyNotOf", () => {
  it("reads the same ranking whyNot gives the timeline entry of that denial", async () => {
    const policy = anyOf([hasRole("nobody"), allOf([hasRole("viewer"), hasAttribute("dept", eq(literal("hr")))])]);
    const decision = await decide(policy);
    const entry = entryOf(decisionRecord({ policy, outcome: new Decided({ decision }) }));

    const timelineReading = whyNot(entry);
    assert.strictEqual(timelineReading._tag, "Denied");
    assert.isAbove(timelineReading._tag === "Denied" ? timelineReading.branches.length : 0, 1);
    assert.deepStrictEqual(whyNotOf(policy, decision.trace), timelineReading);
  });

  it("reads a trace that is not there as nothing was asked", async () => {
    const reading = whyNotOf(hasRole("nobody"), undefined);
    assert.strictEqual(reading._tag, "Denied");
    if (reading._tag === "Denied") assert.strictEqual(reading.branches[0]?.measured, false);
  });
});
