/**
 * The server preset, `@qadi/devtools/server`.
 *
 * A separate entry point from the model so that `@qadi/http` (an optional peer) reaches only a
 * server that imports it, never a headless consumer's graph (ADR-QD-245, amending ADR-QD-099).
 *
 * **The list below is the interface** (AGENTS.md section 9): adding a value is a line here, a row in
 * `spec/overview.md` and a line in `test/surface.test.ts`'s value list; adding a type is a line here
 * and a row in `spec/overview.md`.
 */
export { DevtoolsPermissionShared, devtoolsServer } from "./DevtoolsServer.ts";
export type { DevtoolsDeployment, DevtoolsServer, DevtoolsServerOptions } from "./DevtoolsServer.ts";
