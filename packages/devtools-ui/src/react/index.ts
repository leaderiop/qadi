/**
 * The React entry of `@qadi/devtools-ui`: `<QadiDevtools>`, a thin wrapper over `mountDevtools`
 * (ADR-QD-242, BEH-QD-955).
 *
 * A separate entry point so `effect/ui` stays out of the module graph of a host that renders with React
 * or with neither. React itself is loaded by the dock's renderer, so every entry that mounts the dock
 * loads it; this entry adds only the wrapper. Named per module, values before types, as the root is (AGENTS.md §9).
 */
export { QadiDevtools } from "./QadiDevtools.tsx";
export type { QadiDevtoolsProps } from "./QadiDevtools.tsx";
