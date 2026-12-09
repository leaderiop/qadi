/**
 * What the coverage tests of the island share: a policy with a branch no decision reaches, the record of one
 * decision that reached the other, and the steps that open the Policies tab over it.
 *
 * A fixtures module and not an export of a test file, because importing a test file runs its tests again.
 */
import { allOf, anyOf, hasAction, hasRole } from "@qadi/core";
import type { Policy, StoredRecord } from "@qadi/core";
import { Allow, Decided, makeSubjectId } from "@qadi/core";
import type { AllowingTrace } from "@qadi/core";
import { decisionRecord } from "./records.ts";
import { goTo, mountOpen } from "./fixtures.ts";
import type { MountedDock } from "./mountDock.ts";

/** The editor branch, then an admin branch nothing below reaches. */
export const editorOrAdmin: Policy = anyOf([allOf([hasRole("editor"), hasAction("read")]), hasRole("admin")]);

const leaf: AllowingTrace = { policyTag: "HasRole", allowed: true, children: [], obligations: [] };

/** The editor branch allowed, so the anyOf stopped before its second branch. */
const editorTrace: AllowingTrace = {
  policyTag: "AnyOf",
  allowed: true,
  children: [{ policyTag: "AllOf", allowed: true, children: [leaf, { ...leaf, policyTag: "HasAction" }], obligations: [] }],
  obligations: [],
};

/** One recorded allow of `editorOrAdmin` that reached its editor branch. */
export const editorAllowed = (options?: { readonly at?: number; readonly evaluationId?: string }): StoredRecord => {
  const evaluationId = options?.evaluationId ?? "ev-1";
  return decisionRecord({
    evaluationId,
    ...(options?.at === undefined ? {} : { at: options.at }),
    policy: editorOrAdmin,
    outcome: new Decided({
      decision: new Allow({ evaluationId, subjectId: makeSubjectId("alice"), durationMillis: 1, trace: editorTrace }),
    }),
  });
};

/** A dock open on the Policies tab over `records`. */
export const policiesOver = async (
  records: ReadonlyArray<StoredRecord>,
  options: Parameters<typeof mountOpen>[1] = {},
): Promise<MountedDock> => {
  const dock = await mountOpen(records, options);
  await goTo(dock, /^Policies/);
  return dock;
};

/** The element a test id names, or `null`. */
export const one = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid=${id}]`);

/** The node rows of the drawn tree, by path. */
export const rowsByPath = (dock: MountedDock): ReadonlyMap<string, HTMLElement> =>
  new Map(
    Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-node]")).flatMap((node) => {
      const path = node.getAttribute("data-path");
      const row = node.querySelector<HTMLElement>(":scope > .qd-node");
      return path === null || row === null ? [] : [[path, row] as const];
    }),
  );
