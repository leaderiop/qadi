// @ts-check
/**
 * The playground's input bounds, shared by the page and the engine. It imports nothing, so a page script can
 * read a bound without pulling `effect` onto the main thread.
 */

/** The longest any one text may be, in the units `String.prototype.length` counts. */
export const MAX_INPUT_LENGTH = 65_536;

/** The most assertion rows one request may hold. */
export const MAX_ROWS = 20;

/** The most subjects one who-can list may hold. */
export const MAX_SUBJECTS = 100;
