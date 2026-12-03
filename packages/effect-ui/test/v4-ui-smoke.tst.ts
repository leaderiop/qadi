/**
 * Type-level drift canary for `effect/ui`, which is `@stability unstable`: the sibling of
 * `v4-ui-smoke.test.ts` for what only the compiler decides (ADR-QD-230). No deliberate compile error
 * lives here, because `tsconfig.test.json` also compiles every `*.tst.ts`.
 */
import * as Schema from "effect/Schema";
import * as Atom from "effect/reactivity/Atom";
import { expect, test } from "tstyche";
import { Command, Component, Query, UiAtom, UiSchema } from "effect/ui";

class Row extends Query.Service<Row>()("smoke/Row", {
  args: { subject: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

const Message = UiSchema.TaggedEnum({ Noop: {} });

test("a queryMany entry takes restore: false and refuses dropPrevious, which only a query entry takes", () => {
  // The twins: the same call without `dropPrevious`, and `dropPrevious` on the single `query` entry.
  expect(Component.define).type.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    queries: { rows: { queryMany: Row, args: () => [{ subject: "a" }], restore: false } },
  });
  expect(Component.define).type.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    queries: { row: { query: Row, args: () => ({ subject: "a" }), restore: false, dropPrevious: true } },
  });
  expect(Component.define).type.not.toBeCallableWith({
    name: "Page",
    model: Schema.Number,
    message: Message,
    queries: { rows: { queryMany: Row, args: () => [{ subject: "a" }], restore: false, dropPrevious: true } },
  });
});

test("UiAtom.share of a read-only atom returns a Shared with no set, which a writable atom's Writable has", () => {
  const writable = Atom.make("subject");
  const readOnly = Atom.readable((get) => get(writable));
  const shared = UiAtom.share(readOnly, { name: "smoke/ReadOnly" });
  expect(shared).type.not.toHaveProperty("set");
  expect(shared).type.toHaveProperty("refresh");
  // The twin: the same call on the writable atom keeps `set`, so the absence above is the read-only atom's.
  expect(UiAtom.share(writable, { name: "smoke/Writable" })).type.toHaveProperty("set");
});

/** A mutation that lists the query it changes: `invalidates` is a function of the args that returns targets. */
class Change extends Command.Service<Change>()("smoke/Change", { args: {}, invalidates: () => [Row] }) {}

test("Query.invalidatesEntry takes a run that lists a query, the query and that query's args", () => {
  expect(Query.invalidatesEntry).type.toBeCallableWith(Change.make({}), Row, { subject: "a" });
  expect(Query.invalidatesEntry).type.toBeCallableWith({ invalidates: [Row] }, Row, { subject: "a" });
});

test("Component.KeyedResults is what a queryMany entry's results are read through, and it has get", () => {
  expect<Component.KeyedResults<typeof Row>>().type.toHaveProperty("get");
});
