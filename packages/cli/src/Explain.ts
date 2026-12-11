import {
  DEFAULT_TIMELINE_CAPACITY,
  cliText,
  emptyTimeline,
  ingestAll,
  logLine,
  readOutcome,
  sourceFromStream,
  SourceState,
} from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Argument from "effect/cli/Argument";
import * as CliError from "effect/cli/CliError";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { EXPLAIN_TEXT_BOUND } from "./Bounds.ts";
import { readCredentials } from "./Credentials.ts";
import { explainLines } from "./ExplainLayout.ts";
import type { ExplainReading } from "./ExplainLayout.ts";
import { argvHeaders, headerFlag } from "./Flags.ts";
import { timeOf, write } from "./Output.ts";
import { stateLineOf, TailState } from "./TailLine.ts";
import { terminalSafe } from "./TerminalText.ts";
import {
  makeUpstream,
  parseUpstream,
  probeRead,
  refusalOf,
  routeUrl,
  UpstreamRefused,
  UpstreamUnreachable,
} from "./Upstream.ts";

/**
 * The server does not hold the decision asked for: its evaluation id is in no record of the backlog. Exit `Refused`.
 *
 * It is the typed answer `NotRetained` and no failure of the server. `held` is how many records the server answered with,
 * the `n` of its sentence, which `cliText.refusals.notRetained` words with the id escaped and capped, since the id is
 * whatever the user typed.
 */
export class DecisionNotRetained extends Data.TaggedError("DecisionNotRetained")<{
  readonly id: string;
  readonly held: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.notRetained(terminalSafe(this.id, EXPLAIN_TEXT_BOUND), this.held);
  }
}

type DecisionEntry = Extract<TimelineEntry, { readonly _tag: "TimelineDecision" }>;

/**
 * One held decision read once, by the dock's models: the cells of its row and what it came to.
 *
 * Nothing is evaluated here: every reading is a model's read of the record (`logLine`, `readOutcome`).
 */
export const readingOf = (entry: DecisionEntry, time: string): ExplainReading => ({
  line: logLine(entry),
  time,
  outcome: readOutcome(entry.decision.policy, entry.decision.outcome, undefined),
});

/**
 * What `explain` finds in the held backlog: the entry whose evaluation id is `id`, newest first when several records share it.
 *
 * Only a decision is explained: an outcome that arrived for a decision the server no longer holds has no policy to
 * explain, so it is no match.
 */
const findDecision = (entries: ReadonlyArray<TimelineEntry>, id: string): DecisionEntry | undefined =>
  Option.getOrUndefined(
    Arr.findLast(entries, (entry): entry is DecisionEntry => entry._tag === "TimelineDecision" && entry.evaluationId === id),
  );

/**
 * `qadi explain <url> <decision>`: one held decision explained in the dock's words (DVCLI-02).
 *
 * The read is probed first, as `tail`'s is, then the server's held records are read once through the dock's own source
 * (the stream's prelude, which is the backlog) and the entry whose evaluation id is `<decision>` is explained from the
 * dock's models. Nothing is evaluated on the server and nothing here evaluates. An id the server does not hold is the
 * typed refusal `DecisionNotRetained`, with stdout empty.
 */
export const explainCommand = Command.make(
  "explain",
  {
    url: Argument.String("url"),
    decision: Argument.String("decision"),
    header: headerFlag,
  },
  (config) =>
    Effect.gen(function* () {
      const canColor = (yield* TerminalCapabilities.TerminalCapabilities).canColor;
      const state = (next: TailState) => write("stderr", stateLineOf(next, canColor));
      return yield* Effect.scoped(
        Effect.gen(function* () {
          const headers = [...(yield* readCredentials), ...(yield* argvHeaders(config.header))];
          const url = yield* parseUpstream(config.url, headers);
          const upstream = makeUpstream(url, headers);
          yield* state(TailState.Connecting({ label: url.label }));
          const probed = yield* probeRead(upstream);
          const refusal = refusalOf(probed, url.label);
          if (refusal !== undefined) return yield* refusal;
          if (probed._tag === "Granted") {
            yield* state(TailState.ReadGranted({ environment: probed.reading.log?.environment ?? "" }));
          }

          const read = yield* sourceFromStream({
            url: routeUrl(url, "decisions"),
            httpClient: upstream.clientLayer,
            headers: upstream.headers,
          }).read;
          const states = yield* Effect.forEach(read.connections ?? [], (connection) => connection.current);
          const refused = Arr.findFirst(states, SourceState.$is("Refused"));
          if (Option.isSome(refused)) return yield* new UpstreamRefused({ status: refused.value.status });
          // A prelude that never arrived says nothing of the past, which is not the same as holding nothing.
          if (read.backlog === undefined) return yield* new UpstreamUnreachable({ label: url.label, cause: "NoBacklog" });

          const timeline = ingestAll(
            emptyTimeline({ capacity: Math.max(DEFAULT_TIMELINE_CAPACITY, read.backlog.length) }),
            read.backlog,
          );
          const entry = findDecision(timeline.entries, config.decision);
          if (entry === undefined) return yield* new DecisionNotRetained({ id: config.decision, held: read.backlog.length });

          const reading = readingOf(entry, yield* timeOf(entry.at));
          yield* Effect.forEach(explainLines(reading, canColor), (text) => write("stdout", text), { discard: true });
        }),
      );
    }),
).pipe(Command.withDescription("Explain one decision the server still holds, in the dock's words."));
