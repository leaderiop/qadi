/**
 * Every way a sandbox ends, through the one `end` (ADR-QD-248, BEH-QD-1038, INV-QD-501, T-126-94).
 *
 * Five paths, one case each: the Reset command, the dock unmounting, the page's `subjectKey` changing, a reload (a fresh
 * mount on a page that held a sandbox), and the controller's scope closing. Each leaves the same state behind: the binding
 * left once, every fault disarmed, a guard that was held settled, and the sandbox not started.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import * as Latch from "effect/Latch";
import * as Option from "effect/Option";
import { vi } from "vitest";
import { GatePolicy, gateKeyOf, hasRole, permission, role } from "@qadi/core";
import { CandidateSubject, Hold, PortFault, makeDockModel } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import type { SandboxCommandResult, SandboxController } from "../../src/sandbox/Sandbox.ts";
import { makeSandboxController } from "../../src/sandbox/SandboxController.ts";
import { inAct } from "../dock/act.ts";
import { askedIn, doc } from "../support/askedIn.ts";
import { mountDock } from "../support/mountDock.ts";
import { stubSeam } from "../support/stubSeam.ts";
import type { StubSeam } from "../support/stubSeam.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const editPolicy = hasRole("editor");
const editKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: editPolicy }), doc));
/** What the controller is, apart from the build marker the live module adds. */
type Built = Omit<SandboxController, "build" | "faults">;
const notStarted: SandboxCommandResult = { _tag: "Refused", reason: "NotStarted" };

/** A started sandbox with a fault armed and a guard held, so an end has something to undo. */
const underWay = (model: DockModel, controller: Built, stub: StubSeam) =>
  Effect.gen(function* () {
    assert.deepStrictEqual(yield* controller.start(), { _tag: "Done" });
    yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
    model.faults.arm("AttributeResolver", PortFault.Fail());
    yield* controller.hold(editKey, Hold.Pending());
    const guard = yield* Effect.forkChild(askedIn(stub, editPolicy));
    yield* Effect.yieldNow;
    assert.isUndefined(guard.pollUnsafe(), "the held guard settled before the sandbox ended");
    assert.strictEqual(HashMap.size(model.faults.getSnapshot()), 1);
    return guard;
  });

/** What every end leaves: the binding left once, no fault armed, the held guard settled, and nothing started. */
const assertEnded = (model: DockModel, controller: Built, stub: StubSeam, guard: Fiber.Fiber<unknown, unknown>) =>
  Effect.gen(function* () {
    assert.strictEqual(stub.leaves(), 1);
    assert.isFalse(stub.seam.active());
    assert.strictEqual(HashMap.size(model.faults.getSnapshot()), 0);
    yield* Fiber.join(guard);
    assert.deepStrictEqual(yield* controller.setSubject(CandidateSubject.NoRole()), notStarted);
  });

describe("every end of a sandbox", () => {
  it.effect("opens every latch before it leaves the binding, so a held ask is released while the override's scope still stands (IN-B-01)", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const model = yield* makeDockModel();
      const controller = yield* makeSandboxController({ model, seam: stub.seam });
      const guard = yield* underWay(model, controller, stub);
      const opened = vi.spyOn(Object.getPrototypeOf(Latch.makeUnsafe(false)), "openUnsafe");
      const left = vi.spyOn(stub.seam, "leave");

      yield* controller.reset();
      yield* Fiber.join(guard);

      assert.strictEqual(opened.mock.calls.length, 1);
      assert.strictEqual(left.mock.calls.length, 1);
      assert.isBelow(opened.mock.invocationCallOrder[0] ?? Infinity, left.mock.invocationCallOrder[0] ?? 0);
      opened.mockRestore();
      left.mockRestore();
    }),
  );

  it.effect("the Reset command ends it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const model = yield* makeDockModel();
      const controller = yield* makeSandboxController({ model, seam: stub.seam });
      const guard = yield* underWay(model, controller, stub);

      assert.deepStrictEqual(yield* controller.reset(), { _tag: "Done" });

      yield* assertEnded(model, controller, stub, guard);
    }),
  );

  it.live("the dock unmounting ends it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const dock = mountDock({ sandboxSeam: stub.seam });
      const guard = yield* underWay(dock.model, dock.sessions.sandbox, stub);

      yield* Effect.promise(() => inAct(() => dock.handle.unmount()));

      yield* assertEnded(dock.model, dock.sessions.sandbox, stub, guard);
    }),
  );

  it.live("the page's subjectKey changing ends it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const dock = mountDock({ subjectKey: "first", sandboxSeam: stub.seam });
      const guard = yield* underWay(dock.model, dock.sessions.sandbox, stub);

      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "second", sandboxSeam: stub.seam })));

      yield* assertEnded(dock.model, dock.sessions.sandbox, stub, guard);
    }),
  );

  it.live("the key the sandbox minted handed as the subjectKey is its own: nothing ends, and the real key coming back ends nothing either", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      let renders = 0;
      const dock = mountDock({ subjectKey: "first", sandboxSeam: stub.seam }, false, (model) => {
        renders += 1;
        return model;
      });
      yield* underWay(dock.model, dock.sessions.sandbox, stub);
      stub.mint("minted");
      const drawn = dock.sessions.sandbox;

      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "minted", sandboxSeam: stub.seam })));

      assert.strictEqual(stub.leaves(), 0);
      assert.isTrue(stub.seam.active());
      assert.strictEqual(renders, 1, "the dock was rebuilt");

      yield* drawn.reset();
      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "first", sandboxSeam: stub.seam })));

      assert.strictEqual(stub.leaves(), 1);
      assert.strictEqual(renders, 1, "the dock was rebuilt");
    }),
  );

  it.live("an earlier key of the sandbox's own arriving after a newer one, or after a reset, is still its own: nothing rebuilds or ends (WR-B-02)", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      let renders = 0;
      const dock = mountDock({ subjectKey: "first", sandboxSeam: stub.seam }, false, (model) => {
        renders += 1;
        return model;
      });
      yield* underWay(dock.model, dock.sessions.sandbox, stub);
      stub.mint("kA");
      stub.mint("kB");

      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "kB", sandboxSeam: stub.seam })));
      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "kA", sandboxSeam: stub.seam })));

      assert.strictEqual(stub.leaves(), 0);
      assert.isTrue(stub.seam.active());

      yield* dock.sessions.sandbox.reset();
      const leavesAfterReset = stub.leaves();
      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "kA", sandboxSeam: stub.seam })));

      assert.strictEqual(stub.leaves(), leavesAfterReset, "a late key after the reset ended nothing more");
      assert.strictEqual(renders, 1, "the dock was rebuilt");
    }),
  );

  it.live("an Effect UI host's subject key names its id as the lane's operator, never the digest (WR-B-05, T-126-30)", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const dock = mountDock({ subjectKey: `alice#${"A".repeat(43)}`, sandboxSeam: stub.seam });
      yield* dock.sessions.sandbox.start();
      yield* dock.sessions.sandbox.setSubject(CandidateSubject.Role({ role: editorRole }));
      yield* askedIn(stub, editPolicy);

      assert.strictEqual(dock.model.sandboxLane.getSnapshot().at(-1)?.origin.operator, "alice");
    }),
  );

  it.live("another key while the sandbox holds its own is a real change: it ends once", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const dock = mountDock({ subjectKey: "first", sandboxSeam: stub.seam });
      yield* underWay(dock.model, dock.sessions.sandbox, stub);
      stub.mint("minted");

      yield* Effect.promise(() => inAct(() => dock.handle.configure({ subjectKey: "third", sandboxSeam: stub.seam })));

      assert.strictEqual(stub.leaves(), 1);
      assert.isFalse(stub.seam.active());
    }),
  );

  it.live("a reload, a fresh mount on the page, starts with no sandbox, no hold, no fault and nothing entered", () =>
    Effect.gen(function* () {
      const before = stubSeam();
      const first = mountDock({ sandboxSeam: before.seam });
      const guard = yield* underWay(first.model, first.sessions.sandbox, before);
      yield* Effect.promise(() => inAct(() => first.handle.unmount()));
      yield* Fiber.join(guard);

      const after = stubSeam();
      const reloaded = mountDock({ sandboxSeam: after.seam });

      assert.strictEqual(after.entries.length, 0);
      assert.strictEqual(after.leaves(), 0);
      assert.strictEqual(HashMap.size(reloaded.model.faults.getSnapshot()), 0);
      assert.deepStrictEqual(yield* reloaded.sessions.sandbox.hold(editKey, Hold.Pending()), notStarted);
      assert.deepStrictEqual(yield* reloaded.sessions.sandbox.reset(), { _tag: "Done" });
      // A reset with nothing started leaves nothing: the binding is not asked to leave an override it never held.
      assert.strictEqual(after.leaves(), 0);
    }),
  );

  it.effect("the controller's scope closing ends it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const model = yield* makeDockModel();
      const { controller, guard } = yield* Effect.gen(function* () {
        const built = yield* makeSandboxController({ model, seam: stub.seam });
        return { controller: built, guard: yield* underWay(model, built, stub) };
      }).pipe(Effect.scoped);

      yield* assertEnded(model, controller, stub, guard);
    }),
  );
});
