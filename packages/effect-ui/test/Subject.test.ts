import { assert, describe, it } from "@effect/vitest";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { SubjectState } from "../src/index.ts";

describe("SubjectState", () => {
  it("SubjectState accepts undefined, the subject not yet known", () => {
    assert.isTrue(Schema.is(SubjectState)(undefined));
  });

  it("SubjectState refuses a key that is not a subject key", () => {
    assert.isFalse(Schema.is(SubjectState)({ key: "nobody", subject: Option.none() }));
  });
});
