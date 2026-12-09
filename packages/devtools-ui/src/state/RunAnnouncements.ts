/**
 * The announcement a diff or replay run owes, held for as long as the dock is mounted (ADR-QD-247, DVPOL-03, DVPOL-04).
 *
 * The two sessions are the model's, so leaving the Diff view, switching tab or collapsing the dock does not stop a
 * run, and the panel that pressed `Run the diff` may be gone when it ends. What a run owes a screen reader therefore
 * lives here and not in a component: a press records that its run's end is owed, and the end is said once, in the
 * polite region, whichever panel instance is mounted then (or none). A run nobody pressed (a host calling
 * `model.policyDiff.run()`) owes nothing. The words are `diffAnnouncement`'s and `replayAnnouncement`'s: this decides
 * only when to say them.
 */
import * as Effect from "effect/Effect";
import type { ImpactReplayState, PolicyDiffState, ReadableStore } from "@qadi/devtools";
import { diffAnnouncement } from "./DiffView.ts";
import { replayAnnouncement } from "./ReplayView.ts";

/** Which session a run belongs to. */
export type RunKind = "diff" | "replay";

/** What the panels hold: a press owes its run's end an announcement. */
export interface RunAnnouncements {
  readonly owe: (run: RunKind) => void;
}

/** The read halves of the two sessions, so a `DockModel` fits and a test moves each state itself. */
export interface RunAnnouncementsModel {
  readonly policyDiff: ReadableStore<PolicyDiffState>;
  readonly impactReplay: ReadableStore<ImpactReplayState>;
}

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
  const owed: Record<RunKind, boolean> = { diff: false, replay: false };
  const watch = <S extends { readonly _tag: string }>(
    run: RunKind,
    store: ReadableStore<S>,
    said: (state: S) => string | undefined,
    inFlight: ReadonlyArray<string>,
  ): (() => void) =>
    store.subscribe(() => {
      if (!owed[run]) return;
      const state = store.getSnapshot();
      const text = said(state);
      if (text !== undefined) {
        owed[run] = false;
        announce(text);
      } else if (!inFlight.includes(state._tag)) owed[run] = false;
    });
  const releases = [
    watch("diff", model.policyDiff, diffAnnouncement, ["Running"]),
    watch("replay", model.impactReplay, replayAnnouncement, ["Calibrating", "Replaying"]),
  ];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));
  const announcements: RunAnnouncements = {
    owe: (run) => {
      owed[run] = true;
    },
  };
  return announcements;
});
