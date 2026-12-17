/**
 * The Effect UI entry of `@qadi/devtools-ui`: `devtoolsMount`, a thin `Mount` over `mountDevtools`
 * (ADR-QD-242, BEH-QD-956), and `devtoolsTimeTravel`, the layer that records the page's log and lets the dock
 * pause it, real under `development` only (ADR-QD-246, BEH-QD-991).
 *
 * A separate entry point so `effect/ui` is loaded only by a host that asks for it: the root and the React
 * entry never import it. The dock's renderer loads React for every entry that mounts the dock, this one
 * included. Named per module (AGENTS.md §9).
 */
export { devtoolsMount } from "./DevtoolsMount.ts";
export { DevtoolsTimeTravel, devtoolsTimeTravel } from "./TimeTravel.ts";
export type { TimeTravelOptions } from "./TimeTravel.ts";
