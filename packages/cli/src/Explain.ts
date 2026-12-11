import {
  cliText,
  DEFAULT_TIMELINE_CAPACITY,
  emptyTimeline,
  Grant,
  ingestAll,
  logLine,
  readOutcome,
  RemedyReport,
  RemedyRun,
  remedyRunOf,
  sourceFromStream,
  SourceState,
  traceView,
  whyNot,
} from "@qadi/devtools";
import type { PortCallLog, TimelineEntry } from "@qadi/devtools";
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type * as Stdio from "effect/Stdio";
import * as Argument from "effect/cli/Argument";
import * as CliError from "effect/cli/CliError";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { EXPLAIN_TEXT_BOUND } from "./Bounds.ts";
import { readCredentials } from "./Credentials.ts";
import { explainLines } from "./ExplainLayout.ts";
import type { ExplainReading, RemediesReading } from "./ExplainLayout.ts";
import { argvHeaders, headerFlag } from "./Flags.ts";
import { timeOf, write } from "./Output.ts";
import { stateLineOf, TailState } from "./TailLine.ts";
import { styled, terminalSafe } from "./TerminalText.ts";
import {
  grantOf,
  makeUpstream,
  parseUpstream,
  probeRead,
  refusalOf,
  routeUrl,
  UpstreamRefused,
  UpstreamUnreachable,
} from "./Upstream.ts";
import type { Upstream } from "./Upstream.ts";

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

/** What a log that was never handed over says: it vouches for no evaluation, so a record reads as not collected. */
const NO_PORT_CALLS: PortCallLog = { calls: [], dropped: 0, capacity: 0 };

/**
 * One held decision read once: the cells, the outcome, the trace, the why-not and the remedies, all by the dock's models.
 *
 * Nothing is evaluated here: every reading is a model's read of the record (`readOutcome`, `traceView`, `whyNot`), and the
 * remedies were verified by the caller, which asked for the grant.
 */
export const readingOf = (
  entry: DecisionEntry,
  time: string,
  log: PortCallLog | undefined,
  remedies: RemediesReading,
): ExplainReading => ({
  line: logLine(entry),
  time,
  outcome: readOutcome(entry.decision.policy, entry.decision.outcome, undefined),
  trace: traceView(entry, log ?? NO_PORT_CALLS),
  whyNot: whyNot(entry),
  remedies,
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
 * The remedies section of one run: asked only for a denial, and shown only under the remedies grant's exact 204, probed now.
 *
 * Without the grant nothing about remedies is run or said (INV-QD-513, T-127-68). With it, the plan sentence goes to stderr
 * first, then the run verifies each remedy by re-evaluation in the sealed environment, through `@qadi/devtools`' own
 * verification: there is no evaluator in this command.
 */
const remediesOf = (upstream: Upstream, entry: DecisionEntry, canColor: boolean) =>
  Effect.gen(function* (): Effect.fn.Return<RemediesReading, never, Stdio.Stdio> {
    const reading = whyNot(entry);
    if (reading._tag !== "Denied") return { _tag: "NotApplicable" };
    if (!Grant.$is("Granted")(yield* grantOf(upstream, "remedies"))) return { _tag: "NotGranted" };
    const run = remedyRunOf(entry, reading);
    if (RemedyRun.$is("Refused")(run)) return { _tag: "Reported", report: RemedyReport.Refused({ reason: run.reason }) };
    yield* write("stderr", styled("dim", cliText.remediesPlan(run.runs), canColor));
    return { _tag: "Reported", report: yield* run.verify };
  });

/**
 * `qadi explain <url> <decision>`: one held decision explained in the dock's words (DVCLI-02).
 *
 * The read is probed first, as `tail`'s is, then the server's held records are read once through the dock's own source
 * (the stream's prelude, which is the backlog) and the entry whose evaluation id is `<decision>` is explained from the
 * dock's models: `readOutcome`, `traceView`, `whyNot`. Nothing is evaluated on the server and
 * nothing here evaluates: the one thing that runs policies is `@qadi/devtools`' remedy verification, behind the remedies
 * grant. An id the server does not hold is the typed refusal `DecisionNotRetained`, with stdout empty.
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

          const remedies = yield* remediesOf(upstream, entry, canColor);
          const time = yield* timeOf(entry.at);
          const reading = readingOf(entry, time, probed._tag === "Granted" ? probed.reading.portCalls : undefined, remedies);
          yield* Effect.forEach(explainLines(reading, canColor), (text) => write("stdout", text), { discard: true });
        }),
      );
    }),
).pipe(Command.withDescription("Explain one decision the server still holds, in the dock's words."));
