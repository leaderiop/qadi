// @ts-check
/**
 * The playground's evaluation: four strings in, one plain outcome out (PLAY-01, PLAY-02).
 *
 * Visitor text is decoded only through `@qadi/core`'s untrusted-decode path (`fromJson`, and
 * `untrustedDecoder(...).decodeText` for the subject and the resource), and every verdict, trace and
 * explanation is core's own: this module decides nothing. The one check it owns is a length bound that
 * runs before any decode, so the work a hostile input can cost is capped by something other than the
 * parser. It wires no resolver and no fixture, so the real fail-closed defaults are what a policy that
 * needs a port meets.
 *
 * It is plain JavaScript with JSDoc types, type-checked by `astro check`, because the claims gate runs
 * it with `node` and Node 22.12 cannot import TypeScript. The outcome is a closed union of plain data, so
 * it crosses `postMessage` without a class.
 */
import {
  AuthSubjectWire,
  EvaluationServicesNone,
  ResourceWire,
  currentSubjectLayer,
  decide,
  decideSubject,
  decideSubjects,
  diffTraces,
  explain,
  flippedAt,
  fromJson,
  makeSubject,
  renderExplanation,
  renderTrace,
  toPredicate,
  tracePathKey,
  untrustedDecoder,
} from "@qadi/core";
import { compileSql } from "@qadi/predicate-sql";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { MAX_INPUT_LENGTH, MAX_ROWS, MAX_SUBJECTS } from "./limits.js";
import { capitalized } from "./view.js";

/**
 * @typedef {object} PlaygroundInput
 * @property {string} policy
 * @property {string} subject
 * @property {string} resource
 * @property {string} action
 */

/** Every field a refusal may name: the four of a run, and the two lists the workbench tabs add. */
/** @typedef {"policy" | "subject" | "resource" | "action" | "subjects" | "rows"} PlaygroundField */

/** The four fields a run reads, the only ones its refusals name. */
/** @typedef {"policy" | "subject" | "resource" | "action"} RunField */

/** @typedef {"TooLarge" | "NotJson" | "TooDeep" | "Malformed" | "TooMany"} RefusalReason */

/**
 * A decision core made. `visibleFields` is absent when core's field set is undefined; `obligations` is
 * present on an allow; `reason` on a deny.
 *
 * @typedef {object} Decided
 * @property {"Decided"} _tag
 * @property {"Allow" | "Deny"} verdict
 * @property {string} trace
 * @property {string} explanation
 * @property {ReadonlyArray<string>} [visibleFields]
 * @property {ReadonlyArray<{ readonly id: string, readonly advisory: boolean }>} [obligations]
 * @property {string} [reason]
 */

/**
 * An input the engine refused before evaluating anything. A run refuses only its four fields; a tab's request
 * names the narrower set it reads.
 *
 * @template {PlaygroundField} [F=RunField]
 * @typedef {object} Refused
 * @property {"Refused"} _tag
 * @property {F} input
 * @property {RefusalReason} reason
 * @property {string} message
 */

/**
 * An evaluation core started and could not finish. Never a deny.
 *
 * @typedef {object} Failed
 * @property {"Failed"} _tag
 * @property {string} error The evaluation error's `_tag`.
 * @property {string} message
 */

/** @typedef {Decided | Refused | Failed} PlaygroundOutcome */

export { MAX_INPUT_LENGTH };

const FIELDS = /** @type {const} */ (["policy", "subject", "resource", "action"]);

const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
const resourceDecoder = untrustedDecoder(ResourceWire, { unknownKeys: "refuse" });

/**
 * @template {PlaygroundField} F
 * @param {F} input
 * @param {RefusalReason} reason
 * @param {string} message
 * @returns {Refused<F>}
 */
export const refused = (input, reason, message) => ({ _tag: "Refused", input, reason, message });

/**
 * @template {PlaygroundField} F
 * @param {F} input
 * @param {string} text
 * @returns {Refused<F> | undefined}
 */
export const lengthRefusal = (input, text) =>
  text.length > MAX_INPUT_LENGTH
    ? refused(
        input,
        "TooLarge",
        `${capitalized(input)} is ${text.length.toLocaleString("en-US")} characters long, counted in UTF-16 code units; the limit is ${MAX_INPUT_LENGTH.toLocaleString("en-US")}.`,
      )
    : undefined;

/**
 * @template {PlaygroundField} F
 * @param {F} input
 * @param {number} maxDepth
 * @returns {Refused<F>}
 */
const tooDeep = (input, maxDepth) =>
  refused(input, "TooDeep", `${capitalized(input)} is nested deeper than ${maxDepth} levels.`);

/**
 * `fromJson`'s failure, as a refusal of the policy field.
 *
 * @param {{ readonly _tag: "PolicyNotJson", readonly message: string } | { readonly _tag: "PolicyDecodeTooDeep", readonly maxDepth: number } | { readonly _tag: "SchemaError", readonly message: string }} error
 * @returns {Refused<"policy">}
 */
export const policyRefusal = (error) =>
  Match.value(error).pipe(
    Match.tag("PolicyNotJson", (e) => refused("policy", "NotJson", e.message)),
    Match.tag("PolicyDecodeTooDeep", (e) => tooDeep("policy", e.maxDepth)),
    Match.tag("SchemaError", (e) => refused("policy", "Malformed", e.message)),
    Match.exhaustive,
  );

/**
 * An `untrustedDecoder` refusal, as a refusal of the named field.
 *
 * `Match.tag` chains and not `Match.tagsExhaustive({...})`: in a JavaScript file an object literal is
 * open-ended, so `keyof` of the handler table widens to `string` and the exhaustiveness check cannot read it.
 *
 * @template {PlaygroundField} F
 * @param {F} input
 * @param {import("@qadi/core").UntrustedRefusal} refusal
 * @returns {Refused<F>}
 */
export const decodeRefusal = (input, refusal) =>
  Match.value(refusal).pipe(
    Match.tag("NotJson", (r) => refused(input, "NotJson", r.message)),
    Match.tag("TooDeep", (r) => tooDeep(input, r.maxDepth)),
    Match.tag("Malformed", (r) => refused(input, "Malformed", r.message)),
    Match.exhaustive,
  );

/**
 * @param {string} error
 * @param {string} message
 * @returns {Failed}
 */
export const failed = (error, message) => ({ _tag: "Failed", error, message });

/**
 * The text of a core error. Most carry it in `message`, but `PolicyNotTranslatable` and `PredicateNotRenderable`
 * leave `message` empty and put it in `reason`, and `MissingAction` and `PolicyTooDeep` carry neither: the empty
 * string is the honest answer there, and the page hides its mono block for it.
 *
 * @param {{ readonly message?: unknown, readonly reason?: unknown }} error
 * @returns {string}
 */
export const errorText = (error) =>
  typeof error.message === "string" && error.message !== ""
    ? error.message
    : typeof error.reason === "string"
      ? error.reason
      : "";

/**
 * The first named field whose text is over the bound, in the order given.
 *
 * @template {PlaygroundField} F
 * @param {Readonly<Record<string, string>>} input
 * @param {ReadonlyArray<F>} fields
 * @returns {Refused<F> | undefined}
 */
const boundFields = (input, fields) => {
  for (const field of fields) {
    const refusal = lengthRefusal(field, input[field] ?? "");
    if (refusal !== undefined) return refusal;
  }
  return undefined;
};

/**
 * @param {string} trace
 * @param {string} explanation
 * @param {string} reason
 * @returns {Decided}
 */
const denied = (trace, explanation, reason) => ({
  _tag: "Decided",
  verdict: "Deny",
  trace,
  explanation,
  reason,
});

/**
 * @param {string} trace
 * @param {string} explanation
 * @param {ReadonlyArray<string> | undefined} visibleFields
 * @param {ReadonlyArray<{ readonly id: string, readonly advisory: boolean }>} obligations
 * @returns {Decided}
 */
const allowed = (trace, explanation, visibleFields, obligations) => ({
  _tag: "Decided",
  verdict: "Allow",
  trace,
  explanation,
  ...(visibleFields === undefined ? {} : { visibleFields: [...visibleFields] }),
  obligations,
});

/**
 * The options every evaluation takes: the resource, and the action unless it is empty (an empty action means none).
 *
 * @param {string} action
 * @param {import("@qadi/core").Resource} resource
 */
const evaluateOptions = (action, resource) => ({ resource, ...(action === "" ? {} : { action }) });

const SHARED_FIELDS = /** @type {const} */ (["policy", "resource", "action"]);

/**
 * The policy and the resource every row or subject of a request is decided against, or the first refusal: the
 * three lengths, then the policy, then the resource. The subject is never decoded here, since a row's or a list
 * element's refusal is that entry's own.
 */
const decodeShared = Effect.fn("playground.decodeShared")(
  /**
   * @param {{ readonly policy: string, readonly resource: string, readonly action: string }} input
   */
  function* (input) {
    const oversized = boundFields(input, SHARED_FIELDS);
    if (oversized !== undefined) return oversized;
    const policy = yield* Effect.result(fromJson(input.policy));
    if (Result.isFailure(policy)) return policyRefusal(policy.failure);
    const resource = resourceDecoder.decodeText(input.resource);
    if (Result.isFailure(resource)) return decodeRefusal("resource", resource.failure);
    return { _tag: /** @type {const} */ ("Shared"), policy: policy.success, resource: resource.success };
  },
);

/**
 * The four inputs decoded and decided: the policy and core's decision, or the run's refusal or failure.
 *
 * The one place a scenario's text becomes a decision, so a run and a diff's pin or compare cannot read the
 * same four strings two ways. Order: the four lengths first, in field order, then decoding in the order policy,
 * subject, resource, so the first refusal wins and is the same one wherever the page runs. An empty action
 * means no action.
 */
const decideScenario = Effect.fn("playground.decideScenario")(
  /**
   * @param {PlaygroundInput} input
   */
  function* (input) {
    const oversized = boundFields(input, FIELDS);
    if (oversized !== undefined) return oversized;

    const policy = yield* Effect.result(fromJson(input.policy));
    if (Result.isFailure(policy)) return policyRefusal(policy.failure);

    const wire = subjectDecoder.decodeText(input.subject);
    if (Result.isFailure(wire)) return decodeRefusal("subject", wire.failure);
    const subject = makeSubject(wire.success);

    const resource = resourceDecoder.decodeText(input.resource);
    if (Result.isFailure(resource)) return decodeRefusal("resource", resource.failure);

    const decision = yield* Effect.result(
      decide(policy.success, evaluateOptions(input.action, resource.success)).pipe(
        Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))),
      ),
    );
    if (Result.isFailure(decision)) return failed(decision.failure._tag, decision.failure.message);
    return { _tag: /** @type {const} */ ("Made"), policy: policy.success, decision: decision.success };
  },
);

/**
 * Evaluates the four inputs with the real `@qadi/core` and answers with plain data. Never fails and needs
 * no services: a refusal and an evaluation failure are values of the outcome.
 */
export const runPlayground = Effect.fn("playground.run")(
  /**
   * @param {PlaygroundInput} input
   */
  function* (input) {
    const scenario = yield* decideScenario(input);
    if (scenario._tag !== "Made") return scenario;

    const made = scenario.decision;
    const trace = renderTrace(made.trace);
    const explanation = renderExplanation(explain(scenario.policy));
    if (made._tag === "Deny") return denied(trace, explanation, made.reason);
    return allowed(
      trace,
      explanation,
      made.visibleFields,
      made.obligations.map((o) => ({ id: o.id, advisory: o.advisory })),
    );
  },
);

/** @typedef {import("@qadi/predicate-sql").SqlDialect} SqlDialect */

/**
 * @typedef {object} SqlInput
 * @property {string} policy
 * @property {string} subject
 * @property {string} action
 * @property {SqlDialect} dialect
 */

/**
 * `@qadi/predicate-sql`'s own fragment: the text carries placeholders and the values travel in `params`.
 * `constant` is set when core folded the policy to `True` or `False` before compiling.
 *
 * @typedef {object} Compiled
 * @property {"Compiled"} _tag
 * @property {string} text
 * @property {Array<string | number | boolean | null>} params
 * @property {"true" | "false" | null} constant
 */

/**
 * A policy core or the compiler refused to turn into a row filter: its error's `_tag` and text.
 *
 * @typedef {object} NotCompilable
 * @property {"NotCompilable"} _tag
 * @property {string} error
 * @property {string} message
 */

/** @typedef {Compiled | NotCompilable | Refused<"policy" | "subject" | "action">} SqlOutcome */

/**
 * @param {string} text
 * @param {ReadonlyArray<string | number | boolean | null>} params
 * @param {"true" | "false" | null} constant
 * @returns {Compiled}
 */
const compiled = (text, params, constant) => ({ _tag: "Compiled", text, params: [...params], constant });

/**
 * @param {string} error
 * @param {string} message
 * @returns {NotCompilable}
 */
const notCompilable = (error, message) => ({ _tag: "NotCompilable", error, message });

const SQL_FIELDS = /** @type {const} */ (["policy", "subject", "action"]);

/**
 * Compiles the policy to a SQL `WHERE` fragment with core's `toPredicate` and `@qadi/predicate-sql`'s
 * `compileSql`, for the subject and action given; the resource is not an input, since a predicate selects
 * rows. Every failure of either step is `NotCompilable`: `Failed` stays the word for a decision that could not
 * be made.
 */
export const runSql = Effect.fn("playground.sql")(
  /**
   * @param {SqlInput} input
   */
  function* (input) {
    const oversized = boundFields(input, SQL_FIELDS);
    if (oversized !== undefined) return oversized;

    const policy = yield* Effect.result(fromJson(input.policy));
    if (Result.isFailure(policy)) return policyRefusal(policy.failure);

    const wire = subjectDecoder.decodeText(input.subject);
    if (Result.isFailure(wire)) return decodeRefusal("subject", wire.failure);

    const built = yield* Effect.result(
      Effect.gen(function* () {
        const predicate = yield* toPredicate(policy.success, input.action === "" ? {} : { action: input.action });
        const fragment = yield* compileSql(predicate, { dialect: input.dialect });
        return { predicate, fragment };
      }).pipe(
        Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(makeSubject(wire.success)))),
      ),
    );
    if (Result.isFailure(built)) return notCompilable(built.failure._tag, errorText(built.failure));

    const { predicate, fragment } = built.success;
    const constant = predicate._tag === "True" ? "true" : predicate._tag === "False" ? "false" : null;
    return compiled(fragment.text, fragment.params, constant);
  },
);

/**
 * @param {SqlInput} input
 * @returns {Promise<SqlOutcome>}
 */
export const runSqlPromise = (input) => Effect.runPromise(runSql(input));

/**
 * @typedef {object} AssertionsInput
 * @property {string} policy
 * @property {string} resource
 * @property {string} action
 * @property {ReadonlyArray<{ readonly subject: string }>} rows
 */

/**
 * One row's decision, as core made it. `reason` is core's deny reason, `null` on an allow.
 *
 * @typedef {object} RowDecided
 * @property {"RowDecided"} _tag
 * @property {number} index The row's 0-based position in the input.
 * @property {"Allow" | "Deny"} verdict
 * @property {string | null} reason
 */

/**
 * A row whose subject text was refused, which refuses that row and nothing else.
 *
 * @typedef {object} RowRefused
 * @property {"RowRefused"} _tag
 * @property {number} index
 * @property {"subject"} input
 * @property {RefusalReason} reason
 * @property {string} message
 */

/**
 * A row whose evaluation core started and could not finish. Never a deny.
 *
 * @typedef {object} RowFailed
 * @property {"RowFailed"} _tag
 * @property {number} index
 * @property {string} error The evaluation error's `_tag`.
 * @property {string} message
 */

/**
 * @typedef {object} Asserted
 * @property {"Asserted"} _tag
 * @property {Array<RowDecided | RowRefused | RowFailed>} rows One per input row, in input order.
 */

/** @typedef {Asserted | Refused<"rows" | "policy" | "resource" | "action">} AssertionsOutcome */

/**
 * @typedef {object} WhoInput
 * @property {string} policy
 * @property {string} resource
 * @property {string} action
 * @property {string} subjects The list's JSON text.
 */

/**
 * @typedef {object} WhoDecided
 * @property {number} position The subject's 1-based position in the list.
 * @property {string} id
 * @property {"Allow" | "Deny"} verdict
 * @property {string | null} reason
 */

/**
 * @typedef {object} WhoFailed
 * @property {number} position
 * @property {string} id
 * @property {string} error The evaluation error's `_tag`.
 * @property {string} message
 */

/**
 * `decided` and `failed` each keep input order. A failed subject is never a decided one.
 *
 * @typedef {object} Answered
 * @property {"Answered"} _tag
 * @property {Array<WhoDecided>} decided
 * @property {Array<WhoFailed>} failed
 */

/** @typedef {Answered | Refused<"subjects" | "policy" | "resource" | "action">} WhoOutcome */

/**
 * @param {import("@qadi/core").Decision} decision
 * @returns {{ verdict: "Allow" | "Deny", reason: string | null }}
 */
const verdictOf = (decision) => ({
  verdict: decision._tag,
  reason: decision._tag === "Deny" ? decision.reason : null,
});

/**
 * @param {Array<RowDecided | RowRefused | RowFailed>} rows
 * @returns {Asserted}
 */
const asserted = (rows) => ({ _tag: "Asserted", rows });

/**
 * @param {Array<WhoDecided>} decided
 * @param {Array<WhoFailed>} failed
 * @returns {Answered}
 */
const answeredWho = (decided, failed) => ({ _tag: "Answered", decided, failed });

/**
 * @param {number} index
 * @param {Refused<"subject">} refusal
 * @returns {RowRefused}
 */
const rowRefused = (index, refusal) => ({
  _tag: "RowRefused",
  index,
  input: "subject",
  reason: refusal.reason,
  message: refusal.message,
});

/**
 * Decides every row against one policy, resource and action, each on its own with core's `decideSubject`: a
 * row's refusal or failure is that row's value and the other rows are still decided. More than `MAX_ROWS` rows
 * is refused before anything else.
 */
export const runAssertions = Effect.fn("playground.assertions")(
  /**
   * @param {AssertionsInput} input
   */
  function* (input) {
    if (input.rows.length > MAX_ROWS) {
      return refused("rows", "TooMany", `Assertions hold ${input.rows.length} rows; the limit is ${MAX_ROWS}.`);
    }
    const shared = yield* decodeShared(input);
    if (shared._tag === "Refused") return shared;
    const options = evaluateOptions(input.action, shared.resource);

    /** @type {Array<RowDecided | RowRefused | RowFailed>} */
    const rows = [];
    for (const [index, row] of input.rows.entries()) {
      const oversized = lengthRefusal("subject", row.subject);
      if (oversized !== undefined) {
        rows.push(rowRefused(index, oversized));
        continue;
      }
      const wire = subjectDecoder.decodeText(row.subject);
      if (Result.isFailure(wire)) {
        rows.push(rowRefused(index, decodeRefusal("subject", wire.failure)));
        continue;
      }
      const outcome = yield* decideSubject(shared.policy, makeSubject(wire.success), options);
      rows.push(
        outcome._tag === "SubjectDecided"
          ? { _tag: "RowDecided", index, ...verdictOf(outcome.decision) }
          : { _tag: "RowFailed", index, error: outcome.error._tag, message: errorText(outcome.error) },
      );
    }
    return asserted(rows);
  },
  Effect.provide(EvaluationServicesNone),
);

/**
 * @param {AssertionsInput} input
 * @returns {Promise<AssertionsOutcome>}
 */
export const runAssertionsPromise = (input) => Effect.runPromise(runAssertions(input));

const subjectList = untrustedDecoder(Schema.Array(Schema.Unknown), { unknownKeys: "refuse" });

/**
 * Decides one policy for a list of subjects with core's `decideSubjects`, which keeps a subject whose evaluation
 * failed apart from the decisions. The list is decoded as an array of unknown values (bounded and depth-guarded),
 * its length is checked before any element is read, and each element is then decoded as a subject: the first that
 * is not one refuses the whole request, naming its 1-based position.
 */
export const runWhoCan = Effect.fn("playground.whoCan")(
  /**
   * @param {WhoInput} input
   */
  function* (input) {
    const oversized = boundFields(input, ["subjects"]);
    if (oversized !== undefined) return oversized;
    const shared = yield* decodeShared(input);
    if (shared._tag === "Refused") return shared;

    const list = subjectList.decodeText(input.subjects);
    if (Result.isFailure(list)) return decodeRefusal("subjects", list.failure);
    if (list.success.length > MAX_SUBJECTS) {
      return refused(
        "subjects",
        "TooMany",
        `Subjects hold ${list.success.length} entries; the limit is ${MAX_SUBJECTS}.`,
      );
    }

    /** @type {Array<import("@qadi/core").AuthSubject>} */
    const subjects = [];
    for (const [index, element] of list.success.entries()) {
      const wire = subjectDecoder.decode(element);
      if (Result.isFailure(wire)) {
        const refusal = decodeRefusal("subjects", wire.failure);
        return refused("subjects", refusal.reason, `Subject ${index + 1}: ${refusal.message}`);
      }
      subjects.push(makeSubject(wire.success));
    }

    const answered = yield* decideSubjects(shared.policy, subjects, evaluateOptions(input.action, shared.resource));
    // A position is found by the subject object itself: two subjects may share an id.
    return answeredWho(
      answered.decisions.map((row) => ({
        position: subjects.indexOf(row.subject) + 1,
        id: row.subject.id,
        ...verdictOf(row.decision),
      })),
      answered.failures.map((row) => ({
        position: subjects.indexOf(row.subject) + 1,
        id: row.subject.id,
        error: row.error._tag,
        message: errorText(row.error),
      })),
    );
  },
  Effect.provide(EvaluationServicesNone),
);

/**
 * @param {WhoInput} input
 * @returns {Promise<WhoOutcome>}
 */
export const runWhoCanPromise = (input) => Effect.runPromise(runWhoCan(input));

/**
 * One difference between two traces, as plain data: core's `TraceDifference` with its path as the canonical
 * text (`"$"`, `"$.0.2"`), `undefined` as `null`, and an obligation as `{ id, advisory }`. Every difference
 * carries `kind`, `path` and `policyTag`.
 *
 * @typedef {{ readonly path: string, readonly policyTag: string }} DifferenceBase
 * @typedef {DifferenceBase & { readonly kind: "VerdictChanged", readonly label: string | null, readonly before: boolean, readonly after: boolean, readonly beforeReason: string | null, readonly afterReason: string | null }} VerdictChangedRow
 * @typedef {DifferenceBase & { readonly kind: "ReasonChanged", readonly before: string | null, readonly after: string | null }} ReasonChangedRow
 * @typedef {DifferenceBase & { readonly kind: "UndeterminedChanged", readonly before: boolean, readonly after: boolean }} UndeterminedChangedRow
 * @typedef {DifferenceBase & { readonly kind: "PolicyTagChanged", readonly before: string, readonly after: string }} PolicyTagChangedRow
 * @typedef {DifferenceBase & { readonly kind: "LabelChanged", readonly before: string | null, readonly after: string | null }} LabelChangedRow
 * @typedef {DifferenceBase & { readonly kind: "ChildCountChanged", readonly before: number, readonly after: number }} ChildCountChangedRow
 * @typedef {DifferenceBase & { readonly kind: "FieldsChanged", readonly before: ReadonlyArray<string> | null, readonly after: ReadonlyArray<string> | null }} FieldsChangedRow
 * @typedef {DifferenceBase & { readonly kind: "ObligationsChanged", readonly before: ReadonlyArray<{ readonly id: string, readonly advisory: boolean }>, readonly after: ReadonlyArray<{ readonly id: string, readonly advisory: boolean }> }} ObligationsChangedRow
 * @typedef {VerdictChangedRow | ReasonChangedRow | UndeterminedChangedRow | PolicyTagChangedRow | LabelChangedRow | ChildCountChangedRow | FieldsChangedRow | ObligationsChangedRow} Difference
 */

/** @typedef {PlaygroundInput} DiffFields The four strings a pin or a compare decides. */

/**
 * @typedef {object} Pinned
 * @property {"Pinned"} _tag
 * @property {"Allow" | "Deny"} verdict The pinned run's verdict.
 */

/**
 * @typedef {object} Cleared
 * @property {"Cleared"} _tag
 */

/**
 * @typedef {object} NoBaseline
 * @property {"NoBaseline"} _tag
 */

/**
 * `differences` is core's `diffTraces` in its own order (depth-first, parents first); `flippedAt` is the path of
 * the outermost verdict flip, which core's `flippedAt` finds, or `null` when no verdict changed.
 *
 * @typedef {object} Diffed
 * @property {"Diffed"} _tag
 * @property {Array<Difference>} differences
 * @property {string | null} flippedAt
 */

/** @typedef {Pinned | Cleared | NoBaseline | Diffed | Refused | Failed} DiffOutcome */

/**
 * @param {string | undefined} value
 * @returns {string | null}
 */
const orNull = (value) => (value === undefined ? null : value);

/**
 * @param {ReadonlyArray<import("@qadi/core").Obligation>} obligations
 * @returns {Array<{ id: string, advisory: boolean }>}
 */
const obligationRows = (obligations) => obligations.map((o) => ({ id: o.id, advisory: o.advisory }));

/**
 * @param {"Allow" | "Deny"} verdict
 * @returns {Pinned}
 */
const pinned = (verdict) => ({ _tag: "Pinned", verdict });

/**
 * @param {Array<Difference>} differences
 * @param {string | null} flipped
 * @returns {Diffed}
 */
const diffed = (differences, flipped) => ({ _tag: "Diffed", differences, flippedAt: flipped });

/**
 * One of core's differences as a plain row. A `Match.tag` chain ending in `Match.exhaustive`, so a ninth kind in
 * core is a type error here rather than a row the page cannot read.
 *
 * @param {import("@qadi/core").TraceDifference} difference
 * @returns {Difference}
 */
const differenceOf = (difference) => {
  const path = tracePathKey(difference.path);
  const { policyTag } = difference;
  return Match.value(difference).pipe(
    Match.tag("VerdictChanged", (d) => ({
      kind: /** @type {const} */ ("VerdictChanged"),
      path,
      policyTag,
      label: orNull(d.label),
      before: d.before,
      after: d.after,
      beforeReason: orNull(d.beforeReason),
      afterReason: orNull(d.afterReason),
    })),
    Match.tag("ReasonChanged", (d) => ({
      kind: /** @type {const} */ ("ReasonChanged"),
      path,
      policyTag,
      before: orNull(d.before),
      after: orNull(d.after),
    })),
    Match.tag("UndeterminedChanged", (d) => ({
      kind: /** @type {const} */ ("UndeterminedChanged"),
      path,
      policyTag,
      before: d.before,
      after: d.after,
    })),
    Match.tag("PolicyTagChanged", (d) => ({
      kind: /** @type {const} */ ("PolicyTagChanged"),
      path,
      policyTag,
      before: d.before,
      after: d.after,
    })),
    Match.tag("LabelChanged", (d) => ({
      kind: /** @type {const} */ ("LabelChanged"),
      path,
      policyTag,
      before: orNull(d.before),
      after: orNull(d.after),
    })),
    Match.tag("ChildCountChanged", (d) => ({
      kind: /** @type {const} */ ("ChildCountChanged"),
      path,
      policyTag,
      before: d.before,
      after: d.after,
    })),
    Match.tag("FieldsChanged", (d) => ({
      kind: /** @type {const} */ ("FieldsChanged"),
      path,
      policyTag,
      before: d.before === undefined ? null : [...d.before],
      after: d.after === undefined ? null : [...d.after],
    })),
    Match.tag("ObligationsChanged", (d) => ({
      kind: /** @type {const} */ ("ObligationsChanged"),
      path,
      policyTag,
      before: obligationRows(d.before),
      after: obligationRows(d.after),
    })),
    Match.exhaustive,
  );
};

/** @type {Cleared} */
const CLEARED = { _tag: "Cleared" };

/** @type {NoBaseline} */
const NO_BASELINE = { _tag: "NoBaseline" };

/**
 * One baseline slot and the three operations on it. The slot belongs to the session, so the engine holds no
 * module state: a test makes its own session, and the worker, the only owner of one, keeps it for the page's
 * lifetime and loses it with the worker.
 *
 * `pin` decides the four strings and keeps the trace, or answers with the run's refusal or failure and keeps the
 * old slot. `compare` decides them again and answers `NoBaseline`, or core's `diffTraces` and `flippedAt` of the
 * baseline against that run. `clear` empties the slot. A baseline is a trace core made, never one this module
 * built.
 */
export const makeDiffSession = () => {
  /** @type {{ readonly trace: import("@qadi/core").Trace, readonly verdict: "Allow" | "Deny" } | undefined} */
  let baseline;

  const pin = Effect.fn("playground.diffPin")(
    /**
     * @param {DiffFields} fields
     */
    function* (fields) {
      const scenario = yield* decideScenario(fields);
      if (scenario._tag !== "Made") return scenario;
      baseline = { trace: scenario.decision.trace, verdict: scenario.decision._tag };
      return pinned(baseline.verdict);
    },
  );

  const compare = Effect.fn("playground.diffCompare")(
    /**
     * @param {DiffFields} fields
     */
    function* (fields) {
      const scenario = yield* decideScenario(fields);
      if (scenario._tag !== "Made") return scenario;
      if (baseline === undefined) return NO_BASELINE;
      const current = scenario.decision.trace;
      const flipped = flippedAt(baseline.trace, current);
      return diffed(
        diffTraces(baseline.trace, current).map(differenceOf),
        flipped === undefined ? null : tracePathKey(flipped.path),
      );
    },
  );

  const clear = () =>
    Effect.sync(() => {
      baseline = undefined;
      return CLEARED;
    });

  return { pin, compare, clear };
};

/**
 * `runPlayground` run to its outcome by this module's own `effect`, so a caller outside the app (the claims
 * gate) never runs the Effect with a copy it resolved itself.
 *
 * @param {PlaygroundInput} input
 * @returns {Promise<PlaygroundOutcome>}
 */
export const runPlaygroundPromise = (input) => Effect.runPromise(runPlayground(input));
