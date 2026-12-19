/**
 * What the sandbox says to a screen reader, from the mount (ADR-QD-248, BEH-QD-1038, UI-SPEC announcements).
 *
 * The controller reports each moment a sentence is owed as an event, once, however the command was pressed (the tab, the
 * banner, the lens popover or a host calling the model), and this says the model's sentence for it in the mount's polite
 * region, so it is heard whichever tab is open and whether the dock is open or collapsed. Arming a fault and choosing a hold
 * segment are not events: the segment's `aria-pressed` is that announcement. No sentence is written here, and the
 * controller holds none.
 *
 * An end the page made while the dock was being rebuilt for a new subject has no controller left to report it, because the
 * old run is closed with its controller: `announceInheritedEnd` says it from the new run, once the new dock is drawn.
 */
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import { sandboxText } from "@qadi/devtools";
import type { QuestionsSnapshot, ReadableStore } from "@qadi/devtools";
import type { SandboxController, SandboxEvent } from "../sandbox/Sandbox.ts";
import { questionOf } from "./SandboxView.ts";

/** The sentence an event owes, a closed row per event. */
export const sentenceOf = (event: SandboxEvent, questions: QuestionsSnapshot): string =>
  Match.value(event).pipe(
    Match.tagsExhaustive({
      Started: ({ sandbox }) => sandboxText.startedAnnounced(sandbox),
      Switched: ({ sandbox, capturedAt }) => sandboxText.switchedAnnounced(sandbox, capturedAt),
      Reset: () => sandboxText.resetAnnounced,
      Ended: () => sandboxText.endedAnnounced,
      Withdrawn: () => sandboxText.withdrawnAnnounced,
      Held: ({ hold, key }) => sandboxText.heldAnnounced(hold, questionOf(questions.groups, key)),
      Released: ({ key }) => sandboxText.releasedAnnounced(questionOf(questions.groups, key)),
    }),
  );

/** What the announcements read: the controller's events, and the questions a hold's sentence names. */
export interface SandboxAnnouncementsInput {
  readonly controller: Pick<SandboxController, "events">;
  readonly questions: ReadableStore<QuestionsSnapshot>;
  readonly announce: (text: string) => void;
}

/** Listens to the controller's events for as long as the caller's scope is open, and says each once. */
export const makeSandboxAnnouncements = Effect.fn("qadi.devtoolsUi.makeSandboxAnnouncements")(function* ({
  controller,
  questions,
  announce,
}: SandboxAnnouncementsInput) {
  yield* Effect.acquireRelease(
    Effect.sync(() => controller.events((event) => announce(sentenceOf(event, questions.getSnapshot())))),
    (stop) => Effect.sync(stop),
  );
});

/** The two ends the binding or the dock makes that a rebuild can take away unheard: the page's own, and a withdrawn grant's. */
export type InheritedEnd = "Ended" | "Withdrawn";

/** The end an event is, when the next run owes it, else `undefined`: a reset, a hold and the rest are said where they happen. */
export const inheritedEndOf = (event: SandboxEvent): InheritedEnd | undefined =>
  event._tag === "Ended" || event._tag === "Withdrawn" ? event._tag : undefined;

/**
 * Says how the sandbox ended, for a run that replaced one whose end was not heard: the sentence the old run's region would
 * have said, so a withdrawn grant is not told as a change of subject.
 */
export const announceInheritedEnd = (announce: (text: string) => void, end: InheritedEnd): void =>
  announce(end === "Withdrawn" ? sandboxText.withdrawnAnnounced : sandboxText.endedAnnounced);
