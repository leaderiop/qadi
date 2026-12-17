/**
 * The questions panel's input seams, copied for the island from `@qadi/devtools`'s `questionsProp.ts` and
 * `questionsPanelInput.ts`.
 *
 * `questionsProp` is the characterisation's one input seam for the questions thunk: it states the thunk as the dock's
 * `questions` input, and a cell states its poll (`diagnostics`) only where the poll is under test.
 *
 * The old `panelInput` spread a hand-written snapshot onto a panel it rendered with props. The island's panel reads the
 * dock model, so a case hands the dock the guards and the thunk and lets the model join them (`mountGuards`), or hands
 * the renderer a model whose `questions` store answers a view written out by hand (`mountQuestionsView`, `mountHydration`)
 * where the join must not be input: a failed registry, a failed thunk, a hydration view. The views are written out and
 * never built by `joinQuestions` or `hydrationView`, so a defect in either is a failure and not an input.
 */
import type { GateInstance } from "@qadi/core";
import type { AskedQuestionLike, HydrationView, QuestionsSnapshot } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { gatesProp } from "./gatesInput.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { ModelAdapter, MountedDock } from "./mountDock.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

/** The thunk as the dock's `questions` input, over `props`. */
export const questionsProp = (props: DockInputs, questions: () => ReadonlyArray<AskedQuestionLike>): DockInputs => ({
  ...props,
  questions,
});

/** The dock, opened on its Guards tab. */
export const openGuards = async (dock: MountedDock): Promise<MountedDock> => {
  await openDock(dock);
  await goTo(dock, "Guards");
  return dock;
};

/**
 * Mounts a dock over `questions` and `gates` the way a host hands them, opened on the Guards tab.
 *
 * `questions` absent hands no thunk, `[]` hands one that has asked nothing; `gates` absent hands no registry, `[]` one
 * that holds no guard.
 */
export const mountGuards = async (input: {
  readonly questions: ReadonlyArray<AskedQuestionLike> | undefined;
  readonly gates?: ReadonlyArray<GateInstance> | undefined;
  readonly extra?: DockInputs;
}): Promise<MountedDock> => {
  const { questions, gates, extra } = input;
  const dock = await inAct(() =>
    mountDock({
      ...(questions === undefined ? {} : { questions: () => questions }),
      ...(gates === undefined ? {} : { gates: gatesProp(gates) }),
      ...extra,
    }),
  );
  return openGuards(dock);
};

const answering = <A>(value: A) => ({ subscribe: () => () => {}, getSnapshot: () => value });

/** Mounts a dock whose `questions` store answers `snapshot`, opened on the Guards tab. */
export const mountQuestionsView = async (snapshot: QuestionsSnapshot, extra: DockInputs = {}): Promise<MountedDock> => {
  const adapt: ModelAdapter = (model) => ({ ...model, questions: answering(snapshot) });
  return openGuards(await inAct(() => mountDock(extra, false, adapt)));
};

/** Mounts a dock whose `hydration` store answers `view`, opened on the Guards tab. */
export const mountHydration = async (view: HydrationView): Promise<MountedDock> => {
  const adapt: ModelAdapter = (model) => ({ ...model, hydration: answering(view) });
  return openGuards(await inAct(() => mountDock({}, false, adapt)));
};

/** Every element of the dock's root with this `data-testid`. */
export const allByTestId = (dock: MountedDock, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));

/** The first element of the dock's root with this `data-testid`, or `null`. */
export const byTestId = (dock: MountedDock, id: string): HTMLElement | null => allByTestId(dock, id)[0] ?? null;

/** The text of the first element with this `data-testid`; an empty string when there is none. */
export const textOfTestId = (dock: MountedDock, id: string): string => byTestId(dock, id)?.textContent ?? "";
