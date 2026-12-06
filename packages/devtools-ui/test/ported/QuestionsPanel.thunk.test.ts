/**
 * A questions thunk that throws is stated in the questions panel, and the diagnostics poll keeps running.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.thunk.test.tsx`, written RED on the phase base, where the thunk was a field
 * of the poll's sample and a throw in it stopped every tab's readings. The thunk is the gates feed's, which states a throw
 * the way the registry's is stated, under its own paragraph and its own reason. Every case hands the thunk through
 * `questionsProp`, so the test does not change when the seam flips.
 *
 * Owner row 2 mounts the island in place of the old React dock, row 4 reaches the panel as a tab and row 5 calls it `Guards`.
 * The old Q1 asserted the panel's pick button was present beside a failed thunk: the pick is the toolbar's `Lens` toggle
 * now (row 7), so the same fact is that the toggle is not disabled. Every expected text and value is the old file's.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import { GatePolicy, hasPermission, hasRole, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import type { AskedQuestionLike } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { makeGateRegistryDouble } from "../support/fixtures.ts";
import { lensToggle } from "../support/lensDock.ts";
import { marker } from "../support/gatesInput.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { allByTestId, byTestId, openGuards, questionsProp } from "../support/questionsInput.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

const canRead = hasPermission(permission("doc", "read"));
const isAdmin = hasRole("admin");

/** The locked sentence of the questions-failed copy, up to the reason. */
const QUESTIONS_FAILED = "The questions handed to the dock threw, so what has been asked cannot be shown: ";

const guardA: GateInstance = {
  id: "a",
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: canRead }),
  state: "Allowed",
  decisionId: undefined,
  resource: undefined,
  element: marker(),
};

/** A thunk that throws `thrown` on every call, with a count of the calls made. */
const throwing = (thrown: unknown) => {
  const state = { calls: 0 };
  const thunk = (): ReadonlyArray<AskedQuestionLike> => {
    state.calls += 1;
    throw thrown;
  };
  return { state, thunk };
};

/** The panel, once the dock has built its model and the Guards tab is open. */
const openPanel = async (options: DockInputs): Promise<MountedDock> => openGuards(await inAct(() => mountDock(options)));

const failedText = (dock: MountedDock) => byTestId(dock, "qadi-questions-failed")?.textContent ?? undefined;

const eventuallyFailed = (dock: MountedDock) =>
  vi.waitFor(() => {
    assert.isDefined(failedText(dock));
  });

const status = (dock: MountedDock) => byTestId(dock, "qadi-questions")?.getAttribute("data-diagnostics-status");

describe("a questions thunk that throws", () => {
  it("Q1 a thunk that throws is stated in the questions panel, and the poll keeps running", async () => {
    const guards = makeGateRegistryDouble([guardA]);
    const { state, thunk } = throwing("questions down");
    const dock = await openPanel(
      questionsProp({ gates: guards.registry, diagnostics: { intervalMillis: 10 }, questionsIntervalMillis: 10 }, thunk),
    );
    await eventuallyFailed(dock);
    const text = failedText(dock) ?? "";
    assert.isTrue(text.startsWith(QUESTIONS_FAILED), text);
    assert.include(text, "questions down");
    await vi.waitFor(() => {
      assert.isAtLeast(state.calls, 3);
    });
    assert.strictEqual(status(dock), "Live");
    assert.isNull(byTestId(dock, "qadi-stop-card"));
    assert.isEmpty(allByTestId(dock, "qadi-question-block"));
    // The pick is the toolbar's `Lens` toggle: still offered beside a failed thunk.
    assert.isNull(lensToggle(dock).getAttribute("aria-disabled"));
  });

  it("Q2 a thunk that throws what cannot be described names the questions, not the registry", async () => {
    const unrenderable = new Proxy(
      {},
      {
        get: () => {
          throw new Error("a getter that throws");
        },
        getPrototypeOf: () => {
          throw new Error("a trap that throws");
        },
        ownKeys: () => {
          throw new Error("a trap that throws");
        },
      },
    );
    const guards = makeGateRegistryDouble([guardA]);
    const dock = await openPanel(
      questionsProp({ gates: guards.registry, questionsIntervalMillis: 10 }, throwing(unrenderable).thunk),
    );
    await eventuallyFailed(dock);
    assert.strictEqual(failedText(dock), `${QUESTIONS_FAILED}a value that could not be described`);
  });

  it("Q3 a registry and a thunk that both throw are both stated, the registry first", async () => {
    const guards = makeGateRegistryDouble([guardA]);
    guards.failReads("registry down");
    const dock = await openPanel(
      questionsProp({ gates: guards.registry, questionsIntervalMillis: 10 }, throwing("questions down").thunk),
    );
    await eventuallyFailed(dock);
    const gatesFailed = byTestId(dock, "qadi-gates-failed");
    const questionsFailed = byTestId(dock, "qadi-questions-failed");
    if (gatesFailed === null || questionsFailed === null) throw new Error("both failures are stated");
    assert.isAbove(gatesFailed.compareDocumentPosition(questionsFailed) & Node.DOCUMENT_POSITION_FOLLOWING, 0);
    assert.include(gatesFailed.textContent ?? "", "registry down");
    assert.notInclude(gatesFailed.textContent ?? "", "questions down");
    assert.include(questionsFailed.textContent ?? "", "questions down");
    assert.notInclude(questionsFailed.textContent ?? "", "registry down");
    assert.isEmpty(allByTestId(dock, "qadi-question-block"));
  });

  it("Q4 a thunk that throws and then answers mends with no residue", async () => {
    const guards = makeGateRegistryDouble([guardA]);
    const sick = { failing: true };
    const dock = await openPanel(
      questionsProp({ gates: guards.registry, diagnostics: { intervalMillis: 10 }, questionsIntervalMillis: 10 }, () => {
        if (sick.failing) throw "questions down";
        return [{ policy: canRead }];
      }),
    );
    await eventuallyFailed(dock);
    sick.failing = false;
    await vi.waitFor(() => {
      assert.isUndefined(failedText(dock));
      assert.lengthOf(allByTestId(dock, "qadi-question-block"), 1);
    });
    assert.strictEqual(status(dock), "Live");
  });

  it("Q5 a supplied reading's questions win over a throwing thunk, and no failure is stated", async () => {
    const guards = makeGateRegistryDouble([guardA]);
    const dock = await openPanel(
      questionsProp(
        { gates: guards.registry, diagnostics: { intervalMillis: 10 }, reading: { questions: [{ policy: isAdmin }] } },
        throwing("questions down").thunk,
      ),
    );
    await vi.waitFor(() => {
      assert.strictEqual(status(dock), "Live");
    });
    assert.lengthOf(allByTestId(dock, "qadi-question-block"), 1);
    assert.isUndefined(failedText(dock));
  });
});
