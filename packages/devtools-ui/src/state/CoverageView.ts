/**
 * What coverage looks like in the dock, as pure functions of the model's coverage reading (ADR-QD-247, BEH-QD-1016,
 * BEH-QD-1017, DVPOL-05).
 *
 * `coverageOverlay` is the tree's path-to-coverage map, `coverageRow` the row under the Policies toolbar, and
 * `neverAskedView` the Roles tab's section. Each says what the reading holds and nothing more: every sentence is
 * `coverageText`'s, a leaf is matched by its kept requirement (`neverAsked`), and no policy is walked here beyond
 * `inspect` and `flattenTree` reading the tree the panel draws (INV-QD-478). It imports neither React nor Effect UI.
 *
 * **Colour never carries coverage** (T-125-67): a node with a mark has its words, and a node the bound left untracked
 * has no mark at all, because neither "reached" nor "not reached" would be true of it. The bound is said in the row.
 */
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import { policyHashOf } from "@qadi/core";
import type { Policy, Role } from "@qadi/core";
import { DropTotal, NeverAsked, coverageText, dockText, flattenTree, inspect, neverAsked } from "@qadi/devtools";
import type { Coverage, CoverageSource, RevisionCoverage } from "@qadi/devtools";
import { pageTime } from "./PageSession.ts";

/** What one node's row says of coverage: its shade, the count after its label, and its words for a reader without the shade. */
export interface NodeMark {
  readonly reached: boolean;
  /** The muted `×n` after a reached node's label. */
  readonly times: string | undefined;
  readonly words: string;
}

/** The nodes of the drawn tree by path, each with its mark; a node the bound left untracked is absent. */
export type CoverageOverlay = ReadonlyMap<string, NodeMark>;

/** The revision of `coverage` that counts `policy`, matched by hash, or by value for a policy with none. */
export const revisionOf = (coverage: Coverage, policy: Policy): RevisionCoverage | undefined => {
  if (coverage._tag === "NoDecision") return undefined;
  const hash = Option.getOrUndefined(policyHashOf(policy));
  return coverage.revisions.find((revision) =>
    hash !== undefined ? revision.hash === hash : revision.hash === undefined && Equal.equals(revision.policy, policy),
  );
};

/**
 * The marks of the tree `policy` draws.
 *
 * With no revision of the policy every node reads unreached, because no decision of this exact policy reached any;
 * with one, a node it tracked is reached or not by its count.
 */
export const coverageOverlay = (coverage: Coverage, policy: Policy): CoverageOverlay => {
  const { source } = coverage;
  const revision = revisionOf(coverage, policy);
  const unreached: NodeMark = { reached: false, times: undefined, words: coverageText.node(source, 0) };
  const marks = new Map<string, NodeMark>();
  for (const { path } of flattenTree(inspect(policy, undefined))) {
    if (revision === undefined) {
      marks.set(path, unreached);
      continue;
    }
    const counts = revision.nodes.get(path);
    if (counts === undefined) continue;
    marks.set(
      path,
      counts.reached === 0
        ? unreached
        : { reached: true, times: coverageText.times(counts.reached), words: coverageText.node(source, counts.reached) },
    );
  }
  return marks;
};

/** One line of the row or the section, `warn` for a bound. */
export interface CoverageLine {
  readonly id: "bounded" | "revisions" | "drops";
  readonly text: string;
  readonly warn: boolean;
}

/** The reset control: the button, or the sentence that replaces it with the choice between resetting and keeping. */
export type ResetView =
  | { readonly confirming: false; readonly text: string }
  | { readonly confirming: true; readonly sentence: string; readonly confirm: string; readonly keep: string };

/** The coverage row: the source choice, the reset (Recorded only), the summary and the lines under it. */
export interface CoverageRowView {
  readonly sourceLabel: string;
  readonly sources: ReadonlyArray<{ readonly source: CoverageSource; readonly text: string; readonly pressed: boolean }>;
  readonly reset: ResetView | undefined;
  readonly summary: string;
  readonly lines: ReadonlyArray<CoverageLine>;
}

const SOURCES: ReadonlyArray<{ readonly source: CoverageSource; readonly text: string }> = [
  { source: "Recorded", text: dockText.coverage.recorded },
  { source: "Pins", text: dockText.coverage.pins },
];

/**
 * The bounds a reading hit, in words: the nodes some revision left untracked, and the revisions the window shed.
 *
 * The bound's number is read back from what was kept (a revision that dropped nodes holds exactly the bound), so the
 * words state it without the model publishing a constant.
 */
export const boundLines = (coverage: Coverage, only?: RevisionCoverage): ReadonlyArray<CoverageLine> => {
  if (coverage._tag === "NoDecision") return [];
  const lines: Array<CoverageLine> = [];
  const revisions = only === undefined ? coverage.revisions : [only];
  const omitted = revisions.reduce((sum, { omittedNodes }) => sum + omittedNodes, 0);
  if (omitted > 0) {
    const bound = Math.max(...revisions.filter(({ omittedNodes }) => omittedNodes > 0).map(({ nodes }) => nodes.size));
    lines.push({ id: "bounded", text: coverageText.bounded(omitted, bound), warn: true });
  }
  if (coverage.omittedRevisions > 0) {
    lines.push({
      id: "revisions",
      text: coverageText.revisionsBounded(coverage.omittedRevisions, coverage.revisions.length),
      warn: true,
    });
  }
  return lines;
};

const reachedOf = (revision: RevisionCoverage): number => {
  let reached = 0;
  for (const { reached: count } of revision.nodes.values()) if (count > 0) reached += 1;
  return reached;
};

/** The summary sentence of the shown policy's revision under the source the reading is of. */
const summaryOf = (coverage: Coverage, revision: RevisionCoverage | undefined, draft: boolean): string => {
  if (revision === undefined) {
    if (coverage.source !== "Recorded") return coverageText.noPin;
    return draft ? coverageText.draft : coverageText.noDecision;
  }
  const named = coverageText.revision(revision.identity, revision.hash);
  if (coverage.source === "Pins") {
    return coverageText.pinsSummary({ reached: reachedOf(revision), total: revision.totalNodes, revision: named });
  }
  // A recorded window that counted a revision has a start; a reading that says otherwise counted nothing it can name.
  // (A reading that counted nothing has no revision, so it never gets here; the tag test narrows for the compiler.)
  const start = coverage._tag === "Counted" ? coverage.windowStart : undefined;
  if (start === undefined) return coverageText.noDecision;
  return coverageText.recordedSummary({
    reached: reachedOf(revision),
    total: revision.totalNodes,
    revision: named,
    decisions: revision.decisions,
    start: pageTime(start),
  });
};

/** Whether the drop ledger says anything: an exact zero is silence, and an unknown total is not a zero. */
const dropsLine = (drops: DropTotal): CoverageLine | undefined =>
  DropTotal.$is("Exact")(drops) && drops.count === 0 ? undefined : { id: "drops", text: coverageText.drops(drops), warn: false };

/** Whether a reset has a window to discard: the recorded source, with something counted since a start. */
export const canReset = (coverage: Coverage): boolean =>
  coverage.source === "Recorded" && coverage._tag === "Counted" && coverage.windowStart !== undefined;

/**
 * The row for the policy the tree shows.
 *
 * `confirming` is whether `Reset coverage` has been pressed and not yet answered; it reads as pressed only while a
 * reset is possible. `draft` is whether the tree shows a draft, which serves no decision and says so.
 */
export const coverageRow = (coverage: Coverage, policy: Policy, confirming: boolean, draft: boolean): CoverageRowView => {
  const revision = revisionOf(coverage, policy);
  const start = coverage._tag === "Counted" && coverage.windowStart !== undefined ? pageTime(coverage.windowStart) : undefined;
  const reset: ResetView | undefined = !canReset(coverage)
    ? undefined
    : confirming && start !== undefined
      ? { confirming: true, sentence: coverageText.reset.confirm(start), confirm: dockText.coverage.reset, keep: dockText.coverage.keep }
      : { confirming: false, text: dockText.coverage.reset };
  const lost = coverage.source === "Recorded" ? dropsLine(coverage.lost) : undefined;
  return {
    sourceLabel: dockText.coverage.sourceGroup,
    sources: SOURCES.map(({ source, text }) => ({ source, text, pressed: source === coverage.source })),
    reset,
    summary: summaryOf(coverage, revision, draft),
    lines: [...boundLines(coverage, revision), ...(lost === undefined ? [] : [lost])],
  };
};

/** One list of the Never asked section: its heading with its length, and its items. */
export interface NeverAskedList {
  readonly id: "permissions" | "roles";
  readonly heading: string;
  readonly items: ReadonlyArray<{ readonly key: string; readonly note: string | undefined }>;
}

/** The Roles tab's section: its heading, then the lead and the two lists, or the one sentence that stands in for them. */
export interface NeverAskedView {
  readonly heading: string;
  readonly sentence: string | undefined;
  readonly lead: string | undefined;
  readonly lists: ReadonlyArray<NeverAskedList>;
  readonly lines: ReadonlyArray<CoverageLine>;
}

/** What the section shows for the catalogue's roles and the recorded reading; never an empty section. */
export const neverAskedView = (coverage: Coverage, roles: ReadonlyArray<Role>): NeverAskedView => {
  const heading = dockText.coverage.neverAsked;
  const answer = neverAsked(coverage, roles);
  const text = coverageText.neverAsked;
  const lines = boundLines(coverage);
  return NeverAsked.$match(answer, {
    NoDeclaredRoles: () => ({ heading, sentence: text.noDeclaredRoles, lead: undefined, lists: [], lines: [] }),
    NoDecision: () => ({ heading, sentence: text.noDecision, lead: undefined, lists: [], lines: [] }),
    Listed: ({ permissions, roles: unasked }) => {
      const start = coverage._tag === "Counted" && coverage.windowStart !== undefined ? pageTime(coverage.windowStart) : undefined;
      const empty = permissions.length === 0 && unasked.length === 0;
      return {
        heading,
        sentence: empty ? text.none : undefined,
        lead: empty || start === undefined ? undefined : text.lead(start),
        lists: empty
          ? []
          : [
              {
                id: "permissions" as const,
                heading: text.permissions(permissions.length),
                items: permissions.map((key) => ({ key, note: undefined })),
              },
              {
                id: "roles" as const,
                heading: text.roles(unasked.length),
                items: unasked.map(({ name, permissions: count }) => ({ key: name, note: text.roleNote(count) })),
              },
            ],
        lines,
      };
    },
  });
};
