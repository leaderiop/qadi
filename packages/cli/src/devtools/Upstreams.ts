import { cliText } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import type * as Arr from "effect/Array";
import { TERMINAL_CELL_BOUND } from "../Bounds.ts";
import type { HeaderList } from "../Credentials.ts";
import { terminalSafe } from "../TerminalText.ts";
import { makeUpstream, parseUpstream, probeRead, refusalOf } from "../Upstream.ts";
import type { CredentialInUrl, InsecureUpstream, Upstream, UpstreamRefusal, UpstreamUrl, UsageRefused } from "../Upstream.ts";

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
 * Parses every upstream URL, then probes each one's diagnostics in order, and answers the admitted list (DVCLI-03, D-20).
 *
 * Nothing listens before this answers, so a refusal here is a run that never served. The probes are one at a time and stop at
 * the first that is no grant, so the refusal is the first upstream's in command-line order.
 */
export const startUpstreams = (
  texts: Arr.NonEmptyReadonlyArray<string>,
  headers: HeaderList,
): Effect.Effect<
  ReadonlyArray<StartedUpstream>,
  CredentialInUrl | InsecureUpstream | UsageRefused | UpstreamRefusal
> =>
  Effect.gen(function* () {
    const urls = yield* Effect.forEach(texts, (text) => parseUpstream(text, headers));
    const started: Array<StartedUpstream> = [];
    for (const url of urls) {
      const upstream = makeUpstream(url, headers);
      const probed = yield* probeRead(upstream);
      const refusal = refusalOf(probed, url.label);
      if (refusal !== undefined) return yield* refusal;
      if (probed._tag !== "Granted") return yield* Effect.die("a read that is no grant has a refusal");
      started.push({ url, upstream, environment: probed.reading.log?.environment ?? "" });
    }
    return started;
  });
