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
  encodeStoredRecordString,
  hasPermission,
  makeSubjectId,
  permission,
} from "@qadi/core";
import type { AllowingTrace, DenyingTrace } from "@qadi/core";
import * as Sse from "effect/encoding/Sse";
import * as Result from "effect/Result";

/** What the cookie asks for: whose rows, how many decisions, and the seed that draws them. */
export interface BacklogFixture {
  readonly ns: string;
  readonly backlog: number;
  readonly seed: number;
}

/** The cookie's name; its value is the closed grammar {@link parseFixture} reads. */
export const FIXTURE_COOKIE = "qadi-fixture";

/** The most decisions one page may ask for: the bound the page's log capacity (10,000) keeps whole. */
export const MAX_BACKLOG = 10_000;

const GRAMMAR = /^ns:([a-z0-9-]{1,32})\|backlog:(\d{1,5})\|seed:(-?\d{1,10})$/;

/** The cookie's value for a fixture: what a spec sets and what {@link parseFixture} reads back. */
export const fixtureValue = (fixture: BacklogFixture): string =>
  `ns:${fixture.ns}|backlog:${String(fixture.backlog)}|seed:${String(fixture.seed)}`;

/** The fixture a `Cookie` header asks for, or `undefined` when it names none or a value outside the grammar. */
export const parseFixture = (cookieHeader: string | undefined): BacklogFixture | undefined => {
  const value = (cookieHeader ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${FIXTURE_COOKIE}=`))
    ?.slice(FIXTURE_COOKIE.length + 1);
  const match = value === undefined ? null : GRAMMAR.exec(value);
  if (match === null) return undefined;
  const [, ns, backlogText, seedText] = match;
  const backlog = Number(backlogText);
  const seed = Number(seedText);
  if (ns === undefined || backlog > MAX_BACKLOG || !Number.isSafeInteger(seed)) return undefined;
  return { ns, backlog, seed };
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
 * When decision `i` was made: 50 ms apart from 45, so no backlog record shares a time with the page's own records
 * (1,000 to 1,039 and 2,000, 2,001) and the log's order never depends on which source arrived first.
 */
const atOf = (i: number): number => 50 * i + 45;

/**
 * The backlog's records in the order the stream sends them: decision `i` for every `i` below `backlog`, each fiftieth
 * followed by its obligation record.
 */
export const backlogRecords = (fixture: BacklogFixture): ReadonlyArray<StoredRecord> => {
  const random = seeded(fixture.seed);
  const out: Array<StoredRecord> = [];
  let drawn = { subject: "", allowed: true };
  for (let i = 0; i < fixture.backlog; i += 1) {
    // A copy is the same evaluation seen by the client: the same subject and verdict, so it draws nothing.
    if (!isCopy(i)) drawn = { subject: `u-${fixture.ns}-${String(Math.floor(random() * 8))}`, allowed: random() < 0.7 };
    const evaluationId = evaluationIdOf(fixture.ns, isCopy(i) ? i - 1 : i);
    const environment = isCopy(i) ? "Client" : "Server";
    const subjectId = makeSubjectId(drawn.subject);
    const decision = drawn.allowed
      ? new Allow({ evaluationId, subjectId, durationMillis: 1, trace: allowTrace })
      : new Deny({ evaluationId, subjectId, durationMillis: 1, trace: denyTrace });
    out.push(
      new StoredRecord({
        environment,
        record: new DecisionRecord({
          evaluationId,
          at: atOf(i),
          subjectId,
          policy,
          action: "read",
          resource: { id: `doc-${String(i)}` },
          outcome: new Decided({ decision }),
        }),
      }),
    );
    if (i % 50 === 0) {
      out.push(
        new StoredRecord({
          environment,
          record: new ObligationRecord({ evaluationId, at: atOf(i) + 1, outcome: "Discharged", obligationIds: ["audit"] }),
        }),
      );
    }
  }
  return out;
};

/** The epoch of the fixture's log cursors; a record frame's id is `<epoch>.<seq>`, as `formatLogCursor` writes it. */
const EPOCH = 1;

/**
 * The stream's text for these records: one `backlog` frame each, with its cursor as its id, then the one `synced` frame
 * whose count is the backlog frames sent, as `encodeDecisionStream` counts them. A record the codec refuses is dropped,
 * as the real route drops it.
 */
export const backlogFrames = (records: ReadonlyArray<StoredRecord>): string => {
  const data = records.flatMap((record) => {
    const encoded = encodeStoredRecordString(record);
    return Result.isSuccess(encoded) ? [encoded.success] : [];
  });
  const frames = data.map((text, seq) =>
    Sse.encoder.write({ _tag: "Event", event: "backlog", id: `${String(EPOCH)}.${String(seq + 1)}`, data: text }),
  );
  const synced = Sse.encoder.write({
    _tag: "Event",
    event: "synced",
    id: undefined,
    data: JSON.stringify({ backlog: data.length }),
  });
  return frames.join("") + synced;
};
