import "server-only";
/**
 * Who is asking.
 *
 * A cookie naming one of five demo users, because authentication is explicitly
 * out of Qadi's scope and putting a real identity provider here would bury the
 * thing this example is about under an OAuth dance.
 *
 * The cookie is read on **every** surface that decides — the page, the server
 * action, the route handler — and never trusted from a header a proxy could
 * set. `proxy.ts` in this app touches none of this, deliberately: see
 * `/edge/middleware`.
 */
import { cookies } from "next/headers";
import { DEFAULT_USER, userById } from "../domain/subjects.ts";
import type { DemoUser } from "../domain/subjects.ts";

export const SESSION_COOKIE = "qadi-newsroom-user";

/**
 * The session for this request.
 *
 * `await cookies()` because it is request-scoped state in Next 15+, which is
 * also what makes every page reading it dynamic — correct here, since a page
 * whose authorization answers were cached across users would be the defect this
 * whole example is about.
 *
 * A **wholly absent** cookie and an **explicit empty-string** cookie are
 * deliberately not the same thing: absent means this visitor has never chosen
 * anyone, so it seeds `DEFAULT_USER`; an empty string is `switchUser`'s
 * "anonymous" option, and `?? DEFAULT_USER` does not fire for it (`""` is not
 * nullish), so it reaches `userById` and resolves to the denied-everything
 * fallback — the same one `userFromCookieHeader`/`userById(undefined)` return.
 * That distinction only holds because `switchUser` sets an empty value rather
 * than deleting the cookie; see its comment.
 */
// docs-excerpt: current-user
export const currentUser = async (): Promise<DemoUser> => {
  const jar = await cookies();
  return userById(jar.get(SESSION_COOKIE)?.value ?? DEFAULT_USER);
};
// docs-excerpt: end

/**
 * The same question for a route handler, which has a `Request` and no `cookies()`.
 *
 * Parsed from the header rather than reached through `next/headers` so the same
 * function works inside the Effect `HttpRouter`, where there is no Next request
 * context at all.
 */
export const userFromCookieHeader = (header: string | null): DemoUser => {
  const found = (header ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (found === undefined) return userById(undefined);
  // A malformed percent-encoding must degrade to anonymous, not throw — this
  // header is untrusted input, and "Never throws and never guesses" above
  // extends to what feeds `userById`, not just `userById` itself.
  try {
    return userById(decodeURIComponent(found.slice(SESSION_COOKIE.length + 1)));
  } catch {
    return userById(undefined);
  }
};
