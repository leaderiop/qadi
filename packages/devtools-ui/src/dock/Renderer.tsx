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
import * as Effect from "effect/Effect";
import { createRoot } from "react-dom/client";
import { makeExternalStore } from "@qadi/devtools";
import type { Filters } from "@qadi/devtools";
import type { IslandInput, IslandRenderer } from "../Mount.ts";
import { makeAnnouncer } from "../state/Announcer.ts";
import { makeChangesSession } from "../state/ChangesSession.ts";
import { makeGridSession } from "../state/GridSession.ts";
import { makePointsSession } from "../state/PointsSession.ts";
import { TAB_ORDER } from "../state/Tabs.ts";
import { mountPopover } from "./Popover.tsx";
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

/** The renderer `mountDevtools` binds the island's mount to. */
export const dockRenderer: IslandRenderer = {
  render: Effect.fn("qadi.devtoolsUi.render")(function* ({ root, model, sessions }: IslandInput) {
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
    const points = yield* makePointsSession();
    const changes = yield* makeChangesSession(model, points);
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
    yield* mountPopover({ root, model, sessions });
    yield* Effect.acquireRelease(
      Effect.sync(() => {
        const react = createRoot(container);
        react.render(<Dock root={root} model={model} sessions={sessions} announcer={announcer} ids={ids} viewport={viewport} grid={grid} points={points} changes={changes} />);
        return react;
      }),
      (react) =>
        Effect.sync(() => {
          // A host's React may be mid-commit (a layout cleanup, or a passive effect that configured a new subject), and
          // React refuses a synchronous unmount there; the root goes once the commit is done. The container and the
          // host are removed at once, so a StrictMode remount finds a fresh host.
          queueMicrotask(() => react.unmount());
        }),
    );
  }),
};
