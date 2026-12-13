import { CATALOGUE_TEXT_BOUND, cliText, decodeCatalogue } from "@qadi/devtools";
import type { CatalogueWire } from "@qadi/devtools";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as CliError from "effect/cli/CliError";
import * as Flag from "effect/cli/Flag";

/**
 * `--catalogue <path>`, optional: a file of named policies and candidate roles (DVCLI-03, ADR-QD-249).
 *
 * The path is the one input; the file is read once, at startup, by {@link readCatalogue}.
 */
export const catalogueFlag = Flag.String("catalogue").pipe(
  Flag.withDescription("A catalogue file (JSON) of named policies and roles, read once at startup. It is data: nothing in it is run."),
  Flag.optional,
);

/** The stage that refused a catalogue: `Unreadable` is the file, the rest are the codec's own. */
export type CatalogueStage = "TooLong" | "NotJson" | "TooDeep" | "Malformed" | "Unreadable";

/**
 * The catalogue file was refused: `path` is the one the run was given and `stage` is what refused it.
 *
 * Exit `Usage`. It carries the path and the stage and nothing of the file or of the system's message, so no byte of the
 * file reaches a terminal (T-127-85). The sentence is `cliText.startup.catalogue`.
 */
export class CatalogueRefused extends Data.TaggedError("CatalogueRefused")<{
  readonly path: string;
  readonly stage: CatalogueStage;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.catalogue(this.path, this.stage);
  }
}

/**
 * The most bytes a file may hold and still decode to text within `CATALOGUE_TEXT_BOUND`.
 *
 * `readFileString` decodes UTF-8 with `TextDecoder`, which yields one UTF-16 code unit per at most three bytes: a 3-byte
 * sequence is one unit, a 4-byte one is two, and an invalid or truncated sequence is one replacement unit for at least one
 * byte. Only a leading byte order mark is dropped, and it is three bytes. So a file of `n` bytes decodes to at least
 * `(n - 3) / 3` units, and a file over `3 * bound + 3` bytes is over the bound whatever its bytes are: refusing it before the
 * read is exact, never early. A file between the bound and this size may still decode within it, so it is read (at most
 * three megabytes) and `decodeCatalogue`'s own length check stays the final word.
 */
const CATALOGUE_BYTE_LIMIT = BigInt(3 * CATALOGUE_TEXT_BOUND + 3);

/**
 * The catalogue file at `path` as the wire form the served page decodes, or a {@link CatalogueRefused}.
 *
 * The file is text read through the `FileSystem` service and decoded by `decodeCatalogue` alone: it is never imported or
 * evaluated. A path that is not a regular file (a directory, a FIFO) or cannot be read is `Unreadable` whatever the system
 * said, and a file too large to decode within the bound is `TooLong` before any byte of it is read.
 */
export const readCatalogue = (path: string): Effect.Effect<CatalogueWire, CatalogueRefused, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const files = yield* FileSystem.FileSystem;
    const unreadable = () => new CatalogueRefused({ path, stage: "Unreadable" });
    const info = yield* files.stat(path).pipe(Effect.mapError(unreadable));
    if (info.type !== "File") return yield* unreadable();
    if (info.size > CATALOGUE_BYTE_LIMIT) return yield* new CatalogueRefused({ path, stage: "TooLong" });
    const text = yield* files.readFileString(path).pipe(Effect.mapError(unreadable));
    const read = decodeCatalogue(text);
    if (read._tag === "Refused") return yield* new CatalogueRefused({ path, stage: read.stage });
    return { version: 1, policies: read.catalogue.policies, roles: read.catalogue.roles };
  });
