/**
 * The announcement a diff, replay, matrix, who-can or Simulator run owes, held for as long as the dock is mounted (ADR-QD-247, ADR-QD-248,
 * DVPOL-03, DVPOL-04, DVEXR-01, DVEXR-02).
 *
 * The four sessions are the model's, so leaving the Diff view, switching tab or collapsing the dock does not stop a
 * run, and the panel that pressed `Run the diff` may be gone when it ends. What a run owes a screen reader therefore
 * lives here and not in a component: a press records that its run's end is owed, and the end is said once, in the
 * polite region, whichever panel instance is mounted then (or none). A run nobody pressed (a host calling
 * `model.policyDiff.run()`) owes nothing. The words are `diffAnnouncement`'s, `replayAnnouncement`'s,
 * `matrixAnnouncement`'s and `whoCanAnnouncement`'s: this decides only when to say them.
 *
 * **A withdrawn who-can permission owes its own announcement**, and not to a press: the results it cleared were on screen, and
 * a viewer who was reading them is told once that they are gone, from here, so it is said whichever tab is open when the
 * server's answer changes (BEH-QD-1028, T-126-69).
 */
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import { dockText, verdictOfOutcome } from "@qadi/devtools";
import type { ImpactReplayState, MatrixSession, PolicyDiffState, ReadableStore, RunState, SimulationSession, WhoCanSession } from "@qadi/devtools";
import { matrixAnnouncement } from "./AccessView.ts";
import { diffAnnouncement } from "./DiffView.ts";
import { replayAnnouncement } from "./ReplayView.ts";
import { whoCanAnnouncement, withdrawalAnnouncement } from "./WhoCanView.ts";

/** Which session a run belongs to. */
export type RunKind = "diff" | "replay" | "matrix" | "whoCan" | "simulation";

/** What the panels hold: a press owes its run's end an announcement. */
export interface RunAnnouncements {
  readonly owe: (run: RunKind) => void;
}

/** The read halves of the four sessions, so a `DockModel` fits and a test moves each state itself. */
export interface RunAnnouncementsModel {
  readonly policyDiff: ReadableStore<PolicyDiffState>;
  readonly impactReplay: ReadableStore<ImpactReplayState>;
  readonly matrix: Pick<MatrixSession, "subscribe" | "getSnapshot">;
  readonly whoCan: Pick<WhoCanSession, "subscribe" | "getSnapshot">;
  /** The Simulator's session; absent leaves its runs unannounced, for a test that moves only the four runs above. */
  readonly simulation?: Pick<SimulationSession, "subscribe" | "getSnapshot">;
}

/**
 * What a landed Simulator run says (ledger L-108): its verdict word, or that nothing was run. A run that died with a defect
 * says nothing here, because its card's heading is an alert and a second sentence would say it twice.
 */
export const simulationAnnouncement: (run: RunState) => string | undefined = Match.type<RunState>().pipe(
  Match.tagsExhaustive({
    Idle: () => undefined,
    Running: () => undefined,
    Ran: ({ outcome, report }) => dockText.simulator.ran(dockText.verdicts[verdictOfOutcome(outcome)], report !== undefined),
    Broke: () => undefined,
    Refused: ({ question }) => dockText.simulator.refused(question.source),
  }),
);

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
  const owed: Record<RunKind, boolean> = { diff: false, replay: false, matrix: false, whoCan: false, simulation: false };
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
    watch("whoCan", model.whoCan, ({ state }) => state, whoCanAnnouncement, ["Running"]),
    ...(model.simulation === undefined ? [] : [watch("simulation", model.simulation, ({ run }) => run, simulationAnnouncement, ["Running"])]),
  ];
  // What a withdrawal cleared is said when the snapshot that held it is replaced by one the grant has emptied.
  let seen = model.whoCan.getSnapshot();
  releases.push(
    model.whoCan.subscribe(() => {
      const now = model.whoCan.getSnapshot();
      const said = withdrawalAnnouncement(seen, now);
      seen = now;
      if (said !== undefined) announce(said);
    }),
  );
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));
  const announcements: RunAnnouncements = {
    owe: (run) => {
      owed[run] = true;
    },
  };
  return announcements;
});
