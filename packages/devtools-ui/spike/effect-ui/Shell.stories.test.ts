/**
 * Criterion C3: every shell state of the spike scope has a Story and every listed path a Play,
 * under `effect/ui/testing` with no DOM (the vitest environment is `node`).
 *
 * The names to cover are read from `criteria.json` when the file runs, so a state this file does
 * not express is counted missing, never skipped silently. A Story is an `HtmlScene` over the real
 * view: what a user sees for one snapshot. A Play mounts the `Shell` parent on `TestHost` and
 * sends keys and clicks through the real handlers. The counts and the names go to the Effect UI
 * partial results file when the run ends.
 */
import { readFileSync } from "node:fs";
import { afterAll, describe, layer } from "@effect/vitest";
import { it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import type { Mount } from "effect/ui";
import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { mergePartial } from "../harness/partial.mjs";
import { ApplyGeometry, Dock, FocusOn } from "./Dock.ts";
import { QUIET, Shell, rowsOf, snapshotOf } from "./ShellHost.ts";
import type { Scenario } from "./ShellHost.ts";
import { ShellState } from "../../src/state/Shell.ts";
import { TAB_LABELS } from "../../src/state/Tabs.ts";
import type { TabId } from "@qadi/devtools";

interface Required {
  readonly required_stories: ReadonlyArray<string>;
  readonly required_plays: ReadonlyArray<string>;
}

// criteria.json is the contract: read here, never copied.
const criteria: Required = JSON.parse(
  readFileSync(new URL("../../../../.planning/phases/QD-122-dock-island/spike/criteria.json", import.meta.url), "utf8"),
).criteria.find((c: { readonly id: string }) => c.id === "C3");

const passed = new Set<string>();
const track = <A, E, R>(name: string, effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
  effect.pipe(Effect.tap(() => Effect.sync(() => void passed.add(name))));

const open = (placement: "bottom" | "right", size: number): ShellState => ShellState.Open({ placement, size });
const withScenario = (change: Partial<Scenario>): Scenario => ({ ...QUIET, ...change });
const dockOf = (placement: string) => Locator.attr("data-placement", placement);
/** A Story's end check wants each mount the view started named: the focus mount always, the geometry mount while open. */
const acknowledged = <S extends { readonly expectMount: (mount: Mount.Any) => unknown }>(s: S, size?: number): S => {
  s.expectMount(FocusOn({ selector: "", nonce: 0 }));
  if (size !== undefined) s.expectMount(ApplyGeometry({ size }));
  return s;
};
const tab = (label: string) => HtmlLocator.role("tab", { name: new RegExp(`^${label}`) });

/** A Story or a Play: scoped, because the cursor it mounts closes with the test. */
type Step = () => Effect.Effect<void, unknown, Scope.Scope>;

const tabStory = (id: TabId): Step => () =>
  Effect.gen(function* () {
    const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(withScenario({ shell: open("bottom", 320), tab: id })) });
    acknowledged(s, 320);
    s.expect(tab(TAB_LABELS[id])).toHaveAttribute("aria-selected", "true");
    s.expect(HtmlLocator.role("tabpanel")).toExist();
  });

const stories: Readonly<Record<string, Step>> = {
  pill: () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(QUIET) });
    acknowledged(s);
      s.expect(HtmlLocator.role("button", { name: snapshotOf(QUIET).pill.name })).toExist();
      s.expect(dockOf("bottom")).toBeAbsent();
    }),
  open_bottom: () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(withScenario({ shell: open("bottom", 320) })) });
    acknowledged(s, 320);
      s.expect(dockOf("bottom")).toExist();
      s.expect(HtmlLocator.role("separator")).toHaveAttribute("aria-orientation", "horizontal");
    }),
  open_right: () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(withScenario({ shell: open("right", 420) })) });
    acknowledged(s, 420);
      s.expect(dockOf("right")).toExist();
      s.expect(HtmlLocator.role("separator")).toHaveAttribute("aria-orientation", "vertical");
    }),
  resized: () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(withScenario({ shell: open("bottom", 440) })) });
    acknowledged(s, 440);
      s.expect(HtmlLocator.role("separator")).toHaveAttribute("aria-valuenow", "440");
    }),
  tab_log: tabStory("log"),
  tab_inspector: tabStory("inspector"),
  tab_policies: tabStory("policies"),
  tab_roles: tabStory("roles"),
  tab_services: tabStory("services"),
  tab_simulator: tabStory("simulator"),
  tab_guards: tabStory("questions"),
  empty_state: () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(withScenario({ shell: open("bottom", 320), rows: rowsOf(0) })) });
    acknowledged(s, 320);
      s.expect(HtmlLocator.role("heading", { name: "No decisions yet" })).toExist();
    }),
  lens_on: () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(Dock, { snapshot: snapshotOf(withScenario({ shell: open("bottom", 320), lensOn: true })) });
    acknowledged(s, 320);
      s.expect(HtmlLocator.role("button", { name: /Lens/ })).toHaveAttribute("aria-pressed", "true");
    }),
};

const row = (key: string) => Locator.and(HtmlLocator.role("row"), Locator.attr("data-key", key));

// Typed character differs by platform (macOS Alt+Shift+Q types a symbol); the code does not.
const TOGGLE = { code: "KeyQ", alt: true, shift: true } as const;

const plays: Readonly<Record<string, () => Effect.Effect<void, unknown, TestHost.TestHost | Scope.Scope>>> = {
  toggle_key_code_pill_open_back: () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Shell, {});
      yield* play.expect(dockOf("bottom")).toBeAbsent();
      yield* play.press("Ω", TOGGLE);
      yield* play.expect(dockOf("bottom")).toExist();
      yield* play.press("Ω", TOGGLE);
      yield* play.expect(dockOf("bottom")).toBeAbsent();
      yield* play.expect(HtmlLocator.role("button", { name: /qadi/i })).toExist();
    }),
  tablist_arrows_home_end: () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Shell, {});
      yield* play.press("Ω", TOGGLE);
      yield* play.keydown(tab("Log"), "ArrowRight");
      yield* play.expect(tab("Inspector")).toHaveAttribute("aria-selected", "true");
      yield* play.keydown(tab("Inspector"), "End");
      yield* play.expect(tab("Guards")).toHaveAttribute("aria-selected", "true");
      yield* play.keydown(tab("Guards"), "ArrowRight");
      yield* play.expect(tab("Log")).toHaveAttribute("aria-selected", "true");
      yield* play.keydown(tab("Log"), "ArrowLeft");
      yield* play.expect(tab("Guards")).toHaveAttribute("aria-selected", "true");
      yield* play.keydown(tab("Guards"), "Home");
      yield* play.expect(tab("Log")).toHaveAttribute("aria-selected", "true");
    }),
  grid_keys_focus_by_entry_key: () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Shell, {});
      yield* play.press("Ω", TOGGLE);
      const focused = (key: string) => play.expect(row(key)).toHaveAttribute("tabindex", "0");
      yield* play.keydown(row("entry-0"), "ArrowDown");
      yield* focused("entry-0");
      yield* play.keydown(row("entry-0"), "ArrowDown");
      yield* play.keydown(row("entry-1"), "ArrowDown");
      yield* focused("entry-2");
      yield* play.keydown(row("entry-2"), "ArrowUp");
      yield* focused("entry-1");
      yield* play.keydown(row("entry-1"), "PageDown");
      yield* focused("entry-2");
      yield* play.keydown(row("entry-2"), "Home");
      yield* focused("entry-0");
      yield* play.keydown(row("entry-0"), "End");
      yield* play.expect(row("entry-0")).toHaveAttribute("tabindex", "-1");
    }),
  enter_inspects: () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Shell, {});
      yield* play.press("Ω", TOGGLE);
      yield* play.keydown(row("entry-0"), "ArrowDown");
      yield* play.keydown(row("entry-0"), "ArrowDown");
      yield* play.keydown(row("entry-1"), "Enter");
      yield* play.expect(tab("Inspector")).toHaveAttribute("aria-selected", "true");
    }),
};

describe("C3 stories", () => {
  for (const name of criteria.required_stories) {
    const story = stories[name];
    it.effect(name, () => (story === undefined ? Effect.fail(`no Story for ${name}`) : track(`story:${name}`, story())));
  }
});

layer(TestHost.layer())("C3 plays", (it) => {
  for (const name of criteria.required_plays) {
    const play = plays[name];
    it.effect(name, () => (play === undefined ? Effect.fail(`no Play for ${name}`) : track(`play:${name}`, play())));
  }
});

afterAll(() => {
  const storiesMissing = criteria.required_stories.filter((name) => !passed.has(`story:${name}`));
  const playsFailing = criteria.required_plays.filter((name) => !passed.has(`play:${name}`));
  mergePartial("effect-ui", "story_play", { stories_missing: storiesMissing.length, plays_failing: playsFailing.length });
  mergePartial("effect-ui", "notes", { stories_missing_names: storiesMissing, plays_failing_names: playsFailing });
});
