/**
 * Pins the Guards panel's hydration block, whole, for the states the two older panel characterisations do not byte-pin.
 *
 * Ported from `@qadi/devtools`'s `QuestionsPanel.hydration.characterisation.test.tsx`, written on the base, before the
 * block's decision moved out of the panel. Every cell compares the block root's `outerHTML` whole, never by substring,
 * through the public dock only: the counts reach the panel as the dock's `reading.hydration`, under each state of the
 * poll that can sit beside them. Held byte for byte from the commit that adds it: a later cell goes in another file.
 *
 * Owner row 2 mounts the island in place of the old React dock, and the panel is the Guards tab (rows 4 and 5). The island's
 * block is drawn with classes and no inline style, so each literal is the island's markup for the same input and the same
 * case: the words, test ids, counts, rates and drop rows are the old file's, read case by case against it in
 * `122-test-map-guards.md`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { vi } from "vitest";
import type { PortCallCollector } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { makeCollectorDouble } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { openGuards } from "../support/questionsInput.ts";

type DockInputs = NonNullable<Parameters<typeof mountDock>[0]>;

/** A diagnostics layer that never builds, so the poll stays `Starting`: unsampled. */
const neverBuilt = { layer: Layer.effectDiscard(Effect.never) };

/** A collector whose first snapshot throws, so the poll stops before it samples. */
const dying: PortCallCollector = {
  layer: Layer.empty,
  snapshot: Effect.sync(() => {
    throw new Error("collector down");
  }),
};

/** The dock with the Guards tab open, once it has built its model. */
const openPanel = async (options: DockInputs): Promise<MountedDock> => openGuards(await inAct(() => mountDock(options)));

const settledAs = (dock: MountedDock, status: string) =>
  vi.waitFor(() => {
    assert.strictEqual(dock.root.querySelector("[data-testid=qadi-questions]")?.getAttribute("data-diagnostics-status"), status);
  });

const block = (dock: MountedDock): string | undefined => dock.root.querySelector("[data-testid=qadi-hydration]")?.outerHTML;

const pin = (name: string, actual: string | undefined): void => {
  assert.strictEqual(actual, GOLDEN[name]);
};

const GOLDEN: Readonly<Record<string, string>> = {
  "H1 rechecked 1, mismatched 1: the singular rate":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">1</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">1</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">1 of 1 re-checked question disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 6 dehydrated entries have no seeding counted in this process.</div></div>",
  "H2 rechecked 4, mismatched 1: the plural rate":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">1</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">1 of 4 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 6 dehydrated entries have no seeding counted in this process.</div></div>",
  "H3 rechecked 0 with seeded 3: no rate":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">3</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 7 dehydrated entries have no seeding counted in this process.</div></div>",
  "H4 dehydrated equals seeded: 0 dehydrated entries":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">0 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div>",
  "H5 a shortfall of 1: 1 dehydrated entry":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">11</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">0 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 1 dehydrated entry have no seeding counted in this process.</div></div>",
  "H6 a shortfall of 6: 6 dehydrated entries":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">0 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 6 dehydrated entries have no seeding counted in this process.</div></div>",
  "H7 seeded more than dehydrated: a client reading payloads":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">0 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. This process seeded more than it built, so it is a client reading payloads rendered elsewhere.</div></div>",
  "H8 a raised drop beside a zero one: one row, no all-clear":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">0 of 2 re-checked questions disagreed with the server.</div><div data-testid=\"qadi-hydration-drops\"><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-hydration-drop\"><span class=\"qd-ink--error\">2</span><span>ForeignSubject</span><span class=\"qd-muted qd-small\">— two subjects in one payload</span></div></div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 6 dehydrated entries have no seeding counted in this process.</div></div>",
  "H9 a foreign reason holding markup is text":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">10</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">4</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">0 of 2 re-checked questions disagreed with the server.</div><div data-testid=\"qadi-hydration-drops\"><div class=\"qd-guard-line qd-guard-instance\" data-testid=\"qadi-hydration-drop\"><span class=\"qd-ink--error\">1</span><span>&lt;b&gt;stray&lt;/b&gt;</span><span class=\"qd-muted qd-small\">— something else writes here</span></div></div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 6 dehydrated entries have no seeding counted in this process.</div></div>",
  "H10 no drops, all counts zero: All 0 reasons":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">0</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 0 dehydrated entries have no seeding counted in this process.</div></div>",
  "H11 supplied counts while the poll is Starting":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">5</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">1</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">1 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 3 dehydrated entries have no seeding counted in this process.</div></div>",
  "H12 supplied counts while the poll stopped unsampled":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">5</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">1</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">1 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 3 dehydrated entries have no seeding counted in this process.</div></div>",
  "H13 supplied counts win over a live poll's":
    "<div data-testid=\"qadi-hydration\"><div class=\"qd-insp-heading\">hydration</div><div class=\"qd-hydration-counts\"><span data-testid=\"qadi-hydration-dehydrated\"><span class=\"qd-count\">5</span><span class=\"qd-muted qd-small qd-count-label\">dehydrated</span></span><span data-testid=\"qadi-hydration-seeded\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">seeded</span></span><span data-testid=\"qadi-hydration-rechecked\"><span class=\"qd-count\">2</span><span class=\"qd-muted qd-small qd-count-label\">re-checked</span></span><span data-testid=\"qadi-hydration-mismatched\"><span class=\"qd-count\">1</span><span class=\"qd-muted qd-small qd-count-label\">mismatched</span></span></div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-rate\">1 of 2 re-checked questions disagreed with the server.</div><div class=\"qd-muted qd-small\" data-testid=\"qadi-hydration-no-drops\">Nothing was dropped. All 0 reasons are watched.</div><div class=\"qd-muted qd-small qd-wrap\" data-testid=\"qadi-hydration-scope\">Process-wide totals, not this page's. 3 dehydrated entries have no seeding counted in this process.</div></div>",
};

describe("the questions panel's hydration block, byte for byte", () => {
  it("H1 rechecked 1, mismatched 1: the singular rate", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 10, seeded: 4, rechecked: 1, mismatched: 1, drops: [] },
      },
    });
    pin("H1 rechecked 1, mismatched 1: the singular rate", block(dock));
  });

  it("H2 rechecked 4, mismatched 1: the plural rate", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 10, seeded: 4, rechecked: 4, mismatched: 1, drops: [] },
      },
    });
    pin("H2 rechecked 4, mismatched 1: the plural rate", block(dock));
  });

  it("H3 rechecked 0 with seeded 3: no rate", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 10, seeded: 3, rechecked: 0, mismatched: 0, drops: [] },
      },
    });
    pin("H3 rechecked 0 with seeded 3: no rate", block(dock));
  });

  it("H4 dehydrated equals seeded: 0 dehydrated entries", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 10, seeded: 10, rechecked: 2, mismatched: 0, drops: [] },
      },
    });
    pin("H4 dehydrated equals seeded: 0 dehydrated entries", block(dock));
  });

  it("H5 a shortfall of 1: 1 dehydrated entry", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 11, seeded: 10, rechecked: 2, mismatched: 0, drops: [] },
      },
    });
    pin("H5 a shortfall of 1: 1 dehydrated entry", block(dock));
  });

  it("H6 a shortfall of 6: 6 dehydrated entries", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 10, seeded: 4, rechecked: 2, mismatched: 0, drops: [] },
      },
    });
    pin("H6 a shortfall of 6: 6 dehydrated entries", block(dock));
  });

  it("H7 seeded more than dehydrated: a client reading payloads", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 0, seeded: 4, rechecked: 2, mismatched: 0, drops: [] },
      },
    });
    pin("H7 seeded more than dehydrated: a client reading payloads", block(dock));
  });

  it("H8 a raised drop beside a zero one: one row, no all-clear", async () => {
    const dock = await openPanel({
      reading: {
        hydration: {
        dehydrated: 10,
        seeded: 4,
        rechecked: 2,
        mismatched: 0,
        drops: [
          { reason: "ForeignSubject", count: 2, meaning: "two subjects in one payload" },
          { reason: "MalformedEntry", count: 0, meaning: "an entry of the wrong shape" },
        ],
      },
      },
    });
    pin("H8 a raised drop beside a zero one: one row, no all-clear", block(dock));
  });

  it("H9 a foreign reason holding markup is text", async () => {
    const dock = await openPanel({
      reading: {
        hydration: {
        dehydrated: 10,
        seeded: 4,
        rechecked: 2,
        mismatched: 0,
        drops: [{ reason: "<b>stray</b>", count: 1, meaning: "something else writes here" }],
      },
      },
    });
    pin("H9 a foreign reason holding markup is text", block(dock));
  });

  it("H10 no drops, all counts zero: All 0 reasons", async () => {
    const dock = await openPanel({
      reading: {
        hydration: { dehydrated: 0, seeded: 0, rechecked: 0, mismatched: 0, drops: [] },
      },
    });
    pin("H10 no drops, all counts zero: All 0 reasons", block(dock));
  });

  it("H11 supplied counts while the poll is Starting", async () => {
    const dock = await openPanel({
      diagnostics: neverBuilt, reading: {
        hydration: { dehydrated: 5, seeded: 2, rechecked: 2, mismatched: 1, drops: [] },
      },
    });
    await settledAs(dock, "Starting");
    pin("H11 supplied counts while the poll is Starting", block(dock));
  });

  it("H12 supplied counts while the poll stopped unsampled", async () => {
    const dock = await openPanel({
      diagnostics: { collector: dying }, reading: {
        hydration: { dehydrated: 5, seeded: 2, rechecked: 2, mismatched: 1, drops: [] },
      },
    });
    await settledAs(dock, "Stopped");
    pin("H12 supplied counts while the poll stopped unsampled", block(dock));
  });

  it("H13 supplied counts win over a live poll's", async () => {
    const dock = await openPanel({
      diagnostics: { collector: makeCollectorDouble().collector }, reading: {
        hydration: { dehydrated: 5, seeded: 2, rechecked: 2, mismatched: 1, drops: [] },
      },
    });
    await settledAs(dock, "Live");
    pin("H13 supplied counts win over a live poll's", block(dock));
  });
});
