/** The Sandbox tab's test helpers: a dock over a stub seam opened on the tab, and its `Start sandbox` button. */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { expect, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import { dockText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { mountDock } from "./mountDock.ts";
import type { MountedDock } from "./mountDock.ts";
import { stubSeam } from "./stubSeam.ts";
import type { StubSeam } from "./stubSeam.ts";
import { stored } from "./timelines.ts";

const source: Source = {
  read: Effect.succeed({ backlog: [stored("e1", 1)], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
};

/** A dock over a stub seam, open on its Sandbox tab. */
export const openSandboxTab = async (stub: StubSeam = stubSeam()): Promise<{ readonly dock: MountedDock; readonly stub: StubSeam }> => {
  const dock = await inAct(() => mountDock({ source, sandboxSeam: stub.seam }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.within.getByRole("tab", /^Sandbox/).click());
  return { dock, stub };
};

/** The off card's `Start sandbox` button. */
export const startButton = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", dockText.sandbox.start);
