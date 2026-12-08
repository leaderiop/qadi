/**
 * The Effect UI wrapper over the island: a `Mount` whose body is `mountDevtools` (ADR-QD-242,
 * BEH-QD-956, ADR-QD-245).
 *
 * A mount is a definition, called with its args and handed to an element's `onMount`:
 * `h.div.onMount(devtoolsMount({ url: "/api", gates, subjectKey }))`. The runtime runs the body once the
 * element is committed, on the client only, in a scope that closes with the element, so the island is
 * acquired with `unmount` as its release and the scope's closing removes the host. A render that changes
 * an arg reaches the body through `changes`, which forwards the rebuilt options to the island's `configure`.
 *
 * The args are the mount's own options as flat fields, plus `catalog`: each is optional, and a type-level
 * check ties the field names to `MountDevtoolsOptions`' keys, so a new option cannot be forgotten here.
 * The options hold callbacks and registries, which no schema describes, so each arg is declared with a
 * guard and compared by identity, as the framework documents for such args: a view that builds a new
 * value each render forwards a configure each render, and the model compares per field. The guards only
 * refuse the wrong kind; `mountDevtools` and the model refuse an option that can never be right.
 *
 * Given `gates` and `catalog` and no `questions`, the body derives the questions the registered gates
 * ask: the Guards tab lists a guard under its question, and an Effect UI gate has no atom set to read the
 * asked questions from. The body decides nothing about who may see the dock (INV-QD-479).
 *
 * The body reads `DevtoolsTimeTravel` with `Effect.serviceOption` in its own context and, when `devtoolsTimeTravel()`
 * was provided, mounts with the page's pause (ADR-QD-246, BEH-QD-992). The pause is fixed at mount, so a host that
 * adds the layer later remounts the dock; it is no arg and no `MountDevtoolsOptions` field.
 *
 * **The dock belongs in a root of its own.** A pause hides every root registered with the page, so a dock inside
 * one is hidden with its own Resume control. The usage above is therefore for a second root, mounted with
 * `BrowserHost.Controllables` overridden by a no-op and `MessageLog` by `MessageLog.noop`, and sharing the one
 * `devtoolsTimeTravel()` value the app's root was built with: a second call builds a second, unrelated log, and
 * every row would read "not recorded". A pause that would leave the dock unseen is undone and fails with that
 * reason (the dock's own node is checked after the pause). The README's Effect UI time-travel section shows the
 * whole arrangement.
 */
import { GatePolicy, gateKeyOf } from "@qadi/core";
import type { GateRegistry, Policy, PolicyCatalog } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { Component, Mount } from "effect/ui";
import { mountDevtoolsWith } from "../MountDevtools.ts";
import type { MountDevtoolsOptions } from "../Options.ts";
import { PauseFailed } from "../PagePause.ts";
import type { PagePause } from "../PagePause.ts";
import { DevtoolsTimeTravel } from "./TimeTravelService.ts";

/** What the questions derivation reads of a catalog: any `PolicyCatalog`, whatever policies it names, is one. */
type CatalogArg = Pick<PolicyCatalog<Readonly<Record<string, Policy>>>, "resolve">;

/** One optional arg for option `K`, refused at the mount when it is not of the kind `test` names. */
const arg = <K extends keyof MountDevtoolsOptions>(test: (u: unknown) => boolean) =>
  Schema.optionalKey(Schema.declare((u): u is NonNullable<MountDevtoolsOptions[K]> => test(u)));

/**
 * One field per option, annotated by a mapped type over `MountDevtoolsOptions`: an option with no field here
 * is a missing property and a field with no option is an excess one, either a compile error.
 */
const optionArgs: {
  readonly [K in keyof MountDevtoolsOptions]-?: ReturnType<typeof arg<K>>;
} = {
  url: arg<"url">(Predicate.isString),
  headers: arg<"headers">(Effect.isEffect),
  credentials: arg<"credentials">(Predicate.isString),
  source: arg<"source">(Predicate.isObject),
  catalogue: arg<"catalogue">(Predicate.isObject),
  gates: arg<"gates">(Predicate.isObject),
  questions: arg<"questions">(Predicate.isFunction),
  questionsIntervalMillis: arg<"questionsIntervalMillis">(Predicate.isNumber),
  diagnostics: arg<"diagnostics">(Predicate.isObject),
  ports: arg<"ports">(Predicate.isObject),
  onInvalidate: arg<"onInvalidate">(Predicate.isFunction),
  capacity: arg<"capacity">(Predicate.isNumber),
  shell: arg<"shell">(Predicate.isObject),
  subjectKey: arg<"subjectKey">(Predicate.isString),
  onLoad: arg<"onLoad">(Predicate.isFunction),
};

const MountArgs = {
  ...optionArgs,
  catalog: Schema.optionalKey(Schema.declare((u): u is CatalogArg => Predicate.isObject(u))),
};

/** The questions the registered gates ask, once each: a gate whose reference the catalog does not resolve asks none. */
const questionsOf = (gates: GateRegistry, catalog: CatalogArg) => () => {
  const seen = new Set<string>();
  return gates.instances().flatMap((instance) => {
    if (!GatePolicy.$is("Ref")(instance.policy)) return [];
    const policy = catalog.resolve(instance.policy.ref);
    if (Option.isNone(policy)) return [];
    const key = Option.getOrUndefined(gateKeyOf(instance.policy, instance.resource));
    if (key !== undefined) {
      if (seen.has(key)) return [];
      seen.add(key);
    }
    return [{ policy: policy.value, resource: instance.resource }];
  });
};

/** The island's options for these args: an explicit `questions` wins over the derived ones. */
const optionsOf = ({ catalog, ...options }: Schema.Struct<typeof MountArgs>["Type"]): MountDevtoolsOptions =>
  options.questions === undefined && options.gates !== undefined && catalog !== undefined
    ? { ...options, questions: questionsOf(options.gates, catalog) }
    : options;

/** Whether every arg is the very value it was, compared by identity (a new key or a lost one is a change). */
const sameArgs = (a: object, b: object): boolean => {
  const before = Object.entries(a);
  const after = new Map(Object.entries(b));
  return before.length === after.size && before.every(([key, value]) => after.has(key) && Object.is(after.get(key), value));
};

/**
 * The page's pause for a dock on `node`: a pause that leaves the dock itself unseen is undone and refused.
 *
 * `pauseAt` hides every root registered with the page, and a dock mounted inside one of them is hidden with
 * its own Resume control, so the page would stay painted with nothing on screen to bring it back. Such a pause
 * is resumed at once and fails with the reason, which the dock shows under its Pause button.
 */
const guarded = (node: Element, page: PagePause): PagePause => ({
  ...page,
  pauseAt: (at) =>
    page.pauseAt(at).pipe(
      Effect.flatMap((report) =>
        node.isConnected && node.checkVisibility()
          ? Effect.succeed(report)
          : page.resume.pipe(
              Effect.andThen(
                Effect.fail(new PauseFailed({ reason: "the dock is inside the page it pauses; mount it in a root of its own" })),
              ),
            ),
      ),
    ),
});

/** The mount that puts the Qadi devtools dock on the element it is given to. */
export const devtoolsMount = Mount.make(
  "QadiDevtools",
  { args: MountArgs },
  (node: Element, args, changes) =>
    Effect.gen(function* () {
      const page = Option.getOrUndefined(yield* Effect.serviceOption(DevtoolsTimeTravel))?.page;
      const handle = yield* Effect.acquireRelease(
        Effect.sync(() => mountDevtoolsWith(node, { ...optionsOf(args), page: page === undefined ? undefined : guarded(node, page) })),
        (mounted) => Effect.sync(() => mounted.unmount()),
      );
      // `changes` starts a reader with the args of now, which the island was just handed.
      let applied = args;
      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          if (sameArgs(applied, next)) return;
          applied = next;
          handle.configure(optionsOf(next));
        }),
      );
      return Component.noop;
    }).pipe(Effect.scoped),
);
