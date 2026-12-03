/**
 * Type-level drift canary for `effect/ui`, which is `@stability unstable`: the sibling of
 * `v4-ui-smoke.test.ts` for what only the compiler decides (ADR-QD-230). No deliberate compile error
 * lives here, because `tsconfig.test.json` also compiles every `*.tst.ts`.
 */
import * as Schema from "effect/Schema";
import { expect, test } from "tstyche";
import { Component, Query, UiSchema } from "effect/ui";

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
