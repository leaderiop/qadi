/**
 * The subject atom and the record of every subject a registry has held through it, on a bare registry.
 *
 * The atom's write and its build are the record's only writers (ADR-QD-217), so each is driven
 * directly here and the record is read back through `heldIn`, with no question and no rendering.
 * This file is a covering test for `SubjectAtom.ts` in the mutation gate, with `SeedStanding.test.ts`.
 */
import { makeSubject } from "@qadi/core";
import { assert, describe, it } from "@effect/vitest";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { afterEach } from "vitest";
import { makeSubjectAtom } from "../src/SubjectAtom.ts";

const x = makeSubject({ id: "x" });
const y = makeSubject({ id: "y" });

const registries: Array<AtomRegistry.AtomRegistry> = [];
const makeRegistry = (options?: Parameters<typeof AtomRegistry.make>[0]) => {
  const registry = AtomRegistry.make(options);
  registries.push(registry);
  return registry;
};
afterEach(() => {
  for (const registry of registries.splice(0)) registry.dispose();
});

describe("makeSubjectAtom on a bare registry (ADR-QD-217)", () => {
  it("a registry the atom never saw has held nothing", () => {
    const { heldIn } = makeSubjectAtom();
    assert.deepStrictEqual(heldIn(makeRegistry()), { _tag: "None" });
  });

  it("an initial subject is recorded at its first read, not before", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry({ initialValues: [[atom, x]] });
    assert.deepStrictEqual(heldIn(registry), { _tag: "None" });
    assert.strictEqual(registry.get(atom), x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "One", id: x.id });
  });

  it("a registry given two initial subjects is not built by a read, and records the last at its first write", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry({ initialValues: [[atom, x], [atom, y]] });
    assert.strictEqual(registry.get(atom), y);
    assert.deepStrictEqual(heldIn(registry), { _tag: "None" });
    registry.set(atom, makeSubject({ id: "y" }));
    assert.deepStrictEqual(heldIn(registry), { _tag: "One", id: y.id });
  });

  it("an unset subject is read as undefined and recorded as nothing", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    assert.strictEqual(registry.get(atom), undefined);
    assert.deepStrictEqual(heldIn(registry), { _tag: "None" });
  });

  it("a write records the previous and the next subject", () => {
    const first = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(first.atom, x);
    assert.deepStrictEqual(first.heldIn(registry), { _tag: "One", id: x.id });
    registry.set(first.atom, y);
    assert.deepStrictEqual(first.heldIn(registry), { _tag: "Changed" });
  });

  it("an update records the previous and the next subject", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.update(atom, () => y);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("a modify records the previous and the next subject", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    assert.strictEqual(registry.modify(atom, (current) => [current, y]), x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("a change and its undo inside one batch are both recorded", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    Atom.batch(() => {
      registry.set(atom, y);
      registry.set(atom, x);
    });
    assert.strictEqual(registry.get(atom), x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("a fresh object with the same id is not a change", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.set(atom, makeSubject({ id: "x" }));
    assert.deepStrictEqual(heldIn(registry), { _tag: "One", id: x.id });
  });

  it("a first subject after none is the one held", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, undefined);
    registry.set(atom, x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "One", id: x.id });
  });

  it("a sign-out is a change", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.set(atom, undefined);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("a write of an equal subject notifies no subscriber, and another notifies once", () => {
    const { atom } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.get(atom);
    let notified = 0;
    registry.subscribe(atom, () => {
      notified += 1;
    });
    registry.set(atom, makeSubject({ id: "x" }));
    assert.strictEqual(notified, 0);
    registry.set(atom, y);
    assert.strictEqual(notified, 1);
  });

  it("a refresh keeps the subject and its record", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.get(atom);
    registry.refresh(atom);
    assert.strictEqual(registry.get(atom), x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "One", id: x.id });
  });

  it("a reset keeps the record, and a later write cannot undo it", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.set(atom, y);
    registry.reset();
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
    registry.set(atom, x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("a sign-out written over a node a reset emptied is a change", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.reset();
    registry.set(atom, undefined);
    registry.set(atom, x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("the same subject written over a node a reset emptied changes nothing", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(atom, x);
    registry.reset();
    registry.set(atom, x);
    assert.deepStrictEqual(heldIn(registry), { _tag: "One", id: x.id });
  });

  it("a sign-out from a subject given as a second initial value is a change", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const registry = makeRegistry({ initialValues: [[atom, x], [atom, y]] });
    registry.set(atom, undefined);
    assert.deepStrictEqual(heldIn(registry), { _tag: "Changed" });
  });

  it("two registries keep two records", () => {
    const { atom, heldIn } = makeSubjectAtom();
    const first = makeRegistry();
    const second = makeRegistry();
    first.set(atom, x);
    first.set(atom, y);
    second.set(atom, x);
    assert.deepStrictEqual(heldIn(first), { _tag: "Changed" });
    assert.deepStrictEqual(heldIn(second), { _tag: "One", id: x.id });
  });

  it("two atom sets on one registry share one record", () => {
    const first = makeSubjectAtom();
    const second = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(first.atom, x);
    registry.set(first.atom, y);
    registry.set(second.atom, x);
    assert.deepStrictEqual(first.heldIn(registry), { _tag: "Changed" });
    assert.deepStrictEqual(second.heldIn(registry), { _tag: "Changed" });
  });

  it("an atom set that never wrote reads the record its registry's other set kept", () => {
    const first = makeSubjectAtom();
    const second = makeSubjectAtom();
    const registry = makeRegistry();
    registry.set(first.atom, x);
    assert.deepStrictEqual(second.heldIn(registry), { _tag: "One", id: x.id });
  });
});
