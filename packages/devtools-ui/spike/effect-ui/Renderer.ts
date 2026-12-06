/**
 * The Effect UI candidate over the island's seam: an `IslandRenderer` that mounts the `Dock`
 * component into the island's open root, by one of the two routes the criteria judge.
 *
 * - `mount`: `BrowserHost.mountEffect` into a container element inside the root.
 * - `element`: `BrowserHost.defineElement` with `shadow`, one `<qadi-dock>` element inside the root.
 *
 * Both routes read the same snapshot and apply the same events to the island's own state modules
 * (`sessions.shell`, the grid session, the announcer, the model's dock and lens): the renderer
 * decides nothing. Stores push a snapshot through one microtask, so the several publishes of a
 * record batch cost one render.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { BrowserHost } from "effect/ui/html";
import { dropTotal, entryKey, explanationFix, explanationText, makeExternalStore, noFilters, verdictOf } from "@qadi/devtools";
import type { Filters, PairedEntry, ReadableStore, TimelineEntry } from "@qadi/devtools";
import type { IslandInput, IslandRenderer } from "../../src/Mount.ts";
import { DEFAULT_SHELL } from "../../src/Options.ts";
import { makeAnnouncer } from "../../src/state/Announcer.ts";
import { GridCommand } from "../../src/state/Grid.ts";
import { makeGridSession } from "../../src/state/GridSession.ts";
import { pillView } from "../../src/state/Pill.ts";
import { ShellState, sizeBounds } from "../../src/state/Shell.ts";
import { stripItems } from "../../src/state/StatusStrip.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { Dock, DockEvents } from "./Dock.ts";
import type { DockSnapshot, FocusRequest, RowView } from "./Dock.ts";
import { SPIKE_CSS } from "./Styles.ts";

/** Which of the two mount routes a renderer takes. */
export type Route = "mount" | "element";

/** The custom element's tag on the `element` route. */
export const ELEMENT_TAG = "qadi-dock";

const isDockEvent = Schema.is(DockEvents);

const subjectOf = (entry: TimelineEntry): string => (entry._tag === "TimelineDecision" ? entry.decision.subjectId : "");

const resourceOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const resource = entry.decision.resource;
  if (resource === undefined) return "";
  const id = resource["id"];
  return typeof id === "string" ? id : Object.keys(resource).join(", ");
};

const durationOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const outcome = entry.decision.outcome;
  if (outcome._tag === "Withheld") return "withheld";
  return outcome._tag === "Decided" ? String(outcome.decision.durationMillis) : "";
};

const pairOf = (row: PairedEntry): string =>
  row.partners.length === 0 ? "" : row.disagrees ? "⇅ differs" : row.role === "Origin" ? "⇅ continued" : "⇅ continues";

const rowViewOf = (row: PairedEntry): RowView => ({
  key: entryKey(row.entry),
  env: row.entry.environment,
  subject: subjectOf(row.entry),
  action: row.entry._tag === "TimelineDecision" ? (row.entry.decision.action ?? "") : "",
  resource: resourceOf(row.entry),
  verdict: verdictOf(row.entry),
  ms: durationOf(row.entry),
  pair: pairOf(row),
  evaluation: row.entry.evaluationId,
});

/** A row is built once per paired entry however many snapshots read it. */
const rowCache = new WeakMap<PairedEntry, RowView>();
const cachedRow = (row: PairedEntry): RowView => {
  const held = rowCache.get(row);
  if (held !== undefined) return held;
  const built = rowViewOf(row);
  rowCache.set(row, built);
  return built;
};

const rowSelector = (key: string): string => `[data-key="${CSS.escape(key)}"]`;

const adoptSheet = (root: ShadowRoot, css: string) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return sheet;
    }),
    (sheet) => Effect.sync(() => void (root.adoptedStyleSheets = root.adoptedStyleSheets.filter((held) => held !== sheet))),
  );

/** The renderer for one route. */
export const makeEffectUiRenderer = (route: Route): IslandRenderer => ({
  render: ({ root, model, sessions }: IslandInput) =>
    Effect.gen(function* () {
      const doc = root.ownerDocument;
      const filters = makeExternalStore<Filters>(noFilters);
      const syncFilters = (): void => filters.set(model.dock.getSnapshot().filters);
      syncFilters();
      const unsubscribeFilters = model.dock.subscribe(syncFilters);
      yield* Effect.addFinalizer(() => Effect.sync(unsubscribeFilters));
      const grid = yield* makeGridSession(model.timeline, filters);
      const announcer = yield* makeAnnouncer(model);
      yield* adoptSheet(root, SPIKE_CSS);

      let focus: FocusRequest = { selector: "", nonce: 0 };
      let scrollTo: { readonly key: string | undefined; readonly nonce: number } | undefined;
      let counter = 0;
      const requestFocus = (selector: string): void => {
        focus = { selector, nonce: ++counter };
      };
      /** A request for a row, or for the end of the list when `key` is absent. */
      const requestScroll = (key: string | undefined): void => {
        scrollTo = { key, nonce: ++counter };
      };

      const viewport = (): { readonly width: number; readonly height: number } => ({
        width: doc.defaultView?.innerWidth ?? 0,
        height: doc.defaultView?.innerHeight ?? 0,
      });

      const snapshot = (): DockSnapshot => {
        const dock = model.dock.getSnapshot();
        const shell = sessions.shell.state.getSnapshot();
        const keys = grid.keys.getSnapshot();
        const rows = dock.rows;
        const placement = ShellState.$is("Open")(shell) ? shell.placement : DEFAULT_SHELL.placement;
        const explanation = model.explanation.getSnapshot();
        const text = explanationText(explanation);
        const drops = model.drops.getSnapshot();
        return {
          shell,
          theme: sessions.shell.theme.getSnapshot(),
          pill: pillView({
            allowed: dock.counts.allows,
            denied: dock.counts.denies,
            failed: dock.counts.errors,
            drops: dropTotal(drops),
            toggleKey: DEFAULT_SHELL.toggleKey,
            isMac: sessions.isMac,
          }),
          tab: dock.tab,
          logCount: rows.length,
          strip: stripItems({
            connection: model.connection.getSnapshot(),
            timeline: model.timelineStatus.getSnapshot(),
            wiring: undefined,
            portCallsCollected: undefined,
            guards: undefined,
            erased: undefined,
            drops,
          }),
          polite: announcer.polite.getSnapshot(),
          alert: announcer.alert.getSnapshot(),
          lensOn: model.lens.getSnapshot()._tag === "Picking",
          separator: sizeBounds(placement, viewport()),
          explanation: text === undefined ? undefined : { ...text, fix: explanationFix(explanation) },
          focus,
          grid: {
            count: keys.length,
            keys,
            rowAt: (index) => {
              const row = rows[index];
              return row === undefined || entryKey(row.entry) !== keys[index] ? undefined : cachedRow(row);
            },
            focusKey: grid.focusKey.getSnapshot(),
            following: grid.follow.getSnapshot()._tag === "Following",
            scrollTo,
            selectedKey: dock.selectedKey,
          },
        };
      };

      const onEvent = (event: typeof DockEvents.Type): void =>
        DockEvents.match(event, {
          Toggled: () => sessions.shell.toggle(),
          Collapsed: () => {
            sessions.shell.collapse();
            requestFocus('[data-focus="pill"]');
          },
          Placed: () => {
            const shell = sessions.shell.state.getSnapshot();
            if (ShellState.$is("Open")(shell)) sessions.shell.place(shell.placement === "bottom" ? "right" : "bottom");
          },
          ThemeCycled: () => sessions.shell.cycleTheme(),
          LensToggled: () => sessions.lens.toggle(),
          JumpedToLatest: () => {
            grid.jumpToLatest();
            requestScroll(undefined);
          },
          TabSelected: ({ tab }) => model.dock.setTab(tab),
          Resized: ({ size }) => void sessions.shell.resize(size),
          GridKeyed: ({ key, ctrl }) => {
            const command = grid.key({ key, ctrlKey: ctrl });
            if (command === undefined) return;
            GridCommand.$match(command, {
              Move: ({ key: target }) => {
                requestScroll(target);
                requestFocus(rowSelector(target));
              },
              Inspect: ({ key: target }) => {
                model.dock.select(target);
                requestFocus('[data-focus="panel"]');
              },
              Follow: () => {
                const last = grid.keys.getSnapshot().at(-1);
                requestScroll(undefined);
                if (last !== undefined) requestFocus(rowSelector(last));
              },
            });
          },
          RowFocused: ({ key }) => grid.focusRow(key),
          GridScrolled: ({ offset, height, atEnd }) => {
            grid.viewport(offset, height);
            grid.scrolled(atEnd);
          },
        });

      const initial = snapshot();
      let write: (next: DockSnapshot) => void = () => undefined;
      let closed = false;
      let scheduled = false;
      const push = (): void => {
        if (scheduled || closed) return;
        scheduled = true;
        queueMicrotask(() => {
          scheduled = false;
          if (!closed) write(snapshot());
        });
      };
      yield* Effect.addFinalizer(() => Effect.sync(() => void (closed = true)));

      const watched: ReadonlyArray<ReadableStore<unknown>> = [
        model.dock,
        model.drops,
        model.connection,
        model.timelineStatus,
        model.explanation,
        model.lens,
        sessions.shell.state,
        sessions.shell.theme,
        grid.keys,
        grid.focusKey,
        grid.follow,
        announcer.polite,
        announcer.alert,
      ];
      // A grid that mounts (the dock opens, or the log tab is selected) starts at the newest row.
      let gridWasShown = false;
      const startAtEnd = (): void => {
        const shown = ShellState.$is("Open")(sessions.shell.state.getSnapshot()) && model.dock.getSnapshot().tab === "log";
        if (shown && !gridWasShown) requestScroll(undefined);
        gridWasShown = shown;
      };
      const releases = [...watched.map((store) => store.subscribe(push)), sessions.shell.state.subscribe(startAtEnd), model.dock.subscribe(startAtEnd)];
      yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));

      const hostLayer = BrowserHost.layer({ document: doc });
      const services = yield* Layer.build(hostLayer);

      if (route === "mount") {
        const container = yield* Effect.acquireRelease(
          Effect.sync(() => root.appendChild(doc.createElement("div"))),
          (element) => Effect.sync(() => element.remove()),
        );
        const mounted = yield* BrowserHost.mountEffect(Dock, { snapshot: initial }, container, {
          head: false,
          onEmit: onEvent,
        }).pipe(Effect.provide(services));
        write = (next) => mounted.setProps({ snapshot: next });
        return;
      }

      const define = BrowserHost.defineElement(ELEMENT_TAG, Dock, {
        props: { snapshot: initial },
        shadow: { mode: "open", styles: [ISLAND_CSS, SPIKE_CSS] },
        document: doc,
      }).pipe(Layer.provide(hostLayer));
      yield* Layer.build(define);
      const element = yield* Effect.acquireRelease(
        Effect.sync(() => root.appendChild(doc.createElement(ELEMENT_TAG))),
        (node) => Effect.sync(() => node.remove()),
      );
      Reflect.set(element, "snapshot", initial);
      // Each emission is a bubbling, composed `CustomEvent` named by its lowercased tag, with the event as `detail`.
      for (const tag of Object.keys(DockEvents.cases)) {
        const handler = (event: Event): void => {
          if (event instanceof CustomEvent && isDockEvent(event.detail)) onEvent(event.detail);
        };
        element.addEventListener(tag.toLowerCase(), handler);
        yield* Effect.addFinalizer(() => Effect.sync(() => element.removeEventListener(tag.toLowerCase(), handler)));
      }
      write = (next) => void Reflect.set(element, "snapshot", next);
    }),
});

/** The renderer the `mount` route builds. */
export const effectUiMountRenderer: IslandRenderer = makeEffectUiRenderer("mount");

/** The renderer the `element` route builds. */
export const effectUiElementRenderer: IslandRenderer = makeEffectUiRenderer("element");
