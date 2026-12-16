/**
 * Programmatic focus that shows the one focus ring (ADR-QD-242, DVISL-05).
 *
 * The ring is drawn on `:focus-visible`, and a script's `focus()` after a pointer press does not match it.
 * `focus({ focusVisible: true })` asks for it where the browser supports the option; the stylesheet also
 * draws the ring on `[data-programmatic-focus]`, which this sets, so the ring shows where the option is
 * unsupported too. It is set either way and not detected, because a ring that shows twice is the same ring.
 * The attribute stays until the element loses focus: a node a pointer press moved focus to (`tabindex="-1"`) is
 * matched by no `:focus-visible`, so a ring dropped after a task would vanish from a node that still has focus.
 */

/** `FocusOptions` as the platform now has it; the installed DOM library does not name `focusVisible` yet. */
type FocusVisibleOptions = FocusOptions & { readonly focusVisible: boolean };

const WITH_RING: FocusVisibleOptions = { focusVisible: true };

/** Focuses `element` with the ring, which it keeps until the element loses focus. */
export const focusWithRing = (element: HTMLElement): void => {
  element.setAttribute("data-programmatic-focus", "");
  element.addEventListener("blur", () => element.removeAttribute("data-programmatic-focus"), { once: true });
  element.focus(WITH_RING);
};

/** The element focus is on in `node`'s root (the dock's shadow root), or `null` when that root holds none. */
export const focusIn = (node: HTMLElement): Element | null => {
  const root = node.getRootNode();
  return root instanceof ShadowRoot ? root.activeElement : null;
};

/**
 * Whether a run that ended may move focus to `target`: focus is still in the tabpanel that holds it, still where the press
 * left it (`atPress`), or on nothing at all (its control left with the run). Focus the viewer moved on, to another tab or to
 * the host page, stays where they put it (ledger L-105). The dock lives in a shadow root, so focus outside it reads as that
 * root holding none.
 */
export const focusStillHere = (target: HTMLElement, atPress: Element | null): boolean => {
  const active = focusIn(target);
  if (active !== null) return active === atPress || (target.closest('[role="tabpanel"]') ?? target).contains(active);
  const page = target.ownerDocument.activeElement;
  return page === null || page === target.ownerDocument.body;
};
