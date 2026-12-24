import { makeSubject, valueLabel } from "@qadi/core";
import type { Redaction } from "@qadi/core";
import { candidatesOf, DirectoryState, matrixText, whoCanRun, whoCanText, whyNotText } from "@qadi/devtools";
import type { CatalogueWire, WhoCan, WhoCanLimit, WhoCanResult } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import type { Upstream } from "../Upstream.ts";
import { ToolRefusal, WhoCanToolAnswer } from "./Answers.ts";
import type { WhoCanRow } from "./Answers.ts";
import { actionParam, policyOf, policyParam, ResourceText, SubjectText } from "./CheckTools.ts";
import { decodeInput, jsonTextParam } from "./Inputs.ts";
import { MCP_FIXTURES } from "./McpSource.ts";
import { requireGrants } from "./ToolGrant.ts";
import { MCP_PREAMBLE, readAnnotations, untrusted } from "./Untrusted.ts";

/** The typed subjects an agent names beside the catalogue's roles: a JSON array of the pin codec's own subject. */
const CandidatesText = Schema.Array(SubjectText);

/**
 * The parameters of `who_can`: a policy reference, the action, and the resource and the typed subjects as bounded JSON text.
 *
 * A text over its bound is refused as invalid parameters before the handler runs, and a text that does not decode is the typed
 * `InputRefused` naming the parameter and never a fragment of the text (ADR-QD-249, T-127-90).
 */
export const WhoCanParameters = Schema.Struct({
  policy: policyParam,
  action: actionParam,
  resource: jsonTextParam("The resource asked about, as a JSON object."),
  candidates: jsonTextParam(
    'The subjects to ask about besides the catalogue\'s roles, as a JSON array of {"id", "roles"?, "permissions"?, "attributes"?}; [] for the roles alone.',
  ),
});
export type WhoCanParameters = typeof WhoCanParameters.Type;

/**
 * The `who_can` tool: which of the candidates may perform an action on a resource under one policy (DVMCP-01).
 *
 * It answers only for the candidates it holds, the catalogue's roles and the subjects given, and says so in its heading and its
 * limits, so an answer is never read as everyone who could be allowed. It runs under its own grant, `whoCan`, on every call.
 */
export const whoCanTool = Tool.make("who_can", {
  description: `${MCP_PREAMBLE} Ask which candidates may perform an action on a resource under one policy, answered by the evaluator the server itself runs, sealed and over no stored data. The candidates are the catalogue's roles, a subject with no role, and the subjects you give as JSON text; the answer lists who is allowed with the way in, who is denied with the closest branch and what blocks it, and who could not be answered, and always states its limits: it is only the candidates asked, never everyone. Needs the server's whoCan permission.`,
  parameters: WhoCanParameters,
  success: WhoCanToolAnswer,
  failure: ToolRefusal,
}).annotateMerge(readAnnotations);

/** The kind a limit's tag is: one row each, so a limit the model adds is a compile error here and not a silent drop. */
const limitRow = (limit: WhoCanLimit): WhoCanToolAnswer["limits"][number] => ({
  kind: limit._tag,
  lines: whoCanText.limitLines(limit).map(({ text }) => text),
});

/** A candidate that could not be answered, with the dock's sentence for why, fenced. */
const unansweredRow = (row: Extract<WhoCan, { readonly _tag: "Failed" | "NotCaptured" }>): WhoCanRow => ({
  _tag: "Failed",
  candidate: untrusted(matrixText.candidate(row.candidate), "label"),
  reason: untrusted(whoCanText.failedRow(row).rest, "reason"),
});

/**
 * One row of the answer for a row of the model: an allow's way in and what it permits and owes, a denial's closest branch, or
 * the dock's sentence for a candidate that could not be answered.
 *
 * Every string a catalogue, a policy or the agent wrote (the candidate's phrase, a node's label, a field or duty name) is fenced.
 * A failure and a snapshot miss share `Failed`: neither is a denial (INV-QD-006).
 */
export const rowOf: (row: WhoCan) => WhoCanRow = Match.type<WhoCan>().pipe(
  Match.tagsExhaustive({
    Allowed: (allowed): WhoCanRow => ({
      _tag: "Allowed",
      candidate: untrusted(matrixText.candidate(allowed.candidate), "label"),
      path: allowed.path.map((label) => untrusted(label, "label")),
      fields:
        allowed.fields === undefined
          ? { _tag: "EveryField" }
          : { _tag: "Fields", names: allowed.fields.map((name) => untrusted(name, "id")) },
      obligations: allowed.obligations.map((duty) => ({
        id: untrusted(duty.id, "label"),
        advisory: duty.advisory,
        attributes: untrusted(valueLabel(duty.attributes), "label"),
      })),
    }),
    Denied: (denied): WhoCanRow => {
      const [blocker] = denied.closest?.blockedBy ?? [];
      return {
        _tag: "Denied",
        candidate: untrusted(matrixText.candidate(denied.candidate), "label"),
        ...(denied.closest === undefined ? {} : { closest: untrusted(denied.closest.label, "label") }),
        ...(blocker === undefined ? {} : { blocked: untrusted(whyNotText.blocker(blocker), "reason") }),
      };
    },
    Failed: unansweredRow,
    NotCaptured: unansweredRow,
  }),
);

/** The answer of one run: the dock's heading and summary, the rows in the order the model's three lists give them, and the limits. */
export const answerOf = (answer: WhoCanResult): WhoCanToolAnswer => ({
  _tag: "WhoCanAnswer",
  heading: whoCanText.allowedHeading(answer, false),
  summary: whoCanText.summary(answer),
  rows: [...answer.allowed, ...answer.denied, ...answer.failed].map(rowOf),
  limits: answer.limits.map(limitRow),
  completed: answer.completed,
});

/**
 * The handler of `who_can` for one upstream: `read` and `whoCan` first, then the inputs, then the policy, then one sealed run of
 * `@qadi/devtools`' `whoCanRun` over fixtures at their fail-closed defaults: the run alone, with no `measured` record, since no
 * dock holds this answer and no stale check reads it.
 *
 * A token without either grant is refused before anything is decoded or read, and the question is the model's own: the candidates
 * are `candidatesOf` the catalogue's roles and the typed subjects, which states how many it left out. The server's own directory is
 * never read, so the answer says that too (`DirectoryNotRead`).
 */
export const whoCanHandler =
  (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined) =>
  (query: WhoCanParameters): Effect.Effect<WhoCanToolAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "who_can");
      const resource = yield* decodeInput("resource", query.resource, ResourceText);
      const typed = yield* decodeInput("candidates", query.candidates, CandidatesText);
      const policy = yield* policyOf(upstream, using, catalogue, query.policy);
      const asked = candidatesOf({
        catalogue,
        typed: typed.map((subject) => makeSubject(subject)),
        directory: DirectoryState.NoDirectory(),
      });
      const answer = yield* whoCanRun(
        { policy, action: query.action, resource, candidates: asked.candidates, source: MCP_FIXTURES, faults: HashMap.empty() },
        { directory: DirectoryState.NoDirectory(), omitted: asked.omitted },
      );
      return answerOf(answer);
    });
