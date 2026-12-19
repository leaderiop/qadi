/**
 * `rawRecordJson` is the sink's own encoding of the record the sink received, byte for byte.
 *
 * Every case records one decision through a sink fan-out whose log and capturing sink declare the
 * same erasing `Redaction` (resource fields and the resource id), reads the timeline the dock
 * reads, and compares the copied text with `encodeSinkRecordString` of what the capturing sink was
 * handed. Cites `ADR-QD-246`, `INV-QD-487` (the copy is the projected record's encoding and nothing
 * else) and `DVEXP-07`; the behaviour is `BEH-QD-985`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import {
  Allow,
  Decided,
  DecisionRecord,
  DecisionSink,
  EvaluationServicesNone,
  ResourceRedaction,
  decisionSinkAll,
  encodeSinkRecordString,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  makeSubjectId,
  permission,
  permissionKey,
  redaction,
} from "@qadi/core";
import type { AuthSubject, SinkRecord } from "@qadi/core";
import { PermissionRegistryLive, decisionStreamRoute, subjectExtractorBearer } from "@qadi/http";
import { rawRecordJson } from "../../src/model/RawRecord.ts";
import { sourceFromStream } from "../../src/model/StreamSource.ts";
import type { Source } from "../../src/model/Source.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";

const readPermission = permission("devtools", "read");
const readPolicy = hasPermission(readPermission);
const reader = makeSubject({ id: "reader", permissions: [permissionKey(readPermission)] });
const lookupSubject = (_token: string): Effect.Effect<AuthSubject> => Effect.succeed(reader);

/** Erases every resource field and the resource id: an allowlist of no paths. */
const erasing = redaction({ resource: ResourceRedaction.Paths({ paths: [] }) });

const RESOURCE = { type: "document", id: "doc-1", owner: "alice" };

const decision = (evaluationId: string) =>
  new DecisionRecord({
    evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("carol"),
    policy: readPolicy,
    action: "read",
    resource: RESOURCE,
    outcome: new Decided({
      decision: new Allow({
        evaluationId,
        subjectId: makeSubjectId("carol"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
      }),
    }),
  });

/** A sink beside the log that keeps each record it is handed, under the same redaction as the log. */
const capturingSink = (captured: Array<SinkRecord>): Layer.Layer<DecisionSink> =>
  Layer.succeed(DecisionSink, {
    name: "capture",
    redaction: erasing,
    record: (record) =>
      Effect.sync(() => {
        captured.push(record);
      }),
  });

/** An `HttpClient` that answers each request from a web handler, as a browser's fetch would. */
const clientOver = (handler: (request: Request) => Promise<Response>): Layer.Layer<HttpClient.HttpClient> =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.promise(() => handler(new Request(request.url, { headers: request.headers }))).pipe(
        Effect.map((response) => HttpClientResponse.fromWeb(request, response)),
      )
    ),
  );

/** One decision recorded through a log and a capturing sink that declare the same erasing redaction. */
const recorded = Effect.gen(function* () {
  const log = yield* makeDecisionLog({ environment: "Server", redaction: erasing });
  const captured: Array<SinkRecord> = [];
  yield* DecisionSink.use((sink) => sink.record(decision("d-1"))).pipe(
    Effect.provide(decisionSinkAll([log.layer, capturingSink(captured)])),
  );
  return { log, captured };
});

/** The copy of the timeline's one entry equals the capture's encoding exactly and holds no erased value. */
const assertCopyIsCapture = (entries: ReadonlyArray<TimelineEntry>, captured: ReadonlyArray<SinkRecord>) => {
  assert.strictEqual(entries.length, 1);
  const entry = entries[0];
  const received = captured[0];
  assert.isDefined(entry);
  assert.isDefined(received);
  if (entry === undefined || received === undefined) return;
  const expected = encodeSinkRecordString(received);
  assert.isTrue(Result.isSuccess(expected));
  if (Result.isFailure(expected)) return;

  const copied = rawRecordJson(entry);
  assert.strictEqual(copied._tag, "Encoded");
  if (copied._tag !== "Encoded") return;
  assert.strictEqual(copied.text, expected.success);
  assert.notInclude(copied.text, "doc-1");
  assert.notInclude(copied.text, "alice");
  // The control: the record before its projection does carry both, so the two checks above can fail.
  const unprojected = encodeSinkRecordString(decision("d-1"));
  assert.isTrue(Result.isSuccess(unprojected) && unprojected.success.includes("doc-1"));
};

describe("rawRecordJson (BEH-QD-985, INV-QD-487, ADR-QD-246, DVEXP-07)", () => {
  it.effect("the copy equals, byte for byte, the encoding the capturing sink's record gets, through the stream route", () =>
    Effect.gen(function* () {
      const { log, captured } = yield* recorded;
      const { handler, dispose } = HttpRouter.toWebHandler(
        decisionStreamRoute(readPermission, readPolicy, log).pipe(
          Layer.provideMerge(PermissionRegistryLive),
          Layer.provideMerge(subjectExtractorBearer(lookupSubject)),
          Layer.provideMerge(EvaluationServicesNone),
          Layer.provideMerge(HttpServer.layerServices),
        ),
      );
      yield* Effect.addFinalizer(() => Effect.promise(dispose));

      const read = yield* sourceFromStream({
        url: "http://srv.test/__decisions",
        httpClient: clientOver(handler),
        headers: Effect.succeed({ authorization: "Bearer reader-token" }),
      }).read;
      assertCopyIsCapture(ingestAll(emptyTimeline(), read.backlog ?? []).entries, captured);
    }),
  );

  it.effect("the copy equals, byte for byte, the encoding the capturing sink's record gets, through an in-process source", () =>
    Effect.gen(function* () {
      const { log, captured } = yield* recorded;
      // The dock with no `url` reads the host's own source, which a log is as it stands.
      const source: Source = log;
      const read = yield* source.read;
      assertCopyIsCapture(ingestAll(emptyTimeline(), read.backlog ?? []).entries, captured);
    }),
  );
});
