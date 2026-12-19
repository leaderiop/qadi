/**
 * A guard asked in the layer a controller last entered, as a binding asks it (ADR-QD-248, BEH-QD-1036).
 *
 * The entry's subject is the current one, so the question is decided as the sandbox's subject on the sandbox's services,
 * and a hold on its key makes it wait.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { currentSubjectLayer, evaluate } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { StubSeam } from "./stubSeam.ts";

/** The resource every question here is asked of. */
export const doc = { id: "doc-1" };

/** The last entry the seam was handed, or a thrown error that it never was. */
export const lastEntry = (stub: StubSeam) => {
  const entry = stub.entries.at(-1);
  if (entry === undefined) throw new Error("the seam was never entered");
  return entry;
};

/** `policy` asked in the layer the controller last entered. */
export const askedIn = (stub: StubSeam, policy: Policy) => {
  const { layer, subject } = lastEntry(stub);
  return evaluate(policy, { resource: doc, action: "edit" }).pipe(Effect.provide(Layer.merge(layer, currentSubjectLayer(subject))));
};
