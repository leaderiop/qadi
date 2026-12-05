/**
 * Pins the hydration engine's public types: the denied fallback's argument, `dehydrateDecisions`' signature and the reasons a payload or an entry is refused.
 *
 * The seed records' own pins, and the `isAllowed` negative pin with them, moved to
 * `@qadi/core` with the records (ADR-QD-228). Type-level, because a runtime test
 * cannot observe that a call stopped compiling.
 */
import { expect, test } from "tstyche";
import type {
  ClientHydrationDropReason,
  DehydrationDropReason,
  Deny,
  HydrationDropReason,
  SeededDeny,
} from "@qadi/core";
import type { DeniedNode } from "../src/components.tsx";
import type { DehydrateOptions, DehydratedDecisions, HydrateOptions } from "../src/HydrationEngine.ts";
import { dehydrateDecisions } from "../src/HydrationEngine.ts";
import type { DecisionEntry, EntryDropReason, HydrationDrop, PayloadRefusalReason } from "../src/HydrationEvent.ts";

test("a denied fallback is handed an evaluated or a seeded denial", () => {
  expect<Parameters<Extract<DeniedNode, (...args: never) => unknown>>[0]>().type.toBe<
    Deny | SeededDeny
  >();
});

test("dehydrateDecisions' signature and options are pinned (ARCH-51)", () => {
  // ARCH-51 moves the dehydrate direction into the engine behind this function;
  // its type is the public contract and must not move with it.
  expect<Parameters<typeof dehydrateDecisions>>().type.toBe<
    [entries: ReadonlyArray<DecisionEntry>, options?: DehydrateOptions]
  >();
  expect<ReturnType<typeof dehydrateDecisions>>().type.toBe<DehydratedDecisions>();
  expect<keyof DehydrateOptions>().type.toBe<"includeTrace" | "onDropped">();
  expect<DehydrateOptions["includeTrace"]>().type.toBe<boolean | undefined>();
  expect<DehydrateOptions["onDropped"]>().type.toBe<
    ((drop: HydrationDrop<DecisionEntry, DehydrationDropReason>) => void) | undefined
  >();
});

test("one HydrationDrop shape for both ends' onDropped (ARCH-60)", () => {
  // The hydrate side's spelling is unchanged: one type argument still means the
  // client's reasons.
  expect<HydrationDrop<unknown>>().type.toBe<HydrationDrop<unknown, ClientHydrationDropReason>>();
  // One function over every reason serves both ends.
  type Either = (drop: HydrationDrop<unknown, HydrationDropReason>) => void;
  expect<Either>().type.toBeAssignableTo<NonNullable<DehydrateOptions["onDropped"]>>();
  expect<Either>().type.toBeAssignableTo<NonNullable<HydrateOptions["onDropped"]>>();
  // The bare-array hook is gone, so an old caller fails to compile rather than
  // reading a drop record as an array.
  expect<(dropped: ReadonlyArray<DecisionEntry>) => void>().type.not.toBeAssignableTo<
    NonNullable<DehydrateOptions["onDropped"]>
  >();
});

test("the client's reasons are partitioned into whole-payload and per-entry", () => {
  // The two reasons only `@qadi/effect-ui` raises are the exclusion, and no others.
  expect<
    PayloadRefusalReason | EntryDropReason | "StaticPayload" | "PayloadWithFailure"
  >().type.toBe<ClientHydrationDropReason>();
  expect<Extract<PayloadRefusalReason, EntryDropReason>>().type.toBe<never>();
  expect<Extract<PayloadRefusalReason, "StaticPayload" | "PayloadWithFailure">>().type.toBe<never>();
});

test("the payload and entry groups, written out", () => {
  expect<PayloadRefusalReason>().type.toBe<
    "PayloadSubjectMismatch" | "UnsupportedPayloadVersion" | "MalformedPayload" | "PayloadTooDeep"
  >();
  expect<EntryDropReason>().type.toBe<"MalformedEntry" | "UndecodablePolicy" | "EntryTooDeep">();
});
