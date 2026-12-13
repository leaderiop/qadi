import { cliText, decodeCatalogue } from "@qadi/devtools";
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
 * The catalogue file at `path` as the wire form the served page decodes, or a {@link CatalogueRefused}.
 *
 * The file is text read through the `FileSystem` service and decoded by `decodeCatalogue` alone: it is never imported or
 * evaluated. A file that cannot be read is `Unreadable` whatever the system said.
 *
 * shortcut: the whole file is read before its length is checked, so a path naming an endless file is read until memory
 * runs out; the path is the operator's own argument, so upgrade if a catalogue is ever named by anyone else.
 */
export const readCatalogue = (path: string): Effect.Effect<CatalogueWire, CatalogueRefused, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const files = yield* FileSystem.FileSystem;
    const text = yield* files
      .readFileString(path)
      .pipe(Effect.mapError(() => new CatalogueRefused({ path, stage: "Unreadable" })));
    const read = decodeCatalogue(text);
    if (read._tag === "Refused") return yield* new CatalogueRefused({ path, stage: read.stage });
    return { version: 1, policies: read.catalogue.policies ?? {}, roles: read.catalogue.roles ?? [] };
  });
