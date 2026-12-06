/**
 * The types of `@qadi/devtools-ui`'s root and its two wrapper subpaths (ADR-QD-099, ADR-QD-242).
 *
 * Every public type is importable from its entry point (the imports below fail to compile for a name
 * that is not there), and each is pinned to the shape a host writes against. The values are
 * pinned by `surface.test.ts`.
 */
import { expect, test } from "tstyche";
import { devtoolsMount } from "../src/effect-ui/index.ts";
import { mountDevtools } from "../src/index.ts";
import { QadiDevtools } from "../src/react/index.ts";
import type { QadiDevtoolsProps } from "../src/react/index.ts";
import type {
  DevtoolsHandle,
  DockPlacement,
  MountDevtoolsOptions,
  ShellOptions,
  ThemeChoice,
  ToggleKey,
} from "../src/index.ts";

test("DockPlacement and ThemeChoice are closed literal unions", () => {
  expect<DockPlacement>().type.toBe<"bottom" | "right">();
  expect<ThemeChoice>().type.toBe<"system" | "light" | "dark">();
});

test("ToggleKey names a key by its code and takes the four modifiers as options", () => {
  expect<ToggleKey>().type.toBeAssignableFrom<{ code: string }>();
  expect<ToggleKey>().type.toBeAssignableFrom<{ code: string; alt: boolean; shift: boolean; ctrl: boolean; meta: boolean }>();
});

test("ShellOptions takes every field as an option, each of its closed type", () => {
  expect<ShellOptions>().type.toBeAssignableFrom<{}>();
  expect<ShellOptions>().type.toBeAssignableFrom<{
    placement: DockPlacement;
    theme: ThemeChoice;
    toggleKey: ToggleKey;
    styleNonce: string;
  }>();
});

test("MountDevtoolsOptions takes the shell, and a handle reconfigures with it", () => {
  expect<MountDevtoolsOptions>().type.toBeAssignableFrom<{ shell: ShellOptions }>();
  expect<DevtoolsHandle["configure"]>().type.toBe<(options: MountDevtoolsOptions) => void>();
  expect<DevtoolsHandle["unmount"]>().type.toBe<() => void>();
});

test("mountDevtools takes the element and the options and hands back the handle", () => {
  expect(mountDevtools).type.toBe<(element: Element, options: MountDevtoolsOptions) => DevtoolsHandle>();
  expect(mountDevtools).type.toBeCallableWith(document.createElement("div"), {});
});

test("QadiDevtoolsProps are the island's own options, and the component takes them", () => {
  expect<QadiDevtoolsProps>().type.toBe<MountDevtoolsOptions>();
  expect(QadiDevtools).type.toBeCallableWith({});
  expect(QadiDevtools).type.toBeCallableWith({ shell: { theme: "dark" } });
});

test("devtoolsMount is issued with the island's options as its one arg", () => {
  expect(devtoolsMount).type.toBeCallableWith({ options: {} });
  expect(devtoolsMount).type.toBeCallableWith({ options: { shell: { placement: "right" } } });
});
