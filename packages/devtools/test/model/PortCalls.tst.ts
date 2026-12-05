/**
 * Pins that the port-call collector names exactly the ports `@qadi/core`'s
 * registry does (ARCH-10): a sixth port added to the registry without a row
 * decoder here fails this, rather than producing calls the panel cannot show.
 */
import type { DecisionRecord, PortName } from "@qadi/core";
import { expect, test } from "tstyche";
import { callsOf } from "../../src/model/PortCalls.ts";
import type {
  NotRetainedReason,
  PortCallLog,
  PortCallPort,
  RecordCalls,
} from "../../src/model/PortCalls.ts";

test("the collector's ports are the registry's ports", () => {
  expect<PortCallPort>().type.toBe<PortName>();
});

declare const record: DecisionRecord;
declare const log: PortCallLog;

test("a record's calls are a closed answer, never a bare list", () => {
  expect(callsOf(record, log)).type.toBe<RecordCalls>();
});

test("the reasons a record's calls are not retained are the four, closed", () => {
  expect<NotRetainedReason>().type.toBe<"CacheHit" | "Coalesced" | "Evicted" | "NotCollected">();
});
