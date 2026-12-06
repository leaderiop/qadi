/**
 * The Effect UI entry of `@qadi/devtools-ui`: `devtoolsMount`, a thin `Mount` over `mountDevtools`
 * (ADR-QD-242, BEH-QD-956).
 *
 * A separate entry point so a host that renders with React does not load `effect/ui` through the
 * island's root, and the reverse. Named per module (AGENTS.md §9).
 */
export { devtoolsMount } from "./DevtoolsMount.ts";
