/** What the view-as tests share: a dock open on the Sandbox tab over a stub seam and the catalogue, and the steps that press and choose in it. */
import { expect, vi } from "vitest";
import { editor, reader } from "./accessFixtures.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";
import { startButton } from "./sandboxTab.ts";
import { stubSeam } from "./stubSeam.ts";
import type { StubSeam } from "./stubSeam.ts";
import { dockText } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";

/** The catalogue the view-as tests choose declared roles from. */
export const roles = { policies: {}, roles: [editor, reader] } as const;

/** A dock over `stub` (or a default one) and `options`, open on the Sandbox tab. */
export const viewAsDock = async (
  stub: StubSeam = stubSeam(),
  options: Parameters<typeof mountDock>[0] = {},
): Promise<{ readonly dock: MountedDock; readonly stub: StubSeam }> => {
  const dock = await inAct(() => mountDock({ catalogue: roles, sandboxSeam: stub.seam, ...options }));
  await openDock(dock);
  await goTo(dock, /^Sandbox/);
  return { dock, stub };
};

/** Presses `Start sandbox` and waits for the on state. */
export const startSandbox = async (dock: MountedDock): Promise<void> => {
  await inAct(() => startButton(dock).click());
  await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.reset)).not.toBeNull()));
};

/** The one element the tab marks `testId`, or null. */
export const found = (dock: MountedDock, testId: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid=${testId}]`);

/** The `Subject` select. */
export const subjectSelect = (dock: MountedDock): HTMLSelectElement => {
  const select = found(dock, "qadi-sandbox-subject");
  if (!(select instanceof HTMLSelectElement)) throw new Error("the Subject select is not drawn");
  return select;
};

/** The texts of the select's options, group by group (a group's label first), the empty placeholder left out. */
export const optionsOf = (dock: MountedDock): ReadonlyArray<string> =>
  Array.from(subjectSelect(dock).children).flatMap((child) =>
    child instanceof HTMLOptGroupElement
      ? [`[${child.label}]`, ...Array.from(child.querySelectorAll("option")).map((option) => option.textContent ?? "")]
      : child instanceof HTMLOptionElement && child.value !== ""
        ? [child.textContent ?? ""]
        : [],
  );

/** Chooses the option reading `text`, the way a viewer's pick fires the select's change. */
export const choose = (dock: MountedDock, text: string): Promise<void> =>
  inAct(() => {
    const select = subjectSelect(dock);
    const option = Array.from(select.querySelectorAll("option")).find((one) => one.textContent === text);
    if (option === undefined) throw new Error(`no option reads ${text}`);
    select.value = option.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });

/** Presses `Another subject`. */
export const pressAnother = (dock: MountedDock): Promise<void> =>
  inAct(() => dock.within.getByRole("button", dockText.sandbox.anotherSubject).click());

/** What the sandbox decides as now, as the controller holds it. */
export const sandboxNow = (dock: MountedDock) => dock.sessions.sandbox.state.getSnapshot().sandbox;
