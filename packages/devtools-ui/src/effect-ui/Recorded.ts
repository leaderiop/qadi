/**
 * The state of each instance of a page at a position of its message log (ADR-QD-246, BEH-QD-992).
 *
 * `recordedAt(entries, seq)` folds the entries at or before `seq`, oldest first, into the `Recorded` state
 * `BrowserHost.Controllable.pause` paints from: an instance's Model comes from its last `Mounted` or
 * `Update`, its queries from `Mounted` and then each `QueryChanged` by name, and its props from `Mounted`
 * and then each `PropsChanged`. An instance whose `Unmounted` is at or before `seq` has no state, and a
 * path that mounted again answers the later instance, whose entries alone count from then on (an entry of
 * the instance it replaced, logged late, is ignored). It is pure, so the island's mutation run can hold it.
 */
import * as Match from "effect/Match";
import type { MessageLog } from "effect/ui";
import type * as UiHtml from "effect/ui/html";

interface Slot {
  readonly instance: number;
  readonly model: unknown;
  readonly props: unknown;
  readonly queries: { readonly [name: string]: unknown } | undefined;
}

type Slots = Map<string, Slot>;

/** What one entry does to the slots it is handed: the matcher is built once, and each arm answers the step to run. */
const stepOf = Match.type<MessageLog.Entry>().pipe(
  Match.tag("Mounted", (e) => (slots: Slots): void => {
    slots.set(e.path, { instance: e.instance, model: e.model, props: e.props, queries: e.queries });
  }),
  Match.tag("Update", (e) => (slots: Slots): void => {
    const slot = slots.get(e.path);
    if (slot?.instance === e.instance) slots.set(e.path, { ...slot, model: e.model });
  }),
  Match.tag("PropsChanged", (e) => (slots: Slots): void => {
    const slot = slots.get(e.path);
    if (slot?.instance === e.instance) slots.set(e.path, { ...slot, props: e.props });
  }),
  Match.tag("QueryChanged", (e) => (slots: Slots): void => {
    const slot = slots.get(e.path);
    if (slot?.instance === e.instance) slots.set(e.path, { ...slot, queries: { ...slot.queries, [e.name]: e.result } });
  }),
  Match.tag("Unmounted", (e) => (slots: Slots): void => {
    if (slots.get(e.path)?.instance === e.instance) slots.delete(e.path);
  }),
  Match.orElse(() => (): void => undefined),
);

/** The page's state at `seq`: a function from an instance path to its recorded state, `undefined` for a path with none. */
export const recordedAt = (
  entries: ReadonlyArray<MessageLog.Entry>,
  seq: number,
): ((path: string) => UiHtml.BrowserHost.Recorded | undefined) => {
  const slots: Slots = new Map();
  for (const entry of entries) if (entry.seq <= seq) stepOf(entry)(slots);
  return (path) => {
    const slot = slots.get(path);
    return slot === undefined ? undefined : { model: slot.model, props: slot.props, queries: slot.queries };
  };
};
