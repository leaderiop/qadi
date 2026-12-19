/**
 * The sentences of session coverage and of Never asked this session, beside the model that holds their values.
 *
 * Words are UI-SPEC's Coverage section, verbatim, so the island, a CLI and an MCP server read one set
 * (ADR-QD-247, BEH-QD-1016, BEH-QD-1017). Labels and button words are `dockText.coverage`, not here. A sentence is
 * built from the value it is given and nothing else; whether a line shows is the view's question, answered by the
 * value. A count of one reads as one (`1 decision`, `reached once`). Counts read through `toLocaleString("en-US")`,
 * so a host's locale never moves a separator or a plural.
 *
 * **Nothing here says a role, a permission or a node is dead weight** (INV-QD-496, T-125-65). Coverage counts what
 * this window's decisions reached, so the words say `this session`, and the lead of the never-asked list says that
 * what was not asked here may still be used elsewhere. A test over every member pins the one word that would
 * claim more.
 */
import type { CoverageSource } from "./Coverage.ts";
import type { DropTotal } from "./DropLedger.ts";

/** The values the recorded summary names. */
export interface RecordedSummaryParts {
  readonly reached: number;
  readonly total: number;
  /** The revision as `revision` words it. */
  readonly revision: string;
  readonly decisions: number;
  /** The window's start, already formatted in the page's own zone. */
  readonly start: string;
}

/** The values the asserted pins' summary names. */
export interface PinsSummaryParts {
  readonly reached: number;
  readonly total: number;
  readonly revision: string;
}

export interface CoverageText {
  /** The revision as the summaries name it: `{name}#{hash}`, the name alone without a hash, the hash once when it is the name. */
  readonly revision: (identity: string, hash: string | undefined) => string;
  readonly recordedSummary: (parts: RecordedSummaryParts) => string;
  readonly pinsSummary: (parts: PinsSummaryParts) => string;
  /** The recorded source's reading when no decision of the revision was counted. */
  readonly noDecision: string;
  /**
   * The recorded source's reading while the tree shows a draft: a draft serves no decision, so none of its nodes was
   * reached, and the sentence says why rather than leaving every node unreached without a reason.
   */
  readonly draft: string;
  /** The pins source's reading when no asserted pin asks about the policy. */
  readonly noPin: string;
  /** The nodes the bound left untracked, and the bound. */
  readonly bounded: (omitted: number, bound: number) => string;
  /** The revisions the bound shed: how many went, and how many it keeps. */
  readonly revisionsBounded: (omitted: number, kept: number) => string;
  /** The drop short form as replay words it, with `this session`; never a zero for a count that is unknown. */
  readonly drops: (total: DropTotal) => string;
  /** What a node's description says of how often it was reached, for each source. */
  readonly node: (source: CoverageSource, reached: number) => string;
  /** The muted, `aria-hidden` count after a reached node's label. */
  readonly times: (reached: number) => string;
  /** The Roles tab's Never asked this session section; its heading is `dockText.coverage.neverAsked`. */
  readonly neverAsked: {
    readonly lead: (start: string) => string;
    /** The sub-headings, each with its list's length. */
    readonly permissions: (count: number) => string;
    readonly roles: (count: number) => string;
    /** The muted note a listed role adds to its name. */
    readonly roleNote: (permissions: number) => string;
    /** Both lists are empty. */
    readonly none: string;
    readonly noDeclaredRoles: string;
    readonly noDecision: string;
  };
  readonly reset: {
    /** What the polite region says once the reset is confirmed. */
    readonly done: string;
    /** The sentence that replaces `Reset coverage` until it is confirmed or kept. */
    readonly confirm: (start: string) => string;
  };
}

const count = (value: number): string => value.toLocaleString("en-US");

const plural = (value: number, one: string, many: string): string => (value === 1 ? one : many);

const nodes = (value: number): string => `${count(value)} ${plural(value, "node", "nodes")}`;

const records = (value: number): string => `${count(value)} ${plural(value, "record", "records")}`;

const THEIR_NODES = "their nodes may read unreached.";

export const coverageText: CoverageText = {
  revision: (identity, hash) => (hash === undefined || hash === identity ? identity : `${identity}#${hash}`),
  recordedSummary: ({ reached, total, revision, decisions, start }) =>
    `This session: ${count(reached)} of ${nodes(total)} of ${revision} reached by ${count(decisions)} ${plural(decisions, "decision", "decisions")} since ${start}.`,
  pinsSummary: ({ reached, total, revision }) => `The asserted pins reach ${count(reached)} of ${nodes(total)} of ${revision}.`,
  noDecision: "No decision of this revision this session.",
  draft:
    "A draft serves no decisions, so none of its nodes was reached. Choose a loaded revision to see what its decisions reached.",
  noPin: "No asserted pin asks about this policy.",
  bounded: (omitted, bound) =>
    `${nodes(omitted)} ${plural(omitted, "is", "are")} not tracked: coverage is bounded at ${nodes(bound)} per revision.`,
  revisionsBounded: (omitted, kept) =>
    `${count(omitted)} older ${plural(omitted, "revision", "revisions")} ${plural(omitted, "is", "are")} not tracked: coverage keeps the latest ${count(kept)} ${plural(kept, "revision", "revisions")}.`,
  drops: (total) =>
    total._tag === "Exact"
      ? total.count === 0
        ? "no records lost this session"
        : `${records(total.count)} lost this session; ${THEIR_NODES}`
      : total.count === 0
        ? `records lost this session: unknown; ${THEIR_NODES}`
        : `at least ${records(total.count)} lost this session; ${THEIR_NODES}`,
  node: (source, reached) =>
    source === "Recorded"
      ? reached === 0
        ? "not reached this session"
        : reached === 1
          ? "reached once this session"
          : `reached ${count(reached)} times this session`
      : reached === 0
        ? "not reached by any asserted pin"
        : `reached by ${count(reached)} asserted ${plural(reached, "pin", "pins")}`,
  times: (reached) => `×${count(reached)}`,
  neverAsked: {
    lead: (start) =>
      `Declared in the catalogue and named by no decision recorded since ${start}. A role or permission not asked here may still be used elsewhere.`,
    permissions: (listed) => `permissions (${count(listed)})`,
    roles: (listed) => `roles (${count(listed)})`,
    roleNote: (permissions) => `none of its ${count(permissions)} ${plural(permissions, "permission", "permissions")} was asked`,
    none: "Every declared role and permission was asked about this session.",
    noDeclaredRoles:
      "Declare roles in the catalogue to see which were never asked. The dock knows only the roles a catalogue names.",
    noDecision: "No decision has been recorded this session, so nothing has been asked yet.",
  },
  reset: {
    done: "Coverage reset.",
    confirm: (start) => `Reset coverage? The counts since ${start} are discarded and cannot be rebuilt from the log.`,
  },
};
