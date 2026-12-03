/**
 * Type pins for the entry constructors (BEH-QD-892): a decision entry needs the subject in `reads`,
 * takes only a projected resource of its own policy, and a `queryMany` entry takes no `dropPrevious`.
 *
 * `decision`, `decisions` and `Component.define` return plain values, so each negative pin is bare
 * (AGENTS.md section 6) and is paired with the same call made valid.
 */
import { definePolicies, hasRole } from "@qadi/core";
import type { PolicyRefOf, Resource, ResourceWire } from "@qadi/core";
import * as Schema from "effect/Schema";
import { expect, test } from "tstyche";
import { Component, UiSchema } from "effect/ui";
import { decision, decisions, qadiReads, QadiDecision } from "../src/index.ts";
import type * as Root from "../src/index.ts";
import type { DecisionArgs, ProjectedResource } from "../src/index.ts";
import type { DecisionEntry, DecisionsEntry } from "../src/Asking.ts";

const catalog = definePolicies({ readDoc: hasRole("editor"), adminOnly: hasRole("admin") });
const readDoc = catalog.ref("readDoc");

const Message = UiSchema.TaggedEnum({ Noop: {} });

declare const full: Resource;
declare const forReadDoc: ProjectedResource<PolicyRefOf<"readDoc">>;
declare const forAdminOnly: ProjectedResource<PolicyRefOf<"adminOnly">>;

test("decision refuses a component whose reads lack qadiSubject", () => {
  expect(Component.define).type.not.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    queries: { answer: decision(readDoc) },
  });
  // The twin: the same component listing `qadiReads`.
  expect(Component.define).type.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    reads: qadiReads,
    queries: { answer: decision(readDoc) },
  });
});

test("the resource builder refuses a full Resource and takes a ProjectedResource", () => {
  expect(decision).type.not.toBeCallableWith(readDoc, { resource: () => full });
  // The twin: the same call with a projection made for this policy.
  expect(decision).type.toBeCallableWith(readDoc, { resource: () => forReadDoc });
});

test("a projection made for one policy is refused for another", () => {
  expect(decision).type.not.toBeCallableWith(readDoc, { resource: () => forAdminOnly });
  // The twin: the projection made for the policy asked.
  expect(decision).type.toBeCallableWith(readDoc, { resource: () => forReadDoc });
});

test("decisions takes no dropPrevious, which a decision entry sets", () => {
  expect(Component.define).type.not.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    reads: qadiReads,
    queries: { rows: { ...decisions(readDoc, { resources: () => [forReadDoc] }), dropPrevious: true } },
  });
  // The twin: the entry as `decisions` returns it.
  expect(Component.define).type.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    reads: qadiReads,
    queries: { rows: decisions(readDoc, { resources: () => [forReadDoc] }) },
  });
});

test("an entry's args hold exactly subject, policy and resource", () => {
  expect<keyof DecisionArgs>().type.toBe<"subject" | "policy" | "resource">();
  expect<ReturnType<DecisionEntry<unknown, unknown>["args"]>>().type.toBe<DecisionArgs | undefined>();
  expect<ReturnType<DecisionsEntry<unknown, unknown>["args"]>>().type.toBe<ReadonlyArray<DecisionArgs>>();
});

test("the package's exports that build a QadiDecision entry are exactly decision and decisions", () => {
  type BuildsEntry<K extends keyof typeof Root> = (typeof Root)[K] extends (...args: never) => infer R
    ? R extends { readonly query: typeof QadiDecision } | { readonly queryMany: typeof QadiDecision }
      ? K
      : never
    : never;
  type Builders = { [K in keyof typeof Root]: BuildsEntry<K> }[keyof typeof Root];
  expect<Builders>().type.toBe<"decision" | "decisions">();
});

test("a plain wire object is no projection, and a projection is a wire object", () => {
  expect<ResourceWire>().type.not.toBeAssignableTo<ProjectedResource<PolicyRefOf<"readDoc">>>();
  expect<ProjectedResource<PolicyRefOf<"readDoc">>>().type.not.toBeAssignableTo<ProjectedResource<PolicyRefOf<"adminOnly">>>();
  // The twins: a projection for its own policy, and as the plain wire object.
  expect<ProjectedResource<PolicyRefOf<"readDoc">>>().type.toBeAssignableTo<ProjectedResource<PolicyRefOf<"readDoc">>>();
  expect<ProjectedResource<PolicyRefOf<"readDoc">>>().type.toBeAssignableTo<ResourceWire>();
});
