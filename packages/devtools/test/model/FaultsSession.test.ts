/**
 * The faults store (ADR-QD-248, BEH-QD-1032, INV-QD-500, T-126-76, DVEXR-04): one fault per port, a change that moves nothing tells
 * no one, a reset is one update, and closing the scope empties it.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Scope from "effect/Scope";
import { PORT_NAMES } from "@qadi/core";
import { makeFaultsSession } from "../../src/model/FaultsSession.ts";
import type { FaultsSession } from "../../src/model/FaultsSession.ts";
import { PortFault } from "../../src/model/PortFaults.ts";

/** The listener count a store has told, so a change that moves nothing is seen to tell no one. */
const heardOn = (session: FaultsSession) => {
  const heard = { calls: 0 };
  session.subscribe(() => {
    heard.calls += 1;
  });
  return heard;
};

describe("the faults store", () => {
  it.effect("FS1 starts empty and arms one fault per port: a second arm on the port replaces the first", () =>
    Effect.gen(function* () {
      const session = yield* makeFaultsSession();
      assert.isTrue(HashMap.isEmpty(session.getSnapshot()));

      session.arm("AttributeResolver", PortFault.Fail());
      session.arm("AttributeResolver", PortFault.Timeout({ after: Duration.seconds(5) }));
      assert.strictEqual(HashMap.size(session.getSnapshot()), 1);
      assert.deepStrictEqual(
        Option.map(HashMap.get(session.getSnapshot(), "AttributeResolver"), (fault) => fault._tag),
        Option.some("Timeout"),
      );

      // At most five, one per port, and never a key outside the five ports.
      for (const port of PORT_NAMES) session.arm(port, PortFault.Kill());
      assert.strictEqual(HashMap.size(session.getSnapshot()), PORT_NAMES.length);
      assert.strictEqual(PORT_NAMES.length, 5);
    }),
  );

  it.effect("FS2 disarm removes one port's fault and leaves the others", () =>
    Effect.gen(function* () {
      const session = yield* makeFaultsSession();
      session.arm("AttributeResolver", PortFault.Fail());
      session.arm("DecisionHistory", PortFault.Kill());
      session.disarm("AttributeResolver");
      assert.deepStrictEqual([...HashMap.keys(session.getSnapshot())], ["DecisionHistory"]);
    }),
  );

  it.effect("FS3 reset empties the store in one update, and a change that moves nothing tells no one", () =>
    Effect.gen(function* () {
      const session = yield* makeFaultsSession();
      const heard = heardOn(session);

      // Nothing armed: a reset, a disarm and an arm of nothing new move nothing.
      session.reset();
      session.disarm("AttributeResolver");
      assert.strictEqual(heard.calls, 0);

      session.arm("AttributeResolver", PortFault.Fail());
      session.arm("RelationshipResolver", PortFault.Kill());
      session.arm("DecisionHistory", PortFault.Kill());
      assert.strictEqual(heard.calls, 3);
      // The fault the port already holds, built again, is the same fault.
      session.arm("AttributeResolver", PortFault.Fail());
      assert.strictEqual(heard.calls, 3);

      session.reset();
      assert.strictEqual(heard.calls, 4);
      assert.isTrue(HashMap.isEmpty(session.getSnapshot()));
    }),
  );

  it.effect("FS4 closing the scope empties the store, and a listener that throws does not fail the close", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const session = yield* makeFaultsSession().pipe(Scope.provide(scope));
      session.arm("AttributeResolver", PortFault.Fail());
      session.subscribe(() => {
        throw new Error("a host listener");
      });

      const closed = yield* Scope.close(scope, Exit.void).pipe(Effect.exit);
      assert.isTrue(Exit.isSuccess(closed));
      assert.isTrue(HashMap.isEmpty(session.getSnapshot()));
    }),
  );
});
