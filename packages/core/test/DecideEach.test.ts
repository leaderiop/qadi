import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Result from "effect/Result";
import { makeSubjectId } from "../src/Identity.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { decideEach } from "../src/Qadi.ts";
import { signatureHistoryPort } from "../src/SignatureHistory.ts";
import { subjectWith, testLayer } from "./helpers.ts";

const approved = P.hasSignature("approved");
const alice = subjectWith({ id: "alice" });
const signed = [
  { signerId: makeSubjectId("alice"), meaning: "approved", signerRole: "manager", signedAt: 0 },
];

/** A signature store that has every resource signed but `doc-2`, whose lookup is down. */
const storeDownFor = (down: string) =>
  scriptedPort(signatureHistoryPort, (query) =>
    query.resourceId === down ? PortReply.fail("store offline") : PortReply.answer(signed),
  ).layer;

describe("decideEach", () => {
  it.effect("keeps each row's own result in input order, and a failed row fails only itself", () =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(
        decideEach(approved, [{ id: "doc-1" }, { id: "doc-2" }, { id: "doc-3" }]).pipe(
          Effect.provide(testLayer(alice, { SignatureHistory: storeDownFor("doc-2") })),
        ),
      );
      assert.isTrue(Exit.isSuccess(exit));
      if (!Exit.isSuccess(exit)) return;
      // Position is the join key: an allow, the store's own failure, an allow.
      assert.deepStrictEqual(
        exit.value.map((row) => (Result.isSuccess(row) ? row.success._tag : row.failure._tag)),
        ["Allow", "SignatureHistoryUnavailable", "Allow"],
      );
    }));
});
