// @vitest-environment node
import { EvaluationServicesNone, currentSubjectLayer, evaluate } from "@qadi/core";
import type { AuthSubject, Decision } from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { catalog } from "../src/domain/policies.ts";
import { userOf } from "../src/domain/users.ts";

type PolicyName = Parameters<typeof catalog.ref>[0];

const decide = (name: PolicyName, subject: AuthSubject): Effect.Effect<Decision> =>
  evaluate(Option.getOrThrow(catalog.resolve(catalog.ref(name)))).pipe(
    Effect.provide(currentSubjectLayer(subject)),
    Effect.provide(EvaluationServicesNone),
    Effect.orDie,
  );

describe("the catalog", () => {
  it.effect("the editor may publish an article and the reporter may not", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* decide("publishArticle", userOf("editor").subject))._tag, "Allow");
      assert.strictEqual((yield* decide("publishArticle", userOf("reporter").subject))._tag, "Deny");
    }));
});
