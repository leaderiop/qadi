/**
 * What the Access tab shows, as a pure function of the matrix session's snapshot (ADR-QD-248, BEH-QD-1022, INV-QD-478).
 *
 * The panel paints the layout and decides nothing: whether there is a policy to ask about is read here, and the card's three
 * parts are `matrixText.empty`'s, so the CLI or an MCP server prints the same words. It imports neither React nor Effect UI.
 */
import { matrixText } from "@qadi/devtools";
import type { MatrixText } from "@qadi/devtools";
import type { Policy } from "@qadi/core";

/** The card shown in place of the toolbar and the grid. */
export type AccessEmptyCard = MatrixText["empty"];

/**
 * What the panel draws: the empty card while there is no policy to ask about, which is to say while the catalogue names none
 * and the Simulator holds none, and the question's toolbar, form and result otherwise.
 */
export interface AccessLayout {
  readonly empty: AccessEmptyCard | undefined;
}

/** The layout for the matrix session's snapshot; only the policy the question resolves to is read. */
export const accessLayout = ({ policy }: { readonly policy: Policy | undefined }): AccessLayout => ({
  empty: policy === undefined ? matrixText.empty : undefined,
});
