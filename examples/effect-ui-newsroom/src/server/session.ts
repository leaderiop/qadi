/**
 * Who is asking, and the two cookies that say so.
 *
 * `qadi_session` is the demo identity selector: a persona name, read on every surface that decides
 * (the page and the decisions route) and never trusted from a header a proxy could set.
 * Authentication is outside Qadi, so it is unsigned, as in the Next.js newsroom. A missing, empty
 * or unknown value is core's `anonymous`.
 *
 * `qadi_subject` holds the key of the subject a page was rendered for. It is not `HttpOnly`,
 * because the browser reads it, and it is the only place the browser's key comes from.
 */
import { anonymous } from "@qadi/core";
import type { AuthSubject, SubjectKey } from "@qadi/core";
import { SubjectExtractor } from "@qadi/http";
import * as Effect from "effect/Effect";
import type * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Response from "effect/http/HttpServerResponse";
import { Persona, userOf } from "../domain/users.ts";

export const SESSION_COOKIE = "qadi_session";
export const SUBJECT_COOKIE = "qadi_subject";

/** The persona a session cookie names, or `undefined` for an absent, empty or unknown value. */
export const personaOf = (cookies: Readonly<Record<string, string>>): Persona | undefined =>
  Option.getOrUndefined(Schema.decodeUnknownOption(Persona)(cookies[SESSION_COOKIE]));

/** The subject a request's cookies name: a demo user's, or `anonymous`. */
export const subjectOf = (cookies: Readonly<Record<string, string>>): AuthSubject => {
  const persona = personaOf(cookies);
  return persona === undefined ? anonymous : userOf(persona).subject;
};

/**
 * Reads `qadi_session` for the decisions route, the way `subjectExtractorBearer` reads a token: no
 * session is `anonymous` and never a failure.
 */
export const SubjectExtractorCookie: Layer.Layer<SubjectExtractor> = Layer.succeed(SubjectExtractor, {
  extract: (request) => Effect.succeed(subjectOf(request.cookies)),
});

/** Sets `qadi_subject` to the key a page was rendered for: readable by the browser, never `HttpOnly`. */
export const withSubjectCookie = (key: SubjectKey) => (response: HttpServerResponse.HttpServerResponse) =>
  Response.setCookie(response, SUBJECT_COOKIE, key, { secure: true, sameSite: "lax", path: "/", httpOnly: false });
