/**
 * `rawRecordJson` for an orphan and for a record the encoder refuses, and `erasedText`'s sentence.
 *
 * The byte-for-byte proof through a delivery is `RawRecord.bytes.test.ts`. Cites `BEH-QD-985`,
 * `INV-QD-487`, `ADR-QD-246` and `DVEXP-07`; the sentence's parts and order are the log grid's.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import { encodeSinkRecordString } from "@qadi/core";
import { erasedText, rawRecordJson } from "../../src/model/RawRecord.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";

const onlyEntry = (records: Parameters<typeof ingestAll>[1]) => {
  const entry = ingestAll(emptyTimeline(), records).entries[0];
  if (entry === undefined) throw new Error("the fold held no entry");
  return entry;
};

describe("rawRecordJson (BEH-QD-985, INV-QD-487, ADR-QD-246)", () => {
  it("encodes an orphan's obligation record, which is the entry's one record", () => {
    const stored = obligationRecord({ evaluationId: "o-1", obligationIds: ["audit", "notify"] });
    const entry = onlyEntry([stored]);
    assert.strictEqual(entry._tag, "TimelineOrphan");

    const expected = encodeSinkRecordString(stored.record);
    assert.isTrue(Result.isSuccess(expected));
    if (Result.isFailure(expected)) return;
    assert.deepStrictEqual(rawRecordJson(entry), { _tag: "Encoded", text: expected.success });
  });

  it("answers NotEncodable naming the refusal's tag, and none of the record, for a cyclic resource", () => {
    const cyclic: Record<string, unknown> = { name: "secret-doc" };
    cyclic.self = cyclic;
    const answer = rawRecordJson(onlyEntry([decisionRecord({ resource: cyclic })]));
    assert.deepStrictEqual(answer, { _tag: "NotEncodable", reason: "Circular" });
  });
});

describe("erasedText (DVEXP-07)", () => {
  const LEAD = "erased by this record's redaction: ";

  it("says the whole record when the record was erased whole", () => {
    assert.strictEqual(erasedText({ total: true }), `${LEAD}the whole record`);
  });

  it("lists the classes in the grid's order, then the paths after ' at '", () => {
    assert.strictEqual(
      erasedText({ resourceId: 1, resourceFields: 2, text: 1, paths: ["$.resource.owner", "$.subjectId"] }),
      `${LEAD}the resource id, 2 resource fields, 1 text value at $.resource.owner, $.subjectId`,
    );
  });

  it("is singular at one and plural otherwise", () => {
    assert.strictEqual(erasedText({ resourceFields: 1, text: 3 }), `${LEAD}1 resource field, 3 text values`);
  });

  it("leaves out a class counted zero and names only the paths when nothing else was erased", () => {
    assert.strictEqual(erasedText({ resourceFields: 0, paths: ["$.reason"] }), `${LEAD}at $.reason`);
  });

  it("is undefined when nothing was erased or no erasure was recorded", () => {
    assert.isUndefined(erasedText(undefined));
    assert.isUndefined(erasedText({}));
    assert.isUndefined(erasedText({ resourceFields: 0, paths: [] }));
  });
});
