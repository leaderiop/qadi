/**
 * What the Access tab's panel, focus and style tests share: a catalogue of two roles and one policy, a dock open on the tab, and
 * the steps that write a question and press the run button over it.
 */
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { expect, vi } from "vitest";
import { AttributeResolver, gte, hasAttribute, hasPermission, makeSubject, permission, portsLayer, role } from "@qadi/core";
import { dockText } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { goTo, openDock } from "./fixtures.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";

export const editor = role({ name: "editor", permissions: [permission("docs", "edit"), permission("docs", "read")] });
export const reader = role({ name: "reader", permissions: [permission("docs", "read")] });
export const mayEdit = hasPermission(permission("docs", "edit"));

/** The catalogue the Access tests ask about: the policy `docsEdit`, the roles `editor` and `reader`. */
export const catalogue = { policies: { docsEdit: mayEdit }, roles: [editor, reader] } as const;

/** A dock open on the Access tab; `options` reach the mount. */
export const accessDock = async (options: Parameters<typeof mountDock>[0] = {}): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ catalogue, ...options }));
  await openDock(dock);
  await goTo(dock, /^Access/);
  return dock;
};

/** The first element the panel marks `testId`. */
export const one = (dock: MountedDock, testId: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid=${testId}]`);

/** The one button of the dock named exactly `name`. */
export const named = (dock: MountedDock, name: string): HTMLButtonElement => {
  const found = Array.from(dock.root.querySelectorAll<HTMLButtonElement>("button")).filter((one) => one.textContent?.trim() === name);
  const [only] = found;
  if (found.length !== 1 || only === undefined) throw new Error(`expected one button ${name}, found ${String(found.length)}`);
  return only;
};

export const press = (element: HTMLElement | null): Promise<void> =>
  inAct(() => {
    if (element === null) throw new Error("there is nothing to press");
    element.click();
  });

/** Types `text` into the input labelled `label` and presses Enter in it. */
export const addTo = async (dock: MountedDock, label: string, text: string): Promise<void> => {
  const input = dock.root.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
  if (input === null) throw new Error(`no input labelled ${label}`);
  await inAct(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await inAct(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
};

/** Asks `edit` of `doc-1` with the no-role subject switched off: two candidates, so two cells. */
export const askEditOfDoc = async (dock: MountedDock): Promise<void> => {
  await press(named(dock, dockText.access.form.noRole));
  await addTo(dock, dockText.access.form.addAction, "edit");
  await addTo(dock, dockText.access.form.addResource, "doc-1");
};

/** Presses `Run matrix` and waits for the run to hold a result. */
export const runMatrix = async (dock: MountedDock): Promise<void> => {
  await press(named(dock, dockText.matrix.run(false)));
  await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-matrix-summary")).not.toBeNull()));
};

/** The policy `gatedCatalogue` asks about: it reads one attribute, which the gated port answers when the test opens it. */
export const needsClearance = hasAttribute("clearance", gte(1));
export const gatedCatalogue = { policies: { clearance: needsClearance } } as const;

/**
 * A host port whose one attribute read waits for `open()`, so a test holds a live run in flight and reads the dock while it is.
 * The answer, 5, lets the one cell in.
 */
export const gatedPorts = () => {
  const gate = Effect.runSync(Deferred.make<number>());
  const ports = portsLayer({
    AttributeResolver: Layer.succeed(AttributeResolver, { name: "gated", resolve: () => Deferred.await(gate) }),
  });
  return { ports, open: () => Effect.runSync(Deferred.succeed(gate, 5)) };
};

/** Writes the question that asks `read` of `doc-1` for one typed subject, through the model, so a test need not type it. */
export const askReadOfDoc = (dock: MountedDock): Promise<void> =>
  inAct(() => {
    const { draft } = dock.model.matrix.getSnapshot();
    dock.model.matrix.setQuestion({ ...draft, typed: [makeSubject({ id: "alice" })], actions: ["read"], resources: [{ id: "doc-1" }] });
  });
