/**
 * The served page's configuration: the one body `/qadi-cli/config` answers (D-20, DVCLI-03).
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
export const IslandConfig = Schema.Struct({
  upstreams: Schema.Array(Schema.Struct({ label: Schema.String })),
  catalogue: Schema.optionalKey(CatalogueWire),
});
export type IslandConfig = typeof IslandConfig.Type;

const decoder = untrustedDecoder(IslandConfig, { unknownKeys: "refuse" });

/** The configuration text as a value, or the stage that refused it; never throws. */
export const decodeIslandConfig = (text: string): Result.Result<IslandConfig, UntrustedRefusal> =>
  decoder.decodeText(text);
