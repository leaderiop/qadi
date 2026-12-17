/**
 * The dock's page pause through the mounted renderer (DVEXP-06, BEH-QD-992, ADR-QD-246, T-124-45, T-124-17).
 *
 * The page is a double that records what it was asked and whether it is painted, so each case reads the live page
 * coming back through the dock's own controls: the Inspector's button, the strip's Resume, a collapse, a subject
 * change and an unmount. The real Effect UI page is held by `test/effect-ui/PagePause.test.ts`.
 */
import * as Effect from "effect/Effect";
import { describe, expect, it, vi } from "vitest";
import { entryKey } from "@qadi/devtools";
import { PauseFailed } from "../../src/PagePause.ts";
import type { PagePause, PauseReport } from "../../src/PagePause.ts";
import { LENS_PAUSED, NOT_RECORDED } from "../../src/state/PageSession.ts";
import { gate, gatesProp } from "../support/gatesInput.ts";
import { decisionRecord, goTo, mountOpen, sourceOf } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { readPolicy } from "../support/records.ts";
import { inAct } from "./act.ts";

/** A page that is painted from a pause until a resume, and says so; `latest` is where its log has got to. */
const fakePage = (options: { readonly latest?: number | undefined; readonly pause?: Effect.Effect<PauseReport, PauseFailed> } = {}) => {
  const state: { painted: boolean; calls: Array<string> } = { painted: false, calls: [] };
  const page: PagePause = {
    latest: () => {
      const seq = "latest" in options ? options.latest : 5;
      return seq === undefined ? new Map() : new Map([["s", seq]]);
    },
    pauseAt: (at) =>
      Effect.sync(() => void state.calls.push(`pause ${String(at.get("s"))}`)).pipe(
        Effect.andThen(options.pause ?? Effect.succeed({ unshown: 0, topLayer: false })),
        Effect.tap(() => Effect.sync(() => void (state.painted = true))),
      ),
    resume: Effect.sync(() => {
      state.calls.push("resume");
      state.painted = false;
    }),
  };
  return { page, state };
};

const records = [decisionRecord({ evaluationId: "a", at: 100 }), decisionRecord({ evaluationId: "b", at: 200 })];

/** A dock over `records`, opened, with the row at `at` selected so the Inspector is showing. */
const inspecting = async (page: PagePause | undefined, options: Parameters<typeof mountOpen>[1] = {}, at = 0): Promise<MountedDock> => {
  const dock = await mountOpen(records, { page, ...options }, records.length);
  await select(dock, at);
  return dock;
};

const select = async (dock: MountedDock, at: number): Promise<void> => {
  const row = dock.model.dock.getSnapshot().rows[at];
  if (row === undefined) throw new Error("expected a timeline entry");
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
};

const strip = (dock: MountedDock): string => dock.root.querySelector(".qd-strip")?.textContent ?? "";
const polite = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";
const resumeButtons = (dock: MountedDock): ReadonlyArray<HTMLElement> => dock.within.queryAllByRole("button", "Resume page");
const pauseButton = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", "Pause page here");
const lens = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", "Lens");

const pause = async (dock: MountedDock): Promise<void> => {
  await inAct(() => pauseButton(dock).click());
  await inAct(() => vi.waitFor(() => expect(strip(dock)).toContain("page paused at")));
};

const painted = (fake: ReturnType<typeof fakePage>): boolean => fake.state.painted;

describe("the Inspector's page control and the strip (BEH-QD-992)", () => {
  it("pauses at the row's stamp, leads the strip with the time and a Resume, and announces it", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);

    await pause(dock);

    expect(fake.state.calls).toEqual(["pause 5"]);
    expect(painted(fake)).toBe(true);
    expect(strip(dock)).toMatch(/^page paused at \d\d:\d\d:\d\d\.\d{3}Resume page/);
    expect(polite(dock)).toMatch(/^Page paused at \d\d:\d\d:\d\d\.\d{3}\.$/);
    expect(resumeButtons(dock)).toHaveLength(2);
    expect(dock.root.querySelector("[data-testid=qadi-page-resume]")).not.toBeNull();
  });

  it("restores the live page, the controls and the announcement when Resume page is pressed in the strip", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);

    await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-strip-resume]")?.click());
    await inAct(() => vi.waitFor(() => expect(painted(fake)).toBe(false)));

    expect(resumeButtons(dock)).toHaveLength(0);
    expect(strip(dock)).not.toContain("page paused");
    expect(polite(dock)).toBe("Page resumed.");
    expect(pauseButton(dock)).toBeDefined();
  });

  it("restores the live page when Resume page is pressed in the Inspector", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);

    await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-page-resume]")?.click());
    await inAct(() => vi.waitFor(() => expect(painted(fake)).toBe(false)));

    expect(strip(dock)).not.toContain("page paused");
  });

  it("says how many components could not be shown as they were, agreeing in number", async () => {
    const fake = fakePage({ pause: Effect.succeed({ unshown: 1, topLayer: false }) });
    const dock = await inspecting(fake.page);

    await pause(dock);

    expect(strip(dock)).toContain("1 component could not be shown as it was");
    expect(polite(dock)).toMatch(/; 1 component could not be shown as it was\.$/);
  });

  it("moves the pause to another row: one pause, one Resume in the strip, the second row's Inspector offers the move", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);

    await select(dock, 1);
    expect(dock.root.querySelector("[data-testid=qadi-page-resume]")).toBeNull();
    await inAct(() => pauseButton(dock).click());

    expect(fake.state.calls).toEqual(["pause 5", "pause 5"]);
    expect(strip(dock).match(/page paused at/g)).toHaveLength(1);
    expect(resumeButtons(dock)).toHaveLength(2);
  });

  it("says why a row has no pause when the page had recorded nothing as it arrived, and offers no button", async () => {
    const fake = fakePage({ latest: undefined });
    const dock = await inspecting(fake.page);

    expect(dock.root.querySelector("[data-testid=qadi-page-unrecorded]")?.textContent).toBe(NOT_RECORDED);
    expect(dock.within.queryByRole("button", "Pause page here")).toBeNull();
    expect(fake.state.calls).toEqual([]);
  });

  it("says the page could not be paused under the button and in the polite region, leaving the page live", async () => {
    const fake = fakePage({ pause: Effect.fail(new PauseFailed({ reason: "a root refused" })) });
    const dock = await inspecting(fake.page);

    await inAct(() => pauseButton(dock).click());
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-page-failure]")).not.toBeNull()));

    expect(dock.root.querySelector("[data-testid=qadi-page-failure]")?.textContent).toBe("The page could not be paused: a root refused.");
    expect(polite(dock)).toBe("The page could not be paused: a root refused.");
    expect(strip(dock)).not.toContain("page paused");
    expect(pauseButton(dock)).toBeDefined();
  });

  it("shows no pause control, sentence or strip item anywhere for a host with no page pause", async () => {
    const dock = await inspecting(undefined);

    expect(dock.within.queryByRole("button", "Pause page here")).toBeNull();
    expect(dock.root.querySelector("[data-testid=qadi-page-unrecorded]")).toBeNull();
    expect(dock.root.textContent).not.toContain("Resume page");
    expect(strip(dock)).not.toContain("page paused");
    expect(dock.sessions.page).toBeUndefined();
  });
});

describe("every way out of the dock resumes the page (T-124-17)", () => {
  it("resumes on collapse, and reopening shows a live page", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);

    await inAct(() => dock.within.getByRole("button", "Collapse to pill").click());
    await inAct(() => vi.waitFor(() => expect(painted(fake)).toBe(false)));

    expect(fake.state.calls).toEqual(["pause 5", "resume"]);
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    expect(strip(dock)).not.toContain("page paused");
  });

  it("resumes when the subject changes, and the next subject's dock holds the pause too", async () => {
    const fake = fakePage();
    const options = { subjectKey: "alice" };
    const dock = await inspecting(fake.page, options);
    await pause(dock);

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));
    await inAct(() => vi.waitFor(() => expect(painted(fake)).toBe(false)));

    expect(fake.state.calls).toEqual(["pause 5", "resume"]);
    expect(dock.sessions.page).toBeDefined();
    expect(strip(dock)).not.toContain("page paused");
  });

  it("resumes when the dock unmounts", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);

    await inAct(() => dock.handle.unmount());
    await vi.waitFor(() => expect(painted(fake)).toBe(false));

    expect(fake.state.calls).toEqual(["pause 5", "resume"]);
  });

  it("keeps the first page across a configure that names none", async () => {
    const fake = fakePage();
    const options = { source: sourceOf(records) };
    const dock = await inspecting(fake.page, options);

    await inAct(() => dock.handle.configure({ ...options, shell: { theme: "dark" } }));
    await pause(dock);

    expect(fake.state.calls).toEqual(["pause 5"]);
  });
});

describe("the lens cannot act on a painted copy (T-124-45)", () => {
  const guarded = (fake: ReturnType<typeof fakePage>) => inspecting(fake.page, { gates: gatesProp([gate(readPolicy, { id: "g" })]) });

  it("disables the Lens toggle with the paused reason while the page is paused, and enables it again on resume", async () => {
    const fake = fakePage();
    const dock = await guarded(fake);
    expect(lens(dock).getAttribute("aria-disabled")).toBeNull();

    await pause(dock);

    expect(lens(dock).getAttribute("aria-disabled")).toBe("true");
    expect(lens(dock).hasAttribute("title")).toBe(false);
    const reason = dock.root.getElementById(lens(dock).getAttribute("aria-describedby") ?? "");
    expect(reason?.textContent).toBe(LENS_PAUSED);

    await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-strip-resume]")?.click());
    await inAct(() => vi.waitFor(() => expect(lens(dock).getAttribute("aria-disabled")).toBeNull()));
    expect(lens(dock).getAttribute("aria-describedby")).toBeNull();
  });

  it("leaves a lens that was picking when the page paused, and a press of the disabled toggle does nothing", async () => {
    const fake = fakePage();
    const dock = await guarded(fake);
    await inAct(() => lens(dock).click());
    expect(lens(dock).getAttribute("aria-pressed")).toBe("true");

    await pause(dock);
    expect(lens(dock).getAttribute("aria-pressed")).toBe("false");

    await inAct(() => lens(dock).click());
    expect(lens(dock).getAttribute("aria-pressed")).toBe("false");
  });
});

describe("focus when a focused Resume goes (WCAG 2.4.3)", () => {
  it("lands on the tabpanel when the strip's Resume is pressed", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);
    const button = dock.root.querySelector<HTMLElement>("[data-testid=qadi-strip-resume]");
    button?.focus();
    expect(dock.root.activeElement).toBe(button);

    await inAct(() => button?.click());
    await inAct(() => vi.waitFor(() => expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel", "Inspector"))));
  });

  it("lands on the tabpanel when the page resumes from the Inspector while the strip's Resume holds focus", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);
    dock.root.querySelector<HTMLElement>("[data-testid=qadi-strip-resume]")?.focus();

    await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-page-resume]")?.click());
    await inAct(() => vi.waitFor(() => expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel", "Inspector"))));
  });

  it("moves focus nowhere when the page resumes while the focus is elsewhere", async () => {
    const fake = fakePage();
    const dock = await inspecting(fake.page);
    await pause(dock);
    const other = dock.within.getByRole("button", "Collapse to pill");
    other.focus();

    await inAct(() => dock.root.querySelector<HTMLElement>("[data-testid=qadi-page-resume]")?.click());
    await inAct(() => vi.waitFor(() => expect(painted(fake)).toBe(false)));

    expect(dock.root.activeElement).toBe(other);
    await goTo(dock, "Log");
  });
});
