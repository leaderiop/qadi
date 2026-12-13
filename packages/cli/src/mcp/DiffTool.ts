import type { Policy, Redaction } from "@qadi/core";
import {
  DEFAULT_TIMELINE_CAPACITY,
  emptyTimeline,
  ingestAll,
  inspect,
  policyDiff,
  policyDiffText,
  ReplaySeed,
  replaySeed,
} from "@qadi/devtools";
import type {
  CatalogueWire,
  DiffFailure,
  DiffLimit,
  DiffQuestion,
  DiffRow,
  InspectNode,
  LeadParts,
  PolicyDiff,
  TimelineEntry,
} from "@qadi/devtools";
import * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as MutableHashSet from "effect/MutableHashSet";
import * as Order from "effect/Order";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import { readBacklog } from "../Backlog.ts";
import { POLICY_REF_BOUND } from "../Bounds.ts";
import type { Upstream } from "../Upstream.ts";
import { DiffAnswer, ToolRefusal } from "./Answers.ts";
import type { DiffRowAnswer } from "./Answers.ts";
import { projected } from "./McpRedaction.ts";
import { measuredAnswer } from "./Drafts.ts";
import type { DraftOverlayShape } from "./Drafts.ts";
import { draftOf, resolvePolicy } from "./PolicyRef.ts";
import { requireGrants, toolRefusal } from "./ToolGrant.ts";
import { MCP_PREAMBLE, readAnnotations, untrusted } from "./Untrusted.ts";

const refParam = (description: string) =>
  Schema.String.check(Schema.isMaxLength(POLICY_REF_BOUND)).annotate({ description });

/** The parameters of `diff_policy`: the policy's name, and optionally the two revisions to compare, each bounded like any policy reference. */
export const DiffParameters = Schema.Struct({
  policy: refParam("The policy to compare, by the name a catalogue or the server's held decisions give it."),
  from: Schema.optionalKey(
    refParam("The older revision: a catalogue name or the name#hash ref of a policy a held decision names. Absent, the revision before `to`."),
  ),
  to: Schema.optionalKey(
    refParam("The newer revision: a catalogue name or a name#hash ref. Absent, the newest: the catalogue's policy of that name, else the latest one seen."),
  ),
});
export type DiffParameters = typeof DiffParameters.Type;

/**
 * The `diff_policy` tool: what a newer revision of a policy lets in or keeps out that the older did not (DVMCP-01).
 *
 * It asks both revisions the questions the server's held decisions asked and reports where the answers differ, through
 * `@qadi/devtools`' `policyDiff`, so a widening is a witnessed pair of evaluations and never a reading of the policy text
 * (INV-QD-494). It runs sealed and reads no store. Under `--dev-writes`, a `policy` (or a `from` or `to`) that names a draft compares
 * the draft: against the loaded policy of that name by default.
 */
export const diffPolicy = Tool.make("diff_policy", {
  description: `${MCP_PREAMBLE} Compare two revisions of one policy over the questions the server's held decisions asked, answered by the evaluator the server itself runs, sealed and over no stored data. Name the policy; by default its newest revision is compared with the one before it (the catalogue's policy of that name counts as the newest), or give from and to as name#hash refs or catalogue names. Answers the widenings (what the newer revision newly allows) and the narrowings apart, the failures, which are never denials, and always the limits: only the recorded questions were asked, so no widening found is not a proof that none exists.`,
  parameters: DiffParameters,
  success: DiffAnswer,
  failure: ToolRefusal,
}).annotateMerge(readAnnotations);

/** One revision of a policy: the reference it is named by, and the policy; `draft` is that name when the overlay's draft is the revision. */
interface Revision {
  readonly label: string;
  readonly policy: Policy;
  readonly draft?: string;
}

/** The name a `name#hash` ref carries: everything before its last `#`. */
const nameOfRef = (ref: string): string => {
  const cut = ref.lastIndexOf("#");
  return cut === -1 ? ref : ref.slice(0, cut);
};

/**
 * The observed revisions of `name`, oldest first by the time each was first decided, one per ref.
 *
 * A revision is earlier when it was seen earlier and never when it last decided, so two revisions that decide alternately keep
 * their order, as the dock orders them (BEH-QD-1009). A record with no stamp sorts last, and ties keep the log's order.
 */
const observedRevisions = (entries: ReadonlyArray<TimelineEntry>, name: string): ReadonlyArray<Revision & { readonly firstAt: number }> => {
  const seen = new Map<string, Revision & { firstAt: number }>();
  for (const entry of entries) {
    if (entry._tag !== "TimelineDecision") continue;
    const ref = entry.decision.policyRef;
    if (ref === undefined || nameOfRef(ref) !== name) continue;
    const at = Number.isFinite(entry.at) ? entry.at : Infinity;
    const held = seen.get(ref);
    if (held === undefined) seen.set(ref, { label: ref, policy: entry.decision.policy, firstAt: at });
    else held.firstAt = Math.min(held.firstAt, at);
  }
  return Arr.sort([...seen.values()], Order.mapInput(Order.Number, (revision: { readonly firstAt: number }) => revision.firstAt));
};

/** The node a path names, walking down from the root, as the dock's Diff view reads the branch a row is about. */
const nodeAt = (root: InspectNode, path: string): InspectNode | undefined => {
  let node: InspectNode | undefined = root;
  while (node !== undefined && node.path !== path) {
    node = node.children.find((child) => path === child.path || path.startsWith(`${child.path}.`));
  }
  return node;
};

/** One row of a list, in the dock's words: the branch an allow came in through lives in the newer policy's tree, and one that went out in the older's. */
const rowOf = (direction: "Widening" | "Narrowing", row: DiffRow, older: Policy, newer: Policy): DiffRowAnswer => {
  const question = policyDiffText.questionParts(row.witness);
  const side = direction === "Widening" ? { policy: newer, outcome: row.draft } : { policy: older, outcome: row.loaded };
  const branch =
    side.outcome._tag === "Decided"
      ? (nodeAt(inspect(side.policy, side.outcome.decision.trace), row.path)?.label ?? row.path)
      : row.path;
  const parts: LeadParts = {
    action: question.action,
    resource: question.resource,
    branch: row.kind === "verdict" ? branch : row.path,
    fields: policyDiffText.fieldsWords(row.draft),
    obligation: direction === "Widening" ? policyDiffText.obligationWords(row.loaded, row.draft) : policyDiffText.obligationWords(row.draft, row.loaded),
  };
  return {
    kind: row.kind,
    path: row.path,
    lead: untrusted(policyDiffText.lead(direction, row.kind, parts), "reason"),
    witness: untrusted(policyDiffText.witness(question, row.loaded, row.draft), "reason"),
    affected: untrusted(policyDiffText.affected(row.affected), "reason"),
  };
};

const failureOf = (failure: DiffFailure) => untrusted(policyDiffText.failure(policyDiffText.questionParts(failure.question), failure), "reason");

const limitOf = (limit: DiffLimit) => ({ kind: limit._tag, line: untrusted(policyDiffText.limit(limit), "reason") });

/** The answer a diff of `older` and `newer` makes: the dock's words for each row, failure and limit. */
const answerOf = (diff: PolicyDiff, older: Revision, newer: Revision): DiffAnswer => {
  const compared = { from: untrusted(older.label, "id"), to: untrusted(newer.label, "id") };
  return Match.value(diff).pipe(
    Match.tagsExhaustive({
      Identical: (): DiffAnswer => ({ _tag: "Identical", compared, message: policyDiffText.identical }),
      Diffed: (diffed): DiffAnswer => ({
        _tag: "Diffed",
        compared,
        summary: policyDiffText.summary({
          widenings: diffed.widenings.length,
          narrowings: diffed.narrowings.length,
          failures: diffed.failures.length,
          evaluated: diffed.evaluated,
        }),
        widenings: diffed.widenings.map((row) => rowOf("Widening", row, older.policy, newer.policy)),
        narrowings: diffed.narrowings.map((row) => rowOf("Narrowing", row, older.policy, newer.policy)),
        failures: diffed.failures.map(failureOf),
        allowedWhereLoadedFailed: diffed.allowedWhereLoadedFailed,
        evaluated: diffed.evaluated,
        limits: diffed.limits.map(limitOf),
      }),
    }),
  );
};

/** The first question of each input: a later one asking the same thing adds a run and no information. */
const distinctInputs = (questions: ReadonlyArray<DiffQuestion>): ReadonlyArray<DiffQuestion> => {
  const seen = MutableHashSet.empty<DiffQuestion["input"]>();
  return questions.filter(({ input }) => {
    if (MutableHashSet.has(seen, input)) return false;
    MutableHashSet.add(seen, input);
    return true;
  });
};

/**
 * The questions the held decisions of either revision asked, each on the input its record calibrates to.
 *
 * A record that does not reproduce under its seed (withheld, failed, erased or unreproducible) asks nothing: this tool synthesises
 * no question, so the answer's `QuestionsOnly` limit states how many were asked.
 */
const recordedQuestions = (entries: ReadonlyArray<TimelineEntry>, older: Policy, newer: Policy) =>
  Effect.gen(function* () {
    const questions: Array<DiffQuestion> = [];
    for (const entry of entries) {
      if (entry._tag !== "TimelineDecision") continue;
      if (!Equal.equals(entry.decision.policy, older) && !Equal.equals(entry.decision.policy, newer)) continue;
      const seed = yield* replaySeed(entry);
      if (ReplaySeed.$is("Calibrated")(seed)) {
        questions.push({ from: "Recorded", subjectId: seed.input.subject.id, input: seed.input });
      }
    }
    return distinctInputs(questions);
  });

/**
 * The handler of `diff_policy` for one upstream: `read` first, then one read of the backlog projected by `using`, then the two
 * revisions, then `policyDiff` over the recorded questions.
 *
 * The backlog is read once, for the revisions and for the questions both. A revision a reference names is the catalogue's before a
 * record's (`resolvePolicy`), the newest is the catalogue's own policy of the name when it is not one already seen, and with no
 * revision before the newest there is nothing to compare (`NoEarlierRevision`). Nothing is evaluated outside `policyDiff`, which
 * runs every question sealed under fixtures and the deterministic clock (INV-QD-491), so no port route of the upstream is asked.
 */
export const diffHandler =
  (upstream: Upstream, using: Redaction, catalogue: CatalogueWire | undefined, drafts?: DraftOverlayShape | undefined) =>
  (query: DiffParameters): Effect.Effect<DiffAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "diff_policy");
      const backlog = yield* readBacklog(upstream).pipe(Effect.scoped, Effect.mapError(toolRefusal));
      const observed = backlog.map((stored) => projected(stored, using));
      const entries = ingestAll(emptyTimeline({ capacity: Math.max(DEFAULT_TIMELINE_CAPACITY, observed.length) }), observed).entries;
      const unknown = (ref: string): ToolRefusal => ({ _tag: "UnknownPolicy", ref: untrusted(ref, "id") });
      // A name the caller gave is the overlay's draft before it is a catalogue's policy or a held decision's ref, and says so.
      const named = (ref: string): Effect.Effect<Revision, ToolRefusal> =>
        Effect.flatMap(draftOf(drafts, ref), (draft) =>
          draft !== undefined
            ? Effect.succeed<Revision>({ label: ref, policy: draft, draft: ref })
            : Effect.fromResult(
                Result.map(resolvePolicy(ref, catalogue, observed), (policy): Revision => ({ label: ref, policy })),
              ),
        );

      const seen = observedRevisions(entries, query.policy);
      const declared = resolvePolicy(query.policy, catalogue, []);
      const chain: ReadonlyArray<Revision> =
        Result.isSuccess(declared) && !seen.some((revision) => Equal.equals(revision.policy, declared.success))
          ? [...seen, { label: query.policy, policy: declared.success }]
          : seen;

      // The caller's own draft of the policy's name is the newest revision when no `to` was given, and the loaded policy, the
      // newest of the chain, is the one before it.
      const drafted = query.to === undefined && drafts !== undefined ? yield* draftOf(drafts, query.policy) : undefined;
      const newer: Revision | undefined =
        drafted !== undefined
          ? { label: query.policy, policy: drafted, draft: query.policy }
          : query.to === undefined
            ? chain.at(-1)
            : yield* named(query.to);
      if (newer === undefined) return yield* Effect.fail(unknown(query.policy));
      // The revision just before the newest one seen; `-1` (the newest is first, or is no revision seen) names none.
      const before =
        drafted !== undefined
          ? chain.length - 1
          : chain.findLastIndex((revision) => Equal.equals(revision.policy, newer.policy)) - 1;
      const older = query.from === undefined ? chain[before] : yield* named(query.from);
      const names = [older, newer].flatMap((revision) => (revision?.draft === undefined ? [] : [revision.draft]));
      if (older === undefined) return measuredAnswer<DiffAnswer>({ _tag: "NoEarlierRevision", revisions: chain.length }, names);

      const questions = yield* recordedQuestions(entries, older.policy, newer.policy);
      return measuredAnswer(answerOf(yield* policyDiff(older.policy, newer.policy, questions), older, newer), names);
    });
