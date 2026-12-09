/**
 * What coverage shows, as a pure function of the model's reading (ADR-QD-247, BEH-QD-1016, DVPOL-05).
 *
 * Nothing mounts here: the overlay's map from node path to mark, the row's layout and the Never asked section are
 * read as values from a real coverage store fed by real records.
 */
import { assert, describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasCustom, hasRole, permission, role } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { DropTotal, coverageText, dockText, makeDockModel, sourceFromRecords } from "@qadi/devtools";
import type { Coverage } from "@qadi/devtools";
import { boundLines, canReset, coverageOverlay, coverageRow, neverAskedView, revisionOf } from "../../src/state/CoverageView.ts";
import { allThreeAllowed, auditorRole, editorAllowed, editorOrAdmin, editorRole, wide, wideAllowed } from "../support/coverageFixtures.ts";

/** The coverage a model holds once it has counted `records`. */
const readingOf = (records: ReadonlyArray<StoredRecord>): Effect.Effect<Coverage> =>
  Effect.gen(function* () {
    const model = yield* makeDockModel();
    model.configure({ source: sourceFromRecords(records) });
    yield* Effect.yieldNow;
    yield* Effect.yieldNow;
    return model.coverage.getSnapshot();
  }).pipe(Effect.scoped);

describe("coverageOverlay", () => {
  it.effect("marks a reached node with its count and words, and an unreached one with its words alone", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed(), editorAllowed({ at: 2_000, evaluationId: "ev-2" })]);
      const overlay = coverageOverlay(coverage, editorOrAdmin);

      assert.deepStrictEqual(overlay.get("$.0.0"), { reached: true, times: "×2", words: "reached 2 times this session" });
      assert.deepStrictEqual(overlay.get("$.1"), { reached: false, times: undefined, words: "not reached this session" });
      assert.deepStrictEqual([...overlay.keys()], ["$", "$.0", "$.0.0", "$.0.1", "$.1"]);
    }),
  );

  it.effect("a policy no revision counts reads every node unreached, never reached", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const overlay = coverageOverlay(coverage, anyOf([hasRole("someone"), hasRole("else")]));

      assert.deepStrictEqual([...overlay.values()].map(({ reached }) => reached), [false, false, false]);
    }),
  );

  it.effect("before any decision every node of the shown policy reads unreached with the source's words", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([]);
      const overlay = coverageOverlay(coverage, editorOrAdmin);
      assert.strictEqual(overlay.size, 5);
      assert.isTrue([...overlay.values()].every(({ reached, words }) => !reached && words === "not reached this session"));
    }),
  );
});

describe("coverageRow", () => {
  it.effect("names the revision's reached nodes, its decisions and the window's start, and offers the reset", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const row = coverageRow(coverage, editorOrAdmin, false, false);

      assert.match(row.summary, /^This session: 4 of 5 nodes of .+ reached by 1 decision since \d\d:\d\d:\d\d\.\d{3}\.$/);
      assert.deepStrictEqual(row.sources, [
        { source: "Recorded", text: dockText.coverage.recorded, pressed: true },
        { source: "Pins", text: dockText.coverage.pins, pressed: false },
      ]);
      assert.deepStrictEqual(row.reset, { confirming: false, text: dockText.coverage.reset });
      assert.deepStrictEqual(row.lines, []);
    }),
  );

  it.effect("a pending reset swaps the button for the confirm sentence, the destructive button and the keep button", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const { reset } = coverageRow(coverage, editorOrAdmin, true, false);

      if (reset?.confirming !== true) throw new Error("expected the confirmation");
      assert.match(reset.sentence, /^Reset coverage\? The counts since .+ are discarded and cannot be rebuilt from the log\.$/);
      assert.strictEqual(reset.confirm, "Reset coverage");
      assert.strictEqual(reset.keep, "Keep coverage counts");
    }),
  );

  it.effect("with no decision there is nothing to reset, and the row says so", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([]);
      const row = coverageRow(coverage, editorOrAdmin, true, false);
      assert.strictEqual(row.reset, undefined);
      assert.strictEqual(row.summary, coverageText.noDecision);
    }),
  );

  it.effect("a draft says it serves no decisions, instead of the no-decision sentence, and a policy that was counted says what it counted", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const draft = coverageRow(coverage, anyOf([hasRole("editor"), hasRole("auditor")]), false, true);
      assert.strictEqual(draft.summary, coverageText.draft);
      assert.notStrictEqual(draft.summary, coverageText.noDecision);

      // Counted, the policy is not a draft's: its own reading stands whatever the flag says of other policies.
      const counted = coverageRow(coverage, editorOrAdmin, false, true);
      assert.match(counted.summary, /^This session: /);
    }),
  );

  it.effect("a drop ledger that says something adds the drops line; an exact zero adds none", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const lost = coverageRow({ ...coverage, lost: DropTotal.Exact({ count: 3 }) }, editorOrAdmin, false, false);
      assert.deepStrictEqual(lost.lines, [{ id: "drops", text: coverageText.drops(DropTotal.Exact({ count: 3 })), warn: false }]);
      const unknown = coverageRow({ ...coverage, lost: DropTotal.AtLeast({ count: 0 }) }, editorOrAdmin, false, false);
      assert.strictEqual(unknown.lines[0]?.text, "records lost this session: unknown; their nodes may read unreached.");
    }),
  );
});

describe("neverAskedView", () => {
  it.effect("lists the declared permissions and the roles nothing asked, each role with its permission count, and leads with `this session`", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const view = neverAskedView(coverage, [editorRole, auditorRole]);

      assert.strictEqual(view.heading, dockText.coverage.neverAsked);
      assert.strictEqual(view.sentence, undefined);
      assert.match(view.lead ?? "", /named by no decision recorded since \d\d:\d\d:\d\d\.\d{3}\. A role or permission not asked here may still be used elsewhere\.$/);
      assert.deepStrictEqual(view.lists, [
        {
          id: "permissions",
          heading: "permissions (3)",
          items: [
            { key: "doc:audit", note: undefined },
            { key: "doc:comment", note: undefined },
            { key: "doc:write", note: undefined },
          ],
        },
        { id: "roles", heading: "roles (1)", items: [{ key: "auditor", note: "none of its 1 permission was asked" }] },
      ]);
    }),
  );

  it.effect("every declared key asked reads as the `none` sentence, with no lead and no list", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([allThreeAllowed()]);
      const view = neverAskedView(coverage, [editorRole, auditorRole]);
      assert.strictEqual(view.sentence, coverageText.neverAsked.none);
      assert.deepStrictEqual([view.lead, view.lists], [undefined, []]);
    }),
  );

  it.effect("no declared role and no decision each have their own sentence, never an empty section", () =>
    Effect.gen(function* () {
      const counted = yield* readingOf([editorAllowed()]);
      const waiting = yield* readingOf([]);
      assert.strictEqual(neverAskedView(counted, []).sentence, coverageText.neverAsked.noDeclaredRoles);
      assert.strictEqual(neverAskedView(waiting, [editorRole]).sentence, coverageText.neverAsked.noDecision);
      for (const view of [neverAskedView(counted, []), neverAskedView(waiting, [editorRole])]) {
        assert.deepStrictEqual([view.lead, view.lists, view.lines], [undefined, [], []]);
      }
      assert.strictEqual(neverAskedView(waiting, []).sentence, coverageText.neverAsked.noDeclaredRoles);
    }),
  );

  it.effect("says when a revision dropped nodes at the bound, because an asked leaf past it reads as never asked", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([wideAllowed()]);
      const view = neverAskedView(coverage, [editorRole]);
      assert.deepStrictEqual(view.lines, [{ id: "bounded", text: coverageText.bounded(2, 2000), warn: true }]);
    }),
  );
});

/** The reading a recorded editorOrAdmin allow gives, as a `Counted` the tests below reshape. */
const countedOf = (coverage: Coverage) => {
  if (coverage._tag !== "Counted") throw new Error("expected a counted reading");
  return coverage;
};

describe("what the row says of a window with a bound, a source and a start (WR-A-09)", () => {
  it.effect("a window that shed revisions says how many and warns, after the nodes' bound, and a window that shed none says nothing", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([wideAllowed()]));
      const none = boundLines(counted);
      const shed = boundLines({ ...counted, omittedRevisions: 3 });

      expect(none.map(({ id }) => id)).toEqual(["bounded"]);
      expect(shed.map(({ id }) => id)).toEqual(["bounded", "revisions"]);
      expect(shed[1]).toEqual({ id: "revisions", text: coverageText.revisionsBounded(3, 1), warn: true });
      expect(coverageRow({ ...counted, omittedRevisions: 3 }, wide, false, false).lines.map(({ id }) => id)).toEqual(["bounded", "revisions"]);
    }),
  );

  it.effect("a bound is read from the revisions the shown policy is, not from the other revisions", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([wideAllowed(), editorAllowed()]));
      const small = revisionOf(counted, editorOrAdmin);
      if (small === undefined) throw new Error("expected the small revision");

      expect(revisionOf(counted, wide)?.totalNodes).toBe(2002);
      expect(small.totalNodes).toBe(5);
      expect(boundLines(counted, small)).toEqual([]);
      expect(boundLines(counted).map(({ id }) => id)).toEqual(["bounded"]);
      expect(coverageRow(counted, editorOrAdmin, false, false).lines).toEqual([]);
    }),
  );

  it.effect("the pins' reading has no window: no reset, no drops line, and the summary names no start", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([editorAllowed()]));
      const pins: Coverage = { ...counted, source: "Pins", windowStart: undefined, lost: DropTotal.AtLeast({ count: 4 }) };
      const row = coverageRow(pins, editorOrAdmin, true, false);

      expect(canReset(pins)).toBe(false);
      expect(row.reset).toBeUndefined();
      expect(row.lines).toEqual([]);
      expect(row.summary).toMatch(/^The asserted pins reach 4 of 5 nodes of /);
      expect(row.summary).not.toMatch(/since/);
      expect(row.sources.map(({ pressed }) => pressed)).toEqual([false, true]);
    }),
  );

  it.effect("the pins' reading of a policy no pin ran says so, whatever the draft flag says", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([editorAllowed()]));
      const pins: Coverage = { ...counted, source: "Pins", windowStart: undefined };
      const row = coverageRow(pins, anyOf([hasRole("nobody"), hasRole("else")]), false, true);

      expect(row.summary).toBe(coverageText.noPin);
    }),
  );

  it.effect("a recorded window with no start counts nothing it can name: no reset, the no-decision sentence, and no lead in the section", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([editorAllowed()]));
      const startless: Coverage = { ...counted, windowStart: undefined };
      const row = coverageRow(startless, editorOrAdmin, true, false);

      expect(canReset(startless)).toBe(false);
      expect(row.reset).toBeUndefined();
      expect(row.summary).toBe(coverageText.noDecision);
      expect(neverAskedView(startless, [editorRole]).lead).toBeUndefined();
    }),
  );

  it.effect("a reading that counted nothing offers no reset in either source and no bound line", () =>
    Effect.gen(function* () {
      const waiting = yield* readingOf([]);
      expect(canReset(waiting)).toBe(false);
      expect(canReset({ ...waiting, source: "Pins" })).toBe(false);
      expect(boundLines(waiting)).toEqual([]);
    }),
  );

  it.effect("the drops line is the recorded window's alone", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([editorAllowed()]));
      const lost = DropTotal.Exact({ count: 2 });
      expect(coverageRow({ ...counted, lost }, editorOrAdmin, false, false).lines.map(({ id }) => id)).toEqual(["drops"]);
      expect(coverageRow({ ...counted, source: "Pins", lost }, editorOrAdmin, false, false).lines).toEqual([]);
    }),
  );
});

describe("a policy a hash cannot name (WR-A-09)", () => {
  const unkeyed = hasCustom("exotic", { run: () => 1 });
  const other = hasCustom("exotic", { run: () => 2 });

  it.effect("is matched to its revision by value, and a policy with a hash is never matched to a hashless revision", () =>
    Effect.gen(function* () {
      const counted = countedOf(yield* readingOf([editorAllowed()]));
      const [revision] = counted.revisions;
      if (revision === undefined) throw new Error("expected a revision");
      const hashless: Coverage = { ...counted, revisions: [{ ...revision, hash: undefined, policy: unkeyed }] };

      expect(revisionOf(hashless, unkeyed)).toBe(hashless.revisions[0]);
      expect(revisionOf(hashless, other)).toBeUndefined();
      expect(revisionOf(hashless, editorOrAdmin)).toBeUndefined();
      expect(revisionOf(counted, unkeyed)).toBeUndefined();
    }),
  );
});

describe("the section for a catalogue whose roles grant nothing (WR-A-09)", () => {
  const permissionless = role({ name: "observer" });

  it.effect("a role that grants nothing is unasked, with a note that none of its permissions was asked, and no permission list entry", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const view = neverAskedView(coverage, [permissionless]);

      expect(view.sentence).toBeUndefined();
      expect(view.lists.map(({ id, items }) => [id, items.map(({ key }) => key)])).toEqual([
        ["permissions", []],
        ["roles", ["observer"]],
      ]);
      expect(view.lead).toMatch(/named by no decision recorded since/);
    }),
  );

  it.effect("a declared permission nothing asked is listed even when no role is unasked", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const holder = role({ name: "editor", permissions: [permission("doc", "write")] });
      const view = neverAskedView(coverage, [holder]);

      expect(view.sentence).toBeUndefined();
      expect(view.lists.map(({ id, items }) => [id, items.length])).toEqual([
        ["permissions", 1],
        ["roles", 0],
      ]);
    }),
  );
});
