import * as Command from "effect/cli/Command";
import { devtoolsCommand } from "./devtools/Serve.ts";
import { explainCommand } from "./Explain.ts";
import { mcpCommand } from "./mcp/Server.ts";
import { tailCommand } from "./Tail.ts";

/**
 * The `qadi` command tree; each subcommand joins it in its own module.
 *
 * The description is the one sentence `qadi --help` prints; gate 14's 3l
 * (`node scripts/check-package-install.mjs`) reads it against `spec/overview.md`'s Commands table.
 */
export const qadiCommand = Command.make("qadi").pipe(
  Command.withDescription(
    "Read a Qadi server's decisions from a terminal, a local dock or an agent. Credentials come from QADI_TOKEN and QADI_HEADERS, never from flags.",
  ),
  Command.withSubcommands([tailCommand, explainCommand, devtoolsCommand, mcpCommand]),
);
