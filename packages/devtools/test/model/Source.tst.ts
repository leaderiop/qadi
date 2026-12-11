/**
 * The `Source` seam's types (ARCH-11): a `DecisionLog` is a `Source` as
 * it is, with no adapter, and the old two-field shape is not one — a consumer
 * that ran `backlog` and then `live` independently could lose what happened
 * between them.
 */
import { expect, test } from "tstyche";
import type * as Duration from "effect/Duration";
import type * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import type * as Stream from "effect/Stream";
import type * as Headers from "effect/http/Headers";
import type * as HttpClient from "effect/http/HttpClient";
import type { DecisionLog, DecisionStreamRead, DecodeRefusal, StoredRecord } from "@qadi/core";
import type { Source, SourceRead } from "../../src/model/Source.ts";
import { sourceFromStream } from "../../src/model/StreamSource.ts";

test("a DecisionLog is a Source", () => {
  expect<DecisionLog>().type.toBeAssignableTo<Source>();
});

test("the old backlog-effect-plus-live shape is not a Source", () => {
  expect<{
    readonly backlog: Effect.Effect<ReadonlyArray<StoredRecord>>;
    readonly live: Stream.Stream<StoredRecord>;
  }>().type.not.toBeAssignableTo<Source>();
});

// ARCH-60 moved the prelude's rules into core's `decodeDecisionStream`; the source's options are
// what it checks and passes through to core, plus the host's client layer and its headers.
test("sourceFromStream's options and result: onMalformed receives core's DecodeRefusal", () => {
  expect(sourceFromStream).type.toBe<
    (options: {
      readonly url: string;
      readonly httpClient: Layer.Layer<HttpClient.HttpClient>;
      readonly headers?: Effect.Effect<Headers.Input> | undefined;
      readonly credentials?: RequestCredentials | undefined;
      readonly syncTimeout?: Duration.Input | undefined;
      readonly capacity?: number | undefined;
      readonly onMalformed?: ((frame: string, refusal: DecodeRefusal) => void) | undefined;
      readonly onRetry?:
        | ((retry: { readonly delay: Duration.Duration; readonly lastEventId: string | undefined }) => void)
        | undefined;
    }) => Source
  >();
});

test("core's decoded read is a SourceRead", () => {
  expect<DecisionStreamRead>().type.toBeAssignableTo<SourceRead>();
});
