/**
 * Files held at the per-file mutation floor, each also named by `mutate` below. `scripts/check-mutation-files.mjs`
 * reads this list and the report path from `jsonReporter` (DVCLI-01, DVCLI-02, DVCLI-04). Stryker reads only the default
 * export, so a named export beside it is invisible to a run.
 *
 * @type {readonly string[]}
 */
export const perFileFloor = [
  "packages/cli/src/ExitCode.ts",
  "packages/cli/src/Credentials.ts",
  "packages/cli/src/Flags.ts",
  "packages/cli/src/Upstream.ts",
  "packages/cli/src/Files.ts",
  "packages/cli/src/Escape.ts",
  "packages/cli/src/TerminalText.ts",
  "packages/cli/src/TailLine.ts",
  "packages/cli/src/ExplainLayout.ts",
  "packages/cli/src/devtools/Guards.ts",
  "packages/cli/src/devtools/Secret.ts",
  "packages/cli/src/devtools/Proxy.ts",
  "packages/cli/src/devtools/Upstreams.ts",
  "packages/cli/src/mcp/Untrusted.ts",
  "packages/cli/src/mcp/ToolGrant.ts",
  "packages/cli/src/mcp/McpRedaction.ts",
  "packages/cli/src/mcp/ListDecisions.ts",
  "packages/cli/src/mcp/ExplainTool.ts",
  "packages/cli/src/mcp/PolicyRef.ts",
  "packages/cli/src/mcp/CheckTools.ts",
  "packages/cli/src/mcp/WhoCanTool.ts",
  "packages/cli/src/mcp/Assertions.ts",
  "packages/cli/src/mcp/DiffTool.ts",
  "packages/cli/src/mcp/Inputs.ts",
  "packages/cli/src/mcp/Mode.ts",
  "packages/cli/src/mcp/Drafts.ts",
  "packages/cli/src/mcp/CallBounds.ts",
  "packages/cli/island/Session.ts",
];

/**
 * Mutation testing for `@qadi/cli`'s **deciding modules**: the ones where a surviving mutant is a wrong answer a
 * user or a script acts on. Today those are the exit-code table and teardown (`ExitCode.ts`, which code a run ends
 * with), the credential list and its header parse (`Credentials.ts`, which headers are sent and which are refused),
 * the `--header` flag (`Flags.ts`, which credential names argv may not carry), the upstream client (`Upstream.ts`, which URLs
 * are admitted, which answer each status is, and that a grant is asked for on every call), and the text-safety trio
 * (`Escape.ts`, `TerminalText.ts` and `mcp/Untrusted.ts`, which characters reach a terminal or an agent and as what), and `TailLine.ts` (the layout of a `qadi tail` line and its
 * state lines: which cell goes where, what is capped, what is coloured) and `ExplainLayout.ts` (the layout of a `qadi explain`: which section
 * is printed for which reading, and which glyph and word each node gets), and the served page's session read
 * (`island/Session.ts`: which fragments are a secret, that the address is cleaned and that one header is sent;
 * `IslandContract.ts` holds no mutable logic: it is one schema and one decoder call, which its tests pin), the proxy's request guards
 * (`devtools/Guards.ts`: which Host, Origin and method are refused, with which status) and the per-run secret
 * (`devtools/Secret.ts`: its length and alphabet, and that only the whole secret matches) and the proxy (`devtools/Proxy.ts`: which
 * index and path are forwarded, which headers cross each way), the catalogue read (`Files.ts`: which stage each refused file is, and that no byte of it is kept) and the upstream admission (`devtools/Upstreams.ts`: which upstream is refused first, with which place, and which two collide on an environment), and the MCP's tool-grant table (`mcp/ToolGrant.ts`: which capability each tool asks for, in which order, and which refusal each failure is), its redaction (`mcp/McpRedaction.ts`: what of a record an agent may see), `list_decisions` (`mcp/ListDecisions.ts`: the filters, the limit, and which count is held, shown and dropped), `explain` (`mcp/ExplainTool.ts`: which record is explained, what is projected before it is read, and which section each grant shows), `check` and `simulate` (`mcp/CheckTools.ts`: which inputs are refused before a policy is read, the answer an evaluation makes, and which instant `at` names) `who_can` (`mcp/WhoCanTool.ts`: which candidates are asked, which row each answer is and which limits are named) `run_assertions` (`mcp/Assertions.ts`: which pin is a failure, which is unresolved and that no pins file is a refusal) and `diff_policy` (`mcp/DiffTool.ts`: which revision is the newer and which the one before it, which questions a record seeds, and which answer a diff makes) with the policy lookup (`mcp/PolicyRef.ts`: a catalogue name before an observed ref, an exact match, and an inherited member never a name) and the structured-input decoder (`mcp/Inputs.ts`: which refusal each way core's decoder refuses text is, and that no part of the input is named), the mode decision (`mcp/Mode.ts`: that only a development deployment admits the draft tools, and which deployment each refusal names) and the draft overlay (`mcp/Drafts.ts`: the bound on how many drafts are held, that a held name is replaced, and which inputs are refused before anything is held) and the call bounds (`mcp/CallBounds.ts`: that a call over the deadline is interrupted and answered `TimedOut`, that the sixty-first call in a minute is not run, that no more than four run at once, and that the log names a call by its outcome and its arguments by their lengths). `--redact` is parsed in `mcp/McpRedaction.ts`, which is in the same floor. Each later plan adds the pure
 * modules it writes here and to `perFileFloor` and to `EXPECTED_FLOOR` in `scripts/check-mutation-files.mjs`
 * together: the mode computation.
 *
 * Left out on purpose: `bin/qadi.ts`, which only composes the Node layers and hands the teardown to the runtime,
 * `src/Program.ts`, the command tree that each command's own module joins, and the stdio server, which is
 * transport. A mutant in them is a rendering or wiring difference that gate 14 (`node scripts/check-package-install.mjs`)
 * and the end-to-end tests already pin, and a branch there that decides something is a review finding.
 *
 * A separate configuration for the `vitest.dir` reason every per-package config here gives:
 * `stryker.config.mjs` pins `vitest.dir` to `packages/core`, so a mutant in this package would have
 * no covering test there. Every pattern below matches a file, and `scripts/check-dod-table.mjs`
 * fails when one stops: a pattern that matches nothing would be a mistyped path passing with fewer
 * mutants than it names.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  packageManager: "pnpm",
  testRunner: "vitest",

  // Named explicitly for the reason `stryker.config.mjs` gives: under pnpm the
  // default `["@stryker-mutator/*"]` glob does not follow far enough through
  // the sandbox's symlinks and the child reports "no TestRunner plugins".
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: {
    configFile: "packages/cli/vitest.config.ts",
    dir: "packages/cli",
  },

  // Deliberately a path that does not exist — see `stryker.config.mjs`.
  // Stryker's tsconfig preprocessor calls `ts.parseConfigFileTextToJson`, which
  // TypeScript 7 removed, and no-ops when the named file is absent.
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation-cli/index.html" },
  jsonReporter: { fileName: "reports/mutation-cli/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: [
    "packages/cli/src/ExitCode.ts",
    "packages/cli/src/Credentials.ts",
    "packages/cli/src/Flags.ts",
    "packages/cli/src/Upstream.ts",
    "packages/cli/src/Files.ts",
    "packages/cli/src/Escape.ts",
    "packages/cli/src/TerminalText.ts",
    "packages/cli/src/TailLine.ts",
    "packages/cli/src/ExplainLayout.ts",
    "packages/cli/src/devtools/Guards.ts",
    "packages/cli/src/devtools/Secret.ts",
    "packages/cli/src/devtools/Proxy.ts",
    "packages/cli/src/devtools/Upstreams.ts",
    "packages/cli/src/mcp/Untrusted.ts",
    "packages/cli/src/mcp/ToolGrant.ts",
    "packages/cli/src/mcp/McpRedaction.ts",
    "packages/cli/src/mcp/ListDecisions.ts",
    "packages/cli/src/mcp/ExplainTool.ts",
    "packages/cli/src/mcp/PolicyRef.ts",
    "packages/cli/src/mcp/CheckTools.ts",
  "packages/cli/src/mcp/PolicyRef.ts",
  "packages/cli/src/mcp/CheckTools.ts",
    "packages/cli/src/mcp/WhoCanTool.ts",
    "packages/cli/src/mcp/Assertions.ts",
    "packages/cli/src/mcp/DiffTool.ts",
    "packages/cli/src/mcp/Inputs.ts",
    "packages/cli/src/mcp/Mode.ts",
    "packages/cli/src/mcp/Drafts.ts",
    "packages/cli/src/mcp/CallBounds.ts",
    "packages/cli/island/Session.ts",
  ],

  thresholds: { high: 90, low: 80, break: 80 },

  timeoutMS: 20000,
  // No `concurrency`: Stryker's default, a worker per core — see `stryker.config.mjs`.
};
