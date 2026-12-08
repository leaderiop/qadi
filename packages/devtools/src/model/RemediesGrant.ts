/**
 * Whether the server grants this viewer remedies: one probe of its remedies route (ADR-QD-246, DVEXP-02).
 *
 * `fetchRemediesGrant` makes the one request `fetchDiagnostics` makes (`getOnce`: the host's headers run once,
 * `cache: "no-store"`, `redirect: "manual"`, no `traceparent`) and answers {@link RemediesGrant.Granted} only for
 * an exact 204, the status `remediesRoute` answers its permission's holder with. Every other answer is
 * {@link RemediesGrant.NotGranted}: a 200 that is some other server's page, a 403, a 404, the opaque redirect a
 * browser reports as status 0, a request that could not be made and a headers effect that dies or fails. So a
 * viewer is granted only by the route that grants, never by an answer that merely was not a refusal. It never
 * fails, and an interruption is not an answer and passes through.
 *
 * The dock reads the answer from its `remediesGrant` store and computes no remedy without it (T-124-01).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { getOnce, neverFailing } from "./RemoteDiagnostics.ts";
import type { FetchDiagnosticsOptions } from "./RemoteDiagnostics.ts";

/** Whether the server granted remedies to this viewer: `Granted` for an exact 204 of the remedies route only. */
export type RemediesGrant = Data.TaggedEnum<{
  Granted: {};
  NotGranted: {};
}>;

export const RemediesGrant = Data.taggedEnum<RemediesGrant>();

const probeRemedies = Effect.fn("qadi.devtools.fetchRemediesGrant")(function* (
  options: FetchDiagnosticsOptions,
): Effect.fn.Return<RemediesGrant> {
  const answer = yield* getOnce(options, (response) => Effect.succeed(response.status === 204));
  return Result.isSuccess(answer) && answer.success ? RemediesGrant.Granted() : RemediesGrant.NotGranted();
});

/** Probes the remedies route once; `options.url` is that route's own URL. Never fails. */
export const fetchRemediesGrant = (options: FetchDiagnosticsOptions): Effect.Effect<RemediesGrant> =>
  neverFailing<RemediesGrant>(probeRemedies(options), RemediesGrant.NotGranted());
