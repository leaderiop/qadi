import { valueLabel } from "@qadi/core";
import type { EvaluationOutcome, Policy, Redaction } from "@qadi/core";
import { inspect, PinWire, simulate } from "@qadi/devtools";
import type { CatalogueWire, SimulationInput } from "@qadi/devtools";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import * as TestClock from "effect/testing/TestClock";
import { readBacklog } from "../Backlog.ts";
import { ACTION_BOUND, AT_TEXT_BOUND, POLICY_REF_BOUND } from "../Bounds.ts";
import { explanationNodeOf } from "../Explain.ts";
import type { Upstream } from "../Upstream.ts";
import { CheckAnswer, SimulateAnswer, ToolRefusal } from "./Answers.ts";
import { measuredAnswer } from "./Drafts.ts";
import type { DraftOverlayShape } from "./Drafts.ts";
import { decodeInput, FixturesText, jsonTextParam } from "./Inputs.ts";
import { projected } from "./McpRedaction.ts";
import { MCP_FIXTURES } from "./McpSource.ts";
import { draftOf, resolvePolicy } from "./PolicyRef.ts";
import { requireGrants, toolRefusal } from "./ToolGrant.ts";
import { MCP_PREAMBLE, readAnnotations, untrusted } from "./Untrusted.ts";

/** The input a simulation takes, as the pin codec states it: one definition of a subject and of each fixture row, shared with the dock's stored pins. */
const input = PinWire.fields.input.fields;

/** The subject an agent describes, decoded as a stored pin's subject is. */
export const SubjectText = input.subject;

/** The resource an agent describes: a JSON object, which is all `evaluate` can read by path. */
export const ResourceText = Schema.JsonObject;

export const policyParam = Schema.String.check(Schema.isMaxLength(POLICY_REF_BOUND)).annotate({
  description: "A policy of the catalogue by name, or a policy a held decision names by its name#hash ref.",
});

export const actionParam = Schema.String.check(Schema.isMaxLength(ACTION_BOUND)).annotate({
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

/** The parameters of `simulate`: `check`'s, the fixture rows each port answers from, and an optional instant the clock is pinned to. */
export const SimulateParameters = Schema.Struct({
  ...CheckParameters.fields,
  fixtures: jsonTextParam(
    'The rows the ports answer from, as JSON: {"attributes"?, "relationships"?, "history"?, "signatures"?}.',
  ),
  at: Schema.optionalKey(
    Schema.String.check(Schema.isMaxLength(AT_TEXT_BOUND)).annotate({
      description: "An ISO 8601 instant the evaluation's clock is pinned to, such as 2026-12-10T10:02:14Z.",
    }),
  ),
});
export type SimulateParameters = typeof SimulateParameters.Type;

/**
 * The `simulate` tool: `check` over fixture rows you give, with the clock pinned.
 *
 * The rows are what the attribute, relationship, history and signature ports answer, and nothing is read from any store.
 */
export const simulateTool = Tool.make("simulate", {
  description: `${MCP_PREAMBLE} Evaluate a policy for an imagined subject over fixture rows you give (attributes, relationships, history and signatures), under the same sealed evaluator and over no stored data. at pins the evaluation's clock to an ISO 8601 instant. Answers as check does; a port that fails answers Failed and is never a denial.`,
  parameters: SimulateParameters,
  success: SimulateAnswer,
  failure: ToolRefusal,
}).annotateMerge(readAnnotations);

/** An ISO 8601 instant with a date, a time and a zone, which is all `at` is read from: `DateTime.make` alone would read a bare year or a locale's date text too. */
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

/** The epoch millisecond an `at` text names, or `None` for any text that is not exactly an ISO 8601 instant. */
export const atOf = (text: string): Option.Option<number> =>
  ISO_INSTANT.test(text) ? Option.map(DateTime.make(text), DateTime.toEpochMillis) : Option.none();

/**
 * `run` with the clock pinned to `at` when it is given, so it reads that instant and not the wall clock.
 *
 * The pin is a `TestClock` provided around `run` and set to `at`; `simulate` provides no clock of its own under its default
 * `live` word, which is how this one reaches it. No policy leaf reads the clock today, so a verdict does not change with `at`;
 * it is the instant any later reader of the clock would see.
 */
export const clockAt = <A, E, R>(at: number | undefined, run: Effect.Effect<A, E, R>) =>
  at === undefined ? run : Effect.andThen(TestClock.setTime(at), run).pipe(Effect.provide(TestClock.layer()));

/**
 * The policy `ref` names: the catalogue's first, so a name an operator declared is asked of no record, and only then the
 * policies the server's records name, read projected by `using` (`resolvePolicy`).
 */
export const policyOf = (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined, ref: string) =>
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
 * The policy `ref` names and the draft it came from: the caller's own draft first, when it names one, else {@link policyOf}.
 *
 * `draft` is `ref` itself when the policy is the overlay's, and `undefined` for a policy the catalogue or a held decision
 * declared, so the answer can say which it was measured under (DVMCP-03). Under `ReadOnly` there is no overlay, so it is always `undefined`.
 */
export const draftedPolicyOf = (
  upstream: Upstream,
  using: Redaction,
  catalogue: CatalogueWire | undefined,
  ref: string,
  drafts: DraftOverlayShape | undefined,
) =>
  Effect.gen(function* () {
    const draft = yield* draftOf(drafts, ref);
    if (draft !== undefined) return { policy: draft, draft: ref };
    return { policy: yield* policyOf(upstream, using, catalogue, ref), draft: undefined };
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

/** The input of one question: the decoded subject and resource and the action, over the fixture rows when the call gave any. */
const questionOf = (
  subject: SimulationInput["subject"],
  action: string,
  resource: NonNullable<SimulationInput["resource"]>,
  fixtures: Partial<SimulationInput> = {},
): SimulationInput => ({ ...fixtures, subject, action, resource });

/**
 * The handler of `check` for one upstream: `read` first, then the inputs, then the policy, then one sealed evaluation over no
 * fixtures.
 *
 * A token without `read` is refused before anything is decoded or read, a text that does not decode is refused before the
 * server's records are read for a policy, and the evaluation is `@qadi/devtools`' `simulate` and nothing else (ADR-QD-004).
 */
export const checkHandler =
  (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined, drafts?: DraftOverlayShape | undefined) =>
  (query: CheckParameters): Effect.Effect<CheckAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "check");
      const subject = yield* decodeInput("subject", query.subject, SubjectText);
      const resource = yield* decodeInput("resource", query.resource, ResourceText);
      const { policy, draft } = yield* draftedPolicyOf(upstream, using, catalogue, query.policy, drafts);
      const answer = answerOf(policy, yield* simulate(policy, questionOf(subject, query.action, resource), { source: MCP_FIXTURES }));
      return measuredAnswer(answer, draft === undefined ? [] : [draft]);
    });

/**
 * The handler of `simulate`: `check`'s, over the fixture rows given and with the clock pinned to `at` when it is given.
 *
 * An `at` that is not an ISO 8601 instant is the typed `InputRefused` for `at`, refused before the server's records are read,
 * and nothing of it is repeated.
 */
export const simulateHandler =
  (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined, drafts?: DraftOverlayShape | undefined) =>
  (query: SimulateParameters): Effect.Effect<SimulateAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "simulate");
      const subject = yield* decodeInput("subject", query.subject, SubjectText);
      const resource = yield* decodeInput("resource", query.resource, ResourceText);
      const fixtures = yield* decodeInput("fixtures", query.fixtures, FixturesText);
      // `Some(None)` is an `at` that was given and is no instant; `None` is no `at` at all.
      const given = Option.fromUndefinedOr(query.at).pipe(Option.map(atOf));
      if (Option.exists(given, Option.isNone)) {
        return yield* Effect.fail<ToolRefusal>({ _tag: "InputRefused", field: "at", reason: "Malformed" });
      }
      const at = Option.flatten(given);
      const { policy, draft } = yield* draftedPolicyOf(upstream, using, catalogue, query.policy, drafts);
      // A policy that is the caller's draft is asked over the draft's fixture rows too, for each kind the call's own rows leave out.
      const held = draft === undefined || drafts === undefined ? undefined : yield* drafts.fixtures;
      const outcome = yield* clockAt(
        Option.getOrUndefined(at),
        simulate(policy, questionOf(subject, query.action, resource, { ...held, ...fixtures }), { source: MCP_FIXTURES }),
      );
      const answer = measuredAnswer(answerOf(policy, outcome), draft === undefined ? [] : [draft]);
      return answer._tag === "Failed" || Option.isNone(at)
        ? answer
        : { ...answer, at: DateTime.formatIso(DateTime.makeUnsafe(at.value)) };
    });
