/**
 * The Effect UI candidate's component: the pill, the open shell, the tablist, the status strip
 * and the log grid, as a pure projection of one snapshot (the spike's scope).
 *
 * The component owns no decision. Its one prop is a snapshot the island's own state modules
 * produced (`state/Shell.ts`, `Pill.ts`, `Tabs.ts`, `Grid.ts`, `StatusStrip.ts`, the
 * announcer); every user action leaves it as an event and the renderer applies it to those same
 * modules, so the snapshot that comes back is the answer. The view reads a row through a function
 * of the snapshot, so a row is built only when the virtual list renders it. Dynamic geometry
 * and focus are mounts (CSSOM `setProperty` and `focus()`), never inline style text.
 */
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { Component, Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { VirtualList, makeTabs } from "effect/ui/kit";
import type { Verdict } from "@qadi/devtools";
import { nextFrame } from "../../src/Mount.ts";
import type { PillView } from "../../src/state/Pill.ts";
import { OVERSCAN, ROW_HEIGHT, gridKey } from "../../src/state/Grid.ts";
import { ShellState, separatorStep } from "../../src/state/Shell.ts";
import type { StripItem } from "../../src/state/StatusStrip.ts";
import { TAB_LABELS, TAB_ORDER, logTabCount } from "../../src/state/Tabs.ts";
import type { DockPlacement, ThemeChoice } from "../../src/Options.ts";

/** The seven tabs, as a schema: the same closed list `state/Tabs.ts` orders. */
export const TabIdSchema = Schema.Literals(["log", "inspector", "policies", "roles", "services", "simulator", "questions"]);
export type TabId = typeof TabIdSchema.Type;

/** One log row as the grid draws it: strings only, built by the renderer from a timeline entry. */
export interface RowView {
  readonly key: string;
  readonly env: string;
  readonly subject: string;
  readonly action: string;
  readonly resource: string;
  readonly verdict: Verdict;
  readonly ms: string;
  readonly pair: string;
  readonly evaluation: string;
}

/** What an empty log says: the model's own words, written by the model and drawn here. */
export interface ExplanationCard {
  readonly title: string;
  readonly body: string;
  readonly fix: string | undefined;
}

/** A request to move DOM focus: the element is found by `selector` once it is rendered; `nonce` makes each request new. */
export interface FocusRequest {
  readonly selector: string;
  readonly nonce: number;
}

/** What the component is drawn from. A function member is why the schema below is opaque. */
export interface DockSnapshot {
  readonly shell: ShellState;
  readonly theme: ThemeChoice;
  readonly pill: PillView;
  readonly tab: TabId;
  readonly logCount: number;
  readonly strip: ReadonlyArray<StripItem>;
  readonly polite: string;
  readonly alert: string;
  readonly lensOn: boolean;
  readonly separator: { readonly min: number; readonly max: number };
  readonly explanation: ExplanationCard | undefined;
  readonly focus: FocusRequest;
  readonly grid: {
    readonly count: number;
    readonly keys: ReadonlyArray<string>;
    readonly rowAt: (index: number) => RowView | undefined;
    readonly focusKey: string | undefined;
    readonly following: boolean;
    /** Where the list scrolls: to the row with `key`, or to the end when `key` is absent; `nonce` makes each request new. */
    readonly scrollTo: { readonly key: string | undefined; readonly nonce: number } | undefined;
    readonly selectedKey: string | undefined;
  };
}

const DockSnapshotSchema = Schema.declare(
  (input: unknown): input is DockSnapshot => typeof input === "object" && input !== null && "shell" in input && "grid" in input,
);

export const DockProps = Schema.Struct({ snapshot: DockSnapshotSchema });

/** What the user did, as facts. */
export const DockMessage = UiSchema.TaggedEnum({
  ClickedPill: {},
  ClickedCollapse: {},
  ClickedPlacement: {},
  ClickedTheme: {},
  ClickedLens: {},
  ClickedJump: {},
  SelectedTab: { tab: TabIdSchema },
  ResizedSeparator: { size: Schema.Number },
  PressedGridKey: { key: Schema.String, ctrl: Schema.Boolean },
  FocusedRow: { key: Schema.String },
  ScrolledGrid: { offset: Schema.Number, height: Schema.Number, atEnd: Schema.Boolean },
});

/** What the renderer is told: the same facts, as requests to the island's state modules. */
export const DockEvents = UiSchema.TaggedEnum({
  Toggled: {},
  Collapsed: {},
  Placed: {},
  ThemeCycled: {},
  LensToggled: {},
  JumpedToLatest: {},
  TabSelected: { tab: TabIdSchema },
  Resized: { size: Schema.Number },
  GridKeyed: { key: Schema.String, ctrl: Schema.Boolean },
  RowFocused: { key: Schema.String },
  GridScrolled: { offset: Schema.Number, height: Schema.Number, atEnd: Schema.Boolean },
});

const DockTabs = makeTabs({ value: TabIdSchema });

/** Writes the dock's size as `--qd-size` through the CSSOM, now and on every change. */
export const ApplyGeometry = Mount.make(
  "ApplyGeometry",
  { args: { size: Schema.Number } },
  (node: HTMLElement, first, changes) =>
    Effect.gen(function* () {
      node.style.setProperty("--qd-size", `${first.size}px`);
      yield* Stream.runForEach(changes, ({ size }) => Effect.sync(() => node.style.setProperty("--qd-size", `${size}px`)));
    }).pipe(Effect.as(Component.noop)),
);

/** Tries a few frames to focus what `selector` names, because a row it asks for may be mounted a frame later. */
const focusWhenRendered = (node: HTMLElement, selector: string) =>
  Effect.gen(function* () {
    for (let attempt = 0; attempt < 10; attempt++) {
      const root = node.getRootNode();
      const target = root instanceof ShadowRoot || root instanceof Document ? root.querySelector(selector) : null;
      if (target instanceof HTMLElement) {
        target.focus({ preventScroll: true });
        return;
      }
      yield* nextFrame;
    }
  });

/** Moves DOM focus for each new request; the request's own nonce is what makes two equal requests two. */
export const FocusOn = Mount.make(
  "FocusOn",
  { args: { selector: Schema.String, nonce: Schema.Number } },
  (node: HTMLElement, _first, changes) =>
    Stream.runForEach(changes, ({ selector, nonce }) => (nonce === 0 ? Effect.void : focusWhenRendered(node, selector))).pipe(
      Effect.as(Component.noop),
    ),
);

const verdictTag = (verdict: Verdict): { readonly text: string; readonly tone: string } =>
  verdict === "Allow"
    ? { text: "ALLOW", tone: "qd-tag-allow" }
    : verdict === "Deny"
      ? { text: "DENY", tone: "qd-tag-deny" }
      : verdict === "Error"
        ? { text: "ERROR", tone: "qd-tag-error" }
        : { text: "NONE", tone: "qd-tag-error" };

export const Dock = Html.component({
  name: "QadiDock",
  props: DockProps,
  model: Schema.Struct({}),
  message: DockMessage,
  events: DockEvents,
}).make({
  init: () => ({}),
  update: {
    ClickedPill: ($) => $.emit(DockEvents.Toggled()),
    ClickedCollapse: ($) => $.emit(DockEvents.Collapsed()),
    ClickedPlacement: ($) => $.emit(DockEvents.Placed()),
    ClickedTheme: ($) => $.emit(DockEvents.ThemeCycled()),
    ClickedLens: ($) => $.emit(DockEvents.LensToggled()),
    ClickedJump: ($) => $.emit(DockEvents.JumpedToLatest()),
    SelectedTab: ($, { tab }) => $.emit(DockEvents.TabSelected({ tab })),
    ResizedSeparator: ($, { size }) => $.emit(DockEvents.Resized({ size })),
    PressedGridKey: ($, { key, ctrl }) => $.emit(DockEvents.GridKeyed({ key, ctrl })),
    FocusedRow: ($, { key }) => $.emit(DockEvents.RowFocused({ key })),
    ScrolledGrid: ($, { offset, height, atEnd }) => $.emit(DockEvents.GridScrolled({ offset, height, atEnd })),
  },
  view: (h) => {
    const s = h.props.snapshot;
    const { grid } = s;

    const pill = h.button
      .class("qd-pill")
      .attrs({ type: "button", "aria-expanded": "false", "aria-label": s.pill.name, "data-focus": "pill" })
      .on("click", DockMessage.ClickedPill())
      .children(
        h.span.class("qd-pill-mark").children("◆ qadi"),
        h.span.class("qd-pill-allow").children(h.span.attr("aria-hidden", "true").children("✓ "), s.pill.allowed),
        h.span.class("qd-pill-deny").children(h.span.attr("aria-hidden", "true").children("✕ "), s.pill.denied),
        h.span.class("qd-pill-failed").children(h.span.attr("aria-hidden", "true").children("! "), s.pill.failed),
        s.pill.dropped !== undefined && h.span.children(s.pill.dropped),
        h.span.class("qd-pill-hint").attr("aria-hidden", "true").children(s.pill.hint),
      );

    const emptyCard = (card: ExplanationCard) => {
      const titleId = h.id("explanation-title");
      return h.section
        .class("qd-card")
        .attr("aria-labelledby", titleId)
        .children(
          h.h3.id(titleId).class("qd-card-title").children(card.title),
          h.p.children(card.body),
          card.fix !== undefined && h.p.class("qd-card-fix").children(`Fix: ${card.fix}`),
        );
    };

    const logGrid = VirtualList(h, {
      props: {
        count: grid.count,
        itemSize: ROW_HEIGHT,
        measure: false,
        keys: grid.keys,
        overscan: OVERSCAN,
        initialCount: 30,
        trackScroll: true,
        followEnd: grid.following,
        firstPosition: 2,
        setSize: grid.count + 1,
        ...(grid.scrollTo === undefined
          ? {}
          : {
              scrollTo: {
                target: grid.scrollTo.key === undefined ? { _tag: "End" as const } : { _tag: "Key" as const, key: grid.scrollTo.key },
                align: "nearest" as const,
                id: grid.scrollTo.nonce,
              },
            }),
      },
      onEmit: { Scrolled: ({ offset, height, atEnd }) => DockMessage.ScrolledGrid({ offset, height, atEnd }) },
      view: (virtual) =>
        virtual
          .table(h.div.class("qd-grid").attr("aria-label", "Decisions"))
          .children(
            h.div
              .class("qd-row", "qd-row-header")
              .attr("role", "row")
              .attr("aria-rowindex", "1")
              .children(
                ["env", "subject", "action", "resource", "verdict", "ms", "pair", "evaluation"].map((name) =>
                  h.div
                    .key(name)
                    .class("qd-cell", name === "ms" && "qd-cell-ms", name === "pair" && "qd-cell-pair", name === "evaluation" && "qd-cell-eval")
                    .attr("role", "columnheader")
                    .children(name),
                ),
              ),
            virtual.viewport(h.div.class("qd-viewport")).children(
              virtual.list(h.div.attr("role", "rowgroup")).children(
                virtual.items.map((index) => {
                  // The one tab stop: the focused row, or the first rendered one while none is.
                  const tabStop = grid.focusKey ?? grid.keys[virtual.items[0] ?? 0];
                  const rowView = grid.rowAt(index);
                  const key = grid.keys[index];
                  if (rowView === undefined || key === undefined) return h.div.key(`gap-${index}`).class("qd-row");
                  const tag = verdictTag(rowView.verdict);
                  return virtual
                    .item({
                      element: h.div
                        .key(key)
                        .class("qd-row")
                        .attr("role", "row")
                        .attr("aria-selected", grid.selectedKey === key ? "true" : "false")
                        .attr("tabindex", tabStop === key ? "0" : "-1")
                        .on("click", DockMessage.FocusedRow({ key }))
                        .on("focus", DockMessage.FocusedRow({ key }))
                        .on(
                          "keydown",
                          ({ key: pressed, ctrl }) =>
                            gridKey({ key: pressed, ctrlKey: ctrl }, grid.focusKey, grid.keys, [], 1) === undefined
                              ? undefined
                              : DockMessage.PressedGridKey({ key: pressed, ctrl }),
                          { preventDefault: true },
                        ),
                      index,
                    })
                    .children(
                      h.div.class("qd-cell").attr("role", "gridcell").children(rowView.env),
                      h.div.class("qd-cell").attr("role", "gridcell").children(rowView.subject),
                      h.div.class("qd-cell").attr("role", "gridcell").children(rowView.action),
                      h.div.class("qd-cell").attr("role", "gridcell").children(rowView.resource),
                      h.div.class("qd-cell").attr("role", "gridcell").children(h.span.class("qd-tag", tag.tone).children(tag.text)),
                      h.div.class("qd-cell", "qd-cell-ms").attr("role", "gridcell").children(rowView.ms),
                      h.div.class("qd-cell", "qd-cell-pair").attr("role", "gridcell").children(rowView.pair),
                      h.div.class("qd-cell", "qd-cell-eval").attr("role", "gridcell").children(rowView.evaluation),
                    );
                }),
              ),
            ),
            !grid.following && h.button.class("qd-button", "qd-jump").attr("type", "button").on("click", DockMessage.ClickedJump()).children("Jump to latest"),
          ),
    });

    const logPanel = grid.count === 0 && s.explanation !== undefined ? emptyCard(s.explanation) : logGrid;

    const dock = (placement: DockPlacement, size: number) =>
      h.section
        .class("qd-dock")
        .attr("aria-label", "Qadi devtools")
        .attr("data-placement", placement)
        .onMount(ApplyGeometry({ size }))
        .children(
          h.div
            .class("qd-separator")
            .attrs({
              role: "separator",
              tabindex: "0",
              "aria-label": "Resize dock",
              "aria-orientation": placement === "bottom" ? "horizontal" : "vertical",
              "aria-valuenow": String(size),
              "aria-valuemin": String(s.separator.min),
              "aria-valuemax": String(s.separator.max),
            })
            .on(
              "keydown",
              ({ key, shift }) => {
                const next = separatorStep(key, shift, size, s.separator, placement);
                return next === undefined ? undefined : DockMessage.ResizedSeparator({ size: next });
              },
              { preventDefault: true },
            ),
          DockTabs(h, {
            props: { value: s.tab, tabs: TAB_ORDER.map((value) => ({ value })), activateOnFocus: true },
            onEmit: { Selected: ({ value }) => DockMessage.SelectedTab({ tab: value }) },
            view: (tabs) =>
              tabs.root(h.div.class("qd-body")).children(
                h.div.class("qd-toolbar").children(
                  h.span.class("qd-mark").attr("aria-hidden", "true").children("◆ qadi"),
                  tabs.list(h.div.class("qd-tablist").attr("aria-label", "Qadi devtools sections")).children(
                    TAB_ORDER.map((value) =>
                      tabs
                        .tab({ element: h.button.class("qd-tab").attr("type", "button"), value })
                        .children(
                          TAB_LABELS[value],
                          value === "log" && h.span.class("qd-tab-count").attr("aria-hidden", "true").children(logTabCount(s.logCount)),
                        ),
                    ),
                  ),
                  h.span.class("qd-spacer"),
                  h.button
                    .class("qd-button")
                    .attrs({ type: "button", "aria-pressed": s.lensOn ? "true" : "false" })
                    .on("click", DockMessage.ClickedLens())
                    .children("⌖ Lens"),
                  h.button.class("qd-button").attr("type", "button").on("click", DockMessage.ClickedTheme()).children(`Theme: ${s.theme}`),
                  h.button
                    .class("qd-button")
                    .attrs({ type: "button", "aria-label": placement === "bottom" ? "Dock to the right" : "Dock to the bottom" })
                    .on("click", DockMessage.ClickedPlacement())
                    .children(placement === "bottom" ? "⇨ Right" : "⇩ Bottom"),
                  h.button
                    .class("qd-button")
                    .attrs({ type: "button", "aria-label": "Collapse to pill" })
                    .on("click", DockMessage.ClickedCollapse())
                    .children("—"),
                ),
                h.div.class("qd-strip").children(
                  s.strip.map((item) =>
                    h.span
                      .key(item.id)
                      .class("qd-strip-item")
                      .children(h.span.class("qd-dot").attrs({ "data-tone": item.tone, "aria-hidden": "true" }), item.text),
                  ),
                ),
                tabs
                  .panel({ element: h.div.class("qd-panel").attrs({ "data-focus": "panel" }), value: s.tab })
                  ?.children(s.tab === "log" ? logPanel : h.p.children(`${TAB_LABELS[s.tab]} panel`)),
              ),
          }),
        );

    return h.div
      .class("qd-root")
      .onMount(FocusOn({ selector: s.focus.selector, nonce: s.focus.nonce }))
      .children(
        ShellState.$match(s.shell, { Collapsed: () => pill, Open: ({ placement, size }) => dock(placement, size) }),
        h.div.class("qd-live").attrs({ role: "status", "aria-live": "polite", "aria-atomic": "true" }).children(s.polite),
        h.div.class("qd-live").attr("role", "alert").children(s.alert),
      );
  },
});
