/**
 * The island's one mount: a host element with an open shadow root, a dock model built in a
 * scope the mount owns, and a renderer that draws into the root (ADR-QD-242, BEH-QD-933).
 *
 * `mountIsland` is renderer-agnostic: the renderer is the package-private `IslandRenderer` it is
 * handed, so the React and the Effect UI renderers run on the same mount. It is synchronous
 * and returns a handle; `unmount` interrupts the program's fiber, which closes the scope
 * (the model, its listeners and every finalizer the renderer registered) and removes the host.
 * Nothing here decides an authorization question (INV-QD-479): the model is handed the host's
 * inputs and the renderer the model.
 *
 * The root is open (INV-QD-476): a closed root breaks Playwright, axe and the lens, and gains
 * no security against a same-origin host. A second mount on one element throws, and the record
 * is a module-scope `const` `WeakMap` that `unmount` clears, so a StrictMode mount, unmount,
 * mount works.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as PubSub from "effect/PubSub";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { makeDockModel } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import { DEFAULT_SHELL, validateMountOptions } from "./Options.ts";
import type { DevtoolsHandle, MountDevtoolsOptions } from "./Options.ts";
import { pageStorage, readPreferences, writePreferences } from "./Preferences.ts";
import type { Preferences } from "./Preferences.ts";
import { adoptIslandStyles } from "./styles/Stylesheet.ts";
import { toggleListener } from "./ToggleKey.ts";

/** What the renderer shares across its screens; plans that add a member add it here. */
export interface IslandSessions {
  /** A fresh id, unique within this mount's root. */
  readonly ids: (name: string) => string;
  /** What the page's storage held at mount, or `undefined` when nothing usable was stored. */
  readonly preferences: Preferences | undefined;
  /** One element per press of the toggle key; the shell opens or collapses on each. */
  readonly toggles: Stream.Stream<void>;
  /** Stores placement, size and theme; a storage that refuses is ignored. */
  readonly writePreferences: (preferences: Preferences) => Effect.Effect<void>;
}

/** What a renderer is handed: the open root, the model, and the mount's sessions. */
export interface IslandInput {
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
}

/**
 * Draws the dock into a root for as long as the scope it is given stays open.
 *
 * Package-private: out of the barrel, so a renderer is not a public extension point.
 */
export interface IslandRenderer {
  readonly render: (input: IslandInput) => Effect.Effect<void, never, Scope.Scope>;
}

/** The model threw for the inputs it was handed; what it threw is rethrown by the mount. */
class ModelRefusedInputs extends Data.TaggedError("ModelRefusedInputs")<{ readonly error: unknown }> {}

/** The handle of every element that is mounted now, so a second mount can be refused. */
const MOUNTED = new WeakMap<Element, DevtoolsHandle>();

/** `requestAnimationFrame` as an effect; interrupting it cancels the frame. */
export const nextFrame: Effect.Effect<void> = Effect.callback<void>((resume, _signal) => {
  const frame = requestAnimationFrame(() => resume(Effect.void));
  return Effect.sync(() => cancelAnimationFrame(frame));
});

const describeElement = (element: Element): string =>
  element.id === "" ? element.tagName : `${element.tagName}#${element.id}`;

/** The model's own inputs: the host props and the shell are the renderer's, not the model's. */
const modelInputsOf = ({ unknownParents: _p, onInvalidate: _i, shell: _s, ...inputs }: MountDevtoolsOptions) =>
  inputs;

/**
 * Mounts the dock into `element` through `renderer` and returns its handle.
 *
 * Throws when `element` already holds a mount, when an option can never be right
 * (`validateMountOptions`), and when the model refuses its inputs; in each case no host is left
 * behind and the element is not recorded.
 */
export const mountIsland = (
  element: Element,
  options: MountDevtoolsOptions,
  renderer: IslandRenderer,
): DevtoolsHandle => {
  if (MOUNTED.has(element)) {
    throw new Error(`mountIsland: ${describeElement(element)} already holds a mounted dock; unmount it first`);
  }
  validateMountOptions(options);
  const host = element.ownerDocument.createElement("div");
  element.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  let nextId = 0;
  let model: DockModel | undefined;
  // The model's refusal of its inputs, kept so the synchronous mount can throw it.
  const refusals: Array<unknown> = [];

  const program = Effect.gen(function* () {
    yield* Effect.acquireRelease(Effect.void, () => Effect.sync(() => host.remove()));
    const built = yield* makeDockModel({ nextFrame });
    yield* Effect.try({ try: () => built.configure(modelInputsOf(options)), catch: (error) => new ModelRefusedInputs({ error }) });
    model = built;
    yield* adoptIslandStyles(root, options.shell?.styleNonce);
    const storage = yield* pageStorage;
    const toggles = yield* Effect.acquireRelease(PubSub.unbounded<void>(), PubSub.shutdown);
    yield* toggleListener(
      () => void PubSub.publishUnsafe(toggles, undefined),
      options.shell?.toggleKey ?? DEFAULT_SHELL.toggleKey,
    );
    const sessions: IslandSessions = {
      ids: (name) => `${name}-${nextId++}`,
      preferences: yield* readPreferences(storage),
      toggles: Stream.fromPubSub(toggles),
      writePreferences: (preferences) => writePreferences(storage, preferences),
    };
    yield* renderer.render({ root, model: built, sessions });
    return yield* Effect.never;
  }).pipe(
    Effect.catchTag("ModelRefusedInputs", (refused) => Effect.sync(() => void refusals.push(refused.error))),
    Effect.scoped,
  );

  const fiber = Effect.runFork(program);
  const [refusal] = refusals;
  if (refusals.length > 0) throw refusal;

  const handle: DevtoolsHandle = {
    configure: (next) => {
      validateMountOptions(next);
      model?.configure(modelInputsOf(next));
    },
    unmount: () => {
      model = undefined;
      MOUNTED.delete(element);
      Effect.runFork(Fiber.interrupt(fiber));
    },
  };
  MOUNTED.set(element, handle);
  return handle;
};
