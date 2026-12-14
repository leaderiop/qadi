/**
 * The judge every keyboard journey of the Effect UI newsroom runs under: one `step` after every key, one `finish` at the end
 * (DVVER-01).
 *
 * A copy of the plain page's `e2e/support/Journey.ts`, because the examples share no package. The dock's host differs (the
 * island `devtoolsMount` draws into the app's `[data-testid="devtools-host"]`, or `devtools-apart-host` in development), the
 * policy and console watch the plain page keeps in its `dock.ts` lives here, and `finish` can be told which devtools routes the
 * server deliberately does not mount.
 *
 * `startJourney` installs, before the page loads, that watch and a pointer guard that counts every trusted `pointerdown`,
 * `mousedown` and `touchstart`. A key press makes none of them, so a journey that needed a pointer fails at `finish`. The guard
 * reports through a binding, so a count survives a navigation.
 *
 * `step(where)` reads the focused element through a root, never through `document.activeElement` (which is the island's
 * host while focus is inside it), and asserts what the 128 UI-SPEC's "What every journey step asserts" states:
 * - focus is on an element of that root, and not on nothing or on the host;
 * - in an island root, the element wears a solid outline at least 2 px wide in the root's computed `--qd-accent`;
 * - its border box lies wholly inside the client box of every scrolling ancestor and of the viewport (Reflow R2);
 * - its ring box lies inside every scrolling ancestor's client box (Reflow R3).
 *
 * `scanned(where)` runs the one axe scan of `support/Axe.ts` over every root the island draws in the state the journey has
 * reached, in both colour schemes.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { scanBoth } from "./Axe.ts";

/**
 * The selector of the dock's host: the island's one element inside the element the app renders for it, inside the app in
 * production (`devtools-host`) and in a root of its own beside the app in development (`devtools-apart-host`).
 */
export const DOCK_HOST = ':is([data-testid="devtools-host"], [data-testid="devtools-apart-host"]) > *';

/** One console error: its text, and the resource it names when the browser logged a failed load. */
interface ConsoleError {
  readonly text: string;
  readonly url: string;
}

/** What {@link watchPolicy} reports: the policy violations the page raised, and the console errors it logged. */
interface PolicyWatch {
  readonly violations: () => Promise<ReadonlyArray<string>>;
  readonly errors: ReadonlyArray<ConsoleError>;
}

/**
 * Records every policy violation the page reports (`<directive> <blocked uri> <source file>`) and every console error, from
 * before the page's scripts run, so a clean read is a read of a page that was watched (the plain page's `dock.ts`, copied).
 */
const watchPolicy = async (page: Page): Promise<PolicyWatch> => {
  const errors: Array<ConsoleError> = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push({ text: message.text(), url: message.location().url });
  });
  await page.addInitScript(() => {
    const seen: Array<string> = [];
    Reflect.set(window, "__violations", seen);
    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI} ${event.sourceFile}`);
    });
  });
  return {
    violations: () =>
      page.evaluate(() => {
        const seen: unknown = Reflect.get(window, "__violations");
        return Array.isArray(seen) ? seen.map(String) : [];
      }),
    errors,
  };
};

/**
 * Where a step reads focus: the dock's root (the default), the lens overlay's root, the sandbox banner's root, or the host
 * page itself (a step whose contract says focus has left the island).
 */
export type JourneyRoot = "dock" | "lens" | "banner" | "host";

export interface StepOptions {
  readonly root?: JourneyRoot;
}

/**
 * One "wholly in view" failure a journey excuses because the island fails it today: every line of `outside` that starts with
 * `line` (for example `the ring box against div.qd-dock-body`) is not asserted, and `ledger` names the open row of
 * `128-ui-ledger.md` that records it, which the fix wave closes by removing the excuse. Every other check of the step stands.
 */
export interface Excuse {
  readonly line: string;
  readonly ledger: string;
}

export interface Journey {
  /** Asserts the focused element of `options.root` (the dock's by default) is there, ringed and wholly in view. */
  readonly step: (where: string, options?: StepOptions) => Promise<void>;
  /**
   * Scans every root the island draws in the state the journey has reached, in the light and the dark scheme, with the one
   * axe scan (`support/Axe.ts`); `where` names the state in a failure (DVVER-02, INV-QD-517).
   */
  readonly scanned: (where: string) => Promise<void>;
  /** Excuses one failure from every later step, recorded on the test's annotations each time it is used. */
  readonly excuse: (excuse: Excuse) => void;
  /**
   * Asserts the page raised no policy violation, logged no console error and took no trusted pointer event. `unmounted` names the
   * paths of devtools routes the server deliberately does not mount (a production deployment's `allowInProduction`): the dock
   * probes each once to learn its grant is absent, and the browser logs the 404 it is answered with as a failed load. Exactly that
   * line, for exactly those paths, is not an error of the journey; anything else is.
   */
  readonly finish: (options?: { readonly unmounted?: ReadonlyArray<string> }) => Promise<void>;
}

/** The selector of each island root's host element. */
const HOSTS: Readonly<Record<Exclude<JourneyRoot, "host">, string>> = {
  dock: DOCK_HOST,
  lens: ".qd-lens-host",
  banner: ".qd-banner-host",
};

/** What the page reports about the focused element: what it is, its ring, and every box it does not fit. */
interface Reading {
  readonly found: string | undefined;
  readonly who: string;
  readonly ring:
    | { readonly style: string; readonly width: string; readonly color: string; readonly accent: string; readonly expected: string }
    | undefined;
  readonly outside: ReadonlyArray<string>;
}

/** The binding the pointer guard reports through. */
const POINTER_BINDING = "__qadiJourneyPointer";

/** Where a journey finds the dock when the page is not the newsroom's own. */
export interface JourneyOptions {
  /**
   * The dock's host selector (the island's host element), in place of {@link DOCK_HOST}: the page `qadi devtools` serves mounts
   * the dock on its `body`. Every `step` in the dock's root and every `scanned` reads it.
   */
  readonly dockHost?: string;
}

/** Installs the judge on `page`; call it before the page's first `goto`. */
export const startJourney = async (page: Page, options?: JourneyOptions): Promise<Journey> => {
  const dockHost = options?.dockHost;
  const hosts: Readonly<Record<Exclude<JourneyRoot, "host">, string>> = dockHost === undefined ? HOSTS : { ...HOSTS, dock: dockHost };
  const policy = await watchPolicy(page);
  const pointers: Array<string> = [];
  await page.exposeFunction(POINTER_BINDING, (type: unknown) => {
    pointers.push(String(type));
  });
  await page.addInitScript((binding) => {
    const report: unknown = Reflect.get(window, binding);
    for (const type of ["pointerdown", "mousedown", "touchstart"]) {
      window.addEventListener(
        type,
        (event) => {
          if (event.isTrusted && typeof report === "function") Reflect.apply(report, window, [type]);
        },
        { capture: true },
      );
    }
  }, POINTER_BINDING);

  const read = (root: JourneyRoot): Promise<Reading> =>
    page.evaluate(
      ({ root, selector, islands }) => {
        // The focused element of the named root, and the root a ring probe is appended to.
        let active: Element | null = null;
        let probeRoot: ShadowRoot | undefined;
        if (selector === undefined) {
          active = document.activeElement;
          while (active?.shadowRoot?.activeElement !== null && active?.shadowRoot?.activeElement !== undefined) {
            active = active.shadowRoot.activeElement;
          }
          if (active === null || active === document.body || active === document.documentElement) {
            return { found: `focus is on ${active === null ? "nothing" : active.tagName.toLowerCase()}, not a host element`, who: "", ring: undefined, outside: [] };
          }
          for (const island of document.querySelectorAll(islands)) {
            if (island === active || island.contains(active)) {
              return { found: "focus is on an island's host, not on the host page", who: "", ring: undefined, outside: [] };
            }
          }
        } else {
          const host = document.querySelector(selector);
          if (host === null) return { found: `no ${root} root on the page`, who: "", ring: undefined, outside: [] };
          if (host.shadowRoot === null) return { found: `the ${root} host has no open root`, who: "", ring: undefined, outside: [] };
          active = host.shadowRoot.activeElement;
          if (active === null) {
            const outer = document.activeElement;
            return {
              found: `focus is not in the ${root} root (the document's focus is on ${outer === null ? "nothing" : outer.tagName.toLowerCase()})`,
              who: "",
              ring: undefined,
              outside: [],
            };
          }
          probeRoot = host.shadowRoot;
        }

        const style = getComputedStyle(active);
        const who = `${active.tagName.toLowerCase()}${active.getAttribute("role") === null ? "" : `[role=${active.getAttribute("role") ?? ""}]`} "${(active.getAttribute("aria-label") ?? active.textContent ?? "").trim().slice(0, 40)}"`;

        let ring: Reading["ring"];
        if (probeRoot !== undefined) {
          // Under forced colours the ring is the system `Highlight`, and the probe opts out of forcing so it reads that keyword's
          // colour as written; otherwise it reads the root's `--qd-accent`.
          const forced = matchMedia("(forced-colors: active)").matches;
          const probe = document.createElement("span");
          probe.style.setProperty("color", forced ? "Highlight" : "var(--qd-accent)");
          probe.style.setProperty("forced-color-adjust", "none");
          probeRoot.append(probe);
          const accent = getComputedStyle(probe).color;
          probe.remove();
          ring = { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, accent, expected: forced ? "Highlight" : "--qd-accent" };
        }

        const box = active.getBoundingClientRect();
        const reach = style.outlineStyle === "none" ? 0 : Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
        const ringBox = { left: box.left - reach, top: box.top - reach, right: box.right + reach, bottom: box.bottom + reach };
        const outside: Array<string> = [];
        const slack = 0.5;
        const check = (
          what: string,
          inner: { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number },
          outer: { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number },
          axes: { readonly x: boolean; readonly y: boolean },
        ): void => {
          const past =
            (axes.x && (inner.left < outer.left - slack || inner.right > outer.right + slack)) ||
            (axes.y && (inner.top < outer.top - slack || inner.bottom > outer.bottom + slack));
          if (past) {
            const at = (r: typeof inner): string => `[${r.left.toFixed(1)},${r.top.toFixed(1)} ${r.right.toFixed(1)},${r.bottom.toFixed(1)}]`;
            outside.push(`${what}: ${at(inner)} not inside ${at(outer)}`);
          }
        };

        const viewport = { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight };
        check("the border box against the viewport", box, viewport, { x: true, y: true });

        // Every ancestor that clips, crossing each shadow root to its host, up to (not including) the document's element.
        let node: Element = active;
        for (;;) {
          const parentNode: Node | null = node.parentNode;
          const parent: Element | null =
            parentNode instanceof ShadowRoot ? parentNode.host : parentNode instanceof Element ? parentNode : null;
          if (parent === null || parent === document.documentElement || parent === document.body) break;
          node = parent;
          const own = getComputedStyle(parent);
          // The computed value already turns `visible` into `auto` beside a scrolling axis, so each axis reads its own.
          const x = own.overflowX !== "visible";
          const y = own.overflowY !== "visible";
          if (!x && !y) continue;
          const rect = parent.getBoundingClientRect();
          const left = rect.left + parent.clientLeft;
          const top = rect.top + parent.clientTop;
          const client = { left, top, right: left + parent.clientWidth, bottom: top + parent.clientHeight };
          const name = `${parent.tagName.toLowerCase()}.${parent.getAttribute("class") ?? ""}`;
          check(`the border box against ${name}`, box, client, { x, y });
          check(`the ring box against ${name}`, ringBox, client, { x, y });
        }
        return { found: undefined, who, ring, outside };
      },
      { root, selector: root === "host" ? undefined : hosts[root], islands: Object.values(hosts).join(", ") },
    );

  const excuses: Array<Excuse> = [];
  const excuse = (next: Excuse): void => {
    excuses.push(next);
  };

  const step = async (where: string, options?: StepOptions): Promise<void> => {
    const root = options?.root ?? "dock";
    const reading = await read(root);
    expect(reading.found, `${where}: focus is on an element of the ${root} root`).toBeUndefined();
    if (reading.ring !== undefined) {
      expect(reading.ring.style, `${where}: ${reading.who} outline-style`).toBe("solid");
      expect(parseFloat(reading.ring.width), `${where}: ${reading.who} outline-width is at least 2 px`).toBeGreaterThanOrEqual(2);
      expect(reading.ring.color, `${where}: ${reading.who} outline-color is the computed ${reading.ring.expected}`).toBe(reading.ring.accent);
    }
    const outside = reading.outside.filter((line) => {
      const excused = excuses.find((candidate) => line.startsWith(candidate.line));
      if (excused !== undefined) test.info().annotations.push({ type: `excused (${excused.ledger})`, description: `${where}: ${line}` });
      return excused === undefined;
    });
    expect(outside, `${where}: ${reading.who} is wholly in view and its ring is never cut`).toEqual([]);
  };

  const finish = async (options?: { readonly unmounted?: ReadonlyArray<string> }): Promise<void> => {
    expect(await policy.violations(), "the journey raised no policy violation").toEqual([]);
    const unmounted = options?.unmounted ?? [];
    const errors = policy.errors.filter(
      (error) =>
        !(
          error.text === "Failed to load resource: the server responded with a status of 404 (Not Found)" &&
          error.url !== "" &&
          unmounted.includes(new URL(error.url).pathname)
        ),
    );
    expect(errors.map((error) => `${error.text} (${error.url})`), "the journey logged no console error").toEqual([]);
    expect(pointers, "the journey took no trusted pointer event").toEqual([]);
  };

  const scanned = (where: string): Promise<void> => scanBoth(page, where, dockHost === undefined ? undefined : { dockHost });

  return { step, scanned, excuse, finish };
};
