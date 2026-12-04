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
import { anonymous, subjectKeyOf } from "@qadi/core";
import type { AuthSubject, SubjectKey } from "@qadi/core";
import { SubjectExtractor } from "@qadi/http";
import type * as Mac from "effect/crypto/Mac";
import * as Effect from "effect/Effect";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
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

/** The attributes both cookies share: the one place `Secure`, `SameSite=Lax` and `Path=/` are written. */
const COOKIE_ATTRIBUTES = { secure: true, sameSite: "lax", path: "/" } as const;

/** `qadi_session` is the one cookie script cannot read; `qadi_subject` is the one the browser must. */
const SESSION_ATTRIBUTES = { ...COOKIE_ATTRIBUTES, httpOnly: true } as const;
const SUBJECT_ATTRIBUTES = { ...COOKIE_ATTRIBUTES, httpOnly: false } as const;

/** Sets `qadi_subject` to the key a page was rendered for: readable by the browser, never `HttpOnly`. */
export const withSubjectCookie = (key: SubjectKey) => (response: HttpServerResponse.HttpServerResponse) =>
  Response.setCookie(response, SUBJECT_COOKIE, key, SUBJECT_ATTRIBUTES);

/** The body of `POST /session`: a persona by name, and nothing else. */
const SignInBody = Schema.Struct({ user: Persona });

/**
 * The three session routes' handlers: who the session is, signing in, and signing out.
 *
 * - `read` answers `{ user: Persona | null }` for the session cookie, for the browser's `Viewer`, and sets
 *   `qadi_subject` to the key of the subject it describes (`anonymous`'s when there is no session), so a
 *   browser whose cookie was cleared (a sign-out, or another tab's) can learn the key from the cookie again.
 * - `signIn` decodes an untrusted JSON body against the closed `Persona` union: a body that does
 *   not decode answers 400 and sets no cookie, and a good one answers 204 and sets both cookies,
 *   `qadi_subject` to the persona's keyed key (the HMAC form the decisions route compares).
 * - `signOut` answers 204 and clears both with `Max-Age=0` and the attributes they were set with,
 *   whether or not a session was present, so a second sign-out is the same answer.
 *
 * Nothing here is per-request state: each handler reads its own request, and the Mac key is the
 * process's secret.
 */
export const sessionHandlers = (key: Mac.Key) => ({
  read: (request: HttpServerRequest.HttpServerRequest) =>
    Effect.gen(function* () {
      const subjectKey = yield* subjectKeyOf(subjectOf(request.cookies), key);
      return yield* withSubjectCookie(subjectKey)(Response.jsonUnsafe({ user: personaOf(request.cookies) ?? null }));
    }),
  signIn: Effect.gen(function* () {
    const body = yield* HttpServerRequest.schemaBodyJson(SignInBody).pipe(Effect.option);
    if (Option.isNone(body)) return Response.empty({ status: 400 });
    const persona = body.value.user;
    const subjectKey = yield* subjectKeyOf(userOf(persona).subject, key);
    const signedIn = yield* Response.setCookie(Response.empty(), SESSION_COOKIE, persona, SESSION_ATTRIBUTES);
    return yield* withSubjectCookie(subjectKey)(signedIn);
  }),
  signOut: Effect.gen(function* () {
    const clearedSession = yield* Response.expireCookie(Response.empty(), SESSION_COOKIE, SESSION_ATTRIBUTES);
    return yield* Response.expireCookie(clearedSession, SUBJECT_COOKIE, SUBJECT_ATTRIBUTES);
  }),
});
