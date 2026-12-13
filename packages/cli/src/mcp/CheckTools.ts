import { valueLabel } from "@qadi/core";
import type { EvaluationOutcome, Policy, Redaction } from "@qadi/core";
import { inspect, PinWire, simulate } from "@qadi/devtools";
import type { CatalogueWire, SimulationInput } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import { readBacklog } from "../Backlog.ts";
import { ACTION_BOUND, POLICY_REF_BOUND } from "../Bounds.ts";
import { explanationNodeOf } from "../Explain.ts";
import type { Upstream } from "../Upstream.ts";
import { CheckAnswer, ToolRefusal } from "./Answers.ts";
import { decodeInput, jsonTextParam } from "./Inputs.ts";
import { projected } from "./McpRedaction.ts";
import { resolvePolicy } from "./PolicyRef.ts";
import { requireGrants, toolRefusal } from "./ToolGrant.ts";
import { MCP_PREAMBLE, readAnnotations, untrusted } from "./Untrusted.ts";

/** The input a simulation takes, as the pin codec states it: one definition of a subject and of each fixture row, shared with the dock's stored pins. */
const input = PinWire.fields.input.fields;

/** The subject an agent describes, decoded as a stored pin's subject is. */
const SubjectText = input.subject;

/** The resource an agent describes: a JSON object, which is all `evaluate` can read by path. */
const ResourceText = Schema.JsonObject;

const policyParam = Schema.String.check(Schema.isMaxLength(POLICY_REF_BOUND)).annotate({
  description: "A policy of the catalogue by name, or a policy a held decision names by its name#hash ref.",
});

const actionParam = Schema.String.check(Schema.isMaxLength(ACTION_BOUND)).annotate({
  description: "The action asked, as the policy names it.",
});

/**
 * The parameters of `check`: a policy reference, the subject and the resource as bounded JSON text, and the action.
 *
 * A text over its bound is refused as invalid parameters before the handler runs, and a text that does not decode is the typed
 * `InputRefused` naming the parameter and never a fragment of the text (ADR-QD-249, T-127-90).
 */
export const CheckParameters = Schema.Struct({
  policy: policyParam,
  subject: jsonTextParam('The subject asking, as JSON: {"id", "roles"?, "permissions"?, "attributes"?}.'),
  action: actionParam,
  resource: jsonTextParam("The resource asked about, as a JSON object."),
});
export type CheckParameters = typeof CheckParameters.Type;

/**
 * The `check` tool: would this subject be allowed to do this, asked of one policy over no stored data (DVMCP-01).
 *
 * Its annotations are `readAnnotations`: they describe that it changes nothing to a client and are never the boundary, which is
 * that no write tool is registered and that the evaluation runs sealed through `@qadi/devtools`' `simulate` and reads no store.
 */
export const check = Tool.make("check", {
  description: `${MCP_PREAMBLE} Ask whether a subject may perform an action on a resource under one policy, answered by the evaluator the server itself runs, sealed and over no stored data. The policy is a catalogue name or the name#hash ref of a policy a held decision names. Subject and resource are JSON text. Answers Allow or Deny, what an allow permits and owes, and the top of the explanation; an evaluation that failed answers Failed and is never a denial.`,
  parameters: CheckParameters,
  success: CheckAnswer,
  failure: ToolRefusal,
}).annotateMerge(readAnnotations);

/**
 * The policy `ref` names: the catalogue's first, so a name an operator declared is asked of no record, and only then the
 * policies the server's records name, read projected by `using` (`resolvePolicy`).
 */
const policyOf = (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined, ref: string) =>
  Effect.gen(function* () {
    const declared = resolvePolicy(ref, catalogue, []);
    if (Result.isSuccess(declared)) return declared.success;
    const backlog = yield* readBacklog(upstream).pipe(Effect.scoped, Effect.mapError(toolRefusal));
    return yield* Effect.fromResult(
      resolvePolicy(
        ref,
        catalogue,
        backlog.map((stored) => projected(stored, using)),
      ),
    );
  });

/**
 * The answer one evaluation makes: the verdict, what an allow permits and owes, the top of the explanation, or `Failed`.
 *
 * Only `simulate`'s own outcome is read: an allow's fields and duties and the root of its tree, a denial's tree, and the tag of
 * a failure, which is never read as a denial (INV-QD-006). Every string a policy or a duty wrote is fenced.
 */
export const answerOf = (policy: Policy, outcome: EvaluationOutcome): CheckAnswer =>
  Match.value(outcome).pipe(
    Match.tagsExhaustive({
      Failed: ({ error }): CheckAnswer => ({ _tag: "Failed", error: untrusted(error._tag, "label") }),
      Decided: ({ decision }): CheckAnswer =>
        Match.value(decision).pipe(
          Match.tagsExhaustive({
            Allow: (allow): CheckAnswer => ({
              _tag: "Evaluated",
              verdict: "Allow",
              fields:
                allow.visibleFields === undefined
                  ? { _tag: "EveryField" }
                  : { _tag: "Fields", names: allow.visibleFields.map((name) => untrusted(name, "id")) },
              obligations: allow.obligations.map((duty) => ({
                id: untrusted(duty.id, "label"),
                advisory: duty.advisory,
                attributes: untrusted(valueLabel(duty.attributes), "label"),
              })),
              top: explanationNodeOf(0, inspect(policy, allow.trace)),
            }),
            Deny: (deny): CheckAnswer => ({
              _tag: "Evaluated",
              verdict: "Deny",
              fields: { _tag: "NotApplicable" },
              obligations: [],
              top: explanationNodeOf(0, inspect(policy, deny.trace)),
            }),
          }),
        ),
    }),
  );

/** The input of one question: the decoded subject and resource and the action, over no fixture rows. */
const questionOf = (
  subject: SimulationInput["subject"],
  action: string,
  resource: NonNullable<SimulationInput["resource"]>,
): SimulationInput => ({ subject, action, resource });

/**
 * The handler of `check` for one upstream: `read` first, then the inputs, then the policy, then one sealed evaluation over no
 * fixtures.
 *
 * A token without `read` is refused before anything is decoded or read, a text that does not decode is refused before the
 * server's records are read for a policy, and the evaluation is `@qadi/devtools`' `simulate` and nothing else (ADR-QD-004).
 */
export const checkHandler =
  (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined) =>
  (query: CheckParameters): Effect.Effect<CheckAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "check");
      const subject = yield* decodeInput("subject", query.subject, SubjectText);
      const resource = yield* decodeInput("resource", query.resource, ResourceText);
      const policy = yield* policyOf(upstream, using, catalogue, query.policy);
      return answerOf(policy, yield* simulate(policy, questionOf(subject, query.action, resource)));
    });
