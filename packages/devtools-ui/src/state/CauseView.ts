/**
 * The caused-by join as pure state: whether a grid or an Inspector has one, and the words each answer is drawn in
 * (ADR-QD-249, BEH-QD-1074, INV-QD-516).
 *
 * The join exists only where both halves do: the build's `causeOf` (development) and the model's Command index (an Effect UI
 * page with a recorder). Without either there is no `cause` column and no `caused by` line, which is not a column of blanks.
 * Every word is `dockText.joins`', so the dock, the terminal and an agent read one sentence per state, and no state is blank
 * or reads `no cause`. The join presents and never decides (INV-QD-478): it reads a record's stamp and trace id and
 * changes no verdict, row or inspector field.
 */
import { CausedBy, dockText } from "@qadi/devtools";
import type { CommandIndex, DockModel } from "@qadi/devtools";
import type { Joins } from "../joins/Joins.ts";

/** The two halves of a join a grid or an Inspector reads together. */
export interface JoinRead {
  readonly causeOf: NonNullable<Joins["causeOf"]>;
  readonly index: CommandIndex;
}

/**
 * The join `joins` and the model's index make now, or `undefined` when either half is missing.
 *
 * Read when drawn, because the model holds its index as a function: a record arriving is what moves the rows.
 */
export const joinRead = (joins: Joins, model: Pick<DockModel, "commands">): JoinRead | undefined => {
  const index = model.commands();
  return joins.causeOf === undefined || index === undefined ? undefined : { causeOf: joins.causeOf, index };
};

/** A row's `cause` cell: what it shows and what describes it. */
export interface CauseCell {
  readonly cell: string;
  readonly description: string;
}

/** The cell and its description for `cause`. */
export const causeCell = (cause: CausedBy): CauseCell => ({
  cell: dockText.joins.cell(cause),
  description: dockText.joins.description(cause),
});

/** A stretch of the Inspector's cause line, `code` where it is the Command's own name or path. */
export interface CauseSegment {
  readonly text: string;
  readonly code: boolean;
}

/**
 * The Inspector's `caused by` line for `cause`, in the stretches a renderer paints: the description's own sentence, with a
 * Command's name and path as code. The stretches read, joined, exactly as `dockText.joins.description` does.
 */
export const causeSegments = (cause: CausedBy): ReadonlyArray<CauseSegment> => {
  const description = dockText.joins.description(cause);
  if (!CausedBy.$is("Command")(cause)) return [{ text: description, code: false }];
  // The description ends with the cell, `{name} ({path})`, so what comes before it is the line's lead.
  const lead = description.slice(0, description.length - dockText.joins.cell(cause).length);
  return [
    { text: lead, code: false },
    { text: cause.name, code: true },
    { text: " (", code: false },
    { text: cause.path, code: true },
    { text: ")", code: false },
  ];
};
