/**
 * The resources the log has named: what the Access question form offers beside the ones a viewer types (ADR-QD-248,
 * BEH-QD-1030, DVEXR-01).
 *
 * A read of the entries the dock holds and nothing more. A timeline entry is a record a sink already projected, so a resource
 * the sink's redaction took the id from names nothing here, and only a resource with a string id is offered, because the form's
 * resource is an id (`{ id }`) and the dock never invents the rest of one. The list is most recently logged first, one entry per id, and
 * bounded: an id past the bound is counted in `omitted` and stated, never dropped silently. It holds no state of its own, so
 * it is not a store, and it grows with nothing (the timeline's own bound caps what it reads).
 */
import { resourceIdOf } from "@qadi/core";
import type { Resource } from "@qadi/core";
import type { TimelineEntry } from "./Timeline.ts";

/** The most distinct resources the form lists: a page a select can hold, with the rest counted. */
export const OBSERVED_RESOURCE_BOUND = 50;

/** The resources the log names, and how many more it names than the list holds. */
export interface ObservedResources {
  /** Each a `{ id }`, the most recently logged first. */
  readonly resources: ReadonlyArray<Resource>;
  readonly omitted: number;
}

/** The distinct resource ids the entries name, the most recently logged first, at most {@link OBSERVED_RESOURCE_BOUND} of them. */
export const observedResourcesOf = (entries: ReadonlyArray<TimelineEntry>): ObservedResources => {
  const latest = new Map<string, number>();
  for (const entry of entries) {
    const id = entry._tag === "TimelineDecision" ? resourceIdOf(entry.decision.resource) : undefined;
    if (id !== undefined && (latest.get(id) ?? -Infinity) < entry.at) latest.set(id, entry.at);
  }
  // `Array.prototype.sort` is stable, so two ids logged at one instant keep the order they were first met in.
  const ids = [...latest].sort(([, a], [, b]) => b - a).map(([id]) => id);
  return {
    resources: ids.slice(0, OBSERVED_RESOURCE_BOUND).map((id) => ({ id })),
    omitted: Math.max(0, ids.length - OBSERVED_RESOURCE_BOUND),
  };
};
