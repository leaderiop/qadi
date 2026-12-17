/**
 * Every sentence the CLI prints and the served dock shares.
 *
 * Words are UI-SPEC's terminal and served-dock tables, with the checker's first amendment applied: a refusal names its
 * cause and then one fix (DVCLI-01, ADR-QD-249). They are here and not in `packages/cli` so the terminal, the served
 * dock and an agent word one state one way, and the CLI only lays them out. A sentence is built from the values it is
 * given and nothing else, and none takes a credential, a header value, a query string or a userinfo: a refusal that
 * concerns one takes only the header's name, the URL's scheme and host, or a line number (T-127-04, T-127-48). The one
 * sentence that carries a secret is `servingLine`, whose `url` is the loopback link the operator is meant to open.
 */
import type { UntrustedRefusal } from "@qadi/core";
import * as Duration from "effect/Duration";
import { durationText } from "./PortFaults.ts";
import { whyNotText } from "./WhyNotText.ts";

/** Why a body did not decode: the closed stages of core's `UntrustedRefusal`, named and never printed. */
type DecodeStage = UntrustedRefusal["_tag"];

/** The stages that refuse a `--catalogue` file. */
type CatalogueStage = "TooLong" | "NotJson" | "TooDeep" | "Malformed" | "Unreadable";

/** The stages that refuse a `--pins` file: the pins codec's own, and `Unreadable`. */
type PinsStage = "TooLong" | "NotJson" | "TooDeep" | "TooMany" | "OtherVersion" | "Malformed" | "Unreadable";

export interface CliText {
  /** What a blank cell prints, so the fields of a line keep their positions. */
  readonly blankCell: string;
  /** The served page's title: `Qadi devtools` with one upstream, `Qadi devtools · {n} upstreams` with more. */
  readonly pageTitle: (upstreams: number) => string;
  /** The strip item of a served dock reading two or more upstreams. */
  readonly upstreamsStrip: (upstreams: number) => string;
  /** The strip item's description: each upstream's label (its scheme, host and prefix), never a credential. */
  readonly upstreamsDescription: (labels: ReadonlyArray<string>) => string;
  /** The one stdout line `qadi devtools` prints last: the link, whole, with its warning. */
  readonly servingLine: (upstreams: number, url: string) => string;
  /** The stderr line printed per upstream at startup. */
  readonly upstreamLine: (index: number, label: string, environment: string) => string;
  /** The refusal of two upstreams that report one environment. */
  readonly duplicateEnvironment: (first: number, second: number, environment: string) => string;
  /** The refusal of a `--port` already in use. */
  readonly portInUse: (port: number) => string;
  /** The state lines `qadi tail` and `qadi explain` print on stderr, in order of appearance. */
  readonly stateLines: {
    readonly connecting: (label: string) => string;
    readonly readGranted: (environment: string) => string;
    /** How many held records were printed before the live ones: all asked for, fewer than asked, or none. */
    readonly backlogShown: (shown: number, requested: number) => string;
    readonly live: (label: string) => string;
    /** The retry line, with the record the next connection resumes from when the source has one. */
    readonly disconnected: (delay: Duration.Duration, lastEventId?: string) => string;
    readonly reconnected: (label: string) => string;
    readonly stopped: string;
  };
  /** What an upstream's answer refused, each as its cause and one fix. */
  readonly refusals: {
    /** A 401 or a 403. */
    readonly unreadable: (status: number) => string;
    /** Another terminal 4xx. */
    readonly refusedStream: (status: number) => string;
    /** A 5xx, a 408 or a 429: the server failed, timed out or is limiting requests, which a later try may not meet. */
    readonly unavailable: (status: number) => string;
    readonly redirected: (status: number) => string;
    readonly noDiagnostics: string;
    readonly unreachable: (label: string, tag: string) => string;
    readonly malformed: (stage: DecodeStage) => string;
    readonly notRetained: (id: string, capacity: number) => string;
    /** A refusal line as `qadi devtools` prints it, attributed to its upstream. */
    readonly prefixed: (index: number, line: string) => string;
  };
  /** The refusals shared by every command, at startup. */
  readonly startup: {
    /** `--header {Name}`: the name, never the value. */
    readonly credentialOnArgv: (name: string) => string;
    /** The URL's scheme and host, never its userinfo. */
    readonly credentialInUrl: (scheme: string, host: string) => string;
    readonly insecureUpstream: (label: string) => string;
    /** A malformed `QADI_HEADERS` line: its number, never its text. */
    readonly headersLine: (line: number) => string;
    /** A malformed `--header`: its place among the flags, never its text. */
    readonly headerFlag: (position: number) => string;
    /** A credential header set more than once: the header's name, never a value. */
    readonly duplicateCredential: (name: string) => string;
    /** `QADI_TOKEN` holds a character no header value can carry. It quotes none of the token. */
    readonly tokenMalformed: string;
    /** The upstream is no URL. It quotes none of what was typed, which may carry a credential. */
    readonly upstreamNotUrl: string;
    /** The upstream is a URL of another scheme. It quotes none of what was typed. */
    readonly upstreamScheme: string;
    /** `--catalogue` was refused: the path, the stage that refused it in words, and the fix (never the file's text). */
    readonly catalogue: (path: string, stage: CatalogueStage) => string;
    /** `--pins` was refused: the path, the stage that refused it in words (the codec's own or `Unreadable`), and the fix. */
    readonly pins: (path: string, stage: PinsStage) => string;
    /** `qadi devtools` was given more upstreams than the dock accepts: how many were given and the most it reads. */
    readonly tooManyUpstreams: (given: number, max: number) => string;
    /** A listen failure that is no port in use: the port asked for and the system's own code for the cause, never its message. */
    readonly listenFailed: (port: number, cause: string) => string;
    /** `qadi mcp --dev-writes` against an upstream that did not declare itself development: what it declared, and why the server does not start. */
    readonly devWritesRefused: (deployment: "Production" | "Undeclared") => string;
    /** The stderr line `qadi mcp` prints once its mode is decided: read-only, or the draft tools too. */
    readonly mcpMode: (devWrites: boolean) => string;
  };
  /** What the served page says in place of the dock when it cannot start: each a cause and one fix. */
  readonly page: {
    /** The link was opened without its fragment. */
    readonly noSession: string;
    /** The proxy did not answer its configuration with a 200. */
    readonly configUnavailable: string;
  };
  /** The stderr sentence before `explain` verifies remedies: how many evaluations run, all in this process. */
  readonly remediesPlan: (evaluations: number) => string;
}

/** `1 upstream`, `2 upstreams`. */
const upstreams = (count: number): string => `${count} ${count === 1 ? "upstream" : "upstreams"}`;

const CREDENTIAL_SOURCES = "set QADI_TOKEN or QADI_HEADERS";

const UPSTREAM_EXAMPLE = "pass its address, for example https://api.example.test/__qadi";

const NO_DIAGNOSTICS = "the server has no diagnostics route: the dock needs it";

const unreadable = (status: number): string =>
  `refused ${status}: this token cannot read decisions; use a token granted the decisions read`;

const UNREADABLE_FILE = "the file cannot be read; check the path and that this process may read it";

/** Each catalogue stage as its cause and one fix. A closed table: a new stage is a compile error here. */
const CATALOGUE_STAGES: Readonly<Record<CatalogueStage, string>> = {
  TooLong: "the file is longer than the CLI reads; pass a smaller catalogue",
  NotJson: "the file is not JSON; pass the catalogue as a JSON file",
  TooDeep: "the file nests deeper than any catalogue the CLI reads; check that it is a catalogue file",
  Malformed: "the file is not a catalogue; write it as { version: 1, policies, roles } with no other key",
  Unreadable: UNREADABLE_FILE,
};

/** Each pins stage as its cause and one fix. A closed table: a new stage is a compile error here. */
const PINS_STAGES: Readonly<Record<PinsStage, string>> = {
  TooLong: "the file is longer than the CLI reads; pass a smaller pins file",
  NotJson: "the file is not JSON; pass the pins as a JSON file",
  TooDeep: "the file nests deeper than any pins file the CLI reads; check that it is a pins file",
  TooMany: "the file holds more pins than the CLI reads; remove some pins",
  OtherVersion: "the file was written in another version of the pins format; write it again in this version's format",
  Malformed: "the file is not a pins file; check that it holds the pins the dock keeps",
  Unreadable: UNREADABLE_FILE,
};

export const cliText: CliText = {
  blankCell: "-",
  pageTitle: (count) => (count <= 1 ? "Qadi devtools" : `Qadi devtools · ${upstreams(count)}`),
  upstreamsStrip: (count) => `${upstreams(count)} · grants from upstream 1 of ${count}`,
  upstreamsDescription: (labels) => labels.map((label, i) => `upstream ${i + 1}: ${label}`).join(" · "),
  servingLine: (count, url) =>
    `Devtools for ${upstreams(count)} at ${url} (loopback only; the link is the key: do not share it)`,
  upstreamLine: (index, label, environment) =>
    `upstream ${index}: ${label} · environment ${environment} · read: granted`,
  duplicateEnvironment: (first, second, environment) =>
    `upstreams ${first} and ${second} both report environment ${environment}: each upstream must report its own environment`,
  portInUse: (port) =>
    `cannot listen on 127.0.0.1:${port}: the port is in use; pass another --port, or omit it for a random one`,
  stateLines: {
    connecting: (label) => `connecting to ${label}`,
    readGranted: (environment) => `read: granted · environment ${environment}`,
    backlogShown: (shown, requested) =>
      shown === 0
        ? "The server holds no records yet; live records follow."
        : shown < requested
          ? `${shown} of ${requested} requested records were held; live records follow.`
          : `${shown} held ${shown === 1 ? "record" : "records"} shown; live records follow.`,
    live: (label) => `live: following ${label}`,
    // The source's jittered delay is a fraction of a millisecond; a line states whole milliseconds.
    disconnected: (delay, lastEventId) =>
      `disconnected: retrying in ${durationText(Duration.millis(Math.round(Duration.toMillis(delay))))}${lastEventId === undefined ? "" : `, from record ${lastEventId}`}`,
    reconnected: (label) => `reconnected: following ${label}`,
    stopped: "stopped",
  },
  refusals: {
    unreadable,
    refusedStream: (status) =>
      `refused ${status}: the server refused the stream; check that the URL points at the server's devtools prefix`,
    unavailable: (status) =>
      `unavailable ${status}: the server failed, timed out or is limiting requests; retry later, or check that the server is running`,
    redirected: (status) =>
      `refused ${status}: the server redirected; the CLI does not follow redirects with credentials; pass the URL the redirect leads to`,
    noDiagnostics: `${NO_DIAGNOSTICS}; mount devtoolsServer's diagnostics route`,
    unreachable: (label, tag) =>
      `cannot reach ${label}: ${tag}; check that the URL is right and the server is running`,
    malformed: (stage) =>
      `the server sent a body that does not decode: ${stage}; the CLI and the server versions must match`,
    notRetained: (id, capacity) =>
      `decision ${id} is not in the server's last ${capacity} records; explain a newer decision, or raise the server's log capacity`,
    prefixed: (index, line) => `upstream ${index}: ${line}`,
  },
  startup: {
    credentialOnArgv: (name) =>
      `--header ${name}: a credential cannot be passed on the command line: ${CREDENTIAL_SOURCES}`,
    credentialInUrl: (scheme, host) =>
      `${scheme}://${host}: a credential cannot be passed in the URL: ${CREDENTIAL_SOURCES}`,
    insecureUpstream: (label) => `${label}: a credential is configured, so the upstream must be https or loopback`,
    headersLine: (line) => `QADI_HEADERS: line ${line} is not "Name: value"; write the line as Name: value, or delete it`,
    headerFlag: (position) => `--header ${position}: not "Name: value"; pass it as --header 'Name: value'`,
    duplicateCredential: (name) =>
      `${name}: a credential header is set more than once: set it once, in QADI_TOKEN or in one QADI_HEADERS line`,
    tokenMalformed: "QADI_TOKEN holds a character a header cannot carry (a line break, a control character or one past U+00FF); set it to the token alone, on one line",
    upstreamNotUrl: `the upstream is not a URL: ${UPSTREAM_EXAMPLE}`,
    upstreamScheme: `the upstream URL must start with https:// or http://: ${UPSTREAM_EXAMPLE}`,
    catalogue: (path, stage) => `--catalogue ${path}: ${CATALOGUE_STAGES[stage]}`,
    pins: (path, stage) => `--pins ${path}: ${PINS_STAGES[stage]}`,
    tooManyUpstreams: (given, max) =>
      `${upstreams(given)} given: the dock reads at most ${max}; pass ${upstreams(max)} or fewer`,
    listenFailed: (port, cause) =>
      `cannot listen on 127.0.0.1:${port}: ${cause}; pass another --port, or omit it for a random one`,
    devWritesRefused: (deployment) =>
      `--dev-writes: the upstream declares ${deployment === "Production" ? "a production deployment" : "no deployment"}, and only a development server may be drafted against: start without --dev-writes, or point at a development server`,
    mcpMode: (devWrites) =>
      devWrites
        ? "mode: dev-writes (draft tools registered; drafts live in this process's memory only)"
        : "mode: read-only (no write tool is registered)",
  },
  page: {
    noSession: "this page holds no session key: open the whole link that qadi devtools printed",
    configUnavailable:
      "the devtools proxy did not answer its configuration: run qadi devtools again and open the link it prints",
  },
  remediesPlan: (evaluations) => whyNotText.remediesPlan({ runs: evaluations, causesIO: false }),
};
