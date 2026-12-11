/**
 * The caps on record text, each in code points counted after escaping, with the reason it is that size
 * (ADR-QD-249). A cap is a constant here and nowhere else, so a number in a test or a command names one of these.
 */

/** One terminal table cell: wide enough for a subject, an action or a `name#hash` ref, narrow enough that a row stays on a line. */
export const TERMINAL_CELL_BOUND = 64;

/** `qadi explain`'s text: a reason or a failure message is read whole, so it gets a bound large enough for a sentence and still finite. */
export const EXPLAIN_TEXT_BOUND = 256;

/** An id, a subject id or an action in an `Untrusted` field: longer than any real one, short enough that a hostile one cannot fill a context. */
export const UNTRUSTED_ID_BOUND = 256;

/** A reason in an `Untrusted` field: a sentence or two a developer wrote, with room for a failure message. */
export const UNTRUSTED_REASON_BOUND = 1024;

/** A policy label, a role name or an environment label in an `Untrusted` field: a name, as short as an id. */
export const UNTRUSTED_LABEL_BOUND = 256;

/** The most `qadi tail --backlog` may ask for: the largest log a `devtoolsServer` retains, since a server holds no more to print. */
export const MAX_BACKLOG = 10_000;

/**
 * The most upstreams `qadi devtools` reads: the most labels the dock's status strip accepts.
 *
 * `mountDevtools` throws past it, and the page would then paint nothing, so the command refuses more at startup instead. The CLI
 * cannot import `@qadi/devtools-ui` (AGENTS.md section 13c), so `test/Bounds.test.ts` reads the dock's own constant and asserts the two are equal.
 */
export const MAX_UPSTREAMS = 16;
