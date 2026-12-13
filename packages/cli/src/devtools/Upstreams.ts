import { cliText } from "@qadi/devtools";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type * as Arr from "effect/Array";
import * as CliError from "effect/cli/CliError";
import { TERMINAL_CELL_BOUND } from "../Bounds.ts";
import type { HeaderList } from "../Credentials.ts";
import { terminalSafe } from "../TerminalText.ts";
import { makeUpstream, parseUpstream, probeRead, refusalOf } from "../Upstream.ts";
import type { CredentialInUrl, InsecureUpstream, Upstream, UpstreamRefusal, UpstreamUrl, UsageRefused } from "../Upstream.ts";

/**
 * Two upstreams reported one `environment`: `i` and `j` are their places (1-based, `i` the earlier) in the command line.
 *
 * A row's environment names the one upstream it came from, so two upstreams that share one would have the dock attribute one
 * server's records to the other (T-127-83). Exit `Usage`: the command line is what to change. The sentence is
 * `cliText.duplicateEnvironment`, and the environment, which is the server's own text, goes through the terminal escaping.
 */
export class DuplicateEnvironment extends Data.TaggedError("DuplicateEnvironment")<{
  readonly i: number;
  readonly j: number;
  readonly environment: string;
}> {
  override get [CliError.userMessage](): string {
    return cliText.duplicateEnvironment(this.i, this.j, terminalSafe(this.environment, TERMINAL_CELL_BOUND));
  }
}

/**
 * The upstream at `index` (1-based) answered what is no grant: `refusal` is that answer's own refusal.
 *
 * It keeps `refusal`'s exit code, so an upstream refused is exit 3, one that cannot be reached exit 4 and one that sends no
 * wire exit 5, and its sentence is `refusal`'s led by the upstream's place (`cliText.refusals.prefixed`).
 */
export class UpstreamAt extends Data.TaggedError("UpstreamAt")<{
  readonly index: number;
  readonly refusal: UpstreamRefusal;
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.prefixed(this.index, this.refusal[CliError.userMessage]);
  }
}

/**
 * One upstream `qadi devtools` admitted: its URL, the client every request to it goes through, and the `environment`
 * its diagnostics reported (`""` when the server keeps no log).
 */
export interface StartedUpstream {
  readonly url: UpstreamUrl;
  readonly upstream: Upstream;
  readonly environment: string;
}

/**
 * The stderr line for the upstream at `index` (1-based): its label and the environment it reported, cut and escaped.
 *
 * The environment is the server's own text, so it goes through the same terminal escaping as a record's cell; a blank one prints
 * as `cliText.blankCell`.
 */
export const upstreamLineOf = (index: number, started: StartedUpstream): string =>
  cliText.upstreamLine(
    index,
    started.url.label,
    started.environment === "" ? cliText.blankCell : terminalSafe(started.environment, TERMINAL_CELL_BOUND),
  );

/**
 * Parses every upstream URL, then probes each one's diagnostics in order, and answers the admitted list (DVCLI-03, ADR-QD-249).
 *
 * Nothing listens before this answers, so a refusal here is a run that never served. The probes are one at a time and stop at
 * the first that is no grant, which is refused as `UpstreamAt`, or whose environment an earlier upstream already reported,
 * which is refused as `DuplicateEnvironment`. An upstream that reports no environment (a server with no log) has none to
 * collide with and no record to attribute. No record is read here, and none is ever stamped or rewritten afterwards.
 */
export const startUpstreams = (
  texts: Arr.NonEmptyReadonlyArray<string>,
  headers: HeaderList,
): Effect.Effect<
  ReadonlyArray<StartedUpstream>,
  CredentialInUrl | InsecureUpstream | UsageRefused | UpstreamAt | DuplicateEnvironment
> =>
  Effect.gen(function* () {
    const urls = yield* Effect.forEach(texts, (text) => parseUpstream(text, headers));
    const started: Array<StartedUpstream> = [];
    for (const url of urls) {
      const upstream = makeUpstream(url, headers);
      const probed = yield* probeRead(upstream);
      const refusal = refusalOf(probed, url.label);
      if (refusal !== undefined) return yield* new UpstreamAt({ index: started.length + 1, refusal });
      if (probed._tag !== "Granted") return yield* Effect.die("a read that is no grant has a refusal");
      const environment = probed.reading.log?.environment ?? "";
      const earlier = started.findIndex((one) => environment !== "" && one.environment === environment);
      if (earlier !== -1) return yield* new DuplicateEnvironment({ i: earlier + 1, j: started.length + 1, environment });
      started.push({ url, upstream, environment });
    }
    return started;
  });
