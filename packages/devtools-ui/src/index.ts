/**
 * The Qadi devtools dock as an island: one mount into an open shadow root, over the headless
 * dock model of `@qadi/devtools`.
 *
 * **The list below is the interface** (ADR-QD-099, ADR-QD-242): each module's exports are
 * named, modules in path order and, within a module, values before types. A module's other
 * names are reachable inside the package only: out of the barrel means not importable.
 * Adding a type is a line here and a row in `spec/overview.md`, because a type is not a
 * runtime key (AGENTS.md §9). The mount itself (`mountDevtools`) is named once a renderer is
 * bound to it.
 */
export type {
  DevtoolsHandle,
  DockPlacement,
  MountDevtoolsOptions,
  ShellOptions,
  ThemeChoice,
  ToggleKey,
} from "./Options.ts";
