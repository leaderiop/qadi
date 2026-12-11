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

- `qadi tail <url>`: print the server's recent decisions, then follow new ones.

Each later command is documented here when it lands.

### `qadi tail <url>`

```sh
QADI_TOKEN=… qadi tail https://app.example.com --backlog 50 --verdict deny
```

It first asks the server what it may read, and prints the last `--backlog` held records (default 20, from 0 to
10000), oldest first, and then every new record as one line each. A record that reaches `tail` twice prints once.

Each line is `time  verdict  subject  action  resource  policy  evaluation id`, two spaces between the fields and a
`-` for a blank one. The time is in your local zone. The evaluation id is never cut, because `qadi explain` takes it.

Standard output carries records and nothing else, so `qadi tail <url> > decisions.log` captures records. Everything
else goes to standard error, one line each: `connecting to`, `read: granted`, how many backlog records the server
held, `live: following`, `disconnected: retrying in …, from record …`, `reconnected: following`, the records the
reader lost (an unknown gap is stated as unknown, never as zero), and `stopped`. Ctrl-C stops it with exit code 130.

| Flag | Meaning |
| --- | --- |
| `--backlog <n>` | How many held records to print first. `0` prints none and no backlog sentence. |
| `--verdict allow\|deny\|error` | Show only records with that verdict. |
| `--environment <label>` | Show only records the server stamped with that environment, exactly as it is spelled. |
| `--text <s>` | Show only records whose subject, action, resource, ids or environment contain `s`. |
| `--json` | Write each record as one line of JSON (the stored-record envelope the server's sink writes), with no colour, no cap and no escaping beyond JSON's own. |
| `--header` | An extra request header, as `Name: value`. Never a credential: those come from the environment. |

The filters are the dock's own (`applyFilters`). In the default mode they hide an entry, so an obligation outcome
pairs with its decision before it is judged. With `--json` each record is judged on its own, because a line is one record.

Record text is untrusted. Every cell goes through one escaping function, so a control character, an escape
sequence or a bidi override in a subject prints as a visible `\u{1b}` and one record is always one line. A cell is cut
at 64 code points, the `…` included. The cap counts code points, not terminal columns: a wide character (CJK, an
emoji) can push its own row out of line, and `tail` does not measure widths.

Colour is the CLI's own sixteen-colour escapes and is written only on a terminal (never under `NO_COLOR` or
`TERM=dumb`; `FORCE_COLOR` turns it on). With colour off, the words carry every state.

| Exit code | Meaning |
| --- | --- |
| 0 | Done. |
| 2 | A flag or an argument was refused. |
| 3 | The server refused the read or the stream (401, 403, another terminal 4xx, a redirect, no diagnostics route). |
| 4 | The server could not be reached. |
| 5 | The server answered with something that is not the devtools wire. |
| 130 | Interrupted. |
