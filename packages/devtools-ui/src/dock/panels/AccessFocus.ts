/**
 * Where the dock's focus is, for the Access tab's views (ADR-QD-248, rule F1).
 *
 * A run's end, or a permission's withdrawal, moves focus only when the dock's own control held it or the page's focus was
 * lost with the node a press removed; where it sits anywhere else, on the host page or in another control, nothing moves.
 */
import type { FocusNow } from "../../state/AccessView.ts";

/** Where the dock's focus is, read once a run has ended or a control has gone: on `run`, `lost` to the body or the island's host, or `elsewhere`. */
export const focusNow = (container: HTMLElement, run: HTMLElement | null): FocusNow => {
  const root = container.getRootNode();
  if (!(root instanceof ShadowRoot)) return "elsewhere";
  const active = root.activeElement;
  if (active !== null) return active === run ? "run" : "elsewhere";
  // Nothing in the dock holds focus: the page holds it only when it is on the body or on the island's own host.
  const page = container.ownerDocument.activeElement;
  return page === null || page === container.ownerDocument.body || page === root.host ? "lost" : "elsewhere";
};
