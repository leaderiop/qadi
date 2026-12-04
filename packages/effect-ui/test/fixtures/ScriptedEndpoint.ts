/**
 * A scripted decisions endpoint: a `fetch` double that records each request it is sent and answers
 * as a script says, so a test can make the reply as broken as it likes (BEH-QD-891).
 *
 * Kept in this package's test folder: only the batcher's tests need it, and the real route is
 * reached by `RemoteEvaluation.test.ts` instead. A reply body is a string, so an undecodable one
 * is scriptable, and a transport failure is a rejected `fetch`, which is what a browser raises when
 * the network is gone. A test's `fetch` double returns `Promise.resolve(new Response(...))`: the
 * binding's own code has no promise, only the double that stands in for the platform's.
 */
import { DecisionsAnswer, DecisionsRequest } from "@qadi/core";
import type { DecisionUnavailable, DecisionsRefusal, SeededDecision, SubjectKey } from "@qadi/core";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as HttpClient from "effect/http/HttpClient";
import * as Schema from "effect/Schema";

/** What the endpoint answers one request with: a status and body, or no answer at all. */
export type Reply =
  | { readonly _tag: "Http"; readonly status: number; readonly body: string }
  | { readonly _tag: "Network" };

/** Decides the reply to the `index`th request the endpoint was sent, given what that request asked. */
export type Script = (post: DecisionsRequest, index: number) => Reply;

/** The endpoint's `fetch` and the requests it has been sent, in order. */
export interface ScriptedEndpoint {
  readonly fetch: typeof globalThis.fetch;
  readonly posts: Array<DecisionsRequest>;
}

const decodeRequest = Schema.decodeUnknownSync(Schema.fromJsonString(DecisionsRequest));
const encodeAnswer = Schema.encodeSync(Schema.fromJsonString(DecisionsAnswer));

const decoder = new TextDecoder();

/** The request body as text, or `undefined` for a body the client does not send. */
const textOf = (body: BodyInit | null | undefined): string | undefined =>
  typeof body === "string" ? body : body instanceof Uint8Array ? decoder.decode(body) : undefined;

/** A reply with `status` and `body`. */
export const http = (status: number, body: string): Reply => ({ _tag: "Http", status, body });

/** A rejected `fetch`: the network is gone. */
export const network: Reply = { _tag: "Network" };

/** One answered row of a reply: the request row's id, and its decision or why it has none. */
export interface AnswerRow {
  readonly id: string;
  readonly answer: SeededDecision | DecisionUnavailable;
}

/** The text of an `Answered` reply naming `subject` over `rows`, as a 200. */
export const answered = (subject: SubjectKey, rows: ReadonlyArray<AnswerRow>): Reply =>
  http(200, encodeAnswer({ _tag: "Answered", subject, rows }));

/** The text of a `Refused` reply with `reason`, under the status a route gives it. */
export const refused = (reason: DecisionsRefusal, status: number): Reply =>
  http(status, encodeAnswer({ _tag: "Refused", reason }));

/** An endpoint that answers every request by `script`. */
export const scriptedEndpoint = (script: Script): ScriptedEndpoint => {
  const posts: Array<DecisionsRequest> = [];
  const fetch: typeof globalThis.fetch = (_input, init) => {
    const text = textOf(init?.body);
    if (text === undefined) return Promise.reject(new TypeError("scripted endpoint: a body that is neither text nor bytes"));
    const post = decodeRequest(text);
    posts.push(post);
    const reply = script(post, posts.length - 1);
    return reply._tag === "Network"
      ? Promise.reject(new TypeError("network"))
      : Promise.resolve(new Response(reply.body, { status: reply.status }));
  };
  return { fetch, posts };
};

/** The HTTP client a page uses, over `fetch`. */
export const clientLayer = (fetch: typeof globalThis.fetch): Layer.Layer<HttpClient.HttpClient> =>
  FetchHttpClient.layer.pipe(Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetch)));
