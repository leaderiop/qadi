/**
 * The http encoders write the stored envelope's bytes, pinned on the phase base.
 *
 * The routes' element type is what ADR-QD-171 changes, and the bytes they
 * write must not. Written before the change and green there, through public API
 * only (`makeDecisionLog`, `ingest`, `snapshot`, `jsonElements`, `recordData`), so
 * the change cannot edit it: no row reads a field of a stored record.
 */
import { assert, describe, it } from "@effect/vitest";
import { decodeSinkRecordString, makeDecisionLog } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import { jsonElements, recordData } from "../src/DecisionLogHttp.ts";

// Hand-written in `packages/core/test/fixtures/sinkWireV3.ts` (`V3_FAILED_MISSING_RESOURCE`), as version 4.
const FAILED_MISSING_RESOURCE =
  '{"_tag":"Decision","version":4,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"outcome":{"_tag":"Failed","error":{"_tag":"MissingResource","attribute":"owner"}}}';

// `sinkWireV2.ts`'s `V2_OBLIGATIONS` with its version re-tagged (`asV4`, `sinkWireV4.ts`).
const OBLIGATIONS =
  '{"_tag":"Obligations","version":4,"evaluationId":"g","at":1,"outcome":"Discharged","obligationIds":["audit.log"]}';

// Hand-written in `packages/core/test/fixtures/sinkWireV3.ts` (`V3_DECIDED_DENY_UNDETERMINED`, as version 4): a deny that
// could not be established, marked on its root and its leaf (ADR-QD-214).
const DENY_UNDETERMINED =
  '{"_tag":"Decision","version":4,"evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"Rules","rules":[{"condition":{"_tag":"HasRelationship","relation":"owner"},"effect":"Deny"}],"combining":"FirstApplicable"},"outcome":{"_tag":"Decided","decision":{"_tag":"Deny","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"Rules","allowed":false,"undetermined":true,"reason":"rules[0] could not be established","children":[{"policyTag":"HasRelationship","allowed":false,"undetermined":true,"reason":"no relationship resolver could confirm the \'owner\' relation to \'doc-1\'","children":[],"obligations":[]}],"obligations":[]},"obligations":[],"reason":"rules[0] could not be established"}}}';

// `FAILED_MISSING_RESOURCE` as the releases before it wrote it (wire versions 2 and 3): still read, and written back as version 4.
const FAILED_MISSING_RESOURCE_V2 = FAILED_MISSING_RESOURCE.replace('"version":4', '"version":2');
const FAILED_MISSING_RESOURCE_V3 = FAILED_MISSING_RESOURCE.replace('"version":4', '"version":3');

/** `text` is what the log ingests; `written` is the bytes the encoders write for it. */
const RECORDS = [
  { name: "a failed decision", text: FAILED_MISSING_RESOURCE, written: FAILED_MISSING_RESOURCE },
  { name: "an obligations record", text: OBLIGATIONS, written: OBLIGATIONS },
  { name: "an undetermined deny", text: DENY_UNDETERMINED, written: DENY_UNDETERMINED },
  { name: "a retained version-2 record", text: FAILED_MISSING_RESOURCE_V2, written: FAILED_MISSING_RESOURCE },
  { name: "a retained version-3 record", text: FAILED_MISSING_RESOURCE_V3, written: FAILED_MISSING_RESOURCE },
];

const CASES = RECORDS.flatMap(({ name, text, written }) =>
  ["Server", 'a"b'].map((label) => ({ name: `${name} under ${label}`, text, written, label })),
);

const composed = (label: string, text: string): string =>
  `{"environment":${JSON.stringify(label)},"record":${text}}`;

/** The record as the log stores it, ingested under `label`. */
const storedOf = (text: string, label: string) =>
  Effect.gen(function* () {
    const record = Result.getOrElse(decodeSinkRecordString(text), () => assert.fail("a fixture did not decode"));
    const log = yield* makeDecisionLog({ environment: "log-own" });
    yield* log.ingest(record, label);
    const snapshot = yield* log.snapshot;
    const first = snapshot[0];
    if (snapshot.length !== 1 || first === undefined) return assert.fail("expected exactly one stored record");
    return first;
  });

describe("the http encoders write the stored envelope's bytes (STOR-02, STOR-03)", () => {
  it.effect("W1 jsonElements yields one element equal to the parsed composed envelope", () =>
    Effect.gen(function* () {
      for (const { name, text, written, label } of CASES) {
        const stored = yield* storedOf(text, label);
        const elements = yield* jsonElements([stored]);
        assert.strictEqual(elements.length, 1, name);
        assert.deepStrictEqual(elements[0], JSON.parse(composed(label, written)), name);
      }
    }));

  it.effect("W2 recordData yields exactly the composed text", () =>
    Effect.gen(function* () {
      for (const { name, text, written, label } of CASES) {
        const stored = yield* storedOf(text, label);
        const data = yield* recordData()(stored);
        assert.deepStrictEqual(data, Option.some(composed(label, written)), name);
      }
    }));
});
