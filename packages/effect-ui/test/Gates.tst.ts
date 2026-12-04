/**
 * Type pins for `Can` and `Cannot` (BEH-QD-894): `Can`'s `render` cannot be written without
 * `allowed` and `Cannot`'s cannot be written without `denied`, and the subject the parts hand over
 * is the shared `SubjectState`.
 *
 * `render` returns a plain value, so a negative pin is bare (AGENTS.md section 6) and is paired with
 * the same call given the arm. A component's props are not generic per instance, so a projection
 * for any policy is accepted: the tie between a projection and its policy holds for `decision` and
 * `decisions` only.
 */
import type { DecisionResult, DecisionUnavailable, PolicyRefOf, PolicyRefWire, ResourceWire } from "@qadi/core";
import { expect, test } from "tstyche";
import type { Component } from "effect/ui";
import { Story } from "effect/ui/testing";
import { Can, Cannot } from "../src/index.ts";
import type { ProjectedResource, SubjectState } from "../src/index.ts";

declare const policy: PolicyRefWire;
declare const projection: ProjectedResource<PolicyRefWire>;
declare const forReadDoc: ProjectedResource<PolicyRefOf<"readDoc">>;

const canParts = Story.parts(Can, { props: { policy } });
const cannotParts = Story.parts(Cannot, { props: { policy } });

test("Can's render requires the allowed arm", () => {
  expect(canParts.render).type.not.toBeCallableWith({ denied: () => 1 });
  // The twin: the same call given `allowed`.
  expect(canParts.render).type.toBeCallableWith({ allowed: () => 1, denied: () => 1 });
});

test("Cannot's render requires the denied arm", () => {
  expect(cannotParts.render).type.not.toBeCallableWith({ pending: () => 1 });
  // The twin: the same call given `denied`.
  expect(cannotParts.render).type.toBeCallableWith({ denied: () => 1, pending: () => 1 });
});

test("Cannot's render has no arm for an allow", () => {
  expect(cannotParts.render).type.toBeCallableWith({ denied: () => 1, failed: () => 1 });
  expect(cannotParts.render({ denied: () => 1 })).type.toBe<number | undefined>();
});

test("the parts hand the consumer the result, the subject and render", () => {
  expect(canParts.result).type.toBeAssignableTo<DecisionResult<DecisionUnavailable>>();
  expect(canParts.subject).type.toBe<SubjectState>();
  expect(cannotParts.subject).type.toBe<SubjectState>();
  expect(canParts.render({ allowed: () => 1 })).type.toBe<number | undefined>();
});

test("a gate's resource prop takes a projection made for any one policy", () => {
  expect(projection).type.toBeAssignableTo<NonNullable<Component.Props<typeof Can>["resource"]>>();
  expect(forReadDoc).type.toBeAssignableTo<NonNullable<Component.Props<typeof Can>["resource"]>>();
  expect(forReadDoc).type.toBeAssignableTo<NonNullable<Component.Props<typeof Cannot>["resource"]>>();
});

test("a gate's resource prop is the plain wire form, not a brand the props cannot check", () => {
  expect<Component.Props<typeof Can>["resource"]>().type.toBe<ResourceWire | undefined>();
  expect<Component.Props<typeof Cannot>["resource"]>().type.toBe<ResourceWire | undefined>();
});
