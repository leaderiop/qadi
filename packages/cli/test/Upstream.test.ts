import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import type { HeaderList } from "../src/Credentials.ts";
import { makeUpstream, probeRead, type UpstreamUrl } from "../src/Upstream.ts";
import { FIXTURE_ORIGIN, FIXTURE_TOKEN, fixtureUpstream } from "./support/FixtureUpstream.ts";

/** The fixture's base URL as the URL rule would have parsed it. */
const FIXTURE_URL: UpstreamUrl = { origin: FIXTURE_ORIGIN, prefix: undefined, label: FIXTURE_ORIGIN };

const bearer = (token: string): HeaderList => [{ name: "authorization", value: Redacted.make(`Bearer ${token}`) }];

describe("probeRead", () => {
  it.effect("reads a real devtoolsServer with the authorization header and answers Granted with the server's environment", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ environment: "Staging" });
      const upstream = makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN));

      const read = yield* probeRead(upstream).pipe(Effect.provide(fixture.fetchLayer));

      expect(read._tag).toBe("Granted");
      if (read._tag !== "Granted") return;
      expect(read.reading.log?.environment).toBe("Staging");
      expect(read.deployment._tag).toBe("Development");
      expect(fixture.requests).toHaveLength(1);
      expect(fixture.requests[0]?.url).toBe(`${FIXTURE_ORIGIN}/__diagnostics`);
      expect(fixture.requests[0]?.headers["authorization"]).toBe(`Bearer ${FIXTURE_TOKEN}`);
    }),
  );
});
