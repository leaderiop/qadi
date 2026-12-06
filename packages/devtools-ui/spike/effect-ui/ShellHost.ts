/**
 * The spike's shell as Effect UI components, for C3: a parent that owns the shell's state and
 * hands the `Dock` one snapshot, and a snapshot builder the Stories use directly.
 *
 * It decides with the island's own pure modules (`toggleShell`, `placeShell`, `tabKey`,
 * `gridKey`, `matchesToggleKey`), exactly as the renderer does over the real sessions, so a Play
 * that passes here passes on the same rules. The toggle key is read by code from a document
 * subscription, because `HtmlSubscription.shortcuts` matches on `key` and the island matches on
 * `event.code`.
 */
import * as Schema from "effect/Schema";
import { UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import { DropTotal } from "@qadi/devtools";
import { DEFAULT_SHELL } from "../../src/Options.ts";
import type { DockPlacement } from "../../src/Options.ts";
import { GridCommand, gridKey } from "../../src/state/Grid.ts";
import { pillView } from "../../src/state/Pill.ts";
import { COLLAPSED, DEFAULT_SIZE, ShellState, placeShell } from "../../src/state/Shell.ts";
import { matchesToggleKey } from "../../src/ToggleKey.ts";
import { Dock, TabIdSchema } from "./Dock.ts";
import type { DockSnapshot, RowView } from "./Dock.ts";

/** `count` deterministic rows, newest last, keyed `entry-<n>`. */
export const rowsOf = (count: number): ReadonlyArray<RowView> =>
  Array.from({ length: count }, (_, index) => ({
    key: `entry-${index}`,
    env: index % 2 === 0 ? "Browser" : "Server",
    subject: `user-${index}`,
    action: "read",
    resource: `doc-${index}`,
    verdict: index % 5 === 4 ? "Deny" : "Allow",
    ms: String(1 + (index % 9)),
    pair: "",
    evaluation: `ev-${index}`,
  }));

/** What a Story varies; everything else is the quiet default. */
export interface Scenario {
  readonly shell: ShellState;
  readonly tab: DockSnapshot["tab"];
  readonly lensOn: boolean;
  readonly rows: ReadonlyArray<RowView>;
  readonly focusKey: string | undefined;
  readonly selectedKey: string | undefined;
}

export const QUIET: Scenario = {
  shell: COLLAPSED,
  tab: "log",
  lensOn: false,
  rows: rowsOf(40),
  focusKey: undefined,
  selectedKey: undefined,
};

/** The snapshot a scenario draws: the same fields the renderer builds from the model and the sessions. */
export const snapshotOf = (scenario: Scenario): DockSnapshot => {
  const keys = scenario.rows.map((row) => row.key);
  return {
    shell: scenario.shell,
    theme: "system",
    pill: pillView({ allowed: 32, denied: 8, failed: 0, drops: DropTotal.Exact({ count: 0 }), toggleKey: DEFAULT_SHELL.toggleKey, isMac: true }),
    tab: scenario.tab,
    logCount: scenario.rows.length,
    strip: [{ id: "source", text: "in-process", tone: "Healthy" }],
    polite: "",
    alert: "",
    lensOn: scenario.lensOn,
    separator: { min: 120, max: 600 },
    explanation:
      scenario.rows.length === 0
        ? { title: "No decisions yet", body: "The source is connected and has recorded nothing.", fix: "Evaluate a policy on this page." }
        : undefined,
    focus: { selector: "", nonce: 0 },
    grid: {
      count: keys.length,
      keys,
      rowAt: (index) => scenario.rows[index],
      focusKey: scenario.focusKey,
      following: true,
      scrollTo: undefined,
      selectedKey: scenario.selectedKey,
    },
  };
};

const ShellMessage = UiSchema.TaggedEnum({
  PressedToggleKey: {},
  Toggled: {},
  Collapsed: {},
  Placed: {},
  LensToggled: {},
  TabSelected: { tab: TabIdSchema },
  GridKeyed: { key: Schema.String, ctrl: Schema.Boolean },
  RowFocused: { key: Schema.String },
});

const ShellModel = Schema.Struct({
  open: Schema.Boolean,
  placement: Schema.Literals(["bottom", "right"]),
  size: Schema.Number,
  tab: TabIdSchema,
  lensOn: Schema.Boolean,
  focusKey: Schema.UndefinedOr(Schema.String),
  selectedKey: Schema.UndefinedOr(Schema.String),
});

const ROWS = rowsOf(40);
const KEYS = ROWS.map((row) => row.key);

/** The shell over a 40-row log: toggle by key code, placement, tabs, lens and grid keys. */
export const Shell = Html.component({
  name: "QadiShell",
  props: Schema.Struct({}),
  model: ShellModel,
  message: ShellMessage,
}).make({
  init: () => ({ open: false, placement: "bottom" as DockPlacement, size: DEFAULT_SIZE.bottom, tab: "log" as const, lensOn: false, focusKey: undefined, selectedKey: undefined }),
  update: {
    PressedToggleKey: ($) => $.evolve({ open: (open) => !open }),
    Toggled: ($) => $.evolve({ open: (open) => !open }),
    Collapsed: ($) => $.evolve({ open: false }),
    Placed: ($) => {
      const next = placeShell(ShellState.Open({ placement: $.model.placement, size: $.model.size }), $.model.placement === "bottom" ? "right" : "bottom");
      return ShellState.$is("Open")(next) ? $.evolve({ placement: next.placement, size: next.size }) : $.model;
    },
    LensToggled: ($) => $.evolve({ lensOn: (on) => !on }),
    TabSelected: ($, { tab }) => $.evolve({ tab }),
    GridKeyed: ($, { key, ctrl }) => {
      const command = gridKey({ key, ctrlKey: ctrl }, $.model.focusKey, KEYS, [], 1);
      return command === undefined
        ? $.model
        : GridCommand.$match(command, {
            Move: ({ key: target }) => $.evolve({ focusKey: target }),
            Inspect: ({ key: target }) => $.evolve({ selectedKey: target, tab: "inspector" as const }),
            Follow: () => $.evolve({ focusKey: KEYS.at(-1) }),
          });
    },
    RowFocused: ($, { key }) => $.evolve({ focusKey: key }),
  },
  view: (h, model) => {
    const shell = model.open ? ShellState.Open({ placement: model.placement, size: model.size }) : COLLAPSED;
    return Dock(h, {
      props: { snapshot: snapshotOf({ shell, tab: model.tab, lensOn: model.lensOn, rows: ROWS, focusKey: model.focusKey, selectedKey: model.selectedKey }) },
      onEmit: {
        Toggled: () => ShellMessage.Toggled(),
        Collapsed: () => ShellMessage.Collapsed(),
        Placed: () => ShellMessage.Placed(),
        ThemeCycled: () => undefined,
        LensToggled: () => ShellMessage.LensToggled(),
        JumpedToLatest: () => undefined,
        TabSelected: ({ tab }) => ShellMessage.TabSelected({ tab }),
        Resized: () => undefined,
        GridKeyed: ({ key, ctrl }) => ShellMessage.GridKeyed({ key, ctrl }),
        RowFocused: ({ key }) => ShellMessage.RowFocused({ key }),
        GridScrolled: () => undefined,
      },
    });
  },
  subscriptions: () => [
    HtmlSubscription.onDocument("keydown", (event) =>
      matchesToggleKey({ code: event.code, altKey: event.alt, shiftKey: event.shift, ctrlKey: event.ctrl, metaKey: event.meta }, DEFAULT_SHELL.toggleKey)
        ? ShellMessage.PressedToggleKey()
        : undefined,
    ),
  ],
});
