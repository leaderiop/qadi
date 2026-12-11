/**
 * The served page's configuration: the one body `/qadi-cli/config` answers (DVCLI-03, ADR-QD-249).
 *
 * The proxy writes it and the page reads it, and both go through this one module so the wire has one
 * definition (AGENTS.md section 7). The page decodes it through core's `untrustedDecoder` with unknown keys
 * refused: it is a body from a socket, however near, so a key this version does not know is a version mismatch
 * the page says, not one it ignores. A `label` is an upstream's scheme, host and prefix, never a credential, a
 * query or userinfo; the catalogue is the `@qadi/devtools` catalogue file's own codec.
 */
import * as Schema from "effect/Schema";
import type * as Result from "effect/Result";
import { untrustedDecoder } from "@qadi/core";
import type { UntrustedRefusal } from "@qadi/core";
import { CatalogueWire } from "@qadi/devtools";

/** What the proxy tells the page: the upstreams it reads, in order, and the catalogue it was given. */
export interface IslandConfig {
  readonly upstreams: ReadonlyArray<{ readonly label: string }>;
  readonly catalogue?: CatalogueWire;
}

/**
 * The wire of {@link IslandConfig}, the one definition: the interface is the type the schema is checked against, written out
 * because this directory is type-checked as a project the root graph references, so its declarations are emitted, and the
 * catalogue codec's inferred type names a role type that `@qadi/devtools` keeps to itself.
 */
export const IslandConfig: Schema.Codec<IslandConfig, unknown> = Schema.Struct({
  upstreams: Schema.Array(Schema.Struct({ label: Schema.String })),
  catalogue: Schema.optionalKey(CatalogueWire),
});

const decoder = untrustedDecoder(IslandConfig, { unknownKeys: "refuse" });

/** The configuration text as a value, or the stage that refused it; never throws. */
export const decodeIslandConfig = (text: string): Result.Result<IslandConfig, UntrustedRefusal> =>
  decoder.decodeText(text);
