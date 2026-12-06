/**
 * The React entry of `@qadi/devtools-ui`: `<QadiDevtools>`, a thin wrapper over `mountDevtools`
 * (ADR-QD-242, BEH-QD-955).
 *
 * A separate entry point so a host that renders with Effect UI does not load React through the
 * island's root, and the reverse. Named per module, values before types, as the root is (AGENTS.md §9).
 */
export { QadiDevtools } from "./QadiDevtools.tsx";
export type { QadiDevtoolsProps } from "./QadiDevtools.tsx";
