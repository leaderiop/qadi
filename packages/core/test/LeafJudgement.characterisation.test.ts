/**
 * Pins what each leaf's answer becomes in both interpreters: for every leaf tag and every
 * outcome its question can get, what `evaluate` decides (the decision, `trace.policyTag`, the exact
 * reason and whether the denial carries the undetermined mark) and what `toPredicate` folds the
 * leaf and its negation to, or the refusal or failure it gives instead. The negation column is
 * what tells an established denial from one that could not be established: both fold the leaf to
 * `False`, and only the first folds `not(leaf)` to `True`.
 *
 * It reads only the public barrel, so it cannot agree with the code that moves. Written on the
 * phase base and green there, and its tables are never edited: only the adapter below (the helpers
 * that run a row) may change. Every expected value is a literal, the mark included: a decision's
 * trace either has no `undetermined` key at all or has it with the value `true`, and the row says
 * which. Each row builds its own subject, request and layer, so no row reads what another wrote.
 *
 * Fixtures are fixed so later work can grep for them: subject `u1`, event `approve`, relation
 * `owner`, resource id `doc-1`, custom name `c`, signature meaning `approved` and signer role
 * `director`, role `editor`, permission `doc:read`, leaf action `write` against request actions
 * `write` and `read`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import {
  attributeResolverPort,
  customPredicatePort,
  decisionHistoryPort,
  evaluate,
  evaluatePredicate,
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
  isAllowed,
  action,
  eq,
  literal,
  neq,
  not,
  permission,
  PortReply,
  relationshipResolverPort,
  scriptedPort,
  signatureHistoryFromSignatures,
  signatureHistoryPort,
  someMatch,
  subject as subjectRef,
  toPredicate,
} from "../src/index.ts";
import type {
  ActedResult,
  AuthSubject,
  EvaluateOptions,
  Policy,
  Predicate,
  PredicateOptions,
  RelatedResult,
} from "../src/index.ts";
import { subjectWith, testLayer } from "./helpers.ts";

// ---------------------------------------------------------------------------
// The tables: what a row expects, as literals
// ---------------------------------------------------------------------------

/** A failure as its tag and fields. */
type Failure = Readonly<Record<string, unknown>> & { readonly _tag: string };

/** What `evaluate` gave: a decision with its trace's facts, or a failure. */
type Evaluated =
  | {
      readonly _tag: "Allows";
      readonly policyTag: string;
      readonly reason: string | undefined;
      readonly mark: "absent" | "true" | "other";
    }
  | {
      readonly _tag: "Denies";
      readonly policyTag: string;
      readonly reason: string;
      readonly traceReason: string;
      /** `other` is a key present with any value but `true`: no row expects it. */
      readonly mark: "absent" | "true" | "other";
    }
  | { readonly _tag: "Fails"; readonly failure: Failure };

/** What `toPredicate` gave: the folds of the leaf and its negation, a refusal, or a failure. */
type Translated =
  | {
      readonly _tag: "Folds";
      readonly leaf: Predicate;
      readonly negated: Predicate;
      /** The leaf's fold applied to the row's cells, for a leaf that compiles to a column. */
      readonly admits: boolean | undefined;
    }
  | { readonly _tag: "Refused"; readonly policyTag: string; readonly reason: string }
  | { readonly _tag: "Failed"; readonly failure: Failure };

const allows = (policyTag: string): Evaluated => ({
  _tag: "Allows",
  policyTag,
  reason: undefined,
  mark: "absent",
});

/** A denial that was established: the mark is absent from its trace. */
const denies = (policyTag: string, reason: string): Evaluated => ({
  _tag: "Denies",
  policyTag,
  reason,
  traceReason: reason,
  mark: "absent",
});

/** A denial whose condition could not be established: its trace carries `undetermined: true`. */
const deniesOpen = (policyTag: string, reason: string): Evaluated => ({
  _tag: "Denies",
  policyTag,
  reason,
  traceReason: reason,
  mark: "true",
});

const fails = (failure: Failure): Evaluated => ({ _tag: "Fails", failure });

const folds = (leaf: Predicate, negated: Predicate, admits?: boolean): Translated => ({
  _tag: "Folds",
  leaf,
  negated,
  admits,
});

const refused = (policyTag: string, reason: string): Translated => ({
  _tag: "Refused",
  policyTag,
  reason,
});

const failed = (failure: Failure): Translated => ({ _tag: "Failed", failure });

const TRUE: Predicate = { _tag: "True" };
const FALSE: Predicate = { _tag: "False" };

/** One row: a leaf, what it is asked, and what each interpreter answers. */
interface Row {
  readonly cell: string;
  readonly policy: Policy;
  readonly subject: AuthSubject;
  /** `evaluate`'s request; `undefined` is no request at all. */
  readonly request: EvaluateOptions | undefined;
  /** `toPredicate`'s options. */
  readonly options: PredicateOptions | undefined;
  /** The ports the row overrides, each a fresh layer. */
  readonly ports: Parameters<typeof testLayer>[1];
  /** The cells `admits` is read against. */
  readonly cells: Readonly<Record<string, unknown>> | undefined;
  readonly evaluate: Evaluated;
  readonly translate: Translated;
}

const row = (
  cell: string,
  policy: Policy,
  rest: {
    readonly subject?: AuthSubject;
    readonly request?: EvaluateOptions;
    readonly options?: PredicateOptions;
    readonly ports?: Parameters<typeof testLayer>[1];
    readonly cells?: Readonly<Record<string, unknown>>;
    readonly evaluate: Evaluated;
    readonly translate: Translated;
  },
): Row => ({
  cell,
  policy,
  subject: rest.subject ?? subjectWith({}),
  request: rest.request,
  options: rest.options,
  ports: rest.ports,
  cells: rest.cells,
  evaluate: rest.evaluate,
  translate: rest.translate,
});

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const doc = { resource: { id: "doc-1" } };

/** A history port that answers `answer` to every question. */
const history = (answer: ActedResult) =>
  scriptedPort(decisionHistoryPort, () => PortReply.answer(answer)).layer;

/** A relationship resolver that answers `answer` to every question. */
const relation = (answer: RelatedResult) =>
  scriptedPort(relationshipResolverPort, () => PortReply.answer(answer)).layer;

/** A custom-predicate registry that answers `answer` to every name. */
const custom = (answer: boolean) =>
  scriptedPort(customPredicatePort, () => PortReply.answer(answer)).layer;

const approved = { subjectId: "u1", resourceId: "doc-1", meaning: "approved" };
const rejected = { subjectId: "u1", resourceId: "doc-1", meaning: "rejected" };
const byManager = { ...approved, signerRole: "manager" };
const byDirector = { ...approved, signerRole: "director" };

const holder = subjectWith({ roles: ["editor"], permissions: ["doc:read"] });

const levelOf = (level: unknown) => subjectWith({ attributes: { level } });

/** `column >= 3`, and the fold of its negation, written out. */
const LEVEL_GTE_3: Predicate = { _tag: "Compare", column: "level", op: "Gte", value: 3 };
const LEVEL_GTE_3_NEGATED: Predicate = {
  _tag: "And",
  predicates: [
    { _tag: "Negate", predicate: LEVEL_GTE_3 },
    {
      _tag: "Negate",
      predicate: {
        _tag: "And",
        predicates: [
          {
            _tag: "Or",
            predicates: [
              { _tag: "Compare", column: "level", op: "Eq", value: 3 },
              { _tag: "Compare", column: "level", op: "Neq", value: 3 },
            ],
          },
          { _tag: "Negate", predicate: LEVEL_GTE_3 },
          { _tag: "Negate", predicate: { _tag: "Compare", column: "level", op: "Lt", value: 3 } },
        ],
      },
    },
  ],
};

const TENANT_NEQ_EVIL: Predicate = { _tag: "Compare", column: "tenant", op: "Neq", value: "evil" };
const STATE_EQ_OPEN: Predicate = { _tag: "Compare", column: "state", op: "Eq", value: "open" };
const TENANT_UNREFERENCED_NEGATED: Predicate = {
  _tag: "Negate",
  predicate: {
    _tag: "Or",
    predicates: [
      { _tag: "Compare", column: "tenant", op: "Eq", value: null },
      { _tag: "Compare", column: "tenant", op: "Neq", value: null },
    ],
  },
};

// ---------------------------------------------------------------------------
// The rows
// ---------------------------------------------------------------------------

const ROWS: ReadonlyArray<Row> = [
  // HasRole and HasPermission
  row("HasRole/held", hasRole("editor"), {
    subject: holder,
    evaluate: allows("HasRole"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasRole/not held", hasRole("editor"), {
    evaluate: denies("HasRole", "subject lacks role 'editor'"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasPermission/held", hasPermission(permission("doc", "read")), {
    subject: holder,
    evaluate: allows("HasPermission"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasPermission/not held", hasPermission(permission("doc", "read")), {
    evaluate: denies("HasPermission", "subject lacks permission 'doc:read'"),
    translate: folds(FALSE, TRUE),
  }),

  // HasAction
  row("HasAction/held", hasAction("write"), {
    request: { action: "write" },
    options: { action: "write" },
    evaluate: allows("HasAction"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasAction/not held", hasAction("write"), {
    request: { action: "read" },
    options: { action: "read" },
    evaluate: denies("HasAction", "action is 'read', not 'write'"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasAction/no action", hasAction("write"), {
    evaluate: fails({ _tag: "MissingAction", expected: "write" }),
    translate: failed({ _tag: "MissingAction", expected: "write" }),
  }),

  // HasAttribute
  row("HasAttribute/Held", hasAttribute("level", gte(3)), {
    subject: levelOf(5),
    evaluate: allows("HasAttribute"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasAttribute/Neq Held", hasAttribute("homeTenant", neq(literal("evil"))), {
    subject: subjectWith({ attributes: { homeTenant: "t-1" } }),
    evaluate: allows("HasAttribute"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasAttribute/NotHeld", hasAttribute("level", gte(3)), {
    subject: levelOf(1),
    evaluate: denies("HasAttribute", "subject attribute 'level' did not match"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasAttribute/Neq NotHeld", hasAttribute("homeTenant", neq(literal("evil"))), {
    subject: subjectWith({ attributes: { homeTenant: "evil" } }),
    evaluate: denies("HasAttribute", "subject attribute 'homeTenant' matched an excluded value"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasAttribute/ValueAbsent", hasAttribute("level", gte(3)), {
    subject: subjectWith({ attributes: {} }),
    evaluate: denies("HasAttribute", "subject attribute 'level' has no value"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasAttribute/ReferenceAbsent", hasAttribute("tenant", eq(subjectRef("missing"))), {
    subject: subjectWith({ attributes: { tenant: "t-1" } }),
    evaluate: deniesOpen(
      "HasAttribute",
      "subject attribute 'tenant' has no reference value to compare against",
    ),
    translate: folds(FALSE, FALSE),
  }),
  row("HasAttribute/Incomparable", hasAttribute("level", gte(3)), {
    subject: levelOf("5"),
    evaluate: deniesOpen(
      "HasAttribute",
      "subject attribute 'level' is not a value this matcher can compare",
    ),
    translate: folds(FALSE, FALSE),
  }),
  row(
    "HasAttribute/a composite matcher carries its inner open answer out",
    hasAttribute("tags", someMatch(eq(subjectRef("missing")))),
    {
      subject: subjectWith({ attributes: { tags: ["a"] } }),
      evaluate: deniesOpen(
        "HasAttribute",
        "subject attribute 'tags' has no reference value to compare against",
      ),
      translate: folds(FALSE, FALSE),
    },
  ),
  row("HasAttribute/the resolver fails", hasAttribute("level", gte(3)), {
    ports: { AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer },
    evaluate: fails({ _tag: "AttributeResolveError", attribute: "level", cause: "down" }),
    translate: failed({ _tag: "AttributeResolveError", attribute: "level", cause: "down" }),
  }),
  row("HasAttribute/a matcher reading the action, no action", hasAttribute("level", eq(action())), {
    subject: levelOf(5),
    evaluate: fails({ _tag: "MissingAction" }),
    translate: failed({ _tag: "MissingAction" }),
  }),

  // HasResourceAttribute
  row("HasResourceAttribute/Held", hasResourceAttribute("level", gte(3)), {
    request: { resource: { level: 5 } },
    cells: { level: 5 },
    evaluate: allows("HasResourceAttribute"),
    translate: folds(LEVEL_GTE_3, LEVEL_GTE_3_NEGATED, true),
  }),
  row("HasResourceAttribute/Neq Held", hasResourceAttribute("tenant", neq(literal("evil"))), {
    request: { resource: { tenant: "t-1" } },
    cells: { tenant: "t-1" },
    evaluate: allows("HasResourceAttribute"),
    translate: folds(TENANT_NEQ_EVIL, { _tag: "Negate", predicate: TENANT_NEQ_EVIL }, true),
  }),
  row("HasResourceAttribute/NotHeld", hasResourceAttribute("level", gte(3)), {
    request: { resource: { level: 1 } },
    cells: { level: 1 },
    evaluate: denies("HasResourceAttribute", "resource attribute 'level' did not match"),
    translate: folds(LEVEL_GTE_3, LEVEL_GTE_3_NEGATED, false),
  }),
  row("HasResourceAttribute/Neq NotHeld", hasResourceAttribute("tenant", neq(literal("evil"))), {
    request: { resource: { tenant: "evil" } },
    cells: { tenant: "evil" },
    evaluate: denies("HasResourceAttribute", "resource attribute 'tenant' matched an excluded value"),
    translate: folds(TENANT_NEQ_EVIL, { _tag: "Negate", predicate: TENANT_NEQ_EVIL }, false),
  }),
  row("HasResourceAttribute/an open row", hasResourceAttribute("state", eq(literal("open"))), {
    request: { resource: { state: "open" } },
    cells: { state: "open" },
    evaluate: allows("HasResourceAttribute"),
    translate: folds(STATE_EQ_OPEN, { _tag: "Negate", predicate: STATE_EQ_OPEN }, true),
  }),
  row("HasResourceAttribute/a closed row", hasResourceAttribute("state", eq(literal("open"))), {
    request: { resource: { state: "closed" } },
    cells: { state: "closed" },
    evaluate: denies("HasResourceAttribute", "resource attribute 'state' did not match"),
    translate: folds(STATE_EQ_OPEN, { _tag: "Negate", predicate: STATE_EQ_OPEN }, false),
  }),
  row("HasResourceAttribute/an empty row", hasResourceAttribute("state", eq(literal("open"))), {
    request: { resource: {} },
    cells: {},
    evaluate: denies("HasResourceAttribute", "resource attribute 'state' has no value"),
    translate: folds(STATE_EQ_OPEN, { _tag: "Negate", predicate: STATE_EQ_OPEN }, false),
  }),
  row("HasResourceAttribute/ValueAbsent", hasResourceAttribute("state", eq(literal("open"))), {
    request: { resource: { id: "doc-1" } },
    cells: { id: "doc-1" },
    evaluate: denies("HasResourceAttribute", "resource attribute 'state' has no value"),
    translate: folds(STATE_EQ_OPEN, { _tag: "Negate", predicate: STATE_EQ_OPEN }, false),
  }),
  row(
    "HasResourceAttribute/ReferenceAbsent",
    hasResourceAttribute("tenant", eq(subjectRef("missing"))),
    {
      request: { resource: { tenant: "t-1" } },
      cells: { tenant: "t-1" },
      evaluate: deniesOpen(
        "HasResourceAttribute",
        "resource attribute 'tenant' has no reference value to compare against",
      ),
      translate: folds(FALSE, TENANT_UNREFERENCED_NEGATED, false),
    },
  ),
  row("HasResourceAttribute/Incomparable", hasResourceAttribute("level", gte(3)), {
    request: { resource: { level: "5" } },
    cells: { level: "5" },
    evaluate: deniesOpen(
      "HasResourceAttribute",
      "resource attribute 'level' is not a value this matcher can compare",
    ),
    translate: folds(LEVEL_GTE_3, LEVEL_GTE_3_NEGATED, false),
  }),
  row(
    "HasResourceAttribute/a composite matcher carries its inner open answer out",
    hasResourceAttribute("tags", someMatch(eq(subjectRef("missing")))),
    {
      request: { resource: { tags: ["a"] } },
      evaluate: deniesOpen(
        "HasResourceAttribute",
        "resource attribute 'tags' has no reference value to compare against",
      ),
      translate: refused(
        "HasResourceAttribute",
        "matcher 'SomeMatch' on column 'tags' has no predicate form",
      ),
    },
  ),
  row("HasResourceAttribute/no resource", hasResourceAttribute("level", gte(3)), {
    cells: {},
    evaluate: fails({ _tag: "MissingResource", attribute: "level" }),
    translate: folds(LEVEL_GTE_3, LEVEL_GTE_3_NEGATED, false),
  }),
  row(
    "HasResourceAttribute/a matcher reading the action, no action",
    hasResourceAttribute("level", eq(action())),
    {
      request: { resource: { level: 5 } },
      evaluate: fails({ _tag: "MissingAction" }),
      translate: failed({ _tag: "MissingAction" }),
    },
  ),

  // HasRelationship
  row("HasRelationship/Related", hasRelationship("owner"), {
    request: doc,
    ports: { RelationshipResolver: relation("Related") },
    evaluate: allows("HasRelationship"),
    translate: refused("HasRelationship", "a relationship is keyed by the row's id and cannot fold"),
  }),
  row("HasRelationship/Unrelated", hasRelationship("owner"), {
    request: doc,
    ports: { RelationshipResolver: relation("Unrelated") },
    evaluate: denies("HasRelationship", "subject 'u1' has no 'owner' relation to 'doc-1'"),
    translate: refused("HasRelationship", "a relationship is keyed by the row's id and cannot fold"),
  }),
  row("HasRelationship/Unknown", hasRelationship("owner"), {
    request: doc,
    ports: { RelationshipResolver: relation("Unknown") },
    evaluate: deniesOpen(
      "HasRelationship",
      "no relationship resolver could confirm the 'owner' relation to 'doc-1'",
    ),
    translate: refused("HasRelationship", "a relationship is keyed by the row's id and cannot fold"),
  }),
  row("HasRelationship/the resolver fails", hasRelationship("owner"), {
    request: doc,
    ports: {
      RelationshipResolver: scriptedPort(relationshipResolverPort, () => PortReply.fail("down")).layer,
    },
    evaluate: fails({
      _tag: "RelationshipResolveError",
      relation: "owner",
      resourceId: "doc-1",
      cause: "down",
    }),
    translate: refused("HasRelationship", "a relationship is keyed by the row's id and cannot fold"),
  }),
  row("HasRelationship/no resource id", hasRelationship("owner"), {
    evaluate: fails({ _tag: "MissingResourceId", relation: "owner" }),
    translate: refused("HasRelationship", "a relationship is keyed by the row's id and cannot fold"),
  }),

  // HasActed and HasNotActed, scope Resource
  row("HasActed/Resource/Acted", hasActed("approve"), {
    request: doc,
    ports: { DecisionHistory: history("Acted") },
    evaluate: allows("HasActed"),
    translate: refused("HasActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasActed/Resource/NotActed", hasActed("approve"), {
    request: doc,
    ports: { DecisionHistory: history("NotActed") },
    evaluate: denies("HasActed", "subject 'u1' has not performed 'approve'"),
    translate: refused("HasActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasActed/Resource/Unknown", hasActed("approve"), {
    request: doc,
    ports: { DecisionHistory: history("Unknown") },
    evaluate: deniesOpen("HasActed", "no history is available for 'approve'"),
    translate: refused("HasActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasActed/Resource/the history fails", hasActed("approve"), {
    request: doc,
    ports: { DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.fail("down")).layer },
    evaluate: fails({ _tag: "DecisionHistoryUnavailable", event: "approve", cause: "down" }),
    translate: refused("HasActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasActed/Resource/no resource id", hasActed("approve"), {
    evaluate: fails({ _tag: "MissingResourceId", relation: "approve" }),
    translate: refused("HasActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasNotActed/Resource/NotActed", hasNotActed("approve"), {
    request: doc,
    ports: { DecisionHistory: history("NotActed") },
    evaluate: allows("HasNotActed"),
    translate: refused("HasNotActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasNotActed/Resource/Acted", hasNotActed("approve"), {
    request: doc,
    ports: { DecisionHistory: history("Acted") },
    evaluate: denies("HasNotActed", "subject 'u1' has already performed 'approve'"),
    translate: refused("HasNotActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasNotActed/Resource/Unknown", hasNotActed("approve"), {
    request: doc,
    ports: { DecisionHistory: history("Unknown") },
    evaluate: deniesOpen("HasNotActed", "no history is available for 'approve'"),
    translate: refused("HasNotActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasNotActed/Resource/the history fails", hasNotActed("approve"), {
    request: doc,
    ports: { DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.fail("down")).layer },
    evaluate: fails({ _tag: "DecisionHistoryUnavailable", event: "approve", cause: "down" }),
    translate: refused("HasNotActed", "a resource-scoped history question is keyed by the row"),
  }),
  row("HasNotActed/Resource/no resource id", hasNotActed("approve"), {
    evaluate: fails({ _tag: "MissingResourceId", relation: "approve" }),
    translate: refused("HasNotActed", "a resource-scoped history question is keyed by the row"),
  }),

  // HasActed and HasNotActed, scope Any
  row("HasActed/Any/Acted", hasActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: history("Acted") },
    evaluate: allows("HasActed"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasActed/Any/NotActed", hasActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: history("NotActed") },
    evaluate: denies("HasActed", "subject 'u1' has not performed 'approve'"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasActed/Any/Unknown", hasActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: history("Unknown") },
    evaluate: deniesOpen("HasActed", "no history is available for 'approve'"),
    translate: folds(FALSE, FALSE),
  }),
  row("HasActed/Any/the history fails", hasActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.fail("down")).layer },
    evaluate: fails({ _tag: "DecisionHistoryUnavailable", event: "approve", cause: "down" }),
    translate: failed({ _tag: "DecisionHistoryUnavailable", event: "approve", cause: "down" }),
  }),
  row("HasNotActed/Any/NotActed", hasNotActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: history("NotActed") },
    evaluate: allows("HasNotActed"),
    translate: folds(TRUE, FALSE),
  }),
  row("HasNotActed/Any/Acted", hasNotActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: history("Acted") },
    evaluate: denies("HasNotActed", "subject 'u1' has already performed 'approve'"),
    translate: folds(FALSE, TRUE),
  }),
  row("HasNotActed/Any/Unknown", hasNotActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: history("Unknown") },
    evaluate: deniesOpen("HasNotActed", "no history is available for 'approve'"),
    translate: folds(FALSE, FALSE),
  }),
  row("HasNotActed/Any/the history fails", hasNotActed("approve", { scope: "Any" }), {
    ports: { DecisionHistory: scriptedPort(decisionHistoryPort, () => PortReply.fail("down")).layer },
    evaluate: fails({ _tag: "DecisionHistoryUnavailable", event: "approve", cause: "down" }),
    translate: failed({ _tag: "DecisionHistoryUnavailable", event: "approve", cause: "down" }),
  }),

  // HasCustom
  row("HasCustom/true", hasCustom("c"), {
    ports: { CustomPredicate: custom(true) },
    evaluate: allows("HasCustom"),
    translate: refused(
      "HasCustom",
      "'c' is opaque, externally-registered logic and cannot be reduced to a resource-independent expression",
    ),
  }),
  row("HasCustom/false", hasCustom("c"), {
    ports: { CustomPredicate: custom(false) },
    evaluate: denies("HasCustom", "custom predicate 'c' returned false"),
    translate: refused(
      "HasCustom",
      "'c' is opaque, externally-registered logic and cannot be reduced to a resource-independent expression",
    ),
  }),
  row("HasCustom/the registry fails", hasCustom("c"), {
    ports: { CustomPredicate: scriptedPort(customPredicatePort, () => PortReply.fail("down")).layer },
    evaluate: fails({ _tag: "CustomPredicateError", name: "c", reason: "down" }),
    translate: refused(
      "HasCustom",
      "'c' is opaque, externally-registered logic and cannot be reduced to a resource-independent expression",
    ),
  }),

  // HasSignature
  row("HasSignature/matched", hasSignature("approved"), {
    request: doc,
    ports: { SignatureHistory: signatureHistoryFromSignatures([approved]) },
    evaluate: allows("HasSignature"),
    translate: refused(
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ),
  }),
  row(
    "HasSignature/matched with a signer role",
    hasSignature("approved", { signerRole: "director" }),
    {
      request: doc,
      ports: { SignatureHistory: signatureHistoryFromSignatures([byDirector]) },
      evaluate: allows("HasSignature"),
      translate: refused(
        "HasSignature",
        "a signature is looked up through an external port and cannot fold into a resource-independent expression",
      ),
    },
  ),
  row("HasSignature/Any/matched", hasSignature("approved", { scope: "Any" }), {
    ports: {
      SignatureHistory: signatureHistoryFromSignatures([{ subjectId: "u1", meaning: "approved" }]),
    },
    evaluate: allows("HasSignature"),
    translate: refused(
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ),
  }),
  row("HasSignature/none on file", hasSignature("approved"), {
    request: doc,
    ports: { SignatureHistory: signatureHistoryFromSignatures([]) },
    evaluate: denies("HasSignature", "no signatures are on file for subject 'u1'"),
    translate: refused(
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ),
  }),
  row(
    "HasSignature/none on file, with a signer role",
    hasSignature("approved", { signerRole: "director" }),
    {
      request: doc,
      ports: { SignatureHistory: signatureHistoryFromSignatures([]) },
      evaluate: denies("HasSignature", "no signatures are on file for subject 'u1'"),
      translate: refused(
        "HasSignature",
        "a signature is looked up through an external port and cannot fold into a resource-independent expression",
      ),
    },
  ),
  row("HasSignature/none matching", hasSignature("approved"), {
    request: doc,
    ports: { SignatureHistory: signatureHistoryFromSignatures([rejected]) },
    evaluate: denies("HasSignature", "subject 'u1' has no signature matching meaning 'approved'"),
    translate: refused(
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ),
  }),
  row(
    "HasSignature/none matching, with a signer role",
    hasSignature("approved", { signerRole: "director" }),
    {
      request: doc,
      ports: { SignatureHistory: signatureHistoryFromSignatures([byManager]) },
      evaluate: denies(
        "HasSignature",
        "subject 'u1' has no signature matching meaning 'approved' and signer role 'director'",
      ),
      translate: refused(
        "HasSignature",
        "a signature is looked up through an external port and cannot fold into a resource-independent expression",
      ),
    },
  ),
  row("HasSignature/the history fails", hasSignature("approved"), {
    request: doc,
    ports: {
      SignatureHistory: scriptedPort(signatureHistoryPort, () => PortReply.fail("down")).layer,
    },
    evaluate: fails({
      _tag: "SignatureHistoryUnavailable",
      subjectId: "u1",
      resourceId: "doc-1",
      cause: "down",
    }),
    translate: refused(
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ),
  }),
  row("HasSignature/no resource id", hasSignature("approved"), {
    evaluate: fails({ _tag: "MissingResourceId", relation: "approved" }),
    translate: refused(
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ),
  }),
];

// ---------------------------------------------------------------------------
// The adapter: runs a row and reads it back as the literals above
// ---------------------------------------------------------------------------

/**
 * A failure as its own enumerable fields plus its `cause`, which an error keeps off its own
 * enumerable fields.
 */
const failureOf = (error: { readonly _tag: string }): Failure => {
  const cause: unknown = Reflect.get(error, "cause");
  return cause === undefined ? { ...error } : { ...error, cause };
};

const observeEvaluated = (r: Row) =>
  evaluate(r.policy, r.request).pipe(
    Effect.provide(testLayer(r.subject, r.ports)),
    Effect.result,
    Effect.map((result): Evaluated => {
      if (Result.isFailure(result)) return { _tag: "Fails", failure: failureOf(result.failure) };
      const d = result.success;
      const mark = !Object.hasOwn(d.trace, "undetermined")
        ? "absent"
        : d.trace.undetermined === true
          ? "true"
          : "other";
      if (isAllowed(d)) {
        return { _tag: "Allows", policyTag: d.trace.policyTag, reason: d.trace.reason, mark };
      }
      return {
        _tag: "Denies",
        policyTag: d.trace.policyTag,
        reason: d.reason,
        traceReason: d.trace.reason ?? "",
        mark,
      };
    }),
  );

type Observed =
  | { readonly _tag: "Folds"; readonly predicate: Predicate }
  | { readonly _tag: "Refused"; readonly policyTag: string; readonly reason: string }
  | { readonly _tag: "Failed"; readonly failure: Failure };

const observeFold = (r: Row, policy: Policy) =>
  toPredicate(policy, r.options).pipe(
    Effect.provide(testLayer(r.subject, r.ports)),
    Effect.result,
    Effect.map((result): Observed => {
      if (Result.isSuccess(result)) return { _tag: "Folds", predicate: result.success };
      const error = result.failure;
      return error._tag === "PolicyNotTranslatable"
        ? { _tag: "Refused", policyTag: error.policyTag, reason: error.reason }
        : { _tag: "Failed", failure: failureOf(error) };
    }),
  );

const titleOf = (r: Row): string => {
  const decided =
    r.evaluate._tag === "Allows"
      ? "allows"
      : r.evaluate._tag === "Denies"
        ? r.evaluate.mark === "true"
          ? "denies, marked undetermined"
          : "denies, established"
        : `fails with ${r.evaluate.failure._tag}`;
  const folded =
    r.translate._tag === "Folds"
      ? `folds to ${r.translate.leaf._tag} and negates to ${r.translate.negated._tag}`
      : r.translate._tag === "Refused"
        ? "is refused by toPredicate"
        : `fails toPredicate with ${r.translate.failure._tag}`;
  return `${r.cell}: ${decided}; ${folded}`;
};

describe("every leaf through evaluate and through toPredicate", () => {
  for (const r of ROWS) {
    it.effect(titleOf(r), () =>
      Effect.gen(function* () {
        const evaluated = yield* observeEvaluated(r);
        assert.deepStrictEqual(evaluated, r.evaluate, `${r.cell}: evaluate`);

        const leaf = yield* observeFold(r, r.policy);
        const negated = yield* observeFold(r, not(r.policy));
        const expected = r.translate;
        if (expected._tag === "Folds") {
          assert.deepStrictEqual(leaf, { _tag: "Folds", predicate: expected.leaf }, `${r.cell}: fold`);
          assert.deepStrictEqual(
            negated,
            { _tag: "Folds", predicate: expected.negated },
            `${r.cell}: negation's fold`,
          );
          if (leaf._tag === "Folds" && r.cells !== undefined) {
            assert.strictEqual(
              evaluatePredicate(leaf.predicate, r.cells),
              expected.admits,
              `${r.cell}: the fold applied to the row's cells`,
            );
          }
          if (leaf._tag === "Folds" && r.cells === undefined) {
            assert.strictEqual(
              evaluatePredicate(leaf.predicate, {}),
              expected.leaf._tag === "True",
              `${r.cell}: the constant fold applied to no cells`,
            );
          }
        } else {
          assert.deepStrictEqual(leaf, expected, `${r.cell}: toPredicate`);
          assert.deepStrictEqual(negated, expected, `${r.cell}: toPredicate of the negation`);
        }
      }),
    );
  }
});
