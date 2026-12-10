/**
 * The announcement a diff, replay or matrix run owes, held for as long as the dock is mounted (ADR-QD-247, ADR-QD-248, DVPOL-03,
 * DVPOL-04, DVEXR-01).
 *
 * The three sessions are the model's, so leaving the Diff view, switching tab or collapsing the dock does not stop a
 * run, and the panel that pressed `Run the diff` may be gone when it ends. What a run owes a screen reader therefore
 * lives here and not in a component: a press records that its run's end is owed, and the end is said once, in the
 * polite region, whichever panel instance is mounted then (or none). A run nobody pressed (a host calling
 * `model.policyDiff.run()`) owes nothing. The words are `diffAnnouncement`'s, `replayAnnouncement`'s and
 * `matrixAnnouncement`'s: this decides only when to say them.
 */
import * as Effect from "effect/Effect";
import type { ImpactReplayState, MatrixSession, PolicyDiffState, ReadableStore } from "@qadi/devtools";
import { matrixAnnouncement } from "./AccessView.ts";
import { diffAnnouncement } from "./DiffView.ts";
import { replayAnnouncement } from "./ReplayView.ts";

/** Which session a run belongs to. */
export type RunKind = "diff" | "replay" | "matrix";

/** What the panels hold: a press owes its run's end an announcement. */
export interface RunAnnouncements {
  readonly owe: (run: RunKind) => void;
}

/** The read halves of the three sessions, so a `DockModel` fits and a test moves each state itself. */
export interface RunAnnouncementsModel {
  readonly policyDiff: ReadableStore<PolicyDiffState>;
  readonly impactReplay: ReadableStore<ImpactReplayState>;
  readonly matrix: Pick<MatrixSession, "subscribe" | "getSnapshot">;
}

const identity = <A>(value: A): A => value;

/**
 * Builds the announcements in the caller's scope: one subscription to each session, released when the scope closes.
 *
 * A session that returns to a state with no run in flight and no end (its inputs moved, the draft was dropped) cancels
 * what its run owed, so a later run another caller starts is not announced as the one that was pressed.
 */
export const makeRunAnnouncements = Effect.fn("qadi.devtoolsUi.makeRunAnnouncements")(function* (
  model: RunAnnouncementsModel,
  announce: (text: string) => void,
) {
  const owed: Record<RunKind, boolean> = { diff: false, replay: false, matrix: false };
  // `stateOf` reads the run's state out of what the store holds: the matrix's store holds its question and options beside it.
  const watch = <Held, S extends { readonly _tag: string }>(
    run: RunKind,
    store: ReadableStore<Held>,
    stateOf: (held: Held) => S,
    said: (state: S) => string | undefined,
    inFlight: ReadonlyArray<string>,
  ): (() => void) =>
    store.subscribe(() => {
      if (!owed[run]) return;
      const state = stateOf(store.getSnapshot());
      const text = said(state);
      if (text !== undefined) {
        owed[run] = false;
        announce(text);
      } else if (!inFlight.includes(state._tag)) owed[run] = false;
    });
  const releases = [
    watch("diff", model.policyDiff, identity, diffAnnouncement, ["Running"]),
    watch("replay", model.impactReplay, identity, replayAnnouncement, ["Calibrating", "Replaying"]),
    watch("matrix", model.matrix, ({ state }) => state, matrixAnnouncement, ["Running"]),
  ];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));
  const announcements: RunAnnouncements = {
    owe: (run) => {
      owed[run] = true;
    },
  };
  return announcements;
});
