/**
 * `rawRecordJson` for an orphan and for a record the encoder refuses, and `erasedText`'s sentence.
 *
 * The byte-for-byte proof through a delivery is `RawRecord.bytes.test.ts`. Cites `BEH-QD-985`,
 * `INV-QD-487`, `ADR-QD-246` and `DVEXP-07`; the sentence's parts and order are the log grid's.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import * as Result from "effect/Result";
import { encodeSinkRecordString } from "@qadi/core";
import type { PortName } from "@qadi/core";
import { PortFault } from "../../src/model/PortFaults.ts";
import { erasedText, rawRecordJson } from "../../src/model/RawRecord.ts";
import { Hold } from "../../src/model/SandboxHolds.ts";
import { SandboxOrigin } from "../../src/model/SandboxLane.ts";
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

describe("rawRecordJson of a sandbox lane entry (BEH-QD-1035, INV-QD-487, ADR-QD-248)", () => {
  const origin = new SandboxOrigin({
    subjectPhrase: "any subject holding role editor",
    faults: HashMap.fromIterable<PortName, PortFault>([
      ["RelationshipResolver", PortFault.Slow({ by: Duration.millis(250) })],
      ["AttributeResolver", PortFault.Fail()],
    ]),
    holds: HashMap.make(["question-b", Hold.Rechecking()], ["question-a", Hold.Pending()]),
    activatedAt: 1234,
    operator: "this page",
  });

  const parsed = (text: string): Record<string, unknown> => {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) throw new Error("not an object");
    return Object.fromEntries(Object.entries(value));
  };

  it("is one object of exactly `sandbox` and `record`, and `record` is the timeline entry's own encoding byte for byte", () => {
    const stored = decisionRecord({ evaluationId: "lane-1" });
    const entry = onlyEntry([stored]);
    const plain = rawRecordJson(entry);
    assert.strictEqual(plain._tag, "Encoded");
    if (plain._tag !== "Encoded") return;

    const answer = rawRecordJson({ entry, origin });
    assert.strictEqual(answer._tag, "Encoded");
    if (answer._tag !== "Encoded") return;
    const object = parsed(answer.text);
    assert.deepStrictEqual(Object.keys(object), ["sandbox", "record"]);
    assert.isTrue(answer.text.endsWith(`,"record":${plain.text}}`));
    assert.deepStrictEqual(object.record, JSON.parse(plain.text));
  });

  it("states the origin's phrase, faults and holds in name order, its activation time and its operator", () => {
    const answer = rawRecordJson({ entry: onlyEntry([decisionRecord({ evaluationId: "lane-2" })]), origin });
    assert.strictEqual(answer._tag, "Encoded");
    if (answer._tag !== "Encoded") return;
    assert.deepStrictEqual(parsed(answer.text).sandbox, {
      subject: "any subject holding role editor",
      faults: [
        { port: "AttributeResolver", phrase: "AttributeResolver fails" },
        { port: "RelationshipResolver", phrase: "RelationshipResolver slow 250 ms" },
      ],
      holds: [
        { question: "question-a", hold: "Pending" },
        { question: "question-b", hold: "Rechecking" },
      ],
      activatedAt: 1234,
      operator: "this page",
    });
  });

  it("encodes an orphan lane entry through the same path", () => {
    const stored = obligationRecord({ evaluationId: "lane-o" });
    const answer = rawRecordJson({ entry: onlyEntry([stored]), origin });
    const expected = encodeSinkRecordString(stored.record);
    assert.isTrue(Result.isSuccess(expected));
    if (Result.isFailure(expected) || answer._tag !== "Encoded") throw new Error("not encoded");
    assert.isTrue(answer.text.endsWith(`,"record":${expected.success}}`));
  });

  it("answers NotEncodable with the refusal's tag and no origin text when the encoder refuses the record", () => {
    const cyclic: Record<string, unknown> = { name: "secret-doc" };
    cyclic.self = cyclic;
    const answer = rawRecordJson({ entry: onlyEntry([decisionRecord({ resource: cyclic })]), origin });
    assert.deepStrictEqual(answer, { _tag: "NotEncodable", reason: "Circular" });
  });

  it("leaves a timeline entry's text untouched, whatever a lane holds", () => {
    const entry = onlyEntry([decisionRecord({ evaluationId: "same" })]);
    const plain = rawRecordJson(entry);
    assert.strictEqual(plain._tag, "Encoded");
    if (plain._tag !== "Encoded") return;
    assert.strictEqual(Object.keys(parsed(plain.text)).includes("sandbox"), false);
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
