import { assert, describe, it } from "@effect/vitest";
import { anonymous, encodeAuthSubject, makeSubject, SubjectKey, subjectKeyOf } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import {
  currentSubjectState,
  QadiSubject,
  qadiReads,
  SetSubject,
  setSubjectLayer,
  SubjectState,
  subjectInitialValue,
} from "../src/Subject.ts";

const ATTRIBUTE_SENTINEL = "sentinel-attribute-value";

const keyOf = (digit: string): SubjectKey => Schema.decodeUnknownSync(SubjectKey)(`u1#${digit.repeat(43)}`);

const alice = makeSubject({ id: "alice", attributes: { secret: ATTRIBUTE_SENTINEL } });

const stateOf = (key: SubjectKey, subject: AuthSubject): SubjectState => ({
  key,
  subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(subject)))),
});

const Messages = UiSchema.TaggedEnum({ Switched: {} });

/** Reads the subject and, when its button is pressed, switches to `next`. */
const readerOf = (next: NonNullable<SubjectState>) =>
  Component.define({
    name: "SubjectReader",
    model: Schema.Number,
    message: Messages,
    reads: qadiReads,
  }).make({
    init: () => 0,
    update: {
      Switched: ($) => $.run(SetSubject.make(next)),
    },
    view: (h) => h.el("span").children(`key=${h.reads.qadiSubject?.key ?? "none"}`),
  });

const host = (state: SubjectState) =>
  setSubjectLayer.pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

const NEXT = { key: keyOf("B"), subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(alice)))) };

describe("SubjectState", () => {
  it("SubjectState accepts undefined, the subject not yet known", () => {
    assert.isTrue(Schema.is(SubjectState)(undefined));
  });

  it("SubjectState refuses a key that is not a subject key", () => {
    assert.isFalse(Schema.is(SubjectState)({ key: "nobody", subject: Option.none() }));
  });
});

describe("the subject, read through qadiReads and written by SetSubject", () => {
  it("is shared under the name qadi/Subject", () => {
    assert.strictEqual(QadiSubject.name, "qadi/Subject");
  });

  it.effect("a component reading qadiReads renders the key subjectInitialValue seeded", () =>
    Effect.gen(function* () {
      const root = yield* TestHost.mount(readerOf(NEXT), {});
      yield* TestHost.settle;
      assert.strictEqual(root.text(), `key=${keyOf("A")}`);
    }).pipe(Effect.scoped, Effect.provide(host(stateOf(keyOf("A"), alice)))),
  );

  it.effect("SetSubject switches every reader to the new key", () =>
    Effect.gen(function* () {
      const root = yield* TestHost.mount(readerOf(NEXT), {});
      yield* TestHost.settle;
      root.send(Messages.Switched());
      yield* TestHost.settle;
      assert.strictEqual(root.text(), `key=${keyOf("B")}`);
      assert.deepStrictEqual(yield* currentSubjectState, NEXT);
    }).pipe(Effect.scoped, Effect.provide(host(stateOf(keyOf("A"), alice)))),
  );

  it.effect("the message log shows SetSubject's subject redacted, never an attribute", () =>
    Effect.gen(function* () {
      const root = yield* TestHost.mount(readerOf(NEXT), {});
      yield* TestHost.settle;
      root.send(Messages.Switched());
      yield* TestHost.settle;
      const logged = JSON.stringify(root.log());
      assert.include(logged, "qadi/SetSubject");
      assert.notInclude(logged, ATTRIBUTE_SENTINEL);
      assert.include(logged, "redacted");
    }).pipe(Effect.scoped, Effect.provide(host(stateOf(keyOf("A"), alice)))),
  );

  it.effect("the logged-out subject is anonymous with its own key, a known state", () =>
    Effect.gen(function* () {
      const anonymousKey = yield* subjectKeyOf(anonymous);
      const aliceKey = yield* subjectKeyOf(alice);
      assert.notStrictEqual(anonymousKey, aliceKey);
      return anonymousKey;
    }).pipe(
      Effect.provide(Digest.layerWebCrypto),
      Effect.flatMap((anonymousKey) =>
        Effect.gen(function* () {
          const root = yield* TestHost.mount(readerOf(NEXT), {});
          yield* TestHost.settle;
          assert.strictEqual(root.text(), `key=${anonymousKey}`);
          assert.notInclude(root.text(), "none");
        }).pipe(Effect.scoped, Effect.provide(host(stateOf(anonymousKey, anonymous)))),
      ),
    ),
  );

  it.effect("a subject state of undefined reads as undefined, not yet known", () =>
    Effect.gen(function* () {
      const root = yield* TestHost.mount(readerOf(NEXT), {});
      yield* TestHost.settle;
      assert.strictEqual(root.text(), "key=none");
      assert.isUndefined(yield* currentSubjectState);
    }).pipe(Effect.scoped, Effect.provide(host(undefined))),
  );

  it.effect("setting the state already held changes no key", () =>
    Effect.gen(function* () {
      const held = stateOf(keyOf("A"), alice);
      const same = readerOf({ key: keyOf("A"), subject: Option.some(Redacted.make(Result.getOrThrow(encodeAuthSubject(alice)))) });
      const root = yield* TestHost.mount(same, {});
      yield* TestHost.settle;
      const before = root.text();
      root.send(Messages.Switched());
      yield* TestHost.settle;
      assert.strictEqual(root.text(), before);
      assert.strictEqual((yield* currentSubjectState)?.key, held?.key);
    }).pipe(Effect.scoped, Effect.provide(host(stateOf(keyOf("A"), alice)))),
  );
});
