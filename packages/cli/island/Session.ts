/**
 * The served page's session: the per-run secret `qadi devtools` puts in the link's fragment (DVCLI-03, ADR-QD-249).
 *
 * The fragment is never sent by the browser and never carried by a referrer, so the secret reaches this page and
 * nothing else. `readSession` takes it and removes the fragment from the address with `history.replaceState`, so
 * neither the address bar a viewer copies from nor the history entry keeps it, and the caller keeps it in a
 * closure and in no storage (T-127-73). It sends nothing and decides nothing; the proxy compares the header.
 */

/** The request header the proxy compares with the secret, on every route but the static assets. */
export const SESSION_HEADER = "x-qadi-session";

/** What a link without a usable secret answers. */
export interface NoSession {
  readonly _tag: "NoSession";
}

/** The one value of {@link NoSession}. */
export const NoSession: NoSession = { _tag: "NoSession" };

/** The secret's alphabet is base64url, so it is a header-safe token; the bound keeps a hostile fragment short. */
const SECRET = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * The secret in `location`'s fragment (`#s=<secret>`), or {@link NoSession}.
 *
 * A usable secret is read, and then the fragment is dropped with one `replaceState` to the same path and query. A
 * fragment with no usable `s` changes nothing, so a viewer who opened a half-copied link still sees what they opened.
 */
export const readSession = (
  location: Pick<Location, "hash" | "pathname" | "search">,
  history: Pick<History, "replaceState">,
): string | NoSession => {
  const secret = new URLSearchParams(location.hash.slice(1)).get("s");
  if (secret === null || !SECRET.test(secret)) return NoSession;
  history.replaceState(null, "", location.pathname + location.search);
  return secret;
};

/** The headers every proxy request carries: exactly one, the session. */
export const sessionHeaders = (secret: string): Readonly<Record<typeof SESSION_HEADER, string>> => ({
  [SESSION_HEADER]: secret,
});
