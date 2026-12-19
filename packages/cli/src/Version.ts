import * as Context from "effect/Context";

/** The package's own version, as the bin read it from its manifest. */
export interface CliVersionShape {
  readonly version: string;
}

/**
 * The version `qadi` runs as, a value the bin supplies and a test provides.
 *
 * `effect/cli` hands `--version` to its own built-in and gives a handler no way to read it, and `qadi mcp` announces its version
 * to the client in the protocol's handshake. The bin reads the manifest once, for both.
 */
export class CliVersion extends Context.Service<CliVersion, CliVersionShape>()("qadi/CliVersion") {}
