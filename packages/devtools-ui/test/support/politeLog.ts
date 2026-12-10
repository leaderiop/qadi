/**
 * What the dock's polite region said, each distinct write once, in order.
 *
 * A mutation observer on the region records its text whenever it becomes non-empty, so a sentence the announcer set twice
 * is seen twice and one it set once is seen once: a test pins "said once" against what a screen reader would be handed.
 */
import type { MountedDock } from "./mountDock.ts";

/** A running record of the region's sentences; `said` is every non-empty text it held, `stop` ends the observation. */
export interface PoliteLog {
  readonly said: ReadonlyArray<string>;
  readonly stop: () => void;
}

/** Starts recording the dock's polite region. The dock must be open, so the region is in the root. */
export const politeLog = (dock: MountedDock): PoliteLog => {
  const region = dock.root.querySelector("[role=status]");
  if (region === null) throw new Error("the polite region is not in the dock's root");
  const said: Array<string> = [];
  const observer = new MutationObserver(() => {
    const text = region.textContent ?? "";
    if (text !== "") said.push(text);
  });
  observer.observe(region, { childList: true, characterData: true, subtree: true });
  return { said, stop: () => observer.disconnect() };
};
