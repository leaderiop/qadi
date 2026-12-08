/**
 * Programmatic focus that shows the one focus ring (ADR-QD-242, DVISL-05).
 *
 * The ring is drawn on `:focus-visible`, and a script's `focus()` after a pointer press does not match it.
 * `focus({ focusVisible: true })` asks for it where the browser supports the option; the stylesheet also
 * draws the ring on `[data-programmatic-focus]`, which this sets for one task, so the ring shows where the
 * option is unsupported too. It is set either way and not detected, because a ring that shows twice is the
 * same ring.
 *
 * `focusWithRing` drops the attribute after one task. A target that is a heading or a result a pointer press
 * moves focus to (`tabindex="-1"`, matched by no `:focus-visible` after that press) keeps the ring for as long
 * as it holds focus: `focusAndHoldRing` removes the attribute on `blur`, so the ring does not flash for a task
 * and vanish from a node that still has focus.
 */

/** `FocusOptions` as the platform now has it; the installed DOM library does not name `focusVisible` yet. */
type FocusVisibleOptions = FocusOptions & { readonly focusVisible: boolean };

const WITH_RING: FocusVisibleOptions = { focusVisible: true };

/** Focuses `element` with the ring, and drops the fallback attribute after one task. */
export const focusWithRing = (element: HTMLElement): void => {
  element.setAttribute("data-programmatic-focus", "");
  element.focus(WITH_RING);
  // A task, not a frame, as the UI contract says: the attribute is a fallback for one focus change, never a state.
  setTimeout(() => element.removeAttribute("data-programmatic-focus"), 0);
};

/** Focuses `element` with the ring and keeps it until the element loses focus. */
export const focusAndHoldRing = (element: HTMLElement): void => {
  element.setAttribute("data-programmatic-focus", "");
  element.addEventListener("blur", () => element.removeAttribute("data-programmatic-focus"), { once: true });
  element.focus(WITH_RING);
};
