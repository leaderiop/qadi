/**
 * The served page's session: the secret is read from the fragment once, dropped from the address, held by the caller
 * only and sent as exactly one header (DVCLI-03, T-127-73). Stub `location` and `history` objects stand for the browser.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { SESSION_HEADER } from "../../src/IslandContract.ts";
import { NoSession, readSession, sessionHeaders } from "../../island/Session.ts";

/** 32 bytes as base64url, unpadded: the secret's real length. */
const SECRET = "Qm9vdHN0cmFwU2VjcmV0MzJieXRlc0Jhc2U2NHVybAA";

const history = () => {
  const calls: Array<ReadonlyArray<unknown>> = [];
  return { calls, replaceState: (...args: ReadonlyArray<unknown>) => void calls.push(args) };
};

const at = (hash: string) => ({ hash, pathname: "/index.html", search: "?view=log" });

/** A storage that records any access at all: a read, a write, a key listing. */
const recordingStorage = (touched: Array<string>) =>
  new Proxy({}, { get: (_target, key) => (touched.push(String(key)), undefined), set: (_t, key) => (touched.push(String(key)), true) });

afterEach(() => vi.unstubAllGlobals());

describe("readSession", () => {
  it("answers the secret and replaces the address once with the same path and query, fragment dropped", () => {
    const stub = history();
    expect(SECRET).toHaveLength(43);
    expect(readSession(at(`#s=${SECRET}`), stub)).toBe(SECRET);
    expect(stub.calls).toEqual([[null, "", "/index.html?view=log"]]);
  });

  it("answers NoSession and changes nothing for a fragment without s", () => {
    for (const hash of ["", "#", "#other=1", "#S=abc", `#xs=${SECRET}`]) {
      const stub = history();
      expect(readSession(at(hash), stub)).toBe(NoSession);
      expect(stub.calls).toEqual([]);
    }
  });

  it("answers NoSession and changes nothing for an s that is no header-safe token", () => {
    for (const secret of ["", "a b", "a;b", "a\r\nx", "é", "a".repeat(129)]) {
      const stub = history();
      expect(readSession(at(`#s=${encodeURIComponent(secret)}`), stub)).toBe(NoSession);
      expect(stub.calls).toEqual([]);
    }
  });

  it("reads s among other fragment pairs", () => {
    const stub = history();
    expect(readSession(at(`#x=1&s=${SECRET}`), stub)).toBe(SECRET);
    expect(stub.calls).toHaveLength(1);
  });

  it("touches no storage and no cookie, whether it finds a secret or not", () => {
    const touched: Array<string> = [];
    vi.stubGlobal("localStorage", recordingStorage(touched));
    vi.stubGlobal("sessionStorage", recordingStorage(touched));
    vi.stubGlobal("document", recordingStorage(touched));
    readSession(at(`#s=${SECRET}`), history());
    readSession(at("#nothing"), history());
    expect(touched).toEqual([]);
  });
});

describe("sessionHeaders", () => {
  it("answers exactly one header, the session's", () => {
    expect(SESSION_HEADER).toBe("x-qadi-session");
    expect(sessionHeaders(SECRET)).toEqual({ "x-qadi-session": SECRET });
    expect(Object.keys(sessionHeaders(SECRET))).toEqual(["x-qadi-session"]);
  });
});
