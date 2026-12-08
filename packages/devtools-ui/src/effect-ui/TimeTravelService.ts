/**
 * The time-travel service, its options and the guard on the pause, apart from the layers that provide it
 * (ADR-QD-246, BEH-QD-991).
 *
 * Kept in a module of its own so the real layer, the empty one and the public entry all name one service:
 * `#timeTravel` resolves to one of two layers and neither may own the type.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import { PauseFailed } from "../PagePause.ts";
import type { PagePause } from "../PagePause.ts";

/** What a host passes to `devtoolsTimeTravel`: the bound on the recorded log. */
export interface TimeTravelOptions {
  readonly size?: number | undefined;
}

/** The recorded log's default bound, the entries `MessageLog.makeMemory` keeps (ADR-QD-246). */
export const TIME_TRAVEL_LOG_SIZE = 1000;

/** What `DevtoolsTimeTravel` provides: the page's pause. */
export interface DevtoolsTimeTravelShape {
  readonly page: PagePause;
}

/**
 * The page's time travel, provided by `devtoolsTimeTravel` under `development` and absent otherwise, so the
 * dock reads it with `Effect.serviceOption` and offers a pause only when it is there.
 */
export class DevtoolsTimeTravel extends Context.Service<DevtoolsTimeTravel, DevtoolsTimeTravelShape>()(
  "qadi/DevtoolsTimeTravel",
) {}

/**
 * The page's pause for a dock on `node`: a pause that leaves the dock itself unseen is undone and refused.
 *
 * `pauseAt` hides every root registered with the page, and a dock mounted inside one of them is hidden with
 * its own Resume control, so the page would stay painted with nothing on screen to bring it back. Such a pause
 * is resumed at once and fails with the reason, which the dock shows under its Pause button.
 */
export const guardedPage = (node: Element, page: PagePause): PagePause => ({
  ...page,
  pauseAt: (at) =>
    page.pauseAt(at).pipe(
      Effect.flatMap((report) =>
        node.isConnected && node.checkVisibility()
          ? Effect.succeed(report)
          : page.resume.pipe(
              Effect.andThen(
                Effect.fail(new PauseFailed({ reason: "the dock is inside the page it pauses; mount it in a root of its own" })),
              ),
            ),
      ),
    ),
});
