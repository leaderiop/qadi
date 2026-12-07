/**
 * Why the dock shows what it shows: one ranked explanation, its words and its fix (DVISL-06).
 *
 * A blank panel is indistinguishable from a broken one (BEH-QD-218), so the empty log, the status
 * strip, the pill and later the CLI all read one closed `DockExplanation` computed here, and none
 * of them writes a word of its own. The words are model functions, each a total `Match` over the
 * union, so a new case is a compile error in all three until it has a title, a body and a fix
 * (ADR-QD-242).
 *
 * **Precedence is the model's, highest first:** `NoSource`, `Refused`, `Stopped`, `Reconnecting`,
 * `Connecting`, and then, only for a connected source that has delivered no record, `SinkAbsent`,
 * `ForeignLog` and `Silent`. `Showing` is the rest: records are present, or nothing is wrong yet.
 *
 * **What a text may hold.** Only the case's own fields: a status, an environment name, a count. A
 * stop's `reason` is a `Cause.pretty` trace for the host's own process, so it is carried for a
 * collapsed block and no text here reads it (T-122-07); a subject, a resource or a record field has no
 * way in.
 *
 * `ForeignLog` is the one case read from another process: a reading taken elsewhere whose port
 * calls are newer than the newest one it held when it was first handed over after the connection
 * opened, and joined no delivered record by `parentSpanId` (ADR-QD-234). Activity alone would call a
 * page that only hits its cache foreign, and matching log epochs needs a hello frame the stream does
 * not carry.
 *
 * The 30 s window is a `Clock`-driven fiber in the model's own scope (`makeSilenceWindow`), so the
 * model reads no timer of its own and the window is exact under `TestClock`.
 */
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import type { ConnectionView } from "./Connection.ts";
import type { DiagnosticsStatus } from "./DiagnosticsFeed.ts";
import type { WiringRead } from "./Diagnostics.ts";
import { makeExternalStore, type ReadableStore } from "./ExternalStore.ts";
import type { PortCallLog } from "./PortCalls.ts";
import type { DisconnectCause } from "./Source.ts";
import { makeSupersedingRun } from "./SupersedingRun.ts";
import type { TimelineEntry } from "./Timeline.ts";
import type { TimelineStatus } from "./TimelineFeed.ts";

/** The feed that stopped, with what its words need to say which stop it was. */
export type StoppedFeed = Data.TaggedEnum<{
  /** The timeline's read. */
  Timeline: {};
  /** The diagnostics poll, and whether the reading shown holds a sample. */
  Diagnostics: { readonly sampled: boolean };
}>;

export const StoppedFeed = Data.taggedEnum<StoppedFeed>();

/**
 * Why the dock shows what it shows, as a closed union a status strip, an empty log and a pill can
 * match on.
 *
 * The extra fields (`feed`, `kept`, `guards`) carry what the words need, so no view composes text.
 * `Stopped.reason` is for the collapsed block of a stop and never part of a text. A new case breaks
 * every match, so adding one is a reviewed edit to the island, the CLI and this file together.
 */
export type DockExplanation = Data.TaggedEnum<{
  /** No source was handed to the dock. */
  NoSource: {};
  /** The stream ended refused: terminal, and no retry is implied. */
  Refused: { readonly status: number };
  /** A feed stopped; what it delivered before it stopped is kept. */
  Stopped: { readonly feed: StoppedFeed; readonly reason: string };
  /** A connection that was open dropped and is retried; `kept` records are still held. */
  Reconnecting: { readonly cause: DisconnectCause; readonly kept: number };
  Connecting: {};
  /** Connected, and a wiring report says that process has no `DecisionSink`. */
  SinkAbsent: { readonly environment: string; readonly guards: number };
  /** Connected, nothing delivered, and another process is making decisions this stream never shows. */
  ForeignLog: { readonly environment: string; readonly calls: number };
  /** Connected, sink present, nothing delivered for `SILENCE_WINDOW_MILLIS`; `since` is the connection time. */
  Silent: { readonly since: number };
  /** Records are present, or nothing is wrong yet: no explanation is needed. */
  Showing: {};
}>;

export const DockExplanation = Data.taggedEnum<DockExplanation>();

/** What a card shows besides its fix: a title and a body. */
export interface ExplanationText {
  readonly title: string;
  readonly body: string;
}

/**
 * One process's reading, named: what the explanation reads of it and what it calls it.
 *
 * `wiring` states `NotHanded` when the reading carries none, which never reads as an absent sink.
 */
export interface ProcessReading {
  readonly environment: string;
  readonly wiring: WiringRead;
  readonly portCalls: PortCallLog | undefined;
  /**
   * The epoch of the log the reading's server serves, when it stated one (ADR-QD-245): a reading of
   * another epoch is another log, whose calls never count toward `ForeignLog`.
   */
  readonly epoch?: number | undefined;
}

/** What the page itself is called in a text: the dock draws in a browser. */
export const IN_PROCESS_ENVIRONMENT = "browser";

/** What a reading taken elsewhere is called: neither a wiring report nor a reading states its own name. */
export const ELSEWHERE_ENVIRONMENT = "server";

/**
 * The newest port call a reading taken elsewhere held when it was first handed over after the connection
 * opened, in that process's own clock.
 *
 * `NotTaken` until a reading has been handed over; `Taken` with no `newestAt` for a reading that held no
 * calls, which every later call is newer than. `epoch` is the epoch of the reading it was taken from,
 * absent when that reading stated none (ADR-QD-245).
 */
export type ForeignBaseline = Data.TaggedEnum<{
  NotTaken: {};
  Taken: { readonly newestAt: number | undefined; readonly epoch?: number | undefined };
}>;

export const ForeignBaseline = Data.taggedEnum<ForeignBaseline>();

/**
 * Everything `explanationOf` decides from, as plain values.
 *
 * `inProcess` is what this page sampled and `elsewhere` a reading taken in another process, if one
 * was supplied. `delivered` reads the `spanId`s of the records the log holds, which a port call joins
 * by `parentSpanId`; it is a thunk because only an empty log asks, so a busy one pays nothing.
 * `baseline` and `silentSince` come from `makeSilenceWindow`.
 */
export interface ExplanationInput {
  readonly connection: ConnectionView;
  readonly recordCount: number;
  readonly delivered: () => ReadonlySet<string>;
  readonly timelineStatus: TimelineStatus;
  readonly diagnosticsStatus: DiagnosticsStatus;
  readonly inProcess: ProcessReading;
  readonly elsewhere: ProcessReading | undefined;
  readonly guardCount: number;
  readonly baseline: ForeignBaseline;
  readonly silentSince: number | undefined;
}

/** The `spanId` of every decision the log holds, which is what a port call's `parentSpanId` joins. */
export const deliveredSpansOf = (entries: ReadonlyArray<TimelineEntry>): ReadonlySet<string> =>
  new Set(
    entries.flatMap((entry) =>
      entry._tag === "TimelineDecision" && entry.decision.spanId !== undefined ? [entry.decision.spanId] : [],
    ),
  );

/** How long a connected source with a sink and no record is quiet before it is called silent. */
export const SILENCE_WINDOW_MILLIS = 30_000;

const SILENCE_WINDOW_SECONDS = SILENCE_WINDOW_MILLIS / 1_000;

/** Whether the source can deliver now: a record log in this process, or a stream that is connected. */
export const isConnected: (connection: ConnectionView) => boolean = Match.type<ConnectionView>().pipe(
  Match.tagsExhaustive({
    NoSource: () => false,
    InProcess: () => true,
    Stream: ({ state }) => state._tag === "Connected",
  }),
);

/**
 * The reading whose sink the connection reads: this page's for a record log in this process, and the
 * one taken elsewhere for a stream, because a browser needs no sink of its own to show a server's
 * decisions.
 */
const sourceReading = (input: ExplanationInput): ProcessReading | undefined =>
  input.connection._tag === "InProcess" ? input.inProcess : input.elsewhere;

/** Whether a reading reports that its process has no `DecisionSink` wired. */
const sinkAbsent = (reading: ProcessReading): boolean =>
  reading.wiring._tag === "Read" &&
  reading.wiring.report.ports.some((row) => row.port === "DecisionSink" && !row.present);

/** The newest `at` among a reading's port calls, `undefined` when it holds none. */
export const newestCallAt = (log: PortCallLog | undefined): number | undefined =>
  log === undefined || log.calls.length === 0 ? undefined : log.calls.reduce((newest, call) => Math.max(newest, call.at), -Infinity);

/** Both readings stated an epoch and the two differ: with either absent the 122 rule holds. */
const differentEpoch = (held: number | undefined, given: number | undefined): boolean =>
  held !== undefined && given !== undefined && held !== given;

/**
 * The port calls another process made after the newest one its reading held when it was first handed
 * over, that no delivered record accounts for, and what that process is called; `undefined` when there
 * are none.
 *
 * A call counts when it started after the baseline and names a parent span no delivered record carries.
 * A call with no parent was not made by an evaluation, and one at or below the baseline was already in
 * the reading before it was handed over, so a decision the stream could not have delivered.
 *
 * Both sides of the comparison are the other process's own timestamps, so a skew between its clock and
 * this page's moves nothing. A call that shares the baseline's millisecond is read as already there.
 */
const foreignOf = (input: ExplanationInput): { readonly environment: string; readonly calls: number } | undefined => {
  const { baseline, elsewhere } = input;
  if (!ForeignBaseline.$is("Taken")(baseline) || elsewhere === undefined) return undefined;
  // Another epoch is another log, and its calls were never this stream's to deliver.
  if (differentEpoch(baseline.epoch, elsewhere.epoch)) return undefined;
  const delivered = input.delivered();
  const calls = (elsewhere.portCalls?.calls ?? []).filter(
    (call) =>
      (baseline.newestAt === undefined || call.at > baseline.newestAt) &&
      call.parentSpanId !== undefined &&
      !delivered.has(call.parentSpanId),
  ).length;
  return calls === 0 ? undefined : { environment: elsewhere.environment, calls };
};

/** The explanation a connected source with no record needs, if any; `Showing` when nothing is wrong yet. */
const emptyLogExplanation = (input: ExplanationInput): DockExplanation => {
  const reading = sourceReading(input);
  if (reading !== undefined && sinkAbsent(reading)) {
    return DockExplanation.SinkAbsent({ environment: reading.environment, guards: input.guardCount });
  }
  const foreign = foreignOf(input);
  if (foreign !== undefined) return DockExplanation.ForeignLog(foreign);
  return input.silentSince === undefined ? DockExplanation.Showing() : DockExplanation.Silent({ since: input.silentSince });
};

/** A feed's own stop, the timeline's before the diagnostics', or `undefined` when neither stopped. */
const stoppedOf = (input: ExplanationInput): DockExplanation | undefined => {
  if (input.timelineStatus._tag === "Stopped") {
    return DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason: input.timelineStatus.reason });
  }
  if (input.diagnosticsStatus._tag === "Stopped") {
    return DockExplanation.Stopped({
      feed: StoppedFeed.Diagnostics({ sampled: input.diagnosticsStatus.sampled }),
      reason: input.diagnosticsStatus.reason,
    });
  }
  return undefined;
};

/**
 * The one explanation for these inputs, in the precedence the module header states.
 *
 * Pure, so a test states every pair of cases as two inputs and a reading. The cases above `Showing`
 * that are about the connection hold whether or not records are present (a refused stream with rows
 * still says so), and the three about an empty log hold only with no record.
 */
export const explanationOf = (input: ExplanationInput): DockExplanation => {
  const connection = input.connection;
  if (connection._tag === "NoSource") return DockExplanation.NoSource();
  if (connection._tag === "Stream" && connection.state._tag === "Refused") {
    return DockExplanation.Refused({ status: connection.state.status });
  }
  const stopped = stoppedOf(input);
  if (stopped !== undefined) return stopped;
  if (connection._tag === "Stream" && connection.state._tag === "Disconnected") {
    return DockExplanation.Reconnecting({ cause: connection.state.cause, kept: input.recordCount });
  }
  if (connection._tag === "Stream" && connection.state._tag === "Connecting") return DockExplanation.Connecting();
  return input.recordCount > 0 ? DockExplanation.Showing() : emptyLogExplanation(input);
};

/** `1 record`, `0 records`, `12 records`. */
const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** What a disconnect said, in words a developer can act on; a status, a transport failure or a closed body. */
const causeText: (cause: DisconnectCause) => string = Match.type<DisconnectCause>().pipe(
  Match.tagsExhaustive({
    Status: ({ status }) => `the server answered ${status}`,
    Transport: () => "the request failed before the server answered",
    Ended: () => "the server closed the stream",
  }),
);

const refusedText = (status: number): ExplanationText =>
  status === 401
    ? {
        title: "The decision stream asked for a sign-in (401).",
        body: "The server answered 401, so it does not know who is asking. No records are sent, and the dock will not retry.",
      }
    : status === 403
      ? {
          title: "The decision stream refused this viewer (403).",
          body: "The dock reached the server, and the server answered 403. This session lacks the devtools permission, so no records are sent. This is not a transport failure, and the dock will not retry.",
        }
      : {
          title: `The decision stream was refused (${status}).`,
          body: `The server answered ${status} and sends no records to this viewer. The dock will not retry.`,
        };

const DIAGNOSTICS_BODY_SAMPLED =
  "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.";
const DIAGNOSTICS_BODY_UNSAMPLED =
  "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.";

const stoppedText: (feed: StoppedFeed) => ExplanationText = Match.type<StoppedFeed>().pipe(
  Match.tagsExhaustive({
    Timeline: () => ({
      title: "Timeline stopped.",
      body: "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.",
    }),
    Diagnostics: ({ sampled }) => ({
      title: "Diagnostics stopped.",
      body: sampled ? DIAGNOSTICS_BODY_SAMPLED : DIAGNOSTICS_BODY_UNSAMPLED,
    }),
  }),
);

const GUARDS_WIRED = "The guards on this page are registered, which shows the browser side is wired.";

/**
 * A case's title and body, `undefined` only for `Showing`, which has no card.
 *
 * Words from UI-SPEC's self-explaining states, one row per case. A text is built from the case's own
 * fields and nothing else (T-122-07).
 */
export const explanationText: (explanation: DockExplanation) => ExplanationText | undefined =
  Match.type<DockExplanation>().pipe(
    Match.tagsExhaustive({
      NoSource: () => ({
        title: "No decision source is connected.",
        body: "This dock was mounted without a source, so no decisions can arrive. Guards and policies on this page still work; they are just not logged here.",
      }),
      Refused: ({ status }) => refusedText(status),
      Stopped: ({ feed }) => stoppedText(feed),
      Reconnecting: ({ cause, kept }) => ({
        title: "Reconnecting to the decision stream.",
        body: `The connection dropped (${causeText(cause)}). The dock retries with a growing delay and keeps the ${plural(kept, "record")} it already has.`,
      }),
      Connecting: () => ({
        title: "Connecting to the decision stream.",
        body: "Waiting for the server to answer. Records appear here as they arrive.",
      }),
      SinkAbsent: ({ environment, guards }) => ({
        title: `The ${environment} has no DecisionSink.`,
        body: `The stream is connected, but that process's layer has no decision sink, so nothing is recorded there.${guards >= 1 ? ` ${GUARDS_WIRED}` : ""}`,
      }),
      ForeignLog: ({ environment, calls }) => ({
        title: `Decisions are being made in the ${environment}, but not in this log.`,
        body: `${plural(calls, "port call")} ran there since this stream connected, and none of their decisions reached it. This stream shows a different log from the one that process writes to. Two loaded copies of the library, each with its own log, is the usual cause.`,
      }),
      Silent: () => ({
        title: `Connected. Nothing received in ${SILENCE_WINDOW_SECONDS} s.`,
        body: "The stream and the sink are wired, and no decision has arrived. Either nothing has asked a question yet, or this page reads a different process's log than the one its API writes to.",
      }),
      Showing: () => undefined,
    }),
  );

/** What to do about a case, one line in lower case that ends in a full stop; `undefined` only for `Showing`. */
export const explanationFix: (explanation: DockExplanation) => string | undefined = Match.type<DockExplanation>().pipe(
  Match.tagsExhaustive({
    NoSource: () => "pass a source to mountDevtools, for example sourceFromStream for a server's stream.",
    Refused: ({ status }) =>
      status === 401
        ? "sign in, then reload the page."
        : status === 403
          ? "grant the devtools permission to this session, or sign in as someone who has it, then reload the page."
          : `check the stream's URL and the server's route for status ${status}, then reload the page.`,
    Stopped: ({ feed }) => (feed._tag === "Timeline" ? "press Restart timeline." : "press Restart diagnostics."),
    Reconnecting: () => "nothing to do. If this lasts, check that the server is reachable at the stream's URL.",
    Connecting: () => "if this lasts more than a few seconds, check the stream's URL.",
    SinkAbsent: () => "provide a DecisionSink in that process's application layer.",
    ForeignLog: () => "make both sides share one decision log per process, then reload the page.",
    Silent: () =>
      "load a page that renders a guard, or call the API once. If records still do not arrive, make both sides share one decision log per process.",
    Showing: () => undefined,
  }),
);

/** The first sentence of a text: up to and including its first full stop, or the whole text when it has none. */
export const firstSentence = (text: string): string => {
  const at = text.indexOf(". ");
  return at === -1 ? text : text.slice(0, at + 1);
};

/**
 * The one sentence the alert region announces for a terminal event, `undefined` for every other case.
 *
 * A refusal is its title, and a stop is its title and the first sentence of its body, byte for byte
 * what the stop notice's alert said before the island (owner approval row 12). The rest of the body
 * and the reason sit beside the alert, never in it. A total match, so a new case must say whether it
 * alerts.
 */
export const explanationAlert: (explanation: DockExplanation) => string | undefined = Match.type<DockExplanation>().pipe(
  Match.tagsExhaustive({
    NoSource: () => undefined,
    Refused: ({ status }) => refusedText(status).title,
    Stopped: ({ feed }) => {
      const { title, body } = stoppedText(feed);
      return `${title} ${firstSentence(body)}`;
    },
    Reconnecting: () => undefined,
    Connecting: () => undefined,
    SinkAbsent: () => undefined,
    ForeignLog: () => undefined,
    Silent: () => undefined,
    Showing: () => undefined,
  }),
);

/**
 * What the silence window knows: when the wait began and, once it has run out, the same time again, in
 * this page's clock, and the baseline the `ForeignLog` rule compares the other process's calls with,
 * which is in that process's clock and never compared with the first two.
 */
export interface SilenceState {
  readonly connectedAt: number | undefined;
  readonly silentSince: number | undefined;
  readonly baseline: ForeignBaseline;
}

const NOT_WAITING: SilenceState = { connectedAt: undefined, silentSince: undefined, baseline: ForeignBaseline.NotTaken() };

/** The window `explanationOf` reads, and the one call that says whether the model is waiting for a first record. */
export interface SilenceWindow {
  readonly state: ReadableStore<SilenceState>;
  /**
   * Says whether the source is connected with no record, which is what the window waits on.
   *
   * Entering the wait reads the clock and sleeps `SILENCE_WINDOW_MILLIS`; leaving it, for a record, a
   * state change or a clear, interrupts the sleep and forgets the time and the baseline. Saying what is
   * already said does nothing.
   */
  readonly expectRecord: (expecting: boolean) => void;
  /**
   * Hands over the newest call `at` of the reading taken elsewhere, `undefined` when it holds none, and
   * the epoch of the log that reading serves when it states one.
   *
   * The first hand-over of a wait fixes the baseline; later ones, and any outside a wait, change nothing,
   * except one whose epoch differs from the baseline's, which retakes it: the reading is of another log.
   */
  readonly handOver: (newestAt: number | undefined, epoch?: number | undefined) => void;
}

/**
 * Builds the window in the caller's scope; closing the scope interrupts the sleep.
 *
 * One fiber per wait, so a model that connects and reconnects forever holds one at a time.
 */
export const makeSilenceWindow = Effect.fn("qadi.devtools.makeSilenceWindow")(function* () {
  const state = makeExternalStore<SilenceState>(NOT_WAITING);
  const run = yield* makeSupersedingRun();
  let expecting = false;
  let connectedAt: number | undefined;
  let silentSince: number | undefined;
  let baseline: ForeignBaseline = ForeignBaseline.NotTaken();
  // A baseline taken before the fiber has read the clock waits in `baseline` and is published with the time.
  const publish = () => {
    if (connectedAt !== undefined) state.set({ connectedAt, silentSince, baseline });
  };

  const expectRecord = (next: boolean): void => {
    if (next === expecting || run.closed()) return;
    expecting = next;
    connectedAt = undefined;
    silentSince = undefined;
    baseline = ForeignBaseline.NotTaken();
    if (!next) {
      run.stop();
      state.set(NOT_WAITING);
      return;
    }
    run.fork(
      run.begin(),
      Effect.gen(function* () {
        const now = yield* Clock.currentTimeMillis;
        yield* Effect.sync(() => {
          connectedAt = now;
          publish();
        });
        yield* Effect.sleep(SILENCE_WINDOW_MILLIS);
        yield* Effect.sync(() => {
          silentSince = now;
          publish();
        });
      }),
    );
  };

  const handOver = (newestAt: number | undefined, epoch?: number | undefined): void => {
    if (!expecting) return;
    if (ForeignBaseline.$is("Taken")(baseline) && !differentEpoch(baseline.epoch, epoch)) return;
    baseline = ForeignBaseline.Taken(epoch === undefined ? { newestAt } : { newestAt, epoch });
    publish();
  };

  const window: SilenceWindow = { state: { subscribe: state.subscribe, getSnapshot: state.getSnapshot }, expectRecord, handOver };
  return window;
});
