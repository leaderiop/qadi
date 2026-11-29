/**
 * Pins that a port read takes its policy leaf: a loose string in the leaf's
 * place does not type-check, whether it is a name the leaf would carry or the
 * leaf's own tag, so no read can be handed a name where its leaf belongs.
 *
 * No deliberate compile error lives here, because `tsconfig.test.json` also
 * compiles every `*.tst.ts`; a refusal is asserted with `not.toBeCallableWith`,
 * and what each read does take with `toBeCallableWith`: the leaf it answers
 * (`LeafOf`), and the resource where the request needs one.
 *
 * Every read is `readLeaf`, typed by the leaf it is given. It also pins what
 * each read answers for a call, its error channel included: an `Any`-scoped
 * acted leaf cannot fail with `MissingResourceId`, and a relationship, custom
 * or signature leaf admits no translator, because its read admits only the
 * evaluator.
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
import { readLeaf } from "../src/PortAccess.ts";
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
 * A read's call with its result dropped and its type parameter kept. The read
 * returns an `Effect`. tstyche compiles under `tsconfig.tstyche.json`, where
 * `floatingEffect` is off, so a bare `not.toBeCallableWith` on a read could fail
 * there; this form states the refusal through the parameter types, so it holds
 * whichever way `floatingEffect` is set, including `pnpm typecheck`'s compile with
 * the rule on. The leaf's type parameter survives it, so each pin's arguments are
 * inferred at the call as a caller's are.
 */
declare const paramsOf: <A extends ReadonlyArray<unknown>>(
  f: (...args: A) => unknown,
) => (...args: A) => void;

test("a signature read cannot be called with loose strings", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("evaluate", subject, "HasSignature", resource);
});

test("a signature read is called with its leaf and the resource", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, signatureLeaf, resource);
});

test("a signature read admits no translator", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("toPredicate", subject, signatureLeaf, resource);
});

test("a relationship read cannot be called with loose strings", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("evaluate", subject, "owner", resource);
});

test("a relationship read is called with its leaf and the resource", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, relationshipLeaf, resource);
});

test("a relationship read admits no translator", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("toPredicate", subject, relationshipLeaf, resource);
});

test("an acted read cannot be called with loose strings", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("evaluate", subject, "approved", resource);
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("toPredicate", subject, "approved", undefined);
});

test("an acted read takes the interpreter first, then either acted leaf and the resource", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, actedLeaf, resource);
  expect(paramsOf(readLeaf)).type.toBeCallableWith("toPredicate", subject, notActedLeaf, undefined);
});

test("an attribute read cannot be called with loose strings", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("evaluate", subject, "level", undefined);
});

test("an attribute read takes the interpreter first, then its leaf", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, attributeLeaf, undefined);
  expect(paramsOf(readLeaf)).type.toBeCallableWith("toPredicate", subject, attributeLeaf, undefined);
});

test("a custom read cannot be called with loose strings", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("evaluate", subject, "isOwner", resource);
});

test("a custom read is called with its leaf and the resource", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, customLeaf, resource);
});

test("a custom read admits no translator", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("toPredicate", subject, customLeaf, resource);
});

test("an acted read of an Any-scoped leaf cannot fail for a missing resource id", () => {
  expect(readLeaf("toPredicate", subject, anyActedLeaf, undefined)).type.toBe<
    Effect.Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>
  >();
});

test("an acted read of either scope can fail for a missing resource id", () => {
  expect(readLeaf("evaluate", subject, actedLeaf, resource)).type.toBe<
    Effect.Effect<ActedResult, DecisionHistoryUnavailable | MissingResourceId, DecisionHistory>
  >();
});

test("an attribute read answers the value and fails only as its resolver does", () => {
  expect(readLeaf("evaluate", subject, attributeLeaf, undefined)).type.toBe<
    Effect.Effect<unknown, AttributeResolveError, AttributeResolver>
  >();
});

test("a relationship read answers the relation and can fail for a missing resource id", () => {
  expect(readLeaf("evaluate", subject, relationshipLeaf, resource)).type.toBe<
    Effect.Effect<RelatedResult, MissingResourceId | RelationshipResolveError, RelationshipResolver>
  >();
});

test("a custom read answers a boolean and cannot fail for a missing resource id", () => {
  expect(readLeaf("evaluate", subject, customLeaf, resource)).type.toBe<
    Effect.Effect<boolean, CustomPredicateError, CustomPredicate>
  >();
});

test("a signature read answers the signatures and can fail for a missing resource id", () => {
  expect(readLeaf("evaluate", subject, signatureLeaf, resource)).type.toBe<
    Effect.Effect<ReadonlyArray<Signature>, MissingResourceId | SignatureHistoryUnavailable, SignatureHistory>
  >();
});
