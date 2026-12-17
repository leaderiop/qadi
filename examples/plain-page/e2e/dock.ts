/**
 * Locators, reads and gestures for the dock island on the plain page, shared by the specs.
 *
 * The dock draws in an open shadow root. Playwright's CSS and role engines pierce it, so a spec finds
 * the dock by role and by the few class names the island's stylesheet owns. Where a spec needs the root
 * itself (the active element inside it, or a computed style) it reads it through the host element the
 * island appended to the page's mount point.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/** The default toggle chord, pressed by code, which Alt+Shift+Q on macOS does not change. */
export const TOGGLE_CHORD = "Alt+Shift+KeyQ";

/** The island's host element: the one child the mount added to the page's mount point (none while Dormant). */
export const dockHost = (page: Page): Locator => page.locator("#dock-mount > div");

/** The collapsed dock's pill: present once the dock has loaded and collapsed (a production page draws nothing before). */
export const pill = (page: Page): Locator => page.locator('button[data-focus="pill"]');

/** The open dock. */
export const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The log's decisions grid, inside the open dock. */
export const grid = (page: Page): Locator => dock(page).getByRole("grid", { name: "Decisions" });

/** The cookie the preview's diagnostics route reads as the permission to see the dock. */
export const allowProbe = (page: Page): Promise<void> =>
  page.context().addCookies([{ name: "qadi-probe", value: "allow", domain: "127.0.0.1", path: "/" }]);

/** The cookie the preview's who-can route reads as the permission to ask who can: an exact 204 with it, a 403 without. */
export const allowWhoCan = (page: Page): Promise<void> =>
  page.context().addCookies([{ name: "qadi-who-can", value: "allow", domain: "127.0.0.1", path: "/" }]);

/** The cookie the preview's remedies route reads as the permission to see remedies: an exact 204 with it, no answer without. */
export const allowRemedies = (page: Page): Promise<void> =>
  page.context().addCookies([{ name: "qadi-remedies", value: "allow", domain: "127.0.0.1", path: "/" }]);

/**
 * Opens the dock through the probe: allows it, presses the toggle chord and waits for the dock.
 *
 * On a Dormant production page the chord probes, loads the chunk and opens the dock; on a loaded page it
 * toggles a collapsed dock open, so the same call serves both.
 */
export const openDock = async (page: Page): Promise<void> => {
  await allowProbe(page);
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(dock(page)).toBeVisible();
};

/** Loads the dock through the probe, then collapses it, so the pill is there as 122's specs found it at load. */
export const showPill = async (page: Page): Promise<void> => {
  await openDock(page);
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(pill(page)).toBeVisible();
};

/** What a spec needs to know about an element: enough to say which one it is. */
export interface Who {
  readonly tag: string;
  readonly role: string | null;
  readonly label: string | null;
  readonly focus: string | null;
  readonly rowindex: string | null;
  readonly selected: string | null;
}

/**
 * The element focused inside the dock's root, read through the root and never through the document
 * (the document's `activeElement` is the island's host). `undefined` when focus is not in the dock.
 */
export const focusedInDock = (page: Page): Promise<Who | undefined> =>
  dockHost(page).evaluate((host) => {
    const active = host.shadowRoot?.activeElement;
    if (active === null || active === undefined) return undefined;
    return {
      tag: active.tagName.toLowerCase(),
      role: active.getAttribute("role"),
      label: active.getAttribute("aria-label") ?? active.textContent,
      focus: active.getAttribute("data-focus"),
      rowindex: active.getAttribute("aria-rowindex"),
      selected: active.getAttribute("aria-selected"),
    };
  });

/** What the browser computed for the focus ring of the element focused inside the dock, and the accent it should be. */
export interface Ring {
  readonly style: string;
  readonly width: string;
  readonly color: string;
  readonly accent: string;
}

/**
 * The computed outline of the dock's focused element, and the computed `--qd-accent` it is drawn in.
 *
 * The accent is resolved to the colour a property computes to by giving a probe element in the root
 * `color: var(--qd-accent)` through the CSSOM, which a strict style policy does not govern.
 */
export const focusRing = (page: Page): Promise<Ring | undefined> =>
  dockHost(page).evaluate((host) => {
    const root = host.shadowRoot;
    const active = root?.activeElement;
    if (root === null || root === undefined || active === null || active === undefined) return undefined;
    const outline = getComputedStyle(active);
    const probe = document.createElement("span");
    probe.style.setProperty("color", "var(--qd-accent)");
    root.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return {
      style: outline.outlineStyle,
      width: outline.outlineWidth,
      color: outline.outlineColor,
      accent,
    };
  });

/** Asserts the dock's focused element wears the island's ring: solid, 2 px, in the accent. */
export const expectRing = async (page: Page, where: string): Promise<void> => {
  const ring = await focusRing(page);
  expect(ring, `${where}: focus is in the dock`).toBeDefined();
  expect(ring?.style, `${where}: outline-style`).toBe("solid");
  expect(ring?.width, `${where}: outline-width`).toBe("2px");
  expect(ring?.color, `${where}: outline-color is the computed --qd-accent`).toBe(ring?.accent);
};

/** One computed property of an element, wherever its root is. */
export const computed = (locator: Locator, property: string): Promise<string> =>
  locator.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);

/** What {@link watchPolicy} reports: the policy violations the page raised, and the console errors it logged. */
export interface PolicyWatch {
  readonly violations: () => Promise<ReadonlyArray<string>>;
  readonly errors: ReadonlyArray<string>;
}

/**
 * Records every policy violation the page reports (`<directive> <blocked uri> <source file>`) and every console
 * error, from before the page's scripts run, so a clean read is a read of a page that was watched.
 */
export const watchPolicy = async (page: Page): Promise<PolicyWatch> => {
  const errors: Array<string> = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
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

/** The open dock's tab, found by its name's start (a tab may carry a count). */
export const tab = (page: Page, name: RegExp): Locator => dock(page).getByRole("tab", { name });

/** The Access tab's panel. */
export const accessPanel = (page: Page): Locator => dock(page).getByTestId("qadi-access");

/** Opens the dock on the Access tab; the cookies a spec needs are set by the spec before this. */
export const openAccess = async (page: Page): Promise<void> => {
  await openDock(page);
  await tab(page, /^Access/).click();
  await expect(accessPanel(page)).toBeVisible();
};

/** Types `text` into the Access form's chip input labelled `label` and presses Enter in it. */
export const addChip = async (page: Page, label: "Add action" | "Add resource", text: string): Promise<void> => {
  const input = dock(page).getByRole("textbox", { name: label, exact: true });
  await input.fill(text);
  await input.press("Enter");
};
