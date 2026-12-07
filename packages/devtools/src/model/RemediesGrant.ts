/**
 * Whether the server grants the viewer remedies (ADR-QD-246, DVEXP-02).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type { FetchDiagnosticsOptions } from "./RemoteDiagnostics.ts";

export type RemediesGrant = Data.TaggedEnum<{
  Granted: {};
  NotGranted: {};
}>;

export const RemediesGrant = Data.taggedEnum<RemediesGrant>();

export const fetchRemediesGrant = (_options: FetchDiagnosticsOptions): Effect.Effect<RemediesGrant> =>
  Effect.succeed(RemediesGrant.NotGranted());
