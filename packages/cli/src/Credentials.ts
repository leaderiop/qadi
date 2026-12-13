import { cliText } from "@qadi/devtools";
import * as Config from "effect/Config";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as CliError from "effect/cli/CliError";

/**
 * The header names a credential travels in, lowercased.
 *
 * `--header` refuses each (`CredentialOnArgv`): argv lands in shell history and `ps`, so a credential
 * comes from `QADI_TOKEN` or `QADI_HEADERS` and nowhere else (DVCLI-01, T-127-04).
 */
export const CREDENTIAL_HEADERS = ["authorization", "proxy-authorization", "cookie", "x-api-key", "x-auth-token"] as const;

const CREDENTIAL_NAMES: ReadonlySet<string> = new Set(CREDENTIAL_HEADERS);

/** Whether a header name is a credential, however it is cased or padded. */
export const isCredentialHeader = (name: string): boolean => CREDENTIAL_NAMES.has(name.trim().toLowerCase());

/**
 * A `--header` named a credential; `name` is the header's name, lowercased, never its value.
 *
 * The sentence is `cliText.startup.credentialOnArgv`, and `Command.run` prints it on stderr.
 */
export class CredentialOnArgv extends Data.TaggedError("CredentialOnArgv")<{
  readonly name: string;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.credentialOnArgv(this.name);
  }
}

/**
 * A `QADI_HEADERS` line is not `Name: value`; `line` is its number, never its text.
 *
 * The sentence is `cliText.startup.headersLine`.
 */
export class HeadersMalformed extends Data.TaggedError("HeadersMalformed")<{
  readonly line: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.headersLine(this.line);
  }
}

/**
 * A `--header` value is not `Name: value`; `position` is its place among the `--header` flags, from 1, never its text.
 *
 * A person who mistypes a secret into this flag would otherwise see it echoed in the refusal. The sentence is
 * `cliText.startup.headerFlag`.
 */
export class HeaderFlagMalformed extends Data.TaggedError("HeaderFlagMalformed")<{
  readonly position: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.headerFlag(this.position);
  }
}

/**
 * A credential header is set more than once, whether by `QADI_TOKEN` beside an `Authorization` line or by a repeated line;
 * `name` is the header's name, lowercased, never a value.
 *
 * Two values for one credential header would be sent as one comma-joined value, or one would win in silence, so the run
 * refuses before a request is made. The sentence is `cliText.startup.duplicateCredential`.
 */
export class DuplicateCredential extends Data.TaggedError("DuplicateCredential")<{
  readonly name: string;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.duplicateCredential(this.name);
  }
}

/**
 * `QADI_TOKEN` holds a character no header value can carry, a line break, a control character or one past U+00FF.
 *
 * `fetch` would refuse the bearer with an error that quotes it, and the run would read as an unreachable server; the
 * refusal names the variable and never the token. The sentence is `cliText.startup.tokenMalformed`.
 */
export class TokenMalformed extends Data.TaggedError("TokenMalformed")<{}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.tokenMalformed;
  }
}

/**
 * One header the CLI sends: a lowercase name and a value held redacted from the moment it is read.
 *
 * `secret` says where it came from: `true` for `QADI_TOKEN` and every `QADI_HEADERS` line, whatever its name, and `false`
 * for `--header`. A header read from the environment is a credential, because that is the channel a secret is told to use,
 * and a name list could never know every secret header a server reads (T-127-15).
 */
export interface Header {
  readonly name: string;
  readonly value: Redacted.Redacted<string>;
  readonly secret: boolean;
}

/** The headers every request carries, in the order they were read. */
export type HeaderList = ReadonlyArray<Header>;

/** A header name is an HTTP token, so a name that is not one is refused before a request can fail on it. */
const TOKEN_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

/**
 * A header value is tab, printable ASCII or Latin-1.
 *
 * `fetch` refuses any other value with an error that quotes it, so a value outside this set is refused here
 * where the refusal names only a line.
 */
const FIELD_VALUE = /^[\t -~\u0080-ÿ]*$/;

/** Splits `Name: value` at its first colon; `undefined` when the name is not a token or the value is not a field value. */
export const splitHeader = (line: string): { readonly name: string; readonly value: string } | undefined => {
  const colon = line.indexOf(":");
  if (colon < 0) return undefined;
  const name = line.slice(0, colon).trim();
  const value = line.slice(colon + 1).trim();
  return TOKEN_NAME.test(name) && FIELD_VALUE.test(value) ? { name: name.toLowerCase(), value } : undefined;
};

/** Parses `QADI_HEADERS`: one `Name: value` per line, a blank line skipped, a bad line refused by its number. */
const parseHeaderLines = (text: string): Effect.Effect<HeaderList, HeadersMalformed> =>
  Effect.forEach(
    text
      .split("\n")
      .map((line, index) => ({ line: line.replace(/\r$/, ""), number: index + 1 }))
      .filter(({ line }) => line.trim() !== ""),
    ({ line, number }) => {
      const header = splitHeader(line);
      return header === undefined
        ? Effect.fail(new HeadersMalformed({ line: number }))
        : Effect.succeed({ name: header.name, value: Redacted.make(header.value), secret: true });
    },
  );

/** The first credential header that appears twice in `list`, or `undefined`. */
const firstDuplicateCredential = (list: HeaderList): string | undefined => {
  const seen = new Set<string>();
  for (const { name } of list) {
    if (!isCredentialHeader(name)) continue;
    if (seen.has(name)) return name;
    seen.add(name);
  }
  return undefined;
};

/**
 * The credential headers from the environment, every value held `Redacted` from the moment it is read.
 *
 * `QADI_TOKEN` becomes `authorization: Bearer <token>`, and `QADI_HEADERS` (newline-separated `Name: value`) follows it.
 * Every header read here is marked `secret`, so `parseUpstream` keeps each of them off a cleartext remote upstream.
 * Both are redacted config reads, so no Qadi source reads the environment itself and the ambient `ConfigProvider` is the
 * only door; neither set gives an empty list. The plain text of `QADI_HEADERS` lives only inside this function. A
 * failure of the provider itself is a defect, not an outcome: the environment cannot fail to read.
 *
 * A credential header that appears twice (`QADI_TOKEN` and an `Authorization` line, or one name in two lines) is refused
 * as `DuplicateCredential`, so no value silently wins; a header that is no credential may repeat.
 *
 * A token is held to the rule a `QADI_HEADERS` value is, and one outside it is `TokenMalformed`.
 */
export const readCredentials: Effect.Effect<HeaderList, HeadersMalformed | DuplicateCredential | TokenMalformed> = Effect.gen(function* () {
  const token = yield* Config.option(Config.Redacted("QADI_TOKEN"));
  const headers = yield* Config.option(Config.Redacted("QADI_HEADERS"));
  const bearer = yield* Option.match(token, {
    onNone: () => Effect.succeed<HeaderList>([]),
    onSome: (secret) =>
      FIELD_VALUE.test(Redacted.value(secret))
        ? Effect.succeed<HeaderList>([
            { name: "authorization", value: Redacted.make(`Bearer ${Redacted.value(secret)}`), secret: true },
          ])
        : Effect.fail(new TokenMalformed()),
  });
  const lines = yield* Option.match(headers, {
    onNone: () => Effect.succeed<HeaderList>([]),
    onSome: (secret) => parseHeaderLines(Redacted.value(secret)),
  });
  const list: HeaderList = [...bearer, ...lines];
  const duplicate = firstDuplicateCredential(list);
  if (duplicate !== undefined) return yield* new DuplicateCredential({ name: duplicate });
  return list;
}).pipe(Effect.catchTag("ConfigError", Effect.die));
