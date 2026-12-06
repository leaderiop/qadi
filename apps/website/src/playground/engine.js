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
  explain,
  fromJson,
  makeSubject,
  renderExplanation,
  renderTrace,
  toPredicate,
  untrustedDecoder,
} from "@qadi/core";
import { compileSql } from "@qadi/predicate-sql";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import { MAX_INPUT_LENGTH } from "./limits.js";
import { capitalized } from "./view.js";

/**
 * @typedef {object} PlaygroundInput
 * @property {string} policy
 * @property {string} subject
 * @property {string} resource
 * @property {string} action
 */

/** @typedef {"policy" | "subject" | "resource" | "action"} PlaygroundField */

/** @typedef {"TooLarge" | "NotJson" | "TooDeep" | "Malformed"} RefusalReason */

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
 * An input the engine refused before evaluating anything.
 *
 * @typedef {object} Refused
 * @property {"Refused"} _tag
 * @property {PlaygroundField} input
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
 * @param {PlaygroundField} input
 * @param {RefusalReason} reason
 * @param {string} message
 * @returns {Refused}
 */
export const refused = (input, reason, message) => ({ _tag: "Refused", input, reason, message });

/**
 * @param {PlaygroundField} input
 * @param {string} text
 * @returns {Refused | undefined}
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
 * @param {PlaygroundField} input
 * @param {number} maxDepth
 * @returns {Refused}
 */
const tooDeep = (input, maxDepth) =>
  refused(input, "TooDeep", `${capitalized(input)} is nested deeper than ${maxDepth} levels.`);

/**
 * `fromJson`'s failure, as a refusal of the policy field.
 *
 * @param {{ readonly _tag: "PolicyNotJson", readonly message: string } | { readonly _tag: "PolicyDecodeTooDeep", readonly maxDepth: number } | { readonly _tag: "SchemaError", readonly message: string }} error
 * @returns {Refused}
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
 * @param {PlaygroundField} input
 * @param {import("@qadi/core").UntrustedRefusal} refusal
 * @returns {Refused}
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
 * @param {Readonly<Record<string, string>>} input
 * @param {ReadonlyArray<PlaygroundField>} fields
 * @returns {Refused | undefined}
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
 * Evaluates the four inputs with the real `@qadi/core` and answers with plain data. Never fails and needs
 * no services: a refusal and an evaluation failure are values of the outcome.
 *
 * Order: the four lengths first, in field order, then decoding in the order policy, subject, resource, so
 * the first refusal wins and is the same one wherever the page runs. An empty action means no action.
 */
export const runPlayground = Effect.fn("playground.run")(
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
      decide(policy.success, {
        resource: resource.success,
        ...(input.action === "" ? {} : { action: input.action }),
      }).pipe(
        Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))),
      ),
    );
    if (Result.isFailure(decision)) return failed(decision.failure._tag, decision.failure.message);

    const made = decision.success;
    const trace = renderTrace(made.trace);
    const explanation = renderExplanation(explain(policy.success));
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

/** @typedef {Compiled | NotCompilable | Refused} SqlOutcome */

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
 * `runPlayground` run to its outcome by this module's own `effect`, so a caller outside the app (the claims
 * gate) never runs the Effect with a copy it resolved itself.
 *
 * @param {PlaygroundInput} input
 * @returns {Promise<PlaygroundOutcome>}
 */
export const runPlaygroundPromise = (input) => Effect.runPromise(runPlayground(input));
