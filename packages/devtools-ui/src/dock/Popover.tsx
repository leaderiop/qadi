/**
 * The pick popover: a non-modal dialog the overlay's popover container becomes while a guard is picked
 * (ADR-QD-242, DVISL-07).
 *
 * The container is the lens driver's (`sessions.lens.overlay`), a plain element inside the overlay's own
 * open root, so React draws into it with a root of its own and never through a portal: a portal would need
 * `react-dom`, which the island's import set keeps out. The root exists exactly while a popover is open:
 * it is created when the driver names a picked guard and unmounted when the pick clears, the overlay
 * closes or the scope ends. While it is open the container is the dialog (`role="dialog"`, named
 * `Guard: {kind}`, `tabindex="-1"`) and takes focus; when it is not, the container has no child and the
 * stylesheet hides an empty one, so nothing of it is in the accessibility tree or in the way.
 *
 * It never traps focus: Tab past the last button continues in page order. Escape, and `Close`, close it and
 * return focus to the `Lens` toggle, or to the pill where the dock is collapsed. Every word and every choice
 * is `src/state/GuardsView.ts`'s or `src/state/LaneView.ts`'s; this file paints and forwards commands (INV-QD-478). Every
 * string reaches the DOM as a text node (T-122-51).
 *
 * While the sandbox is on the popover says the guard is decided by it, links the guard's decision into the sandbox lane
 * (the lane is read in place of the page's timeline, matched by the guard's decision id), and offers the two holds, or the
 * one release of a held question. While it is off none of that is drawn: a hold acts only inside the sandbox, so its button
 * is absent rather than inert (ADR-QD-248, BEH-QD-1038). A guard linked into the lane has no `Pin question`: a pin
 * is evidence kept in the page's storage, and the lane is neither read by evidence nor written to storage (INV-QD-502).
 */
import * as Effect from "effect/Effect";
import { useLayoutEffect, useRef } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { GateInstance } from "@qadi/core";
import { dockText, entryKey } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import { Locatability, bannerInsetOf, boxOf, locatability, popoverPosition } from "../lens/Geometry.ts";
import type { IslandSessions } from "../Mount.ts";
import {
  DecisionLink,
  Why,
  decisionButtonText,
  noDecisionText,
  popoverActionText,
  popoverDialogName,
  popoverTitleText,
  popoverViewOf,
} from "../state/GuardsView.ts";
import type { PopoverView } from "../state/GuardsView.ts";
import { HoldControl, laneEntryOf, laneTimelineOf, popoverSandboxOf } from "../state/LaneView.ts";
import type { LaneSession } from "../state/LaneView.ts";
import { pinAnnouncement } from "../state/PinsView.ts";
import { ShellState } from "../state/Shell.ts";
import { treatmentOf } from "../state/VerdictTreatment.ts";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "./Store.ts";

/** What the popover is drawn from. */
export interface PopoverInput {
  /** The dock's own root: the toggle and the pill it returns focus to, and where `Open in …` lands. */
  readonly root: ShadowRoot;
  readonly model: DockModel;
  readonly sessions: IslandSessions;
  /** The Log's lane session: a decision linked into the lane is shown there. */
  readonly lane: LaneSession;
  /** Says a command's result in the dock's polite region. */
  readonly announce: (text: string) => void;
}

/** Focuses the `Lens` toggle, or the pill where the dock is collapsed and has no toggle. */
const focusLensToggle = (root: ShadowRoot): void => {
  const target = root.querySelector<HTMLElement>('[data-focus="lens"]') ?? root.querySelector<HTMLElement>('[data-focus="pill"]');
  if (target !== null) focusWithRing(target);
};

/** Opens a collapsed dock, so a command that shows something in it shows it. */
const openDock = ({ sessions }: Pick<PopoverInput, "sessions">): void => {
  if (ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())) sessions.shell.toggle();
};

/** Puts the dock's popover container where the popover's gate is, in viewport coordinates and below the banner's `inset`, through the CSSOM. */
const place = (container: HTMLElement, id: string, instances: ReadonlyArray<GateInstance>, inset: number): void => {
  const instance = instances.find((one) => one.id === id);
  const found = instance === undefined ? undefined : locatability(instance);
  const view = container.ownerDocument.defaultView;
  const box = found !== undefined && Locatability.$is("Locatable")(found) ? boxOf(id, found.element) : undefined;
  if (box === undefined || view === null) return;
  const spot = popoverPosition(
    { top: box.top - view.scrollY, left: box.left - view.scrollX, width: box.width, height: box.height },
    { width: container.offsetWidth, height: container.offsetHeight },
    { width: view.innerWidth, height: view.innerHeight },
    inset,
  );
  container.style.setProperty("--qd-popover-x", `${String(spot.left)}px`);
  container.style.setProperty("--qd-popover-y", `${String(spot.top)}px`);
};

function Explanation({ view }: { readonly view: PopoverView }): ReactElement {
  return Why.$match(view.why, {
    Lines: ({ lines, more }) => (
      <div className="qd-popover-why qd-wrap" data-testid="qadi-popover-why">
        <div>{dockText.panels.popover.why}</div>
        {lines.map((line, index) => (
          <div key={`${String(index)}-${line}`}>{line}</div>
        ))}
        {more === undefined ? null : <div className="qd-muted">{more}</div>}
      </div>
    ),
    Sentence: ({ text }) => (
      <div className="qd-popover-why qd-muted qd-wrap" data-testid="qadi-popover-why">
        {text}
      </div>
    ),
  });
}

/** The popover's content for the guard `id`, inside the container that is the dialog. */
function GatePopover({ id, container, input }: { readonly id: string; readonly container: HTMLElement; readonly input: PopoverInput }): ReactElement | null {
  const { root, model, sessions, announce } = input;
  const questions = useStore(model.questions);
  const timeline = useStore(model.timeline);
  const sandbox = useStore(sessions.sandbox.state).sandbox;
  const laneEntries = useStore(model.sandboxLane);
  const instance = questions.instances.find((one) => one.id === id);
  // Where a hold's press leaves focus: its button is replaced by the other state's, so the new first control takes it.
  const holdButton = useRef<HTMLButtonElement | null>(null);
  const focusOwed = useRef(false);
  const holding = instance === undefined ? undefined : popoverSandboxOf(instance, sandbox)?.control;
  useLayoutEffect(() => {
    if (!focusOwed.current || holding === undefined) return;
    focusOwed.current = false;
    if (holdButton.current !== null) focusWithRing(holdButton.current);
  }, [holding?._tag]);

  // Opening, and re-anchoring to another guard, moves focus into the dialog and the dialog to its guard.
  useLayoutEffect(() => {
    place(container, id, questions.instances, bannerInsetOf(sessions.lens.host.getSnapshot()));
    focusWithRing(container);
    // The guard list is read when the popover opens or moves: a later registration moves no popover.
    // The popover is fixed in the viewport, so it follows its guard when the page scrolls or the window resizes, as the
    // outline boxes do. The latest list is read through the model, not the render's.
    const view = container.ownerDocument.defaultView;
    if (view === null) return;
    const follow = (): void => place(container, id, model.questions.getSnapshot().instances, bannerInsetOf(sessions.lens.host.getSnapshot()));
    const listening = new AbortController();
    view.addEventListener("scroll", follow, { capture: true, passive: true, signal: listening.signal });
    view.addEventListener("resize", follow, { signal: listening.signal });
    return () => listening.abort();
  }, [id, container, model, sessions]);

  if (instance === undefined) return null;
  const group = questions.groups.find((one) => one.instances.includes(instance));
  // While a sandbox is on, the guard was decided by it: its decision is looked for in the lane and not in the page's timeline.
  const view = popoverViewOf(instance, sandbox === undefined ? timeline : laneTimelineOf(laneEntries), group?.label);
  const treatment = treatmentOf(view.tag);
  const sandboxView = popoverSandboxOf(instance, sandbox);
  const intoLane = DecisionLink.$is("Linked")(view.link) && laneEntryOf(laneEntries, view.link.entryKey) !== undefined;
  const hold = (command: ReturnType<typeof sessions.sandbox.hold>): void => {
    focusOwed.current = true;
    Effect.runFork(
      Effect.tap(command, (result) =>
        Effect.sync(() => {
          if (result._tag === "Refused") focusOwed.current = false;
        }),
      ),
    );
  };

  const close = (): void => {
    sessions.lens.closePopover();
    focusLensToggle(root);
  };
  // Leaving the lens and showing the dock, whichever tab the action names, and then the tabpanel gets focus.
  const show = (reveal: () => void): void => {
    sessions.lens.closePopover();
    openDock(input);
    reveal();
    sessions.panelFocus.request();
  };

  return (
    <>
      <div className="qd-popover-title">
        <span className={`qd-tag qd-verdict qd-verdict--${treatment.tone}`}>{treatment.label}</span>
        {popoverTitleText(view)}
      </div>
      {sandboxView === undefined ? null : (
        <div className="qd-muted qd-popover-note qd-wrap" data-testid="qadi-popover-sandbox">
          <span className="qd-tag qd-tag--muted">{sandboxView.tag}</span> {sandboxView.note}
        </div>
      )}
      {sandboxView?.control?._tag === "Held" && (
        <div className="qd-muted qd-popover-note" data-testid="qadi-popover-held">
          {sandboxView.control.line}
        </div>
      )}
      <div>{view.state}</div>
      <div className="qd-muted qd-wrap" data-testid="qadi-popover-policy">
        {view.policy}
      </div>
      <Explanation view={view} />
      {view.closest === undefined ? null : (
        <div className="qd-popover-closest qd-wrap" data-testid="qadi-popover-closest">
          {view.closest}
        </div>
      )}
      {DecisionLink.$match(view.link, {
        Linked: ({ evaluationId, entryKey }) => (
          <button
            className="qd-button qd-wrap"
            type="button"
            title={evaluationId}
            data-testid="qadi-popover-decision"
            onClick={() => {
              openDock(input);
              model.dock.select(entryKey);
              model.dock.setTab("log");
              // The lane's rows are the lane source's, so a decision linked into the lane is shown where it is listed.
              if (intoLane) input.lane.show("lane");
            }}
          >
            {decisionButtonText(evaluationId)}
          </button>
        ),
        Unlinked: ({ reason }) => (
          <div className="qd-muted qd-wrap" data-testid="qadi-popover-no-decision">
            {noDecisionText(reason)}
          </div>
        ),
      })}
      <div className="qd-popover-actions">
        {DecisionLink.$match(view.link, {
          Linked: ({ evaluationId, entryKey: key }) => (
            <>
              <button className="qd-button qd-button--primary" type="button" onClick={() => show(() => model.dock.select(key))}>
                {popoverActionText(view.link)}
              </button>
              {/* Pins the linked decision and leaves the popover open, with focus where it was pressed. Absent for a lane entry. */}
              {intoLane ? null : (
                <button
                  className="qd-button"
                  type="button"
                  data-testid="qadi-popover-pin"
                  onClick={() => {
                    const linked = model.timeline.getSnapshot().entries.find((one) => entryKey(one) === key);
                    const said = linked === undefined ? undefined : pinAnnouncement(model.pins.pinGate(linked, evaluationId));
                    if (said !== undefined) announce(said);
                  }}
                >
                  {dockText.pins.pinQuestion}
                </button>
              )}
            </>
          ),
          Unlinked: () => (
            <button className="qd-button qd-button--primary" type="button" onClick={() => show(() => model.dock.setTab("questions"))}>
              {popoverActionText(view.link)}
            </button>
          ),
        })}
        {sandboxView?.control === undefined
          ? null
          : HoldControl.$match(sandboxView.control, {
              NotHeld: ({ key, pending, rechecking }) => (
                <>
                  <button className="qd-button" type="button" data-testid="qadi-popover-hold-pending" ref={holdButton} onClick={() => hold(sessions.sandbox.hold(key, pending.hold))}>
                    {pending.label}
                  </button>
                  <button className="qd-button" type="button" data-testid="qadi-popover-hold-rechecking" onClick={() => hold(sessions.sandbox.hold(key, rechecking.hold))}>
                    {rechecking.label}
                  </button>
                </>
              ),
              Held: ({ key, release }) => (
                <button className="qd-button" type="button" data-testid="qadi-popover-release" ref={holdButton} onClick={() => hold(sessions.sandbox.release(key))}>
                  {release}
                </button>
              ),
            })}
        <button className="qd-button" type="button" aria-label={dockText.panels.popover.closeName} onClick={close}>
          {dockText.panels.popover.close}
        </button>
      </div>
    </>
  );
}

/**
 * Draws the popover into the overlay's container for as long as the scope stays open.
 *
 * Follows two stores of the lens driver: the container (present while the overlay is) and the picked guard's
 * id. A root exists while both are present, is recreated when the container changes, and is unmounted when
 * either goes. The dialog's attributes and its Escape listener are set with it and removed with it.
 */
export const mountPopover = Effect.fn("qadi.devtoolsUi.mountPopover")(function* (input: PopoverInput) {
  const { sessions, model } = input;
  let shown: { readonly container: HTMLElement; readonly react: Root; readonly stop: () => void } | undefined;

  const hide = (): void => {
    const current = shown;
    if (current === undefined) return;
    shown = undefined;
    current.stop();
    current.react.unmount();
    for (const name of ["role", "aria-label", "tabindex"]) current.container.removeAttribute(name);
  };

  const createShown = (container: HTMLElement): NonNullable<typeof shown> => {
    // Escape inside the dialog closes it and gives focus back; the driver's own listener finds nothing left to close.
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      sessions.lens.closePopover();
      focusLensToggle(input.root);
    };
    container.addEventListener("keydown", onKey);
    return { container, react: createRoot(container), stop: () => container.removeEventListener("keydown", onKey) };
  };

  const sync = (): void => {
    const container = sessions.lens.overlay.getSnapshot();
    const id = sessions.lens.popover.getSnapshot();
    if (shown !== undefined && shown.container !== container) hide();
    if (container === undefined || id === undefined) {
      hide();
      return;
    }
    const kind = model.questions.getSnapshot().instances.find((one) => one.id === id)?.kind;
    container.setAttribute("role", "dialog");
    container.setAttribute("aria-label", popoverDialogName(kind));
    container.setAttribute("tabindex", "-1");
    const current = shown ?? createShown(container);
    shown = current;
    current.react.render(<GatePopover key={id} id={id} container={container} input={input} />);
  };

  yield* Effect.acquireRelease(
    Effect.sync(() => {
      const releases = [sessions.lens.overlay.subscribe(sync), sessions.lens.popover.subscribe(sync)];
      sync();
      return releases;
    }),
    (releases) =>
      Effect.sync(() => {
        for (const release of releases) release();
        hide();
      }),
  );
});
