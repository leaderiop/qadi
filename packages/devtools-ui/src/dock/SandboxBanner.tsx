/**
 * The sandbox banner's content (ADR-QD-248, BEH-QD-1038, DVEXR-03): a named region holding the model's two parts of the sentence
 * and `Reset sandbox`.
 *
 * It is drawn into the banner host's own root by `banner/BannerHost.ts`, a framework-free element on `<body>`, with a React root
 * of its own as `Popover.tsx` draws the lens popover. It reads the run's controller state like the Sandbox tab, strip and tablist
 * do, so the four cannot disagree about whether the page is sandboxed, and holds no state of its own. Its words are
 * `sandboxText.banner`'s and `dockText.sandbox`'s (`dock-panel-words` holds that), each a text node (T-122-51).
 *
 * `Reset sandbox` is the controller's `reset`, the command the tab runs: it disarms the faults, releases the holds and takes the
 * banner down. The button leaves with the banner, so focus is owed somewhere: the dock's current tabpanel when the dock is open,
 * else the pill (the focus table of the UI-SPEC). The controller's event is what announces the reset, said once from the mount.
 */
import * as Effect from "effect/Effect";
import { createRoot } from "react-dom/client";
import type { ReactElement } from "react";
import { dockText, sandboxText } from "@qadi/devtools";
import type { IslandSessions } from "../Mount.ts";
import { ShellState } from "../state/Shell.ts";
import { focusWithRing } from "../Focus.ts";
import { useStore } from "./Store.ts";

/** What the banner is drawn from. */
export interface SandboxBannerProps {
  /** The dock's own root, where the pill is. */
  readonly root: ShadowRoot;
  readonly sessions: IslandSessions;
}

/** Hands focus to the dock once the banner that held it is gone: the tabpanel of an open dock, else the pill. */
const returnFocus = ({ root, sessions }: SandboxBannerProps): void => {
  if (!ShellState.$is("Collapsed")(sessions.shell.state.getSnapshot())) return sessions.panelFocus.request();
  const pill = root.querySelector<HTMLElement>('[data-focus="pill"]');
  if (pill !== null) focusWithRing(pill);
};

export function SandboxBanner(props: SandboxBannerProps): ReactElement | null {
  const controller = props.sessions.sandbox;
  const { sandbox, capturedAt } = useStore(controller.state);
  if (sandbox === undefined) return null;
  const words = sandboxText.banner(sandbox, capturedAt);
  return (
    <div className="qd-banner" role="region" aria-label={dockText.sandbox.bannerRegion} data-testid="qadi-sandbox-banner">
      <span className="qd-banner-text">
        <span className="qd-banner-lead">{words.lead}</span>
        {words.detail}
      </span>
      <button
        type="button"
        className="qd-button"
        data-testid="qadi-sandbox-banner-reset"
        onClick={() => Effect.runFork(controller.reset().pipe(Effect.andThen(Effect.sync(() => returnFocus(props)))))}
      >
        {dockText.sandbox.reset}
      </button>
    </div>
  );
}

/**
 * The banner's drawing for one run: what the renderer hands the banner host as `draw`.
 *
 * The React root is unmounted once the commit that may be running is done, as the dock's is, so a banner taken down from a
 * host's layout effect (a change of the subject key) never unmounts a root while React is committing.
 */
export const drawSandboxBanner =
  (props: SandboxBannerProps) =>
  (bannerRoot: ShadowRoot): (() => void) => {
    const container = bannerRoot.appendChild(bannerRoot.ownerDocument.createElement("div"));
    const react = createRoot(container);
    react.render(<SandboxBanner {...props} />);
    return () => queueMicrotask(() => react.unmount());
  };
