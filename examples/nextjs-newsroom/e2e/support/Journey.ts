/**
 * The judge a keyboard journey of the Next newsroom runs under: one `step` after every key, one `finish` at the end (DVVER-01).
 *
 * A port of the plain page's `e2e/support/Journey.ts` (by way of the Effect UI newsroom's copy), because the examples share no
 * package, for the one keyboard case this example carries (the lens popover's sandbox holds, which only a React host can reach).
 * The dock's host is found as the element whose open root holds the dock's `.qd-root`, because `QadiDevtools` mounts into a bare
 * element of its own; the lens overlay's and the sandbox banner's hosts are the island's own, on `body`. It runs no axe scan:
 * this example has no axe dependency, and the dock's roots are scanned by the plain page's and the Effect UI newsroom's journeys.
 *
 * `startJourney` installs, before the page loads, a policy and console watch and a pointer guard that counts every trusted
 * `pointerdown`, `mousedown` and `touchstart`; a key press makes none of them, so a journey that needed a pointer fails at
 * `finish`. `step(where)` reads the focused element through a root, never through `document.activeElement`, and asserts focus
 * is on an element of that root, that in an island root it wears a solid outline at least 2 px wide in the root's computed
 * `--qd-accent`, and that its border box and its ring box lie wholly inside every scrolling ancestor and the viewport.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/** Marks the selector a step resolves to the dock's host: the element whose open root holds the dock's `.qd-root`. */
const DOCK = "@dock";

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
  /** A failure this one step is excused, recorded on the test's annotations. */
  readonly excuse?: Excuse;
}

/**
 * One "wholly in view" failure a step excuses because the island fails it today: every line of what the step finds out of view
 * that starts with one of `lines` is not asserted for that step, and `ledger` names the open row of `128-ui-ledger.md` that
 * records it, which the fix wave closes by removing the excuse. Every other check of the step stands.
 */
export interface Excuse {
  readonly lines: ReadonlyArray<string>;
  readonly ledger: string;
}

export interface Journey {
  /** Asserts the focused element of `options.root` (the dock's by default) is there, ringed and wholly in view. */
  readonly step: (where: string, options?: StepOptions) => Promise<void>;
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
  dock: DOCK,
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

/** Installs the judge on `page`; call it before the page's first `goto`. */
export const startJourney = async (page: Page): Promise<Journey> => {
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
          const dockHost = Array.from(document.querySelectorAll("div")).find((element) => (element.shadowRoot?.querySelector(".qd-root") ?? null) !== null);
          for (const island of [...document.querySelectorAll(islands), ...(dockHost === undefined ? [] : [dockHost])]) {
            if (island === active || island.contains(active)) {
              return { found: "focus is on an island's host, not on the host page", who: "", ring: undefined, outside: [] };
            }
          }
        } else {
          const host =
            selector === "@dock"
              ? (Array.from(document.querySelectorAll("div")).find((element) => (element.shadowRoot?.querySelector(".qd-root") ?? null) !== null) ?? null)
              : document.querySelector(selector);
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
      { root, selector: root === "host" ? undefined : HOSTS[root], islands: [HOSTS.lens, HOSTS.banner].join(", ") },
    );

  const step = async (where: string, options?: StepOptions): Promise<void> => {
    const root = options?.root ?? "dock";
    const reading = await read(root);
    expect(reading.found, `${where}: focus is on an element of the ${root} root`).toBeUndefined();
    if (reading.ring !== undefined) {
      expect(reading.ring.style, `${where}: ${reading.who} outline-style`).toBe("solid");
      expect(parseFloat(reading.ring.width), `${where}: ${reading.who} outline-width is at least 2 px`).toBeGreaterThanOrEqual(2);
      expect(reading.ring.color, `${where}: ${reading.who} outline-color is the computed ${reading.ring.expected}`).toBe(reading.ring.accent);
    }
    const excused = options?.excuse;
    const outside = reading.outside.filter((line) => {
      const matched = excused !== undefined && excused.lines.some((prefix) => line.startsWith(prefix));
      if (matched) test.info().annotations.push({ type: `excused (${excused.ledger})`, description: `${where}: ${line}` });
      return !matched;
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


  return { step, finish };
};
