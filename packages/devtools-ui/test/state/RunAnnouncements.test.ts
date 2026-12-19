/**
 * What a diff, replay or matrix run owes a screen reader, held at the mount and not in a panel (ADR-QD-247, DVPOL-03,
 * DVPOL-04, WR-A-02): a press records the debt, and the run's end pays it once, whichever panel is mounted.
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { describe, expect, it } from "vitest";
import { DiffBase, ImpactReplayState, MatrixState, PolicyDiffState, WhoCanState, makeExternalStore, matrixText, policyDiffPlan, policyDiffText, whoCanText } from "@qadi/devtools";
import { makeRunAnnouncements } from "../../src/state/RunAnnouncements.ts";
import { allow, resultOf, snapshotOf } from "../support/matrixSnapshot.ts";
import { heldAnswer, whoCanSnapshot } from "../support/whoCanSnapshot.ts";

const base = DiffBase.Draft({ name: "docs.edit", hash: "abc12345", how: "Pasted" });
const plan = policyDiffPlan([{ from: "Pin", subjectId: "a", input: { subject: { id: "a", roles: ["editor"] }, action: "read" } }]);
const cancelled = PolicyDiffState.Cancelled({ base, partial: undefined, done: 1, total: 5, stale: 0 });
const failed = PolicyDiffState.RunFailed({ base, error: "Defect" });

const fixture = () => {
  const diff = makeExternalStore<PolicyDiffState>(PolicyDiffState.Unavailable());
  const replay = makeExternalStore<ImpactReplayState>(ImpactReplayState.Unavailable());
  const matrix = makeExternalStore(snapshotOf());
  const whoCan = makeExternalStore(whoCanSnapshot());
  const said: Array<string> = [];
  const scope = Scope.makeUnsafe();
  const runs = Effect.runSync(
    makeRunAnnouncements({ policyDiff: diff, impactReplay: replay, matrix, whoCan }, (text) => said.push(text)).pipe(Scope.provide(scope)),
  );
  return { diff, replay, matrix, whoCan, said, runs, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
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

describe("a matrix run's end is announced once, when a press owes it (DVEXR-01)", () => {
  const result = resultOf(allow);

  it("says a finished run's summary, from the mount, once", () => {
    const { matrix, said, runs } = fixture();
    runs.owe("matrix");
    matrix.set(snapshotOf({ state: MatrixState.Running({ done: 0, total: 1 }) }));
    expect(said).toEqual([]);
    matrix.set(snapshotOf({ state: MatrixState.Held({ result, stale: [], partial: undefined }) }));
    matrix.set(snapshotOf({ state: MatrixState.Held({ result, stale: ["question"], partial: undefined }) }));
    expect(said).toEqual([matrixText.finishedAnnounced(result)]);
  });

  it("says the stopped sentence for a stopped run and the failure for one that could not finish", () => {
    const stopped = fixture();
    stopped.runs.owe("matrix");
    stopped.matrix.set(snapshotOf({ state: MatrixState.Held({ result, stale: [], partial: { of: 4 } }) }));
    expect(stopped.said).toEqual([matrixText.stoppedAnnounced]);

    const broken = fixture();
    broken.runs.owe("matrix");
    broken.matrix.set(snapshotOf({ state: MatrixState.RunFailed({ error: "Defect" }) }));
    expect(broken.said).toEqual([matrixText.runFailed("Defect")]);
  });

  it("says nothing for a run nobody pressed, and keeps its debt apart from the other runs'", () => {
    const { matrix, diff, said, runs } = fixture();
    matrix.set(snapshotOf({ state: MatrixState.Held({ result, stale: [], partial: undefined }) }));
    expect(said).toEqual([]);

    runs.owe("matrix");
    diff.set(cancelled);
    expect(said).toEqual([]);
  });

  it("forgets a debt whose run was abandoned, and says nothing once the scope is closed", () => {
    const abandoned = fixture();
    abandoned.runs.owe("matrix");
    abandoned.matrix.set(snapshotOf({ state: MatrixState.Idle() }));
    abandoned.matrix.set(snapshotOf({ state: MatrixState.Held({ result, stale: [], partial: undefined }) }));
    expect(abandoned.said).toEqual([]);

    const closed = fixture();
    closed.runs.owe("matrix");
    closed.close();
    closed.matrix.set(snapshotOf({ state: MatrixState.Held({ result, stale: [], partial: undefined }) }));
    expect(closed.said).toEqual([]);
  });
});

describe("a who-can run's end and a withdrawn permission's clearing are announced once (DVEXR-02)", () => {
  it("says a finished run's summary once, from the mount, when a press owed it", () => {
    const { whoCan, said, runs } = fixture();
    runs.owe("whoCan");
    whoCan.set(whoCanSnapshot({ state: WhoCanState.Running({ done: 0, total: 3 }) }));
    const answer = heldAnswer();
    whoCan.set(whoCanSnapshot({ state: answer }));
    whoCan.set(whoCanSnapshot({ state: answer }));
    expect(said).toEqual([whoCanText.finishedAnnounced(answer.answer)]);
  });

  it("says the stopped sentence for a stopped run and the failure for one that could not finish", () => {
    const { whoCan, said, runs } = fixture();
    runs.owe("whoCan");
    whoCan.set(whoCanSnapshot({ state: WhoCanState.Running({ done: 1, total: 3 }) }));
    whoCan.set(whoCanSnapshot({ state: WhoCanState.Held({ answer: heldAnswer().answer, stale: [], partial: { of: 3 } }) }));
    runs.owe("whoCan");
    whoCan.set(whoCanSnapshot({ state: WhoCanState.Running({ done: 0, total: 3 }) }));
    whoCan.set(whoCanSnapshot({ state: WhoCanState.RunFailed({ error: "Defect" }) }));
    expect(said).toEqual([whoCanText.stoppedAnnounced, whoCanText.runFailed("Defect")]);
  });

  it("says nothing for a run nobody pressed", () => {
    const { whoCan, said } = fixture();
    whoCan.set(whoCanSnapshot({ state: WhoCanState.Running({ done: 0, total: 3 }) }));
    whoCan.set(whoCanSnapshot({ state: heldAnswer() }));
    expect(said).toEqual([]);
  });

  it("says the results were cleared once when the grant is withdrawn while a result is held, and nothing otherwise", () => {
    const { whoCan, said } = fixture();
    whoCan.set(whoCanSnapshot({ state: heldAnswer() }));
    whoCan.set(whoCanSnapshot({ offered: false, state: WhoCanState.Idle(), actions: [], resources: [], action: undefined, resource: undefined }));
    whoCan.set(whoCanSnapshot({ offered: false, state: WhoCanState.Idle(), actions: [], resources: [], action: undefined, resource: undefined }));
    expect(said).toEqual([whoCanText.clearedAnnounced]);
  });

  it("says nothing of a withdrawal when no result was held, or when the scope is closed", () => {
    const { whoCan, said, close } = fixture();
    whoCan.set(whoCanSnapshot({ offered: false, state: WhoCanState.Idle() }));
    whoCan.set(whoCanSnapshot({ state: heldAnswer() }));
    close();
    whoCan.set(whoCanSnapshot({ offered: false, state: WhoCanState.Idle() }));
    expect(said).toEqual([]);
  });
});
