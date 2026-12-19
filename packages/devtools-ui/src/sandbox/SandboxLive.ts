/**
 * The real sandbox controller (ADR-QD-248, BEH-QD-1033, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under `development` only. `build` is the sentinel `qadi-sandbox-live`, a value the
 * Sandbox tab writes into the page, so a minifier keeps it in a development build and the bundle checks can find
 * it; no production build holds this module, and gate 14, the sentinel check and the `sandbox-dev-only` rule
 * each fail if one does. The commands are `SandboxController.ts`'s, which act on the run's binding seam. It is also the
 * one that hands the renderer the model's faults store (`Armable`), so port faults are armed under `development` only.
 *
 * This module is also the one that shows the banner (BEH-QD-1038): it follows the controller's state, opens the banner when a
 * sandbox is on and the renderer has drawn the dock, updates it as the sandbox changes and takes it down when the sandbox goes,
 * whichever way it ended, and when the run's scope closes. It is the only importer of the banner host, so a production build
 * holds none.
 */
import * as Effect from "effect/Effect";
import { openBanner } from "../banner/BannerHost.ts";
import type { Banner } from "../banner/BannerHost.ts";
import { makeSandboxController } from "./SandboxController.ts";
import type { SandboxBannerSlot, SandboxController, SandboxControllerOf } from "./SandboxService.ts";

/** Shows the banner for as long as `controller`'s sandbox is on and `slot` holds the renderer's content, until the scope closes. */
const followWithBanner = (controller: Pick<SandboxController, "state">, slot: SandboxBannerSlot) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      let open: Banner | undefined = undefined;
      const sync = (): void => {
        const content = slot.content.getSnapshot();
        if (controller.state.getSnapshot().sandbox === undefined || content === undefined) {
          open?.close();
          open = undefined;
        } else if (open === undefined) {
          open = openBanner({
            document: slot.document,
            nonce: slot.nonce,
            theme: content.theme,
            dockHost: slot.dockHost,
            lensHost: content.lensHost,
            draw: content.draw,
          });
        } else open.update();
      };
      const stops = [controller.state.subscribe(sync), slot.content.subscribe(sync)];
      sync();
      return () => {
        for (const stop of stops) stop();
        open?.close();
        open = undefined;
      };
    }),
    (release) => Effect.sync(release),
  );

/** A run's controller, marked as the live build. */
export const sandboxController: SandboxControllerOf = (inputs) =>
  Effect.gen(function* () {
    const controller = yield* makeSandboxController(inputs);
    if (inputs.banner !== undefined) yield* followWithBanner(controller, inputs.banner);
    return { ...controller, build: "qadi-sandbox-live", faults: { _tag: "Armable", session: inputs.model.faults } };
  });
