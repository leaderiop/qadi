/**
 * What the gates feed states when host code re-enters it from inside a read, for each of its two
 * sources, and what a stated failure carries.
 *
 * A source that threw before and throws again is kept by its key, so a read compares its failure
 * with the key of the read before it. A read the host code makes from inside the call (a questions
 * thunk that configures the feed, a registry whose `instances()` does) finishes first, and the
 * read around it must not take that read's key for the one before. Each row hands the feed a
 * source that configures it with a second source and then throws, and asserts the feed ends on the
 * failure of the source it held last, never the failure it held before. A read nested in a read that
 * fails the same way as the failure the feed holds publishes nothing, however it is nested. A failed
 * part also carries its reason and nothing that decides how two reasons compare.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type { AskedRead, RegistryRead } from "../../src/index.ts";
import { gatesFeedOf } from "../builtFeeds.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { guard, heardOn, readPolicy, settleTurns, tick } from "../helpers.ts";

const STALE = "the first failure";
const FRESH = "the failure of the source held last";

/** The `reason` a failed part states, or the tag it was instead. */
const reasonOf = (part: RegistryRead | AskedRead): string => (part._tag === "Failed" ? part.reason : part._tag);

describe("the gates feed's failure when host code re-enters it", () => {
  it.effect("RE1 a registry that configures the feed from inside its read states the failure of the registry held last", () =>
    Effect.gen(function* () {
      const first = makeGateRegistryDouble([guard("a", readPolicy)]);
      first.failReads(new Error(STALE));
      const feed = yield* gatesFeedOf({ gates: first.registry });
      yield* settleTurns;
      assert.include(reasonOf(feed.getSnapshot().registry), STALE);

      const last = makeGateRegistryDouble([guard("b", readPolicy)]);
      last.failReads(new Error(FRESH));
      feed.configure({
        gates: {
          instances: () => {
            feed.configure({ gates: last.registry });
            throw new Error(FRESH);
          },
          subscribe: () => () => {},
        },
      });

      const reason = reasonOf(feed.getSnapshot().registry);
      assert.include(reason, FRESH);
      assert.notInclude(reason, STALE);
    }),
  );

  it.effect("RE2 a questions thunk that configures the feed from inside its read states the failure of the thunk held last", () =>
    Effect.gen(function* () {
      const feed = yield* gatesFeedOf({
        questions: () => {
          throw new Error(STALE);
        },
      });
      yield* settleTurns;
      assert.include(reasonOf(feed.getSnapshot().asked), STALE);

      feed.configure({
        questions: () => {
          feed.configure({
            questions: () => {
              throw new Error(FRESH);
            },
          });
          throw new Error(FRESH);
        },
      });

      const reason = reasonOf(feed.getSnapshot().asked);
      assert.include(reason, FRESH);
      assert.notInclude(reason, STALE);
    }),
  );

  it.effect("RE3 a failed part of either source carries its reason and nothing else the feed compares by", () =>
    Effect.gen(function* () {
      const registry = makeGateRegistryDouble();
      registry.failReads(new Error(STALE));
      const feed = yield* gatesFeedOf({
        gates: registry.registry,
        questions: () => {
          throw new Error(STALE);
        },
      });
      yield* settleTurns;
      const { registry: read, asked } = feed.getSnapshot();

      assert.deepStrictEqual(Object.keys(read).sort(), ["_tag", "reason"]);
      assert.deepStrictEqual(Object.keys(asked).sort(), ["_tag", "reason"]);
    }),
  );

  it.effect("RE4 a registry read that configures the feed with a registry failing the same way, then fails that way itself, notifies nothing", () =>
    Effect.gen(function* () {
      const first = makeGateRegistryDouble([guard("a", readPolicy)]);
      first.failReads(new Error(STALE));
      const feed = yield* gatesFeedOf({ gates: first.registry });
      yield* settleTurns;
      const held = feed.getSnapshot().registry;
      assert.include(reasonOf(held), STALE);
      const heard = heardOn(feed);

      const nested = makeGateRegistryDouble([guard("b", readPolicy)]);
      nested.failReads(new Error(STALE));
      feed.configure({
        gates: {
          instances: () => {
            feed.configure({ gates: nested.registry });
            throw new Error(STALE);
          },
          subscribe: () => () => {},
        },
      });

      assert.strictEqual(heard.calls, 0);
      assert.strictEqual(feed.getSnapshot().registry, held);
    }),
  );

  it.effect("RE5 a questions thunk that configures the feed with a thunk failing the same way, then fails that way itself, notifies nothing", () =>
    Effect.gen(function* () {
      const feed = yield* gatesFeedOf({
        questions: () => {
          throw new Error(STALE);
        },
      });
      yield* settleTurns;
      const held = feed.getSnapshot().asked;
      assert.include(reasonOf(held), STALE);
      const heard = heardOn(feed);

      feed.configure({
        questions: () => {
          feed.configure({
            questions: () => {
              throw new Error(STALE);
            },
          });
          throw new Error(STALE);
        },
      });

      assert.strictEqual(heard.calls, 0);
      assert.strictEqual(feed.getSnapshot().asked, held);
    }),
  );

  const instancesOf = (part: RegistryRead): ReadonlyArray<unknown> | undefined =>
    part._tag === "Read" ? part.instances : undefined;
  const questionsOf = (part: AskedRead): ReadonlyArray<unknown> | undefined =>
    part._tag === "Read" ? part.questions : undefined;

  it.effect("RE6 a registry read that configures the feed with a registry that reads fine leaves the snapshot on the registry the feed watches now", () =>
    Effect.gen(function* () {
      const feed = yield* gatesFeedOf({});
      const nested = makeGateRegistryDouble([guard("b", readPolicy)]);

      feed.configure({
        gates: {
          instances: () => {
            feed.configure({ gates: nested.registry });
            return [];
          },
          subscribe: () => () => {},
        },
      });

      assert.strictEqual(instancesOf(feed.getSnapshot().registry), nested.registry.instances());
    }),
  );

  it.effect("RE7 a questions thunk that configures the feed with a thunk that reads fine leaves the snapshot on the thunk the feed holds, read once per interval", () =>
    Effect.gen(function* () {
      const feed = yield* gatesFeedOf({});
      let outerCalls = 0;
      let heldCalls = 0;

      feed.configure({
        questions: () => {
          outerCalls += 1;
          feed.configure({
            questions: () => {
              heldCalls += 1;
              return [{ policy: readPolicy }];
            },
          });
          return [];
        },
      });

      const read = questionsOf(feed.getSnapshot().asked);
      assert.strictEqual(read?.length, 1);
      const heldBefore = heldCalls;
      yield* tick;
      assert.strictEqual(heldCalls - heldBefore, 1);
      assert.strictEqual(outerCalls, 1);
    }),
  );

  it.effect("RE8 a failure the nested read stored is not kept for a later failure under the key of the read around it", () =>
    Effect.gen(function* () {
      const feed = yield* gatesFeedOf({});
      const nested = makeGateRegistryDouble([guard("b", readPolicy)]);
      nested.failReads(new Error(STALE));

      feed.configure({
        gates: {
          instances: () => {
            feed.configure({ gates: nested.registry });
            throw new Error(FRESH);
          },
          subscribe: () => () => {},
        },
      });
      assert.include(reasonOf(feed.getSnapshot().registry), STALE);

      nested.failReads(new Error(FRESH));

      const reason = reasonOf(feed.getSnapshot().registry);
      assert.include(reason, FRESH);
      assert.notInclude(reason, STALE);
    }),
  );

  it.effect("RE9 a registry notification whose read configures the feed with another registry leaves the snapshot on the registry the feed watches now", () =>
    Effect.gen(function* () {
      const feed = yield* gatesFeedOf({});
      const watched = makeGateRegistryDouble([guard("a", readPolicy)]);
      const other = makeGateRegistryDouble([guard("b", readPolicy)]);
      let armed = false;
      feed.configure({
        gates: {
          instances: () => {
            if (armed) {
              armed = false;
              feed.configure({ gates: other.registry });
            }
            return watched.registry.instances();
          },
          subscribe: watched.registry.subscribe,
        },
      });

      armed = true;
      watched.add(guard("c", readPolicy));

      assert.strictEqual(instancesOf(feed.getSnapshot().registry), other.registry.instances());
    }),
  );

  it.effect("RE10 a tick whose thunk configures the feed with another thunk leaves the snapshot on the thunk the feed holds now", () =>
    Effect.gen(function* () {
      let armed = false;
      const feed = yield* gatesFeedOf({
        questions: () => {
          if (armed) {
            armed = false;
            feed.configure({ questions: () => [{ policy: readPolicy }] });
          }
          return [];
        },
      });
      yield* settleTurns;
      assert.strictEqual(questionsOf(feed.getSnapshot().asked)?.length, 0);

      armed = true;
      yield* tick;

      assert.strictEqual(questionsOf(feed.getSnapshot().asked)?.length, 1);
    }),
  );
});
