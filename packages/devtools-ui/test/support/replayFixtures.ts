/**
 * What the island's replay tests share: a policy and the draft that lets one role out of it, the records of real
 * evaluations of the policy for three subjects, and the steps that hold the draft and open the Diff view over a
 * mounted dock.
 *
 * A fixtures module and not an export of a test file, because importing a test file runs its tests again. The records
 * come from a real `evaluate`, so the replay's calibration reads the traces the evaluator wrote and reproduces them.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { expect, vi } from "vitest";
import { Decided, EvaluationServicesNone, anyOf, currentSubjectLayer, evaluate, hasRole, makeSubject } from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import { dockText } from "@qadi/devtools";
import type { ImpactReplaySession, ImpactReplayState } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { button, holdDraft, press } from "./diffFixtures.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { ModelAdapter, MountedDock } from "./mountDock.ts";
import { decisionRecord, sourceOf } from "./records.ts";

/** What the replay runs over: an editor or an owner is let in. */
export const replayBase: Policy = anyOf([hasRole("editor"), hasRole("owner")]);

/** The draft that lets an owner out: the owner's recorded allow turns into a deny. */
export const withoutOwner: Policy = hasRole("editor");

/** The record of one real evaluation of `policy` for `id` holding `roles`, asking `read`. */
export const replayRecord = (
  policy: Policy,
  id: string,
  roles: ReadonlyArray<string>,
  options: { readonly at?: number; readonly environment?: string } = {},
): Promise<StoredRecord> =>
  Effect.runPromise(
    evaluate(policy, {}).pipe(
      Effect.provide(
        Layer.mergeAll(
          currentSubjectLayer(makeSubject({ id, roles, permissions: [], attributes: {} })),
          EvaluationServicesNone,
        ),
      ),
      Effect.map((decision) =>
        decisionRecord({
          evaluationId: decision.evaluationId,
          subjectId: id,
          action: "read",
          policy,
          at: options.at ?? 1_000,
          ...(options.environment === undefined ? {} : { environment: options.environment }),
          outcome: new Decided({ decision }),
        }),
      ),
    ),
  );

/** Three recorded allows of `replayBase`: two editors and one owner. */
export const threeAllows = async (): Promise<ReadonlyArray<StoredRecord>> => [
  await replayRecord(replayBase, "alice", ["editor"], { at: 1_000 }),
  await replayRecord(replayBase, "bob", ["editor"], { at: 2_000 }),
  await replayRecord(replayBase, "carol", ["owner"], { at: 3_000 }),
];

/**
 * A dock open on the Policies tab over `records`, `draft` held and the Diff view open; `adapt` changes what the renderer reads
 * from the model.
 */
export const replayDock = async (
  records: ReadonlyArray<StoredRecord>,
  draft: Policy,
  adapt: ModelAdapter = (model) => model,
): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ source: sourceOf(records) }, false, adapt));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await openDock(dock);
  await goTo(dock, /^Policies/);
  await holdDraft(dock, draft);
  await press(button(dock, dockText.diff.diff));
  return dock;
};

/** A replay session that always reads `state`, which a panel test hands the renderer in place of the model's own. */
export const replayingAs = (state: ImpactReplayState): ImpactReplaySession => ({
  subscribe: () => () => undefined,
  getSnapshot: () => state,
  run: () => undefined,
  stop: () => undefined,
});

/** Holds every animation frame the replay's chunked run asks for until the test releases them. */
export const holdFrames = () => {
  const held = new Map<number, FrameRequestCallback>();
  let next = 1;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback): number => {
    const id = next;
    next += 1;
    held.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number): void => void held.delete(id));
  return {
    release: (): Promise<void> =>
      inAct(() => {
        for (const [id, callback] of held) {
          held.delete(id);
          callback(0);
        }
      }),
  };
};
