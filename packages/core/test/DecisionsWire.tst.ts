/**
 * Type-level test: what `answerDecisions` needs and how it fails, and the closed refusal union.
 *
 * Positive pins only: the unkeyed call needs `Digest` and the keyed one `Mac`, both also need
 * `EvaluationServices`, and neither can fail, whatever the body is.
 */
import type * as Digest from "effect/crypto/Digest";
import type * as Mac from "effect/crypto/Mac";
import type * as Effect from "effect/Effect";
import { expect, test } from "tstyche";
import type { DecisionsRefusal } from "../src/DecisionsWire.ts";
import { answerDecisions } from "../src/DecisionsWire.ts";
import type { EvaluationServices } from "../src/EvaluationServices.ts";
import type { Policy } from "../src/Policy.ts";
import type { PolicyCatalog } from "../src/PolicyCatalog.ts";

declare const catalog: PolicyCatalog<{ readonly present: Policy }>;
declare const key: Mac.Key;

const unkeyed = answerDecisions(catalog);
const keyed = answerDecisions(catalog, { key });

test("the unkeyed call needs Digest and the evaluation services, and cannot fail", () => {
  expect<Effect.Services<ReturnType<typeof unkeyed>>>().type.toBe<EvaluationServices | Digest.Digest>();
  expect<Effect.Error<ReturnType<typeof unkeyed>>>().type.toBe<never>();
});

test("the keyed call needs Mac and the evaluation services, and cannot fail", () => {
  expect<Effect.Services<ReturnType<typeof keyed>>>().type.toBe<EvaluationServices | Mac.Mac>();
  expect<Effect.Error<ReturnType<typeof keyed>>>().type.toBe<never>();
});

test("the refusal union is exactly the five reasons", () => {
  expect<DecisionsRefusal>().type.toBe<"TooDeep" | "Malformed" | "TooManyRows" | "DuplicateId" | "SubjectMismatch">();
});
