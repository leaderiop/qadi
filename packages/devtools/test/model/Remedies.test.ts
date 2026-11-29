/**
 * JOB 4 ledger — the strengthening half.
 *
 * Two properties, and the second is the one worth the module. First, the
 * candidates are exactly the requirements the policy names, once each, minus
 * the ones already met. Second — and this is where a wrong answer is worse than
 * no answer — **a synthesised value must actually satisfy the matcher it came
 * from**. So every witness here is checked against `evaluateMatcher`, the same
 * function the evaluator runs, rather than against this file's idea of what the
 * matcher means.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  allOf,
  anyOf,
  contains,
  denyWhen,
  dominates,
  eq,
  everyMatch,
  exists,
  evaluateMatcher,
  fieldMatch,
  gte,
  hasActed,
  hasAction,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  hasSignature,
  inArray,
  judgeMatcher,
  labeled,
  literal,
  lt,
  makeSubjectId,
  neq,
  not,
  obligation,
  obliged,
  permission,
  permitWhen,
  resource,
  rules,
  size,
  someMatch,
  subject,
  subjectId,
} from "@qadi/core";
import type { Matcher, MatcherContext, RuleEffect } from "@qadi/core";
import { remedyEdits, satisfyingValue } from "../../src/model/Remedies.ts";
import { NO_CUSTOM_PREDICATE_FIELD } from "../../src/model/SimulationFields.ts";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { chain } from "../helpers.ts";

const alice: SimulationInput = {
  subject: { id: "alice", attributes: { dept: "legal", tier: 3 } },
  action: "read",
  resource: { id: "doc-1", owner: "alice" },
};

const labels = (policy: Parameters<typeof remedyEdits>[0], input = alice) =>
  remedyEdits(policy, input).edits.map((e) => e.label);

/**
 * The evaluator's own view of `alice`, so a witness can be checked against
 * `evaluateMatcher` rather than against an assertion that restates the matcher.
 */
const context: MatcherContext = {
  subject: alice.subject.attributes ?? {},
  subjectId: makeSubjectId(alice.subject.id),
  resource: alice.resource,
  action: alice.action,
};

/** Asserts the synthesised value is one the evaluator would accept. */
const witnesses = (matcher: Matcher) => {
  const found = satisfyingValue(matcher, alice);
  if (found._tag !== "Value") throw new Error(`unsynthesisable: ${found.reason}`);
  assert.isTrue(
    evaluateMatcher(matcher, found.value, context),
    `synthesised ${JSON.stringify(found.value)} does not satisfy the matcher`,
  );
  return found.value;
};

const declines = (matcher: Matcher): string => {
  const found = satisfyingValue(matcher, alice);
  if (found._tag !== "Unsynthesisable") {
    throw new Error(`expected no witness, got ${JSON.stringify(found.value)}`);
  }
  return found.reason;
};

describe("satisfyingValue — every witness satisfies its own matcher", () => {
  it("reads a literal comparison straight back", () => {
    assert.strictEqual(witnesses(eq(literal("legal"))), "legal");
  });

  it("passes an object literal through by reference, because Eq compares with ===", () => {
    const value = { nested: true };

    assert.strictEqual(witnesses(eq(literal(value))), value);
  });

  it("resolves the three references the input can answer", () => {
    assert.strictEqual(witnesses(eq(subjectId())), "alice");
    assert.strictEqual(witnesses(eq(subject("dept"))), "legal");
    assert.strictEqual(witnesses(eq(resource("owner"))), "alice");
  });

  it("resolves the action when the check names one", () => {
    assert.strictEqual(witnesses(eq({ _tag: "ActionRef" })), "read");
  });

  it("declines when the check names no action", () => {
    const found = satisfyingValue(eq({ _tag: "ActionRef" }), { subject: { id: "alice" } });

    assert.deepStrictEqual(found, {
      _tag: "Unsynthesisable",
      reason: "the check names no action",
    });
  });

  it("declines a reference to a path nothing holds", () => {
    assert.strictEqual(declines(eq(subject("absent"))), "nothing at subject path absent");
    assert.strictEqual(declines(eq(resource("absent"))), "nothing at resource path absent");
  });

  it("walks a dot-path", () => {
    const nested: SimulationInput = {
      subject: { id: "alice", attributes: { profile: { region: "eu" } } },
    };
    const found = satisfyingValue(eq(subject("profile.region")), nested);

    assert.deepStrictEqual(found, { _tag: "Value", value: "eu" });
  });

  it("produces a distinct value for Neq", () => {
    assert.strictEqual(witnesses(neq(literal("legal"))), null);
    // `null` would not be distinct from `null`, so the fallback has to differ.
    assert.strictEqual(witnesses(neq(literal(null))), false);
  });

  it("declines Neq when the reference itself cannot be resolved", () => {
    assert.strictEqual(declines(neq(subject("absent"))), "nothing at subject path absent");
  });

  it("answers Dominates with the label itself, which dominates itself", () => {
    const label = { level: 3, compartments: ["fin"] };

    assert.strictEqual(witnesses(dominates(literal(label))), label);
  });

  it("declines Dominates against something that is not a label", () => {
    assert.strictEqual(
      declines(dominates(literal("secret"))),
      "`dominates` compares security labels and this reference is not one",
    );
  });

  it("takes the first member of an In", () => {
    assert.strictEqual(witnesses(inArray(["legal", "ops"])), "legal");
  });

  it("declines an empty In, which accepts nothing at all", () => {
    assert.strictEqual(declines(inArray([])), "an empty `in` accepts nothing");
  });

  it("answers Exists with a value that is neither undefined nor null", () => {
    assert.strictEqual(witnesses(exists()), true);
  });

  it("answers Gte with the bound and Lt with one below it", () => {
    assert.strictEqual(witnesses(gte(5)), 5);
    assert.strictEqual(witnesses(lt(5)), 4);
  });

  // BEH-QD-223: a synthesised value must actually satisfy the matcher it came
  // from. `m.value - 1` is not that witness once float rounding swallows the
  // subtraction (a huge finite threshold) or the threshold has no predecessor
  // at all (`Infinity`, `NaN`) — those must decline rather than offer a value
  // that silently fails to match.
  it("declines Lt for thresholds with no synthesisable predecessor", () => {
    assert.strictEqual(
      declines(lt(Number.MAX_VALUE)),
      `no value less than ${Number.MAX_VALUE} can be synthesised`,
    );
    assert.strictEqual(
      declines(lt(Number.POSITIVE_INFINITY)),
      "no value less than Infinity can be synthesised",
    );
    assert.strictEqual(declines(lt(Number.NaN)), "no value less than NaN can be synthesised");
  });

  it("wraps a Contains needle in an array", () => {
    assert.deepStrictEqual(witnesses(contains("fin")), ["fin"]);
  });

  it("puts a FieldMatch witness under its field", () => {
    assert.deepStrictEqual(witnesses(fieldMatch("region", eq(literal("eu")))), { region: "eu" });
  });

  it("wraps SomeMatch and EveryMatch in a one-element array", () => {
    assert.deepStrictEqual(witnesses(someMatch(gte(5))), [5]);
    assert.deepStrictEqual(witnesses(everyMatch(gte(5))), [5]);
  });

  it("builds an array of the length a Size demands", () => {
    assert.deepStrictEqual(witnesses(size(gte(2))), [null, null]);
    assert.deepStrictEqual(witnesses(size(eq(literal(0)))), []);
  });

  it("declines a size that is not a number at all, and says which problem it is", () => {
    // A different sentence from the one below, because it is a different fault:
    // this policy can never match anything, that one merely asks for more than
    // a panel should allocate.
    assert.strictEqual(declines(size(eq(literal("two")))), "a size is a number, and two is not");
  });

  it("declines a length no array can have", () => {
    assert.strictEqual(declines(size(lt(0))), "no array of length -1 can be built");
    assert.strictEqual(declines(size(gte(2.5))), "no array of length 2.5 can be built");
  });

  it("builds up to the cap and declines one past it", () => {
    const built = witnesses(size(gte(64)));
    assert.isTrue(Array.isArray(built));
    assert.strictEqual(Array.isArray(built) ? built.length : -1, 64);
    assert.strictEqual(declines(size(gte(65))), "no array of length 65 can be built");
  });

  it("propagates an inner refusal outward rather than inventing a shell", () => {
    assert.strictEqual(declines(someMatch(inArray([]))), "an empty `in` accepts nothing");
    assert.strictEqual(declines(fieldMatch("x", inArray([]))), "an empty `in` accepts nothing");
    assert.strictEqual(declines(everyMatch(inArray([]))), "an empty `in` accepts nothing");
  });

  it("nests to arbitrary depth", () => {
    assert.deepStrictEqual(witnesses(someMatch(fieldMatch("tag", eq(literal("x"))))), [
      { tag: "x" },
    ]);
  });
});

// BEH-QD-223 by construction (ARCH-08 D-08-i): every leaf witness is checked
// against `judgeMatcher` before it is offered, so a comparison rule the
// synthesis does not know about cannot produce a remedy that fails to match.
// The five below each produced such a witness before the check.
describe("satisfyingValue — a witness the matcher rejects is never offered (BEH-QD-223)", () => {
  it("declines a gte whose bound no finite value reaches", () => {
    assert.strictEqual(declines(gte(Number.POSITIVE_INFINITY)), "no value at least Infinity can be synthesised");
    assert.strictEqual(declines(gte(Number.NEGATIVE_INFINITY)), "no value at least -Infinity can be synthesised");
    assert.strictEqual(declines(gte(Number.NaN)), "no value at least NaN can be synthesised");
  });

  it("declines an eq whose literal no value equals", () => {
    // `NaN === NaN` is false, and an absent value satisfies no matcher.
    assert.strictEqual(declines(eq(literal(Number.NaN))), "the synthesised value does not satisfy the matcher");
    assert.strictEqual(declines(eq(literal(undefined))), "the synthesised value does not satisfy the matcher");
  });

  it("declines an in whose only member is undefined, which no value is a member of", () => {
    assert.strictEqual(declines(inArray([undefined])), "the synthesised value does not satisfy the matcher");
    // SameValueZero membership: `NaN` is a member of `[NaN]`, so it is offered.
    assert.isTrue(Number.isNaN(witnesses(inArray([Number.NaN]))));
  });

  it("propagates a leaf's failed check outward, like any other refusal", () => {
    assert.strictEqual(
      declines(fieldMatch("x", eq(literal(Number.NaN)))),
      "the synthesised value does not satisfy the matcher",
    );
  });

  /**
   * Every matcher up to two wrappers deep over a fixed set of leaves, non-finite
   * bounds and `NaN`/`undefined` literals included. Exhaustive rather than
   * sampled: the universe is small enough to walk whole.
   */
  const LEAVES: ReadonlyArray<Matcher> = [
    ...[1, "legal", Number.NaN, undefined, null, { nested: true }].flatMap((v) => [eq(literal(v)), neq(literal(v))]),
    eq(subjectId()),
    eq(subject("dept")),
    eq(subject("absent")),
    eq(resource("owner")),
    eq({ _tag: "ActionRef" }),
    dominates(literal({ level: 2, compartments: [] })),
    dominates(literal("secret")),
    inArray([]),
    inArray(["a"]),
    inArray([undefined]),
    inArray([Number.NaN, 1]),
    exists(),
    ...[5, 0, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN, Number.MAX_VALUE].flatMap((n) => [
      gte(n),
      lt(n),
    ]),
    contains("fin"),
  ];
  const wrap = (inner: ReadonlyArray<Matcher>): ReadonlyArray<Matcher> =>
    inner.flatMap((m) => [fieldMatch("a", m), someMatch(m), everyMatch(m), size(m)]);
  const UNIVERSE: ReadonlyArray<Matcher> = [...LEAVES, ...wrap(LEAVES), ...wrap(wrap(LEAVES))];

  it("PROPERTY: every Value witness satisfies judgeMatcher, over every matcher two wrappers deep", () => {
    let offered = 0;
    let declined = 0;
    for (const matcher of UNIVERSE) {
      const found = satisfyingValue(matcher, alice);
      if (found._tag === "Unsynthesisable") {
        declined += 1;
        continue;
      }
      offered += 1;
      assert.strictEqual(judgeMatcher(matcher, found.value, context), "Held", JSON.stringify(matcher));
    }
    const leafTags = new Set(LEAVES.map((m) => m._tag));
    assert.strictEqual(leafTags.size + 4, 12);
    assert.isAbove(offered, 300);
    assert.isAbove(declined, 300);
  });
});

describe("remedyEdits — what the policy asks for", () => {
  it("offers a role the subject lacks and stays silent about one they hold", () => {
    assert.deepStrictEqual(labels(hasRole("editor")), ["with role editor"]);
    assert.deepStrictEqual(
      labels(hasRole("editor"), { subject: { id: "alice", roles: ["auditor", "editor"] } }),
      [],
    );
    // Holding *a* role is not holding *this* role.
    assert.deepStrictEqual(
      labels(hasRole("editor"), { subject: { id: "alice", roles: ["auditor"] } }),
      ["with role editor"],
    );
  });

  /**
   * The kind and direction are public API: the panel groups the strengthenings
   * apart from the weakenings, and that grouping is the whole reason a reviewer
   * holding a denial can find the rows that answer them.
   */
  it("tags every remedy as a strengthening, by kind", () => {
    const sweep = remedyEdits(
      allOf([
        hasRole("editor"),
        hasPermission(permission("doc", "write")),
        hasAction("write"),
        hasAttribute("clearance", gte(5)),
        hasResourceAttribute("sensitivity", exists()),
        hasRelationship("owner"),
        hasActed("raised"),
      ]),
      alice,
    );

    assert.deepStrictEqual(sweep.edits.map((e) => e.kind), [
      "GrantRole",
      "GrantPermission",
      "SetAction",
      "SetSubjectAttribute",
      "SetResourceAttribute",
      "AddRelationship",
      "AddEvent",
    ]);
    assert.isTrue(sweep.edits.every((e) => e.direction === "Strengthen"));
  });

  it("offers a permission by the key the evaluator looks up", () => {
    assert.deepStrictEqual(labels(hasPermission(permission("doc", "read"))), [
      "with permission doc:read",
    ]);
    // Two held keys, one of them the one asked for: `some` and `every` differ
    // only on a list where the match is not universal, so a one-element fixture
    // cannot tell the two apart.
    assert.deepStrictEqual(
      labels(hasPermission(permission("doc", "read")), {
        subject: { id: "alice", permissions: ["doc:write", "doc:read"] },
      }),
      [],
    );
    // Holding a neighbouring key is not holding this one.
    assert.deepStrictEqual(
      labels(hasPermission(permission("doc", "read")), {
        subject: { id: "alice", permissions: ["doc:write"] },
      }),
      ["with permission doc:read"],
    );
  });

  it("offers the action the check is missing", () => {
    assert.deepStrictEqual(labels(hasAction("write")), ["with action write"]);
    assert.deepStrictEqual(labels(hasAction("read")), []);
  });

  it("offers an attribute value read out of the matcher", () => {
    assert.deepStrictEqual(labels(hasAttribute("clearance", gte(5))), [
      "with subject attribute clearance = 5",
    ]);
  });

  /**
   * An attribute already present but wrong is exactly the case worth a row, so
   * there is no set-membership shortcut here as there is for roles. The row may
   * turn out to change nothing, and that is a finding: the attribute was never
   * the problem.
   */
  it("offers an attribute row even when the key is already set", () => {
    assert.deepStrictEqual(labels(hasAttribute("tier", gte(5))), [
      "with subject attribute tier = 5",
    ]);
  });

  it("offers a resource attribute, and applies it to the resource", () => {
    const sweep = remedyEdits(hasResourceAttribute("sensitivity", eq(literal("low"))), alice);
    const [edit] = sweep.edits;
    if (edit === undefined) throw new Error("expected a remedy");

    assert.strictEqual(edit.label, "with resource attribute sensitivity = low");
    assert.deepStrictEqual(edit.apply(alice).resource, {
      id: "doc-1",
      owner: "alice",
      sensitivity: "low",
    });
  });

  it("offers an edge and an event, keyed to the resource in the check", () => {
    assert.deepStrictEqual(labels(hasRelationship("owner")), [
      "with relationship owner on doc-1",
    ]);
    assert.deepStrictEqual(labels(hasActed("raised")), ["with event raised on doc-1"]);
  });

  it("stays silent about an edge or event the fixtures already list", () => {
    // Two of each again, and only the second matches — see the permission case.
    const held: SimulationInput = {
      ...alice,
      relationships: [
        { subjectId: "alice", relation: "viewer", resourceId: "doc-9" },
        { subjectId: "alice", relation: "owner", resourceId: "doc-1" },
      ],
      history: [
        { subjectId: "alice", event: "closed", resourceId: "doc-9" },
        { subjectId: "alice", event: "raised", resourceId: "doc-1" },
      ],
    };

    assert.deepStrictEqual(labels(hasRelationship("owner"), held), []);
    assert.deepStrictEqual(labels(hasActed("raised"), held), []);
  });

  it("offers an edge or event when the fixtures list a different one", () => {
    const other: SimulationInput = {
      ...alice,
      relationships: [{ subjectId: "alice", relation: "viewer", resourceId: "doc-1" }],
      history: [{ subjectId: "alice", event: "closed", resourceId: "doc-1" }],
    };

    assert.deepStrictEqual(labels(hasRelationship("owner"), other), [
      "with relationship owner on doc-1",
    ]);
    assert.deepStrictEqual(labels(hasActed("raised"), other), ["with event raised on doc-1"]);
  });

  /**
   * Every remedy's `apply`, not merely its label. A row that reads right and
   * edits the wrong field is worse than a missing row: the reviewer acts on a
   * verdict that came from a different question than the one they were shown.
   */
  it("applies each kind of remedy to the field it names", () => {
    const one = (policy: Parameters<typeof remedyEdits>[0]) => {
      const [edit] = remedyEdits(policy, alice).edits;
      if (edit === undefined) throw new Error("expected a remedy");
      return edit.apply(alice);
    };

    assert.deepStrictEqual(one(hasRole("editor")).subject.roles, ["editor"]);
    assert.deepStrictEqual(one(hasPermission(permission("doc", "read"))).subject.permissions, [
      "doc:read",
    ]);
    assert.strictEqual(one(hasAction("write")).action, "write");
    assert.deepStrictEqual(one(hasAttribute("clearance", gte(5))).subject.attributes, {
      dept: "legal",
      tier: 3,
      clearance: 5,
    });
    assert.deepStrictEqual(one(hasRelationship("owner")).relationships, [
      { subjectId: "alice", relation: "owner", resourceId: "doc-1" },
    ]);
    assert.deepStrictEqual(one(hasActed("raised")).history, [
      { subjectId: "alice", event: "raised", resourceId: "doc-1" },
    ]);
  });

  it("applies a grant on top of what is already there", () => {
    const sweep = remedyEdits(allOf([hasRole("editor"), hasRelationship("owner")]), {
      ...alice,
      subject: { ...alice.subject, roles: ["auditor"] },
      relationships: [{ subjectId: "alice", relation: "viewer", resourceId: "doc-2" }],
    });
    const applied = sweep.edits.reduce((input, edit) => edit.apply(input), alice);

    assert.deepStrictEqual(applied.subject.roles, ["editor"]);
    assert.deepStrictEqual(applied.relationships, [
      { subjectId: "alice", relation: "owner", resourceId: "doc-1" },
    ]);
  });

  it("appends an event to a history that already has one", () => {
    const other = { subjectId: "alice", event: "closed", resourceId: "doc-9" };
    const [edit] = remedyEdits(hasActed("raised"), { ...alice, history: [other] }).edits;
    if (edit === undefined) throw new Error("expected a remedy");

    assert.deepStrictEqual(edit.apply({ ...alice, history: [other] }).history, [
      other,
      { subjectId: "alice", event: "raised", resourceId: "doc-1" },
    ]);
  });
});

describe("remedyEdits — walking the tree", () => {
  it("descends into every combinator, and only the Permit row of a Rules table", () => {
    assert.deepStrictEqual(
      labels(
        allOf([
          hasRole("a"),
          anyOf([hasRole("b"), labeled("named", hasRole("c"))]),
          obliged(obligation("audit"), hasRole("d")),
          rules([permitWhen(hasRole("e")), denyWhen(hasRole("f"))], { combining: "DenyOverrides" }),
        ]),
      ),
      ["with role a", "with role b", "with role c", "with role d", "with role e"],
    );
  });

  /**
   * Satisfying a requirement under a negation makes the enclosing node *deny*,
   * so a remedy there would be an anti-remedy — and the table is read for
   * exactly the opposite. The removals that do help are already offered by
   * `singleEdits`, so declining to descend loses nothing.
   */
  it("does not descend into Not", () => {
    assert.deepStrictEqual(labels(not(hasRole("banned"))), []);
    assert.deepStrictEqual(labels(allOf([hasRole("editor"), not(hasRole("banned"))])), [
      "with role editor",
    ]);
  });

  /**
   * A rule's `condition` is evaluated for *applicability*: for a `Deny` row,
   * satisfying it makes that row apply, and applying a `Deny` row means
   * denying. Offering "grant this" as a remedy for it would be exactly the
   * anti-remedy `Not` is excluded above to avoid — same defect, reached
   * through `Rules` instead of `Not`.
   */
  it("does not descend into a Deny row's condition", () => {
    assert.deepStrictEqual(
      labels(rules([denyWhen(hasRole("banned"))], { combining: "DenyOverrides" })),
      [],
    );
    assert.deepStrictEqual(
      labels(
        rules([permitWhen(hasRole("editor")), denyWhen(hasRole("banned"))], {
          combining: "DenyOverrides",
        }),
      ),
      ["with role editor"],
    );
  });

  /**
   * A rule effect outside the closed union is a Deny (ADR-QD-213), so its row is not a Permit row
   * and its condition gets no remedy, exactly as a `Deny` row's gets none. Each value is built
   * through `JSON.parse`, never a cast, as a policy assembled in code can carry one (decode rejects it).
   */
  it("offers no remedy for a rule effect outside its closed union, as for a Deny row", () => {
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
    for (const json of OUTSIDE_EFFECTS) {
      const held: { readonly effect: RuleEffect } = JSON.parse(
        json === undefined ? "{}" : `{"effect":${json}}`,
      );
      assert.deepStrictEqual(
        labels(
          rules([{ condition: hasRole("banned"), effect: held.effect }, permitWhen(hasRole("editor"))], {
            combining: "DenyOverrides",
          }),
        ),
        ["with role editor"],
        json ?? "undefined",
      );
    }
  });

  it("proposes nothing for hasNotActed, whose remedy is a removal", () => {
    assert.deepStrictEqual(labels(hasNotActed("closed")), []);
  });

  it("names a custom predicate it cannot remedy, rather than staying silent", () => {
    const reason = NO_CUSTOM_PREDICATE_FIELD.reason;

    assert.deepStrictEqual(labels(hasCustom("isOwner")), []);
    assert.deepStrictEqual(remedyEdits(hasCustom("isOwner"), alice).skipped, [
      { requirement: "custom predicate isOwner", reason },
    ]);
    const mixed = remedyEdits(allOf([hasRole("editor"), hasCustom("isOwner")]), alice);
    assert.deepStrictEqual(mixed.edits.map((e) => e.label), ["with role editor"]);
    assert.deepStrictEqual(mixed.skipped, [{ requirement: "custom predicate isOwner", reason }]);
  });

  it("offers the signature the policy names, built from its node", () => {
    assert.deepStrictEqual(labels(hasSignature("approved")), ["with signature approved on doc-1"]);
    assert.deepStrictEqual(labels(hasSignature("approved", { signerRole: "approver" })), [
      "with signature approved on doc-1 as approver",
    ]);
    assert.deepStrictEqual(labels(hasSignature("approved", { scope: "Any" })), [
      "with signature approved",
    ]);
  });

  it("applies a signature remedy as the row the port answers from", () => {
    const apply = (policy: Parameters<typeof remedyEdits>[0], input = alice) => {
      const [edit] = remedyEdits(policy, input).edits;
      if (edit === undefined) throw new Error("expected a remedy");
      assert.strictEqual(edit.kind, "AddSignature");
      assert.strictEqual(edit.direction, "Strengthen");
      return edit.apply(input).signatures;
    };

    assert.deepStrictEqual(apply(hasSignature("approved")), [
      { subjectId: "alice", meaning: "approved", resourceId: "doc-1" },
    ]);
    assert.deepStrictEqual(apply(hasSignature("approved", { signerRole: "approver" })), [
      { subjectId: "alice", meaning: "approved", resourceId: "doc-1", signerRole: "approver" },
    ]);
    // A subject-global row has no resource id: that is the only row an `Any`
    // question is answered from.
    assert.deepStrictEqual(apply(hasSignature("approved", { scope: "Any" })), [
      { subjectId: "alice", meaning: "approved" },
    ]);
    const other = { subjectId: "alice", meaning: "reviewed" };
    assert.deepStrictEqual(apply(hasSignature("approved"), { ...alice, signatures: [other] }), [
      other,
      { subjectId: "alice", meaning: "approved", resourceId: "doc-1" },
    ]);
  });

  it("stays silent about a signature the fixtures already hold", () => {
    const held = (...signatures: NonNullable<SimulationInput["signatures"]>): SimulationInput => ({
      ...alice,
      signatures,
    });
    const mine = { subjectId: "alice", meaning: "approved", resourceId: "doc-1" };

    assert.deepStrictEqual(labels(hasSignature("approved"), held(mine)), []);
    assert.deepStrictEqual(
      labels(hasSignature("approved", { signerRole: "approver" }), held({ ...mine, signerRole: "approver" })),
      [],
    );
    assert.deepStrictEqual(
      labels(hasSignature("approved", { scope: "Any" }), held({ subjectId: "alice", meaning: "approved" })),
      [],
    );
    // A node that names no signer role is met by a signature with any role.
    assert.deepStrictEqual(labels(hasSignature("approved"), held({ ...mine, signerRole: "x" })), []);
  });

  it("offers a signature when the fixtures hold a different one", () => {
    const held = (signature: NonNullable<SimulationInput["signatures"]>[number]): SimulationInput => ({
      ...alice,
      signatures: [signature],
    });
    const mine = { subjectId: "alice", meaning: "approved", resourceId: "doc-1" };
    const want = ["with signature approved on doc-1"];

    assert.deepStrictEqual(labels(hasSignature("approved"), held({ ...mine, subjectId: "bob" })), want);
    assert.deepStrictEqual(labels(hasSignature("approved"), held({ ...mine, meaning: "reviewed" })), want);
    assert.deepStrictEqual(labels(hasSignature("approved"), held({ ...mine, resourceId: "doc-2" })), want);
    assert.deepStrictEqual(labels(hasSignature("approved"), held({ subjectId: "alice", meaning: "approved" })), want);
    assert.deepStrictEqual(
      labels(hasSignature("approved", { signerRole: "approver" }), held({ ...mine, signerRole: "other" })),
      ["with signature approved on doc-1 as approver"],
    );
    // An `Any` question is answered only from a subject-global row.
    assert.deepStrictEqual(labels(hasSignature("approved", { scope: "Any" }), held(mine)), [
      "with signature approved",
    ]);
  });

  it("declines a resource-scoped signature when the check names no resource id", () => {
    const noResource: SimulationInput = { subject: { id: "alice" } };

    assert.deepStrictEqual(remedyEdits(hasSignature("approved"), noResource).skipped, [
      { requirement: "signature approved", reason: "the check names no resource id" },
    ]);
    // `Any` widens the question to every resource, so it needs none.
    assert.deepStrictEqual(
      remedyEdits(hasSignature("approved", { scope: "Any" }), noResource).skipped,
      [],
    );
  });

  it("collapses two nodes asking for the same thing into one row", () => {
    assert.deepStrictEqual(labels(allOf([hasRole("editor"), hasRole("editor")])), [
      "with role editor",
    ]);
  });

  it("keeps two attribute rows apart when they differ in value", () => {
    assert.deepStrictEqual(
      labels(allOf([hasAttribute("tier", gte(5)), hasAttribute("tier", gte(9))])),
      ["with subject attribute tier = 5", "with subject attribute tier = 9"],
    );
  });
});

describe("remedyEdits — what it could not build, and why", () => {
  it("names a requirement it declined, rather than dropping it", () => {
    assert.deepStrictEqual(remedyEdits(hasAttribute("dept", neq(subject("absent"))), alice), {
      edits: [],
      skipped: [{ requirement: "subject attribute dept", reason: "nothing at subject path absent" }],
    });
  });

  it("declines a resource attribute whose matcher yields no witness", () => {
    assert.deepStrictEqual(
      remedyEdits(hasResourceAttribute("sensitivity", inArray([])), alice).skipped,
      [{ requirement: "resource attribute sensitivity", reason: "an empty `in` accepts nothing" }],
    );
  });

  it("declines a resource attribute when the check names no resource", () => {
    assert.deepStrictEqual(
      remedyEdits(hasResourceAttribute("sensitivity", exists()), { subject: { id: "alice" } })
        .skipped,
      [{ requirement: "resource attribute sensitivity", reason: "the check names no resource" }],
    );
  });

  it("declines an edge or an event when the check names no resource id", () => {
    const noResource: SimulationInput = { subject: { id: "alice" } };

    assert.deepStrictEqual(remedyEdits(hasRelationship("owner"), noResource).skipped, [
      { requirement: "relationship owner", reason: "the check names no resource id" },
    ]);
    assert.deepStrictEqual(remedyEdits(hasActed("raised"), noResource).skipped, [
      { requirement: "event raised", reason: "the check names no resource id" },
    ]);
  });

  it("treats a non-string resource id as absent", () => {
    assert.deepStrictEqual(
      remedyEdits(hasRelationship("owner"), { subject: { id: "alice" }, resource: { id: 7 } })
        .skipped,
      [{ requirement: "relationship owner", reason: "the check names no resource id" }],
    );
  });

  /**
   * The two sides of the sweep are partitioned from one list, so this pins both
   * boundaries at once: an edit must not leak into `skipped`, and two skips for
   * different requirements must not collapse into one. A policy with exactly
   * one of each and two distinct refusals is the smallest case that can tell.
   */
  it("keeps distinct skips apart, and does not mistake an edit for one", () => {
    const sweep = remedyEdits(
      allOf([hasRole("editor"), hasRelationship("owner"), hasActed("raised")]),
      { subject: { id: "alice" } },
    );

    assert.deepStrictEqual(sweep.edits.map((e) => e.label), ["with role editor"]);
    assert.deepStrictEqual(sweep.skipped, [
      { requirement: "relationship owner", reason: "the check names no resource id" },
      { requirement: "event raised", reason: "the check names no resource id" },
    ]);
  });

  it("reports one skip per requirement, not one per node", () => {
    assert.strictEqual(
      remedyEdits(
        allOf([hasRelationship("owner"), hasRelationship("owner")]),
        { subject: { id: "alice" } },
      ).skipped.length,
      1,
    );
  });

  it("renders a non-string witness as JSON in the label", () => {
    assert.deepStrictEqual(labels(hasAttribute("tags", contains("fin"))), [
      'with subject attribute tags = ["fin"]',
    ]);
  });

  /**
   * A witness `JSON.stringify` renders as nothing at all — a symbol, compared by
   * reference — still gets a label: `with subject attribute x = ` would look like
   * a formatting bug in the panel rather than like the odd policy it is.
   */
  it("renders a witness JSON cannot represent", () => {
    const token = Symbol("token");
    assert.deepStrictEqual(labels(hasAttribute("x", eq(literal(token)))), [
      "with subject attribute x = undefined",
    ]);
  });

  /**
   * `eq(literal(undefined))` used to be offered as `x = undefined`, on the
   * belief that only an absent attribute satisfies it. Nothing does: an absent
   * value satisfies no matcher (CCR-QD-112, INV-QD-092), so the remedy was a
   * row that does not remedy. It is skipped, and says why (ARCH-08 D-08-i).
   */
  it("skips a policy no value satisfies, rather than offering a remedy that fails", () => {
    const sweep = remedyEdits(hasAttribute("x", eq(literal(undefined))), alice);
    assert.deepStrictEqual(sweep.edits, []);
    assert.deepStrictEqual(
      sweep.skipped.map((one) => one.reason),
      ["the synthesised value does not satisfy the matcher"],
    );
  });
});

describe("stack safety — a caller-held policy of any nesting depth (ARCH-02 C7, N2)", () => {
  const n = 100_000;

  it("remedyEdits over a 100k-deep chain of each single-child wrapper", () => {
    const leaf = hasRole("editor");
    const chains = [
      chain((p) => labeled("l", p), n, leaf),
      chain((p) => obliged(obligation("audit.log"), p), n, leaf),
      chain((p) => allOf([p]), n, leaf),
      chain((p) => rules([permitWhen(p)]), n, leaf),
    ];
    for (const policy of chains) {
      assert.deepStrictEqual(labels(policy), ["with role editor"]);
    }
  }, 60_000);

  it("a 100k-deep chain of not offers no edits, because Not is never descended into", () => {
    assert.deepStrictEqual(labels(chain(not, n, hasRole("editor"))), []);
  }, 60_000);

  it("satisfyingValue builds a 100k-deep witness for a 100k-deep matcher", () => {
    const found = satisfyingValue(chain((m) => fieldMatch("a", m), n, eq(literal(1))), alice);
    assert.strictEqual(found._tag, "Value");
    if (found._tag !== "Value") return;
    // Walked iteratively: n objects of one field each, then the literal.
    let depth = 0;
    let node: unknown = found.value;
    while (typeof node === "object" && node !== null && "a" in node) {
      depth += 1;
      node = node.a;
    }
    assert.strictEqual(depth, n);
    assert.strictEqual(node, 1);
  }, 60_000);

  it("requirements come out pre-order, left to right, and duplicates collapse by label", () => {
    assert.deepStrictEqual(
      labels(allOf([hasRole("a"), allOf([hasRole("b"), hasRole("c")]), hasRole("d")])),
      ["with role a", "with role b", "with role c", "with role d"],
    );
    assert.deepStrictEqual(labels(allOf([hasRole("a"), hasRole("a")])), ["with role a"]);
  }, 60_000);

  it("a Deny row's conditions are skipped, whatever its position", () => {
    assert.deepStrictEqual(
      labels(rules([denyWhen(hasRole("a")), permitWhen(hasRole("b")), denyWhen(hasRole("c"))])),
      ["with role b"],
    );
  }, 60_000);

  it("a Size witness still declines through a deep wrapper chain", () => {
    const found = satisfyingValue(chain(someMatch, n, size(eq(literal("two")))), alice);
    assert.strictEqual(found._tag, "Unsynthesisable");
  }, 60_000);
});

describe("what a remedy label shows, written out", () => {
  const fn = (): number => 1;
  const bare: unknown = Object.setPrototypeOf({ a: 1 }, null);

  it("a function witness is the word undefined", () => {
    assert.deepStrictEqual(labels(hasAttribute("x", eq(literal(fn)))), [
      "with subject attribute x = undefined",
    ]);
  });

  it("an empty string witness is shown bare, as nothing", () => {
    assert.deepStrictEqual(labels(hasAttribute("x", eq(literal("")))), ["with subject attribute x = "]);
  });

  it("a negative zero witness is shown as 0", () => {
    assert.deepStrictEqual(labels(hasAttribute("x", eq(literal(-0)))), ["with subject attribute x = 0"]);
  });

  it("an object with no prototype is shown as its JSON", () => {
    assert.deepStrictEqual(labels(hasAttribute("x", eq(literal(bare)))), [
      'with subject attribute x = {"a":1}',
    ]);
  });

  it("a resource attribute number witness is shown as its JSON", () => {
    assert.include(labels(hasResourceAttribute("n", eq(literal(5)))), "with resource attribute n = 5");
  });

  it("a size over a function witness is declined with the word undefined", () => {
    assert.strictEqual(declines(size(eq(literal(fn)))), "a size is a number, and undefined is not");
  });

  it("an object whose toJSON gives nothing", () => {
    assert.deepStrictEqual(labels(hasAttribute("x", eq(literal({ toJSON: () => undefined })))), [
      "with subject attribute x = a value with no JSON form",
    ]);
  });
});

describe("a remedy label with no JSON form, deduplicated", () => {
  it("two cycles on one attribute are offered once, under the fixed words", () => {
    interface Loop {
      self?: Loop;
    }
    const first: Loop = {};
    first.self = first;
    const second: Loop = {};
    second.self = second;

    assert.deepStrictEqual(
      labels(
        anyOf([hasAttribute("x", eq(literal(first))), hasAttribute("x", eq(literal(second)))]),
      ),
      ["with subject attribute x = a value with no JSON form"],
    );
  });
});
