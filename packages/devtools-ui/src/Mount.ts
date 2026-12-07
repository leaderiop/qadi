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
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Predicate from "effect/Predicate";
import * as PubSub from "effect/PubSub";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { resolveRoleGraph } from "@qadi/core";
import type { Role } from "@qadi/core";
import { makeDockModel, makeExternalStore } from "@qadi/devtools";
import type { DiagnosticsReading, DockModel, DockModelInputs, ReadableStore } from "@qadi/devtools";
import { makeLensDriver } from "./lens/Driver.ts";
import type { LensSessions } from "./lens/Driver.ts";
import { DEFAULT_SHELL, validateMountOptions } from "./Options.ts";
import type { DevtoolsHandle, MountDevtoolsOptions, ToggleKey } from "./Options.ts";
import { pageStorage, readPreferences, writePreferences } from "./Preferences.ts";
import type { Preferences } from "./Preferences.ts";
import { makePresetSource, pollReading, pollTargetOf, samePollTarget } from "./Preset.ts";
import type { PollTarget } from "./Preset.ts";
import { ShellState, makeShellSessions } from "./state/Shell.ts";
import type { ShellSessions } from "./state/Shell.ts";
import { adoptIslandStyles } from "./styles/Stylesheet.ts";
import { bindTheme } from "./styles/Theme.ts";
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
  /** The shell and theme cells and their commands; the shell starts collapsed on every mount. */
  readonly shell: ShellSessions;
  /** Whether the page runs on an Apple platform, read once, so the pill and the tooltip agree. */
  readonly isMac: boolean;
  /** The chord that toggles the dock: the host's, or the default. The pill and the tooltip show it. */
  readonly toggleKey: ToggleKey;
  /** The highlight lens: its session, the overlay's popover container and the open popover (DVISL-07). */
  readonly lens: LensSessions;
  /** Parent names `resolveRoleGraph` dropped, as the host last handed them; the Roles tab says so. */
  readonly unknownParents: ReadableStore<ReadonlyArray<string> | undefined>;
  /** The host's invalidate function as last handed; the Guards tab offers `invalidate all` while it is held. */
  readonly onInvalidate: ReadableStore<(() => void) | undefined>;
  /**
   * Asks the shell to focus the tabpanel once the render that shows the request has committed.
   *
   * A count, so each request is a new snapshot: the popover's `Open in inspector` selects a tab and
   * focuses its panel, and the panel exists only after React has drawn the tab.
   */
  readonly panelFocus: { readonly requests: ReadableStore<number>; readonly request: () => void };
}

/**
 * What `mountIsland` takes: the public options plus the two inputs only the preset and the tests fill.
 *
 * Package-private (ADR-QD-245): `reading` is what the preset's poll hands the model, and `unknownParents` is
 * what the mount resolves from the catalogue, so neither is a host's option. A `MountDevtoolsOptions` is an
 * `IslandOptions`, so `mountDevtools` narrows nothing.
 */
export interface IslandOptions extends MountDevtoolsOptions {
  /** A reading taken elsewhere; takes the place of what `diagnostics` samples, field by field. */
  readonly reading?: DockModelInputs["reading"];
  /** Parent names the Roles tab says were dropped; when given, the mount does not resolve the catalogue's roles. */
  readonly unknownParents?: ReadonlyArray<string> | undefined;
}

/** `DevtoolsHandle` with a `configure` that takes the island's own inputs; a `DevtoolsHandle` is what a host sees. */
export interface IslandHandle extends Pick<DevtoolsHandle, "open" | "unmount"> {
  readonly configure: (options: IslandOptions) => void;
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
const MOUNTED = new WeakMap<Element, IslandHandle>();

// Case-insensitive: `navigator.platform` says `MacIntel` but `userAgentData.platform` says `macOS`.
const APPLE_PLATFORM = /Mac|iPhone|iPad/i;

/** `navigator.userAgentData.platform` where the browser has it; the property is not in every `Navigator` type. */
const agentPlatform = (nav: Navigator): string | undefined => {
  if (!Predicate.hasProperty(nav, "userAgentData")) return undefined;
  const data: unknown = nav.userAgentData;
  return Predicate.hasProperty(data, "platform") && Predicate.isString(data.platform) ? data.platform : undefined;
};

/** The island's only read of `navigator`. */
const readIsMac = (): boolean => APPLE_PLATFORM.test(agentPlatform(navigator) ?? navigator.platform);

/** `requestAnimationFrame` as an effect; interrupting it cancels the frame. */
export const nextFrame: Effect.Effect<void> = Effect.callback<void>((resume, _signal) => {
  const frame = requestAnimationFrame(() => resume(Effect.void));
  return Effect.sync(() => cancelAnimationFrame(frame));
});

const describeElement = (element: Element): string =>
  element.id === "" ? element.tagName : `${element.tagName}#${element.id}`;

/** The model's own inputs: the host props, the shell and the preset's address are not the model's. */
const modelInputsOf = ({
  unknownParents: _p,
  onInvalidate: _i,
  shell: _s,
  url: _u,
  headers: _h,
  ...inputs
}: IslandOptions) => inputs;

/**
 * The parent names the catalogue's roles name and its roles do not define, in `resolveRoleGraph`'s order.
 *
 * A circular or duplicate definition resolves to none: the Roles tab has no line for it, and the roles
 * still show (ADR-QD-245, DVPRE-02).
 */
const unknownParentsOf = (roles: ReadonlyArray<Role> | undefined): ReadonlyArray<string> => {
  const dropped: Array<string> = [];
  Effect.runSync(
    resolveRoleGraph(
      (roles ?? []).map((role) => ({
        name: role.name,
        permissions: [...role.permissions],
        inherits: role.inherits.map((parent) => parent.name),
      })),
      { onUnknownParent: (names) => dropped.push(...names) },
    ).pipe(Effect.catchTag(["CircularRoleInheritance", "DuplicateRoleDefinition"], () => Effect.succeed([]))),
  );
  return dropped;
};

/** What the Roles tab is told: the list the host gave, else the one the catalogue's roles resolve to. */
const droppedParentsFor = (options: IslandOptions): ReadonlyArray<string> =>
  options.unknownParents ?? unknownParentsOf(options.catalogue?.roles);

/**
 * Mounts the dock into `element` through `renderer` and returns its handle.
 *
 * Throws when `element` already holds a mount, when an option can never be right
 * (`validateMountOptions`), and when the model refuses its inputs; in each case no host is left
 * behind and the element is not recorded.
 */
export const mountIsland = (
  element: Element,
  options: IslandOptions,
  renderer: IslandRenderer,
): IslandHandle => {
  if (MOUNTED.has(element)) {
    throw new Error(`mountIsland: ${describeElement(element)} already holds a mounted dock; unmount it first`);
  }
  validateMountOptions(options);
  const host = element.ownerDocument.createElement("div");
  element.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  let nextId = 0;
  let model: DockModel | undefined;
  let shellSessions: ShellSessions | undefined;
  // The model's refusal of its inputs, kept so the synchronous mount can throw it.
  const refusals: Array<unknown> = [];
  // Not a model input: the mount resolves the catalogue's roles itself (or takes the list it was given), and `configure` rewrites the store.
  const unknownParents = makeExternalStore<ReadonlyArray<string> | undefined>(droppedParentsFor(options));
  const onInvalidate = makeExternalStore<(() => void) | undefined>(options.onInvalidate);
  const panelFocus = makeExternalStore<number>(0);
  // The preset's data path (DVPRE-02): the source it built, and the poll of the server's reading.
  const presetSource = makePresetSource();
  let current = options;
  let polled: DiagnosticsReading | undefined;
  let poll: { readonly target: PollTarget; readonly fiber: Fiber.Fiber<never> } | undefined;
  // What the model is told for `next`: the preset's source in place of the host's, and the polled reading while served.
  const inputsFor = (next: IslandOptions, reading: DiagnosticsReading | undefined): DockModelInputs => ({
    ...modelInputsOf(next),
    source: presetSource(next),
    reading: reading ?? next.reading,
  });
  const startPoll = (target: PollTarget | undefined) => {
    if (poll !== undefined) Effect.runFork(Fiber.interrupt(poll.fiber));
    polled = undefined;
    poll =
      target === undefined
        ? undefined
        : {
            target,
            fiber: Effect.runFork(
              pollReading(target, (reading) => {
                // An answer of a poll this mount has since replaced is not the current server's.
                if (poll?.target !== target || (polled === undefined && reading === undefined)) return;
                polled = reading;
                model?.configure(inputsFor(current, polled));
              }),
            ),
          };
  };

  const program = Effect.gen(function* () {
    yield* Effect.acquireRelease(Effect.void, () => Effect.sync(() => host.remove()));
    yield* Effect.addFinalizer(() => (poll === undefined ? Effect.void : Fiber.interrupt(poll.fiber)));
    const built = yield* makeDockModel({ nextFrame });
    yield* Effect.try({ try: () => built.configure(inputsFor(options, undefined)), catch: (error) => new ModelRefusedInputs({ error }) });
    model = built;
    startPoll(pollTargetOf(options));
    yield* adoptIslandStyles(root, options.shell?.styleNonce);
    const storage = yield* pageStorage;
    const toggles = yield* Effect.acquireRelease(PubSub.unbounded<void>(), PubSub.shutdown);
    const preferences = yield* readPreferences(storage);
    const shell = makeShellSessions({
      stored: preferences,
      shell: options.shell,
      viewport: () => ({ width: window.innerWidth, height: window.innerHeight }),
      persist: (next) => Effect.runSync(writePreferences(storage, next)),
    });
    shellSessions = shell;
    yield* bindTheme(host, shell.theme);
    const lens = yield* makeLensDriver({ model: built, dockRoot: root, theme: shell.theme, nonce: options.shell?.styleNonce });
    const toggleKey = options.shell?.toggleKey ?? DEFAULT_SHELL.toggleKey;
    // The shell reacts in the listener itself: a press right after mount is never lost to a
    // consumer fiber that has not subscribed yet, and `toggles` still carries each press.
    yield* toggleListener(() => {
      PubSub.publishUnsafe(toggles, undefined);
      shell.toggle();
    }, toggleKey);
    const sessions: IslandSessions = {
      ids: (name) => `${name}-${nextId++}`,
      preferences,
      toggles: Stream.fromPubSub(toggles),
      writePreferences: (next) => writePreferences(storage, next),
      shell,
      isMac: readIsMac(),
      toggleKey,
      lens,
      unknownParents: { subscribe: unknownParents.subscribe, getSnapshot: unknownParents.getSnapshot },
      onInvalidate: { subscribe: onInvalidate.subscribe, getSnapshot: onInvalidate.getSnapshot },
      panelFocus: {
        requests: { subscribe: panelFocus.subscribe, getSnapshot: panelFocus.getSnapshot },
        request: () => panelFocus.set(panelFocus.getSnapshot() + 1),
      },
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
  // A defect after the model accepted its inputs ends the fiber and closes the scope, which removes the host:
  // a handle for it would look mounted and draw nothing.
  const exit = fiber.pollUnsafe();
  if (exit !== undefined && Exit.isFailure(exit)) throw Cause.squash(exit.cause);

  const handle: IslandHandle = {
    configure: (next) => {
      if (MOUNTED.get(element) !== handle) return;
      validateMountOptions(next);
      const target = pollTargetOf(next);
      const restarts = !samePollTarget(poll?.target, target);
      // The model refuses inputs before anything moves, so a refused configure leaves the poll as it was.
      model?.configure(inputsFor(next, restarts ? undefined : polled));
      current = next;
      if (restarts) startPoll(target);
      shellSessions?.configure(next.shell);
      unknownParents.set(droppedParentsFor(next));
      onInvalidate.set(next.onInvalidate);
    },
    open: () => {
      if (MOUNTED.get(element) !== handle) return;
      // The shell's own arrival focus moves to the selected tab; an open dock is left as it is.
      if (shellSessions !== undefined && ShellState.$is("Collapsed")(shellSessions.state.getSnapshot())) shellSessions.toggle();
    },
    unmount: () => {
      // Already unmounted, or the element holds a newer mount this handle must not touch.
      if (MOUNTED.get(element) !== handle) return;
      model = undefined;
      shellSessions = undefined;
      MOUNTED.delete(element);
      Effect.runFork(Fiber.interrupt(fiber));
    },
  };
  MOUNTED.set(element, handle);
  return handle;
};
