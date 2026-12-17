/**
 * The joins' shape, apart from the modules that provide it (ADR-QD-249, BEH-QD-1074, INV-QD-516).
 *
 * Kept in a module of its own so the live module, the off module and the public entry all name one type:
 * `#joins` resolves to one of two modules and neither may own it. This module holds no value that names the
 * live build, so the off module, which imports it, carries none either.
 */
import type { CausedBy, CommandIndex } from "@qadi/devtools";

/**
 * Which module made a `Joins`: `"off"` outside development, the live module's own marker under it.
 *
 * The live marker is the build sentinel the bundle checks look for, a value the live module carries so a minifier
 * keeps it in a development build and no production build holds it.
 */
export type JoinsBuild = "off" | "qadi-joins-live";

/**
 * What the dock may join, per build.
 *
 * `causeOf` is `@qadi/devtools`' `causedBy` under development and absent elsewhere, so a dock with no join has no
 * `cause` column and no `caused by` line, not a column of blanks. `chip` says whether the Inspector's trace id is
 * a chip with an action (DVJOIN-01). The join presents and never decides (INV-QD-478): it reads a record's stamp
 * and trace id against the host's index and changes no verdict, row or inspector field.
 */
export interface Joins {
  readonly build: JoinsBuild;
  readonly causeOf: ((record: { readonly at: number; readonly traceId?: string | undefined }, index: CommandIndex) => CausedBy) | undefined;
  readonly chip: boolean;
}
