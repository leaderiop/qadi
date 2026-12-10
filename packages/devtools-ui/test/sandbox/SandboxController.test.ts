/**
 * The sandbox controller over a stub seam: what it asks of a binding and what it answers (ADR-QD-248, BEH-QD-1033,
 * BEH-QD-1036, INV-QD-501).
 *
 * The stub records the entries it is handed, so a guard is run in the layer the controller built, exactly as a
 * binding would run it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import { GatePolicy, currentSubjectLayer, evaluate, gateKeyOf, gte, hasAttribute, hasRole, makeSubject, permission, role } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject, Hold, PortFault, makeDockModel } from "@qadi/devtools";
import { makeSandboxController } from "../../src/sandbox/SandboxController.ts";
import { stubSeam } from "../support/stubSeam.ts";
import type { StubSeam } from "../support/stubSeam.ts";
import type { SandboxCommandResult } from "../../src/sandbox/Sandbox.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const doc = { id: "doc-1" };
const editPolicy = hasRole("editor");
const editKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: editPolicy }), doc));
const done: SandboxCommandResult = { _tag: "Done" };

/** A controller over `stub` (or over no seam) and the model it reads. */
const controllerOver = (stub: StubSeam | undefined) =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    const controller = yield* makeSandboxController({ model, seam: stub?.seam });
    return { model, controller };
  });

/** `policy` asked in the layer the controller last entered, as a binding asks it: the entry's subject is the current one. */
const askedIn = (stub: StubSeam, policy: Policy) => {
  const { layer, subject } = lastEntry(stub);
  return evaluate(policy, { resource: doc, action: "edit" }).pipe(Effect.provide(Layer.merge(layer, currentSubjectLayer(subject))));
};

const lastEntry = (stub: StubSeam) => {
  const entry = stub.entries.at(-1);
  if (entry === undefined) throw new Error("the seam was never entered");
  return entry;
};

describe("start", () => {
  it.effect("enters the page's own subject on fixtures, once, and answers Done", () =>
    Effect.gen(function* () {
      const own = makeSubject({ id: "page-user" });
      const stub = stubSeam(own);
      const { controller } = yield* controllerOver(stub);

      assert.deepStrictEqual(yield* controller.start(), done);
      assert.strictEqual(stub.entries.length, 1);
      assert.strictEqual(lastEntry(stub).subject, own);
      // Starting again changes nothing: the sandbox is already the page's own.
      assert.deepStrictEqual(yield* controller.start(), done);
      assert.strictEqual(stub.entries.length, 1);
    }),
  );

  it.effect("is refused with no seam, and with no subject to be", () =>
    Effect.gen(function* () {
      const bare = yield* controllerOver(undefined);
      assert.deepStrictEqual(yield* bare.controller.start(), { _tag: "Refused", reason: "NoBinding" });

      for (const reason of ["SubjectUnknown", "KeyOnly"] as const) {
        const stub = stubSeam(reason);
        const { controller } = yield* controllerOver(stub);
        assert.deepStrictEqual(yield* controller.start(), { _tag: "Refused", reason });
        assert.strictEqual(stub.entries.length, 0);
      }
    }),
  );

  it.effect("is refused with the binding's reason when it cannot key the subject, and leaves nothing started", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      stub.refuse("KeyNotMinted");
      const { controller } = yield* controllerOver(stub);

      assert.deepStrictEqual(yield* controller.start(), { _tag: "Refused", reason: "KeyNotMinted" });
      assert.deepStrictEqual(yield* controller.setSource({ _tag: "Fixtures" }), { _tag: "Refused", reason: "NotStarted" });
      assert.strictEqual(stub.leaves(), 0);
    }),
  );
});

describe("the commands after a start", () => {
  it.effect("every command is refused until the sandbox is started, and enters nothing", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      const notStarted: SandboxCommandResult = { _tag: "Refused", reason: "NotStarted" };

      assert.deepStrictEqual(yield* controller.setSubject(CandidateSubject.NoRole()), notStarted);
      assert.deepStrictEqual(yield* controller.setSource({ _tag: "Fixtures" }), notStarted);
      assert.deepStrictEqual(yield* controller.hold(editKey, Hold.Pending()), notStarted);
      assert.deepStrictEqual(yield* controller.release(editKey), notStarted);
      assert.strictEqual(stub.entries.length, 0);
    }),
  );

  it.effect("a subject is entered as the candidate's subject, and a refused entry keeps the sandbox as it was", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();

      assert.deepStrictEqual(yield* controller.setSubject(CandidateSubject.Role({ role: editorRole })), done);
      assert.strictEqual(lastEntry(stub).subject.id, "role:editor");

      stub.refuse("SubjectRefused");
      assert.deepStrictEqual(yield* controller.setSubject(CandidateSubject.NoRole()), { _tag: "Refused", reason: "SubjectRefused" });
      stub.refuse(undefined);
      // The next change builds on the role subject, not the one that was refused.
      yield* controller.setSource({ _tag: "Fixtures" });
      assert.strictEqual(lastEntry(stub).subject.id, "role:editor");
    }),
  );

  it.effect("a hold rebuilds the layer, holds the question until it is released, and a release rebuilds nothing", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* controller.hold(editKey, Hold.Pending());
      const entered = stub.entries.length;

      const ask = askedIn(stub, editPolicy);
      const fiber = yield* Effect.forkChild(ask);
      yield* TestClock.adjust("1 hour");
      assert.isUndefined(fiber.pollUnsafe(), "a held question settled");

      assert.deepStrictEqual(yield* controller.release(editKey), done);
      assert.strictEqual((yield* Fiber.join(fiber))._tag, "Allow");
      assert.strictEqual(stub.entries.length, entered, "a release rebuilt the layer");
    }),
  );

  it.effect("a Rechecking hold asks the binding to re-ask its question once, after the first ask began", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* controller.hold(editKey, Hold.Rechecking());
      assert.deepStrictEqual(stub.reasks, []);

      const ask = askedIn(stub, editPolicy);
      assert.strictEqual((yield* ask)._tag, "Allow");
      assert.deepStrictEqual(stub.reasks, [editKey]);
      // A later ask is the held one, and asks for no further re-ask.
      const second = yield* Effect.forkChild(ask);
      yield* TestClock.adjust("1 hour");
      assert.isUndefined(second.pollUnsafe());
      assert.deepStrictEqual(stub.reasks, [editKey]);
    }),
  );

  it.effect("a Pending hold asks for no re-ask", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* controller.hold(editKey, Hold.Pending());
      yield* Effect.forkChild(askedIn(stub, editPolicy));
      yield* TestClock.adjust("1 hour");
      assert.deepStrictEqual(stub.reasks, []);
    }),
  );

  it.effect("a fault armed while the sandbox is on is entered at once, and the sandbox's guards read it", () =>
    Effect.gen(function* () {
      const stub = stubSeam(makeSubject({ id: "alice" }));
      const { controller, model } = yield* controllerOver(stub);
      yield* controller.start();
      const clearance = hasAttribute("clearance", gte(1));
      const run = () => askedIn(stub, clearance).pipe(Effect.result);
      assert.isTrue(Result.isSuccess(yield* run()));

      const before = stub.entries.length;
      model.faults.arm("AttributeResolver", PortFault.Fail());
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      assert.strictEqual(stub.entries.length, before + 1);
      assert.isTrue(Result.isFailure(yield* run()));
    }),
  );
});
