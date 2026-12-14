/**
 * The decision backlog a test page is served over the real stream, chosen by one cookie.
 *
 * A spec sets `qadi-fixture=ns:<ns>|backlog:<n>|seed:<s>`, and the preview's `/api/__decisions` route serves `n`
 * deterministic decision records, each obligation record that folds into one of them, then `synced`, and holds the
 * stream open, as a `devtoolsServer` stream does. Each frame is written the way `@qadi/http`'s route writes one: the data
 * is `@qadi/core`'s `encodeStoredRecordString`, the text is `effect/encoding/Sse`'s encoder, the id a log cursor. So a
 * journey on a large feed exercises the dock's stream decode and its per-frame batching, which a backlog built in the page
 * would not.
 *
 * Record `i` of a namespace and seed is the same record on every run (the shape of `@qadi/devtools`' backlog benchmark):
 * a seeded mulberry32 draws each evaluation's subject and verdict, `at` grows with `i`, one record in ten is the client's
 * copy of the evaluation before it, and every fiftieth decision has an obligation record on its own evaluation and
 * environment, which folds into its row and adds none. Ids carry the namespace, so a spec names its own rows.
 *
 * Every tenth decision (not a copy) carries a deterministic trace id and span id, as a record evaluated under a real tracer
 * does. Decision {@link INSPECTED_DENIAL} and its client copy are a denial under a two-leaf `allOf` whose second leaf was never
 * asked, so its Why not lists a branch the trace leaves unmeasured; decision 40 re-asks decision 30's question and is answered
 * the other way ({@link REASKED}), so the two can be compared. And the diagnostics route answers, under the same cookie,
 * a reading whose port-call log holds the calls of decision 0's evaluation ({@link diagnosticsReading}).
 *
 * An optional `mode:` field chooses a state the dock must explain instead of a backlog ({@link FixtureMode}): the stream
 * refused, or connected with no record and the diagnostics reading that makes the empty log silent, sink-absent or another
 * process's. Each answer is built from the stream's and `DiagnosticsWire`'s public shapes, so the dock's own `explanationOf`
 * reads it; without the field every answer is as before.
 *
 * The benchmark's own cookie, `qadi-bench=backlog:<n>|rate:<r>|seconds:<s>|seed:<k>` ({@link parseBench}), asks for a feed
 * instead: the same records under the namespace `bench`, `n` of them as the backlog, then live `message` frames at `r` records
 * per second for `s` seconds ({@link streamBench}), as a `devtoolsServer` stream sends what arrives after `synced`, from the
 * moment the harness asks for the live phase.
 *
 * Example code under Node, read by `vite.config.ts` and by the specs; never packed. Not a library decode site: the cookie
 * only chooses which of these records are served, and a value outside the grammar is the route's ordinary answer.
 */
import {
  Allow,
  Decided,
  DecisionRecord,
  Deny,
  ObligationRecord,
  StoredRecord,
  allOf,
  encodeStoredRecordString,
  hasPermission,
  hasRole,
  makeSubjectId,
  permission,
} from "@qadi/core";
import type { AllowingTrace, DenyingTrace } from "@qadi/core";
import type { DiagnosticsWire } from "@qadi/devtools";
import * as Sse from "effect/encoding/Sse";
import * as Result from "effect/Result";

/**
 * The states a fixture's `mode:` asks the routes to put the dock in, a closed set: `refused`, the decisions route answering 403
 * with no body; `silent`, the stream connected with no record and a reading with nothing in it; `sink-absent`, the same stream
 * and a reading whose wiring has no `DecisionSink`; `foreign`, the same stream and a reading whose newest port call is always
 * newer than the last one, under a span no record carries.
 */
export const FIXTURE_MODES = ["silent", "refused", "sink-absent", "foreign"] as const;
export type FixtureMode = (typeof FIXTURE_MODES)[number];

/** What the cookie asks for: whose rows, how many decisions, the seed that draws them, and a state to explain instead. */
export interface BacklogFixture {
  readonly ns: string;
  readonly backlog: number;
  readonly seed: number;
  readonly mode?: FixtureMode | undefined;
}

/** The cookie's name; its value is the closed grammar {@link parseFixture} reads. */
export const FIXTURE_COOKIE = "qadi-fixture";

/** The most decisions one page may ask for: the bound the page's log capacity (10,000) keeps whole. */
export const MAX_BACKLOG = 10_000;

const GRAMMAR = /^ns:([a-z0-9-]{1,32})\|backlog:(\d{1,5})\|seed:(-?\d{1,10})(?:\|mode:([a-z-]{1,16}))?$/;

const isMode = (value: string): value is FixtureMode => FIXTURE_MODES.some((mode) => mode === value);

/** The cookie's value for a fixture: what a spec sets and what {@link parseFixture} reads back. */
export const fixtureValue = (fixture: BacklogFixture): string =>
  `ns:${fixture.ns}|backlog:${String(fixture.backlog)}|seed:${String(fixture.seed)}${fixture.mode === undefined ? "" : `|mode:${fixture.mode}`}`;

/** The value of the cookie `name` in a `Cookie` header, or `undefined` when the header has none. */
const cookieValue = (cookieHeader: string | undefined, name: string): string | undefined =>
  (cookieHeader ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/** The fixture a `Cookie` header asks for, or `undefined` when it names none or a value outside the grammar (a mode outside the set included). */
export const parseFixture = (cookieHeader: string | undefined): BacklogFixture | undefined => {
  const value = cookieValue(cookieHeader, FIXTURE_COOKIE);
  const match = value === undefined ? null : GRAMMAR.exec(value);
  if (match === null) return undefined;
  const [, ns, backlogText, seedText, mode] = match;
  const backlog = Number(backlogText);
  const seed = Number(seedText);
  if (ns === undefined || backlog > MAX_BACKLOG || !Number.isSafeInteger(seed)) return undefined;
  if (mode === undefined) return { ns, backlog, seed };
  return isMode(mode) ? { ns, backlog, seed, mode } : undefined;
};

/** Evaluation `i` of a namespace's backlog, its number zero-padded to four digits. */
export const evaluationIdOf = (ns: string, i: number): string => `ev-${ns}-${String(i).padStart(4, "0")}`;

/** A seeded generator (mulberry32), as the backlog benchmark seeds it, so every run draws the same records. */
const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

const read = permission("doc", "read");
const policy = hasPermission(read);
const allowTrace: AllowingTrace = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] };
const denyTrace: DenyingTrace = {
  policyTag: "HasPermission",
  allowed: false,
  reason: "the subject does not hold doc:read",
  children: [],
  obligations: [],
};

/** One decision in ten is the client's copy of the evaluation before it. */
const isCopy = (i: number): boolean => i % 10 === 1;

/**
 * The decision whose redaction took out its resource id, so its Log row draws the erased mark: the oldest, which J-AT reads in
 * Chromium's accessibility tree for its id cell and its resource cell's description.
 */
const ERASED = 0;

/** One decision in ten, never a copy, carries a trace id and a span id. */
const isTraced = (i: number): boolean => i % 10 === 0;

/** Decision `i`'s trace id: 32 hex digits, the same on every run. */
export const traceIdOf = (i: number): string => `7ace${String(i).padStart(28, "0")}`;

/** Decision `i`'s span id: 16 hex digits, the same on every run. */
const spanIdOf = (i: number): string => `5ba7${String(i).padStart(12, "0")}`;

/**
 * The decision whose Why not offers to evaluate its branches: a denial under `allOf([doc:read, role editor])` whose trace
 * stops at the first leaf, so the second was never asked. It is traced and carries no obligation record. Its trace is the one
 * the evaluator writes for a subject holding nothing, reason for reason, so the Simulator's replay of it reproduces it and
 * evaluating its branches is calibrated.
 */
export const INSPECTED_DENIAL = 20;

/**
 * One question asked twice in the same environment with the opposite answer: decision `again` re-asks decision `first`'s
 * question (its subject and resource) and is answered the other way, so marking `first` as point A and comparing at `again`
 * lists one changed question. Both are traced; their client copies follow them.
 */
export const REASKED = { first: 30, again: 40 } as const;

const inspectedPolicy = allOf([policy, hasRole("editor")]);
const LACKS_READ = "subject lacks permission 'doc:read'";
const inspectedTrace: DenyingTrace = {
  policyTag: "AllOf",
  allowed: false,
  reason: LACKS_READ,
  children: [{ policyTag: "HasPermission", allowed: false, reason: LACKS_READ, children: [], obligations: [] }],
  obligations: [],
};

/**
 * When decision `i` was made: 50 ms apart from 45, so no backlog record shares a time with the page's own records
 * (1,000 to 1,039 and 2,000, 2,001) and the log's order never depends on which source arrived first.
 */
const atOf = (i: number): number => 50 * i + 45;

/**
 * The backlog's records in the order the stream sends them: decision `i` for every `i` below `backlog`, each fiftieth
 * followed by its obligation record.
 */
export const backlogRecords = (fixture: BacklogFixture): ReadonlyArray<StoredRecord> => recordGroups(fixture).flat();

/** The backlog's records grouped by decision: decision `i`, then its obligation record when it has one. */
const recordGroups = (fixture: BacklogFixture): ReadonlyArray<ReadonlyArray<StoredRecord>> => {
  const random = seeded(fixture.seed);
  const out: Array<Array<StoredRecord>> = [];
  let drawn = { subject: "", allowed: true };
  let first = drawn;
  for (let i = 0; i < fixture.backlog; i += 1) {
    // A copy is the same evaluation seen by the client: the same subject and verdict, so it draws nothing.
    if (!isCopy(i)) drawn = { subject: `u-${fixture.ns}-${String(Math.floor(random() * 8))}`, allowed: random() < 0.7 };
    // The re-asked question: the first asking's subject, answered the other way (the draws above still run, so the rest stay).
    if (i === REASKED.first) first = drawn;
    if (i === REASKED.again) drawn = { subject: first.subject, allowed: !first.allowed };
    const evaluation = isCopy(i) ? i - 1 : i;
    const inspected = evaluation === INSPECTED_DENIAL;
    const evaluationId = evaluationIdOf(fixture.ns, evaluation);
    const environment = isCopy(i) ? "Client" : "Server";
    const subjectId = makeSubjectId(drawn.subject);
    const decision =
      drawn.allowed && !inspected
        ? new Allow({ evaluationId, subjectId, durationMillis: 1, trace: allowTrace })
        : new Deny({ evaluationId, subjectId, durationMillis: 1, trace: inspected ? inspectedTrace : denyTrace });
    const group = [
      new StoredRecord({
        environment,
        record: new DecisionRecord({
          evaluationId,
          at: atOf(i),
          subjectId,
          policy: inspected ? inspectedPolicy : policy,
          action: "read",
          resource: { id: `doc-${String(evaluation === REASKED.again ? REASKED.first : i)}` },
          outcome: new Decided({ decision }),
          ...(isTraced(i) ? { traceId: traceIdOf(i), spanId: spanIdOf(i) } : {}),
          ...(i === ERASED ? { erased: { resourceId: 1 } } : {}),
        }),
      }),
    ];
    if (i % 50 === 0) {
      group.push(
        new StoredRecord({
          environment,
          record: new ObligationRecord({ evaluationId, at: atOf(i) + 1, outcome: "Discharged", obligationIds: ["audit"] }),
        }),
      );
    }
    out.push(group);
  }
  return out;
};

/** The epoch of the fixture's log cursors; a record frame's id is `<epoch>.<seq>`, as `formatLogCursor` writes it. */
const EPOCH = 1;

/** Each record's wire text, `@qadi/http`'s encoding; a record the codec refuses is dropped, as the real route drops it. */
const encodedData = (records: ReadonlyArray<StoredRecord>): ReadonlyArray<string> =>
  records.flatMap((record) => {
    const encoded = encodeStoredRecordString(record);
    return Result.isSuccess(encoded) ? [encoded.success] : [];
  });

/** One record frame: its event, its cursor `<epoch>.<seq>` as its id, its wire text as its data. */
const recordFrame = (event: "backlog" | "message", seq: number, text: string): string =>
  Sse.encoder.write({ _tag: "Event", event, id: `${String(EPOCH)}.${String(seq)}`, data: text });

/**
 * The stream's text for these records: one `backlog` frame each, with its cursor as its id, then the one `synced` frame
 * whose count is the backlog frames sent, as `encodeDecisionStream` counts them. A record the codec refuses is dropped,
 * as the real route drops it.
 */
export const backlogFrames = (records: ReadonlyArray<StoredRecord>): string => framesOf(encodedData(records));

/** The backlog frames and the one `synced` frame for records already encoded. */
const framesOf = (data: ReadonlyArray<string>): string => {
  const frames = data.map((text, seq) => recordFrame("backlog", seq + 1, text));
  const synced = Sse.encoder.write({
    _tag: "Event",
    event: "synced",
    id: undefined,
    data: JSON.stringify({ backlog: data.length }),
  });
  return frames.join("") + synced;
};

/** How many port calls decision 0's evaluation made: enough messages that the sequence view scrolls. */
const PORT_CALLS = 12;

/**
 * The diagnostics reading the route answers a page whose fixture holds a backlog: no wiring, no activity, and a port-call log
 * whose one evaluation is decision 0's, with {@link PORT_CALLS} attribute reads under its span. A page with no backlog reads
 * the smallest reading, as without the cookie.
 */
export const diagnosticsReading = (fixture: BacklogFixture): DiagnosticsWire => {
  const base: DiagnosticsWire = { wiring: { _tag: "NotHanded" }, activity: [] };
  if (fixture.backlog === 0) return base;
  const at = atOf(0);
  return {
    ...base,
    portCalls: {
      calls: Array.from({ length: PORT_CALLS }, (_, call) => ({
        _tag: "AttributeResolver" as const,
        span: "qadi.attribute",
        at: at + call * 0.25,
        durationMillis: 0.2,
        outcome: { _tag: "Answered" as const },
        traceId: traceIdOf(0),
        spanId: `ca11${String(call).padStart(12, "0")}`,
        parentSpanId: spanIdOf(0),
        fields: { attribute: `attribute-${String(call)}`, resolved: true },
      })),
      evaluations: [{ spanId: spanIdOf(0), at, durationMillis: 1, outcome: { _tag: "Answered" } }],
      dropped: 0,
      capacity: 100,
    },
  };
};

/**
 * The log a mode's reading says it serves: the server's environment, as the backlog's records name it, and the fixture's
 * cursor epoch, written both or neither as `DiagnosticsWire` asks. A spec reads the card's environment from here.
 */
export const MODE_LOG = { environment: "Server", epoch: EPOCH } as const;

/** A span no record of any backlog carries, which the foreign calls name as their parent. */
const FOREIGN_PARENT = "f0e1600000000000";

/**
 * The diagnostics reading a mode's route answers, at `now` (the server's clock, in milliseconds): what `explanationOf` reads as
 * the empty log's case. `sink-absent` reports a wiring with every port but no `DecisionSink`, worded as `wiringReport` words it;
 * `foreign` reports one attribute read at `now` under {@link FOREIGN_PARENT}, so each poll's call is newer than the one before
 * and the first reading after the stream connects is the baseline the next ones are newer than. `silent` and `refused` answer
 * the smallest reading under the same log.
 */
export const modeReading = (mode: FixtureMode, now: number): DiagnosticsWire => {
  const base: DiagnosticsWire = { wiring: { _tag: "NotHanded" }, activity: [], ...MODE_LOG };
  if (mode === "sink-absent") {
    return {
      ...base,
      wiring: {
        _tag: "Read",
        report: {
          ports: [
            { port: "EvaluationId", required: true, present: true, consequence: "identifiers correlate a decision with its trace; nothing else depends on them" },
            {
              port: "DecisionSink",
              required: false,
              present: false,
              consequence: "decisions are made and not observed, so this panel has no log to read",
            },
          ],
          cache: { present: false },
        },
      },
    };
  }
  if (mode === "foreign") {
    return {
      ...base,
      activity: [{ port: "AttributeResolver", calls: 1, retries: 0, timeouts: 0, translationCalls: 0 }],
      portCalls: {
        calls: [
          {
            _tag: "AttributeResolver",
            span: "qadi.attribute",
            at: now,
            durationMillis: 0.2,
            outcome: { _tag: "Answered" },
            traceId: traceIdOf(0),
            spanId: `f0ca${String(now).padStart(12, "0").slice(-12)}`,
            parentSpanId: FOREIGN_PARENT,
            fields: { attribute: "clearance", resolved: true },
          },
        ],
        dropped: 0,
        capacity: 100,
      },
    };
  }
  return base;
};

/** The benchmark's cookie (`bench/feed.measure.ts`); its value is the closed grammar {@link parseBench} reads. */
export const BENCH_COOKIE = "qadi-bench";

/** The namespace of the benchmark's records. */
const BENCH_NS = "bench";

/** What the benchmark's cookie asks for: a backlog, then live records at `rate` per second for `seconds`, drawn with `seed`. */
export interface BenchFeed {
  readonly backlog: number;
  readonly rate: number;
  readonly seconds: number;
  readonly seed: number;
}

/**
 * The most live records per second and the longest live phase one page may ask for. 99 s, the most the grammar's two digits say,
 * so F6's live phase outlasts its window's second reading at 90 s (ADR-QD-252).
 */
const MAX_RATE = 1_000;
const MAX_SECONDS = 99;

const BENCH_GRAMMAR = /^backlog:(\d{1,5})\|rate:(\d{1,4})\|seconds:(\d{1,2})\|seed:(-?\d{1,10})$/;

/** The cookie's value for a feed: what the harness sets and what {@link parseBench} reads back. */
export const benchValue = (feed: BenchFeed): string =>
  `backlog:${String(feed.backlog)}|rate:${String(feed.rate)}|seconds:${String(feed.seconds)}|seed:${String(feed.seed)}`;

/**
 * The feed a `Cookie` header asks for, or `undefined` when it names none or a value outside the grammar: `backlog` 0 to 10,000,
 * `rate` 1 to 1,000, `seconds` 1 to 99, `seed` an integer.
 */
export const parseBench = (cookieHeader: string | undefined): BenchFeed | undefined => {
  const value = cookieValue(cookieHeader, BENCH_COOKIE);
  const match = value === undefined ? null : BENCH_GRAMMAR.exec(value);
  if (match === null) return undefined;
  const [backlog, rate, seconds, seed] = match.slice(1).map(Number);
  if (backlog === undefined || rate === undefined || seconds === undefined || seed === undefined) return undefined;
  const inRange = backlog <= MAX_BACKLOG && rate >= 1 && rate <= MAX_RATE && seconds >= 1 && seconds <= MAX_SECONDS;
  return inRange && Number.isSafeInteger(seed) ? { backlog, rate, seconds, seed } : undefined;
};

/** How often the live writer wakes: every record at 50 records/s and under, a batch of what is owed above it. */
const LIVE_TICK_MS = 20;

/** A feed being streamed: `start` begins its live phase (once; a second call does nothing), `stop` ends it. */
export interface BenchStream {
  readonly start: () => void;
  readonly stop: () => void;
}

/**
 * Streams a feed through `write`: the `backlog` records as backlog frames and `synced` at once, then, from `start`, live
 * `message` frames, decision `backlog + k` (with its obligation record, when it has one) at `k / rate` seconds, for `seconds`;
 * the stream is held open after. Record `i` is the same on every run: the whole feed is one backlog's records, drawn with the
 * feed's seed, split at decision `backlog`. The live phase waits for `start` so that it runs while the harness measures, not
 * while a throttled page is still drawing its backlog; `stop`, which the route calls when the response closes, clears the timer.
 */
export const streamBench = (feed: BenchFeed, write: (text: string) => void): BenchStream => {
  const groups = recordGroups({ ns: BENCH_NS, backlog: feed.backlog + feed.rate * feed.seconds, seed: feed.seed });
  const backlog = encodedData(groups.slice(0, feed.backlog).flat());
  write(framesOf(backlog));
  const live = groups.slice(feed.backlog);
  let seq = backlog.length;
  let sent = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = (): void => clearInterval(timer);
  return {
    start: () => {
      if (timer !== undefined) return;
      const started = performance.now();
      const tick = (): void => {
        const owed = Math.min(live.length, Math.floor(((performance.now() - started) / 1_000) * feed.rate) + 1);
        const frames: Array<string> = [];
        for (; sent < owed; sent += 1) {
          for (const text of encodedData(live[sent] ?? [])) {
            seq += 1;
            frames.push(recordFrame("message", seq, text));
          }
        }
        if (frames.length > 0) write(frames.join(""));
        if (sent >= live.length) stop();
      };
      timer = setInterval(tick, Math.min(LIVE_TICK_MS, 1_000 / feed.rate));
      tick();
    },
    stop,
  };
};
