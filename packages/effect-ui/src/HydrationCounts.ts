/**
 * The one module of `@qadi/effect-ui` that writes core's five hydration counters.
 *
 * Every write is an off-fiber `updateUnsafe` with `Context.empty()`, which lands in the default
 * `MetricRegistry`, where `@qadi/devtools`' `hydrationActivity` reads (ADR-QD-052: both ends name
 * the default registry). An on-fiber `Metric.update` would write whichever registry the fiber
 * carries, and a host that provides its own would detach the dock's reader, so the five counters
 * are named here and nowhere else in the package: the house-style rule `effect-ui-hydration-counts`
 * refuses any other `packages/effect-ui/src` file that names one (ADR-QD-240).
 *
 * A page-state refusal is a hydration drop, and {@link dropReasonOf} is the one closed table that
 * says which: a seventh refusal is a compile error there, so none goes uncounted.
 *
 * Package-private and out of the barrel. No `"use client"`: a server render counts too.
 */
import {
  hydrationDehydratedTotal,
  hydrationDroppedTotal,
  hydrationMismatchesTotal,
  hydrationRechecksTotal,
  hydrationSeededTotal,
} from "@qadi/core";
import type { HydrationDropReason } from "@qadi/core";
import * as Context from "effect/Context";
import * as Match from "effect/Match";
import type { PageStateRefusal } from "./PageState.ts";

/** The empty context, built once. Resolves every reference to its default, the default registry included. */
const registry = Context.empty();

/** The hydration drop reason a page-state refusal is counted under. */
export const dropReasonOf: (refusal: PageStateRefusal) => HydrationDropReason = Match.type<PageStateRefusal>().pipe(
  Match.tagsExhaustive({
    NotJson: (): HydrationDropReason => "MalformedPayload",
    Malformed: (): HydrationDropReason => "MalformedPayload",
    TooDeep: (): HydrationDropReason => "PayloadTooDeep",
    ForeignSubject: (): HydrationDropReason => "PayloadSubjectMismatch",
    Static: (): HydrationDropReason => "StaticPayload",
    Failure: (): HydrationDropReason => "PayloadWithFailure",
  }),
);

/** One decision a server-role layer answered for a page, which becomes a dehydrated entry. */
export const countDehydrated = (): void => {
  hydrationDehydratedTotal.updateUnsafe(1, registry);
};

/** The `count` decision entries a client adopted from a page state. */
export const countSeeded = (count: number): void => {
  hydrationSeededTotal.updateUnsafe(count, registry);
};

/** One page state refused whole, under `reason`. */
export const countDropped = (reason: HydrationDropReason): void => {
  hydrationDroppedTotal.updateUnsafe(reason, registry);
};

/** One seeded question the client has since answered for itself. */
export const countRecheck = (): void => {
  hydrationRechecksTotal.updateUnsafe(1, registry);
};

/** One re-check whose verdict differed from its seed. */
export const countMismatch = (): void => {
  hydrationMismatchesTotal.updateUnsafe(1, registry);
};
