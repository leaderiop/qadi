/**
 * The React hooks over the feeds.
 *
 * A separate entry point from the model so that a server-side aggregator can
 * consume `@qadi/devtools` without React reaching its bundle at all — which is
 * why `react` is an *optional* peer dependency of this package.
 *
 * Nothing here computes. Merging, ordering, pairing and inspection are the
 * model's. The dock itself is `@qadi/devtools-ui`'s island (`mountDevtools`, and
 * `QadiDevtools` for a React host), which paints from the model's public names.
 *
 * **The list below is the interface** (ADR-QD-047's amendment, ARCH-40): the
 * hooks over the feeds (`useTimeline` and `useTimelineStore`, `useDiagnostics`
 * with its options, status and snapshot, the simulation session's hooks) and
 * their types. The panels and the pick-gesture lens are package-private, and
 * `theme.ts` is internal scaffolding as before (AGENTS.md §9).
 * Adding a value is a line here, a row in `spec/overview.md` and a line in
 * `test/surface.test.ts`'s value list; adding a type is a line here, a row in
 * `spec/overview.md` and a line in `test/surface.tst.ts` (AGENTS.md §9).
 */
export type { DiagnosticsOptions } from "../model/Diagnostics.ts";
export { DiagnosticsStatus } from "../model/DiagnosticsFeed.ts";
export type { DiagnosticsSnapshot } from "../model/DiagnosticsFeed.ts";
export type { AskedQuestionLike } from "../model/Gates.ts";
export { TimelineStatus } from "../model/TimelineFeed.ts";
export { useDiagnostics } from "./useDiagnostics.ts";
export { useSimulationSession, useSimulationSnapshot } from "./useSimulationSession.ts";
export type {
  SimulationSessionView,
  UseSimulationSessionInput,
} from "./useSimulationSession.ts";
export { useTimeline, useTimelineStore } from "./useTimeline.ts";
export type { UseTimeline } from "./useTimeline.ts";
