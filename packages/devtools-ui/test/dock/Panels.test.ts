import { createElement } from "react";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Allow,
  Decided,
  DecisionRecord,
  NO_DROPS,
  StoredRecord,
  Withheld,
  denyWhen,
  hasPermission,
  hasRelationship,
  hasRole,
  makeSubjectId,
  obligation,
  permission,
  permitWhen,
  role,
  rules,
} from "@qadi/core";
import type { RuleEffect, Trace } from "@qadi/core";
import { FAILURE_IS_NOT_A_DENIAL, WiringRead, entryKey, explanationAlert, inspect as inspectPolicy } from "@qadi/devtools";
import type { InspectNode, PortCall, PortCallCollector, PortCallLog, Source, Verdict, WiringReport } from "@qadi/devtools";
import { PolicyTree } from "../../src/dock/panels/PolicyTree.tsx";
import { VerdictTag } from "../../src/dock/panels/VerdictTag.tsx";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { orphan, stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";
import { drawAlone } from "./draw.ts";

beforeEach(() => localStorage.clear());

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

const settled = (dock: MountedDock, rows: number): Promise<void> =>
  inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(rows)));

/** Mounts a dock holding `records`, open on the Log tab. */
const openWith = async (records: ReadonlyArray<StoredRecord>, capacity = 50): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ capacity, source: sourceOf(records) }));
  await settled(dock, records.length);
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  return dock;
};

/** Selects the entry whose evaluation id is `id`, as a click on its row does, and returns the open tabpanel. */
const inspect = async (dock: MountedDock, id: string): Promise<HTMLElement> => {
  const row = dock.model.dock.getSnapshot().rows.find((candidate) => candidate.entry.evaluationId === id);
  if (row === undefined) throw new Error(`no row ${id}`);
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  return dock.within.getByRole("tabpanel", "Inspector");
};

const text = (element: Element | null): string | undefined => element?.textContent ?? undefined;

const trace = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] } as const;

/** An allow with a field set and one duty, stored as a decision record. */
const grantingRecord = (id: string, at: number): StoredRecord =>
  new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: id,
      at,
      subjectId: makeSubjectId("alice"),
      policy: hasPermission(permission("doc", "read")),
      outcome: new Decided({
        decision: new Allow({
          evaluationId: id,
          subjectId: makeSubjectId("alice"),
          durationMillis: 1,
          // A decision reads its field set and its duties from its trace.
          trace: { ...trace, visibleFields: ["id", "title"], obligations: [obligation("audit")] },
        }),
      }),
    }),
  });

const withheldRecord = (id: string, at: number): StoredRecord =>
  new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: id,
      at,
      subjectId: makeSubjectId("alice"),
      policy: hasPermission(permission("doc", "read")),
      outcome: new Withheld({ kept: "Deny" }),
    }),
  });

describe("the Inspector renders a selected decision inside the island (DVISL-05, ADR-QD-242)", () => {
  it("Enter on a log row opens the Inspector tabpanel with that decision's evaluation id and verdict tag (DVISL-05)", async () => {
    const dock = await openWith([stored("e0", 0), stored("e1", 1, "deny")]);
    const row = dock.within.queryAllByRole("row").find((candidate) => candidate.querySelector(".qd-col-id")?.textContent === "e1");
    if (row === undefined) throw new Error("no row e1");
    await inAct(() => row.focus());
    await inAct(() => row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));

    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    const panel = dock.within.getByRole("tabpanel", "Inspector");
    expect(text(panel.querySelector("[data-testid=qadi-inspector-id]"))).toBe("e1");
    const tag = panel.querySelector("[data-verdict]");
    expect(tag?.textContent).toBe("DENY");
    expect(tag?.getAttribute("data-treatment")).toBe("Deny");
    expect(text(panel.querySelector("[data-environment]"))).toBe("Server");
    // A denial opens on Why not (ADR-QD-246); the explanation tree is one tab away.
    await inAct(() => dock.within.getByRole("tab", "Explanation").click());
    expect(panel.querySelector("[data-testid=qadi-explanation] [data-status=Denied]")).not.toBeNull();
  });

  it("says so in words when nothing is selected, and when the selected decision has left the bounded log", async () => {
    const dock = await openWith([stored("e0", 0), stored("e1", 1)], 2);
    await inAct(() => dock.within.getByRole("tab", "Inspector").click());
    expect(text(dock.within.getByRole("tabpanel"))).toBe("Select a decision to inspect it.");

    const panel = await inspect(dock, "e0");
    expect(panel.querySelector("[data-testid=qadi-inspector]")).not.toBeNull();
    await inAct(() => dock.model.timeline.acceptMany([stored("e2", 2), stored("e3", 3)]));
    expect(text(dock.within.getByRole("tabpanel"))).toBe(
      "That decision has scrolled out of the log — the buffer is bounded, and it was dropped to make room.",
    );
  });
});

describe("the Inspector's panels, one per outcome, with today's words", () => {
  it("an allow shows its tree, its fields, its duties and the cache sentence, and a replay button that moves to the simulator", async () => {
    const dock = await openWith([grantingRecord("g0", 0)]);
    const panel = await inspect(dock, "g0");

    expect(panel.querySelector("[data-testid=qadi-explanation] [data-status=Allowed]")).not.toBeNull();
    expect(text(panel.querySelector("[data-testid=qadi-fields-some]"))).toBe("id, title");
    const duties = text(panel.querySelector("[data-testid=qadi-obligations]")) ?? "";
    expect(duties).toContain("audit");
    expect(duties).toContain("binding");
    expect(text(panel.querySelector("[data-testid=qadi-obligation-state]"))).toBe(
      "Outcome not yet reported. An undischarged binding duty turns this allow into a refusal at the enforcement boundary.",
    );
    expect(text(panel.querySelector("[data-testid=qadi-cache-state]"))).toBe("no cache was consulted");
    expect(text(panel.querySelector("[data-verdict]"))).toBe("ALLOW");

    await inAct(() => panel.querySelector<HTMLElement>("[data-testid=qadi-replay]")?.click());
    expect(dock.model.dock.getSnapshot().tab).toBe("simulator");
  });

  it("a failed evaluation says no verdict was reached, names the error and draws no tree, field or duty panel", async () => {
    const dock = await openWith([stored("f0", 0, "fail")]);
    const panel = await inspect(dock, "f0");

    expect(text(panel.querySelector("[data-verdict]"))).toBe("ERROR");
    expect(text(panel.querySelector("[data-testid=qadi-failure-tag]"))).toBe("MissingResource");
    expect(text(panel.querySelector("[data-testid=qadi-failure]"))).toContain(FAILURE_IS_NOT_A_DENIAL);
    expect(text(panel.querySelector("[data-testid=qadi-failure] .qd-insp-heading"))).toBe("error — no verdict was reached");
    for (const absent of ["qadi-explanation", "qadi-fields", "qadi-obligations"]) {
      expect(panel.querySelector(`[data-testid=${absent}]`), absent).toBeNull();
    }
  });

  it("a withheld record says withheld and what its redaction kept, with no tree and no failure", async () => {
    const dock = await openWith([withheldRecord("w0", 0)]);
    const panel = await inspect(dock, "w0");

    const withheld = text(panel.querySelector("[data-testid=qadi-withheld]")) ?? "";
    expect(withheld).toContain("withheld");
    expect(withheld).toContain("Deny");
    expect(panel.querySelector("[data-testid=qadi-explanation]")).toBeNull();
    expect(panel.querySelector("[data-testid=qadi-failure]")).toBeNull();
  });

  it("an obligation outcome whose decision never arrived says there is nothing to explain, and offers no replay", async () => {
    const dock = await openWith([orphan("o0", 0)]);
    const panel = await inspect(dock, "o0");

    expect(text(panel.querySelector("[data-verdict]"))).toBe("NO DECISION");
    expect(text(panel.querySelector("[data-testid=qadi-orphan]"))).toContain("so there is nothing to explain");
    expect(panel.querySelector("[data-testid=qadi-replay]")).toBeNull();
  });
});

describe("the Policies tab renders today's policy list and tree inside the island (DVISL-05, ADR-QD-242)", () => {
  it("lists each policy with its count and shows the first policy's tree with no verdict, all inside the shadow root", async () => {
    const dock = await openWith([stored("e0", 0), stored("e1", 1), stored("e2", 2, "deny")]);
    await inAct(() => dock.within.getByRole("tab", /^Policies/).click());

    const panel = dock.within.getByRole("tabpanel");
    const items = Array.from(panel.querySelectorAll("[data-testid=qadi-policy-rail-item]"));
    expect(items.length).toBe(1);
    expect(items[0]?.textContent).toContain("3 decisions");
    const nodes = panel.querySelectorAll("[data-testid=qadi-node]");
    expect(nodes.length).toBeGreaterThan(0);
    expect(text(nodes[0] ?? null)).toContain("doc:read");
    // A rule shown without an evaluation states no verdict (INV-QD-041).
    expect(panel.querySelectorAll("[data-status]").length).toBe(0);
    expect(dock.container.querySelector("[data-testid=qadi-policies]")).toBeNull();
  });

  it("says where policies come from when the log has seen none", async () => {
    const dock = await openWith([]);
    await inAct(() => dock.within.getByRole("tab", /^Policies/).click());
    const empty = text(dock.within.getByRole("tabpanel")) ?? "";
    expect(empty).toContain("log has seen");
    expect(empty).toContain("catalogue");
  });
});

const write = permission("doc", "write");
const comment = permission("doc", "comment");
const commenter = role({ name: "commenter", permissions: [comment] });
const viewer = role({ name: "viewer", permissions: [permission("doc", "read")], inherits: [commenter] });
const editor = role({ name: "editor", permissions: [write], inherits: [viewer] });

const quiet = sourceOf([]);

/** Mounts a dock over no records with `options`, opens it, and selects `tab`; returns the open tabpanel. */
const showing = async (tab: RegExp, options: Parameters<typeof mountDock>[0]): Promise<{ readonly dock: MountedDock; readonly panel: HTMLElement }> => {
  const dock = await inAct(() => mountDock({ source: quiet, ...options }));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.within.getByRole("tab", tab).click());
  return { dock, panel: dock.within.getByRole("tabpanel") };
};

describe("the Roles tab renders today's role viewer inside the island (DVISL-05, ADR-QD-242)", () => {
  it("draws the inheritance chain indented by depth, counts own against inherited, and marks where each permission came from", async () => {
    const { panel } = await showing(/^Roles/, { catalogue: { roles: [editor] } });

    const nodes = Array.from(panel.querySelectorAll<HTMLElement>("[data-testid=qadi-role-node]"));
    expect(nodes.map((node) => node.getAttribute("data-role"))).toEqual(["editor", "viewer", "commenter"]);
    expect(nodes.map((node) => node.style.getPropertyValue("--qd-depth"))).toEqual(["0", "1", "2"]);
    expect(text(panel.querySelector("[data-testid=qadi-role-counts]"))).toContain("1 own · 2 inherited");
    const grants = Array.from(panel.querySelectorAll("[data-testid=qadi-grant]")).map((grant) => grant.textContent ?? "");
    expect(grants.some((grant) => grant.includes("doc:write") && grant.includes("own"))).toBe(true);
    expect(grants.some((grant) => grant.includes("doc:comment") && grant.includes("via viewer → commenter"))).toBe(true);
    expect(text(panel.querySelector("[data-testid=qadi-cycle-note]"))).toContain("A by-value role cannot express a cycle");
    expect(panel.querySelectorAll("[data-testid=qadi-role-chip]").length).toBe(0);
  });

  it("switches between roles with chips, and says where roles come from when there are none", async () => {
    const { dock, panel } = await showing(/^Roles/, { catalogue: { roles: [editor, commenter] } });
    expect(text(panel.querySelector("[data-testid=qadi-role-counts]"))).toContain("editor");
    const chips = panel.querySelectorAll<HTMLElement>("[data-testid=qadi-role-chip]");
    await inAct(() => chips[1]?.click());
    expect(text(dock.within.getByRole("tabpanel").querySelector("[data-testid=qadi-role-counts]"))).toContain("commenter");

    const empty = await showing(/^Roles/, {});
    expect(text(empty.panel.querySelector("[data-testid=qadi-roles-empty]"))).toContain("not something the log can observe");
  });

  it("exposes the chosen role on its chip as aria-pressed, true on the chosen chip and false on the others (ledger L-107)", async () => {
    const { dock, panel } = await showing(/^Roles/, { catalogue: { roles: [editor, commenter] } });
    const pressed = (root: Element): ReadonlyArray<string | null> =>
      Array.from(root.querySelectorAll("[data-testid=qadi-role-chip]")).map((chip) => chip.getAttribute("aria-pressed"));
    expect(pressed(panel)).toEqual(["true", "false"]);
    await inAct(() => panel.querySelectorAll<HTMLElement>("[data-testid=qadi-role-chip]")[1]?.click());
    expect(pressed(dock.within.getByRole("tabpanel"))).toEqual(["false", "true"]);
  });

  it("states the parent names the role graph dropped, and follows a configure of them", async () => {
    const { dock, panel } = await showing(/^Roles/, { catalogue: { roles: [editor] }, unknownParents: ["ghost", "phantom"] });
    expect(text(panel.querySelector("[data-testid=qadi-unknown-parents]"))).toBe(
      "⚠ dropped unknown parents: ghost, phantom — those roles grant less than their author wrote.",
    );
    await inAct(() => dock.handle.configure({ source: quiet, catalogue: { roles: [editor] }, unknownParents: [] }));
    expect(dock.within.getByRole("tabpanel").querySelector("[data-testid=qadi-unknown-parents]")).toBeNull();
  });
});

const report: WiringReport = {
  ports: [
    {
      port: "AttributeResolver",
      name: "attributeResolverNone",
      required: true,
      present: true,
      defaulted: true,
      consequence: "a missing attribute resolves to undefined, so an attribute policy denies",
    },
    {
      port: "RelationshipResolver",
      name: "relationships",
      required: true,
      present: true,
      defaulted: false,
      consequence: "a relationship check denies",
    },
    { port: "EvaluationId", name: undefined, required: true, present: true, defaulted: undefined, consequence: "ids repeat" },
  ],
  cache: { present: true, size: 3 },
};

const longAttribute = `clearance-${"x".repeat(120)}`;

const attributeCall: PortCall = {
  _tag: "AttributeResolver",
  span: "qadi.attribute",
  traceId: "trace-1",
  spanId: "span-1",
  interpreter: undefined,
  at: 1_000,
  durationMillis: 1.25,
  subjectId: "alice",
  attribute: longAttribute,
  resolved: true,
};

const portCalls: PortCallLog = { calls: [attributeCall], dropped: 0, capacity: 200 };

const wired = { reading: { wiring: WiringRead.Read({ report }), activity: [], portCalls } } as const;

describe("the Services tab renders today's cards inside the island (DVISL-05, ADR-QD-242)", () => {
  it("renders a region labelled Wired services with a Services heading, a card per port and the cache card", async () => {
    const { panel } = await showing(/^Services/, wired);

    const region = panel.querySelector("[role=region]");
    expect(region?.getAttribute("aria-label")).toBe("Wired services");
    expect(text(region?.querySelector("h2") ?? null)).toBe("Services");
    const cards = Array.from(panel.querySelectorAll("[data-testid=qadi-port]"));
    expect(cards.map((card) => card.getAttribute("data-port"))).toEqual(["AttributeResolver", "RelationshipResolver", "EvaluationId"]);
    expect(text(panel.querySelector("[data-testid=qadi-cache-size]"))).toBe("3 completed entries");
    expect(panel.querySelector("[data-testid=qadi-cache-card]")).not.toBeNull();
    expect(text(panel.querySelector("[data-testid=qadi-activity-scope]"))).toContain("Call counts are process-wide aggregates");
  });

  it("a service that is not a port reads 'not a port', a port nothing asked reads 'never called', and a default reads in the warning ink", async () => {
    const { panel } = await showing(/^Services/, wired);
    const card = (port: string): Element | undefined => Array.from(panel.querySelectorAll("[data-testid=qadi-port]")).find((c) => c.getAttribute("data-port") === port);

    expect(text(card("EvaluationId")?.querySelector("[data-testid=qadi-port-activity]") ?? null)).toBe("not a port");
    expect(text(card("RelationshipResolver")?.querySelector("[data-testid=qadi-port-activity]") ?? null)).toBe("never called");
    expect(text(card("AttributeResolver")?.querySelector("[data-testid=qadi-port-state]") ?? null)).toBe("defaulted — attributeResolverNone");
    expect(card("AttributeResolver")?.querySelector("[data-testid=qadi-port-consequence]")?.classList.contains("qd-ink--error")).toBe(true);
    expect(card("RelationshipResolver")?.querySelector("[data-testid=qadi-port-consequence]")?.classList.contains("qd-ink--error")).toBe(false);
  });

  it("states each wiring outcome in words: no layer handed, and a layer that failed to build", async () => {
    const absent = await showing(/^Services/, { reading: { wiring: WiringRead.NotHanded() }, diagnostics: {} });
    await inAct(() => vi.waitFor(() => expect(absent.dock.within.getByRole("tabpanel").querySelector("[data-testid=qadi-wiring-absent]")).not.toBeNull()));
    expect(text(absent.dock.within.getByRole("tabpanel").querySelector("[data-testid=qadi-wiring-absent]"))).toContain("No layer was handed to the dock");

    const failed = await showing(/^Services/, { reading: { wiring: WiringRead.Failed({ reason: "the layer blew up" }) } });
    expect(text(failed.panel.querySelector("[data-testid=qadi-wiring-failed]"))).toContain("the layer blew up");
    expect(failed.panel.querySelector("[data-testid=qadi-port]")).toBeNull();
  });
});

const emptyLog: PortCallLog = { calls: [], dropped: 0, capacity: 10 };

/** A collector whose snapshot throws from its `failAt`th call to its `lastFailure`th, and answers an empty log outside them. */
const collectorFailingAt = (failAt: number, lastFailure = Number.POSITIVE_INFINITY): PortCallCollector => {
  let calls = 0;
  return {
    layer: Layer.empty,
    snapshot: Effect.sync(() => {
      calls += 1;
      if (calls >= failAt && calls <= lastFailure) throw new Error("the sampler blew up");
      return emptyLog;
    }),
  };
};

describe("the diagnostics stop in the Services tab says one sentence in the root's alert (DVISL-06, ADR-QD-242)", () => {
  const stopped = async (failAt: number, intervalMillis?: number, lastFailure?: number): Promise<{ readonly dock: MountedDock; readonly panel: HTMLElement }> => {
    const dock = await inAct(() =>
      mountDock({ source: quiet, diagnostics: { collector: collectorFailingAt(failAt, lastFailure), ...(intervalMillis === undefined ? {} : { intervalMillis }) } }),
    );
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[role=alert]")?.textContent).not.toBe("")));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.within.getByRole("tab", /^Services/).click());
    return { dock, panel: dock.within.getByRole("tabpanel") };
  };

  it("a sampled and an unsampled stop each show their card here, non-live, with exactly one alert in the dock", async () => {
    for (const [failAt, interval] of [[2, 5], [1, undefined]] as const) {
      const { dock, panel } = await stopped(failAt, interval);
      const card = panel.querySelector("[data-testid=qadi-stop-card]");
      expect(card).not.toBeNull();
      expect(card?.textContent).toContain("Diagnostics stopped.");
      expect(card?.querySelectorAll("[role=alert], [aria-live]").length).toBe(0);
      expect(card?.getAttribute("role")).toBeNull();
      expect(panel.querySelectorAll("[role=alert], [aria-live]").length).toBe(0);
      expect(dock.root.querySelectorAll("[role=alert]").length).toBe(1);
      expect(dock.root.querySelector("[role=alert]")?.textContent).toBe(explanationAlert(dock.model.explanation.getSnapshot()));
      expect(card?.querySelector("details")?.open).toBe(false);
      expect(dock.within.getByRole("button", "Restart diagnostics")).not.toBeNull();
    }
  });

  it("holds the reason in the collapsed block and never in the alert, and Restart removes the card", async () => {
    const { dock, panel } = await stopped(1, undefined, 1);
    expect(dock.root.querySelector("[role=alert]")?.textContent).not.toContain("the sampler blew up");
    expect(panel.querySelector("[data-testid=qadi-stop-reason]")?.textContent).toContain("the sampler blew up");
    await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
    expect(dock.within.getByRole("tabpanel").querySelector("[data-testid=qadi-stop-card]")).toBeNull();
  });

  it("says the first sample is awaited as plain text while the poll is starting, with nothing live in it", async () => {
    const waiting: PortCallCollector = { layer: Layer.empty, snapshot: Effect.never };
    const { panel } = await showing(/^Services/, { diagnostics: { collector: waiting } });
    const note = panel.querySelector("[data-testid=qadi-diagnostics-starting]");
    expect(text(note)).toContain("Waiting for the first sample.");
    expect(note?.querySelectorAll("[role], [aria-live]").length).toBe(0);
  });
});

describe("a verdict mark is drawn from one treatment, and a denial never looks like a failure (INV-QD-006, ADR-QD-242)", () => {
  /** One component drawn alone into a host outside any dock, so a node or a tag is read without a decision around it. */
  const drawn = drawAlone;

  const tree = (node: InspectNode, showStatus = true) => createElement(PolicyTree, { node, showStatus });

  const nodeOf = (status: InspectNode["status"]): InspectNode => ({
    path: "$",
    kind: "Requirement",
    label: "doc:read",
    detail: undefined,
    status,
    reason: status === "Denied" ? "missing permission" : undefined,
    undetermined: false,
    visibleFields: undefined,
    restrictsFields: undefined,
    obligations: [],
    effect: undefined,
    precedence: undefined,
    children: [],
  });

  const markOf = (host: ParentNode): HTMLElement | null => host.querySelector<HTMLElement>("[data-testid=qadi-node] > div > span");

  /** What the island's stylesheet declares for a rule of `selector`, the way a browser computes the cascade for a lone rule. */
  const declared = (selector: string): ReadonlyMap<string, string> => declarationsOf(ISLAND_CSS, selector);

  it("a denied node is not drawn in the error amber", async () => {
    const host = await drawn(tree(nodeOf("Denied")));
    const mark = markOf(host);

    expect(mark?.textContent).toBe("✗");
    expect(mark?.className).toContain("qd-ink--deny");
    expect(mark?.className).not.toContain("qd-ink--error");
    expect(declared(".qd-ink--deny").get("color")).toBeDefined();
    expect(declared(".qd-ink--deny").get("color")).not.toBe(declared(".qd-ink--error").get("color"));
    expect(host.querySelector<HTMLElement>("[data-testid=qadi-node]")?.dataset["status"]).toBe("Denied");
  });

  it("hides each status glyph from a screen reader and says the status in visually hidden words", async () => {
    for (const [status, words] of [
      ["Allowed", "ALLOW"],
      ["Denied", "DENY"],
      ["NeverResolved", "NOT REACHED"],
    ] as const) {
      const host = await drawn(tree(nodeOf(status)));
      const mark = markOf(host);

      expect(mark?.getAttribute("aria-hidden")).toBe("true");
      expect(mark?.nextElementSibling?.className).toBe("qd-visually-hidden");
      expect(mark?.nextElementSibling?.textContent).toBe(words);
    }
  });

  it("says a denial could not be established beside the marked node only, and only with statuses shown", async () => {
    const memberTable = rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("reader"))], {
      combining: "DenyOverrides",
    });
    const refusal: Trace = {
      policyTag: "Rules",
      allowed: false,
      reason: "rules[0] could not be established",
      undetermined: true,
      children: [
        {
          policyTag: "HasRelationship",
          allowed: false,
          reason: "no resolver could confirm the relationship",
          undetermined: true,
          children: [],
          obligations: [],
        },
      ],
      obligations: [],
    };
    const root = inspectPolicy(memberTable, refusal);

    const shown = await drawn(tree(root));
    const rows = shown.querySelectorAll<HTMLElement>("[data-testid=qadi-node]");
    expect(rows).toHaveLength(3);
    // rows[0] is the table, rows[1] the deny row, rows[2] the permit row that never ran.
    expect(rows[1]?.querySelector("[data-undetermined=true]")).not.toBeNull();
    expect(rows[2]?.querySelector("[data-undetermined]")).toBeNull();
    const marks = shown.querySelectorAll<HTMLElement>("[data-undetermined]");
    expect(marks).toHaveLength(2);
    expect(marks[0]?.textContent?.trim()).toBe("could not be established");
    // In brackets after the reason, as core's `renderTrace` prints it, so the two never read as one sentence.
    expect(rows[1]?.textContent).toContain("no resolver could confirm the relationship(could not be established)");

    const hidden = await drawn(tree(root, false));
    expect(hidden.querySelector("[data-undetermined]")).toBeNull();
    expect(hidden.textContent ?? "").not.toContain("could not be established");
  });

  it("marks each node with the state its treatment came from", async () => {
    const host = await drawn(tree(nodeOf("NeverResolved")));

    expect(markOf(host)?.dataset["treatment"]).toBe("NotReached");
  });

  /**
   * Every value outside the closed union a rule's effect can hold in process, as JSON text, or `undefined`
   * for one left out, each built through `JSON.parse` (ADR-QD-006 rejects them all on decode, so only a
   * policy built in code carries one).
   */
  const OUTSIDE_EFFECTS: ReadonlyArray<string | undefined> = [
    '"Xor"',
    '"deny"',
    '""',
    '"toString"',
    '"constructor"',
    '"__proto__"',
    '"hasOwnProperty"',
    "42",
    "true",
    "{}",
    "null",
    undefined,
    '"permit"',
  ];

  const effectFrom = (json: string | undefined): RuleEffect => {
    const held: { readonly effect: RuleEffect } = JSON.parse(json === undefined ? "{}" : `{"effect":${json}}`);
    return held.effect;
  };

  it("a rule effect outside its closed union renders as deny when, and never throws", async () => {
    for (const json of OUTSIDE_EFFECTS) {
      const policy = rules([{ condition: hasPermission(permission("doc", "read")), effect: effectFrom(json) }]);
      const host = await drawn(tree(inspectPolicy(policy, undefined), false));
      const words = host.textContent ?? "";

      expect(words, json ?? "undefined").toContain("deny when");
      expect(words, json ?? "undefined").not.toContain("xor when");
    }
  });

  it("keeps its labels and its data-verdict, and names its treatment", async () => {
    const host = await drawn(
      createElement("div", null, ...(["Allow", "Deny", "Error", "Unknown"] as const).map((verdict) => createElement(VerdictTag, { key: verdict, verdict }))),
    );
    for (const [verdict, label] of [
      ["Allow", "ALLOW"],
      ["Deny", "DENY"],
      ["Error", "ERROR"],
      ["Unknown", "NO DECISION"],
    ] as const satisfies ReadonlyArray<readonly [Verdict, string]>) {
      const tag = Array.from(host.querySelectorAll<HTMLElement>("[data-verdict]")).find((one) => one.textContent === label);
      expect(tag?.dataset["verdict"], label).toBe(verdict);
      expect(tag?.dataset["treatment"], label).toBe(verdict);
    }
  });

  it("draws a denial solid and a failure outlined", async () => {
    const host = await drawn(
      createElement("div", null, createElement(VerdictTag, { verdict: "Deny" }), createElement(VerdictTag, { verdict: "Error" })),
    );
    const tags = Array.from(host.querySelectorAll<HTMLElement>("[data-verdict]"));
    const deny = tags.find((one) => one.textContent === "DENY");
    const error = tags.find((one) => one.textContent === "ERROR");

    expect(deny?.className).toContain("qd-verdict--deny");
    expect(error?.className).toContain("qd-verdict--error");
    // Solid is a filled background and a heavier weight; outlined is no fill and a coloured border.
    expect(declared(".qd-verdict--deny").get("background")).not.toBe("transparent");
    expect(declared(".qd-verdict--deny").get("font-weight")).toBe("600");
    expect(declared(".qd-verdict--error").get("background")).toBe("transparent");
    // The failure is outlined in the error colour itself, not in any colour at all.
    expect(declared(".qd-verdict--error").get("border-color")).toBe("var(--qd-warn)");
    expect(declared(".qd-verdict--error").get("color")).toBe("var(--qd-warn)");
    expect(declared(".qd-verdict--deny").get("color")).not.toBe(declared(".qd-verdict--error").get("color"));
  });
});
