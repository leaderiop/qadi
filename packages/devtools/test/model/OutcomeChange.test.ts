/**
 * The comparison the timeline diff and the policy diff share: the classes two outcomes differ in,
 * and the way each runs from the first outcome to the second.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { allOf, hasRelationship, hasRole, obligation, obliged, Withheld } from "@qadi/core";
import type { EvaluationOutcome, Policy } from "@qadi/core";
import { changeOf, changesOf, sameObligations } from "../../src/model/OutcomeChange.ts";
import { simulate } from "../../src/model/Simulation.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const audit = obligation("audit", { level: 1 });
const notify = obligation("notify", { channel: "mail" }, { advisory: true });

const outcome = (policy: Policy, roles: ReadonlyArray<string> = ["editor"]): Effect.Effect<EvaluationOutcome> =>
  simulate(policy, { subject: { id: "erin", roles } }, { source: fixtures, clock: "deterministic" });

const editor = hasRole("editor");

describe("changesOf, the verdict class", () => {
  it.effect("reads a deny that became an allow as wider and the mirror as narrower", () =>
    Effect.gen(function* () {
      const denied = yield* outcome(editor, ["guest"]);
      const allowed = yield* outcome(editor);

      assert.deepStrictEqual(changesOf(denied, allowed), [{ kind: "verdict", widens: true, narrows: false }]);
      assert.deepStrictEqual(changesOf(allowed, denied), [{ kind: "verdict", widens: false, narrows: true }]);
    }));

  it.effect("reads an error against a deny or an allow as a verdict change that runs neither way", () =>
    Effect.gen(function* () {
      const failed = yield* outcome(hasRelationship("blocked"));
      const denied = yield* outcome(editor, ["guest"]);
      const allowed = yield* outcome(editor);

      assert.deepStrictEqual(changesOf(failed, denied), [{ kind: "verdict", widens: false, narrows: false }]);
      assert.deepStrictEqual(changesOf(allowed, failed), [{ kind: "verdict", widens: false, narrows: false }]);
      assert.deepStrictEqual(changesOf(failed, failed), []);
    }));

  it.effect("reads a withheld record as a class of its own", () =>
    Effect.gen(function* () {
      const allowed = yield* outcome(editor);

      assert.strictEqual(changeOf(new Withheld({ kept: "Allow" }), allowed), "verdict");
      assert.deepStrictEqual(changesOf(new Withheld({ kept: "Allow" }), new Withheld({ kept: "Allow" })), []);
    }));

  it.effect("lists the verdict alone when the verdicts differ, whatever the fields are", () =>
    Effect.gen(function* () {
      const denied = yield* outcome(editor, ["guest"]);
      const allowed = yield* outcome(hasRole("editor", { fields: ["title"] }));

      assert.deepStrictEqual(
        changesOf(denied, allowed).map((change) => change.kind),
        ["verdict"],
      );
    }));
});

describe("changesOf, the fields class", () => {
  const withFields = (fields: ReadonlyArray<string>) => outcome(hasRole("editor", { fields }));

  it.effect("reads a draft that adds a field as wider only", () =>
    Effect.gen(function* () {
      const narrow = yield* withFields(["title"]);
      const wide = yield* withFields(["title", "body"]);

      assert.deepStrictEqual(changesOf(narrow, wide), [{ kind: "visibleFields", widens: true, narrows: false }]);
      assert.deepStrictEqual(changesOf(wide, narrow), [{ kind: "visibleFields", widens: false, narrows: true }]);
    }));

  it.effect("reads two incomparable sets as both wider and narrower", () =>
    Effect.gen(function* () {
      const ab = yield* withFields(["a", "b"]);
      const bc = yield* withFields(["b", "c"]);

      assert.deepStrictEqual(changesOf(ab, bc), [{ kind: "visibleFields", widens: true, narrows: true }]);
    }));

  it.effect("reads no change for two spellings of one set", () =>
    Effect.gen(function* () {
      const plain = yield* withFields(["title"]);
      const wildcard = yield* withFields(["title.**"]);

      assert.deepStrictEqual(changesOf(plain, wildcard), []);
      assert.strictEqual(changeOf(plain, plain), undefined);
    }));

  it.effect("reads every field against a restricted set as wider", () =>
    Effect.gen(function* () {
      const restricted = yield* withFields(["title"]);
      const everything = yield* outcome(editor);

      assert.deepStrictEqual(changesOf(restricted, everything), [
        { kind: "visibleFields", widens: true, narrows: false },
      ]);
    }));
});

describe("changesOf, the obligations class", () => {
  it.effect("reads a dropped duty as wider and an added one as narrower", () =>
    Effect.gen(function* () {
      const owing = yield* outcome(obliged(audit, editor));
      const free = yield* outcome(editor);

      assert.deepStrictEqual(changesOf(owing, free), [{ kind: "obligations", widens: true, narrows: false }]);
      assert.deepStrictEqual(changesOf(free, owing), [{ kind: "obligations", widens: false, narrows: true }]);
    }));

  it.effect("reads a swapped duty as both, and the same duties in another order as no change", () =>
    Effect.gen(function* () {
      const auditing = yield* outcome(obliged(audit, editor));
      const notifying = yield* outcome(obliged(notify, editor));

      assert.deepStrictEqual(changesOf(auditing, notifying), [
        { kind: "obligations", widens: true, narrows: true },
      ]);
      assert.isTrue(sameObligations([audit, notify], [notify, audit]));
    }));

  it.effect("reads a second duty beside the first as narrower only", () =>
    Effect.gen(function* () {
      const once = yield* outcome(obliged(audit, editor));
      const twice = yield* outcome(allOf([obliged(audit, editor), obliged(notify, editor)]));

      assert.deepStrictEqual(changesOf(once, twice), [{ kind: "obligations", widens: false, narrows: true }]);
      assert.deepStrictEqual(changesOf(twice, once), [{ kind: "obligations", widens: true, narrows: false }]);
    }));

  it.effect("lists the fields class before the duties, and changeOf names the first", () =>
    Effect.gen(function* () {
      const before = yield* outcome(hasRole("editor", { fields: ["title"] }));
      const after = yield* outcome(obliged(audit, hasRole("editor", { fields: ["title", "body"] })));

      assert.deepStrictEqual(
        changesOf(before, after).map((change) => change.kind),
        ["visibleFields", "obligations"],
      );
      assert.strictEqual(changeOf(before, after), "visibleFields");
    }));
});
