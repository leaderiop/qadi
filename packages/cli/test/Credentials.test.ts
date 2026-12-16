import { inspect } from "node:util";
import { describe, expect, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as CliError from "effect/cli/CliError";
import {
  CREDENTIAL_HEADERS,
  CredentialOnArgv,
  DuplicateCredential,
  HeaderFlagMalformed,
  HeadersMalformed,
  isCredentialHeader,
  TokenMalformed,
  readCredentials,
  splitHeader,
  type HeaderList,
} from "../src/Credentials.ts";

/** Reads the credentials from a record standing in for the environment. */
const readWith = (env: Record<string, string>) =>
  readCredentials.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(env))));

/** The plain value of a header, the one place a test reveals it. */
const reveal = (list: HeaderList) => list.map((header) => [header.name, Redacted.value(header.value)] as const);

const TOKEN = "tok-123-secret";
const COOKIE = "session=zz-cookie-secret";
const KEY = "kk-api-secret";

/** Every way a value can be turned into text, which is where a secret would leak. */
const renderings = (value: unknown): ReadonlyArray<string> => [
  String(value),
  JSON.stringify(value) ?? "",
  inspect(value, { depth: 10 }),
  value instanceof Error ? value.message : "",
  value instanceof Error ? (CliError.getUserMessage(value) ?? "") : "",
  value instanceof Error ? Cause.pretty(Cause.fail(value)) : "",
];

describe("readCredentials", () => {
  it.effect("reads QADI_TOKEN as an authorization Bearer header, revealed only through Redacted.value", () =>
    Effect.gen(function* () {
      const list = yield* readWith({ QADI_TOKEN: TOKEN });
      expect(list).toHaveLength(1);
      expect(list[0]?.name).toBe("authorization");
      expect(Redacted.value(list[0]?.value ?? Redacted.make(""))).toBe(`Bearer ${TOKEN}`);
      expect(reveal(list)).toEqual([["authorization", `Bearer ${TOKEN}`]]);
    }),
  );

  it.effect("reads QADI_HEADERS as lowercase names, a blank line skipped and a CRLF end tolerated", () =>
    Effect.gen(function* () {
      const list = yield* readWith({ QADI_HEADERS: `Cookie: ${COOKIE}\n\n  \r\nX-Api-Key: ${KEY}\r\n` });
      expect(reveal(list)).toEqual([
        ["cookie", COOKIE],
        ["x-api-key", KEY],
      ]);
    }),
  );

  it.effect("puts the bearer first, then the QADI_HEADERS lines in order", () =>
    Effect.gen(function* () {
      const list = yield* readWith({ QADI_TOKEN: TOKEN, QADI_HEADERS: `Cookie: ${COOKIE}` });
      expect(reveal(list)).toEqual([
        ["authorization", `Bearer ${TOKEN}`],
        ["cookie", COOKIE],
      ]);
    }),
  );

  it.effect("marks every header it reads as secret, the bearer and each QADI_HEADERS line whatever its name", () =>
    Effect.gen(function* () {
      const list = yield* readWith({ QADI_TOKEN: TOKEN, QADI_HEADERS: `Cookie: ${COOKIE}\nX-Tenant-Key: ${KEY}` });
      expect(list.map((header) => [header.name, header.secret])).toEqual([
        ["authorization", true],
        ["cookie", true],
        ["x-tenant-key", true],
      ]);
    }),
  );

  it.effect("refuses QADI_TOKEN beside an Authorization line, naming the header and no value", () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(readWith({ QADI_TOKEN: TOKEN, QADI_HEADERS: `Authorization: Bearer ${KEY}` }));
      expect(failure).toEqual(new DuplicateCredential({ name: "authorization" }));
      for (const output of renderings(failure)) {
        for (const secret of [TOKEN, KEY]) expect(output).not.toContain(secret);
      }
    }),
  );

  it.effect("refuses the same credential header twice in QADI_HEADERS, whatever its case", () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(readWith({ QADI_HEADERS: `Cookie: ${COOKIE}\nX-Api-Key: ${KEY}\nCOOKIE: other` }));
      expect(failure).toEqual(new DuplicateCredential({ name: "cookie" }));
    }),
  );

  it.effect("admits two different credential headers, and a header that is no credential given twice", () =>
    Effect.gen(function* () {
      const list = yield* readWith({
        QADI_TOKEN: TOKEN,
        QADI_HEADERS: `Cookie: ${COOKIE}\nX-Trace: a\nX-Trace: b`,
      });
      expect(reveal(list).map(([name]) => name)).toEqual(["authorization", "cookie", "x-trace", "x-trace"]);
    }),
  );

  it.effect("refuses a QADI_TOKEN no header can carry, naming no byte of it", () =>
    Effect.gen(function* () {
      for (const token of [`${TOKEN}\ninjected`, `${TOKEN}\r`, `${TOKEN}\u0000`, `${TOKEN}Ā`]) {
        const failure = yield* Effect.flip(readWith({ QADI_TOKEN: token }));
        expect(failure).toEqual(new TokenMalformed());
        expect(CliError.getUserMessage(failure)).toBe(
          "QADI_TOKEN holds a character a header cannot carry (a line break, a control character or one past U+00FF); set it to the token alone, on one line",
        );
        for (const output of renderings(failure)) expect(output).not.toContain(TOKEN);
      }
      expect(reveal(yield* readWith({ QADI_TOKEN: `${TOKEN}\tÿ` }))).toEqual([["authorization", `Bearer ${TOKEN}\tÿ`]]);
    }),
  );

  it.effect("answers an empty list with neither set", () =>
    Effect.gen(function* () {
      expect(yield* readWith({})).toEqual([]);
    }),
  );

  it.effect("refuses a QADI_HEADERS line with no colon as its number, counting skipped lines", () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(readWith({ QADI_HEADERS: `Cookie: ${COOKIE}\nNoColon-${KEY}` }));
      expect(failure).toEqual(new HeadersMalformed({ line: 2 }));
      const later = yield* Effect.flip(readWith({ QADI_HEADERS: `\nX-A: 1\n\n${KEY}` }));
      expect(later).toEqual(new HeadersMalformed({ line: 4 }));
    }),
  );

  it.effect("refuses a bad name or a value fetch would quote back, by line", () =>
    Effect.gen(function* () {
      for (const text of [`: ${KEY}`, `Bad Name: ${KEY}`, `X-A: ${KEY}\u0001`, `X-A: ${KEY}Ā`]) {
        expect(yield* Effect.flip(readWith({ QADI_HEADERS: text }))).toEqual(new HeadersMalformed({ line: 1 }));
      }
    }),
  );

  it.effect("tolerates a carriage return only at a line's end, and refuses one inside a value", () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(readWith({ QADI_HEADERS: `X-A: ${KEY}\rinjected` }))).toEqual(new HeadersMalformed({ line: 1 }));
    }),
  );

  it.effect("splits a QADI_HEADERS line at its first colon", () =>
    Effect.gen(function* () {
      expect(reveal(yield* readWith({ QADI_HEADERS: "X-Url: http://h:1" }))).toEqual([["x-url", "http://h:1"]]);
    }),
  );

  it.effect("renders neither the list nor any refusal with a secret byte", () =>
    Effect.gen(function* () {
      const list = yield* readWith({ QADI_TOKEN: TOKEN, QADI_HEADERS: `Cookie: ${COOKIE}\nX-Api-Key: ${KEY}` });
      const malformed = yield* Effect.flip(readWith({ QADI_TOKEN: TOKEN, QADI_HEADERS: `Cookie: ${COOKIE}\n${KEY}` }));
      const outputs = [
        ...renderings(list),
        ...list.flatMap((header) => renderings(header.value)),
        ...renderings(malformed),
        ...renderings(new CredentialOnArgv({ name: "cookie" })),
        ...renderings(new HeaderFlagMalformed({ position: 1 })),
      ];
      for (const output of outputs) {
        for (const secret of [TOKEN, COOKIE, KEY, "zz-cookie-secret"]) expect(output).not.toContain(secret);
      }
      expect(outputs.some((output) => output.includes("<redacted>"))).toBe(true);
    }),
  );
});

describe("the refusals", () => {
  it("write the cliText sentence for a name, a line or a position", () => {
    expect(new CredentialOnArgv({ name: "cookie" })[CliError.userMessage]).toBe(
      "--header cookie: a credential cannot be passed on the command line: set QADI_TOKEN or QADI_HEADERS",
    );
    // owner-approved expectation change (2026-12-16, item 10): the refusal ends with its fix.
    expect(new HeadersMalformed({ line: 3 })[CliError.userMessage]).toBe(
      'QADI_HEADERS: line 3 is not "Name: value"; write the line as Name: value, or delete it',
    );
    expect(new HeaderFlagMalformed({ position: 2 })[CliError.userMessage]).toBe(
      `--header 2: not "Name: value"; pass it as --header 'Name: value'`,
    );
    expect(new DuplicateCredential({ name: "authorization" })[CliError.userMessage]).toBe(
      "authorization: a credential header is set more than once: set it once, in QADI_TOKEN or in one QADI_HEADERS line",
    );
  });
});

describe("the credential names", () => {
  it("are the five, and a name is matched whatever its case or padding", () => {
    expect(CREDENTIAL_HEADERS).toEqual(["authorization", "proxy-authorization", "cookie", "x-api-key", "x-auth-token"]);
    for (const name of CREDENTIAL_HEADERS) {
      expect(isCredentialHeader(name)).toBe(true);
      expect(isCredentialHeader(name.toUpperCase())).toBe(true);
      expect(isCredentialHeader(` ${name} `)).toBe(true);
    }
    expect(isCredentialHeader("x-trace")).toBe(false);
    expect(isCredentialHeader("authorization-2")).toBe(false);
  });
});

describe("splitHeader", () => {
  it("splits at the first colon and trims both sides", () => {
    expect(splitHeader("  X-Trace :  a:b ")).toEqual({ name: "x-trace", value: "a:b" });
    expect(splitHeader("X-Empty:")).toEqual({ name: "x-empty", value: "" });
  });

  it("answers undefined for no colon, an empty name, a non-token name and an invalid value", () => {
    expect(splitHeader("NoColon")).toBeUndefined();
    expect(splitHeader(":v")).toBeUndefined();
    expect(splitHeader("a b: v")).toBeUndefined();
    expect(splitHeader("a: v\u007f")).toBeUndefined();
    expect(splitHeader("a: vĀ")).toBeUndefined();
  });

  it("admits a tab and the Latin-1 range in a value", () => {
    expect(splitHeader("a: x\tyé")?.value).toBe("x\tyé");
  });

  it("admits every character an HTTP token may hold in a name", () => {
    expect(splitHeader("!#$%&'*+.^_`|~0-9A-Za-z-: v")?.name).toBe("!#$%&'*+.^_`|~0-9a-za-z-");
  });
});
