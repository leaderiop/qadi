/**
 * Pins that a port read takes its policy leaf, so a meaning and a signer role,
 * or any two names, cannot be swapped and still type-check (ARCH-70, SCOPE-03).
 *
 * No deliberate compile error lives here, because `tsconfig.test.json` also
 * compiles every `*.tst.ts`; a refusal is asserted with `not.toBeCallableWith`,
 * and what each read does take with `toBeCallableWith`: the leaf it answers
 * (`LeafOf`), and the resource where the request needs one.
 *
 * It also pins what each read answers for a call, its error channel included:
 * an `Any`-scoped acted leaf cannot fail with `MissingResourceId`, and the
 * relationship, custom and signature reads admit no translator, because they
 * take no interpreter.
 */
import type * as Effect from "effect/Effect";
import { expect, test } from "tstyche";
import type { AttributeResolver } from "../src/AttributeResolver.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import type { CustomPredicate } from "../src/CustomPredicate.ts";
import type { ActedResult, DecisionHistory } from "../src/DecisionHistory.ts";
import type {
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  MissingResourceId,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
} from "../src/Errors.ts";
import {
  askActed,
  askCustom,
  askRelationship,
  askSignature,
  readAttribute,
} from "../src/PortAccess.ts";
import type { AnyActedLeaf } from "../src/PortAccess.ts";
import type { LeafOf } from "../src/PortDescription.ts";
import type { RelatedResult, RelationshipResolver } from "../src/RelationshipResolver.ts";
import type { Resource } from "../src/Resource.ts";
import type { Signature } from "../src/Signature.ts";
import type { SignatureHistory } from "../src/SignatureHistory.ts";

declare const subject: AuthSubject;
declare const resource: Resource | undefined;
declare const attributeLeaf: LeafOf["HasAttribute"];
declare const actedLeaf: LeafOf["HasActed"];
declare const notActedLeaf: LeafOf["HasNotActed"];
declare const relationshipLeaf: LeafOf["HasRelationship"];
declare const customLeaf: LeafOf["HasCustom"];
declare const signatureLeaf: LeafOf["HasSignature"];
declare const anyActedLeaf: AnyActedLeaf;

/**
 * A read's parameters with its result dropped. The reads return an `Effect`.
 * tstyche compiles under `tsconfig.tstyche.json`, where `floatingEffect` is off, so
 * a bare `not.toBeCallableWith` on a read could fail there; the form stays because
 * it states the refusal through the parameter type, so it holds whichever way
 * `floatingEffect` is set, including `pnpm typecheck`'s compile with the rule on.
 */
type Params<F> = F extends (...args: infer A) => unknown ? (...args: A) => void : never;

test("a signature read cannot be called with loose strings", () => {
  expect<Params<typeof askSignature>>().type.not.toBeCallableWith(subject, "approved", "manager", "Resource", undefined);
});

test("a signature read is called with its leaf and the resource", () => {
  expect<Params<typeof askSignature>>().type.toBeCallableWith(subject, signatureLeaf, resource);
});

test("a signature read admits no translator", () => {
  expect<Params<typeof askSignature>>().type.not.toBeCallableWith("toPredicate", subject, signatureLeaf, resource);
});

test("a relationship read cannot be called with loose strings", () => {
  expect<Params<typeof askRelationship>>().type.not.toBeCallableWith(subject, "owner", undefined, 2);
});

test("a relationship read is called with its leaf and the resource", () => {
  expect<Params<typeof askRelationship>>().type.toBeCallableWith(subject, relationshipLeaf, resource);
});

test("a relationship read admits no translator", () => {
  expect<Params<typeof askRelationship>>().type.not.toBeCallableWith("toPredicate", subject, relationshipLeaf, resource);
});

test("an acted read cannot be called with loose strings", () => {
  expect<Params<typeof askActed>>().type.not.toBeCallableWith("evaluate", subject, "approved", undefined);
  expect<Params<typeof askActed>>().type.not.toBeCallableWith("toPredicate", subject, "approved");
});

test("an acted read takes the interpreter first, then either acted leaf and the resource", () => {
  expect<Params<typeof askActed>>().type.toBeCallableWith("evaluate", subject, actedLeaf, resource);
  expect<Params<typeof askActed>>().type.toBeCallableWith("toPredicate", subject, notActedLeaf, undefined);
});

test("an attribute read cannot be called with loose strings", () => {
  expect<Params<typeof readAttribute>>().type.not.toBeCallableWith("evaluate", subject, "level");
});

test("an attribute read takes the interpreter first, then its leaf", () => {
  expect<Params<typeof readAttribute>>().type.toBeCallableWith("evaluate", subject, attributeLeaf);
  expect<Params<typeof readAttribute>>().type.toBeCallableWith("toPredicate", subject, attributeLeaf);
});

test("a custom read cannot be called with loose strings", () => {
  expect<Params<typeof askCustom>>().type.not.toBeCallableWith(subject, undefined, "isOwner", {});
});

test("a custom read is called with its leaf and the resource", () => {
  expect<Params<typeof askCustom>>().type.toBeCallableWith(subject, customLeaf, resource);
});

test("a custom read admits no translator", () => {
  expect<Params<typeof askCustom>>().type.not.toBeCallableWith("toPredicate", subject, customLeaf, resource);
});

test("an acted read of an Any-scoped leaf cannot fail for a missing resource id", () => {
  expect(askActed("toPredicate", subject, anyActedLeaf, undefined)).type.toBe<
    Effect.Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>
  >();
});

test("an acted read of either scope can fail for a missing resource id", () => {
  expect(askActed("evaluate", subject, actedLeaf, resource)).type.toBe<
    Effect.Effect<ActedResult, DecisionHistoryUnavailable | MissingResourceId, DecisionHistory>
  >();
});

test("an attribute read answers the value and fails only as its resolver does", () => {
  expect(readAttribute("evaluate", subject, attributeLeaf)).type.toBe<
    Effect.Effect<unknown, AttributeResolveError, AttributeResolver>
  >();
});

test("a relationship read answers the relation and can fail for a missing resource id", () => {
  expect(askRelationship(subject, relationshipLeaf, resource)).type.toBe<
    Effect.Effect<RelatedResult, MissingResourceId | RelationshipResolveError, RelationshipResolver>
  >();
});

test("a custom read answers a boolean and cannot fail for a missing resource id", () => {
  expect(askCustom(subject, customLeaf, resource)).type.toBe<
    Effect.Effect<boolean, CustomPredicateError, CustomPredicate>
  >();
});

test("a signature read answers the signatures and can fail for a missing resource id", () => {
  expect(askSignature(subject, signatureLeaf, resource)).type.toBe<
    Effect.Effect<ReadonlyArray<Signature>, MissingResourceId | SignatureHistoryUnavailable, SignatureHistory>
  >();
});
