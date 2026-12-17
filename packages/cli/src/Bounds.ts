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

/** What `qadi tail --backlog` prints when the flag is absent: enough recent records to see what the server is doing, few enough to fit a terminal screen. */
export const BACKLOG_DEFAULT = 20;

/**
 * The most upstreams `qadi devtools` reads: the most labels the dock's status strip accepts.
 *
 * `mountDevtools` throws past it, and the page would then paint nothing, so the command refuses more at startup instead. The CLI
 * cannot import `@qadi/devtools-ui` (AGENTS.md section 13c), so `test/Bounds.test.ts` reads the dock's own constant and asserts the two are equal.
 */
export const MAX_UPSTREAMS = 16;

/** What `list_decisions` answers when `limit` is absent: enough recent rows to read the log's shape, few enough to fit an agent's context. */
export const LIST_DECISIONS_DEFAULT_LIMIT = 50;

/** The most rows one `list_decisions` call may ask for: well under the 500 records a default log holds, so one call stays bounded however full the log is. */
export const LIST_DECISIONS_MAX_LIMIT = 200;

/** The longest `environment` or `text` filter an MCP tool accepts: as long as an id, since it is matched against ids and labels. */
export const TOOL_FILTER_BOUND = 256;

/** The most field paths `qadi mcp --redact paths:<a,b>` names: a resource's own fields are few, and each path is a name the operator typed. */
export const REDACT_PATHS_MAX = 32;

/** The longest one `--redact` path: a dotted field path, longer than any a policy reads and short enough that a flag stays a line. */
export const REDACT_PATH_BOUND = 128;

/**
 * The most characters of structured tool input an MCP tool accepts, in the parameter's own schema.
 *
 * A subject, a resource, fixture rows or a draft policy arrive as JSON text (ADR-QD-249). The cap is checked before the handler runs,
 * so nothing larger reaches `untrustedDecoder`, and it sits above the largest cap a field of a record carries.
 */
export const INPUT_TEXT_BOUND = 100_000;

/** The longest decision id the MCP `explain` tool accepts: as long as the id an `Untrusted` field keeps, since it is matched against evaluation ids. */
export const DECISION_ID_BOUND = 256;

/** The longest policy reference `check` and `simulate` accept: a catalogue name or a `name#hash` ref, as long as the id an `Untrusted` field keeps. */
export const POLICY_REF_BOUND = 256;

/** The longest action `check` and `simulate` accept: an action is a dotted name, as long as the id an `Untrusted` field keeps. */
export const ACTION_BOUND = 256;

/** The longest `at` text `simulate` accepts: an ISO 8601 instant is 24 characters, so 64 admits an offset and leaves no room to hide anything else. */
export const AT_TEXT_BOUND = 64;

/**
 * The most named policy drafts the overlay of `qadi mcp --dev-writes` holds: an agent compares a handful of variants of one policy,
 * and the overlay is process memory, so the count is bounded, with the draft's own text bounded below. The overlay is no dock
 * store, so this is a constant here and not a `ModelBounds` row (ADR-QD-249).
 */
export const DRAFT_COUNT_BOUND = 16;

/** The most characters of one draft policy's JSON text, or of the fixture rows' text: the structured-input bound, which no draft needs to exceed. */
export const DRAFT_TEXT_BOUND = 100_000;

/**
 * The longest one MCP tool call may run: long enough for the slowest honest read (a probe, a backlog and an evaluation over a
 * network), short enough that a call hung on an upstream frees its permit before an agent gives up. A call over it is interrupted and
 * answered `TimedOut` (DVMCP-02, T-127-104).
 */
export const CALL_DEADLINE_MILLIS = 10_000;

/**
 * The most MCP tool calls one server admits in a minute, reads and drafts together: a person's agent asks a handful a minute, so a
 * loop fanning reads at the upstream meets this long before it costs the upstream anything. A call over it is answered
 * `RateLimited` without being run (DVMCP-02, T-127-104).
 */
export const CALL_RATE_PER_MINUTE = 60;

/** The most MCP tool calls running at once: the upstream is one development server, and four reads in flight keep it responsive while the rest wait (T-127-104). */
export const CALL_CONCURRENCY = 4;
