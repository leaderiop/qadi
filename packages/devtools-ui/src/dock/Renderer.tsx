/**
 * The island's renderer: React 19, one `createRoot` on a container inside the open shadow root,
 * for as long as the scope it is handed stays open (ADR-QD-242, DVISL-02).
 *
 * Chosen by the pre-registered spike's verdict, which struck the Effect UI candidate. It builds
 * what the shell shares (the announcer, the mount's ids, the window's size as stores), draws
 * the shell with `Dock`, and releases in the reverse order: the React root first, so no
 * component is subscribed when the announcer's listeners go, then the container. The first
 * render is scheduled by React, not synchronous, so `mountDevtools` returns before the pill is
 * in the DOM; the pill is there on the first frame, before the model's first publish.
 */
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import { createRoot } from "react-dom/client";
import { makeExternalStore } from "@qadi/devtools";
import type { Filters } from "@qadi/devtools";
import { nextFrame } from "../Mount.ts";
import type { IslandInput, IslandRenderer } from "../Mount.ts";
import { makeAnnouncer } from "../state/Announcer.ts";
import { makeChangesSession } from "../state/ChangesSession.ts";
import { makeGridSession } from "../state/GridSession.ts";
import { makeLaneSession } from "../state/LaneView.ts";
import { makePointsSession } from "../state/PointsSession.ts";
import { makeRunAnnouncements } from "../state/RunAnnouncements.ts";
import { announceInheritedEnd, makeSandboxAnnouncements } from "../state/SandboxAnnouncements.ts";
import { makeTestExportSession } from "../state/TestExportSession.ts";
import { TAB_ORDER } from "../state/Tabs.ts";
import { mountPopover } from "./Popover.tsx";
import { drawSandboxBanner } from "./SandboxBanner.tsx";
import { Dock } from "./Shell.tsx";
import type { ShellIds, ViewportStores } from "./Shell.tsx";

/** The window's size, and its resize event, as the stores the shell reads; zero where the document has no window. */
const viewportOf = (root: ShadowRoot): ViewportStores => {
  const win = root.ownerDocument.defaultView;
  return {
    subscribe: (listener) => {
      win?.addEventListener("resize", listener);
      return () => win?.removeEventListener("resize", listener);
    },
    width: () => win?.innerWidth ?? 0,
    height: () => win?.innerHeight ?? 0,
  };
};

/**
 * The dock's renderer, the one every mount binds the island to.
 *
 * A host's React refuses (and in development logs) a synchronous unmount of another root while it is committing, which
 * is where a wrapper's layout-effect cleanup and a subject change's `configure` run. So the React root is unmounted
 * once that commit is done, and everything else is released at once: the host and the container are gone
 * synchronously and a StrictMode remount finds a fresh host. A caller that reads the dock's subscriptions gone
 * waits one microtask after `unmount`.
 */
export const dockRenderer: IslandRenderer = {
  render: Effect.fn("qadi.devtoolsUi.render")(function* ({ root, model, sessions, committed }: IslandInput) {
    const announcer = yield* makeAnnouncer(model);
    const ids: ShellIds = {
      tabs: TAB_ORDER.map((tab) => ({ tab, id: sessions.ids(`tab-${tab}`) })),
      panel: sessions.ids("panel"),
      guards: sessions.ids("guards"),
      logTitle: sessions.ids("log-title"),
    };
    // The grid reads the dock's filters as a store of their own, so it never reads the dock's whole snapshot.
    const filters = makeExternalStore<Filters>(model.dock.getSnapshot().filters);
    yield* Effect.acquireRelease(
      Effect.sync(() => model.dock.subscribe(() => filters.set(model.dock.getSnapshot().filters))),
      (release) => Effect.sync(release),
    );
    const grid = yield* makeGridSession(model.timeline, filters);
    // The sandbox lane's source choice and grid, kept beside the page's so a visit to another tab leaves both where they were.
    const lane = yield* makeLaneSession(model.sandboxLane);
    const points = yield* makePointsSession();
    const changes = yield* makeChangesSession(model, points);
    // The host's catalogue and the policies it declares are read when an export starts, so a `configure` that names
    // another is used by the next one.
    const exporter = yield* makeTestExportSession({
      catalog: () => sessions.testExport.getSnapshot()?.catalog,
      declared: model.declared,
    });
    // A diff or replay run outlives the panel that pressed it, so the end it owes is said from here.
    const runs = yield* makeRunAnnouncements(model, announcer.announce);
    // What the sandbox says is the controller's moments, said once whoever pressed; the run that replaced one whose sandbox was
    // still on says its end, which no controller was left to report.
    yield* makeSandboxAnnouncements({ controller: sessions.sandbox, questions: model.questions, announce: announcer.announce });
    const viewport = viewportOf(root);
    const container = yield* Effect.acquireRelease(
      Effect.sync(() => {
        const element = root.appendChild(root.ownerDocument.createElement("div"));
        // The one string production gate 14 looks for: a bundle or packed closure that holds it holds the dock.
        element.setAttribute("data-qadi-renderer", "qadi-dock-renderer");
        return element;
      }),
      (element) => Effect.sync(() => element.remove()),
    );
    yield* mountPopover({ root, model, sessions, lane, announce: announcer.announce });
    // The banner is the sandbox's, shown by the live controller while a sandbox is on; the renderer gives it what to draw and
    // takes it back with the dock, so a banner is never left drawing a dock that is gone.
    yield* Effect.acquireRelease(
      Effect.sync(() =>
        sessions.banner.content.set({ theme: sessions.shell.theme, lensHost: sessions.lens.host, draw: drawSandboxBanner({ root, sessions }) }),
      ),
      () => Effect.sync(() => sessions.banner.content.set(undefined)),
    );
    yield* Effect.acquireRelease(
      Effect.sync(() => {
        const react = createRoot(container);
        react.render(<Dock root={root} model={model} sessions={sessions} announcer={announcer} ids={ids} viewport={viewport} grid={grid} lane={lane} points={points} changes={changes} exporter={exporter} runs={runs} onFirstCommit={() => void Deferred.doneUnsafe(committed, Effect.void)} />);
        return react;
      }),
      (react) => Effect.sync(() => queueMicrotask(() => react.unmount())),
    );
    // After the first frame, so the polite region is in the page before its text changes, which is what a reader announces; forked,
    // so the dock is drawn at once.
    const inherited = sessions.sandboxEnded;
    if (inherited !== undefined) yield* Effect.forkScoped(nextFrame.pipe(Effect.andThen(Effect.sync(() => announceInheritedEnd(announcer.announce, inherited)))));
  }),
};
