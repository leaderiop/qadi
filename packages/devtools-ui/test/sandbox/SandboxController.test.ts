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
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import { GatePolicy, gateKeyOf, gte, hasAttribute, hasRole, makeSubject, permission, role } from "@qadi/core";
import { CandidateSubject, Grant, Hold, PortFault, grantsOf, makeDockModel, sandboxText } from "@qadi/devtools";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import type { CapturedAnswers } from "@qadi/devtools";
import { makeSandboxController } from "../../src/sandbox/SandboxController.ts";
import { askedIn, doc, lastEntry } from "../support/askedIn.ts";
import { stubSeam } from "../support/stubSeam.ts";
import type { StubSeam } from "../support/stubSeam.ts";
import type { SandboxCommandResult } from "../../src/sandbox/Sandbox.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const editPolicy = hasRole("editor");
const editKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: editPolicy }), doc));
const done: SandboxCommandResult = { _tag: "Done" };

/** A controller over `stub` (or over no seam) and the model it reads. */
const controllerOver = (stub: StubSeam | undefined, operator?: string) =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    const controller = yield* makeSandboxController({ model, seam: stub?.seam, operator });
    return { model, controller };
  });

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

  it.effect("refuses `Another subject` with no subject chosen, never starting as the page's own, and announces nothing", () =>
    Effect.gen(function* () {
      const stub = stubSeam(makeSubject({ id: "page-user" }));
      const { controller } = yield* controllerOver(stub);
      const heard: Array<string> = [];
      controller.events((event) => heard.push(event._tag));

      assert.deepStrictEqual(yield* controller.start({ decide: "Another" }), { _tag: "Refused", reason: "NoSubjectChosen" });
      assert.deepStrictEqual(yield* controller.start({ decide: "Another", source: { _tag: "Fixtures" } }), { _tag: "Refused", reason: "NoSubjectChosen" });
      assert.strictEqual(stub.entries.length, 0);
      assert.isUndefined(controller.state.getSnapshot().sandbox);
      assert.deepStrictEqual(heard, []);

      // The same press with a subject chosen starts as that subject, and `Yourself` with none starts as the page's own.
      const dana = makeSubject({ id: "dana" });
      assert.deepStrictEqual(yield* controller.start({ decide: "Another", subject: CandidateSubject.Typed({ subject: dana }) }), done);
      assert.strictEqual(lastEntry(stub).subject, dana);
      assert.isFalse(controller.state.getSnapshot().sandbox?.asYourself);
      yield* controller.reset();
      assert.deepStrictEqual(yield* controller.start({ decide: "Yourself" }), done);
      assert.isTrue(controller.state.getSnapshot().sandbox?.asYourself);
    }),
  );

  it.effect("decides as the chosen subject and its pin label, and starts without a page subject when one is chosen", () =>
    Effect.gen(function* () {
      const stub = stubSeam("KeyOnly");
      const { controller } = yield* controllerOver(stub);
      const dana = makeSubject({ id: "dana" });

      assert.deepStrictEqual(yield* controller.start({ subject: CandidateSubject.Typed({ subject: dana }), pin: "dana edits" }), done);
      assert.strictEqual(lastEntry(stub).subject, dana);
      const sandbox = controller.state.getSnapshot().sandbox;
      assert.isFalse(sandbox?.asYourself);
      assert.strictEqual(sandbox?.pin, "dana edits");
    }),
  );

  it.effect("refuses a chosen directory subject without the who-can grant, entering nothing", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller, model } = yield* controllerOver(stub);
      const directory = CandidateSubject.Directory({ subject: makeSubject({ id: "dana" }), seenInLog: false });

      assert.deepStrictEqual(yield* controller.start({ subject: directory }), { _tag: "Refused", reason: "DirectoryNotGranted" });
      assert.strictEqual(stub.entries.length, 0);
      model.configure({ grants: grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted())) });
      assert.deepStrictEqual(yield* controller.start({ subject: directory }), done);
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

describe("decideAsYourself", () => {
  it.effect("is refused until started, returns to the page's own subject in a fresh entry once, and does nothing when it already is", () =>
    Effect.gen(function* () {
      const own = makeSubject({ id: "page-user" });
      const stub = stubSeam(own);
      const { controller } = yield* controllerOver(stub);
      assert.deepStrictEqual(yield* controller.decideAsYourself(), { _tag: "Refused", reason: "NotStarted" });

      yield* controller.start();
      assert.deepStrictEqual(yield* controller.decideAsYourself(), done);
      assert.strictEqual(stub.entries.length, 1, "deciding as yourself while it already does rebuilt the override");

      yield* controller.setSubject(CandidateSubject.NoRole(), "a pin");
      assert.deepStrictEqual(yield* controller.decideAsYourself(), done);
      assert.strictEqual(stub.entries.length, 3);
      assert.strictEqual(lastEntry(stub).subject, own);
      const sandbox = controller.state.getSnapshot().sandbox;
      assert.isTrue(sandbox?.asYourself);
      assert.isUndefined(sandbox?.pin);
    }),
  );

  it.effect("says the switch once", () =>
    Effect.gen(function* () {
      const { controller } = yield* controllerOver(stubSeam());
      const heard: Array<string> = [];
      controller.events((event) => heard.push(event._tag));
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.NoRole());
      yield* controller.decideAsYourself();

      assert.deepStrictEqual(heard, ["Started", "Switched", "Switched"]);
    }),
  );
});

describe("view-as", () => {
  const dana = makeSubject({ id: "dana", roles: ["editor"] });
  const directory = CandidateSubject.Directory({ subject: dana, seenInLog: false });
  const granted = grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted()));

  it.effect("a directory subject is refused without the who-can grant and accepted with it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller, model } = yield* controllerOver(stub);
      yield* controller.start();
      const entered = stub.entries.length;

      assert.deepStrictEqual(yield* controller.setSubject(directory), { _tag: "Refused", reason: "DirectoryNotGranted" });
      assert.strictEqual(stub.entries.length, entered, "a refused directory subject entered the binding");
      assert.isTrue(controller.state.getSnapshot().sandbox?.asYourself);

      model.configure({ grants: granted });
      assert.deepStrictEqual(yield* controller.setSubject(directory), done);
      assert.strictEqual(lastEntry(stub).subject.id, "dana");
      assert.strictEqual(controller.state.getSnapshot().sandbox?.subject, directory);
    }),
  );

  it.effect("every other candidate is accepted without the grant, and a pin's label words its phrase", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();
      for (const candidate of [CandidateSubject.Role({ role: editorRole }), CandidateSubject.NoRole(), CandidateSubject.Typed({ subject: dana })]) {
        assert.deepStrictEqual(yield* controller.setSubject(candidate), done);
      }
      assert.deepStrictEqual(yield* controller.setSubject(CandidateSubject.Typed({ subject: dana }), "dana edits"), done);
      const sandbox = controller.state.getSnapshot().sandbox;
      assert.strictEqual(sandbox === undefined ? undefined : sandboxText.banner(sandbox, undefined).detail, " — as dana (pin: dana edits), on fixtures");
      // The next choice carries no pin: the label belongs to the choice and not to the sandbox.
      yield* controller.setSubject(CandidateSubject.Typed({ subject: dana }));
      assert.isUndefined(controller.state.getSnapshot().sandbox?.pin);
    }),
  );

  it.effect("withdrawing the who-can grant ends a sandbox deciding as a directory subject, once, and says so", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller, model } = yield* controllerOver(stub);
      model.configure({ grants: granted });
      const events: Array<string> = [];
      controller.events((event) => events.push(event._tag));
      yield* controller.start();
      yield* controller.setSubject(directory);
      events.length = 0;
      const leaves = stub.leaves();

      model.configure({});
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      assert.isUndefined(controller.state.getSnapshot().sandbox);
      assert.deepStrictEqual(events, ["Withdrawn"]);
      assert.strictEqual(stub.leaves(), leaves + 1);
      // A second change of the grants finds nothing to end.
      model.configure({ grants: granted });
      model.configure({});
      yield* Effect.yieldNow;
      assert.deepStrictEqual(events, ["Withdrawn"]);
    }),
  );

  it.effect("a withdrawal leaves a sandbox deciding as any other subject on", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller, model } = yield* controllerOver(stub);
      model.configure({ grants: granted });
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));

      model.configure({});
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      assert.isDefined(controller.state.getSnapshot().sandbox);
      assert.strictEqual(stub.leaves(), 0);
    }),
  );

  it.effect("every lane entry's origin names the subject's phrase and the operator the mount gave, or `this page`", () =>
    Effect.gen(function* () {
      for (const operator of ["alice", undefined] as const) {
        const stub = stubSeam();
        const { controller, model } = yield* controllerOver(stub, operator);
        yield* controller.start();
        yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
        yield* askedIn(stub, editPolicy);
        const row = model.sandboxLane.getSnapshot().at(-1);
        assert.strictEqual(row?.origin.subjectPhrase, "any subject holding role editor");
        assert.strictEqual(row?.origin.operator, operator ?? "this page");
      }
    }),
  );

  it.effect("each switch builds a fresh layer for the new subject, and no evaluation id repeats across the switch", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller, model } = yield* controllerOver(stub);
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Typed({ subject: makeSubject({ id: "alice", roles: ["editor"] }) }));
      const alice = lastEntry(stub);
      assert.strictEqual((yield* askedIn(stub, editPolicy))._tag, "Allow");
      yield* controller.setSubject(CandidateSubject.Typed({ subject: makeSubject({ id: "bob" }) }));
      const bob = lastEntry(stub);
      assert.notStrictEqual(bob.layer, alice.layer);
      assert.strictEqual(bob.subject.id, "bob");
      assert.strictEqual((yield* askedIn(stub, editPolicy))._tag, "Deny");
      const ids = model.sandboxLane.getSnapshot().map((row) => row.entry.evaluationId);
      assert.strictEqual(ids.length, 2);
      assert.strictEqual(new Set(ids).size, 2, "two lane entries share an evaluation id");
    }),
  );
});

describe("the snapshot a sandbox answers from", () => {
  const captureA: CapturedAnswers = Object.create(null);
  const captureB: CapturedAnswers = Object.create(null);

  it.effect("is stamped when the dock first holds it, kept for the same capture, restamped for another and gone with fixtures", () =>
    Effect.gen(function* () {
      const { controller } = yield* controllerOver(stubSeam());
      const heard: Array<unknown> = [];
      controller.events((event) => heard.push(event._tag === "Switched" ? event.capturedAt : event._tag));
      assert.deepStrictEqual(controller.state.getSnapshot(), { sandbox: undefined, capturedAt: undefined });

      yield* TestClock.adjust("5 seconds");
      yield* controller.start({ source: { _tag: "Snapshot", answers: captureA } });
      assert.strictEqual(controller.state.getSnapshot().capturedAt, 5_000);

      yield* TestClock.adjust("4 seconds");
      yield* controller.setSource({ _tag: "Snapshot", answers: captureA });
      assert.strictEqual(controller.state.getSnapshot().capturedAt, 5_000);
      yield* controller.setSource({ _tag: "Snapshot", answers: captureB });
      assert.strictEqual(controller.state.getSnapshot().capturedAt, 9_000);
      yield* controller.setSource({ _tag: "Fixtures" });
      assert.isUndefined(controller.state.getSnapshot().capturedAt);
      assert.deepStrictEqual(heard, ["Started", 5_000, 9_000, undefined]);
    }),
  );

  it.effect("starts on fixtures with no stamp, and a fixtures start stamps nothing a later snapshot reuses", () =>
    Effect.gen(function* () {
      const { controller } = yield* controllerOver(stubSeam());
      yield* controller.start();
      assert.isUndefined(controller.state.getSnapshot().capturedAt);
      yield* TestClock.adjust("2 seconds");
      yield* controller.setSource({ _tag: "Snapshot", answers: captureA });
      assert.strictEqual(controller.state.getSnapshot().capturedAt, 2_000);
    }),
  );
});

describe("what the controller tells the announcer", () => {
  it.effect("says each end once, nothing for a reset with no sandbox and nothing when the scope closes", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const model = yield* makeDockModel();
      const scope = yield* Scope.make();
      const controller = yield* makeSandboxController({ model, seam: stub.seam }).pipe(Scope.provide(scope));
      const heard: Array<string> = [];
      controller.events((event) => heard.push(event._tag));

      assert.deepStrictEqual(yield* controller.reset(), done);
      assert.deepStrictEqual(heard, []);
      yield* controller.start();
      assert.deepStrictEqual(yield* controller.reset(), done);
      assert.deepStrictEqual(heard, ["Started", "Reset"]);

      yield* controller.start();
      yield* Scope.close(scope, Exit.void);
      assert.deepStrictEqual(heard, ["Started", "Reset", "Started"]);
      assert.isUndefined(controller.state.getSnapshot().sandbox);
    }),
  );

  it.effect("says a command that was refused to no one, and a listener removed hears nothing more", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      const heard: Array<unknown> = [];
      const off = controller.events((event) => heard.push(event));
      yield* controller.start();
      assert.strictEqual(heard.length, 1);

      stub.refuse("SubjectRefused");
      yield* controller.setSubject(CandidateSubject.NoRole());
      yield* controller.setSource({ _tag: "Fixtures" });
      assert.strictEqual(heard.length, 1);
      stub.refuse(undefined);

      off();
      yield* controller.setSubject(CandidateSubject.NoRole());
      assert.strictEqual(heard.length, 1);
    }),
  );

  it.effect("says a hold once it took, and a release only for a key that was held", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      const heard: Array<unknown> = [];
      controller.events((event) => heard.push(event));
      yield* controller.start();
      heard.length = 0;

      const hold = Hold.Pending();
      yield* controller.hold(editKey, hold);
      assert.deepStrictEqual(heard, [{ _tag: "Held", key: editKey, hold }]);
      heard.length = 0;
      yield* controller.release("not-held");
      assert.deepStrictEqual(heard, []);
      yield* controller.release(editKey);
      assert.deepStrictEqual(heard, [{ _tag: "Released", key: editKey }]);
    }),
  );

  it.effect("keeps the sandbox on through the binding's own notices of a rebuild, and ends it when the binding ends it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      const heard: Array<string> = [];
      controller.events((event) => heard.push(event._tag));
      yield* controller.start();
      yield* controller.setSource({ _tag: "Fixtures" });
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      assert.isDefined(controller.state.getSnapshot().sandbox);

      stub.endByPage();
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      assert.isUndefined(controller.state.getSnapshot().sandbox);
      assert.deepStrictEqual(heard, ["Started", "Switched", "Ended"]);
    }),
  );

  it.effect("stops listening to the binding, the faults and the grants once the sandbox ends", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller, model } = yield* controllerOver(stub);
      const heard: Array<string> = [];
      controller.events((event) => heard.push(event._tag));
      yield* controller.start();
      yield* controller.reset();
      const entered = stub.entries.length;

      model.faults.arm("AttributeResolver", PortFault.Fail());
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      stub.endByPage();
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      assert.strictEqual(stub.entries.length, entered);
      assert.deepStrictEqual(heard, ["Started", "Reset"]);
    }),
  );
});

describe("what an end leaves behind", () => {
  it.effect("a hold on a key held in an earlier run is a hold again, and its first ask is rechecked again", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* controller.hold(editKey, Hold.Rechecking());
      assert.strictEqual((yield* askedIn(stub, editPolicy))._tag, "Allow");
      assert.deepStrictEqual(stub.reasks, [editKey]);
      yield* controller.reset();

      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* controller.hold(editKey, Hold.Rechecking());
      assert.strictEqual((yield* askedIn(stub, editPolicy))._tag, "Allow");
      assert.deepStrictEqual(stub.reasks, [editKey, editKey]);

      yield* controller.reset();
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* controller.hold(editKey, Hold.Pending());
      const held = yield* Effect.forkChild(askedIn(stub, editPolicy));
      yield* TestClock.adjust("1 hour");
      assert.isUndefined(held.pollUnsafe(), "the earlier run's open latch answered a new hold");
    }),
  );

  it.effect("a question already answered is rechecked when a Rechecking hold is placed after it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const { controller } = yield* controllerOver(stub);
      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      assert.strictEqual((yield* askedIn(stub, editPolicy))._tag, "Allow");

      yield* controller.hold(editKey, Hold.Rechecking());
      assert.strictEqual((yield* askedIn(stub, editPolicy))._tag, "Allow");
      assert.deepStrictEqual(stub.reasks, [editKey]);
    }),
  );
});

describe("yourself, read through the controller", () => {
  it.effect("answers the binding's own subject, or says there is no binding", () =>
    Effect.gen(function* () {
      const own = makeSubject({ id: "page-user" });
      const bound = yield* controllerOver(stubSeam(own));
      assert.deepStrictEqual(bound.controller.yourself(), Result.succeed(own));
      const bare = yield* controllerOver(undefined);
      assert.deepStrictEqual(bare.controller.yourself(), Result.fail("NoBinding"));
    }),
  );

  it.effect("a command that needs a started sandbox is refused NotStarted when there is no binding either", () =>
    Effect.gen(function* () {
      const bare = yield* controllerOver(undefined);
      assert.deepStrictEqual(yield* bare.controller.decideAsYourself(), { _tag: "Refused", reason: "NotStarted" });
      assert.deepStrictEqual(yield* bare.controller.reset(), done);
    }),
  );
});

