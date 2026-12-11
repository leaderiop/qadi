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
import type * as Duration from "effect/Duration";
import { durationText } from "./PortFaults.ts";
import { whyNotText } from "./WhyNotText.ts";

/** Why a body did not decode: the closed stages of core's `UntrustedRefusal`, named and never printed. */
export type DecodeStage = "NotJson" | "TooDeep" | "Malformed";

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
    readonly catalogue: (path: string, stage: DecodeStage) => string;
  };
  /** The stderr sentence before `explain` verifies remedies: how many evaluations run, all in this process. */
  readonly remediesPlan: (evaluations: number) => string;
}

export const cliText: CliText = {
  blankCell: "",
  pageTitle: () => "",
  upstreamsStrip: () => "",
  upstreamsDescription: () => "",
  servingLine: () => "",
  upstreamLine: () => "",
  duplicateEnvironment: () => "",
  portInUse: () => "",
  stateLines: {
    connecting: () => "",
    readGranted: () => "",
    backlogShown: () => "",
    live: () => "",
    disconnected: () => "",
    reconnected: () => "",
    stopped: "",
  },
  refusals: {
    unreadable: () => "",
    refusedStream: () => "",
    redirected: () => "",
    noDiagnostics: "",
    unreachable: () => "",
    malformed: () => "",
    notRetained: () => "",
    prefixed: () => "",
  },
  startup: {
    credentialOnArgv: () => "",
    credentialInUrl: () => "",
    insecureUpstream: () => "",
    headersLine: () => "",
    catalogue: () => "",
  },
  remediesPlan: () => "",
};

void durationText;
void whyNotText;
