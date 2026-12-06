/**
 * Mounts the dock through the real renderer and answers queries scoped into its shadow root.
 *
 * `@testing-library/dom` is not in the catalog, so `within` is a small root-scoped reader by
 * role and accessible name: an explicit `role`, or the one role a native `button` has; a name
 * from `aria-label`, then `aria-labelledby` resolved in the same root, then the element's text
 * without anything `aria-hidden`. It reads what a reader of the accessibility tree would, which is
 * all a shell test needs.
 *
 * The mount goes through `mountIsland` with the real renderer so a test can reach the model and the
 * sessions; the one public binding, `mountDevtools`, is exercised by its own test. Every dock it
 * mounts is unmounted after the test, and its container removed.
 */
import { afterEach } from "vitest";
import type { DockModel } from "@qadi/devtools";
import { dockRenderer } from "../../src/dock/Renderer.tsx";
import { mountIsland } from "../../src/Mount.ts";
import type { IslandInput, IslandSessions } from "../../src/Mount.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "../../src/Options.ts";

/** What a query matches a name against: the exact text, or a pattern. */
export type NameMatcher = string | RegExp;

/** The queries over one root. */
export interface Within {
  readonly queryAllByRole: (role: string, name?: NameMatcher) => ReadonlyArray<HTMLElement>;
  readonly queryByRole: (role: string, name?: NameMatcher) => HTMLElement | null;
  /** Throws when there is not exactly one match. */
  readonly getByRole: (role: string, name?: NameMatcher) => HTMLElement;
}

const NATIVE_ROLES: Readonly<Record<string, string>> = { button: "button" };

const roleOf = (element: Element): string | undefined =>
  element.getAttribute("role") ?? (Object.hasOwn(NATIVE_ROLES, element.localName) ? NATIVE_ROLES[element.localName] : undefined);

const textOf = (node: Node): string =>
  Array.from(node.childNodes)
    .map((child) =>
      child instanceof Element
        ? child.getAttribute("aria-hidden") === "true"
          ? ""
          : textOf(child)
        : (child.textContent ?? ""),
    )
    .join("");

/** The accessible name of an element of `root`, trimmed. */
export const nameOf = (root: ShadowRoot, element: Element): string => {
  const label = element.getAttribute("aria-label");
  if (label !== null) return label;
  const by = element.getAttribute("aria-labelledby");
  if (by !== null) {
    return by
      .split(/\s+/)
      .map((id) => root.getElementById(id))
      .map((target) => (target === null ? "" : textOf(target)))
      .join(" ")
      .trim();
  }
  return textOf(element).trim();
};

const matches = (wanted: NameMatcher | undefined, name: string): boolean =>
  wanted === undefined || (typeof wanted === "string" ? name === wanted : wanted.test(name));

/** The queries scoped to `root`. */
export const within = (root: ShadowRoot): Within => {
  const queryAllByRole = (role: string, name?: NameMatcher): ReadonlyArray<HTMLElement> =>
    Array.from(root.querySelectorAll<HTMLElement>("*")).filter(
      (element) => roleOf(element) === role && matches(name, nameOf(root, element)),
    );
  return {
    queryAllByRole,
    queryByRole: (role, name) => queryAllByRole(role, name)[0] ?? null,
    getByRole: (role, name) => {
      const found = queryAllByRole(role, name);
      const [only] = found;
      if (found.length !== 1 || only === undefined) {
        throw new Error(`expected one ${role} named ${String(name)}, found ${String(found.length)}`);
      }
      return only;
    },
  };
};

/** A mounted dock: the container the test owns, the open root, the handle and what the renderer was handed. */
export interface MountedDock {
  readonly container: HTMLElement;
  readonly root: ShadowRoot;
  readonly handle: DevtoolsHandle;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  readonly within: Within;
}

const mounted: Array<{ readonly container: HTMLElement; readonly handle: DevtoolsHandle }> = [];

afterEach(() => {
  for (const { container, handle } of mounted.splice(0)) {
    handle.unmount();
    container.remove();
  }
});

const mountInto = (container: HTMLElement, options: MountDevtoolsOptions, adapt: ModelAdapter) => {
  const seen: Array<IslandInput> = [];
  const handle = mountIsland(container, options, {
    render: (input) => {
      seen.push(input);
      return dockRenderer.render({ ...input, model: adapt(input.model) });
    },
  });
  const [input] = seen;
  if (input === undefined) throw new Error("the renderer was not handed its input");
  return { handle, input };
};

/** Changes what the renderer reads from the model: the one seam a panel test uses to hand a panel a view it wrote out. */
export type ModelAdapter = (model: DockModel) => DockModel;

/**
 * Mounts a dock into a fresh `div` of the page, with the real renderer.
 *
 * `remount` mounts, unmounts and mounts again on the one element before it answers, which is what
 * React's StrictMode does to an effect and what `mountIsland` allows (a StrictMode remount): the
 * island's renderer does not wrap its tree in `StrictMode`, so a ported `[StrictMode]` case runs
 * against the boundary where the double mount happens. `adapt` changes the model the renderer reads
 * (the dock's own `model` stays the real one).
 */
export const mountDock = (
  options: MountDevtoolsOptions = {},
  remount = false,
  adapt: ModelAdapter = (model) => model,
): MountedDock => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  if (remount) mountInto(container, options, adapt).handle.unmount();
  const { handle, input } = mountInto(container, options, adapt);
  mounted.push({ container, handle });
  return { container, root: input.root, handle, model: input.model, sessions: input.sessions, within: within(input.root) };
};
