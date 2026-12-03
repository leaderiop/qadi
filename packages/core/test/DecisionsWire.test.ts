/**
 * `answerDecisions` answers a decisions request for the session's own subject and
 * `decodeDecisionsAnswer` reads the reply back (ADR-QD-228, ADR-QD-143, BEH-QD-886).
 *
 * The request goes through `JSON.stringify`/`parse` on the way in and the reply on the way
 * out, so what is read is exactly what a transport carries.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { DecisionsAnswer, answerDecisions, decodeDecisionsAnswer } from "../src/DecisionsWire.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { definePolicies } from "../src/PolicyCatalog.ts";
import { subjectKeyOf } from "../src/SubjectKey.ts";
import { subjectWith, testLayer } from "./helpers.ts";

const alice = subjectWith({ id: "alice", roles: ["editor"] });
const catalog = definePolicies({
  isEditor: P.hasRole("editor"),
  reads: P.hasResourceAttribute("ok", M.eq(M.literal(true))),
});

const success = <A, E>(result: Result.Result<A, E>): A =>
  Result.isSuccess(result) ? result.success : assert.fail("expected a success");

/** A value as a transport carries it. */
const overTheWire = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

const env = Layer.merge(testLayer(alice), Digest.layerWebCrypto);

describe("answerDecisions", () => {
  it.effect("answers the session's own subject with keyless, trace-free decisions in request order", () =>
    Effect.gen(function* () {
      const session = yield* subjectKeyOf(alice);
      const request = {
        subject: session,
        rows: [
          { id: "a", policy: catalog.ref("isEditor") },
          { id: "b", policy: catalog.ref("reads"), resource: { ok: true } },
          { id: "c", policy: catalog.ref("reads"), resource: { ok: false } },
        ],
      };
      const reply = overTheWire(yield* answerDecisions(catalog)(overTheWire(request)));
      assert.deepStrictEqual(
        Object.keys(Object(reply)).sort(),
        ["_tag", "rows", "subject"],
      );
      const answer = success(decodeDecisionsAnswer(reply));
      assert.strictEqual(answer._tag, "Answered");
      if (answer._tag !== "Answered") return;
      assert.strictEqual(answer.subject, session);
      assert.deepStrictEqual(
        answer.rows.map((row) => [row.id, row.answer._tag]),
        [["a", "SeededAllow"], ["b", "SeededAllow"], ["c", "SeededDeny"]],
      );
      // On the wire a row carries no trace and no key of its own.
      const text = JSON.stringify(reply);
      assert.isFalse(text.includes("\"trace\""));
      assert.isFalse(text.includes("\"subjectKey\""));
      // The decode gives back exactly what the server built.
      assert.deepStrictEqual(overTheWire(success(Schema.encodeResult(DecisionsAnswer)(answer))), reply);
    }).pipe(Effect.provide(env)));
});
