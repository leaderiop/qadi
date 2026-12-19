/**
 * The flash fold's laws (DVISL-07, ADR-QD-243): a flashed gate had an earlier, different id, the
 * memory holds only present gates (T-122-15), and reading the same instances again flashes nothing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import type { GateInstance } from "@qadi/core";
import { redecidedGates } from "../../src/model/GateLink.ts";
import { guard, readPolicy } from "../helpers.ts";

const ids = FastCheck.constantFrom("a", "b", "c", "d");
const decisionIds = FastCheck.option(FastCheck.constantFrom("e-1", "e-2", "e-3"), { nil: undefined });

/**
 * A snapshot: each gate present at most once, as a registry lists them. Each gate asks of its own
 * resource, because the memory is held by the gate's key (WR-60) and one policy on one resource is one key.
 */
const snapshot = FastCheck.uniqueArray(ids, { maxLength: 4 }).chain((present) =>
  FastCheck.tuple(...present.map((id) => decisionIds.map((decisionId): GateInstance => ({ ...guard(id, readPolicy, { resource: { gate: id } }), decisionId })))),
);
const history = FastCheck.array(snapshot, { maxLength: 8 });

describe("redecidedGates properties (DVISL-07)", () => {
  it("every flashed gate had an earlier defined id different from its current one, and the memory holds no more than the present gates", () => {
    FastCheck.assert(
      FastCheck.property(history, (snapshots) => {
        let last: ReadonlyMap<string, ReadonlySet<string>> = new Map();
        const earlier = new Map<string, string>();
        for (const instances of snapshots) {
          const step = redecidedGates(last, instances);
          for (const id of step.flashed) {
            const now = instances.find((instance) => instance.id === id)?.decisionId;
            assert.isDefined(now);
            assert.isDefined(earlier.get(id));
            assert.notStrictEqual(earlier.get(id), now);
          }
          assert.isAtMost(step.last.size, instances.length);
          const present = new Set(instances.map((instance) => instance.id));
          for (const instance of instances) if (instance.decisionId !== undefined) earlier.set(instance.id, instance.decisionId);
          for (const key of [...earlier.keys()]) if (!present.has(key)) earlier.delete(key);
          last = step.last;
        }
      }),
    );
  });

  it("is idempotent: the same instances read twice flash nothing the second time", () => {
    FastCheck.assert(
      FastCheck.property(history, snapshot, (snapshots, instances) => {
        const last = snapshots.reduce<ReadonlyMap<string, ReadonlySet<string>>>((memory, one) => redecidedGates(memory, one).last, new Map());
        const once = redecidedGates(last, instances);
        assert.strictEqual(redecidedGates(once.last, instances).flashed.size, 0);
      }),
    );
  });
});
