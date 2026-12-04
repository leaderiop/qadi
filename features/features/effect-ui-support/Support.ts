/**
 * What the four `effect-ui-*` features share: one catalog, the subjects a step names, and the subject
 * state the binding keeps for each.
 *
 * Every scenario reaches the binding through `@qadi/effect-ui`'s root and `effect/ui`'s own public
 * test host, as an application's tests would, and never through the package's private modules.
 */
import { definePolicies, encodeAuthSubject, hasRole, makeSubject, subjectKeyOf } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import type { SubjectState } from "@qadi/effect-ui";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";

/** `readDoc` allows an editor; `adminOnly` allows nobody a step names. */
export const catalog = definePolicies({
  readDoc: hasRole("editor"),
  adminOnly: hasRole("admin"),
});

/** A subject who may read a document: an editor. */
export const editor = (id: string): AuthSubject => makeSubject({ id, roles: ["editor"] });

/** A subject with no role at all. */
export const nobody = (id: string): AuthSubject => makeSubject({ id });

/** The subject state of `subject`: its real key and itself, redacted, as `SetSubject` and the registry hold it. */
export const stateOf = (subject: AuthSubject): Effect.Effect<NonNullable<SubjectState>> =>
  Effect.gen(function* () {
    const key = yield* subjectKeyOf(subject);
    return { key, subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(subject)))) };
  }).pipe(Effect.provide(Digest.layerWebCrypto), Effect.orDie);

/** The state held for `name`, or a failure naming the step that asked for a subject nobody introduced. */
export const stateNamed = (
  states: ReadonlyMap<string, NonNullable<SubjectState>>,
  name: string,
): NonNullable<SubjectState> => {
  const state = states.get(name);
  if (state === undefined) throw new Error(`no subject named "${name}" was introduced`);
  return state;
};
