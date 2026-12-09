/**
 * What coverage shows, as a pure function of the model's reading (ADR-QD-247, BEH-QD-1016, DVPOL-05).
 *
 * Nothing mounts here: the overlay's map from node path to mark, the row's layout and the Never asked section are
 * read as values from a real coverage store fed by real records.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { anyOf, hasRole } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { DropTotal, coverageText, dockText, makeDockModel, sourceFromRecords } from "@qadi/devtools";
import type { Coverage } from "@qadi/devtools";
import { coverageOverlay, coverageRow } from "../../src/state/CoverageView.ts";
import { editorAllowed, editorOrAdmin } from "../support/coverageFixtures.ts";

const NO_DROPS = DropTotal.Exact({ count: 0 });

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
      const row = coverageRow(coverage, editorOrAdmin, NO_DROPS, false);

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
      const { reset } = coverageRow(coverage, editorOrAdmin, NO_DROPS, true);

      if (reset?.confirming !== true) throw new Error("expected the confirmation");
      assert.match(reset.sentence, /^Reset coverage\? The counts since .+ are discarded and cannot be rebuilt from the log\.$/);
      assert.strictEqual(reset.confirm, "Reset coverage");
      assert.strictEqual(reset.keep, "Keep coverage counts");
    }),
  );

  it.effect("with no decision there is nothing to reset, and the row says so", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([]);
      const row = coverageRow(coverage, editorOrAdmin, NO_DROPS, true);
      assert.strictEqual(row.reset, undefined);
      assert.strictEqual(row.summary, coverageText.noDecision);
    }),
  );

  it.effect("a drop ledger that says something adds the drops line; an exact zero adds none", () =>
    Effect.gen(function* () {
      const coverage = yield* readingOf([editorAllowed()]);
      const lost = coverageRow(coverage, editorOrAdmin, DropTotal.Exact({ count: 3 }), false);
      assert.deepStrictEqual(lost.lines, [{ id: "drops", text: coverageText.drops(DropTotal.Exact({ count: 3 })), warn: false }]);
      const unknown = coverageRow(coverage, editorOrAdmin, DropTotal.AtLeast({ count: 0 }), false);
      assert.strictEqual(unknown.lines[0]?.text, "records lost this session: unknown; their nodes may read unreached.");
    }),
  );
});
