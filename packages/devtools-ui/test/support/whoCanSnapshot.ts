/**
 * A who-can session's snapshot and answers built by hand, for the tests of what a view or the mount reads of one: nothing here
 * runs who can, so each state is as the test says.
 */
import * as HashMap from "effect/HashMap";
import { WhoCan, WhoCanState } from "@qadi/devtools";
import type { WhoCanAnswer } from "@qadi/devtools";
import type { WhoCanSnapshot } from "../../src/state/WhoCanView.ts";
import { aliceCandidate, allowing, denying, doc1, editorCandidate, mayEdit, noRoleCandidate } from "./matrixGrid.ts";
import { noGrants } from "./matrixSnapshot.ts";

/** A granted snapshot with the question's one action and resource picked and nothing run; `change` overrides what a case is about. */
export const whoCanSnapshot = (change: Partial<WhoCanSnapshot> = {}): WhoCanSnapshot => ({
  offered: true,
  actions: ["edit"],
  resources: [doc1],
  action: "edit",
  resource: doc1,
  plan: undefined,
  missing: [],
  state: WhoCanState.Idle(),
  remedies: undefined,
  ...change,
});

/** The three candidates the answer's lists hold: the editor allowed, alice denied and the no-role subject not captured. */
export const answerOf = (change: Partial<WhoCanAnswer> = {}): WhoCanAnswer => ({
  allowed: [WhoCan.Allowed({ candidate: editorCandidate, decision: allowing("e-1"), fields: undefined, obligations: [], path: ["hasPermission docs:edit"] })],
  denied: [WhoCan.Denied({ candidate: aliceCandidate, decision: denying("e-2"), closest: undefined })],
  failed: [WhoCan.NotCaptured({ candidate: noRoleCandidate, port: "AttributeResolver" })],
  limits: [],
  measured: {
    question: { policy: mayEdit, action: "edit", resource: doc1, candidates: [editorCandidate, aliceCandidate, noRoleCandidate], source: { _tag: "Fixtures" }, faults: HashMap.empty() },
    source: { _tag: "Fixtures" },
    faults: HashMap.empty(),
    grants: noGrants,
    catalogueHash: 0,
    withDirectory: false,
    ranAt: 0,
  },
  completed: false,
  ...change,
});

export const heldAnswer = (answer: WhoCanAnswer = answerOf()) => WhoCanState.Held({ answer, stale: [], partial: undefined });
