/**
 * Pins that an event of one hydration side does not compile where another side's is
 * expected, and that each side's hooks require their one reporter slot.
 *
 * Hydration has three sides, each a closed union of its own (`DehydrateEvent`,
 * `HydrateEvent`, `RecheckEvent`) with an emitter and a hooks type of its own. Every
 * refusal below is structural: the `_tag` literal of a member, or a required key of a
 * hooks type, differs, so it holds for every value of the type and not only for a fresh
 * literal, and no pin compares an object literal with a type. Type-level, because a
 * runtime test cannot observe that a union was widened: every plan and emitter would
 * still count and report the same, while an event of another side could now reach an
 * emitter that has no arm for it.
 *
 * Only assignability and equality are pinned. Each emitter returns a plain value, and a
 * callable pin on it would add a row to the repository's negative-pin budget for what an
 * assignability pin on its parameter already says.
 */
import type { AuthSubject } from "@qadi/core";
import { expect, test } from "tstyche";
import type { HydrationPlan, PlannedSeed } from "../src/HydrationEngine.ts";
import { planDehydration, planHydration } from "../src/HydrationEngine.ts";
import type {
  DehydrateEvent,
  DehydrateHooks,
  HydrateEvent,
  HydrateHooks,
  HydrationEvent,
  RecheckEvent,
  RecheckHooks,
} from "../src/HydrationEvent.ts";
import { emitDehydrate, emitHydrate, emitRecheck } from "../src/HydrationEvent.ts";
import type { AskedQuestion } from "../src/QuestionBook.ts";
import type { HydrationSeedLookup } from "../src/SeededQuestion.ts";

// Each member of a side, named so a pin can say what a member is and is not. This names a
// member to pin it; it does not derive a side from the sum.
type Dehydrated = Extract<DehydrateEvent, { readonly _tag: "Dehydrated" }>;
type LeftOut = Extract<DehydrateEvent, { readonly _tag: "LeftOut" }>;
type PayloadRefused = Extract<HydrateEvent, { readonly _tag: "PayloadRefused" }>;
type EntriesDropped = Extract<HydrateEvent, { readonly _tag: "EntriesDropped" }>;
type Seeded = Extract<HydrateEvent, { readonly _tag: "Seeded" }>;
type Rechecked = Extract<RecheckEvent, { readonly _tag: "Rechecked" }>;

// An emitter's first parameter, as the type a caller must supply.
type DehydrateEvents = Parameters<typeof emitDehydrate>[0];
type HydrateEvents = Parameters<typeof emitHydrate>[0];
type RecheckOne = Parameters<typeof emitRecheck>[0];

test("each side's tags are written out", () => {
  expect<DehydrateEvent["_tag"]>().type.toBe<"Dehydrated" | "LeftOut">();
  expect<HydrateEvent["_tag"]>().type.toBe<"PayloadRefused" | "EntriesDropped" | "Seeded">();
  expect<RecheckEvent["_tag"]>().type.toBe<"Rechecked">();
});

test("the full union is the three sides and nothing else", () => {
  expect<HydrationEvent>().type.toBe<DehydrateEvent | HydrateEvent | RecheckEvent>();
  expect<HydrationEvent["_tag"]>().type.toBe<
    "Dehydrated" | "LeftOut" | "PayloadRefused" | "EntriesDropped" | "Seeded" | "Rechecked"
  >();
});

test("no dehydrate event is a hydrate or re-check event", () => {
  expect<Dehydrated>().type.toBeAssignableTo<DehydrateEvent>();
  expect<Dehydrated>().type.not.toBeAssignableTo<HydrateEvent>();
  expect<Dehydrated>().type.not.toBeAssignableTo<RecheckEvent>();
  expect<LeftOut>().type.toBeAssignableTo<DehydrateEvent>();
  expect<LeftOut>().type.not.toBeAssignableTo<HydrateEvent>();
  expect<LeftOut>().type.not.toBeAssignableTo<RecheckEvent>();
});

test("no hydrate event is a dehydrate or re-check event", () => {
  expect<PayloadRefused>().type.toBeAssignableTo<HydrateEvent>();
  expect<PayloadRefused>().type.not.toBeAssignableTo<DehydrateEvent>();
  expect<PayloadRefused>().type.not.toBeAssignableTo<RecheckEvent>();
  expect<EntriesDropped>().type.toBeAssignableTo<HydrateEvent>();
  expect<EntriesDropped>().type.not.toBeAssignableTo<DehydrateEvent>();
  expect<EntriesDropped>().type.not.toBeAssignableTo<RecheckEvent>();
  expect<Seeded>().type.toBeAssignableTo<HydrateEvent>();
  expect<Seeded>().type.not.toBeAssignableTo<DehydrateEvent>();
  expect<Seeded>().type.not.toBeAssignableTo<RecheckEvent>();
});

test("a re-check is neither a dehydrate nor a hydrate event", () => {
  expect<Rechecked>().type.toBeAssignableTo<RecheckEvent>();
  expect<Rechecked>().type.not.toBeAssignableTo<DehydrateEvent>();
  expect<Rechecked>().type.not.toBeAssignableTo<HydrateEvent>();
});

test("each planner's events are its own side's", () => {
  expect<ReturnType<typeof planDehydration>["events"]>().type.toBe<ReadonlyArray<DehydrateEvent>>();
  expect<ReturnType<typeof planHydration>["events"]>().type.toBe<ReadonlyArray<HydrateEvent>>();
});

test("the hydration planner takes a payload and a subject, its plan holds questions with their seeds, and the seed lookup takes the question", () => {
  expect<Parameters<typeof planHydration>>().type.toBe<[payload: unknown, subject: AuthSubject]>();
  expect<HydrationPlan["seeds"]>().type.toBe<ReadonlyArray<PlannedSeed>>();
  expect<Parameters<HydrationSeedLookup>>().type.toBe<[question: AskedQuestion]>();
});

test("a re-check array is not a plan-side emitter's events", () => {
  expect<ReadonlyArray<DehydrateEvent>>().type.toBeAssignableTo<DehydrateEvents>();
  expect<ReadonlyArray<RecheckEvent>>().type.not.toBeAssignableTo<DehydrateEvents>();
  expect<ReadonlyArray<HydrateEvent>>().type.toBeAssignableTo<HydrateEvents>();
  expect<ReadonlyArray<RecheckEvent>>().type.not.toBeAssignableTo<HydrateEvents>();
});

test("a plan-side emitter does not take the other plan side's events", () => {
  expect<ReadonlyArray<DehydrateEvent>>().type.toBeAssignableTo<DehydrateEvents>();
  expect<ReadonlyArray<HydrateEvent>>().type.not.toBeAssignableTo<DehydrateEvents>();
  expect<ReadonlyArray<HydrateEvent>>().type.toBeAssignableTo<HydrateEvents>();
  expect<ReadonlyArray<DehydrateEvent>>().type.not.toBeAssignableTo<HydrateEvents>();
});

test("the re-check emitter takes one re-check event and no other side's", () => {
  expect<RecheckEvent>().type.toBeAssignableTo<RecheckOne>();
  expect<DehydrateEvent>().type.not.toBeAssignableTo<RecheckOne>();
  expect<HydrateEvent>().type.not.toBeAssignableTo<RecheckOne>();
});

test("each side's hooks name exactly one slot", () => {
  expect<keyof DehydrateHooks>().type.toBe<"leftOut">();
  expect<keyof HydrateHooks>().type.toBe<"dropped">();
  expect<keyof RecheckHooks>().type.toBe<"mismatch">();
});

test("a type with no reporter slot is not a side's hooks, and a slot set to undefined is", () => {
  expect<{ readonly leftOut: undefined }>().type.toBeAssignableTo<DehydrateHooks>();
  expect<Record<never, never>>().type.not.toBeAssignableTo<DehydrateHooks>();
  expect<{ readonly dropped: undefined }>().type.toBeAssignableTo<HydrateHooks>();
  expect<Record<never, never>>().type.not.toBeAssignableTo<HydrateHooks>();
  expect<{ readonly mismatch: undefined }>().type.toBeAssignableTo<RecheckHooks>();
  expect<Record<never, never>>().type.not.toBeAssignableTo<RecheckHooks>();
});
