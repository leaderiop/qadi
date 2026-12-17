/**
 * The sandbox banner, from a started sandbox to its host on `<body>` and its host module's own contracts (ADR-QD-248,
 * BEH-QD-1038, DVEXR-03, INV-QD-477, T-126-19, T-126-101).
 *
 * The first block mounts the real dock over a stub seam and starts a sandbox the way a press would: the banner is a
 * child of `body` outside the dock's root, an open root holding a named region with the model's words, shown as a manual
 * popover, and its `Reset sandbox` ends the sandbox and removes the host. The second block drives `openBanner` directly:
 * the geometry is the stylesheet's (`BannerStyles.test.ts`), so what is pinned here is what the host module does with the
 * element, the observer and the document.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import { afterEach, expect, vi } from "vitest";
import { GatePolicy, gateKeyOf, hasRole } from "@qadi/core";
import { Hold, PortFault, dockText, makeExternalStore } from "@qadi/devtools";
import { openBanner } from "../../src/banner/BannerHost.ts";
import type { BannerInput } from "../../src/banner/BannerHost.ts";
import { BANNER_BLOCK_PROPERTY } from "../../src/lens/Geometry.ts";
import type { ThemeChoice } from "../../src/Options.ts";
import { inAct } from "../dock/act.ts";
import { doc } from "../support/askedIn.ts";
import { mountDock } from "../support/mountDock.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { within } from "../support/within.ts";

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
  Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
  vi.unstubAllGlobals();
  document.body.querySelectorAll(".qd-banner-host").forEach((host) => host.remove());
});

const editKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: hasRole("editor") }), doc));
const bannerHosts = (): ReadonlyArray<Element> => Array.from(document.body.querySelectorAll(":scope > .qd-banner-host"));

/** Gives the platform a Popover API, as a browser has one, and answers the calls it saw. */
const withPopoverApi = () => {
  const calls: Array<string> = [];
  Object.defineProperty(HTMLElement.prototype, "showPopover", { value: () => calls.push("show"), configurable: true });
  Object.defineProperty(HTMLElement.prototype, "hidePopover", { value: () => calls.push("hide"), configurable: true });
  return calls;
};

describe("a started sandbox shows the banner", () => {
  it("as a host on body outside the dock's root, an open root holding a named region worded by the model, shown as a manual popover", async () => {
    const calls = withPopoverApi();
    const stub = stubSeam();
    const dock = await inAct(() => mountDock({ sandboxSeam: stub.seam }));
    const { sandbox } = dock.sessions;
    assert.strictEqual(bannerHosts().length, 0, "no banner before a sandbox");

    await inAct(() => Effect.runPromise(sandbox.start()));
    await inAct(() => dock.model.faults.arm("AttributeResolver", PortFault.Fail()));
    await inAct(() => Effect.runPromise(sandbox.hold(editKey, Hold.Pending())));

    const [host] = bannerHosts();
    assert.strictEqual(bannerHosts().length, 1);
    assert.isDefined(host);
    assert.strictEqual(host?.parentElement, document.body);
    assert.isFalse(dock.container.contains(host ?? null), "the banner is not in the dock's host");
    assert.isNull(dock.root.querySelector(".qd-banner"), "the banner is not in the dock's root");
    const root = host?.shadowRoot;
    assert.isNotNull(root);
    if (root === null || root === undefined) return;
    assert.strictEqual(root.mode, "open");
    const region = within(root).getByRole("region", dockText.sandbox.bannerRegion);
    assert.strictEqual(
      region.textContent?.replace(/Reset sandbox$/, ""),
      "This page is decided by devtools — as yourself (u1), on fixtures · AttributeResolver fails · 1 hold",
    );
    assert.strictEqual(region.querySelector(".qd-banner-lead")?.textContent, "This page is decided by devtools");
    assert.strictEqual(host?.getAttribute("popover"), "manual");
    assert.include(calls, "show");
  });

  it("whose Reset sandbox ends the sandbox in one press and removes the host", async () => {
    withPopoverApi();
    const stub = stubSeam();
    const dock = await inAct(() => mountDock({ sandboxSeam: stub.seam }));
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));
    dock.model.faults.arm("AttributeResolver", PortFault.Fail());
    const root = bannerHosts()[0]?.shadowRoot;
    if (root === null || root === undefined) throw new Error("no banner root");

    await inAct(() => within(root).getByRole("button", dockText.sandbox.reset).click());

    assert.isUndefined(dock.sessions.sandbox.state.getSnapshot().sandbox);
    assert.strictEqual(stub.leaves(), 1);
    assert.strictEqual(HashMap.size(dock.model.faults.getSnapshot()), 0);
    assert.strictEqual(bannerHosts().length, 0);
  });
});

/** A banner input over the page, with a recorded draw and stores for the theme and the lens host. */
const input = (overrides: Partial<BannerInput> = {}) => {
  const drawn: Array<ShadowRoot> = [];
  const released: Array<ShadowRoot> = [];
  const dockHost = document.body.appendChild(document.createElement("div"));
  const lensHost = makeExternalStore<HTMLElement | undefined>(undefined);
  const theme = makeExternalStore<ThemeChoice>("dark");
  const banner: BannerInput = {
    document,
    nonce: undefined,
    theme,
    dockHost,
    lensHost,
    draw: (root) => {
      drawn.push(root);
      return () => released.push(root);
    },
    ...overrides,
  };
  return { banner, drawn, released, dockHost, lensHost, theme };
};

/** Replaces `ResizeObserver` with one a test can fire by hand. */
const stubObserver = () => {
  const watched: Array<Element> = [];
  let disconnected = 0;
  let callback: (entries: ReadonlyArray<ResizeObserverEntry>) => void = () => undefined;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(next: typeof callback) {
        callback = next;
      }
      observe(target: Element): void {
        watched.push(target);
      }
      disconnect(): void {
        disconnected += 1;
      }
    },
  );
  const entry = (blockSize: number): ResizeObserverEntry => ({
    target: document.body,
    contentRect: new DOMRect(),
    borderBoxSize: [{ blockSize, inlineSize: 0 }],
    contentBoxSize: [],
    devicePixelContentBoxSize: [],
  });
  return { watched, disconnected: () => disconnected, fire: (blockSize: number) => callback([entry(blockSize)]) };
};

describe("the banner host", () => {
  it("is one element on body with an open root, the island's sheet, the dock's theme and the content drawn into the root", () => {
    const { banner, drawn, theme } = input();

    const open = openBanner(banner);

    assert.strictEqual(open.host.parentElement, document.body);
    assert.isTrue(open.host.classList.contains("qd-banner-host"));
    assert.strictEqual(open.host.shadowRoot, open.root);
    assert.strictEqual(open.root.adoptedStyleSheets.length, 1);
    assert.strictEqual(open.host.getAttribute("data-theme"), "dark");
    assert.deepStrictEqual(drawn, [open.root]);
    theme.set("light");
    assert.strictEqual(open.host.getAttribute("data-theme"), "light");
    open.close();
  });

  it("takes position: fixed and the maximum z-index from its class where the platform has no popover API", () => {
    const { banner } = input();

    const open = openBanner(banner);

    assert.isFalse(open.host.hasAttribute("popover"));
    assert.isTrue(open.host.classList.contains("qd-banner-host--fallback"));
    open.close();
  });

  it("is a manual popover with no fallback class where the platform has one", () => {
    const calls = withPopoverApi();
    const { banner } = input();

    const open = openBanner(banner);

    assert.strictEqual(open.host.getAttribute("popover"), "manual");
    assert.deepStrictEqual(calls, ["show"]);
    assert.isFalse(open.host.classList.contains("qd-banner-host--fallback"));
    open.close();
  });

  it("writes no style attribute and no cssText on the banner, and only a custom property on the hosts that yield", () => {
    const observer = stubObserver();
    const setAttribute = vi.spyOn(Element.prototype, "setAttribute");
    const cssText = vi.spyOn(CSSStyleDeclaration.prototype, "cssText", "set");
    const { banner } = input();

    const open = openBanner(banner);
    observer.fire(40);

    // The page's CSSOM may mirror a custom property into a host's own attribute; the banner's element is never written.
    const onBanner = (context: unknown): boolean => context instanceof Node && (context === open.host || open.root.contains(context));
    assert.isFalse(setAttribute.mock.calls.some(([name], at) => name === "style" && onBanner(setAttribute.mock.contexts[at])));
    expect(cssText).not.toHaveBeenCalled();
    assert.isFalse(open.host.hasAttribute("style"));
    open.close();
  });

  it("writes the observed block size as --qd-banner-block on the dock's host and the overlay's host, and removes it on close", () => {
    const observer = stubObserver();
    const { banner, dockHost, lensHost } = input();
    const overlayHost = document.body.appendChild(document.createElement("div"));
    lensHost.set(overlayHost);

    const open = openBanner(banner);
    observer.fire(40);

    assert.deepStrictEqual(observer.watched, [open.host]);
    assert.strictEqual(dockHost.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "40px");
    assert.strictEqual(overlayHost.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "40px");

    open.close();

    assert.strictEqual(dockHost.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "");
    assert.strictEqual(overlayHost.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "");
    assert.strictEqual(observer.disconnected(), 1);
    assert.strictEqual(open.host.isConnected, false);
  });

  it("gives an overlay that opens after the banner the size it has, and removes it from the overlay that closed with the banner", () => {
    const observer = stubObserver();
    const { banner, lensHost } = input();
    const open = openBanner(banner);
    observer.fire(32);
    const late = document.body.appendChild(document.createElement("div"));

    lensHost.set(late);

    assert.strictEqual(late.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "32px");
    open.close();
    assert.strictEqual(late.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "");
  });

  it("measures the banner again on update and says the size it measured", () => {
    const { banner, dockHost } = input();
    const open = openBanner(banner);
    vi.spyOn(open.host, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 0, 56));

    open.update();

    assert.strictEqual(dockHost.style.getPropertyValue(BANNER_BLOCK_PROPERTY), "56px");
    open.close();
  });

  it("hides and shows itself again when another element enters the top layer, so it is last", () => {
    const calls = withPopoverApi();
    const { banner } = input();
    const open = openBanner(banner);
    calls.length = 0;
    const modal = document.body.appendChild(document.createElement("div"));

    modal.dispatchEvent(new Event("toggle"));

    assert.deepStrictEqual(calls, ["hide", "show"]);
    open.close();
  });

  it("leaves its own toggle and another element's leaving the top layer alone", () => {
    const calls = withPopoverApi();
    const { banner } = input();
    const open = openBanner(banner);
    calls.length = 0;
    const other = document.body.appendChild(document.createElement("div"));

    open.host.dispatchEvent(new Event("toggle"));
    other.dispatchEvent(Object.assign(new Event("toggle"), { newState: "closed" }));

    assert.deepStrictEqual(calls, []);
    open.close();
  });

  it("stops hearing the document's toggle once closed", () => {
    const calls = withPopoverApi();
    const { banner } = input();
    openBanner(banner).close();
    calls.length = 0;

    document.body.dispatchEvent(new Event("toggle"));

    assert.deepStrictEqual(calls, []);
  });

  it("takes its content down and its host off the page on close, once", () => {
    const { banner, released } = input();
    const open = openBanner(banner);

    open.close();
    open.close();

    assert.deepStrictEqual(released, [open.root]);
    assert.strictEqual(bannerHosts().length, 0);
  });
});
