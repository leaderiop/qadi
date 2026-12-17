import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import { WiringRead } from "@qadi/devtools";
import type { PortCall, PortCallCollector, PortCallLog, Source, WiringReport } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const rule = (selector: string): ReadonlyMap<string, string> => declarationsOf(ISLAND_CSS, selector);

const quiet: Source = { read: Effect.succeed({ backlog: [], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }) };

const report: WiringReport = {
  ports: [
    { port: "AttributeResolver", name: "none", required: true, present: true, defaulted: true, consequence: "an attribute policy denies" },
    { port: "EvaluationId", name: undefined, required: true, present: true, defaulted: undefined, consequence: "ids repeat" },
  ],
  cache: { present: true, size: 1 },
};

const call: PortCall = {
  _tag: "AttributeResolver",
  span: "qadi.attribute",
  traceId: "trace-1",
  spanId: "span-1",
  interpreter: undefined,
  at: 1_000,
  durationMillis: 1,
  subjectId: "alice",
  attribute: "clearance",
  resolved: true,
};

const log: PortCallLog = { calls: [call], dropped: 0, capacity: 10 };

const wired = { reading: { wiring: WiringRead.Read({ report }), activity: [], portCalls: log } } as const;

/** Mounts a dock with `options`, opens it on the Services tab, and returns that tab's panel. */
const servicesOf = async (options: Parameters<typeof mountDock>[0]): Promise<{ readonly dock: MountedDock; readonly panel: HTMLElement }> => {
  const dock = await inAct(() => mountDock({ source: quiet, ...options }));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.within.getByRole("tab", /^Services/).click());
  return { dock, panel: dock.within.getByRole("tabpanel") };
};

describe("the panel card, spacing and wrap rules (DVISL-05, ADR-QD-242)", () => {
  it(".qd-card is the raised fill with a 1px border, a 4px radius and 12px padding", () => {
    expect(rule(".qd-card").get("background")).toBe("var(--qd-raised)");
    expect(rule(".qd-card").get("border")).toBe("1px solid var(--qd-border)");
    expect(rule(".qd-card").get("border-radius")).toBe("4px");
    expect(rule(".qd-card").get("padding")).toBe("var(--qd-space-md)");
  });

  it(".qd-cards holds an 8px gap between cards", () => {
    expect(rule(".qd-cards").get("gap")).toBe("var(--qd-space-sm)");
  });

  it(".qd-wrap wraps anywhere and may shrink below its content", () => {
    expect(rule(".qd-wrap").get("overflow-wrap")).toBe("anywhere");
    expect(rule(".qd-wrap").get("min-width")).toBe("0");
  });

  it("a narrow dock stacks the policy rail above the editor, and the simulator's wide input shrinks to its panel", () => {
    // At a 320 px dock width a 200 px rail left the editor 103 px and both scrolled sideways (DVISL-05, a Chromium finding).
    const narrow = ISLAND_CSS.split("\n").filter((line) => line.startsWith("@container (width < 560px) { .qd-explorer"));
    expect(narrow).toHaveLength(1);
    expect(narrow[0]).toContain(".qd-explorer { flex-direction: column; }");
    expect(narrow[0]).toContain(".qd-rail { width: auto;");
    expect(rule(".qd-input--wide").get("min-width")).toBe("min(320px, 100%)");
    expect(rule(".qd-input--wide").get("max-width")).toBe("100%");
  });

  it("the log's empty-state card keeps its own look, on its own modifier", () => {
    expect(rule(".qd-card--empty").get("padding")).toBe("var(--qd-space-xl)");
    expect(rule(".qd-card--empty").get("border")).toBe("1px dashed var(--qd-border-strong)");
  });
});

describe("the classes the rules are drawn on (DVISL-05, ADR-QD-242)", () => {
  it("every port and cache card carries qd-card inside one qd-cards container", async () => {
    const { panel } = await servicesOf(wired);
    const container = panel.querySelector(".qd-cards");
    expect(container).not.toBeNull();
    const cards = Array.from(panel.querySelectorAll("[data-testid=qadi-port], [data-testid=qadi-cache-card]"));
    expect(cards.length).toBe(3);
    for (const card of cards) {
      expect(card.classList.contains("qd-card")).toBe(true);
      expect(card.parentElement).toBe(container);
    }
  });

  it("a port call's text, a consequence and a wiring failure's reason carry qd-wrap", async () => {
    const { panel } = await servicesOf(wired);
    expect(panel.querySelector("[data-testid=qadi-port-call] span")?.classList.contains("qd-wrap")).toBe(true);
    const consequences = Array.from(panel.querySelectorAll("[data-testid=qadi-port-consequence]"));
    expect(consequences.length).toBe(2);
    for (const consequence of consequences) expect(consequence.classList.contains("qd-wrap")).toBe(true);

    const failed = await servicesOf({ reading: { wiring: WiringRead.Failed({ reason: "the layer blew up" }) } });
    expect(failed.panel.querySelector("[data-testid=qadi-wiring-failed]")?.classList.contains("qd-wrap")).toBe(true);
  });

  it("a stop's reason carries qd-wrap", async () => {
    const collector: PortCallCollector = {
      layer: Layer.empty,
      snapshot: Effect.sync(() => {
        throw new Error("the sampler blew up");
      }),
    };
    const dock = await inAct(() => mountDock({ source: quiet, diagnostics: { collector } }));
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[role=alert]")?.textContent).not.toBe("")));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.within.getByRole("tab", /^Services/).click());
    expect(dock.root.querySelector("[data-testid=qadi-stop-reason]")?.classList.contains("qd-wrap")).toBe(true);
  });
});
