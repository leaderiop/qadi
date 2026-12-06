/**
 * The Effect UI wrapper over the island: a `Mount` whose body is `mountDevtools` (ADR-QD-242,
 * BEH-QD-956).
 *
 * A mount is a definition, called with its args and handed to an element's `onMount`:
 * `h.div.onMount(devtoolsMount({ options }))`. The runtime runs the body once the element is committed,
 * on the client only, in a scope that closes with the element, so the island is acquired with
 * `unmount` as its release and the scope's closing removes the host. A render that changes `options`
 * reaches the body through `changes`, which forwards it to the island's `configure`.
 *
 * The options hold callbacks and registries, which no schema describes, so the arg is declared with a
 * guard and compared by identity, as the framework documents for such args: a view that builds a new
 * options object each render forwards a configure each render, and the model compares per field.
 * The guard admits any object; `mountDevtools` and the model refuse an option that can never be right.
 * The body decides nothing about who may see the dock (INV-QD-479).
 */
import * as Effect from "effect/Effect";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { Component, Mount } from "effect/ui";
import { mountDevtools } from "../MountDevtools.ts";
import type { MountDevtoolsOptions } from "../Options.ts";

const OptionsArg = Schema.declare((u): u is MountDevtoolsOptions => Predicate.isObject(u));

/** The mount that puts the Qadi devtools dock on the element it is given to. */
export const devtoolsMount = Mount.make(
  "QadiDevtools",
  { args: { options: OptionsArg } },
  (node: Element, { options }, changes) =>
    Effect.gen(function* () {
      const handle = yield* Effect.acquireRelease(
        Effect.sync(() => mountDevtools(node, options)),
        (mounted) => Effect.sync(() => mounted.unmount()),
      );
      // `changes` starts a reader with the args of now, which the island was just handed.
      let applied = options;
      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          if (next.options === applied) return;
          applied = next.options;
          handle.configure(next.options);
        }),
      );
      return Component.noop;
    }).pipe(Effect.scoped),
);
