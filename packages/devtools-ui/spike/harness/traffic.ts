/**
 * The spike's one source of records: deterministic, so both candidates see identical input.
 *
 * The backlog is the source's `backlog` (the feed folds it with the model's bulk insert), and the
 * live stream emits, once per animation frame, as many records as the chosen rate owes since the
 * last frame. The rate is read per frame, so a run changes it without remounting; a rate of zero
 * emits nothing. No `Math.random`, no wall clock in a record: record `i` is the same record in
 * every run.
 */
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import {
  Allow,
  Decided,
  DecisionRecord,
  Deny,
  Failed,
  MissingResource,
  NO_DROPS,
  StoredRecord,
  hasPermission,
  makeSubjectId,
  permission,
} from "@qadi/core";
import { nextFrame } from "../../src/Mount.ts";
import type { Source } from "@qadi/devtools";

const policy = hasPermission(permission("doc", "read"));
const allowTrace = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] } as const;
const denyTrace = {
  policyTag: "HasPermission",
  allowed: false,
  reason: "the subject does not hold doc:read",
  children: [],
  obligations: [],
} as const;

/** Record `index`: every seventh is a denial, every thirteenth a failure, the rest allows. */
export const recordAt = (index: number): StoredRecord => {
  const id = `ev-${index}`;
  const subjectId = makeSubjectId(`user-${index % 41}`);
  const outcome =
    index % 13 === 12
      ? new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) })
      : new Decided({
          decision:
            index % 7 === 6
              ? new Deny({ evaluationId: id, subjectId, durationMillis: 1 + (index % 9), trace: denyTrace })
              : new Allow({ evaluationId: id, subjectId, durationMillis: 1 + (index % 9), trace: allowTrace }),
        });
  return new StoredRecord({
    environment: index % 5 === 0 ? "Browser" : "Server",
    record: new DecisionRecord({
      evaluationId: id,
      at: 1_000 + index,
      subjectId,
      policy,
      action: "read",
      resource: { type: "doc", id: `doc-${index % 97}` },
      outcome,
    }),
  });
};

/** What a run drives: how fast live records arrive. */
export interface Traffic {
  readonly source: Source;
  /** Records per second from the next frame on; `0` stops the stream. */
  readonly setRate: (perSecond: number) => void;
}

/** A source holding `backlog` records and a live stream at the rate `setRate` last named (none at first). */
export const makeTraffic = (backlog: number): Traffic => {
  let rate = 0;
  let next = backlog;
  let last: number | undefined;
  let owed = 0;
  const frame = Effect.gen(function* () {
    yield* nextFrame;
    const now = yield* Clock.currentTimeMillis;
    const elapsed = last === undefined ? 0 : now - last;
    last = now;
    owed += (rate * elapsed) / 1000;
    const whole = Math.floor(owed);
    owed -= whole;
    const batch = Array.from({ length: whole }, () => recordAt(next++));
    return batch;
  });
  return {
    source: {
      read: Effect.succeed({
        backlog: Array.from({ length: backlog }, (_, index) => recordAt(index)),
        live: Stream.fromIterableEffectRepeat(frame),
        dropped: Effect.succeed(NO_DROPS),
      }),
    },
    setRate: (perSecond) => {
      rate = perSecond;
      last = undefined;
      owed = 0;
    },
  };
};
