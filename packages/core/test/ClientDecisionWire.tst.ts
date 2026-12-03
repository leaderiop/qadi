/**
 * Type-level test: a keyless reply row's static type carries no `subjectKey`, and a keyed seed's does.
 *
 * Positive pins only. The keyless arms refuse a key at run time too (`ClientDecisionWire.test.ts`);
 * this pins that the type already says so, so a typed server handler cannot build a row with a key.
 */
import { expect, test } from "tstyche";
import type { ClientDecisionWireKeyless } from "../src/ClientDecisionWire.ts";
import type { ClientDecisionWire } from "../src/ClientDecisionWire.ts";

type KeylessRow = (typeof ClientDecisionWireKeyless)["Encoded"];

test("a keyless row's key slot admits no key", () => {
  expect<KeylessRow["subjectKey"]>().type.toBe<undefined>();
});

test("a keyed seed's key slot admits a subject key", () => {
  expect<ClientDecisionWire["subjectKey"]>().type.toBe<string | undefined>();
});
