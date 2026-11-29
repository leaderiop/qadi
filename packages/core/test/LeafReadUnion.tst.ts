/**
 * Pins that a read of a leaf typed as a union admits only the interpreters every
 * member admits, so a signature leaf hidden in a union with an attribute leaf
 * still refuses the translator at compile time, and so does one object type whose
 * tag is a union holding the signature tag.
 *
 * The refusal is stated through `paramsOf(readLeaf)`, as `PortAccess.tst.ts`
 * states it, because the read returns an `Effect`; each negative pin has its
 * positive twin with the same subject and only the interpreter changed.
 */
import { expect, test } from "tstyche";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { readLeaf } from "../src/PortAccess.ts";
import type { LeafOf } from "../src/PortDescription.ts";

declare const subject: AuthSubject;
declare const attributeOrSignature: LeafOf["HasAttribute"] | LeafOf["HasSignature"];
declare const attributeOrActed: LeafOf["HasAttribute"] | LeafOf["HasActed"];
declare const attributeOrSignatureTag: Omit<LeafOf["HasAttribute"], "_tag"> &
  Omit<LeafOf["HasSignature"], "_tag"> & { readonly _tag: "HasAttribute" | "HasSignature" };

/** A read's call with its result dropped and its type parameter kept, inferred at the call as a caller's is. */
declare const paramsOf: <A extends ReadonlyArray<unknown>>(
  f: (...args: A) => unknown,
) => (...args: A) => void;

test("a union holding a leaf that refuses the translator admits no translator", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("toPredicate", subject, attributeOrSignature, undefined);
});

test("a union holding a leaf that refuses the translator admits the evaluator", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, attributeOrSignature, undefined);
});

test("a union whose every member admits the translator admits it", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("toPredicate", subject, attributeOrActed, undefined);
});

test("a leaf whose tag may be one that refuses the translator admits no translator", () => {
  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("toPredicate", subject, attributeOrSignatureTag, undefined);
});

test("a leaf whose tag may be one that refuses the translator admits the evaluator", () => {
  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, attributeOrSignatureTag, undefined);
});
