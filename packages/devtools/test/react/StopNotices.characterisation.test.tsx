/**
 * Every string, test id, focus target, role and aria label of both stop notices, as they render.
 *
 * The two notices hand one box their stop, and the box states each feed's copy, prefix and focus
 * target. This file pins all of it as literals read from the rendered DOM: in document order, every
 * element that carries a test id, a role, an aria label, a tab index, `data-announce` or
 * `data-sampled`, with its tag and its whole text; where Restart puts focus, read as the focused
 * element's own attribute; and that a second mount of the same stop announces nothing. So a move of
 * the copy between the notices and the box is seen to keep each one, not inferred. No style is read:
 * styles are not copy, and `Simulator.broke.test.tsx` pins the reason block's.
 *
 * The file is held as the commit that created it wrote it.
 */
import { assert, describe, it } from "@effect/vitest";
import { act, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { DiagnosticsStatus } from "../../src/model/DiagnosticsFeed.ts";
import { noStops } from "../../src/model/StopLedger.ts";
import { TimelineStatus } from "../../src/model/TimelineFeed.ts";
import { DiagnosticsNotice, diagnosticsRootProps } from "../../src/react/DiagnosticsNotice.tsx";
import { TimelineNotice } from "../../src/react/TimelineNotice.tsx";
import { useStopNotice } from "../../src/react/useStopNotice.ts";

/** One element as the notice renders it; `null` where it does not carry the attribute. */
interface Rendered {
  readonly tag: string;
  readonly testid: string | null;
  readonly role: string | null;
  readonly ariaLabel: string | null;
  readonly tabindex: string | null;
  readonly announce: string | null;
  readonly sampled: string | null;
  readonly text: string | null;
}

const READ = ["data-testid", "role", "aria-label", "tabindex", "data-announce", "data-sampled"];

/** Every element under `root` that carries one of the attributes read, in document order. */
const collect = (root: HTMLElement): ReadonlyArray<Rendered> =>
  Array.from(root.querySelectorAll("*"))
    .filter((element) => READ.some((name) => element.hasAttribute(name)))
    .map((element) => ({
      tag: element.tagName.toLowerCase(),
      testid: element.getAttribute("data-testid"),
      role: element.getAttribute("role"),
      ariaLabel: element.getAttribute("aria-label"),
      tabindex: element.getAttribute("tabindex"),
      announce: element.getAttribute("data-announce"),
      sampled: element.getAttribute("data-sampled"),
      text: element.textContent,
    }));

/** The attributes an element does not carry. */
const bare = { role: null, ariaLabel: null, tabindex: null, announce: null, sampled: null } as const;

/** A ledger with no stop in it and a record that keeps nothing. */
const fresh = () => ({ ledger: noStops, record: () => undefined });

const noop = () => undefined;

const DIAGNOSTICS_LEAD = "Diagnostics stopped.";
const DIAGNOSTICS_SAMPLED =
  "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.";
const DIAGNOSTICS_UNSAMPLED =
  "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.";
const DIAGNOSTICS_RESTART = "Restart diagnostics";
const STARTING =
  "Waiting for the first sample. Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.";
const TIMELINE_LEAD = "Timeline stopped.";
const TIMELINE_BODY =
  "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.";
const TIMELINE_RESTART = "Restart timeline";
const REASON = "Error: boom";

const region = (text: string): Rendered => ({ ...bare, tag: "div", testid: "qadi-diagnostics-region", role: "status", text });

/** The four or five elements of a diagnostics stop, `sampled` the stop's own, after the empty region. */
const diagnosticsStop = (sampled: boolean, reason: string, announce: "alert" | "none"): ReadonlyArray<Rendered> => {
  const body = sampled ? DIAGNOSTICS_SAMPLED : DIAGNOSTICS_UNSAMPLED;
  return [
    region(""),
    { ...bare, tag: "section", testid: "qadi-diagnostics-notice", text: `${DIAGNOSTICS_LEAD} ${body}${reason}${DIAGNOSTICS_RESTART}` },
    {
      ...bare,
      tag: "div",
      testid: "qadi-diagnostics-stopped",
      role: announce === "alert" ? "alert" : null,
      announce,
      sampled: sampled ? "true" : "false",
      text: `${DIAGNOSTICS_LEAD} ${body}`,
    },
    ...(reason === ""
      ? []
      : [{ ...bare, tag: "pre", testid: "qadi-diagnostics-reason", role: "group", ariaLabel: "Why diagnostics stopped", tabindex: "0", text: reason }]),
    { ...bare, tag: "button", testid: "qadi-diagnostics-restart", text: DIAGNOSTICS_RESTART },
  ];
};

/** The elements of a timeline stop, the slot first. */
const timelineStop = (reason: string, announce: "alert" | "none"): ReadonlyArray<Rendered> => [
  { ...bare, tag: "div", testid: "qadi-timeline-notice-slot", text: `${TIMELINE_LEAD} ${TIMELINE_BODY}${reason}${TIMELINE_RESTART}` },
  { ...bare, tag: "section", testid: "qadi-timeline-notice", text: `${TIMELINE_LEAD} ${TIMELINE_BODY}${reason}${TIMELINE_RESTART}` },
  { ...bare, tag: "div", testid: "qadi-timeline-stopped", role: announce === "alert" ? "alert" : null, announce, text: `${TIMELINE_LEAD} ${TIMELINE_BODY}` },
  ...(reason === ""
    ? []
    : [{ ...bare, tag: "pre", testid: "qadi-timeline-reason", role: "group", ariaLabel: "Why the timeline stopped", tabindex: "0", text: reason }]),
  { ...bare, tag: "button", testid: "qadi-timeline-restart", text: TIMELINE_RESTART },
];

const diagnostics = (status: DiagnosticsStatus) =>
  collect(render(<DiagnosticsNotice status={status} onRestart={noop} announced={fresh()} />).container);

const timeline = (status: TimelineStatus) =>
  collect(render(<TimelineNotice status={status} onRestart={noop} announced={fresh()} />).container);

/** Each feed's real hook, so the ledger it holds survives a remount of the notice. */
const HeldDiagnostics = ({ status, show }: { readonly status: DiagnosticsStatus; readonly show: boolean }): ReactElement => {
  const notice = useStopNotice(status, noop);
  return show ? <DiagnosticsNotice {...notice} /> : <></>;
};
const HeldTimeline = ({ status, show }: { readonly status: TimelineStatus; readonly show: boolean }): ReactElement => {
  const notice = useStopNotice(status, noop);
  return show ? <TimelineNotice {...notice} /> : <></>;
};

/** Clicks the element and lets React settle. */
const click = async (element: HTMLElement) => {
  await act(async () => {
    element.click();
  });
};

describe("the diagnostics notice as it renders", () => {
  it("Off renders the empty polite region alone", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Off()), [region("")]);
  });

  it("Starting renders the waiting copy inside the polite region", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Starting()), [
      region(STARTING),
      { ...bare, tag: "div", testid: "qadi-diagnostics-starting", text: STARTING },
    ]);
  });

  it("Live renders the empty polite region alone", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Live()), [region("")]);
  });

  it("a sampled stop with an empty reason renders the alert with the sampled body and Restart, and no reason block", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Stopped({ reason: "", sampled: true })), diagnosticsStop(true, "", "alert"));
  });

  it("a sampled stop with a reason renders the labelled reason block between the alert and Restart", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Stopped({ reason: REASON, sampled: true })), diagnosticsStop(true, REASON, "alert"));
  });

  it("an unsampled stop with an empty reason renders the alert with the unsampled body and Restart, and no reason block", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Stopped({ reason: "", sampled: false })), diagnosticsStop(false, "", "alert"));
  });

  it("an unsampled stop with a reason renders the labelled reason block between the alert and Restart", () => {
    assert.deepStrictEqual(diagnostics(DiagnosticsStatus.Stopped({ reason: REASON, sampled: false })), diagnosticsStop(false, REASON, "alert"));
  });

  it("Restart puts focus on the screen root that carries the diagnostics status", async () => {
    const status = DiagnosticsStatus.Stopped({ reason: REASON, sampled: true });
    const view = render(
      <div {...diagnosticsRootProps(status)}>
        <DiagnosticsNotice status={status} onRestart={noop} announced={fresh()} />
      </div>,
    );
    await click(view.getByTestId("qadi-diagnostics-restart"));
    assert.strictEqual(document.activeElement?.getAttribute("data-diagnostics-status"), "Stopped");
  });

  it("a second mount of the same diagnostics stop announces nothing", () => {
    const status = DiagnosticsStatus.Stopped({ reason: REASON, sampled: false });
    const view = render(<HeldDiagnostics status={status} show />);
    assert.deepStrictEqual(collect(view.container), diagnosticsStop(false, REASON, "alert"));
    view.rerender(<HeldDiagnostics status={status} show={false} />);
    view.rerender(<HeldDiagnostics status={status} show />);
    assert.deepStrictEqual(collect(view.container), diagnosticsStop(false, REASON, "none"));
  });
});

describe("the timeline notice as it renders", () => {
  it("Reading renders nothing", () => {
    assert.deepStrictEqual(timeline(TimelineStatus.Reading()), []);
  });

  it("a stop with an empty reason renders the slot, the alert and Restart, and no reason block", () => {
    assert.deepStrictEqual(timeline(TimelineStatus.Stopped({ reason: "" })), timelineStop("", "alert"));
  });

  it("a stop with a reason renders the labelled reason block between the alert and Restart", () => {
    assert.deepStrictEqual(timeline(TimelineStatus.Stopped({ reason: REASON })), timelineStop(REASON, "alert"));
  });

  it("Restart puts focus on the dock body", async () => {
    const view = render(
      <div data-testid="qadi-dock-body" tabIndex={-1}>
        <TimelineNotice status={TimelineStatus.Stopped({ reason: REASON })} onRestart={noop} announced={fresh()} />
      </div>,
    );
    await click(view.getByTestId("qadi-timeline-restart"));
    assert.strictEqual(document.activeElement?.getAttribute("data-testid"), "qadi-dock-body");
  });

  it("a second mount of the same timeline stop announces nothing", () => {
    const status = TimelineStatus.Stopped({ reason: REASON });
    const view = render(<HeldTimeline status={status} show />);
    assert.deepStrictEqual(collect(view.container), timelineStop(REASON, "alert"));
    view.rerender(<HeldTimeline status={status} show={false} />);
    view.rerender(<HeldTimeline status={status} show />);
    assert.deepStrictEqual(collect(view.container), timelineStop(REASON, "none"));
  });
});
