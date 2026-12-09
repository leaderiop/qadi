/**
 * JOB 4 ledger — E4.1 … E4.9.
 *
 * **Driven by real evaluations, not hand-built traces.** The whole claim of this
 * module is that `explain(policy)` and a `Trace` align index for index, and a
 * hand-built trace proves nothing about that — it proves only that the zip
 * agrees with whatever the test author assumed the evaluator does. So every
 * tree below comes out of `evaluate`.
 *
 * The load-bearing case is E4.1. A short-circuited node must read as
 * *unexamined*, never as denied: INV-QD-005 says a branch that is never reached
 * performs no lookup, and a reviewer who reads such a node as "denied"
 * concludes their policy rejected something it never looked at.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  allOf,
  anyOf,
  currentSubjectLayer,
  Decided,
  denyWhen,
  evaluate,
  EvaluationServicesNone,
  Failed,
  fromRoles,
  hasPermission,
  hasRelationship,
  hasRole,
  labeled,
  MissingResource,
  not,
  obligation,
  obliged,
  ObligationRecord,
  permission,
  permitWhen,
  role,
  rules,
  Withheld,
} from "@qadi/core";
import type {
  Combining,
  Decision,
  FieldStrategy,
  ObligationOutcome,
  Policy,
  RuleEffect,
  Trace,
} from "@qadi/core";
import {
  describeTracePath,
  flattenTree,
  inspect,
  inspectEntry,
  isNeverResolved,
  isTruncated,
  ObligationState,
  readOutcome,
  RecordOutcome,
  wayIn,
} from "../../src/model/Inspect.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import {
  chain,
  decisionRecord,
  failedRecord,
  obligationRecord,
  read,
} from "../helpers.ts";

const write = permission("doc", "write");
const reader = role({ name: "reader", permissions: [read] });
const alice = fromRoles({ id: "alice", roles: [reader] });

const services = EvaluationServicesNone;

/** A real decision, with the trace the evaluator actually produced. */
const decide = (policy: Policy): Promise<Decision> =>
  Effect.runPromise(
    evaluate(policy).pipe(
      Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), services)),
    ),
  );

const treeOf = async (policy: Policy): Promise<InspectNode> =>
  inspect(policy, (await decide(policy)).trace);

const at = (node: InspectNode, path: string): InspectNode | undefined =>
  flattenTree(node).find((n) => n.path === path);

describe("the shape of the tree", () => {
  it("a leaf is one node, addressed at the root", async () => {
    const tree = await treeOf(hasPermission(read));

    assert.strictEqual(tree.path, "$");
    assert.strictEqual(tree.kind, "Requirement");
    assert.strictEqual(tree.label, "doc:read");
    assert.strictEqual(tree.detail, "permission");
    assert.deepStrictEqual(tree.children, []);
  });

  it("addresses every node by its path from the root", async () => {
    const tree = await treeOf(allOf([hasPermission(read), hasRole("reader")]));

    assert.deepStrictEqual(
      flattenTree(tree).map((n) => n.path),
      ["$", "$.0", "$.1"],
    );
  });

  it("names the combining algorithm on a composite", async () => {
    const all = await treeOf(allOf([hasPermission(read)]));
    const any = await treeOf(anyOf([hasPermission(read)], { fieldStrategy: "Union" }));

    assert.deepStrictEqual([all.label, all.detail], ["all of", "Intersection"]);
    assert.deepStrictEqual([any.label, any.detail], ["any of", "Union"]);
  });

  // E4.4 — a wrapper is one trace child, so indices must not drift beneath it.
  it("a Labeled wrapper carries its name and one child", async () => {
    const tree = await treeOf(labeled("can read", hasPermission(read)));

    assert.strictEqual(tree.kind, "Named");
    assert.strictEqual(tree.label, "can read");
    assert.strictEqual(tree.detail, "named");
    assert.strictEqual(tree.children.length, 1);
    assert.strictEqual(tree.children[0]?.label, "doc:read");
    assert.strictEqual(tree.children[0]?.status, "Allowed");
  });

  it("an Obliged wrapper names the duty and one child", async () => {
    const tree = await treeOf(obliged(obligation("audit"), hasPermission(read)));

    assert.strictEqual(tree.kind, "Owing");
    assert.strictEqual(tree.label, "obliged");
    assert.strictEqual(tree.detail, "audit");
    assert.strictEqual(tree.children.length, 1);
  });

  it("a rule table names its rows' effects", async () => {
    const tree = await treeOf(
      rules([permitWhen(hasRole("nobody")), denyWhen(hasPermission(read))], {
        combining: "DenyOverrides",
      }),
    );

    assert.strictEqual(tree.kind, "Table");
    assert.strictEqual(tree.label, "rules");
    assert.strictEqual(tree.detail, "DenyOverrides");
    assert.deepStrictEqual(
      tree.children.map((c) => c.effect),
      ["Permit", "Deny"],
    );
  });

  it("a leaf outside a table has no effect", async () => {
    assert.isUndefined((await treeOf(hasPermission(read))).effect);
  });
});

describe("a fieldStrategy or combining outside its closed union (ADR-QD-092, CCR-QD-183)", () => {
  // Built in process via `JSON.parse` (no `as`); decode rejects every one, so
  // only a policy assembled in code can carry them. The detail must say the
  // value is outside the union and evaluated fail-closed, not show `Xor` beside
  // `Intersection` as though it were a fourth strategy.
  const RAW: ReadonlyArray<string> = [
    "Xor",
    "toString",
    "constructor",
    "__proto__",
    "hasOwnProperty",
    "",
  ];
  const outside = (raw: string) =>
    `${JSON.stringify(raw)} (outside the union, evaluated fail-closed)`;

  it("names an unknown fieldStrategy verbatim and says how it is evaluated", async () => {
    for (const raw of RAW) {
      const fieldStrategy: FieldStrategy = JSON.parse(JSON.stringify(raw));
      const all = await treeOf(allOf([hasPermission(read), hasRole("reader")], { fieldStrategy }));
      const any = await treeOf(anyOf([hasPermission(read)], { fieldStrategy }));
      assert.deepStrictEqual([all.label, all.detail], ["all of", outside(raw)], raw);
      assert.deepStrictEqual([any.label, any.detail], ["any of", outside(raw)], raw);
    }
  });

  it("a null in a policy built by hand is shown as null, not as an object", () => {
    // The smart constructors read `null` as absent; a literal does not.
    const fieldStrategy: FieldStrategy = JSON.parse("null");
    const policy: Policy = { _tag: "AllOf", policies: [hasPermission(read)], fieldStrategy };
    assert.strictEqual(
      inspect(policy, undefined).detail,
      "null (outside the union, evaluated fail-closed)",
    );
  });

  it("names an unknown combining verbatim and says how it is evaluated", async () => {
    for (const raw of RAW) {
      const combining: Combining = JSON.parse(JSON.stringify(raw));
      const tree = await treeOf(rules([permitWhen(hasPermission(read))], { combining }));
      assert.deepStrictEqual([tree.label, tree.detail], ["rules", outside(raw)], raw);
    }
  });

  it("a value that is not a string is shown as itself, and an object is named", () => {
    const cases: ReadonlyArray<readonly [string, string]> = [
      ["42", "42"],
      ["true", "true"],
      ["{}", "an object"],
    ];
    for (const [json, shown] of cases) {
      const fieldStrategy: FieldStrategy = JSON.parse(json);
      const tree = inspect(allOf([hasPermission(read)], { fieldStrategy }), undefined);
      assert.strictEqual(tree.detail, `${shown} (outside the union, evaluated fail-closed)`, json);
    }
  });
});

describe("status", () => {
  it("an allowing leaf is Allowed and a denying one is Denied", async () => {
    assert.strictEqual((await treeOf(hasPermission(read))).status, "Allowed");
    assert.strictEqual((await treeOf(hasPermission(write))).status, "Denied");
  });

  it("carries the denial's reason", async () => {
    const tree = await treeOf(hasPermission(write));
    assert.isDefined(tree.reason);
  });

  /**
   * E4.1 — the case this module exists for.
   *
   * `allOf` short-circuits, so the second child is never evaluated and the
   * trace has one child where the explanation has two.
   */
  it("a short-circuited branch is NeverResolved, not Denied", async () => {
    const tree = await treeOf(allOf([hasPermission(write), hasPermission(read)]));

    assert.strictEqual(tree.status, "Denied");
    assert.strictEqual(tree.children[0]?.status, "Denied");
    // Never examined. Reading this as a denial would tell a reviewer their
    // policy rejected something it never looked at.
    assert.strictEqual(tree.children[1]?.status, "NeverResolved");
    assert.isTrue(isNeverResolved(tree.children[1] ?? tree));
  });

  /**
   * JOB 5's E5.7, pinned where the function lives.
   *
   * `dehydrateDecisions` ships a reduced trace unless `includeTrace` is set, so
   * a hydrated decision arrives with a root and no children — a **disclosure
   * boundary**, not an evaluation that stopped. It is distinguishable from
   * short-circuiting because a composite that short-circuits always evaluates
   * at least its first child, and the three cases below are exactly the ones a
   * looser predicate would confuse it with.
   */
  it("tells a truncated trace from every other shape that has unresolved children", async () => {
    const policy = allOf([hasPermission(read), hasPermission(read)]);

    // Root resolved, every child unexamined: only truncation produces this.
    assert.isTrue(
      isTruncated(
        inspect(policy, {
          policyTag: "AllOf",
          allowed: true,
          children: [],
          obligations: [],
        }),
      ),
    );

    // A failed evaluation has no trace at all, so the *root* is unresolved too.
    // Calling that undisclosed would blame a disclosure decision for an outage.
    assert.isFalse(isTruncated(inspect(policy, undefined)));

    // A leaf has no children to disclose, and warning on every
    // single-requirement policy in the log would be worse than saying nothing.
    assert.isFalse(isTruncated(await treeOf(hasPermission(read))));

    // Short-circuiting leaves the *first* child resolved.
    assert.isFalse(isTruncated(await treeOf(allOf([hasPermission(write), hasPermission(read)]))));
  });

  it("anyOf short-circuits after the first allow", async () => {
    const tree = await treeOf(anyOf([hasPermission(read), hasPermission(write)]));

    assert.strictEqual(tree.status, "Allowed");
    assert.strictEqual(tree.children[0]?.status, "Allowed");
    assert.strictEqual(tree.children[1]?.status, "NeverResolved");
  });

  it("everything beneath a short-circuited node is unexamined too", async () => {
    const tree = await treeOf(
      allOf([
        hasPermission(write),
        allOf([hasPermission(read), labeled("deep", hasPermission(read))]),
      ]),
    );

    const skipped = flattenTree(tree).filter((n) => n.path.startsWith("$.1"));
    assert.strictEqual(skipped.length, 4);
    assert.isTrue(skipped.every(isNeverResolved));
  });

  /**
   * E4.3 — a rule table's first diagnostic question is *which row hit*, and
   * ADR-QD-023 is why the trace carries a reason even when it allows.
   */
  it("a rule table names the row that decided, in both directions", async () => {
    const permitted = await treeOf(
      rules([permitWhen(hasRole("nobody")), permitWhen(hasPermission(read))]),
    );
    assert.include(permitted.reason ?? "", "rules[1]");

    const refused = await treeOf(
      rules([permitWhen(hasRole("nobody")), denyWhen(hasPermission(read))], {
        combining: "DenyOverrides",
      }),
    );
    assert.include(refused.reason ?? "", "rules[1]");
  });

  // E4.2 — the one place where a child's status and its parent's disagree by
  // design.
  it("a Not denies while its child allowed, and both are shown truthfully", async () => {
    const tree = await treeOf(not(hasPermission(read)));

    assert.strictEqual(tree.kind, "Negated");
    assert.strictEqual(tree.label, "not");
    assert.strictEqual(tree.status, "Denied");
    assert.strictEqual(tree.children[0]?.status, "Allowed");
    // The predicate must discriminate, not merely be callable: a node that was
    // examined and denied is emphatically not an unexamined one.
    assert.isFalse(isNeverResolved(tree));
    assert.isFalse(isNeverResolved(tree.children[0] ?? tree));
  });

  it("a Not allows while its child denied", async () => {
    const tree = await treeOf(not(hasPermission(write)));

    assert.strictEqual(tree.status, "Allowed");
    assert.strictEqual(tree.children[0]?.status, "Denied");
  });
});

describe("fields and duties", () => {
  // E4.5 — the direction of this error matters.
  it("undefined visibleFields is the top of the lattice, not an empty grant", async () => {
    const tree = await treeOf(hasPermission(read));

    // A renderer showing an empty list here understates "every field" into
    // "no fields", which is the direction a reviewer would act on.
    assert.isUndefined(tree.visibleFields);
    assert.strictEqual(tree.status, "Allowed");
  });

  it("a narrowing leaf reports what it narrows to, and what stayed visible", async () => {
    const tree = await treeOf(hasPermission(read, { fields: ["id", "title"] }));

    assert.deepStrictEqual(tree.restrictsFields, ["id", "title"]);
    assert.deepStrictEqual(tree.visibleFields, ["id", "title"]);
  });

  it("a leaf that narrows nothing says so", async () => {
    assert.isUndefined((await treeOf(hasPermission(read))).restrictsFields);
  });

  it("a path-aware spec carries through unchanged — it's an opaque string, not parsed here", async () => {
    const tree = await treeOf(hasPermission(read, { fields: ["id", "address.street", "contact.*"] }));

    assert.deepStrictEqual(tree.restrictsFields, ["id", "address.street", "contact.*"]);
  });

  it("an allowed obliged node carries its duty", async () => {
    const tree = await treeOf(obliged(obligation("audit"), hasPermission(read)));

    assert.deepStrictEqual(tree.obligations.map((o) => o.id), ["audit"]);
  });

  // E4.6 — ADR-QD-019's "defensible rather than silent".
  it("a duty an enclosing Not discarded is still visible on the node that owed it", async () => {
    const tree = await treeOf(not(obliged(obligation("audit"), hasPermission(read))));

    // The decision carries none — the `Not` dropped them — but the reviewer can
    // still see which node owed what.
    assert.deepStrictEqual(tree.obligations, []);
    assert.deepStrictEqual(tree.children[0]?.obligations.map((o) => o.id), ["audit"]);
  });

  it("an unresolved node owes nothing rather than undefined", async () => {
    const tree = await treeOf(allOf([hasPermission(write), obliged(obligation("x"), hasPermission(read))]));

    assert.deepStrictEqual(tree.children[1]?.obligations, []);
  });
});

describe("inspectEntry", () => {
  const fold = (records: ReadonlyArray<Parameters<typeof ingestAll>[1][number]>) =>
    ingestAll(emptyTimeline(), records);

  it("builds the tree from the row's own policy and trace", async () => {
    const policy = allOf([hasPermission(read), hasPermission(write)]);
    const decision = await decide(policy);
    const timeline = fold([
      decisionRecord({
        evaluationId: "a",
        at: 100,
        policy,
        outcome: new Decided({ decision }),
      }),
    ]);

    const node = inspectEntry(timeline.entries[0] ?? fail());

    // The record carries the policy precisely so this is reachable: a
    // `Decision` alone has only `trace.policyTag`, a string, so before
    // BEH-QD-183 the explanation of a denial was unreachable from the denial.
    assert.strictEqual(node?.kind, "All");
    assert.deepStrictEqual(node?.children.map((c) => c.label), ["doc:read", "doc:write"]);
    assert.strictEqual(node?.status, "Denied");
  });

  // E4.7 — the inversion this guards against is the worst one available.
  it("a failed evaluation has no tree at all, not an empty one", () => {
    const timeline = fold([failedRecord({ evaluationId: "e", at: 100 })]);

    // An empty requirement tree reads as "no requirements", which reads as
    // "allowed". Returning nothing forces the caller to render an error panel.
    assert.isUndefined(inspectEntry(timeline.entries[0] ?? fail()));
  });

  it("a withheld record has no tree at all, not an empty one (BEH-QD-909)", () => {
    const timeline = fold([
      decisionRecord({ evaluationId: "w", at: 100, outcome: new Withheld({ kept: "Allow" }) }),
    ]);

    assert.isUndefined(inspectEntry(timeline.entries[0] ?? fail()));
  });

  it("an orphaned outcome has no tree", () => {
    const timeline = fold([obligationRecord({ evaluationId: "ghost", at: 100 })]);
    assert.isUndefined(inspectEntry(timeline.entries[0] ?? fail()));
  });
});

describe("readOutcome (ARCH-67)", () => {
  const report = (outcome: ObligationOutcome) =>
    new ObligationRecord({ evaluationId: "a", at: 2, outcome, obligationIds: ["audit"] });
  const error = new MissingResource({ attribute: "doc.owner" });
  const failed = new Failed({ error });

  it("a failed evaluation reads as Failed, carrying its error, and owes nothing", () => {
    assert.deepStrictEqual(
      readOutcome(hasPermission(read), failed, undefined),
      RecordOutcome.Failed({ error, obligation: ObligationState.NoneOwed() }),
    );
  });

  it("a withheld record reads as Withheld, carrying what it kept, with no tree (BEH-QD-909)", () => {
    assert.deepStrictEqual(
      readOutcome(hasPermission(read), new Withheld({ kept: "Deny" }), undefined),
      RecordOutcome.Withheld({ kept: "Deny", obligation: ObligationState.NoneOwed() }),
    );
  });

  it("a report on a withheld record is carried, not dropped (BEH-QD-909)", () => {
    assert.deepStrictEqual(
      readOutcome(hasPermission(read), new Withheld({ kept: "MissingResource" }), report("Discharged")),
      RecordOutcome.Withheld({
        kept: "MissingResource",
        obligation: ObligationState.Reported({ outcome: "Discharged" }),
      }),
    );
  });

  it("a report on a failed evaluation is carried, not dropped", () => {
    assert.deepStrictEqual(
      readOutcome(hasPermission(read), failed, report("HandlerFailed")),
      RecordOutcome.Failed({ error, obligation: ObligationState.Reported({ outcome: "HandlerFailed" }) }),
    );
  });

  it("a denial reads as Denied, carrying the inspected tree, and owes nothing", async () => {
    const policy = hasPermission(write);
    const decision = await decide(policy);

    assert.deepStrictEqual(
      readOutcome(policy, new Decided({ decision }), undefined),
      RecordOutcome.Denied({ tree: inspect(policy, decision.trace), obligation: ObligationState.NoneOwed() }),
    );
  });

  it("a report on a denial is carried", async () => {
    const policy = hasPermission(write);
    const decision = await decide(policy);

    assert.deepStrictEqual(
      readOutcome(policy, new Decided({ decision }), report("Discharged")).obligation,
      ObligationState.Reported({ outcome: "Discharged" }),
    );
  });

  it("an allow reads as Allowed, carrying the tree, its fields and its duties", async () => {
    const audit = obligation("audit");
    const policy = obliged(audit, hasPermission(read, { fields: ["id", "title"] }));
    const decision = await decide(policy);

    assert.deepStrictEqual(
      readOutcome(policy, new Decided({ decision }), undefined),
      RecordOutcome.Allowed({
        tree: inspect(policy, decision.trace),
        fields: ["id", "title"],
        duties: [audit],
        obligation: ObligationState.Unreported(),
      }),
    );
  });

  it("an allow's undefined fields stay undefined: every field, not none (INV-QD-004)", async () => {
    const policy = hasPermission(read);
    const decision = await decide(policy);

    assert.deepStrictEqual(
      readOutcome(policy, new Decided({ decision }), undefined),
      RecordOutcome.Allowed({
        tree: inspect(policy, decision.trace),
        fields: undefined,
        duties: [],
        obligation: ObligationState.NoneOwed(),
      }),
    );
  });

  it("an allow whose duties were reported reads Reported with the gate's outcome", async () => {
    const policy = obliged(obligation("audit"), hasPermission(read));
    const decision = await decide(policy);

    assert.deepStrictEqual(
      readOutcome(policy, new Decided({ decision }), report("Refused")).obligation,
      ObligationState.Reported({ outcome: "Refused" }),
    );
  });

  it("a report on an allow that listed no duties is still Reported", async () => {
    const policy = hasPermission(read);
    const decision = await decide(policy);

    assert.deepStrictEqual(
      readOutcome(policy, new Decided({ decision }), report("NotRequired")).obligation,
      ObligationState.Reported({ outcome: "NotRequired" }),
    );
  });
});

describe("a trace that was not disclosed", () => {
  // E4.8 — a disclosure boundary, not a defect.
  it("no trace at all makes the whole tree unexamined", () => {
    const tree = inspect(allOf([hasPermission(read), hasPermission(write)]), undefined);

    // A dehydrated payload ships a reduced trace unless `includeTrace` is set.
    // The honest rendering is "not disclosed" everywhere — never a fabricated
    // verdict, and never an empty tree.
    assert.isTrue(flattenTree(tree).every(isNeverResolved));
    assert.strictEqual(flattenTree(tree).length, 3);
  });

  it("a trace whose children were dropped leaves the parent's own verdict intact", () => {
    const reduced: Trace = {
      policyTag: "AllOf",
      allowed: true,
      children: [],
      obligations: [],
    };
    const tree = inspect(allOf([hasPermission(read), hasPermission(write)]), reduced);

    assert.strictEqual(tree.status, "Allowed");
    assert.isTrue(tree.children.every(isNeverResolved));
  });
});

describe("depth", () => {
  // E4.9 — the evaluator bounds at 64 by default; the renderer must survive it.
  it("a deeply nested policy builds without exhausting the stack", async () => {
    let policy: Policy = hasPermission(read);
    for (let i = 0; i < 50; i += 1) policy = allOf([policy]);

    const tree = await treeOf(policy);
    assert.strictEqual(flattenTree(tree).length, 51);
    assert.strictEqual(at(tree, "$" + ".0".repeat(50))?.label, "doc:read");
  });
});

describe("stack safety — a caller-held policy of any nesting depth (ARCH-02 C3d)", () => {
  const n = 100_000;

  it("inspect over a 100k-deep chain is all NeverResolved, addressed `$`, `$.0`, `$.0.0`, …", () => {
    const tree = inspect(chain(not, n, hasRole("a")), undefined);
    let depth = 0;
    let node: InspectNode | undefined = tree;
    while (node !== undefined) {
      assert.strictEqual(node.status, "NeverResolved");
      // The length, not the content: comparing every path as text would flatten
      // 100k ropes of up to 200k characters each.
      assert.strictEqual(node.path.length, 1 + 2 * depth);
      depth += 1;
      node = node.children[0];
    }
    assert.strictEqual(depth, n + 1);
  }, 60_000);

  it("flattenTree lists a 100k-deep chain in pre-order", () => {
    const tree = inspect(chain(not, n, hasRole("a")), undefined);
    const flat = flattenTree(tree);
    assert.strictEqual(flat.length, n + 1);
    assert.strictEqual(flat[0], tree);
    assert.strictEqual(flat[1]?.path.length, 3);
    assert.strictEqual(flat[n]?.path.length, 1 + 2 * n);
  }, 60_000);

  it("flattenTree keeps siblings in order, parents before children", () => {
    const tree = inspect(allOf([allOf([hasRole("a"), hasRole("b")]), hasRole("c")]), undefined);
    assert.deepStrictEqual(
      flattenTree(tree).map((node) => node.path),
      ["$", "$.0", "$.0.0", "$.0.1", "$.1"],
    );
  }, 60_000);
});

const fail = (): never => {
  throw new Error("expected a timeline entry");
};

describe("describeTracePath (ARCH-22)", () => {
  it("words the root as a place and every other path as the node key", () => {
    assert.strictEqual(describeTracePath([]), "the root");
    assert.strictEqual(describeTracePath([1, 0]), "$.1.0");
  });
});

/**
 * Every value outside the closed union a rule's effect can hold in process, as JSON text, or
 * `undefined` for one left out. Decode rejects each of them (ADR-QD-006), so only a policy built
 * in code carries one; each is built through `JSON.parse`, never a cast.
 */
const OUTSIDE_EFFECTS: ReadonlyArray<string | undefined> = [
  '"Xor"',
  '"deny"',
  '""',
  '"toString"',
  '"constructor"',
  '"__proto__"',
  '"hasOwnProperty"',
  "42",
  "true",
  "{}",
  "null",
  undefined,
  '"permit"',
];

const effectFrom = (json: string | undefined): RuleEffect => {
  const held: { readonly effect: RuleEffect } = JSON.parse(
    json === undefined ? "{}" : `{"effect":${json}}`,
  );
  return held.effect;
};

describe("an undetermined denial is read from the trace's mark (ADR-QD-214)", () => {
  // No relationship resolver is wired, so the deny row's condition cannot be established and
  // the table refuses before the permit row that would have allowed `alice`.
  const memberTable = rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("reader"))], {
    combining: "DenyOverrides",
  });
  const decideOn = (policy: Policy): Promise<Decision> =>
    Effect.runPromise(
      evaluate(policy, { resource: { id: "r1", ownerId: "bob" } }).pipe(
        Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), services)),
      ),
    );

  it("marks the table and the deny row, and not the permit row that never ran", async () => {
    const decision = await decideOn(memberTable);
    const tree = inspect(memberTable, decision.trace);

    assert.strictEqual(tree.status, "Denied");
    assert.isTrue(tree.undetermined);
    assert.strictEqual(tree.children[0]?.status, "Denied");
    assert.isTrue(tree.children[0]?.undetermined);
    assert.isFalse(tree.children[1]?.undetermined);
  });

  it("reads the field, not the reason", async () => {
    const decision = await decideOn(memberTable);
    assert.isTrue(inspect(memberTable, { ...decision.trace, reason: "refused" }).undetermined);
    const { undetermined: _dropped, ...unmarked } = decision.trace;
    assert.isFalse(
      inspect(memberTable, { ...unmarked, reason: "could not be established" }).undetermined,
    );
  });

  it("an established denial is not marked anywhere", async () => {
    const tree = await treeOf(allOf([hasPermission(write), hasPermission(read)]));
    assert.strictEqual(tree.status, "Denied");
    assert.isTrue(flattenTree(tree).every((n) => !n.undetermined));
  });

  it("an allow and a tree with no trace are not marked", async () => {
    assert.isFalse((await treeOf(hasPermission(read))).undetermined);
    assert.isTrue(flattenTree(inspect(memberTable, undefined)).every((n) => !n.undetermined));
  });
});

describe("a rule effect outside its closed union is shown as Deny (ADR-QD-213)", () => {
  for (const json of OUTSIDE_EFFECTS) {
    it(`a row whose effect is ${json ?? "undefined"} is shown as the Deny the walk decided it as`, async () => {
      const tree = await treeOf(
        rules([{ condition: hasPermission(read), effect: effectFrom(json) }]),
      );
      assert.strictEqual(tree.children[0]?.effect, "Deny");
    });
  }
});

describe("wayIn", () => {
  const wayOf = async (policy: Policy) => wayIn(await treeOf(policy)).map((node) => node.path);

  it("a leaf is its own way in", async () => {
    assert.deepStrictEqual(await wayOf(hasPermission(read)), ["$"]);
  });

  it("goes into the first allowing part of an Any, past a denied one", async () => {
    assert.deepStrictEqual(await wayOf(anyOf([hasRole("nobody"), hasPermission(read)])), ["$", "$.1"]);
  });

  it("goes into the first allowing Permit row of a table, never a Deny row that held", async () => {
    const permitted = rules([permitWhen(hasRole("nobody")), permitWhen(hasPermission(read))]);
    assert.deepStrictEqual(await wayOf(permitted), ["$", "$.1"]);
    // The first allowing row is a Deny row, which is a blocker and no way in: the next allowing Permit row is.
    const behindDeny = rules([denyWhen(hasPermission(read)), permitWhen(hasPermission(read))], { combining: "PermitOverrides" });
    assert.deepStrictEqual(await wayOf(behindDeny), ["$", "$.1"]);
  });

  it("goes through a name and a duty to what they wrap", async () => {
    const wrapped = labeled("gate", obliged(obligation("audit"), hasPermission(read)));
    const tree = await treeOf(wrapped);
    assert.deepStrictEqual(
      wayIn(tree).map((node) => [node.kind, node.path]),
      [
        ["Named", "$"],
        ["Owing", "$.0"],
        ["Requirement", "$.0.0"],
      ],
    );
  });

  it("stops at an All, a Not and a node with no allowing way", async () => {
    assert.deepStrictEqual(await wayOf(allOf([hasPermission(read), hasRole("reader")])), ["$"]);
    assert.deepStrictEqual(await wayOf(not(hasRole("nobody"))), ["$"]);
    assert.deepStrictEqual(await wayOf(anyOf([hasRole("nobody"), hasRole("nobody-either")])), ["$"]);
  });

  it("starts at the root and ends at the node the diff reads", async () => {
    const tree = await treeOf(anyOf([hasPermission(read), hasRole("reader")]));
    const way = wayIn(tree);
    assert.strictEqual(way[0], tree);
    assert.strictEqual(way[way.length - 1]?.path, "$.0");
  });
});
