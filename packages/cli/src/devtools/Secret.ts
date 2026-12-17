import * as Effect from "effect/Effect";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Base64Url from "effect/encoding/Base64Url";
import { SESSION_HEADER } from "../IslandContract.ts";

export { SESSION_HEADER };

/** The bytes of a secret: 256 bits, so it cannot be guessed in the life of a process (T-127-18). */
const SECRET_BYTES = 32;

const encoder = new TextEncoder();

/**
 * The per-run secret: 32 random bytes from the platform's secure source, as 43 base64url characters (T-127-19).
 *
 * The alphabet is header-safe and fragment-safe, so the link and the `x-qadi-session` header carry it as it is. It is
 * minted once per process and printed once, in the serving line.
 */
export const mintSecret: Effect.Effect<string, never, SecureRandom.SecureRandom> = Effect.map(
  Effect.flatMap(SecureRandom.SecureRandom, (random) => random.randomBytes(SECRET_BYTES)),
  Base64Url.encode,
);

type MacService = Mac.Mac["Service"];

/** The comparison itself, over a `Mac` already taken from the context. */
const digestsMatch = (
  mac: MacService,
  key: Mac.Key,
  expected: string,
  received: string | undefined,
): Effect.Effect<boolean> =>
  received === undefined
    ? Effect.succeed(false)
    : Effect.gen(function* () {
        const wanted = yield* mac.sign(key, encoder.encode(expected));
        const given = yield* mac.sign(key, encoder.encode(received));
        return Mac.timingSafeEqual(wanted, given);
      }).pipe(Effect.orElseSucceed(() => false));

/**
 * Whether `received` is `expected`, by comparing HMAC-SHA256 digests of both under `key` in constant time (DVCLI-03).
 *
 * Both sides are digested first, so the comparison is over two values of one length whatever the header held and its
 * time does not depend on where the two first differ: a header one character short, one longer or differing in its last
 * character is refused like any other. An absent header and a key that cannot sign are refusals too, never a match.
 */
export const secretMatches = (
  key: Mac.Key,
  expected: string,
  received: string | undefined,
): Effect.Effect<boolean, never, Mac.Mac> =>
  Effect.flatMap(Mac.Mac, (mac) => digestsMatch(mac, key, expected, received));

/** Asks whether a request's session header is the run's secret: {@link secretMatches} with the key and the secret held. */
export type SecretCheck = (received: string | undefined) => Effect.Effect<boolean>;

/**
 * The run's check, a function of the header alone: a route holds neither the key nor the secret, and the `Mac` is taken
 * from the context once, here, so a request handler needs none.
 */
export const secretCheck = (key: Mac.Key, expected: string): Effect.Effect<SecretCheck, never, Mac.Mac> =>
  Effect.map(Mac.Mac, (mac) => (received) => digestsMatch(mac, key, expected, received));
