import * as Data from "effect/Data";
import * as Exit from "effect/Exit";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Runtime from "effect/Runtime";
import * as CliError from "effect/cli/CliError";
import type { ListenFailed, PortInUse, TooManyUpstreams } from "./devtools/Serve.ts";
import type { DuplicateEnvironment, UpstreamAt } from "./devtools/Upstreams.ts";
import type { DecisionNotRetained } from "./Explain.ts";
import type { DevWritesRefused } from "./mcp/Mode.ts";
import type { CatalogueRefused, PinsRefused } from "./Files.ts";
import type {
  CredentialOnArgv,
  DuplicateCredential,
  HeaderFlagMalformed,
  HeadersMalformed,
  TokenMalformed,
} from "./Credentials.ts";
import type {
  CredentialInUrl,
  InsecureUpstream,
  NoDiagnosticsRoute,
  UpstreamMalformed,
  UpstreamRedirected,
  UpstreamRefused,
  UpstreamUnavailableStatus,
  UpstreamUnreachable,
  UsageRefused,
} from "./Upstream.ts";

/**
 * Every outcome a `qadi` run ends with, as a closed set a script can branch on.
 *
 * `Refused` covers 401, 403 and other terminal 4xx, and a refused redirect; `Unreachable` covers an upstream that could not
 * be reached and one that answered a 5xx, a 408 or a 429; `Malformed` is a body that does not decode; `Usage` is a flag,
 * an argument or a startup input the command line refuses. A defect is a bug and not an
 * outcome, so it has no row: it keeps the runtime's exit 1.
 */
export type ExitCode = Data.TaggedEnum<{
  Ok: {};
  Usage: {};
  Refused: {};
  Unreachable: {};
  Malformed: {};
  Interrupted: {};
}>;

/** Constructors and guards for {@link ExitCode}. */
export const ExitCode = Data.taggedEnum<ExitCode>();

/**
 * The number each {@link ExitCode} exits with, one row per tag.
 *
 * Indexed by the tag, so a new tag without a row is a compile error (AGENTS.md section 5a's third form). `Interrupted`
 * is the number `Runtime.defaultTeardown` gives an interrupt nothing annotated; a test pins the two together.
 */
export const EXIT_NUMBERS: Record<ExitCode["_tag"], number> = {
  Ok: 0,
  Usage: 2,
  Refused: 3,
  Unreachable: 4,
  Malformed: 5,
  Interrupted: 130,
};

/**
 * The refusals a command ends with, each a `Data.TaggedError` whose sentence is `cliText`'s.
 *
 * A new refusal joins this union, `exitCodeOf` and `REFUSAL_TAGS` together; each is a compile error until it does.
 */
export type CliRefusal =
  | CatalogueRefused
  | CredentialInUrl
  | CredentialOnArgv
  | DecisionNotRetained
  | DevWritesRefused
  | DuplicateCredential
  | DuplicateEnvironment
  | HeaderFlagMalformed
  | HeadersMalformed
  | InsecureUpstream
  | ListenFailed
  | NoDiagnosticsRoute
  | PinsRefused
  | PortInUse
  | TokenMalformed
  | TooManyUpstreams
  | UpstreamAt
  | UpstreamMalformed
  | UpstreamRedirected
  | UpstreamRefused
  | UpstreamUnavailableStatus
  | UpstreamUnreachable
  | UsageRefused;

/** The exit code a refusal ends the run with. */
export const exitCodeOf: (refusal: CliRefusal) => ExitCode = Match.type<CliRefusal>().pipe(
  Match.tagsExhaustive({
    CatalogueRefused: () => ExitCode.Usage(),
    CredentialInUrl: () => ExitCode.Usage(),
    CredentialOnArgv: () => ExitCode.Usage(),
    DecisionNotRetained: () => ExitCode.Refused(),
    DevWritesRefused: () => ExitCode.Usage(),
    DuplicateCredential: () => ExitCode.Usage(),
    DuplicateEnvironment: () => ExitCode.Usage(),
    HeaderFlagMalformed: () => ExitCode.Usage(),
    HeadersMalformed: () => ExitCode.Usage(),
    InsecureUpstream: () => ExitCode.Usage(),
    ListenFailed: () => ExitCode.Unreachable(),
    NoDiagnosticsRoute: () => ExitCode.Refused(),
    PinsRefused: () => ExitCode.Usage(),
    PortInUse: () => ExitCode.Unreachable(),
    TokenMalformed: () => ExitCode.Usage(),
    TooManyUpstreams: () => ExitCode.Usage(),
    UpstreamAt: ({ refusal }) => exitCodeOf(refusal),
    UpstreamMalformed: () => ExitCode.Malformed(),
    UpstreamRedirected: () => ExitCode.Refused(),
    UpstreamRefused: () => ExitCode.Refused(),
    UpstreamUnavailableStatus: () => ExitCode.Unreachable(),
    UpstreamUnreachable: () => ExitCode.Unreachable(),
    UsageRefused: () => ExitCode.Usage(),
  }),
);

const REFUSAL_TAGS: Record<CliRefusal["_tag"], true> = {
  CatalogueRefused: true,
  CredentialInUrl: true,
  CredentialOnArgv: true,
  DecisionNotRetained: true,
  DevWritesRefused: true,
  DuplicateCredential: true,
  DuplicateEnvironment: true,
  HeaderFlagMalformed: true,
  HeadersMalformed: true,
  InsecureUpstream: true,
  ListenFailed: true,
  NoDiagnosticsRoute: true,
  PinsRefused: true,
  PortInUse: true,
  TokenMalformed: true,
  TooManyUpstreams: true,
  UpstreamAt: true,
  UpstreamMalformed: true,
  UpstreamRedirected: true,
  UpstreamRefused: true,
  UpstreamUnavailableStatus: true,
  UpstreamUnreachable: true,
  UsageRefused: true,
};

/** Whether a failure is one of the CLI's own refusals, by its tag. */
const isCliRefusal = (failure: unknown): failure is CliRefusal =>
  Predicate.hasProperty(failure, "_tag") && typeof failure._tag === "string" && Object.hasOwn(REFUSAL_TAGS, failure._tag);

/**
 * The exit code of a failure the CLI designed, or `undefined` for one it did not.
 *
 * A refusal answers by {@link exitCodeOf}. An `effect/cli` error is a usage error, except help asked for with
 * nothing wrong (`qadi` alone), which is a success, and a handler's own failure wrapped as a `UserError`, which no
 * outcome names.
 */
const designedCode: (failure: unknown) => ExitCode | undefined = (failure) => {
  if (isCliRefusal(failure)) return exitCodeOf(failure);
  if (!CliError.isCliError(failure)) return undefined;
  return Match.value(failure).pipe(
    Match.tag("ShowHelp", (help) => (help.errors.length === 0 ? ExitCode.Ok() : ExitCode.Usage())),
    Match.tag("UserError", () => undefined),
    Match.orElse(() => ExitCode.Usage()),
  );
};

/**
 * The bin's teardown: the run's `Exit` becomes the process's exit code through {@link EXIT_NUMBERS}.
 *
 * A success exits 0, a refusal or a usage error its code, and everything else (an interrupt, a defect) goes to
 * `Runtime.defaultTeardown`, which gives an interrupt 130 (or the code a shutdown annotated) and a defect 1 with its
 * report on stderr. No designed outcome reaches that last case.
 */
export const exitTeardown: Runtime.Teardown = (exit, onExit) => {
  if (Exit.isSuccess(exit)) return onExit(EXIT_NUMBERS.Ok);
  const code = Option.flatMap(Exit.findErrorOption(exit), (failure) => Option.fromNullishOr(designedCode(failure)));
  return Option.isSome(code) ? onExit(EXIT_NUMBERS[code.value._tag]) : Runtime.defaultTeardown(exit, onExit);
};
