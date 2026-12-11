import { cliText } from "@qadi/devtools";
import * as Data from "effect/Data";
import type * as Redacted from "effect/Redacted";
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
 * A person who mistypes a secret into this flag would otherwise see it echoed in the refusal. The sentence is written
 * here because `cliText.startup` has no row for the flag; it moves there with the next edit to that table.
 */
export class HeaderFlagMalformed extends Data.TaggedError("HeaderFlagMalformed")<{
  readonly position: number;
}> {
  override get [CliError.userMessage](): string {
    return `--header ${this.position}: not "Name: value"`;
  }
}

/** One header the CLI sends: a lowercase name and a value held redacted from the moment it is read. */
export interface Header {
  readonly name: string;
  readonly value: Redacted.Redacted<string>;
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
