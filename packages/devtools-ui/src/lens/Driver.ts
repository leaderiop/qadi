/**
 * The lens driver: the model's lens session, the overlay it opens and the document listeners
 * picking needs, in the caller's scope (DVISL-07).
 *
 * The rules are the session's (`LensSession`, ADR-QD-193), so this holds none of its own: it reads
 * the session and the guard list, draws what they say and forwards what the document does. The
 * overlay exists exactly while something is drawn over the page, which is while the reader is
 * picking, while a row names guards to outline, and while a pick's popover is open; it is created
 * when that begins and removed when it ends or the scope closes. Its listeners are added with it
 * and removed with it, so nothing is left on `document` or `window` after either.
 *
 * Picking stops on the pick, on `Escape`, and on unmount: three exits, because a debugging mode
 * that can be entered and not left makes the page unusable until it is reloaded.
 *
 * The session keeps a pick for as long as the reader has not picked again, because the pick is
 * the guard whose row the panel shows. The popover is a presentation of that pick and so closes
 * on its own: `Escape` closes it first, and the session's pick stays. While it is open a click on
 * another guard picks that one (the driver starts picking and chooses in one step), so the popover
 * moves and is never doubled.
 */
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Queue from "effect/Queue";
import * as Scope from "effect/Scope";
import type { GateInstance } from "@qadi/core";
import { isPicking, makeExternalStore, pickedOf, redecidedGates } from "@qadi/devtools";
import type { LensSession, LensSnapshot, QuestionsSnapshot, ReadableStore } from "@qadi/devtools";
import type { ThemeChoice } from "../Options.ts";
import { expire, startFlashes } from "./Flash.ts";
import type { FlashState } from "./Flash.ts";
import { boxesOf, gateIdAt, gateIdOfClick } from "./Geometry.ts";
import { acquireOverlay } from "./Overlay.ts";
import type { DrawnBox, Overlay } from "./Overlay.ts";

/** What the driver reads of the dock model: the lens session and the questions store, so a test moves each itself. */
export interface LensModel {
  readonly lens: LensSession;
  readonly questions: ReadableStore<QuestionsSnapshot>;
}

/** What `makeLensDriver` is handed by the mount. */
export interface LensDriverInput {
  readonly model: LensModel;
  /** The dock's own root, which a pointer over the dock must not resolve through. */
  readonly dockRoot: ShadowRoot;
  readonly theme: ReadableStore<ThemeChoice>;
  readonly nonce?: string | undefined;
}

/** What the renderer is handed as `sessions.lens`. */
export interface LensSessions {
  /** Starts picking, or stops it: the session's own toggle. */
  readonly toggle: () => void;
  /** The session's snapshot, unchanged. */
  readonly snapshot: ReadableStore<LensSnapshot>;
  /** The overlay's popover container while the overlay exists, and `undefined` while it does not. */
  readonly overlay: ReadableStore<HTMLElement | undefined>;
  /** The overlay's host element on `body` while the overlay exists: what the sandbox banner writes its block size on. */
  readonly host: ReadableStore<HTMLElement | undefined>;
  /** The id of the gate whose popover is open, or `undefined`. */
  readonly popover: ReadableStore<string | undefined>;
  /** Closes the popover and keeps the session's pick. */
  readonly closePopover: () => void;
  /** The ids of the gates re-decided within the last 600 ms; the renderer announces none of them. */
  readonly flashing: ReadableStore<ReadonlySet<string>>;
}

/** The overlay and the scope that owns it and its listeners. */
interface Live {
  readonly scope: Scope.Closeable;
  readonly overlay: Overlay;
}

/** Adds a listener on `document` for as long as the scope stays open. */
const onDocument = <K extends keyof DocumentEventMap>(
  document: Document,
  type: K,
  handler: (event: DocumentEventMap[K]) => void,
  options?: boolean | AddEventListenerOptions,
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => document.addEventListener(type, handler, options)),
    () => Effect.sync(() => document.removeEventListener(type, handler, options)),
  );

/** Adds a listener on the document's window, when it has one, for as long as the scope stays open. */
const onWindow = <K extends keyof WindowEventMap>(
  document: Document,
  type: K,
  handler: (event: WindowEventMap[K]) => void,
  options?: boolean | AddEventListenerOptions,
): Effect.Effect<void, never, Scope.Scope> => {
  const view = document.defaultView;
  return view === null
    ? Effect.void
    : Effect.acquireRelease(
        Effect.sync(() => view.addEventListener(type, handler, options)),
        () => Effect.sync(() => view.removeEventListener(type, handler, options)),
      );
};

/**
 * Builds the lens driver in the caller's scope.
 *
 * Returns at once with the overlay absent; the first time something is drawn it is created, and
 * closing the caller's scope removes it with its listeners.
 */
export const makeLensDriver = Effect.fn("qadi.devtoolsUi.makeLensDriver")(function* (input: LensDriverInput) {
  const { model, dockRoot, theme } = input;
  const { lens, questions } = model;
  const document = dockRoot.ownerDocument;

  const clock = yield* Clock.clockWith(Effect.succeed);
  const popover = makeExternalStore<string | undefined>(undefined);
  const container = makeExternalStore<HTMLElement | undefined>(undefined);
  const overlayHost = makeExternalStore<HTMLElement | undefined>(undefined);
  const flashing = makeExternalStore<ReadonlySet<string>>(new Set());
  // The decision ids each gate key held, so a re-decision is a change from them; the gates present now are
  // the baseline, because a first decision does not flash.
  let remembered: ReadonlyMap<string, ReadonlySet<string>> = redecidedGates(new Map(), questions.getSnapshot().instances).last;
  let flashes: FlashState = new Map();
  // One slot: a token already waiting says the same thing as a second one.
  const wake = yield* Queue.sliding<void>(1);
  let live: Live | undefined;
  let previous: LensSnapshot = lens.getSnapshot();

  const skip = (): ReadonlyArray<ShadowRoot> => (live === undefined ? [dockRoot] : [dockRoot, live.overlay.root]);

  const draw = (): void => {
    if (live === undefined) return;
    const snapshot = lens.getSnapshot();
    const picking = isPicking(snapshot);
    const hovered = new Set(snapshot.highlighted);
    const pickedId = popover.getSnapshot();
    const wanted = questions
      .getSnapshot()
      .instances.filter((instance) => picking || hovered.has(instance.id) || instance.id === pickedId);
    const byId = new Map<string, GateInstance>(wanted.map((instance) => [instance.id, instance]));
    const drawn: Array<DrawnBox> = [];
    for (const box of boxesOf(wanted)) {
      const instance = byId.get(box.id);
      if (instance === undefined) continue;
      drawn.push({
        box,
        state: instance.state,
        hovered: hovered.has(box.id),
        picked: box.id === pickedId,
        flashing: flashes.has(box.id),
      });
    }
    // Shown before the boxes are drawn, so the overlay places it against them.
    live.overlay.legend.hidden = !picking;
    live.overlay.draw(drawn);
  };

  const onMove = (event: PointerEvent): void => {
    if (!isPicking(lens.getSnapshot())) return;
    // `undefined` where the pointer is over nothing guarded, including over the dock itself.
    lens.hover(gateIdAt(document, event.clientX, event.clientY, questions.getSnapshot().instances, skip()));
  };

  const onClick = (event: MouseEvent): void => {
    // A popover open means the lens is still on: the session is idle with its pick, and a click on
    // another guard picks again, which moves the one popover instead of opening a second.
    const reanchoring = !isPicking(lens.getSnapshot()) && popover.getSnapshot() !== undefined;
    if (!reanchoring && !isPicking(lens.getSnapshot())) return;
    // Swallowed, so picking a guarded button does not also press it. Only when a guard was
    // actually found, otherwise the dock's own controls would stop working while picking.
    const id = gateIdOfClick(document, event, questions.getSnapshot().instances, skip());
    if (reanchoring) {
      // A click on no guard is the page's own, and the popover stays as it was.
      if (id === undefined) return;
      lens.toggle();
    }
    // `choose` notifies only when the pick moved, so a throw means it did: the click stays
    // swallowed, and the subscriber's failure is not caught here.
    let consumed = true;
    try {
      consumed = lens.choose(id);
    } finally {
      if (consumed) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  const closePopover = (): void => {
    popover.set(undefined);
    reconcile();
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    // The popover closes first; a second Escape finds nothing open and leaves picking if it is on.
    if (popover.getSnapshot() !== undefined) closePopover();
    else if (isPicking(lens.getSnapshot())) lens.cancel();
  };

  const open = (): void => {
    const scope = Scope.makeUnsafe();
    const overlay = (() => {
      try {
        return Effect.runSync(
          Effect.gen(function* () {
            const made = yield* acquireOverlay({ document, theme, nonce: input.nonce, dock: () => dockRoot.querySelector(".qd-dock") });
            yield* onDocument(document, "pointermove", onMove);
            // Capture, so the click is intercepted before the page's target and bubble handlers see it.
            yield* onDocument(document, "click", onClick, true);
            yield* onDocument(document, "keydown", onKey);
            // Capture on `scroll`, so a scroller inside the page moves the boxes too.
            yield* onWindow(document, "scroll", draw, { capture: true, passive: true });
            yield* onWindow(document, "resize", draw);
            return made;
          }).pipe(Scope.provide(scope)),
        );
      } catch (error) {
        // What a part-way open acquired (the host on the page, the listeners it added) goes with it.
        Effect.runSync(Scope.close(scope, Exit.void));
        throw error;
      }
    })();
    live = { scope, overlay };
    overlayHost.set(overlay.host);
    container.set(overlay.popover);
  };

  const close = (): void => {
    const current = live;
    if (current === undefined) return;
    live = undefined;
    container.set(undefined);
    overlayHost.set(undefined);
    Effect.runSync(Scope.close(current.scope, Exit.void));
  };

  /** Opens or closes the overlay as the session says, then draws what it should hold. */
  function reconcile(): void {
    const snapshot = lens.getSnapshot();
    const wanted = isPicking(snapshot) || snapshot.highlighted.length > 0 || popover.getSnapshot() !== undefined;
    if (wanted && live === undefined) open();
    else if (!wanted && live !== undefined) close();
    draw();
  }

  const onLens = (): void => {
    const next = lens.getSnapshot();
    const picked = pickedOf(next);
    // A pick is made only from picking; any other change keeps the popover as the reader left it.
    if (picked === undefined) popover.set(undefined);
    else if (isPicking(previous)) popover.set(picked);
    previous = next;
    reconcile();
  };

  const onQuestions = (): void => {
    const seen = redecidedGates(remembered, questions.getSnapshot().instances);
    remembered = seen.last;
    if (seen.flashed.size > 0) {
      flashes = startFlashes(flashes, seen.flashed, clock.currentTimeMillisUnsafe());
      flashing.set(new Set(flashes.keys()));
      Queue.offerUnsafe(wake, undefined);
    }
    reconcile();
  };

  const releases = [lens.subscribe(onLens), questions.subscribe(onQuestions)];
  yield* Effect.addFinalizer(() =>
    Effect.sync(() => {
      for (const release of releases) release();
      close();
    }),
  );
  onLens();

  // One fiber for every flash: asleep until the earliest ends, parked while none runs. A flash that
  // is restarted only moves its own end later, so waking early to find nothing due is harmless.
  yield* Effect.forkScoped(
    Effect.forever(
      Effect.gen(function* () {
        if (flashes.size === 0) {
          yield* Queue.take(wake);
          return;
        }
        const now = clock.currentTimeMillisUnsafe();
        yield* Effect.sleep(Math.max(0, Math.min(...flashes.values()) - now));
        const remaining = expire(flashes, clock.currentTimeMillisUnsafe());
        if (remaining === flashes) return;
        flashes = remaining;
        flashing.set(new Set(flashes.keys()));
        reconcile();
      }),
    ),
  );

  const sessions: LensSessions = {
    toggle: lens.toggle,
    snapshot: lens,
    overlay: { subscribe: container.subscribe, getSnapshot: container.getSnapshot },
    host: { subscribe: overlayHost.subscribe, getSnapshot: overlayHost.getSnapshot },
    popover: { subscribe: popover.subscribe, getSnapshot: popover.getSnapshot },
    closePopover,
    flashing: { subscribe: flashing.subscribe, getSnapshot: flashing.getSnapshot },
  };
  return sessions;
});
