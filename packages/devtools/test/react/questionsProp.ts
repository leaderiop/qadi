/**
 * The characterisation's one input seam for the questions thunk.
 *
 * The thunk moved from `diagnostics` to a dock prop under ADR-QD-169, and every cell
 * that hands one to the dock passes it through here, so the cells and their goldens
 * stayed unedited when it moved; the body below is the one line that changed for it. The
 * parameter is the dock's props as they are: a cell states its poll (`diagnostics`) only
 * where the poll is under test, and the thunk's cadence is `questionsIntervalMillis`.
 */
import type { AskedQuestionLike } from "../../src/index.ts";
import type { DevtoolsDockProps } from "../../src/react/index.ts";

export const questionsProp = (
  props: DevtoolsDockProps,
  questions: () => ReadonlyArray<AskedQuestionLike>,
): DevtoolsDockProps => ({ ...props, questions });
