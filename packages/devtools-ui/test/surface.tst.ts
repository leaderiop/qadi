/**
 * The types of `@qadi/devtools-ui`'s root and its two wrapper subpaths (ADR-QD-099, ADR-QD-242).
 *
 * Every public type is importable from its entry point (the imports below fail to compile for a name
 * that is not there), and each is pinned to the shape a host writes against. The values are
 * pinned by `surface.test.ts`.
 */
import { expect, test } from "tstyche";
import type * as Effect from "effect/Effect";
import type * as Headers from "effect/http/Headers";
import type * as Layer from "effect/Layer";
import { definePolicies, hasRole, makeGateRegistry } from "@qadi/core";
import type { Policy, PolicyCatalog } from "@qadi/core";
import type { DockModelInputs, TestExportCatalog } from "@qadi/devtools";
import { devtoolsMount, devtoolsTimeTravel } from "../src/effect-ui/index.ts";
import type { TimeTravelOptions } from "../src/effect-ui/index.ts";
import { mountDevtools } from "../src/index.ts";
import { QadiDevtools } from "../src/react/index.ts";
import type { QadiDevtoolsProps } from "../src/react/index.ts";
import type {
  DevtoolsHandle,
  DevtoolsLoad,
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

test("MountDevtoolsOptions is exactly the eighteen options of the preset, each typed from its source (ADR-QD-245, ADR-QD-247, ADR-QD-248, ADR-QD-249)", () => {
  expect<keyof MountDevtoolsOptions>().type.toBe<
    | "url"
    | "headers"
    | "credentials"
    | "source"
    | "catalogue"
    | "gates"
    | "questions"
    | "questionsIntervalMillis"
    | "diagnostics"
    | "ports"
    | "onInvalidate"
    | "capacity"
    | "shell"
    | "subjectKey"
    | "onLoad"
    | "testExport"
    | "subjects"
    | "upstreams"
  >();
  expect<MountDevtoolsOptions["url"]>().type.toBe<string | undefined>();
  expect<MountDevtoolsOptions["headers"]>().type.toBe<Effect.Effect<Headers.Input> | undefined>();
  expect<MountDevtoolsOptions["credentials"]>().type.toBe<RequestCredentials | undefined>();
  expect<MountDevtoolsOptions["source"]>().type.toBe<DockModelInputs["source"]>();
  expect<MountDevtoolsOptions["catalogue"]>().type.toBe<DockModelInputs["catalogue"]>();
  expect<MountDevtoolsOptions["gates"]>().type.toBe<DockModelInputs["gates"]>();
  expect<MountDevtoolsOptions["questions"]>().type.toBe<DockModelInputs["questions"]>();
  expect<MountDevtoolsOptions["questionsIntervalMillis"]>().type.toBe<DockModelInputs["questionsIntervalMillis"]>();
  expect<MountDevtoolsOptions["diagnostics"]>().type.toBe<DockModelInputs["diagnostics"]>();
  expect<MountDevtoolsOptions["ports"]>().type.toBe<DockModelInputs["ports"]>();
  expect<MountDevtoolsOptions["onInvalidate"]>().type.toBe<(() => void) | undefined>();
  expect<MountDevtoolsOptions["capacity"]>().type.toBe<DockModelInputs["capacity"]>();
  expect<MountDevtoolsOptions["shell"]>().type.toBe<ShellOptions | undefined>();
  expect<MountDevtoolsOptions["subjectKey"]>().type.toBe<string | undefined>();
  expect<MountDevtoolsOptions["onLoad"]>().type.toBe<((outcome: DevtoolsLoad) => void) | undefined>();
  expect<MountDevtoolsOptions["testExport"]>().type.toBe<{ readonly catalog: TestExportCatalog } | undefined>();
  expect<MountDevtoolsOptions["subjects"]>().type.toBe<DockModelInputs["subjects"]>();
  expect<MountDevtoolsOptions["upstreams"]>().type.toBe<ReadonlyArray<string> | undefined>();
});

test("DevtoolsLoad is exactly Loaded, Refused with a status and Failed with a stage (ADR-QD-245, DVPRE-03)", () => {
  expect<DevtoolsLoad>().type.toBe<
    | { readonly _tag: "Loaded" }
    | { readonly _tag: "Refused"; readonly status: number }
    | { readonly _tag: "Failed"; readonly stage: "probe" | "chunk" | "options" }
  >();
  expect<DevtoolsLoad["_tag"]>().type.toBe<"Loaded" | "Refused" | "Failed">();
});

test("a role graph's dropped parents and a reading are not options of the mount", () => {
  expect<MountDevtoolsOptions>().type.toBeAssignableFrom<{ url: string }>();
  expect<MountDevtoolsOptions>().type.not.toBeAssignableFrom<{ unknownParents: ReadonlyArray<string> }>();
  expect<MountDevtoolsOptions>().type.not.toBeAssignableFrom<{ reading: {} }>();
});

test("DevtoolsHandle is exactly configure, open and unmount", () => {
  expect<keyof DevtoolsHandle>().type.toBe<"configure" | "open" | "unmount">();
  expect<DevtoolsHandle["open"]>().type.toBe<() => void>();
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

/** The one struct `devtoolsMount` is called with, whatever it is named by the framework's factory type. */
type MountArgs = NonNullable<Parameters<typeof devtoolsMount>[0]>;

test("devtoolsMount's args are exactly the eighteen options flat plus catalog, each optional (ADR-QD-245, DVPRE-02, ADR-QD-247, ADR-QD-248, ADR-QD-249)", () => {
  expect<keyof MountArgs>().type.toBe<keyof MountDevtoolsOptions | "catalog">();
  expect<keyof MountArgs>().type.toBe<
    | "url"
    | "headers"
    | "credentials"
    | "source"
    | "catalogue"
    | "gates"
    | "questions"
    | "questionsIntervalMillis"
    | "diagnostics"
    | "ports"
    | "onInvalidate"
    | "capacity"
    | "shell"
    | "subjectKey"
    | "onLoad"
    | "testExport"
    | "subjects"
    | "upstreams"
    | "catalog"
  >();
  expect<MountArgs["url"]>().type.toBe<string | undefined>();
  expect<MountArgs["credentials"]>().type.toBe<RequestCredentials | undefined>();
  expect<MountArgs["subjectKey"]>().type.toBe<string | undefined>();
  expect<MountArgs["testExport"]>().type.toBe<NonNullable<MountDevtoolsOptions["testExport"]> | undefined>();
  expect<MountArgs["subjects"]>().type.toBe<NonNullable<MountDevtoolsOptions["subjects"]> | undefined>();
  expect<MountArgs["upstreams"]>().type.toBe<NonNullable<MountDevtoolsOptions["upstreams"]> | undefined>();
  expect<MountArgs["gates"]>().type.toBe<NonNullable<MountDevtoolsOptions["gates"]> | undefined>();
  expect<MountArgs["questions"]>().type.toBe<NonNullable<MountDevtoolsOptions["questions"]> | undefined>();
  expect<MountArgs["catalog"]>().type.toBe<Pick<PolicyCatalog<Readonly<Record<string, Policy>>>, "resolve"> | undefined>();
});

test("devtoolsMount is issued with no arg, with a few, and with any PolicyCatalog", () => {
  expect(devtoolsMount).type.toBeCallableWith({});
  expect(devtoolsMount).type.toBeCallableWith({ url: "/api", subjectKey: "alice" });
  expect(devtoolsMount).type.toBeCallableWith({ shell: { placement: "right" } });
  expect(devtoolsMount).type.toBeCallableWith({ gates: makeGateRegistry(), catalog: definePolicies({ canRead: hasRole("Editor") }) });
});

test("devtoolsTimeTravel is a layer that provides nothing the host must name, whichever condition resolves it (ADR-QD-246)", () => {
  expect<ReturnType<typeof devtoolsTimeTravel>>().type.toBe<Layer.Layer<never>>();
  expect<Parameters<typeof devtoolsTimeTravel>>().type.toBe<[options?: TimeTravelOptions | undefined]>();
  expect<TimeTravelOptions>().type.toBe<{ readonly size?: number | undefined }>();
});
