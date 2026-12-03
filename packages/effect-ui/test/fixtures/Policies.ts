/**
 * The catalog, subjects and subject states the decision layer's tests share.
 *
 * `readDoc` allows an editor and `adminOnly` denies everyone else; `readsAction` reads the action,
 * which a decision entry never supplies, so evaluating it fails (BEH-QD-891); `ownDoc` allows a
 * resource whose `ownerId` is the subject's own id, so rows of one policy differ in their verdict.
 */
import {
  definePolicies,
  encodeAuthSubject,
  eq,
  hasAction,
  hasResourceAttribute,
  hasRole,
  makeSubject,
  subjectId,
  subjectKeyOf,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import type { SubjectState } from "../../src/Subject.ts";

export const catalog = definePolicies({
  readDoc: hasRole("editor"),
  adminOnly: hasRole("admin"),
  readsAction: hasAction("read"),
  ownDoc: hasResourceAttribute("ownerId", eq(subjectId())),
});

export const alice = makeSubject({ id: "alice", roles: ["editor"] });
export const bob = makeSubject({ id: "bob" });

/** The subject state of `subject`: its real key and itself, redacted. */
export const stateOf = (subject: AuthSubject): Effect.Effect<NonNullable<SubjectState>> =>
  Effect.gen(function* () {
    const key = yield* subjectKeyOf(subject);
    return { key, subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(subject)))) };
  }).pipe(Effect.provide(Digest.layerWebCrypto), Effect.orDie);
