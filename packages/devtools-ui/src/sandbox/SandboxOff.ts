/**
 * The sandbox outside development: every command refused (ADR-QD-248, BEH-QD-1033, INV-QD-501, T-126-14).
 *
 * Resolved by `#sandbox` under every condition but `development`, so a production bundle holds no controller,
 * no banner and no call into a binding's seam, and the Sandbox tab, reading the controller's answers, offers
 * nothing. No tab draws a fault control either: its `faults` is a refusal. It has the live module's names and types, so a
 * caller is one under either resolution. It reads no
 * environment variable and no host flag: the package's `imports` map is the only thing that chooses it.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type {
  FaultArming,
  SandboxCommandResult,
  SandboxController,
  SandboxControllerOf,
  SandboxState,
} from "./SandboxService.ts";

const refused: Effect.Effect<SandboxCommandResult> = Effect.succeed({ _tag: "Refused", reason: "NotDevelopment" });
const NO_FAULTS: FaultArming = { _tag: "Refused", reason: "NotDevelopment" };
const NO_SANDBOX: SandboxState = { sandbox: undefined, capturedAt: undefined };

/**
 * A controller whose every command answers `Refused { reason: "NotDevelopment" }`.
 *
 * It is handed the run's seam and never calls it, and it opens nothing in the scope.
 */
export const sandboxController: SandboxControllerOf = () =>
  Effect.succeed<SandboxController>({
    build: "off",
    faults: NO_FAULTS,
    state: { subscribe: () => () => undefined, getSnapshot: () => NO_SANDBOX },
    events: () => () => undefined,
    yourself: () => Result.fail("NoBinding"),
    start: () => refused,
    reset: () => refused,
    setSubject: () => refused,
    decideAsYourself: () => refused,
    setSource: () => refused,
    hold: () => refused,
    release: () => refused,
  });
