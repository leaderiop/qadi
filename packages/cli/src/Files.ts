import { CATALOGUE_TEXT_BOUND, cliText, decodeCatalogue, decodeStoredPins, PIN_TEXT_BOUND } from "@qadi/devtools";
import type { CatalogueWire, Pin } from "@qadi/devtools";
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
 * The most bytes a file may hold and still decode to text within `bound` characters.
 *
 * `readFileString` decodes UTF-8 with `TextDecoder`, which yields one UTF-16 code unit per at most three bytes: a 3-byte
 * sequence is one unit, a 4-byte one is two, and an invalid or truncated sequence is one replacement unit for at least one
 * byte. Only a leading byte order mark is dropped, and it is three bytes. So a file of `n` bytes decodes to at least
 * `(n - 3) / 3` units, and a file over `3 * bound + 3` bytes is over the bound whatever its bytes are: refusing it before the
 * read is exact, never early. A file between the bound and this size may still decode within it, so it is read (at most
 * three megabytes) and the codec's own length check stays the final word.
 */
const byteLimitOf = (bound: number): bigint => BigInt(3 * bound + 3);

/**
 * The text of the file at `path`, read once through the `FileSystem` service, or the stage that refused it.
 *
 * A path that is not a regular file (a directory, a FIFO) or cannot be read is `Unreadable` whatever the system said, and a file
 * too large to decode within `bound` is `TooLong` before any byte of it is read.
 */
const readBoundedText = (path: string, bound: number): Effect.Effect<string, "TooLong" | "Unreadable", FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const files = yield* FileSystem.FileSystem;
    const info = yield* files.stat(path).pipe(Effect.mapError(() => "Unreadable" as const));
    if (info.type !== "File") return yield* Effect.fail("Unreadable" as const);
    if (info.size > byteLimitOf(bound)) return yield* Effect.fail("TooLong" as const);
    return yield* files.readFileString(path).pipe(Effect.mapError(() => "Unreadable" as const));
  });

/**
 * The catalogue file at `path` as the wire form the served page decodes, or a {@link CatalogueRefused}.
 *
 * The file is text read through the `FileSystem` service and decoded by `decodeCatalogue` alone: it is never imported or
 * evaluated. A path that is not a regular file (a directory, a FIFO) or cannot be read is `Unreadable` whatever the system
 * said, and a file too large to decode within the bound is `TooLong` before any byte of it is read.
 */
export const readCatalogue = (path: string): Effect.Effect<CatalogueWire, CatalogueRefused, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const text = yield* readBoundedText(path, CATALOGUE_TEXT_BOUND).pipe(
      Effect.mapError((stage) => new CatalogueRefused({ path, stage })),
    );
    const read = decodeCatalogue(text);
    if (read._tag === "Refused") return yield* new CatalogueRefused({ path, stage: read.stage });
    return { version: 1, policies: read.catalogue.policies, roles: read.catalogue.roles };
  });

/**
 * `--pins <path>`, optional: a file of pins, the questions `run_assertions` runs and the expectation each holds (ADR-QD-249).
 *
 * The path is the one input; the file is read once, at startup, by {@link readPins}. It is the text the dock's own pin store
 * writes, so the team's pins are one file in both.
 */
export const pinsFlag = Flag.String("pins").pipe(
  Flag.withDescription(
    "A pins file (JSON) of pinned questions and their expectations, read once at startup. It is data: each pin runs as a sealed simulation over its own fixtures.",
  ),
  Flag.optional,
);

/** The stage that refused a pins file: `Unreadable` is the file, the rest are the codec's own. */
export type PinsStage = "TooLong" | "NotJson" | "TooDeep" | "TooMany" | "OtherVersion" | "Malformed" | "Unreadable";

/**
 * The pins file was refused: `path` is the one the run was given and `stage` is what refused it.
 *
 * Exit `Usage`. It carries the path and the stage and nothing of the file or of the system's message, so no byte of the
 * file reaches a terminal (T-127-97). The sentence is `cliText.startup.pins`.
 */
export class PinsRefused extends Data.TaggedError("PinsRefused")<{
  readonly path: string;
  readonly stage: PinsStage;
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.pins(this.path, this.stage);
  }
}

/**
 * The pins file at `path` as the pins the dock's model runs, or a {@link PinsRefused}.
 *
 * The file is text read through the `FileSystem` service and decoded by `decodeStoredPins` alone, so a list over the pin bound, a
 * repeated id or a newer build's envelope is refused whole, and a file too large to decode within `PIN_TEXT_BOUND` is `TooLong`
 * before any byte of it is read. Nothing is ever written back.
 */
export const readPins = (path: string): Effect.Effect<ReadonlyArray<Pin>, PinsRefused, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const text = yield* readBoundedText(path, PIN_TEXT_BOUND).pipe(Effect.mapError((stage) => new PinsRefused({ path, stage })));
    const read = decodeStoredPins(text);
    if (read._tag === "Stored") return read.pins;
    // Only a stored value can come of text: `Empty` is the absence of text and `Unavailable` a store's own state.
    return yield* new PinsRefused({ path, stage: read._tag === "Unreadable" ? read.reason._tag : "Unreadable" });
  });
