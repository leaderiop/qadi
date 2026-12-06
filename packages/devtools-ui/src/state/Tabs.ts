/**
 * The dock's tabs as pure state: their order, their labels and the keys that move between
 * them (ADR-QD-242, DVISL-04).
 *
 * Everything is keyed by the model's closed `TabId`, so a tab the model gains is a compile error
 * here until it has a label, and the key function can only answer a tab that exists.
 */
import type { TabId } from "@qadi/devtools";
import { formatCount } from "./Words.ts";

/** The tabs in the order the tablist shows them, which the former `DevtoolsDock` kept. */
export const TAB_ORDER: ReadonlyArray<TabId> = Object.freeze([
  "log",
  "inspector",
  "policies",
  "roles",
  "services",
  "simulator",
  "questions",
]);

/**
 * What each tab says. The guards tab was `React`: the dock describes it by what it shows, the
 * registered guards, and no longer by the binding that registers them (a one-way relabel).
 */
export const TAB_LABELS: Readonly<Record<TabId, string>> = Object.freeze({
  log: "Log",
  inspector: "Inspector",
  policies: "Policies",
  roles: "Roles",
  services: "Services",
  simulator: "Simulator",
  questions: "Guards",
});

const FIRST: TabId = "log";
const LAST: TabId = "questions";

/**
 * The tab a key on the tablist moves to, or `undefined` for a key it does not handle.
 *
 * ArrowRight is the next tab and ArrowLeft the previous, both wrapping; Home is the first and End
 * the last. The vertical arrows and Tab are left to the page: Tab leaves the tablist for its panel.
 */
export const tabKey = (key: string, current: TabId): TabId | undefined => {
  const at = TAB_ORDER.indexOf(current);
  if (key === "ArrowRight") return TAB_ORDER[(at + 1) % TAB_ORDER.length];
  if (key === "ArrowLeft") return TAB_ORDER[(at - 1 + TAB_ORDER.length) % TAB_ORDER.length];
  if (key === "Home") return FIRST;
  if (key === "End") return LAST;
  return undefined;
};

/** The Log tab's count as the tablist shows it: `0`, `1`, `5,000`. Fixed to en-US, so a host's locale never moves it. */
export const logTabCount = formatCount;

const TAB_COUNTS: Readonly<Record<TabId, ((logRows: number) => string) | undefined>> = Object.freeze({
  log: logTabCount,
  inspector: undefined,
  policies: undefined,
  roles: undefined,
  services: undefined,
  simulator: undefined,
  questions: undefined,
});

/**
 * The count a tab shows after its label, or `undefined` for a tab that shows none.
 *
 * Only the Log tab has one, its row count; a closed row per tab, so a tab the model gains is a
 * compile error until it says whether it counts.
 */
export const tabCount = (tab: TabId, logRows: number): string | undefined => TAB_COUNTS[tab]?.(logRows);
