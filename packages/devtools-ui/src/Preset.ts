/**
 * The client preset's data path: what the mount builds from a host's `url` (ADR-QD-245, DVPRE-02).
 *
 * Given the base of the host's devtools routes, the mount owns the decision stream's source, its
 * merge with an in-process source, and a poll of the diagnostics route, so a host writes none of
 * the three. Both routes' paths come from `@qadi/http`'s `devtoolsPath`, the function the routes
 * are mounted with, so a client and a route cannot drift apart (ARCH-66).
 *
 * Package-private, and it decides nothing: no record is folded or ordered here (the
 * timeline folds duplicates and orders by `storedRecordOrder`), and an answer is a reading or
 * nothing, with `fetchDiagnostics` owning every reading of a status. The requests go through
 * `FetchHttpClient`, so a same-origin cookie authenticates, `credentials: "include"` sends it across
 * origins and `headers` carries a token; none is ever placed in a URL.
 */
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as Headers from "effect/http/Headers";
import {
  DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS,
  fetchDiagnostics,
  mergeSources,
  sourceFromStream,
} from "@qadi/devtools";
import type { DiagnosticsReading, Source } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";

/** What the preset reads from the host's options. */
export interface PresetOptions {
  readonly url?: string | undefined;
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  readonly credentials?: RequestCredentials | undefined;
  readonly source?: Source | undefined;
  readonly diagnostics?: { readonly intervalMillis?: number | undefined } | undefined;
}

/** What one poll asks: the routes' base, the host's headers and credentials, and how often. */
export interface PollTarget {
  readonly url: string;
  readonly headers: Effect.Effect<Headers.Input> | undefined;
  readonly credentials: RequestCredentials | undefined;
  readonly intervalMillis: number;
}

/** The base without trailing slashes, so `devtoolsPath`'s leading one cannot make a `//`. */
const baseOf = (url: string): string => url.replace(/\/+$/, "");

/**
 * A source builder that keeps its answer while its inputs keep their identity.
 *
 * The model reads again from a new source, so a poll answer that reconfigures the model must be handed
 * the same source it was: the stream is built again only when `url`, `headers` or the in-process
 * `source` is another value. With no `url` the host's own source is answered untouched.
 */
export const makePresetSource = (): ((options: PresetOptions) => Source | undefined) => {
  let last: { readonly options: PresetOptions; readonly source: Source | undefined } | undefined;
  return (options) => {
    if (
      last !== undefined &&
      Object.is(last.options.url, options.url) &&
      Object.is(last.options.headers, options.headers) &&
      Object.is(last.options.credentials, options.credentials) &&
      Object.is(last.options.source, options.source)
    ) {
      return last.source;
    }
    const stream =
      options.url === undefined
        ? undefined
        : sourceFromStream({
            url: baseOf(options.url) + devtoolsPath("decisions"),
            httpClient: FetchHttpClient.layer,
            headers: options.headers,
            credentials: options.credentials,
          });
    const source =
      stream === undefined ? options.source : options.source === undefined ? stream : mergeSources([options.source, stream]);
    last = { options, source };
    return source;
  };
};

/** The poll `options` ask for, or `undefined` without a `url`. */
export const pollTargetOf = (options: PresetOptions): PollTarget | undefined =>
  options.url === undefined
    ? undefined
    : {
        url: baseOf(options.url),
        headers: options.headers,
        credentials: options.credentials,
        intervalMillis: options.diagnostics?.intervalMillis ?? DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS,
      };

/** Whether two polls ask the same thing, so a configure that changes neither restarts nothing. */
export const samePollTarget = (a: PollTarget | undefined, b: PollTarget | undefined): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.url === b.url &&
    Object.is(a.headers, b.headers) &&
    a.credentials === b.credentials &&
    a.intervalMillis === b.intervalMillis);

/**
 * Reads the diagnostics route now and then every `intervalMillis`, until interrupted.
 *
 * `onReading` is handed the reading of a `Read` answer, and `undefined` for any other (a refusal or
 * an unreachable route), so a reading that stops being served stops being shown and no card is made
 * from a failed read.
 */
export const pollReading = (
  target: PollTarget,
  onReading: (reading: DiagnosticsReading | undefined) => void,
): Effect.Effect<never> =>
  Effect.gen(function* () {
    const answer = yield* fetchDiagnostics({
      url: target.url + devtoolsPath("diagnostics"),
      httpClient: FetchHttpClient.layer,
      headers: target.headers,
      credentials: target.credentials,
    });
    onReading(answer._tag === "Read" ? answer.reading : undefined);
    yield* Effect.sleep(target.intervalMillis);
  }).pipe(Effect.forever);
