/**
 * Type-level test: what `decisionsRoute` needs and how it fails (ADR-QD-229).
 *
 * Positive pins only: the unkeyed route needs `Digest` and the keyed one `Mac`, both also need
 * the standing evaluation services and a `SubjectExtractor`, and neither layer can fail.
 */
import type * as Digest from "effect/crypto/Digest";
import type * as Mac from "effect/crypto/Mac";
import type * as Layer from "effect/Layer";
import type * as HttpRouter from "effect/http/HttpRouter";
import { expect, test } from "tstyche";
import type { Policy, PolicyCatalog, StandingEvaluationServices } from "@qadi/core";
import { decisionsRoute } from "../src/DecisionsRoute.ts";
import type { SubjectExtractor } from "../src/SubjectExtractor.ts";

declare const catalog: PolicyCatalog<{ readonly present: Policy }>;
declare const key: Mac.Key;

const unkeyed = decisionsRoute(catalog);
const keyed = decisionsRoute(catalog, { key });

test("the unkeyed route needs Digest, the evaluation services and a subject extractor, and cannot fail", () => {
  expect<HttpRouter.Request.Only<"Requires", Layer.Services<typeof unkeyed>>>().type.toBe<
    StandingEvaluationServices | Digest.Digest | SubjectExtractor
  >();
  expect<Layer.Error<typeof unkeyed>>().type.toBe<never>();
});

test("the keyed route needs Mac, the evaluation services and a subject extractor, and cannot fail", () => {
  expect<HttpRouter.Request.Only<"Requires", Layer.Services<typeof keyed>>>().type.toBe<
    StandingEvaluationServices | Mac.Mac | SubjectExtractor
  >();
  expect<Layer.Error<typeof keyed>>().type.toBe<never>();
});
