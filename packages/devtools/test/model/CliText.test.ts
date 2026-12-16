/**
 * The terminal's and the served dock's sentences, each against the exact string UI-SPEC's terminal tables give,
 * with the checker's first amendment applied: a refusal names one fix after its cause (DVCLI-01, ADR-QD-249).
 */
import * as Duration from "effect/Duration";
import { describe, expect, it } from "vitest";
import { cliText } from "../../src/model/CliText.ts";

const URL_WITH_SECRET = "http://127.0.0.1:53817/#s=Qm9vdHN0cmFwU2VjcmV0MzJieXRlc0Jhc2U2NHVybA";

describe("the served dock's upstream attribution (DVCLI-03)", () => {
  it("prints a blank cell as a hyphen, so the fields keep their positions", () => {
    expect(cliText.blankCell).toBe("-");
  });

  it("titles the page `Qadi devtools` with one upstream and counts the upstreams with more", () => {
    expect([cliText.pageTitle(1), cliText.pageTitle(2), cliText.pageTitle(3)]).toEqual([
      "Qadi devtools",
      "Qadi devtools · 2 upstreams",
      "Qadi devtools · 3 upstreams",
    ]);
  });

  it("words the strip item and its description from the upstream labels", () => {
    expect(cliText.upstreamsStrip(2)).toBe("2 upstreams · grants from upstream 1 of 2");
    expect(cliText.upstreamsDescription(["https://api.example.test/__qadi", "https://edge.example.test/__qadi"])).toBe(
      "upstream 1: https://api.example.test/__qadi · upstream 2: https://edge.example.test/__qadi",
    );
  });
});

describe("`qadi devtools` startup lines (DVCLI-03)", () => {
  it("says the link once, whole, with its warning, in the singular for one upstream", () => {
    expect(cliText.servingLine(1, URL_WITH_SECRET)).toBe(
      `Devtools for 1 upstream at ${URL_WITH_SECRET} (loopback only; the link is the key: do not share it)`,
    );
  });

  it("says the link in the plural for two upstreams", () => {
    expect(cliText.servingLine(2, URL_WITH_SECRET)).toBe(
      `Devtools for 2 upstreams at ${URL_WITH_SECRET} (loopback only; the link is the key: do not share it)`,
    );
  });

  it("words one line per upstream", () => {
    expect(cliText.upstreamLine(2, "https://edge.example.test/__qadi", "edge")).toBe(
      "upstream 2: https://edge.example.test/__qadi · environment edge · read: granted",
    );
  });

  it("refuses two upstreams that report one environment, naming the fix", () => {
    expect(cliText.duplicateEnvironment(1, 2, "server")).toBe(
      "upstreams 1 and 2 both report environment server: each upstream must report its own environment",
    );
  });

  it("refuses a port in use and names the fix (amendment 1)", () => {
    expect(cliText.portInUse(8080)).toBe(
      "cannot listen on 127.0.0.1:8080: the port is in use; pass another --port, or omit it for a random one",
    );
  });
});

describe("the served page's own refusals (DVCLI-03)", () => {
  it("says a link opened without its session key, and the one fix", () => {
    expect(cliText.page.noSession).toBe("this page holds no session key: open the whole link that qadi devtools printed");
  });

  it("says a proxy that did not answer its configuration, and the one fix", () => {
    expect(cliText.page.configUnavailable).toBe(
      "the devtools proxy did not answer its configuration: run qadi devtools again and open the link it prints",
    );
  });

  it("carries no secret in either sentence", () => {
    for (const line of [cliText.page.noSession, cliText.page.configUnavailable]) {
      expect(line).not.toContain("#s=");
    }
  });
});

describe("`qadi tail` state lines (stderr)", () => {
  const { stateLines } = cliText;

  it("says it is connecting, that the read was granted, and that it is live", () => {
    expect(stateLines.connecting("https://api.example.test/__qadi")).toBe("connecting to https://api.example.test/__qadi");
    expect(stateLines.readGranted("server")).toBe("read: granted · environment server");
    expect(stateLines.live("https://api.example.test/__qadi")).toBe("live: following https://api.example.test/__qadi");
  });

  it("says how many held records were shown: all asked for", () => {
    expect(stateLines.backlogShown(5, 5)).toBe("5 held records shown; live records follow.");
  });

  it("says how many held records were shown: fewer than asked", () => {
    expect(stateLines.backlogShown(3, 5)).toBe("3 of 5 requested records were held; live records follow.");
  });

  it("says how many held records were shown: none", () => {
    expect(stateLines.backlogShown(0, 5)).toBe("The server holds no records yet; live records follow.");
  });

  it("keeps the singular when exactly one held record was shown", () => {
    expect(stateLines.backlogShown(1, 1)).toBe("1 held record shown; live records follow.");
  });

  it("says when it will retry, from which record, in the duration words of the model", () => {
    expect(stateLines.disconnected(Duration.millis(500), "ev_7c1d2e9a40f84b1c")).toBe(
      "disconnected: retrying in 500 ms, from record ev_7c1d2e9a40f84b1c",
    );
    expect(stateLines.disconnected(Duration.seconds(4))).toBe("disconnected: retrying in 4 s");
    expect(stateLines.disconnected(Duration.millis(12.142423))).toBe("disconnected: retrying in 12 ms");
    expect(stateLines.disconnected(Duration.millis(999.7))).toBe("disconnected: retrying in 1 s");
  });

  it("says it reconnected and that it stopped", () => {
    expect(stateLines.reconnected("https://api.example.test/__qadi")).toBe(
      "reconnected: following https://api.example.test/__qadi",
    );
    expect(stateLines.stopped).toBe("stopped");
  });
});

describe("a refusal answers its cause and one fix (amendment 1)", () => {
  const { refusals } = cliText;

  it("refuses a token that cannot read, a stream the server refused and a redirect", () => {
    expect(refusals.unreadable(403)).toBe("refused 403: this token cannot read decisions; use a token granted the decisions read");
    expect(refusals.refusedStream(404)).toBe(
      "refused 404: the server refused the stream; check that the URL points at the server's devtools prefix",
    );
    expect(refusals.unavailable(503)).toBe(
      "unavailable 503: the server failed, timed out or is limiting requests; retry later, or check that the server is running",
    );
    expect(refusals.unavailable(429)).toBe(
      "unavailable 429: the server failed, timed out or is limiting requests; retry later, or check that the server is running",
    );
    expect(refusals.redirected(302)).toBe(
      // owner-approved expectation change (2026-12-16, item 10): the refusal ends with its fix.
      "refused 302: the server redirected; the CLI does not follow redirects with credentials; pass the URL the redirect leads to",
    );
  });

  it("names the route a server without diagnostics needs", () => {
    expect(refusals.noDiagnostics).toBe(
      "the server has no diagnostics route: the dock needs it; mount devtoolsServer's diagnostics route",
    );
    expect(refusals.noDiagnostics).toContain("devtoolsServer");
  });

  it("names the label, the cause tag and the check to make for an unreachable server", () => {
    expect(refusals.unreachable("https://api.example.test/__qadi", "ConnectError")).toBe(
      "cannot reach https://api.example.test/__qadi: ConnectError; check that the URL is right and the server is running",
    );
  });

  it("names the stage and the versions fix for a body that does not decode, and never the body", () => {
    expect(refusals.malformed("TooDeep")).toBe(
      "the server sent a body that does not decode: TooDeep; the CLI and the server versions must match",
    );
    expect(refusals.malformed("NotJson")).toBe(
      "the server sent a body that does not decode: NotJson; the CLI and the server versions must match",
    );
    expect(refusals.malformed("Malformed")).toContain("Malformed");
  });

  it("says a decision the server no longer holds, with the bound", () => {
    expect(refusals.notRetained("ev_7c1d2e9a40f84b1c", 1000)).toBe(
      "decision ev_7c1d2e9a40f84b1c is not in the server's last 1000 records; explain a newer decision, or raise the server's log capacity",
    );
  });

  it("prefixes a refusal with its upstream", () => {
    expect(refusals.prefixed(2, refusals.unreadable(401))).toBe(
      "upstream 2: refused 401: this token cannot read decisions; use a token granted the decisions read",
    );
    expect(refusals.prefixed(1, refusals.noDiagnostics)).toBe(`upstream 1: ${refusals.noDiagnostics}`);
  });

  it("gives every unreachable, malformed, port and diagnostics refusal a fix clause after its cause", () => {
    const lines = [
      refusals.unreachable("https://api.example.test/__qadi", "TimeoutError"),
      refusals.malformed("Malformed"),
      cliText.portInUse(1),
      refusals.noDiagnostics,
    ];
    for (const line of lines) {
      expect(line.split(/[:;] /).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("startup refusals shared by every command (DVCLI-01)", () => {
  const { startup } = cliText;

  it("refuses a credential on argv, naming only the header and where to put it", () => {
    expect(startup.credentialOnArgv("Authorization")).toBe(
      "--header Authorization: a credential cannot be passed on the command line: set QADI_TOKEN or QADI_HEADERS",
    );
    expect(startup.credentialOnArgv("Authorization")).toContain("QADI_TOKEN");
    expect(startup.credentialOnArgv("Authorization")).toContain("QADI_HEADERS");
  });

  it("refuses userinfo in the URL, naming only the scheme and the host", () => {
    expect(startup.credentialInUrl("https", "api.example.test")).toBe(
      "https://api.example.test: a credential cannot be passed in the URL: set QADI_TOKEN or QADI_HEADERS",
    );
  });

  it("refuses an insecure upstream that carries a credential", () => {
    expect(startup.insecureUpstream("http://api.example.test/__qadi")).toBe(
      "http://api.example.test/__qadi: a credential is configured, so the upstream must be https or loopback",
    );
  });

  it("names only the line number of a malformed QADI_HEADERS", () => {
    // owner-approved expectation change (2026-12-16, item 10): the refusal ends with its fix.
    expect(startup.headersLine(3)).toBe('QADI_HEADERS: line 3 is not "Name: value"; write the line as Name: value, or delete it');
  });

  it("names only the position of a malformed --header, never its text", () => {
    // owner-approved expectation change (2026-12-16, item 10): the refusal ends with its fix.
    expect(startup.headerFlag(2)).toBe(`--header 2: not "Name: value"; pass it as --header 'Name: value'`);
    expect(startup.headerFlag.length).toBe(1);
  });

  it("refuses a credential header set twice, naming the header and the one place to set it", () => {
    expect(startup.duplicateCredential("authorization")).toBe(
      "authorization: a credential header is set more than once: set it once, in QADI_TOKEN or in one QADI_HEADERS line",
    );
    expect(startup.duplicateCredential.length).toBe(1);
  });

  it("refuses a QADI_TOKEN no header can carry, naming the variable and the fix and quoting none of the token", () => {
    expect(startup.tokenMalformed).toBe(
      "QADI_TOKEN holds a character a header cannot carry (a line break, a control character or one past U+00FF); set it to the token alone, on one line",
    );
  });

  it("refuses an upstream that is no URL or has the wrong scheme, quoting none of what was typed", () => {
    expect(startup.upstreamNotUrl).toBe("the upstream is not a URL: pass its address, for example https://api.example.test/__qadi");
    expect(startup.upstreamScheme).toBe("the upstream URL must start with https:// or http://: pass its address, for example https://api.example.test/__qadi");
  });

  const catalogueStages = ["TooLong", "NotJson", "TooDeep", "Malformed", "Unreadable"] as const;
  const pinsStages = ["TooLong", "NotJson", "TooDeep", "TooMany", "OtherVersion", "Malformed", "Unreadable"] as const;
  const stageTags = [...new Set<string>([...catalogueStages, ...pinsStages])];

  it("names the catalogue path and each stage as a sentence and its fix, never a bare tag or its content", () => {
    expect(startup.catalogue("./catalogue.json", "NotJson")).toBe(
      "--catalogue ./catalogue.json: the file is not JSON; pass the catalogue as a JSON file",
    );
    expect(startup.catalogue("./catalogue.json", "TooDeep")).toBe(
      "--catalogue ./catalogue.json: the file nests deeper than any catalogue the CLI reads; check that it is a catalogue file",
    );
    expect(startup.catalogue("./catalogue.json", "TooLong")).toBe(
      "--catalogue ./catalogue.json: the file is longer than the CLI reads; pass a smaller catalogue",
    );
    expect(startup.catalogue("./catalogue.json", "Malformed")).toBe(
      "--catalogue ./catalogue.json: the file is not a catalogue; write it as { version: 1, policies, roles } with no other key",
    );
    expect(startup.catalogue("./catalogue.json", "Unreadable")).toBe(
      "--catalogue ./catalogue.json: the file cannot be read; check the path and that this process may read it",
    );
    for (const stage of catalogueStages) {
      const line = startup.catalogue("./c.json", stage);
      expect(line.split("; ")).toHaveLength(2);
      for (const tag of stageTags) expect(line).not.toContain(tag);
    }
  });

  it("names the pins path and each stage, the codec's own or Unreadable, as a sentence and its fix, never a bare tag or its content", () => {
    expect(startup.pins("./pins.json", "TooMany")).toBe("--pins ./pins.json: the file holds more pins than the CLI reads; remove some pins");
    expect(startup.pins("./pins.json", "OtherVersion")).toBe(
      "--pins ./pins.json: the file was written in another version of the pins format; write it again in this version's format",
    );
    expect(startup.pins("./pins.json", "Malformed")).toBe(
      "--pins ./pins.json: the file is not a pins file; check that it holds the pins the dock keeps",
    );
    expect(startup.pins("./pins.json", "Unreadable")).toBe(
      "--pins ./pins.json: the file cannot be read; check the path and that this process may read it",
    );
    for (const stage of pinsStages) {
      const line = startup.pins("./p.json", stage);
      expect(line.split("; ")).toHaveLength(2);
      for (const tag of stageTags) expect(line).not.toContain(tag);
    }
    expect(new Set(pinsStages.map((stage) => startup.pins("./p.json", stage))).size).toBe(pinsStages.length);
    expect(startup.pins.length).toBe(2);
  });

  it("names how many upstreams were given, the most the dock reads and the fix", () => {
    expect(startup.tooManyUpstreams(17, 16)).toBe("17 upstreams given: the dock reads at most 16; pass 16 upstreams or fewer");
    expect(startup.tooManyUpstreams(2, 1)).toBe("2 upstreams given: the dock reads at most 1; pass 1 upstream or fewer");
  });

  it("names the port and the system's code for a listen failure that is no port in use, and the fix", () => {
    expect(startup.listenFailed(80, "EACCES")).toBe(
      "cannot listen on 127.0.0.1:80: EACCES; pass another --port, or omit it for a random one",
    );
    expect(startup.listenFailed.length).toBe(2);
  });

  it("names what the upstream declared when --dev-writes is refused, and the way out", () => {
    expect(startup.devWritesRefused("Production")).toBe(
      "--dev-writes: the upstream declares a production deployment, and only a development server may be drafted against: start without --dev-writes, or point at a development server",
    );
    expect(startup.devWritesRefused("Undeclared")).toBe(
      "--dev-writes: the upstream declares no deployment, and only a development server may be drafted against: start without --dev-writes, or point at a development server",
    );
    expect(startup.devWritesRefused.length).toBe(1);
  });

  it("says the mode qadi mcp starts in, read-only or with the draft tools and their in-memory limit", () => {
    expect(startup.mcpMode(false)).toBe("mode: read-only (no write tool is registered)");
    expect(startup.mcpMode(true)).toBe("mode: dev-writes (draft tools registered; drafts live in this process's memory only)");
  });

  it("takes no value a credential could travel in: each sentence's arity is its names, scheme and host or line number", () => {
    expect([
      startup.credentialOnArgv.length,
      startup.credentialInUrl.length,
      startup.insecureUpstream.length,
      startup.headersLine.length,
      startup.catalogue.length,
    ]).toEqual([1, 2, 1, 1, 2]);
  });
});

describe("the remedies plan sentence", () => {
  it("says how many evaluations a verification runs, all in this process", () => {
    expect(cliText.remediesPlan(4)).toBe("Verifying remedies runs 4 evaluations, all in this process.");
    expect(cliText.remediesPlan(1)).toBe("Verifying remedies runs 1 evaluation, all in this process.");
  });
});
