import { encodeStoredRecordString, GapCount, NO_DROPS, storedRecordOrder } from "@qadi/core";
import type { DroppedRecords, StoredRecord } from "@qadi/core";
import {
  applyFilters,
  describeDrops,
  DEFAULT_TIMELINE_CAPACITY,
  emptyTimeline,
  entryKey,
  ingest,
  ingestAll,
  logLine,
  noFilters,
  SourceState,
  sourceFromStream,
} from "@qadi/devtools";
import type { DropLedger, Filters, Timeline, TimelineEntry, Verdict } from "@qadi/devtools";
import * as Arr from "effect/Array";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Stdio from "effect/Stdio";
import * as Stream from "effect/Stream";
import * as Argument from "effect/cli/Argument";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { MAX_BACKLOG } from "./Bounds.ts";
import { readCredentials } from "./Credentials.ts";
import { argvHeaders, headerFlag } from "./Flags.ts";
import { clockText, stateLineOf, tailLine, TailState } from "./TailLine.ts";
import { makeUpstream, parseUpstream, probeRead, refusalOf, routeUrl, UpstreamRefused } from "./Upstream.ts";

/** The `--verdict` values and the dock's verdict each filters to. An orphan row has no verdict word to ask for. */
const VERDICT_FLAGS: Record<"allow" | "deny" | "error", Verdict> = {
  allow: "Allow",
  deny: "Deny",
  error: "Error",
};

/**
 * One line on a standard stream. A failed write (a closed pipe) is a defect and not an outcome, whatever the run was
 * doing: none of the CLI's designed outcomes (`ExitCode`) says "the reader went away".
 */
const write = (stream: "stdout" | "stderr", text: string): Effect.Effect<void, never, Stdio.Stdio> =>
  Effect.flatMap(Stdio.Stdio, (stdio) => Stream.run(Stream.make(`${text}\n`), stdio[stream]())).pipe(
    Effect.catch(Effect.die),
  );

/** The record's time as `HH:MM:SS.mmm` in the current zone, which the bin provides as the local one. */
const timeOf = (at: number): Effect.Effect<string, never, DateTime.CurrentTimeZone> =>
  Option.match(DateTime.make(at), {
    onNone: () => Effect.succeed(clockText(undefined)),
    onSome: (instant) => Effect.map(DateTime.setZoneCurrent(instant), (zoned) => clockText(DateTime.toParts(zoned))),
  });

/**
 * The ledger of a source's own reading, as the dock's feed builds it from the same reading (`fromSource`, `ledgerOf`).
 *
 * The two client stages are exact zeroes: this reader prints every record as it arrives, with no frame to wait for
 * and no ring to lose a printed record from.
 */
const ledgerOf = (dropped: DroppedRecords): DropLedger => ({
  serverQueue: GapCount.Exact({ count: dropped.serverQueue }),
  disconnectGap: dropped.disconnectGap,
  clientRing: GapCount.Exact({ count: 0 }),
  backgrounded: GapCount.Exact({ count: 0 }),
});

/** The last `count` of a list. */
const lastOf = <A>(items: ReadonlyArray<A>, count: number): ReadonlyArray<A> => (count === 0 ? [] : items.slice(-count));

/**
 * `qadi tail <url>`: the server's recent decisions, then each new one, a line per record (DVCLI-01).
 *
 * The read is probed first, so a token that cannot read, a redirect, a missing route or an unreachable server ends the
 * run with its own exit code before a stream is opened. The stream is the dock's own source (`sourceFromStream`), the
 * rows are the dock's timeline and `logLine` cells, and the words are `cliText`'s and `describeDrops`', so a terminal and
 * the dock say one state one way. Stdout carries records only and stderr every state, so `qadi tail … > file` captures
 * records alone. `--json` writes each record as the sink codec's JSON envelope, with no colour and no cap.
 */
export const tailCommand = Command.make(
  "tail",
  {
    url: Argument.String("url"),
    header: headerFlag,
    backlog: Flag.Int("backlog").pipe(
      Flag.withDescription("How many of the server's held records to print before following new ones."),
      Flag.withDefault(20),
      Flag.filter(
        (count) => count >= 0 && count <= MAX_BACKLOG,
        (count) => `--backlog ${count}: must be from 0 to ${MAX_BACKLOG}`,
      ),
    ),
    verdict: Flag.Literals("verdict", ["allow", "deny", "error"] as const).pipe(
      Flag.withDescription("Print only records with this verdict."),
      Flag.optional,
    ),
    environment: Flag.String("environment").pipe(
      Flag.withDescription("Print only records from this environment."),
      Flag.optional,
    ),
    text: Flag.String("text").pipe(
      Flag.withDescription("Print only records whose subject, action, resource or ids hold this text."),
      Flag.optional,
    ),
    json: Flag.Boolean("json").pipe(
      Flag.withDescription("Print each record as one line of JSON, with no colour and no cap."),
      Flag.withDefault(false),
    ),
  },
  (config) =>
    Effect.gen(function* () {
      const canColor = (yield* TerminalCapabilities.TerminalCapabilities).canColor;
      const state = (next: TailState) => write("stderr", stateLineOf(next, canColor));
      const filters: Filters = {
        ...noFilters,
        text: Option.getOrElse(config.text, () => ""),
        environment: Option.getOrUndefined(config.environment),
        verdict: Option.map(config.verdict, (flag) => VERDICT_FLAGS[flag]).pipe(Option.getOrUndefined),
      };
      const run = Effect.scoped(
        Effect.gen(function* () {
          const headers = [...(yield* readCredentials), ...(yield* argvHeaders(config.header))];
          const url = yield* parseUpstream(config.url, headers);
          const upstream = makeUpstream(url, headers);
          yield* state(TailState.Connecting({ label: url.label }));
          const probed = yield* probeRead(upstream);
          const refusal = refusalOf(probed, url.label);
          if (refusal !== undefined) return yield* refusal;
          if (probed._tag === "Granted") {
            const environment = probed.reading.log?.environment;
            yield* state(TailState.ReadGranted({ environment: environment ?? "" }));
          }

          // The source tells this loop when it will retry and from which record: its own backoff and its own resume
          // position, which no state of a connection carries. The line is queued and written by the one fiber below.
          const notes = yield* Queue.unbounded<TailState>();
          const source = sourceFromStream({
            url: routeUrl(url, "decisions"),
            httpClient: upstream.clientLayer,
            headers: upstream.headers,
            onRetry: ({ delay, lastEventId }) => {
              Queue.offerUnsafe(notes, TailState.Disconnected({ delay, lastEventId }));
            },
          });
          const read = yield* source.read;

          // The dock's timeline folds each record as it arrives and the line goes out once for each entry it makes: a
          // later outcome merging into a printed decision is the same row, as in the dock.
          // Kept as deep as the backlog asked for, so `--backlog 1000` can print a thousand.
          const capacity = Math.max(DEFAULT_TIMELINE_CAPACITY, config.backlog);
          let timeline: Timeline = emptyTimeline({ capacity });
          let seen: ReadonlySet<string> = new Set();
          const fold = (records: ReadonlyArray<StoredRecord>): ReadonlyArray<TimelineEntry> => {
            timeline = ingestAll(timeline, records);
            const keys = timeline.entries.map(entryKey);
            const fresh = timeline.entries.filter((_, index) => !seen.has(keys[index] ?? ""));
            seen = new Set(keys);
            return fresh;
          };
          const rowOf = (record: StoredRecord): ReadonlyArray<TimelineEntry> => ingest(emptyTimeline(), record).entries;
          const printEntry = (entry: TimelineEntry) =>
            Effect.flatMap(timeOf(entry.at), (time) => write("stdout", tailLine(logLine(entry), time, canColor)));
          // A JSON line is the record itself, so a filter judges the one-row timeline the record makes alone.
          const printRecord = (record: StoredRecord) =>
            Result.match(encodeStoredRecordString(record), {
              onFailure: Effect.die,
              onSuccess: (text) => write("stdout", text),
            });
          const passes = (record: StoredRecord): boolean => applyFilters(rowOf(record), filters).length > 0;
          // A record that reaches the reader twice (a backlog the server sends again) prints once. The memory is bounded
          // by the timeline's own capacity: the oldest key goes first.
          const remembered = new Set<string>();
          const isNew = (stored: StoredRecord): boolean => {
            const { record, environment } = stored;
            const key = `${record._tag}|${environment}|${record.evaluationId}|${record.at}`;
            if (remembered.has(key)) return false;
            remembered.add(key);
            if (remembered.size > capacity) {
              for (const oldest of remembered) {
                remembered.delete(oldest);
                break;
              }
            }
            return true;
          };

          if (read.backlog !== undefined) {
            const requested = config.backlog;
            const shown = config.json
              ? yield* Effect.forEach(lastOf(Arr.sort(read.backlog, storedRecordOrder).filter(isNew).filter(passes), requested), (record) =>
                  Effect.as(printRecord(record), 1),
                ).pipe(Effect.map((printed) => printed.length))
              : yield* Effect.forEach(lastOf(applyFilters(fold(read.backlog), filters), requested), (entry) =>
                  Effect.as(printEntry(entry), 1),
                ).pipe(Effect.map((printed) => printed.length));
            if (requested > 0) yield* state(TailState.Backlog({ shown, requested }));
          }
          yield* state(TailState.Live({ label: url.label }));

          // One fiber writes what the connection says between records: the retry the source announced, and the
          // reconnection that follows it.
          yield* Effect.forkScoped(Stream.runForEach(Stream.fromQueue(notes), state));
          yield* Effect.forkScoped(
            Effect.gen(function* () {
              let retrying = false;
              yield* Stream.mergeAll((read.connections ?? []).map((connection) => connection.changes), {
                concurrency: "unbounded",
              }).pipe(
                Stream.runForEach((next) =>
                  Effect.suspend(() => {
                    if (SourceState.$is("Disconnected")(next)) retrying = true;
                    if (!SourceState.$is("Connected")(next) || !retrying) return Effect.void;
                    retrying = false;
                    return Queue.offer(notes, TailState.Reconnected({ label: url.label }));
                  }),
                ),
              );
            }),
          );

          let told = describeDrops(ledgerOf(NO_DROPS));
          const reportDrops =
            read.dropped === undefined
              ? Effect.void
              : Effect.flatMap(read.dropped, (dropped) => {
                  const ledger = ledgerOf(dropped);
                  const text = describeDrops(ledger);
                  if (text === told) return Effect.void;
                  told = text;
                  return state(TailState.Drops({ ledger }));
                });
          yield* reportDrops;
          yield* Stream.runForEach(read.live, (record) =>
            Effect.andThen(
              config.json
                ? isNew(record) && passes(record)
                  ? printRecord(record)
                  : Effect.void
                : Effect.forEach(applyFilters(fold([record]), filters), printEntry, { discard: true }),
              reportDrops,
            ),
          );

          // The live stream ends only when the source's own connection was refused: ask the server again and it said no.
          const states = yield* Effect.forEach(read.connections ?? [], (connection) => connection.current);
          const refused = Arr.findFirst(states, SourceState.$is("Refused"));
          if (Option.isSome(refused)) return yield* new UpstreamRefused({ status: refused.value.status });
        }),
      );
      return yield* run.pipe(Effect.onInterrupt(() => state(TailState.Stopped())));
    }),
).pipe(Command.withDescription("Print the server's recent decisions, then follow new ones."));
