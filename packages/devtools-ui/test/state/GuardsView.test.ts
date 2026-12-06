import { describe, expect, it } from "vitest";
import { GatePolicy, definePolicies, hasPermission, permission } from "@qadi/core";
import type { GateInstance, GateState } from "@qadi/core";
import { emptyTimeline, entryKey, ingestAll } from "@qadi/devtools";
import {
  DecisionLink,
  Why,
  decisionButtonText,
  decisionLinkOf,
  highlightControl,
  noDecisionText,
  popoverActionText,
  popoverDialogName,
  popoverTitleText,
  popoverViewOf,
  resourceText,
  stateWordOf,
} from "../../src/state/GuardsView.ts";
import { stored } from "../support/timelines.ts";

const policy = hasPermission(permission("doc", "read"));
const catalog = definePolicies({ canRead: policy });

const guard = (fields: Partial<GateInstance> = {}): GateInstance => ({
  id: "g1",
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy }),
  state: "Allowed",
  decisionId: undefined,
  resource: undefined,
  element: undefined,
  ...fields,
});

const timeline = ingestAll(emptyTimeline(), [stored("e1", 1)]);

describe("stateWordOf (DVISL-07)", () => {
  it("words each of the five states, the two that are not answers alike", () => {
    const words: ReadonlyArray<readonly [GateState, string]> = [
      ["Allowed", "Allowed"],
      ["Denied", "Denied"],
      ["Pending", "Checking"],
      ["Rechecking", "Checking"],
      ["Failed", "Failed"],
    ];
    for (const [state, word] of words) expect(stateWordOf(state)).toBe(word);
  });
});

describe("resourceText", () => {
  it("is the id when it is a string, and the field names when it is not", () => {
    expect(resourceText({ id: "doc-1", owner: "a" })).toBe("doc-1");
    expect(resourceText({ id: 7, owner: "a" })).toBe("id, owner");
  });
});

describe("decisionLinkOf (DVISL-07, ADR-QD-243)", () => {
  it("links a decision the timeline holds, and gives the model's reason for every other case", () => {
    const [entry] = timeline.entries;
    expect(decisionLinkOf(guard({ decisionId: "e1" }), timeline)).toEqual(
      DecisionLink.Linked({ evaluationId: "e1", entryKey: entry === undefined ? "" : entryKey(entry) }),
    );
    expect(decisionLinkOf(guard({ decisionId: "gone" }), timeline)).toEqual(
      DecisionLink.Unlinked({ reason: "not in this log: evicted or not yet arrived" }),
    );
    expect(decisionLinkOf(guard({ state: "Pending" }), timeline)).toEqual(
      DecisionLink.Unlinked({ reason: "waiting for its first decision" }),
    );
    expect(decisionLinkOf(guard({ state: "Rechecking" }), timeline)).toEqual(DecisionLink.Unlinked({ reason: "re-checking" }));
    expect(decisionLinkOf(guard({ state: "Failed" }), timeline)).toEqual(DecisionLink.Unlinked({ reason: "failed" }));
    expect(decisionLinkOf(guard(), timeline)).toEqual(DecisionLink.Unlinked({ reason: "this gate reported no decision id" }));
  });
});

describe("popoverViewOf (DVISL-07)", () => {
  it("names an inline policy, the resource and the state, and links a held decision", () => {
    const view = popoverViewOf(guard({ decisionId: "e1", resource: { id: "doc-1" } }), timeline, "doc:read");

    expect(view).toMatchObject({ tag: "Allow", kind: "Can", binding: "react", state: "State: Allowed", policy: "inline policy · doc-1" });
    expect(DecisionLink.$is("Linked")(view.link)).toBe(true);
    expect(Why.$is("Lines")(view.why)).toBe(true);
  });

  it("names a referenced policy by its group's label, and drops the resource when there is none", () => {
    const view = popoverViewOf(guard({ policy: GatePolicy.Ref({ ref: catalog.ref("canRead") }) }), timeline, "canRead");

    expect(view.policy).toBe("canRead");
  });

  it("says why there is no explanation, the failed check in its own words", () => {
    expect(popoverViewOf(guard({ state: "Failed" }), timeline, undefined).why).toEqual(Why.Sentence({ text: "No explanation: the check failed." }));
    expect(popoverViewOf(guard({ state: "Rechecking" }), timeline, undefined).why).toEqual(Why.Sentence({ text: "No explanation: re-checking." }));
  });
});

describe("the popover's words (DVISL-07, INV-QD-478)", () => {
  it("names the kind and binding after the tag, the decision by its short id, and the missing decision by its reason", () => {
    expect(popoverTitleText({ kind: "Can", binding: "react" })).toBe(" · Can · react");
    expect(decisionButtonText("0123456789abcdef")).toBe("Decision 01234567");
    expect(noDecisionText("re-checking")).toBe("No decision to link: re-checking.");
  });

  it("offers the inspector for a linked guard and the Guards tab for an unlinked one", () => {
    expect(popoverActionText(DecisionLink.Linked({ evaluationId: "e1", entryKey: "k" }))).toBe("Open in inspector");
    expect(popoverActionText(DecisionLink.Unlinked({ reason: "r" }))).toBe("Open in Guards");
  });

  it("names the dialog by the guard's kind, or plainly when the guard is gone", () => {
    expect(popoverDialogName("Can")).toBe("Guard: Can");
    expect(popoverDialogName(undefined)).toBe("Guard");
  });
});

describe("highlightControl (DVISL-05)", () => {
  it("counts only the guards that have an element, and offers no command when none has", () => {
    const none = highlightControl([guard({ id: "a" }), guard({ id: "b" })]);

    expect(none).toEqual({ text: "highlight 0", ids: undefined, title: "none of these guards has an element to point at" });

    const host = document.createElement("div");
    document.body.appendChild(host);
    const some = highlightControl([guard({ id: "a", element: host }), guard({ id: "b" })]);
    host.remove();

    expect(some).toEqual({ text: "highlight 1", ids: ["a"], title: undefined });
  });
});
