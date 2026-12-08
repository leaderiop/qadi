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
