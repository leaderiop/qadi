/**
 * Pins what the join decides for every combination of its inputs.
 *
 * The expected table is held byte for byte from this file's first commit: only the adapter
 * (between its two marker lines) and the import block may change, so the table proves a
 * rewrite of the join kept its rule. A new row goes in another file.
 *
 * A cell is one registry read, one asked read, one supplied list and the poll's own
 * not-sampled flag, and its expected value is a literal record, never derived from the
 * rule: the two views' tags (with the reason when one failed), the row count, each row's
 * question named by identity against the cell's own lists and the guards asking it, and
 * whether `instances` is the registry's own array.
 */
import { assert, describe, it } from "@effect/vitest";
import { hasPermission, hasRole, permission } from "@qadi/core";
import * as Effect from "effect/Effect";
import { AskedRead, RegistryRead } from "../../src/index.ts";
import { joinQuestions } from "../../src/model/Gates.ts";
import type {
  AskedQuestionLike,
  GateInstanceLike,
  GateRegistryLike,
  QuestionsSnapshot,
} from "../../src/model/Gates.ts";
import { gatesFeedOf } from "../builtFeeds.ts";

const readPolicy = hasPermission(permission("doc", "read"));
const adminPolicy = hasRole("admin");
const writePolicy = hasPermission(permission("doc", "write"));
const deletePolicy = hasPermission(permission("doc", "delete"));

const guard = (id: string, policy: GateInstanceLike["policy"]): GateInstanceLike => ({
  id,
  kind: "Can",
  policy,
  state: "Allowed",
});

/** Three guards over two questions, the second question's guard between the first's two. */
const listed: ReadonlyArray<GateInstanceLike> = [
  guard("a", readPolicy),
  guard("c", adminPolicy),
  guard("b", readPolicy),
];
const emptyRegistry: ReadonlyArray<GateInstanceLike> = [];

/** The thunk's answer: the first question is asked by a listed guard, the second by none. */
const asked: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }, { policy: writePolicy }];
/** Supplied questions, different objects from the thunk's: the first is asked by a listed guard, the second by none. */
const supplied: ReadonlyArray<AskedQuestionLike> = [{ policy: adminPolicy }, { policy: deletePolicy }];

interface Cell {
  readonly id: string;
  readonly registry: RegistryRead;
  /** The registry's own array when it was read, to name `instances` by identity. */
  readonly registryInstances: ReadonlyArray<GateInstanceLike> | undefined;
  readonly asked: AskedRead;
  /** The thunk's own list when it was read, to name a row's question by identity. */
  readonly askedQuestions: ReadonlyArray<AskedQuestionLike> | undefined;
  readonly supplied: ReadonlyArray<AskedQuestionLike> | undefined;
  /** The poll's own flag: no sample taken yet. */
  readonly pollUnsampled: boolean;
}

const registries: ReadonlyArray<{
  readonly name: string;
  readonly read: RegistryRead;
  readonly instances: ReadonlyArray<GateInstanceLike> | undefined;
}> = [
  { name: "Unwatched", read: RegistryRead.Unwatched(), instances: undefined },
  { name: "Empty", read: RegistryRead.Read({ instances: emptyRegistry }), instances: emptyRegistry },
  { name: "Listed", read: RegistryRead.Read({ instances: listed }), instances: listed },
  { name: "Failed", read: RegistryRead.Failed({ reason: "registry threw" }), instances: undefined },
];
const askeds: ReadonlyArray<{
  readonly name: string;
  readonly read: AskedRead;
  readonly questions: ReadonlyArray<AskedQuestionLike> | undefined;
}> = [
  { name: "Unhanded", read: AskedRead.Unhanded(), questions: undefined },
  { name: "Empty", read: AskedRead.Read({ questions: [] }), questions: [] },
  { name: "Listed", read: AskedRead.Read({ questions: asked }), questions: asked },
  { name: "Failed", read: AskedRead.Failed({ reason: "thunk threw" }), questions: undefined },
];
const supplies: ReadonlyArray<{ readonly name: string; readonly list: ReadonlyArray<AskedQuestionLike> | undefined }> = [
  { name: "absent", list: undefined },
  { name: "empty", list: [] },
  { name: "listed", list: supplied },
];
const polls: ReadonlyArray<{ readonly name: string; readonly unsampled: boolean }> = [
  { name: "unsampled", unsampled: true },
  { name: "sampled", unsampled: false },
];

/** Every combination, registry outermost and the poll innermost: the order the table is written in. */
const cells: ReadonlyArray<Cell> = registries.flatMap((r) =>
  askeds.flatMap((a) =>
    supplies.flatMap((s) =>
      polls.map(
        (p): Cell => ({
          id: `registry=${r.name} asked=${a.name} supplied=${s.name} poll=${p.name}`,
          registry: r.read,
          registryInstances: r.instances,
          asked: a.read,
          askedQuestions: a.questions,
          supplied: s.list,
          pollUnsampled: p.unsampled,
        }),
      ),
    ),
  ),
);

// The adapter: the one part of this file that follows the join's input.
// The cell runs through a real gates feed, which chooses between the supplied list and the thunk, and then through the join.
// The feed states a throw as `Error: <text>`, so a failed read stands as the cell's own after the feed's reason is checked to carry its text.
const registryOf = (cell: Cell): GateRegistryLike | undefined =>
  RegistryRead.$match(cell.registry, {
    Unwatched: () => undefined,
    Read: ({ instances }) => ({ instances: () => instances, subscribe: () => () => {} }),
    Failed: ({ reason }) => ({
      instances: () => {
        throw reason;
      },
      subscribe: () => () => {},
    }),
  });

const thunkOf = (cell: Cell): (() => ReadonlyArray<AskedQuestionLike>) | undefined =>
  AskedRead.$match(cell.asked, {
    Unhanded: () => undefined,
    Read: ({ questions }) => () => questions,
    Failed: ({ reason }) => () => {
      throw reason;
    },
  });

const registryAsRead = (fed: RegistryRead, cell: RegistryRead): RegistryRead => {
  if (fed._tag !== "Failed") return fed;
  assert.strictEqual(cell._tag, "Failed");
  if (cell._tag === "Failed") assert.include(fed.reason, cell.reason);
  return cell;
};

const askedAsRead = (fed: AskedRead, cell: AskedRead): AskedRead => {
  if (fed._tag !== "Failed") return fed;
  assert.strictEqual(cell._tag, "Failed");
  if (cell._tag === "Failed") assert.include(fed.reason, cell.reason);
  return cell;
};

const cellSnapshot = (cell: Cell): QuestionsSnapshot =>
  Effect.runSync(
    Effect.scoped(
      Effect.gen(function* () {
        const feed = yield* gatesFeedOf({
          gates: registryOf(cell),
          questions: thunkOf(cell),
          supplied: cell.supplied,
        });
        const fed = feed.getSnapshot();
        return joinQuestions({
          registry: registryAsRead(fed.registry, cell.registry),
          asked: askedAsRead(fed.asked, cell.asked),
        });
      }),
    ),
  );
// End of the adapter.

interface Expected {
  readonly gates: string;
  readonly questions: string;
  readonly rows: number;
  readonly instances: "registry" | "none";
  readonly asked: ReadonlyArray<{ readonly question: string; readonly asking: ReadonlyArray<string> | undefined }>;
}

/** Reports what a snapshot holds and decides nothing. */
const recordOf = (snapshot: QuestionsSnapshot, cell: Cell): Expected => {
  const rows = snapshot.questions._tag === "Rows" ? snapshot.questions.rows : [];
  const nameOf = (question: AskedQuestionLike): string => {
    const fromSupplied = cell.supplied?.indexOf(question) ?? -1;
    if (fromSupplied >= 0) return `supplied:${fromSupplied}`;
    const fromAsked = cell.askedQuestions?.indexOf(question) ?? -1;
    return fromAsked >= 0 ? `asked:${fromAsked}` : "foreign";
  };
  return {
    gates: snapshot.gates._tag === "Failed" ? `Failed: ${snapshot.gates.reason}` : snapshot.gates._tag,
    questions: snapshot.questions._tag === "Failed" ? `Failed: ${snapshot.questions.reason}` : snapshot.questions._tag,
    rows: rows.length,
    instances: snapshot.instances === cell.registryInstances ? "registry" : "none",
    asked: rows.map((row) => ({
      question: nameOf(row.question),
      asking: row.asking?.map((instance) => instance.id),
    })),
  };
};

/** One literal record per cell, registry outermost and the poll innermost. */
const TABLE: ReadonlyArray<{ readonly id: string; readonly expected: Expected }> = [
  { id: "registry=Unwatched asked=Unhanded supplied=absent poll=unsampled",
    expected: { gates: "Absent", questions: "Absent", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Unhanded supplied=absent poll=sampled",
    expected: { gates: "Absent", questions: "Absent", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Unhanded supplied=empty poll=unsampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Unhanded supplied=empty poll=sampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Unhanded supplied=listed poll=unsampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Unhanded supplied=listed poll=sampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Empty supplied=absent poll=unsampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Empty supplied=absent poll=sampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Empty supplied=empty poll=unsampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Empty supplied=empty poll=sampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Empty supplied=listed poll=unsampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Empty supplied=listed poll=sampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Listed supplied=absent poll=unsampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "asked:0", asking: [] },
        { question: "asked:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Listed supplied=absent poll=sampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "asked:0", asking: [] },
        { question: "asked:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Listed supplied=empty poll=unsampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Listed supplied=empty poll=sampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Listed supplied=listed poll=unsampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Listed supplied=listed poll=sampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Failed supplied=absent poll=unsampled",
    expected: { gates: "Absent", questions: "Failed: thunk threw", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Failed supplied=absent poll=sampled",
    expected: { gates: "Absent", questions: "Failed: thunk threw", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Failed supplied=empty poll=unsampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Failed supplied=empty poll=sampled",
    expected: { gates: "Absent", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Unwatched asked=Failed supplied=listed poll=unsampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Unwatched asked=Failed supplied=listed poll=sampled",
    expected: { gates: "Absent", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Unhanded supplied=absent poll=unsampled",
    expected: { gates: "Empty", questions: "Absent", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Unhanded supplied=absent poll=sampled",
    expected: { gates: "Empty", questions: "Absent", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Unhanded supplied=empty poll=unsampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Unhanded supplied=empty poll=sampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Unhanded supplied=listed poll=unsampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Unhanded supplied=listed poll=sampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Empty supplied=absent poll=unsampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Empty supplied=absent poll=sampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Empty supplied=empty poll=unsampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Empty supplied=empty poll=sampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Empty supplied=listed poll=unsampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Empty supplied=listed poll=sampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Listed supplied=absent poll=unsampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "asked:0", asking: [] },
        { question: "asked:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Listed supplied=absent poll=sampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "asked:0", asking: [] },
        { question: "asked:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Listed supplied=empty poll=unsampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Listed supplied=empty poll=sampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Listed supplied=listed poll=unsampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Listed supplied=listed poll=sampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Failed supplied=absent poll=unsampled",
    expected: { gates: "Empty", questions: "Failed: thunk threw", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Failed supplied=absent poll=sampled",
    expected: { gates: "Empty", questions: "Failed: thunk threw", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Failed supplied=empty poll=unsampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Failed supplied=empty poll=sampled",
    expected: { gates: "Empty", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Empty asked=Failed supplied=listed poll=unsampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Empty asked=Failed supplied=listed poll=sampled",
    expected: { gates: "Empty", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: [] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Unhanded supplied=absent poll=unsampled",
    expected: { gates: "Listed", questions: "Absent", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Unhanded supplied=absent poll=sampled",
    expected: { gates: "Listed", questions: "Absent", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Unhanded supplied=empty poll=unsampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Unhanded supplied=empty poll=sampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Unhanded supplied=listed poll=unsampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Unhanded supplied=listed poll=sampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Empty supplied=absent poll=unsampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Empty supplied=absent poll=sampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Empty supplied=empty poll=unsampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Empty supplied=empty poll=sampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Empty supplied=listed poll=unsampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Empty supplied=listed poll=sampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Listed supplied=absent poll=unsampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "asked:0", asking: ["a","b"] },
        { question: "asked:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Listed supplied=absent poll=sampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "asked:0", asking: ["a","b"] },
        { question: "asked:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Listed supplied=empty poll=unsampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Listed supplied=empty poll=sampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Listed supplied=listed poll=unsampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Listed supplied=listed poll=sampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Failed supplied=absent poll=unsampled",
    expected: { gates: "Listed", questions: "Failed: thunk threw", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Failed supplied=absent poll=sampled",
    expected: { gates: "Listed", questions: "Failed: thunk threw", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Failed supplied=empty poll=unsampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Failed supplied=empty poll=sampled",
    expected: { gates: "Listed", questions: "Empty", rows: 0, instances: "registry",
      asked: [] } },
  { id: "registry=Listed asked=Failed supplied=listed poll=unsampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Listed asked=Failed supplied=listed poll=sampled",
    expected: { gates: "Listed", questions: "Rows", rows: 2, instances: "registry",
      asked: [
        { question: "supplied:0", asking: ["c"] },
        { question: "supplied:1", asking: [] },
      ] } },
  { id: "registry=Failed asked=Unhanded supplied=absent poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Absent", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Unhanded supplied=absent poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Absent", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Unhanded supplied=empty poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Unhanded supplied=empty poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Unhanded supplied=listed poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Unhanded supplied=listed poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Empty supplied=absent poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Empty supplied=absent poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Empty supplied=empty poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Empty supplied=empty poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Empty supplied=listed poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Empty supplied=listed poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Listed supplied=absent poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "asked:0", asking: undefined },
        { question: "asked:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Listed supplied=absent poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "asked:0", asking: undefined },
        { question: "asked:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Listed supplied=empty poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Listed supplied=empty poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Listed supplied=listed poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Listed supplied=listed poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Failed supplied=absent poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Failed: thunk threw", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Failed supplied=absent poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Failed: thunk threw", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Failed supplied=empty poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Failed supplied=empty poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Empty", rows: 0, instances: "none",
      asked: [] } },
  { id: "registry=Failed asked=Failed supplied=listed poll=unsampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
  { id: "registry=Failed asked=Failed supplied=listed poll=sampled",
    expected: { gates: "Failed: registry threw", questions: "Rows", rows: 2, instances: "none",
      asked: [
        { question: "supplied:0", asking: undefined },
        { question: "supplied:1", asking: undefined },
      ] } },
];

describe("the join's inputs", () => {
  it("every combination of the two reads, the supplied questions and the poll's flag decides the same two views and rows", () => {
    assert.strictEqual(TABLE.length, 96);
    assert.deepStrictEqual(
      TABLE.map((row) => row.id),
      cells.map((cell) => cell.id),
    );
    assert.strictEqual(new Set(TABLE.map((row) => row.id)).size, 96);
    for (const cell of cells) {
      const row = TABLE.find((candidate) => candidate.id === cell.id);
      assert.deepStrictEqual(recordOf(cellSnapshot(cell), cell), row?.expected, cell.id);
    }
  });

  it("a registry that is absent or could not be read hands over one shared empty list, and a read registry its own array", () => {
    const none = cells
      .filter((cell) => cell.registryInstances === undefined)
      .map((cell) => cellSnapshot(cell).instances);
    assert.strictEqual(none.length, 48);
    for (const instances of none) {
      assert.strictEqual(instances, none[0]);
      assert.deepStrictEqual(instances, []);
    }
    const own = cells.filter((cell) => cell.registryInstances === emptyRegistry);
    assert.strictEqual(own.length, 24);
    for (const cell of own) assert.strictEqual(cellSnapshot(cell).instances, emptyRegistry);
  });
});
