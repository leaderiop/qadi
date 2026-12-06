import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Allow,
  Decided,
  DecisionRecord,
  NO_DROPS,
  StoredRecord,
  Withheld,
  hasPermission,
  makeSubjectId,
  obligation,
  permission,
} from "@qadi/core";
import { FAILURE_IS_NOT_A_DENIAL, entryKey } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { orphan, stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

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
  await inAct(() => dock.within.getByRole("button", /^Open Qadi devtools/).click());
  return dock;
};

/** Selects the entry whose evaluation id is `id`, as a click on its row does, and returns the open tabpanel. */
const inspect = async (dock: MountedDock, id: string): Promise<HTMLElement> => {
  const row = dock.model.dock.getSnapshot().rows.find((candidate) => candidate.entry.evaluationId === id);
  if (row === undefined) throw new Error(`no row ${id}`);
  await inAct(() => dock.model.dock.select(entryKey(row.entry)));
  return dock.within.getByRole("tabpanel");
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
    const row = dock.within.queryAllByRole("row").find((candidate) => candidate.querySelector(".qd-col-evaluation")?.textContent === "e1");
    if (row === undefined) throw new Error("no row e1");
    await inAct(() => row.focus());
    await inAct(() => row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));

    expect(dock.model.dock.getSnapshot().tab).toBe("inspector");
    const panel = dock.within.getByRole("tabpanel");
    expect(text(panel.querySelector("[data-testid=qadi-inspector-id]"))).toBe("e1");
    const tag = panel.querySelector("[data-verdict]");
    expect(tag?.textContent).toBe("DENY");
    expect(tag?.getAttribute("data-treatment")).toBe("Deny");
    expect(text(panel.querySelector("[data-environment]"))).toBe("Server");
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
