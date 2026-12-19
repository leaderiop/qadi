/**
 * The banner exists exactly while a sandbox does (ADR-QD-248, BEH-QD-1038, INV-QD-501, T-126-10, T-126-100).
 *
 * Every way a sandbox ends takes the banner down and takes `--qd-banner-block` off both hosts that yielded to it: the Reset
 * command, the dock unmounting, the page's `subjectKey` changing, a reload (a fresh mount on a page that held a sandbox) and the
 * controller's scope closing. A collapsed dock keeps the banner, and with every fault armed and two questions held its `Reset
 * sandbox` still answers a click and Enter.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Scope from "effect/Scope";
import { afterEach } from "vitest";
import { GatePolicy, PORT_NAMES, gateKeyOf, hasRole } from "@qadi/core";
import { Hold, PortFault, dockText, makeDockModel, makeExternalStore } from "@qadi/devtools";
import { BANNER_BLOCK_PROPERTY } from "../../src/lens/Geometry.ts";
import type { ThemeChoice } from "../../src/Options.ts";
import { sandboxController } from "../../src/sandbox/SandboxLive.ts";
import type { SandboxBannerContent, SandboxBannerSlot } from "../../src/sandbox/Sandbox.ts";
import { inAct } from "../dock/act.ts";
import { doc } from "../support/askedIn.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { within } from "../support/within.ts";

afterEach(() => {
  document.body.querySelectorAll(".qd-banner-host, .qd-lens-host").forEach((host) => host.remove());
});

const keyOf = (name: string) => Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: hasRole(name) }), doc));
const bannerHosts = (): ReadonlyArray<Element> => Array.from(document.body.querySelectorAll(":scope > .qd-banner-host"));
const resetOf = (host: Element | undefined) => {
  const root = host?.shadowRoot;
  if (root === null || root === undefined) throw new Error("no banner root");
  return within(root).getByRole("button", dockText.sandbox.reset);
};

/** A dock over a started sandbox with the lens overlay open, so both hosts that yield carry the banner's property. */
const sandboxedDock = async (options: Parameters<typeof mountDock>[0] = {}) => {
  const stub = stubSeam();
  const dock = await inAct(() => mountDock({ sandboxSeam: stub.seam, ...options }));
  await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));
  await inAct(() => dock.sessions.lens.toggle());
  return { dock, stub };
};
const yielding = (dock: MountedDock): ReadonlyArray<HTMLElement> => {
  const lens = dock.sessions.lens.host.getSnapshot();
  return lens === undefined ? [dockHostOf(dock)] : [dockHostOf(dock), lens];
};
const dockHostOf = (dock: MountedDock): HTMLElement => {
  const host = dock.root.host;
  if (!(host instanceof HTMLElement)) throw new Error("the dock's host is not an element");
  return host;
};
const carries = (host: HTMLElement): boolean => host.style.getPropertyValue(BANNER_BLOCK_PROPERTY) !== "";

describe("every end of a sandbox takes the banner down", () => {
  it("the banner is up with the property on both hosts before any end", async () => {
    const { dock } = await sandboxedDock();

    assert.strictEqual(bannerHosts().length, 1);
    assert.strictEqual(yielding(dock).length, 2);
    assert.isTrue(yielding(dock).every(carries));
  });

  it("the Reset command ends it", async () => {
    const { dock } = await sandboxedDock();
    const hosts = yielding(dock);

    await inAct(() => Effect.runPromise(dock.sessions.sandbox.reset()));

    assert.strictEqual(bannerHosts().length, 0);
    assert.isFalse(hosts.some(carries));
  });

  it("the dock unmounting ends it", async () => {
    const { dock } = await sandboxedDock();
    const hosts = yielding(dock);

    await inAct(() => dock.handle.unmount());

    assert.strictEqual(bannerHosts().length, 0);
    assert.isFalse(hosts.some(carries));
  });

  it("the page's subjectKey changing ends it", async () => {
    const stub = stubSeam();
    const dock = await inAct(() => mountDock({ subjectKey: "first", sandboxSeam: stub.seam }));
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));
    const hosts = [dockHostOf(dock)];
    assert.strictEqual(bannerHosts().length, 1);

    await inAct(() => dock.handle.configure({ subjectKey: "second", sandboxSeam: stub.seam }));

    assert.strictEqual(bannerHosts().length, 0);
    assert.isFalse(hosts.some(carries));
  });

  it("a reload, a fresh mount on the page, starts with no banner", async () => {
    const before = await sandboxedDock();
    await inAct(() => before.dock.handle.unmount());

    const after = await inAct(() => mountDock({ sandboxSeam: stubSeam().seam }));

    assert.strictEqual(bannerHosts().length, 0);
    assert.isFalse(carries(dockHostOf(after)));
  });

  it.effect("the controller's scope closing ends it", () =>
    Effect.gen(function* () {
      const stub = stubSeam();
      const model = yield* makeDockModel();
      const dockHost = document.body.appendChild(document.createElement("div"));
      const slot: SandboxBannerSlot = {
        document,
        nonce: undefined,
        dockHost,
        content: makeExternalStore<SandboxBannerContent | undefined>({
          theme: makeExternalStore<ThemeChoice>("system"),
          lensHost: makeExternalStore<HTMLElement | undefined>(undefined),
          draw: () => () => undefined,
        }),
      };
      const scope = Scope.makeUnsafe();
      const controller = yield* sandboxController({ model, seam: stub.seam, banner: slot }).pipe(Scope.provide(scope));
      yield* controller.start();
      assert.strictEqual(bannerHosts().length, 1);
      assert.isTrue(carries(dockHost));

      yield* Scope.close(scope, Exit.void);

      assert.strictEqual(bannerHosts().length, 0);
      assert.isFalse(carries(dockHost));
      assert.strictEqual(stub.leaves(), 1);
    }),
  );
});

describe("the banner while the dock is collapsed and while everything is armed", () => {
  it("stays shown when the dock collapses, and still ends the sandbox from there", async () => {
    const { dock } = await sandboxedDock();
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.sessions.shell.toggle());
    assert.isNotNull(dock.root.querySelector('[data-focus="pill"]'), "the dock is collapsed");
    assert.strictEqual(bannerHosts().length, 1);

    await inAct(() => resetOf(bannerHosts()[0]).click());

    assert.strictEqual(bannerHosts().length, 0);
    assert.strictEqual(dock.root.activeElement, dock.root.querySelector('[data-focus="pill"]'), "focus goes to the pill, since the button that held it is gone");
  });

  it("returns focus to the open dock's tabpanel when Reset sandbox leaves with the banner", async () => {
    const { dock } = await sandboxedDock();
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    assert.isNull(dock.root.querySelector('[data-focus="pill"]'), "the dock is open");

    await inAct(() => resetOf(bannerHosts()[0]).click());

    assert.strictEqual(dock.root.activeElement, dock.root.querySelector('[data-focus="panel"]'));
  });

  const armed = async () => {
    const { dock, stub } = await sandboxedDock();
    await inAct(() => PORT_NAMES.forEach((port) => dock.model.faults.arm(port, PortFault.Fail())));
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.hold(keyOf("editor"), Hold.Pending())));
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.hold(keyOf("admin"), Hold.Rechecking())));
    assert.strictEqual(HashMap.size(dock.model.faults.getSnapshot()), PORT_NAMES.length);
    return { dock, stub };
  };

  it("answers a click on Reset sandbox under every fault and two holds", async () => {
    const { dock, stub } = await armed();

    await inAct(() => resetOf(bannerHosts()[0]).click());

    assert.isUndefined(dock.sessions.sandbox.state.getSnapshot().sandbox);
    assert.strictEqual(HashMap.size(dock.model.faults.getSnapshot()), 0);
    assert.strictEqual(stub.leaves(), 1);
    assert.strictEqual(bannerHosts().length, 0);
  });

  it("is a native, enabled, tabbable button, so Enter reaches it as the click the platform fires, and that click ends the sandbox", async () => {
    // happy-dom does not turn Enter on a button into its click; the keyboard-made click (no pointer, `detail` 0) is dispatched here, and the browser e2e presses the key.
    const { dock } = await armed();
    const button = resetOf(bannerHosts()[0]);
    assert.strictEqual(button.tagName, "BUTTON");
    assert.strictEqual(button.getAttribute("type"), "button");
    assert.isFalse(button.hasAttribute("aria-disabled"));
    assert.isFalse(button.hasAttribute("disabled"));
    assert.notStrictEqual(button.getAttribute("tabindex"), "-1");

    await inAct(() => {
      button.focus();
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }));
    });

    assert.isUndefined(dock.sessions.sandbox.state.getSnapshot().sandbox);
    assert.strictEqual(bannerHosts().length, 0);
  });
});
