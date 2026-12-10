/**
 * Whether the server grants this viewer a devtools capability: one probe of its route, granted on an exact 204 only.
 *
 * `fetchGrant` makes the one request `fetchDiagnostics` makes (`getOnce`: the host's headers run once,
 * `cache: "no-store"`, `redirect: "manual"`, no `traceparent`) and answers {@link Grant.Granted} only for an
 * exact 204, the status a capability's route answers its permission's holder with. Every other answer is
 * {@link Grant.NotGranted}: a 200 that is some other server's page, a 403, a 404, the opaque redirect a browser
 * reports as status 0, a request that could not be made and a headers effect that dies or fails. So a viewer is
 * granted only by the route that grants, never by an answer that merely was not a refusal. It never fails, and an
 * interruption is not an answer and passes through.
 *
 * One concept serves every capability (ADR-QD-248, amending ADR-QD-246): the dock reads each answer from its
 * `grants` store and computes no remedy and asks no who-can question without it (T-124-01), and a withdrawal
 * clears what its capability allowed by one rule. A capability is a member of the closed {@link DevtoolsCapability}
 * union and so is its row of {@link Grants}, so a new one is a compile error wherever every capability is read.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { getOnce, neverFailing } from "./RemoteDiagnostics.ts";
import type { FetchDiagnosticsOptions } from "./RemoteDiagnostics.ts";

/** The devtools capabilities a server's route can grant a viewer: the remedies, who-can and why-not routes. */
export type DevtoolsCapability = "remedies" | "whoCan" | "whyNot";

/** Each capability, spelled once: a missing member is a compile error, and the order is `DEVTOOLS_CAPABILITIES`'. */
const CAPABILITY_ORDER: { readonly [C in DevtoolsCapability]: C } = {
  remedies: "remedies",
  whoCan: "whoCan",
  whyNot: "whyNot",
};

/** Every {@link DevtoolsCapability}, in a fixed order. */
export const DEVTOOLS_CAPABILITIES: ReadonlyArray<DevtoolsCapability> = Object.values(CAPABILITY_ORDER);

/** Whether the server granted a capability to this viewer: `Granted` for an exact 204 of that capability's route only. */
export type Grant = Data.TaggedEnum<{
  Granted: {};
  NotGranted: {};
}>;

export const Grant = Data.taggedEnum<Grant>();

/** One {@link Grant} per capability. */
export type Grants = { readonly [C in DevtoolsCapability]: Grant };

/** The grants a function of the capability answers, one row per capability. */
export const grantsOf = (answer: (capability: DevtoolsCapability) => Grant): Grants => ({
  remedies: answer("remedies"),
  whoCan: answer("whoCan"),
  whyNot: answer("whyNot"),
});

const probe = Effect.fn("qadi.devtools.fetchGrant")(function* (
  capability: DevtoolsCapability,
  options: FetchDiagnosticsOptions,
): Effect.fn.Return<Grant> {
  yield* Effect.annotateCurrentSpan("qadi.devtools.capability", capability);
  const answer = yield* getOnce(options, (response) => Effect.succeed(response.status === 204));
  return Result.isSuccess(answer) && answer.success ? Grant.Granted() : Grant.NotGranted();
});

/** Probes `capability`'s route once; `options.url` is that route's own URL. Never fails. */
export const fetchGrant = (capability: DevtoolsCapability, options: FetchDiagnosticsOptions): Effect.Effect<Grant> =>
  neverFailing<Grant>(probe(capability, options), Grant.NotGranted());
