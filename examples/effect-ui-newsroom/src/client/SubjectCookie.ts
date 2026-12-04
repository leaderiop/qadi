/**
 * Where the browser's subject key comes from: the `qadi_subject` cookie the server set, and nowhere else.
 *
 * Never page state, props or the URL: a page rendered for one subject and opened by another still asks as
 * the cookie's subject (the key is the server's keyed form, which a browser cannot compute). The value is
 * decoded with core's `SubjectKey` schema, so a missing, tampered or foreign value is `undefined`, an
 * undefined subject state that every gate reads as `Pending` and that asks nothing.
 *
 * It is a service so a test can read a jar instead of `document.cookie`: the browser's layer reads the
 * document, a test's reads the harness's cookie jar.
 */
import { SubjectKey } from "@qadi/core";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Cookies from "effect/http/Cookies";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

/** The cookie's name: the one `server/session.ts` sets (a test pins that they are the same). */
export const SUBJECT_COOKIE_NAME = "qadi_subject";

/** The key a `Cookie` header holds, or `undefined` for none or one that is not a subject key. */
export const subjectKeyFromHeader = (header: string): SubjectKey | undefined =>
  Option.getOrUndefined(Schema.decodeUnknownOption(SubjectKey)(Cookies.parseHeader(header)[SUBJECT_COOKIE_NAME]));

export interface SubjectCookieShape {
  /** The key the cookie holds now, read each time, or `undefined`. */
  readonly read: Effect.Effect<SubjectKey | undefined>;
}

export class SubjectCookie extends Context.Service<SubjectCookie, SubjectCookieShape>()("example/SubjectCookie") {}

/** The browser's: reads `document.cookie`, inside `Effect.sync`, each time it is asked. */
export const SubjectCookieBrowser: Layer.Layer<SubjectCookie> = Layer.succeed(SubjectCookie, {
  read: Effect.sync(() => subjectKeyFromHeader(document.cookie)),
});

/** A test's: reads the `Cookie` header text a jar would send, each time it is asked. */
export const subjectCookieFromJar = (header: () => string): Layer.Layer<SubjectCookie> =>
  Layer.succeed(SubjectCookie, { read: Effect.sync(() => subjectKeyFromHeader(header())) });
