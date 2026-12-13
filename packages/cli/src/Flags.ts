import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Flag from "effect/cli/Flag";
import { CredentialOnArgv, HeaderFlagMalformed, isCredentialHeader, splitHeader, type HeaderList } from "./Credentials.ts";

/**
 * `--header 'Name: value'`, repeatable: a header that is not a secret.
 *
 * A credential comes from `QADI_TOKEN` or `QADI_HEADERS` and `argvHeaders` refuses one here. No flag takes a token.
 */
export const headerFlag = Flag.String("header").pipe(
  Flag.withDescription(
    "A request header, 'Name: value', repeatable. Not for secrets: put a credential in QADI_TOKEN or QADI_HEADERS.",
  ),
  Flag.atLeast(0),
);

/**
 * The `--header` values as a header list, a credential name refused as `CredentialOnArgv`.
 *
 * Both refusals carry a header name or a position and never a value, so a secret typed here is not printed back.
 */
export const argvHeaders = (
  values: ReadonlyArray<string>,
): Effect.Effect<HeaderList, CredentialOnArgv | HeaderFlagMalformed> =>
  Effect.forEach(values, (value, index) =>
    Effect.gen(function* () {
      const header = splitHeader(value);
      if (header === undefined) return yield* new HeaderFlagMalformed({ position: index + 1 });
      if (isCredentialHeader(header.name)) return yield* new CredentialOnArgv({ name: header.name });
      return { name: header.name, value: Redacted.make(header.value), secret: false };
    }),
  );
