# @qadi/cli

The `qadi` command: read a Qadi server's decisions from a terminal, a local dock or an agent.

```sh
npx @qadi/cli --help
```

It is one bin and no library: the package publishes no JavaScript entry point, so its code is not a surface
anyone imports. The public contract is the commands and their flags.

## Requirements

- **Node `>=22.19.0`**, the floor `@effect/platform-node` sets for the bin's server layers.
- It is an application, so it depends on `effect` rather than peering it. `npx @qadi/cli` needs no host to
  supply an Effect, and the CLI shares no instance with an app.
- `@effect/platform-node` lists `redis` as a non-optional peer, so a package manager installs it. The bin imports
  only platform-node's subpaths, so `redis` is installed and never loaded.

## Credentials

A command reads credentials from the environment, never from flags, so a token never lands in shell history or a
process listing:

- `QADI_TOKEN` is a bearer token.
- `QADI_HEADERS` is a set of extra request headers.

## Commands

- `qadi`: the root command. `qadi --help` prints its description and exits 0 without touching the network.

Each later command is documented here when it lands.
