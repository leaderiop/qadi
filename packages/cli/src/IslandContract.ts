/**
 * What the proxy and the served page both read: the session header's name and the configuration body (DVCLI-03, ADR-QD-249).
 *
 * The proxy writes the body and checks the header, the page reads the body and sends the header, and both go through this
 * one module so the wire has one definition (AGENTS.md section 7). It is pure and imports no Node module, so the page's
 * bundle takes it from here and `island/` reaches this one file of `src/` and no other (AGENTS.md section 13c).
 *
 * The page decodes the body through core's `untrustedDecoder` with unknown keys refused: it is a body from a socket,
 * however near, so a key this version does not know is a version mismatch the page says, not one it ignores. A `label` is
 * an upstream's scheme, host and prefix, never a credential, a query or userinfo; the catalogue is the `@qadi/devtools`
 * catalogue file's own codec.
 */
import * as Schema from "effect/Schema";
import type * as Result from "effect/Result";
import { untrustedDecoder } from "@qadi/core";
import type { UntrustedRefusal } from "@qadi/core";
import { CatalogueWire } from "@qadi/devtools";

/** The request header the proxy compares with the secret, on every route but the static assets. */
export const SESSION_HEADER = "x-qadi-session";

/** The proxy's own route, guarded by the session like every proxied one. */
export const CONFIG_PATH = "/qadi-cli/config";

/** What the proxy tells the page: the upstreams it reads, in order, and the catalogue it was given. */
export interface IslandConfig {
  readonly upstreams: ReadonlyArray<{ readonly label: string }>;
  readonly catalogue?: CatalogueWire;
}

/**
 * The wire of {@link IslandConfig}, the one definition: the interface is the type the schema is checked against, written out
 * because the page's directory is type-checked as a project the root graph references, so its declarations are emitted, and
 * the catalogue codec's inferred type names a role type that `@qadi/devtools` keeps to itself.
 */
export const IslandConfig: Schema.Codec<IslandConfig, unknown> = Schema.Struct({
  upstreams: Schema.Array(Schema.Struct({ label: Schema.String })),
  catalogue: Schema.optionalKey(CatalogueWire),
});

const decoder = untrustedDecoder(IslandConfig, { unknownKeys: "refuse" });

/** The configuration text as a value, or the stage that refused it; never throws. */
export const decodeIslandConfig = (text: string): Result.Result<IslandConfig, UntrustedRefusal> =>
  decoder.decodeText(text);
