/**
 * A sandbox persists nothing (ADR-QD-248, BEH-QD-1038, INV-QD-502, T-126-93).
 *
 * Both page storages are seeded with known text, including the two keys the island owns, and a whole session is run:
 * start, view a subject, arm every fault, hold two questions, release one, reset. Every key and value of each
 * storage is the same afterwards, so the session wrote nothing and removed nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { GatePolicy, PORT_NAMES, gateKeyOf, hasRole, permission, role } from "@qadi/core";
import { CandidateSubject, Hold, PortFault, makeDockModel } from "@qadi/devtools";
import { makeSandboxController } from "../../src/sandbox/SandboxController.ts";
import { doc } from "../support/askedIn.ts";
import { stubSeam } from "../support/stubSeam.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const keyOf = (name: string) => Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: hasRole(name) }), doc));

/** Every key and value of `storage`, in key order, so two readings compare byte for byte. */
const contentsOf = (storage: Storage): ReadonlyArray<readonly [string, string | null]> =>
  Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? "")
    .sort()
    .map((key) => [key, storage.getItem(key)] as const);

describe("a whole sandbox session", () => {
  it.effect("leaves localStorage and sessionStorage as they were", () =>
    Effect.gen(function* () {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem("qadi:devtools-ui:preferences", '{"seeded":"preferences"}');
      localStorage.setItem("qadi:devtools-ui:pins", "seeded pins, a text no decoder reads");
      localStorage.setItem("host:key", "host value");
      sessionStorage.setItem("qadi:devtools-ui:pins", "seeded tab pins");
      sessionStorage.setItem("host:tab", "tab value");
      const before = { local: contentsOf(localStorage), session: contentsOf(sessionStorage) };

      const stub = stubSeam();
      const model = yield* makeDockModel();
      const controller = yield* makeSandboxController({ model, seam: stub.seam });

      yield* controller.start();
      yield* controller.setSubject(CandidateSubject.Role({ role: editorRole }));
      for (const port of PORT_NAMES) model.faults.arm(port, PortFault.Fail());
      yield* controller.hold(keyOf("editor"), Hold.Pending());
      yield* controller.hold(keyOf("admin"), Hold.Rechecking());
      yield* controller.release(keyOf("editor"));
      yield* controller.reset();

      assert.isAbove(stub.entries.length, 1, "the session never entered the sandbox");
      assert.deepStrictEqual(contentsOf(localStorage), before.local);
      assert.deepStrictEqual(contentsOf(sessionStorage), before.session);
    }),
  );
});
