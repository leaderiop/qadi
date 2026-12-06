/**
 * Code that runs inside the page. `installHelpers` is serialised by Playwright, so it holds no import and
 * closes over nothing outside itself; it leaves `window.__h` for the later `page.evaluate` calls.
 *
 * The island's host is the one `div` under `#app`; its open shadow root is the dock's. On the `defineElement`
 * route a `qadi-dock` element in that root has a shadow root of its own, so every read here descends through
 * nested open roots.
 */
import type { SpikeHandle } from "../effect-ui/boot.ts";

export interface Described {
  readonly tag: string;
  readonly role: string | null;
  readonly focus: string | null;
  readonly label: string | null;
  readonly text: string;
  readonly index: number | null;
  readonly selected: string | null;
  readonly outlineWidth: number;
  readonly outlineStyle: string;
}

export interface Captured {
  readonly counts: Record<string, number>;
  readonly roles: ReadonlyArray<string>;
  readonly texts: string;
  readonly focus: Omit<Described, "outlineWidth" | "outlineStyle"> | null;
  readonly live: ReadonlyArray<string>;
  readonly html: string;
}

export interface Helpers {
  readonly active: () => Described | null;
  readonly capture: () => Captured;
  readonly rowCount: () => number;
  readonly scroller: () => Element | null;
}

/** C1's page-side state, filled by the sampler `startSampler` installs. */
export interface Sampler {
  frames: Array<number>;
  rows: Array<number>;
  focused: Array<number>;
  longTasks: Array<number>;
  presses: Array<number>;
  armedAt: number;
  running: boolean;
  pending: { readonly t0: number; readonly from: number } | undefined;
}

declare global {
  interface Window {
    __h: Helpers;
    __c1: Sampler;
    __spike: SpikeHandle;
  }
}

export const installHelpers = (): void => {
  const hostRoot = (): ShadowRoot | undefined => document.querySelector("#app > div")?.shadowRoot ?? undefined;

  const roots = (): Array<ShadowRoot> => {
    const found: Array<ShadowRoot> = [];
    const visit = (root: ShadowRoot): void => {
      found.push(root);
      for (const el of root.querySelectorAll("*")) if (el.shadowRoot !== null) visit(el.shadowRoot);
    };
    const first = hostRoot();
    if (first !== undefined) visit(first);
    return found;
  };

  const deepActive = (): Element | null => {
    let el = hostRoot()?.activeElement ?? null;
    while (el !== null && el.shadowRoot !== null && el.shadowRoot.activeElement !== null) el = el.shadowRoot.activeElement;
    return el;
  };

  const squash = (text: string | null): string => (text ?? "").replace(/\s+/g, " ").trim();

  const describe = (el: Element): Described => {
    const style = getComputedStyle(el);
    const index = el.getAttribute("data-index");
    return {
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute("role"),
      focus: el.getAttribute("data-focus"),
      label: el.getAttribute("aria-label"),
      text: squash(el.textContent).slice(0, 60),
      index: index === null ? null : Number(index),
      selected: el.getAttribute("aria-selected"),
      outlineWidth: Number.parseFloat(style.outlineWidth),
      outlineStyle: style.outlineStyle,
    };
  };

  window.__h = {
    active: () => {
      const el = deepActive();
      return el === null ? null : describe(el);
    },
    rowCount: () => {
      let n = 0;
      for (const root of roots()) n += root.querySelectorAll('[role="row"][data-index]').length;
      return n;
    },
    scroller: () => {
      for (const root of roots()) {
        const viewport = root.querySelector(".qd-viewport");
        if (viewport !== null) return viewport;
      }
      return null;
    },
    capture: () => {
      const counts: Record<string, number> = {};
      const roles: Array<string> = [];
      const texts: Array<string> = [];
      const live: Array<string> = [];
      const html: Array<string> = [];
      for (const root of roots()) {
        for (const el of root.querySelectorAll("*")) {
          const tag = el.tagName.toLowerCase();
          counts[tag] = (counts[tag] ?? 0) + 1;
          const role = el.getAttribute("role");
          if (role !== null || tag === "button") {
            roles.push(
              [
                tag,
                role,
                el.getAttribute("aria-label") ?? squash(el.textContent).slice(0, 40),
                el.getAttribute("aria-selected"),
                el.getAttribute("aria-pressed"),
                el.getAttribute("aria-expanded"),
              ].join("|"),
            );
          }
          if (el.getAttribute("aria-live") !== null || role === "alert") live.push(`${role ?? "live"}: ${squash(el.textContent)}`);
        }
        for (const child of root.children) {
          texts.push(squash(child.textContent));
          html.push(child.outerHTML);
        }
      }
      const el = deepActive();
      const d = el === null ? null : describe(el);
      return {
        counts,
        roles,
        texts: texts.join("\n"),
        focus: d === null ? null : { tag: d.tag, role: d.role, focus: d.focus, label: d.label, text: d.text, index: d.index, selected: d.selected },
        live,
        html: html.join("\n"),
      };
    },
  };
};

/**
 * C1's sampler: one `requestAnimationFrame` loop that records the frame duration, the row elements in the
 * root and the focused row's index at every frame, a `longtask` observer, and the time from each ArrowDown's
 * `keydown` to the end of the first frame whose focused row differs from the one the key left (the end of
 * the frame is a `MessageChannel` task posted from the frame's callback, which the browser runs after it
 * has produced the frame).
 */
export const startSampler = (): void => {
  const state: Window["__c1"] = { frames: [], rows: [], focused: [], longTasks: [], presses: [], armedAt: -1, running: true, pending: undefined };
  window.__c1 = state;
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) state.longTasks.push(entry.duration);
  });
  observer.observe({ type: "longtask" });
  const focusedIndex = (): number => {
    const a = window.__h.active();
    return a !== null && a.role === "row" && a.index !== null ? a.index : -1;
  };
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowDown" && state.running) state.pending = { t0: event.timeStamp, from: focusedIndex() };
    },
    true,
  );
  const channel = new MessageChannel();
  const settled: Array<number> = [];
  channel.port1.onmessage = () => {
    const t0 = settled.shift();
    if (t0 !== undefined) state.presses.push(performance.now() - t0);
  };
  let last = performance.now();
  const tick = (now: number): void => {
    if (!state.running) {
      observer.disconnect();
      return;
    }
    state.frames.push(now - last);
    last = now;
    state.rows.push(window.__h.rowCount());
    const index = focusedIndex();
    state.focused.push(index);
    const pending = state.pending;
    if (pending !== undefined && index >= 0 && index !== pending.from) {
      state.pending = undefined;
      settled.push(pending.t0);
      channel.port2.postMessage(0);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
