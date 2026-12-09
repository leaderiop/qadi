/**
 * What a diff or replay run owes a screen reader, held at the mount and not in a panel (ADR-QD-247, DVPOL-03,
 * DVPOL-04, WR-A-02): a press records the debt, and the run's end pays it once, whichever panel is mounted.
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { describe, expect, it } from "vitest";
import { DiffBase, ImpactReplayState, PolicyDiffState, makeExternalStore, policyDiffPlan, policyDiffText } from "@qadi/devtools";
import { makeRunAnnouncements } from "../../src/state/RunAnnouncements.ts";

const base = DiffBase.Draft({ name: "docs.edit", hash: "abc12345", how: "Pasted" });
const plan = policyDiffPlan([{ from: "Pin", subjectId: "a", input: { subject: { id: "a", roles: ["editor"] }, action: "read" } }]);
const cancelled = PolicyDiffState.Cancelled({ base, partial: undefined, done: 1, total: 5, stale: 0 });
const failed = PolicyDiffState.RunFailed({ base, error: "Defect" });

const fixture = () => {
  const diff = makeExternalStore<PolicyDiffState>(PolicyDiffState.Unavailable());
  const replay = makeExternalStore<ImpactReplayState>(ImpactReplayState.Unavailable());
  const said: Array<string> = [];
  const scope = Scope.makeUnsafe();
  const runs = Effect.runSync(
    makeRunAnnouncements({ policyDiff: diff, impactReplay: replay }, (text) => said.push(text)).pipe(Scope.provide(scope)),
  );
  return { diff, replay, said, runs, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
};

describe("a run's end is announced once, when a press owes it", () => {
  it("says a stopped diff's sentence once, and a second end announces nothing more", () => {
    const { diff, said, runs } = fixture();
    runs.owe("diff");
    diff.set(PolicyDiffState.Running({ base, plan, done: 0, total: 5 }));
    expect(said).toEqual([]);

    diff.set(cancelled);
    diff.set(cancelled);
    expect(said).toEqual([policyDiffText.cancelledAnnouncement]);
  });

  it("says a diff that could not finish in the failure's words", () => {
    const { diff, said, runs } = fixture();
    runs.owe("diff");
    diff.set(failed);
    expect(said).toEqual([policyDiffText.runFailed("Defect")]);
  });

  it("says nothing for a run nobody pressed", () => {
    const { diff, said } = fixture();
    diff.set(cancelled);
    diff.set(failed);
    expect(said).toEqual([]);
  });

  it("forgets a debt whose run was abandoned, so a later run another caller starts is not announced as the pressed one", () => {
    const { diff, said, runs } = fixture();
    runs.owe("diff");
    diff.set(PolicyDiffState.Identical({ base }));
    diff.set(cancelled);
    expect(said).toEqual([]);
  });

  it("keeps the two runs' debts apart", () => {
    const { diff, said, runs } = fixture();
    runs.owe("replay");
    diff.set(cancelled);
    expect(said).toEqual([]);
  });

  it("says nothing once the scope that built it is closed", () => {
    const { diff, said, runs, close } = fixture();
    runs.owe("diff");
    close();
    diff.set(cancelled);
    expect(said).toEqual([]);
  });
});
