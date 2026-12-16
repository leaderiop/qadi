/**
 * How a dock's timeline and its diagnostics poll live across a mount, a remount, a `configure` and an unmount.
 *
 * Ported from `@qadi/devtools`'s `TimelineLifetime.test.tsx` and `DiagnosticsLifetime.test.tsx`, which pinned the
 * `useTimeline` and `useDiagnostics` hooks against React's lifecycle. The island has no hook: the model is built by
 * `mountIsland` in a scope the mount owns, so owner row 2 reads the same rules at the mount. `mountDock(…, true)` is
 * the mount, unmount, mount that `StrictMode` runs, a `configure` with the same source or an equal literal is a
 * re-render with nothing changed, and a hidden `Activity` that comes back rebuilt is a dock mounted again.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import { inAct } from "../dock/act.ts";
import { countedLayer, decisionRecord, goTo, openDock, settle, sourceOf, streaming } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const rows = (dock: MountedDock): string =>
  dock.model.timeline
    .getSnapshot()
    .entries.map((entry) => entry.evaluationId)
    .join(",");

const wiring = (dock: MountedDock): string => dock.model.diagnostics.getSnapshot().reading.wiring._tag;

const status = (dock: MountedDock): string => dock.model.diagnostics.getSnapshot().status._tag;

const present = (dock: MountedDock, id: string): boolean => dock.root.querySelector(`[data-testid=${id}]`) !== null;

describe("a dock's timeline across the mount's lifecycle", () => {
  it("L1 mounted, unmounted and mounted again opens the stream twice, closes the first, and shows the row once; unmount closes both", async () => {
    const { counts, source } = streaming();
    const dock = await inAct(() => mountDock({ source }, true));
    await inAct(() => vi.waitFor(() => assert.strictEqual(rows(dock), "streamed")));
    await vi.waitFor(() => {
      assert.strictEqual(counts.opened, 2);
      assert.strictEqual(counts.closed, 1);
    });

    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => {
      assert.strictEqual(counts.closed, 2);
    });
  });

  it("L2 a configure with the same source opens no second connection", async () => {
    const { counts, source } = streaming();
    const dock = await inAct(() => mountDock({ source }));
    await inAct(() => vi.waitFor(() => assert.strictEqual(rows(dock), "streamed")));
    assert.strictEqual(counts.opened, 1);

    await inAct(() => dock.handle.configure({ source }));
    await inAct(() => dock.handle.configure({ source }));
    await openDock(dock);
    assert.strictEqual(counts.closed, 0);

    // The unmount is the later event: it closes the one connection, and a second open the configures started would have
    // landed before that close was seen, where a fixed sleep would only have waited and hoped.
    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => {
      assert.strictEqual(counts.closed, 1);
    });
    assert.strictEqual(counts.opened, 1);
  });

  it("L3 a capacity change keeps the store and reads the source again into the new bound", async () => {
    const source = sourceOf([decisionRecord({ evaluationId: "a", at: 100 }), decisionRecord({ evaluationId: "b", at: 200 })]);
    const dock = await inAct(() => mountDock({ source, capacity: 5 }));
    await inAct(() => vi.waitFor(() => assert.strictEqual(rows(dock), "a,b")));
    const before = dock.model.timeline;

    await inAct(() => dock.handle.configure({ source, capacity: 2 }));
    await inAct(() => vi.waitFor(() => assert.strictEqual(dock.model.timeline.getSnapshot().capacity, 2)));

    assert.strictEqual(rows(dock), "a,b");
    assert.strictEqual(dock.model.timeline, before);
  });

  it("L4 a dock mounted again after being hidden rebuilds the timeline: it is live again", async () => {
    const source = sourceOf([decisionRecord({ evaluationId: "a", at: 100 })]);
    const first = await inAct(() => mountDock({ source }));
    await openDock(first);
    await inAct(() => first.within.getByRole("button", "Pause").click());
    assert.isTrue(first.model.timeline.isPaused());

    await inAct(() => first.handle.unmount());
    const second = await inAct(() => mountDock({ source }));
    await openDock(second);

    assert.isFalse(second.model.timeline.isPaused());
    assert.strictEqual(second.within.getByRole("button", "Pause").getAttribute("aria-pressed"), "false");
  });
});

describe("a dock's diagnostics poll across the mount's lifecycle", () => {
  it("H1 mounted, unmounted and mounted again builds the layer twice and releases the first, and both on unmount", async () => {
    const { counts, layer } = countedLayer();
    const dock = await inAct(() => mountDock({ diagnostics: { layer } }, true));
    await vi.waitFor(() => {
      assert.strictEqual(counts.builds, 2);
      assert.strictEqual(counts.releases, 1);
    });

    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => {
      assert.strictEqual(counts.releases, 2);
    });
  });

  it("H2 a dock mounted again after being hidden samples afresh: Starting and no reading until the first sample", async () => {
    const { counts, layer } = countedLayer(250);
    const first = await inAct(() => mountDock({ diagnostics: { layer } }));
    await inAct(() => vi.waitFor(() => assert.strictEqual(wiring(first), "Read")));
    assert.strictEqual(counts.builds, 1);

    await inAct(() => first.handle.unmount());
    const second = await inAct(() => mountDock({ diagnostics: { layer } }));

    // The feed was rebuilt with the mount: nothing is held over until its first sample.
    assert.strictEqual(wiring(second), "NotHanded");
    assert.strictEqual(status(second), "Starting");
    await inAct(() => vi.waitFor(() => assert.strictEqual(wiring(second), "Read")));
    await vi.waitFor(() => {
      assert.strictEqual(counts.builds, 2);
    });
  });

  it("H3 options going undefined return no diagnostics and release the layer; defined again start a fresh run", async () => {
    const { counts, layer } = countedLayer();
    const dock = await inAct(() => mountDock({ diagnostics: { layer } }));
    await inAct(() => vi.waitFor(() => assert.strictEqual(wiring(dock), "Read")));
    assert.strictEqual(counts.builds, 1);

    await inAct(() => dock.handle.configure({}));
    assert.strictEqual(wiring(dock), "NotHanded");
    await vi.waitFor(() => {
      assert.strictEqual(counts.releases, 1);
    });

    await inAct(() => dock.handle.configure({ diagnostics: { layer } }));
    await inAct(() =>
      vi.waitFor(() => {
        assert.strictEqual(wiring(dock), "Read");
        assert.strictEqual(counts.builds, 2);
      }),
    );
  });

  it("K1 an equal inline diagnostics literal on a configure builds the layer once", async () => {
    const { counts, layer } = countedLayer();
    const dock = await inAct(() => mountDock({ diagnostics: { layer } }));
    await vi.waitFor(() => {
      assert.strictEqual(counts.builds, 1);
    });

    await inAct(() => dock.handle.configure({ diagnostics: { layer } }));
    await inAct(() => dock.handle.configure({ diagnostics: { layer } }));
    await settle();
    assert.strictEqual(counts.releases, 0);

    // The unmount releases the one layer; a second build the configures started would show by then.
    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => {
      assert.strictEqual(counts.releases, 1);
    });
    assert.strictEqual(counts.builds, 1);
  });

  it("K2 unmounting the dock releases the layer", async () => {
    const { counts, layer } = countedLayer();
    const dock = await inAct(() => mountDock({ diagnostics: { layer } }));
    await vi.waitFor(() => {
      assert.strictEqual(counts.builds, 1);
    });
    assert.strictEqual(counts.releases, 0);

    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => {
      assert.strictEqual(counts.releases, 1);
    });
  });

  it("K3 the Services screen states no layer, then the report, then no layer as diagnostics goes undefined, defined, undefined", async () => {
    const { counts, layer } = countedLayer();
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, "Services");
    assert.isTrue(present(dock, "qadi-wiring-absent"));

    await inAct(() => dock.handle.configure({ diagnostics: { layer } }));
    await inAct(() => vi.waitFor(() => assert.isTrue(present(dock, "qadi-cache-card"))));
    assert.strictEqual(counts.builds, 1);
    assert.isFalse(present(dock, "qadi-wiring-absent"));

    await inAct(() => dock.handle.configure({}));
    await inAct(() => vi.waitFor(() => assert.isTrue(present(dock, "qadi-wiring-absent"))));
    await vi.waitFor(() => {
      assert.strictEqual(counts.releases, 1);
    });
  });

  it("K4 mounted, unmounted and mounted again, the dock builds the layer twice and releases the first", async () => {
    const { counts, layer } = countedLayer();
    const dock = await inAct(() => mountDock({ diagnostics: { layer } }, true));
    await vi.waitFor(() => {
      assert.strictEqual(counts.builds, 2);
      assert.strictEqual(counts.releases, 1);
    });

    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => {
      assert.strictEqual(counts.releases, 2);
    });
  });

  it("K5 a dock mounted again after being hidden samples afresh: no report until the first sample after the mount", async () => {
    const { counts, layer } = countedLayer(250);
    const first = await inAct(() => mountDock({ diagnostics: { layer } }));
    await openDock(first);
    await goTo(first, "Services");
    await inAct(() => vi.waitFor(() => assert.isTrue(present(first, "qadi-cache-card"))));
    assert.strictEqual(counts.builds, 1);

    await inAct(() => first.handle.unmount());
    const second = await inAct(() => mountDock({ diagnostics: { layer } }));
    await openDock(second);
    await goTo(second, "Services");

    // The model was rebuilt with the mount: nothing is held over, so there is no report yet.
    assert.isFalse(present(second, "qadi-cache-card"));
    await inAct(() => vi.waitFor(() => assert.isTrue(present(second, "qadi-cache-card"))));
    await vi.waitFor(() => {
      assert.strictEqual(counts.builds, 2);
    });
  });
});
