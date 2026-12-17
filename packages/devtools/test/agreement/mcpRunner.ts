/**
 * The `mcp` agreement member: each corpus question asked of the MCP `check` tool's own handler, whose answer is read back into a
 * verdict and re-asked of `evaluate` (DVMCP-01, DVMOD-08).
 *
 * The handler is the CLI's, imported by relative path because the CLI is no dependency of `@qadi/devtools`; the import is
 * test-side only, so no `packages/*` source gains an edge. `check` runs over empty fixtures, so a question is asked as its
 * subject-only form (the row's `question`, as the sandbox's `Fixtures` row is), and a question that carries its own ports, or
 * whose subject no JSON text can carry, is not asked.
 */
import { obligation } from "@qadi/core";
import type { Obligation } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import { checkHandler } from "../../../cli/src/mcp/CheckTools.ts";
import type { Untrusted } from "../../../cli/src/mcp/Untrusted.ts";
import { UNTRUSTED_FENCE } from "../../../cli/src/mcp/Untrusted.ts";
import { mcpRedaction } from "../../../cli/src/mcp/McpRedaction.ts";
import type { Upstream } from "../../../cli/src/Upstream.ts";
import type { Question } from "./corpus.ts";
import type { Row, Runner } from "./runners.ts";

/** A server that answers every request as a diagnostics 200 with no wiring: the read probe `check` makes passes and nothing else is asked of it. */
const probeOnlyClient = HttpClient.make((request) =>
  Effect.succeed(
    HttpClientResponse.fromWeb(request, new Response(JSON.stringify({ wiring: { _tag: "NotHanded" }, activity: [] }), { status: 200 })),
  ),
);

const upstream: Upstream = {
  url: { origin: "http://agreement.invalid", prefix: undefined, label: "http://agreement.invalid" },
  clientLayer: Layer.succeed(HttpClient.HttpClient, probeOnlyClient),
  headers: Effect.succeed({}),
};

/** The text a fenced field holds: the fence off both ends, which the ids and attributes of the corpus need no escape inside. */
const unfenced = (field: Untrusted): string => field.text.slice(UNTRUSTED_FENCE.open.length, -UNTRUSTED_FENCE.close.length);

const POLICY = "corpus";

/** `check`'s answer for one question, read back as the verdict it states; a question the handler cannot be given is no row. */
export const mcp: Runner = (question: Question) =>
  Effect.gen(function* (): Effect.fn.Return<ReadonlyArray<Row>> {
    if (question.ports !== undefined || question.unkeyable === true) return [];
    const { subject, action = "read", resource = {} } = question.input;
    const asked: Question = { ...question, input: { subject, action, resource } };
    const check = checkHandler(upstream, mcpRedaction, { version: 1, policies: { [POLICY]: question.policy }, roles: [] });
    const answer = yield* check({ policy: POLICY, subject: JSON.stringify(subject), action, resource: JSON.stringify(resource) }).pipe(
      Effect.orDie,
    );
    if (answer._tag === "Failed") {
      return [{ name: "Failed", question: asked, verdict: { decision: undefined, failure: unfenced(answer.error), obligations: [] } }];
    }
    const obligations: ReadonlyArray<Obligation> = answer.obligations.map((duty) =>
      obligation(unfenced(duty.id), JSON.parse(unfenced(duty.attributes)), { advisory: duty.advisory }),
    );
    return [{ name: answer.verdict, question: asked, verdict: { decision: answer.verdict, failure: undefined, obligations } }];
  });
