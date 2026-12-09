/**
 * The sentences of the Access tab's matrix, beside the model that holds their values.
 *
 * Words are UI-SPEC's Access tables, verbatim, so the island, the CLI and the MCP server read one set
 * (ADR-QD-248, BEH-QD-1022, INV-QD-478). Labels are `dockText.access` and `dockText.matrix`, not here. A sentence is built
 * from the value it is given and nothing else, and none is decided here: whether a line shows is the view's question,
 * answered by the value. Counts read through `toLocaleString("en-US")`, so a host's locale never moves a separator or a plural.
 *
 * **No sentence claims a total.** A matrix is the candidates the dock evaluated and nothing else, so no word here says
 * a matrix is complete, nobody else, only these or everyone: the one place the word appears is `incomplete` (BEH-QD-1026,
 * ADR-QD-248). A summary and the incomplete line read one tally, so a matrix with an unanswered cell never reads whole.
 */
import * as DateTime from "effect/DateTime";
import * as Match from "effect/Match";
import type { CandidateSubject } from "./Candidates.ts";
import type { MatrixCell, MatrixEntry, MatrixResult } from "./Matrix.ts";
import type { MeasuredSource, MeasuredUnder } from "./MeasuredUnder.ts";

export interface MatrixText {
  /**
   * The one phrase for a candidate: `any subject holding role {role}`, `a subject with no role`, `{id} (typed)` or
   * `{id} (directory)`. The tag `seen in the log` is {@link MatrixText.seenInLog}, drawn after a directory phrase.
   */
  readonly candidate: (candidate: CandidateSubject) => string;
  /** The muted tag after a directory candidate whose id the log holds: a link of identity, never evidence. */
  readonly seenInLog: string;
  /**
   * `Measured under: {source}, {faults}.`, ending `, with directory subjects` when directory candidates were asked.
   * Who-can reuses it. A time reads in the page's zone.
   */
  readonly measuredUnder: (measured: MeasuredUnder) => string;
  /** `{c} cells: {a} allowed, {d} denied.`, the heading of a result. */
  readonly summary: (result: Pick<MatrixResult, "entries">) => string;
}

/** `1 cell`, `2 cells`: the count first, through the en-US formatter, and the noun by the count. */
const counted = (value: number, one: string, many: string): string =>
  `${value.toLocaleString("en-US")} ${value === 1 ? one : many}`;

/** How many cells each kind of answer holds: the one reading `summary` and the incomplete line share. */
interface Tally {
  readonly allowed: number;
  readonly denied: number;
  readonly failed: number;
  readonly notCaptured: number;
}

const kindOf: (cell: MatrixCell) => keyof Tally = Match.type<MatrixCell>().pipe(
  Match.tagsExhaustive({
    Allow: (): keyof Tally => "allowed",
    AllowWithObligation: (): keyof Tally => "allowed",
    Deny: (): keyof Tally => "denied",
    Failed: (): keyof Tally => "failed",
    NotCaptured: (): keyof Tally => "notCaptured",
  }),
);

const tallyOf = (entries: ReadonlyArray<MatrixEntry>): Tally => {
  const tally = { allowed: 0, denied: 0, failed: 0, notCaptured: 0 };
  for (const { cell } of entries) tally[kindOf(cell)] += 1;
  return tally;
};

const two = (value: number): string => String(value).padStart(2, "0");

/** `HH:MM`, or `HH:MM:SS` with `seconds`, in the page's zone, as a record's own clock reads. */
const clockOf = (millis: number, seconds: boolean): string => {
  const parts = DateTime.toParts(DateTime.setZone(DateTime.makeUnsafe(millis), DateTime.zoneMakeLocal()));
  return `${two(parts.hour)}:${two(parts.minute)}${seconds ? `:${two(parts.second)}` : ""}`;
};

/** The source clause of the measured-under line: a fixtures or live run is dated by its read, a snapshot by its capture. */
const sourceClause: (source: MeasuredSource, ranAt: number) => string = (source, ranAt) =>
  Match.value(source).pipe(
    Match.tagsExhaustive({
      Fixtures: () => `fixtures, run at ${clockOf(ranAt, true)}`,
      Snapshot: ({ capturedAt }) => `the snapshot of ${clockOf(capturedAt, false)}`,
      Live: () => `live ports, read at ${clockOf(ranAt, true)}`,
    }),
  );

const candidate: (candidate: CandidateSubject) => string = Match.type<CandidateSubject>().pipe(
  Match.tagsExhaustive({
    Role: ({ role }) => `any subject holding role ${role.name}`,
    NoRole: () => "a subject with no role",
    Typed: ({ subject }) => `${subject.id} (typed)`,
    Directory: ({ subject }) => `${subject.id} (directory)`,
  }),
);

export const matrixText: MatrixText = {
  candidate,
  seenInLog: "seen in the log",
  measuredUnder: ({ source, ranAt, withDirectory }) =>
    `Measured under: ${sourceClause(source, ranAt)}, no faults${withDirectory ? ", with directory subjects" : ""}.`,
  summary: ({ entries }) => {
    const { allowed, denied } = tallyOf(entries);
    return `${counted(entries.length, "cell", "cells")}: ${allowed.toLocaleString("en-US")} allowed, ${denied.toLocaleString("en-US")} denied.`;
  },
};
