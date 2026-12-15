---
title: "@qadi/cli"
description: The qadi command — read a Qadi server's decisions from a terminal, a local devtools dock or an MCP agent, with credentials taken from the environment only.
---

The `qadi` command reads a Qadi server's decisions from a terminal, a local devtools dock or an
agent. It reads what a server built with `devtoolsServer` (from
[`@qadi/devtools/server`](/docs/packages/devtools/)) serves on its devtools routes, under the
same guards the browser dock meets.

It is observability tooling, not enforcement. Every verdict it prints is the server's, or one
evaluated in its own process over data you give it; it decides nothing for your server and stores
nothing on it.

```sh
npx @qadi/cli --help
```

It is an application, not a library: one bin, `qadi`, and no JavaScript entry point, so there is
nothing to import. Its contract is its four commands and their flags. To pin a version for a
project instead of fetching it each time, add it as a development dependency and run it with
`pnpm exec qadi`:

```sh
pnpm add -D @qadi/cli
```

## Requirements

- **Node `>=22.19.0`**, the floor `@effect/platform-node` sets for the bin's server layers.
- It depends on `effect` rather than peering it, so `npx @qadi/cli` needs no host to supply one,
  and the CLI shares no Effect instance with your app.
- A CLI of a release reads a server of the same release. The wire is decoded strictly, so a body
  from another release is refused (exit 5) and the sentence says the versions must match.

## The upstream URL

Every command takes `<url>`, the base the server mounts its devtools routes under: the `prefix`
given to `devtoolsServer` or `devtoolsRoutes`, for example `https://api.example.com/__qadi`. Its
query and fragment are dropped. `qadi tail`, `qadi explain` and `qadi devtools` start by asking
the server's diagnostics route what the token may read, and stop there when the answer is a
refusal; `qadi mcp` asks at each tool call instead.

## Credentials

Credentials come from the environment, never from a flag or an argument, so a token never lands
in a process listing, and never in shell history if you set it the way below:

- `QADI_TOKEN` is a bearer token, sent as `authorization: Bearer <token>`.
- `QADI_HEADERS` is a set of extra request headers, one `Name: value` per line (a blank line is
  skipped), sent after the bearer in the order written. A malformed line is refused by its number,
  `QADI_HEADERS: line 2 is not "Name: value"`, never by its text.

Set the token without typing it into a command line:

```sh
read -rs QADI_TOKEN && export QADI_TOKEN   # paste the token: it is not echoed and not kept in history
export QADI_HEADERS="$(cat ~/.config/qadi/headers)"   # optional: one "Name: value" per line
qadi tail https://api.example.com/__qadi
```

Every command refuses a credential that arrives any other way, before it makes a request, with
exit code 2:

- `--header` takes plain headers only. A credential header (`Authorization`,
  `Proxy-Authorization`, `Cookie`, `X-Api-Key`, `X-Auth-Token`, in any case) on the command line is
  refused by its name, never echoed.
- A URL with a user or a password in it (`https://user:secret@…`) is refused, naming only its
  scheme and host.
- A credential header set twice (`QADI_TOKEN` beside an `Authorization` line, or one header on two
  lines) is refused rather than letting one value win in silence.
- A `QADI_TOKEN` holding a character a header cannot carry (a line break, a control character, or
  one past U+00FF) is refused by the variable's name, never echoed: set it to the token alone, on
  one line.
- With a credential configured, the upstream must be `https:` or a loopback address (`127.0.0.1`,
  `[::1]`, `localhost`). An `http:` URL to any other host is refused, and no flag overrides it.
  `QADI_TOKEN` and every `QADI_HEADERS` line count as a credential, whatever the header's name; a
  `--header` does not.

A refusal is one plain sentence on standard error that names its cause and one fix. It names a
header by its name, a URL by its scheme, host and prefix, and a line by its number, and never
prints a credential, a header value, a query string or a userinfo. A redirect is never followed
with a credential: it is a refusal that names its status.

## Exit codes

Every command ends with one of these, so a script can branch on the outcome:

| Exit code | Meaning |
| --- | --- |
| 0 | Done (for `qadi mcp`, the client closed standard input). |
| 2 | A flag, an argument or a startup input was refused: a credential in the wrong place, a refused catalogue or pins file, more than 16 upstreams, two upstreams with one environment, or `--dev-writes` against a server that is not a development deployment. |
| 3 | The server refused: a 401, a 403, any other 4xx but 408 and 429, a redirect, or no diagnostics route. For `qadi explain`, also a decision the server no longer holds. |
| 4 | The server could not be reached, or could not answer now: a 5xx, a 408 or a 429 (retry later). For `qadi devtools`, also a loopback port that could not be opened. |
| 5 | The server answered with something that is not the devtools wire, a page that is not an event stream included. A body that does not decode names only its stage (`NotJson`, `TooDeep`, `Malformed`). |
| 130 | Interrupted (Ctrl-C). |

A server that could not answer now (exit 4) is never reported as a refusal (exit 3), and an
outage is never read as a missing permission. `qadi mcp` exits 3, 4 or 5 only with
`--dev-writes`, which reads the server once at startup; without it the server is first asked at
a tool call, and the tool answers the failure instead.

## `qadi tail`

```sh
qadi tail https://api.example.com/__qadi --backlog 50 --verdict deny
```

It prints the server's recent decisions, then follows new ones. It first asks the server what the
token may read, prints the last `--backlog` records the server holds (default 20, from 0 to
10,000), oldest first, and then every new record as it arrives, one line each. A record that
reaches `tail` twice prints once.

Each line is `time  verdict  subject  action  resource  policy  evaluation id`, two spaces between
the fields and a `-` for a blank one. The time is in your local zone. The evaluation id is never
cut, because `qadi explain` takes it.

Standard output carries records and nothing else, so `qadi tail <url> > decisions.log` captures
records only. Everything else goes to standard error, one line each: `connecting to`,
`read: granted`, how many backlog records the server held, `live: following`,
`disconnected: retrying in …, from record …`, `reconnected: following`, the records the reader
lost (an unknown gap is stated as unknown, never as zero), and `stopped`. Ctrl-C stops it with
exit code 130.

| Flag | Meaning |
| --- | --- |
| `--backlog <n>` | How many held records to print first. `0` prints none and no backlog sentence. |
| `--verdict allow\|deny\|error` | Show only records with that verdict. |
| `--environment <label>` | Show only records the server stamped with that environment, exactly as it is spelled. |
| `--text <s>` | Show only records whose subject, action, resource, ids or environment contain `s`. |
| `--json` | Write each record as one line of JSON (the stored-record envelope the server's sink writes), with no colour, no cap and no escaping beyond JSON's own. |
| `--header` | An extra request header, as `Name: value`. Never a credential: those come from the environment. |

The filters are the dock's own. In the default mode they hide an entry, so an obligation outcome
pairs with its decision before it is judged; with `--json` each record is judged on its own,
because a line is one record.

**Record text is untrusted, and the terminal is protected from it.** A subject or a resource is
text whoever made the request wrote. Every cell goes through one escaping function, so a control
character, an escape sequence or a bidi override prints as a visible `\u{1b}`, and one record is
always one line. A cell is cut at 64 code points, the `…` included. The cap counts code points,
not terminal columns: a wide character (CJK, an emoji) can push its own row out of line, and
`tail` does not measure widths.

Colour is the CLI's own sixteen-colour escapes, written only on a terminal: never under
`NO_COLOR` or `TERM=dumb`, and `FORCE_COLOR` turns it on. With colour off, the words carry every
state.
