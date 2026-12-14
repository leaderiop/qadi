/**
 * The island's one mount: a host element with an open shadow root, a dock model built in a
 * scope the mount owns, and a renderer that draws into the root (ADR-QD-242, BEH-QD-933).
 *
 * `mountIsland` is renderer-agnostic: the renderer is the package-private `IslandRenderer` it is
 * handed, so the React and the Effect UI renderers run on the same mount. It is synchronous
 * and returns a handle; `unmount` interrupts the program's fiber, which closes the scope
 * (the model, its listeners and every finalizer the renderer registered) and removes the host.
 * Nothing here decides an authorization question (INV-QD-479): the model is handed the host's
 * inputs and the renderer the model. The model, the preset's source and poll, the lens and the drawn
 * tree live in a run, a child scope a new `subjectKey` closes before the next subject's run is drawn
 * (ADR-QD-245, DVPRE-02); the host element, its root, the shell and the chord outlive every run.
 *
 * The root is open (INV-QD-476): a closed root breaks Playwright, axe and the lens, and gains
 * no security against a same-origin host. A second mount on one element throws, and the record
 * is a module-scope `const` `WeakMap` that `unmount` clears, so a StrictMode mount, unmount,
 * mount works.
 */
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Predicate from "effect/Predicate";
import * as PubSub from "effect/PubSub";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { resolveRoleGraph } from "@qadi/core";
import type { Role } from "@qadi/core";
import { devtoolsPath } from "@qadi/http";
import { DEVTOOLS_CAPABILITIES, fetchGrant, Grant, grantsOf, makeDockModel, makeExternalStore } from "@qadi/devtools";
import type { PinStorageMode } from "@qadi/devtools";
import type { DevtoolsCapability, DiagnosticsReading, DockModel, DockModelInputs, Grants, ReadableStore, Source, TabId } from "@qadi/devtools";
import { focusWithRing } from "./dock/Focus.ts";
import { makeLensDriver } from "./lens/Driver.ts";
import type { LensSessions } from "./lens/Driver.ts";
import type { IslandOptions } from "./IslandOptions.ts";
import { joins } from "./joins/Joins.ts";
import type { Joins } from "./joins/Joins.ts";
import { MOUNTED } from "./MountRecord.ts";
import { DEFAULT_SHELL, validateMountOptions } from "./Options.ts";
import type { DevtoolsHandle, MountDevtoolsOptions, ToggleKey } from "./Options.ts";
import { makePinStorage } from "./PinStorage.ts";
import { pageStorage, readPreferences, writePreferences } from "./Preferences.ts";
import type { Preferences } from "./Preferences.ts";
import { makePresetSource, pollReading, pollTargetOf, samePollTarget } from "./Preset.ts";
import type { PollTarget } from "./Preset.ts";
import { POLITE_INTERVAL } from "./state/Announcer.ts";
import { inheritedEndOf } from "./state/SandboxAnnouncements.ts";
import type { InheritedEnd } from "./state/SandboxAnnouncements.ts";
import { heldSubjectKey, operatorOf } from "./state/HeldSubjectKey.ts";
import { makePageSession } from "./state/PageSession.ts";
import type { PageSession } from "./state/PageSession.ts";
import { ShellState, makeShellSessions } from "./state/Shell.ts";
import type { ShellSessions } from "./state/Shell.ts";
import { sandboxController } from "./sandbox/Sandbox.ts";
import type { SandboxBannerContent, SandboxBannerSlot, SandboxController } from "./sandbox/Sandbox.ts";
import { adoptIslandStyles } from "./styles/Stylesheet.ts";
import { bindTheme } from "./styles/Theme.ts";
import { toggleListener } from "./ToggleKey.ts";

export type { IslandOptions } from "./IslandOptions.ts";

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
  /** The page's pause, a run's: `undefined` for every host that has no time travel (BEH-QD-992). */
  readonly page: PageSession | undefined;
  /** The sandbox's commands, a run's: one that refuses every command outside development, and ends its sandbox when the run's scope closes (ADR-QD-248). */
  readonly sandbox: SandboxController;
  /** Where the live sandbox controller finds the banner's content, which the renderer fills while the dock is drawn (BEH-QD-1038). */
  readonly banner: SandboxBannerSlot;
  /**
   * How the sandbox of the run this one replaced ended, when that end was not heard: the new dock says that sentence once
   * (BEH-QD-1038), the one the binding announced and not a generic one.
   */
  readonly sandboxEnded: InheritedEnd | undefined;
  /**
   * What the dock may join: the cause join and the trace chip under `development`, neither elsewhere (ADR-QD-249, BEH-QD-1074).
   * The Log's `cause` column and the Inspector's `caused by` line exist only where this holds a join and the model holds an index.
   */
  readonly joins: Joins;
  /** Parent names `resolveRoleGraph` dropped, as the host last handed them; the Roles tab says so. */
  readonly unknownParents: ReadableStore<ReadonlyArray<string> | undefined>;
  /** The host's invalidate function as last handed; the Guards tab offers `invalidate all` while it is held. */
  readonly onInvalidate: ReadableStore<(() => void) | undefined>;
  /** The host's `testExport` option as last handed; read when an export starts, never by the page (ADR-QD-247). */
  readonly testExport: ReadableStore<MountDevtoolsOptions["testExport"]>;
  /** The labels of the upstreams the CLI-served dock reads, as last handed; the strip says so from two (DVCLI-03). */
  readonly upstreams: ReadableStore<MountDevtoolsOptions["upstreams"]>;
  /**
   * Asks the shell to focus the tabpanel once the render that shows the request has committed.
   *
   * A count, so each request is a new snapshot: the popover's `Open in inspector` selects a tab and
   * focuses its panel, and the panel exists only after React has drawn the tab.
   */
  readonly panelFocus: { readonly requests: ReadableStore<number>; readonly request: () => void };
}

/** `DevtoolsHandle` with a `configure` that takes the island's own inputs; a `DevtoolsHandle` is what a host sees. */
export interface IslandHandle extends Pick<DevtoolsHandle, "open" | "unmount"> {
  readonly configure: (options: IslandOptions) => void;
  /** Whether the shell is open now, which is false once the handle is unmounted. */
  readonly isOpen: () => boolean;
}

/** What a renderer is handed: the open root, the model, the mount's sessions, and the signal of its first commit. */
export interface IslandInput {
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  /**
   * Completed by the renderer once its first commit has drawn the dock, made per run by the mount (BEH-QD-1079).
   *
   * Focus on open and across a rebuild waits on it, never on a frame count; a renderer that never commits leaves it
   * open, and the wait ends with the run's scope.
   */
  readonly committed: Deferred.Deferred<void>;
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

/** The model's own inputs: the host props, the shell, the preset's address, headers and credentials, the subject's key, the load callback and the export's catalogue and the upstream labels are not the model's. */
const modelInputsOf = ({
  unknownParents: _p,
  onInvalidate: _i,
  shell: _s,
  url: _u,
  headers: _h,
  credentials: _c,
  subjectKey: _k,
  onLoad: _l,
  testExport: _t,
  upstreams: _up,
  page: _pg,
  sandboxSeam: _ss,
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

/** A poll of the server's reading, and what it asks. */
interface Poll {
  readonly target: PollTarget;
  readonly fiber: Fiber.Fiber<never>;
}

/**
 * One subject's dock: its model and the preset's source and poll, in a scope a new `subjectKey` closes (ADR-QD-245, DVPRE-02).
 *
 * `options`, `poll` and `polled` move with a `configure` under the same key and with the poll's answers; a run is
 * never handed another subject's options, so an answer that lands on a replaced run reads its own subject's.
 */
interface Run {
  readonly scope: Scope.Closeable;
  readonly model: DockModel;
  /** The page's pause for this run, which resumes a paused page when the run's scope closes. */
  readonly page: PageSession | undefined;
  /** The run's sandbox controller, which leaves its sandbox when the run's scope closes. */
  readonly sandbox: SandboxController;
  /**
   * How the binding ended this run's sandbox, while the region that said so has not stood for one polite interval, so that
   * replacing the run now removes it unheard and the next run says that end (WR-B-01).
   */
  endedUnheard: InheritedEnd | undefined;
  /** What the controller shows its banner from: the mount's page and host, and the content the run's renderer fills. */
  readonly banner: SandboxBannerSlot;
  readonly source: (options: IslandOptions) => Source | undefined;
  options: IslandOptions;
  poll: Poll | undefined;
  polled: DiagnosticsReading | undefined;
  /** The server's answers to this run's capability probe; `undefined` until they land, and again whenever the poll restarts. */
  grants: Grants | undefined;
  /** The probe in flight or done for this poll: at most one per run and poll target. */
  grantProbe: Fiber.Fiber<void> | undefined;
}

/** What a rebuild carries into the next run: the selected tab, and whether focus was inside the dock. */
interface Carry {
  readonly tab: TabId;
  readonly focused: boolean;
  /** How a replaced run's sandbox ended unheard, or that it was still on (`Ended`): the end is the new run's to announce. */
  readonly sandboxEnded: InheritedEnd | undefined;
}

/** What the mount keeps across runs: its scope, and how it draws a run with the shell and sessions it built once. */
interface Outer {
  readonly scope: Scope.Scope;
  readonly draw: (run: Run, carry?: Carry) => Effect.Effect<void>;
}

// The element the shell focuses when it opens; a rebuild lands focus there too.
export const SELECTED_TAB = '[role="tab"][aria-selected="true"]';

/** Focuses the selected tab in `root` with the ring, where one is drawn. */
export const focusSelectedTab = (root: ShadowRoot): void => {
  const tab = root.querySelector<HTMLElement>(SELECTED_TAB);
  if (tab !== null) focusWithRing(tab);
};

/**
 * Mounts the dock into `element` through `renderer` and returns its handle.
 *
 * Throws when `element` already holds a mount, when an option can never be right
 * (`validateMountOptions`), and when the model refuses its inputs; in each case no host is left
 * behind and the element is not recorded.
 *
 * The host element, its root, the stylesheet, the preferences, the shell and the chord listener are the
 * mount's; the model, the preset's source and poll, the lens and the renderer are a run's, built again when
 * `subjectKey` changes (ADR-QD-245, DVPRE-02). The pins are the mount's too: `pins` names the page storage they
 * live in (`Browser` for the eager mount, `Tab` for the on-demand one), built once and handed to every run's model,
 * so a rebuild keeps them (ADR-QD-247, INV-QD-490).
 */
export const mountIsland = (
  element: Element,
  options: IslandOptions,
  renderer: IslandRenderer,
  pins: PinStorageMode,
): IslandHandle => {
  if (MOUNTED.has(element)) {
    throw new Error(`mountIsland: ${describeElement(element)} already holds a mounted dock; unmount it first`);
  }
  validateMountOptions(options);
  const host = element.ownerDocument.createElement("div");
  element.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  let nextId = 0;
  let shellSessions: ShellSessions | undefined;
  let outer: Outer | undefined;
  // The run `configure` reaches: the one drawn, or the one a rebuild opened and has not drawn yet.
  let run: Run | undefined;
  // The run on screen, whose tab and focus a rebuild carries.
  let drawn: Run | undefined;
  // The rebuild in flight; the next one waits for it, so the runs close in the order they were replaced.
  let rebuilding: Fiber.Fiber<void> | undefined;
  // What the rebuild in flight carries, which a newer one carries on: the dock it replaces has not been drawn.
  let carrying: Carry | undefined;
  // The model's refusal of its inputs, kept so the synchronous mount can throw it.
  const refusals: Array<unknown> = [];
  // Not a model input: the mount resolves the catalogue's roles itself (or takes the list it was given), and `configure` rewrites the store.
  const unknownParents = makeExternalStore<ReadonlyArray<string> | undefined>(droppedParentsFor(options));
  const onInvalidate = makeExternalStore<(() => void) | undefined>(options.onInvalidate);
  const testExport = makeExternalStore<MountDevtoolsOptions["testExport"]>(options.testExport);
  const upstreams = makeExternalStore<MountDevtoolsOptions["upstreams"]>(options.upstreams);
  const panelFocus = makeExternalStore<number>(0);
  // The first options' pause, kept for every run: a `configure` hands the island no page, and a new subject's dock must still have one.
  const pause = options.page;
  // Likewise the binding's sandbox seam: a `configure` hands none, and a new subject's run reaches the same one.
  const sandboxSeam = options.sandboxSeam;
  // Likewise the recorder's Command index: a `configure` hands none, and a new subject's run joins by the same one (ADR-QD-249).
  const commands = options.commands;
  // Built once, before the first run, and handed to every run's model: the page's value is read at the mount, and a
  // subject rebuild starts from what the mount holds.
  const pinStorage = Effect.runSync(makePinStorage(pins));

  // What the model is told for `next`: the preset's source in place of the host's, and the polled reading while served.
  const inputsFor = (self: Run, next: IslandOptions, reading: DiagnosticsReading | undefined): DockModelInputs => ({
    ...modelInputsOf(next),
    source: self.source(next),
    reading: reading ?? next.reading,
    commands,
    // Not a host option (T-124-31, T-126-46): an in-process mount is granted as its read side is, and a mount with a
    // `url` only by the probe's own answers.
    grants:
      pollTargetOf(next) === undefined ? grantsOf(() => Grant.Granted()) : (self.grants ?? grantsOf(() => Grant.NotGranted())),
  });
  // The capability probe (ADR-QD-246, ADR-QD-248): once per poll, after its first reading, every capability at its own
  // route in this one fiber, and only an exact 204 grants.
  const probeGrant = (self: Run, target: PollTarget) => {
    self.grantProbe = Effect.runFork(
      Effect.forEach(DEVTOOLS_CAPABILITIES, (capability) =>
        fetchGrant(capability, {
          url: target.url + devtoolsPath(capability),
          httpClient: FetchHttpClient.layer,
          headers: target.headers,
          credentials: target.credentials,
        }).pipe(Effect.map((grant): readonly [DevtoolsCapability, Grant] => [capability, grant])),
      ).pipe(
        Effect.map((answers) => {
          // An answer of a poll this run has since replaced is not the current server's (T-126-45).
          if (self.poll?.target !== target) return;
          const answered = new Map(answers);
          self.grants = grantsOf((capability) => answered.get(capability) ?? Grant.NotGranted());
          self.model.configure(inputsFor(self, self.options, self.polled));
        }),
      ),
    );
  };
  // The preset's poll of the server's reading (DVPRE-02); `undefined` stops it.
  const startPoll = (self: Run, target: PollTarget | undefined) => {
    if (self.poll !== undefined) Effect.runFork(Fiber.interrupt(self.poll.fiber));
    // Another server is another grant: the ones answered for the replaced poll are not carried over.
    if (self.grantProbe !== undefined) Effect.runFork(Fiber.interrupt(self.grantProbe));
    self.grants = undefined;
    self.grantProbe = undefined;
    self.polled = undefined;
    self.poll =
      target === undefined
        ? undefined
        : {
            target,
            fiber: Effect.runFork(
              pollReading(target, (reading) => {
                // An answer of a poll this run has since replaced is not the current server's.
                if (self.poll?.target !== target || (self.polled === undefined && reading === undefined)) return;
                self.polled = reading;
                if (reading !== undefined && self.grantProbe === undefined) probeGrant(self, target);
                self.model.configure(inputsFor(self, self.options, self.polled));
              }),
            ),
          };
  };

  // The ends the binding makes by itself are said in the run's own region, which a rebuild takes away at once. The mount, which
  // outlives runs, keeps the end until its sentence has stood for one polite interval, so the run that replaces this one says it.
  const watchEnds = (self: Run): Effect.Effect<void, never, Scope.Scope> =>
    Effect.gen(function* () {
      const fork = Effect.runForkWith(yield* Effect.context<never>());
      let timer: Fiber.Fiber<void> | undefined;
      const settle = (): void => {
        if (timer !== undefined) fork(Fiber.interrupt(timer));
        timer = undefined;
      };
      const stop = self.sandbox.events((event) => {
        settle();
        self.endedUnheard = inheritedEndOf(event);
        if (self.endedUnheard !== undefined) {
          timer = fork(Effect.sleep(POLITE_INTERVAL).pipe(Effect.andThen(Effect.sync(() => void (self.endedUnheard = undefined)))));
        }
      });
      yield* Effect.addFinalizer(() => Effect.sync(() => {
        stop();
        settle();
      }));
    });

  // A run in `scope`: the model takes `next` or refuses it, which closes the scope, and the poll starts.
  const openRun = (scope: Scope.Closeable, next: IslandOptions): Effect.Effect<Run, ModelRefusedInputs> =>
    Effect.gen(function* () {
      const model = yield* makeDockModel({ nextFrame, pinStorage });
      const page = pause === undefined ? undefined : yield* makePageSession(model.timeline, pause);
      const banner: SandboxBannerSlot = {
        document: element.ownerDocument,
        nonce: options.shell?.styleNonce,
        dockHost: host,
        content: makeExternalStore<SandboxBannerContent | undefined>(undefined),
      };
      const sandbox = yield* sandboxController({ model, seam: sandboxSeam, banner, operator: operatorOf(next.subjectKey) });
      // A source builder per run, so a new subject's stream is a new request with `headers` run again.
      const self: Run = { scope, model, page, sandbox, endedUnheard: undefined, banner, source: makePresetSource(), options: next, poll: undefined, polled: undefined, grants: undefined, grantProbe: undefined };
      yield* watchEnds(self);
      yield* Effect.try({ try: () => model.configure(inputsFor(self, next, undefined)), catch: (error) => new ModelRefusedInputs({ error }) });
      yield* Effect.addFinalizer(() => Effect.sync(() => startPoll(self, undefined)));
      startPoll(self, pollTargetOf(next));
      return self;
    }).pipe(
      Scope.provide(scope),
      Effect.onError((cause) => Scope.close(scope, Exit.failCause(cause))),
    );

  /**
   * Replaces the run with one for `next`, a new subject's.
   *
   * The new model takes `next` at once, so a refusal throws here with the drawn dock untouched. The previous run's
   * scope (its records, ring, selection, filter, stream and poll) closes before the new run is drawn, so no record
   * of one subject is shown under the next (T-123-07).
   */
  const rebuild = (parent: Outer, previous: Run, next: IslandOptions): void => {
    const before = rebuilding;
    const refused: Array<unknown> = [];
    let opened = false;
    const carry: Carry = {
      tab: carrying?.tab ?? (drawn ?? previous).model.dock.getSnapshot().tab,
      focused: carrying?.focused ?? root.activeElement !== null,
      // A rebuild in flight keeps what an earlier one found: the sandbox it saw on is gone with its run, however many runs ago.
      sandboxEnded: carrying?.sandboxEnded ?? previous.endedUnheard ?? (previous.sandbox.state.getSnapshot().sandbox !== undefined ? "Ended" : undefined),
    };
    rebuilding = Effect.runFork(
      Effect.gen(function* () {
        const self = yield* openRun(yield* Scope.fork(parent.scope), next);
        opened = true;
        run = self;
        carrying = carry;
        // The replaced run's poll stops now, so no answer of the previous subject's server lands again.
        startPoll(previous, undefined);
        if (before !== undefined) yield* Fiber.await(before);
        yield* Scope.close(previous.scope, Exit.void);
        // A newer rebuild or an unmount has replaced this run, and closes it.
        if (run !== self) return;
        carrying = undefined;
        yield* parent.draw(self, carry);
      }).pipe(Effect.catchTag("ModelRefusedInputs", (refusal) => Effect.sync(() => void refused.push(refusal.error)))),
    );
    if (refused.length > 0) throw refused[0];
    // The refusal above is read straight after `runFork`, so it is only seen if the run opens in the synchronous prefix: a
    // step that suspended would push its refusal after this read and leave the previous run's poll stopped late.
    if (!opened) throw new Error("mountDevtools: the next subject's run did not open synchronously");
  };

  const program = Effect.gen(function* () {
    yield* Effect.acquireRelease(Effect.void, () => Effect.sync(() => host.remove()));
    const scope = yield* Effect.scope;
    // Another tab's write to the shared pins key is heard for as long as the mount lives (WR-A-06).
    yield* pinStorage.follow;
    const first = yield* openRun(yield* Scope.fork(scope), options);
    run = first;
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
    const toggleKey = options.shell?.toggleKey ?? DEFAULT_SHELL.toggleKey;
    // The shell reacts in the listener itself: a press right after mount is never lost to a
    // consumer fiber that has not subscribed yet, and `toggles` still carries each press.
    yield* toggleListener(() => {
      PubSub.publishUnsafe(toggles, undefined);
      shell.toggle();
    }, toggleKey);
    const sessions: Omit<IslandSessions, "lens" | "page" | "sandbox" | "banner" | "sandboxEnded"> = {
      ids: (name) => `${name}-${nextId++}`,
      joins,
      preferences,
      toggles: Stream.fromPubSub(toggles),
      writePreferences: (next) => writePreferences(storage, next),
      shell,
      isMac: readIsMac(),
      toggleKey,
      unknownParents: { subscribe: unknownParents.subscribe, getSnapshot: unknownParents.getSnapshot },
      onInvalidate: { subscribe: onInvalidate.subscribe, getSnapshot: onInvalidate.getSnapshot },
      testExport: { subscribe: testExport.subscribe, getSnapshot: testExport.getSnapshot },
      upstreams: { subscribe: upstreams.subscribe, getSnapshot: upstreams.getSnapshot },
      panelFocus: {
        requests: { subscribe: panelFocus.subscribe, getSnapshot: panelFocus.getSnapshot },
        request: () => panelFocus.set(panelFocus.getSnapshot() + 1),
      },
    };
    // The lens and the renderer are the run's: its scope closing removes the overlay, its listeners and the drawn tree.
    // A rebuilt dock opens on the tab the replaced one showed, and takes focus at its first commit only where the replaced one held it.
    const draw = (self: Run, carry?: Carry): Effect.Effect<void> =>
      Effect.gen(function* () {
        if (carry !== undefined) self.model.dock.setTab(carry.tab);
        const lens = yield* makeLensDriver({ model: self.model, dockRoot: root, theme: shell.theme, nonce: options.shell?.styleNonce });
        const committed = Deferred.makeUnsafe<void>();
        yield* renderer.render({
          root,
          model: self.model,
          sessions: { ...sessions, lens, page: self.page, sandbox: self.sandbox, banner: self.banner, sandboxEnded: carry?.sandboxEnded },
          committed,
        });
        drawn = self;
        if (carry?.focused !== true) return;
        // Forked into the run's scope, so a renderer that never commits leaves no fiber once the run closes (BEH-QD-1079).
        yield* Effect.forkScoped(Deferred.await(committed).pipe(Effect.andThen(Effect.sync(() => focusSelectedTab(root)))));
      }).pipe(Scope.provide(self.scope));
    outer = { scope, draw };
    yield* draw(first);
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
      if (MOUNTED.get(element) !== handle || run === undefined || outer === undefined) return;
      validateMountOptions(next);
      const self = run;
      // A key the sandbox seam minted, now or earlier, is its own, never a change of subject (ADR-QD-248, WR-B-02).
      const key = heldSubjectKey(self.options.subjectKey, next.subjectKey, sandboxSeam?.owns);
      if (key === self.options.subjectKey) {
        const target = pollTargetOf(next);
        const restarts = !samePollTarget(self.poll?.target, target);
        const held = self.grants;
        // Another server is another grant, from the first `configure` that names it: the model must not hear the new
        // target while the old server's answer still stands.
        if (restarts) self.grants = undefined;
        try {
          // The model refuses inputs before anything moves, so a refused configure leaves the poll as it was.
          self.model.configure(inputsFor(self, next, restarts ? undefined : self.polled));
        } catch (refused) {
          self.grants = held;
          throw refused;
        }
        self.options = { ...next, subjectKey: key };
        if (restarts) startPoll(self, target);
      } else {
        rebuild(outer, self, next);
      }
      shellSessions?.configure(next.shell);
      unknownParents.set(droppedParentsFor(next));
      onInvalidate.set(next.onInvalidate);
      testExport.set(next.testExport);
      upstreams.set(next.upstreams);
    },
    open: () => {
      if (MOUNTED.get(element) !== handle) return;
      // The shell's own arrival focus moves to the selected tab; an open dock is left as it is.
      if (shellSessions !== undefined && ShellState.$is("Collapsed")(shellSessions.state.getSnapshot())) shellSessions.toggle();
    },
    isOpen: () => shellSessions !== undefined && ShellState.$is("Open")(shellSessions.state.getSnapshot()),
    unmount: () => {
      // Already unmounted, or the element holds a newer mount this handle must not touch.
      if (MOUNTED.get(element) !== handle) return;
      run = undefined;
      shellSessions = undefined;
      MOUNTED.delete(element);
      // A rebuild in flight draws nothing once `run` is gone; the program's scope closes every run it opened.
      if (rebuilding !== undefined) Effect.runFork(Fiber.interrupt(rebuilding));
      Effect.runFork(Fiber.interrupt(fiber));
    },
  };
  MOUNTED.set(element, handle);
  return handle;
};
