/**
 * A viewer the server did not grant who can finds no directory subject in the Sandbox tab's `Subject` select, and one it did
 * finds them (ADR-QD-248, BEH-QD-1041, INV-QD-498, T-126-107).
 *
 * The dock is mounted twice over the same host directory: behind a who-can route that answers 403, and behind one that answers
 * 204 with the directory loaded. The refused select is scanned for the word and for the group, and the host's directory is
 * counted: a refused viewer never reads it. A group is absent, never empty or disabled.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeSubject } from "@qadi/core";
import { CandidateSubject, dockText, sandboxText } from "@qadi/devtools";
import { stubGrants } from "../support/grants.ts";
import type { GrantScript } from "../support/grants.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { politeLog } from "../support/politeLog.ts";
import { choose, optionsOf, pressAnother, sandboxNow, startSandbox, subjectSelect, viewAsDock } from "../support/subjectSelect.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { inAct } from "./act.ts";

afterEach(() => vi.unstubAllGlobals());

const dana = makeSubject({ id: "dana" });

/** A dock on the Sandbox tab behind the stubbed grant routes, over a host directory of one subject whose reads are counted. */
const dockFor = async (script: GrantScript): Promise<{ readonly dock: MountedDock; readonly reads: () => number }> => {
  const probes = stubGrants(script);
  let reads = 0;
  const { dock } = await viewAsDock(stubSeam(), {
    url: "/api",
    diagnostics: { intervalMillis: 20 },
    subjects: {
      list: () =>
        Effect.sync(() => {
          reads += 1;
          return [dana];
        }),
    },
  });
  await inAct(() => vi.waitFor(() => expect(probes.whoCanProbes()).toBeGreaterThanOrEqual(1)));
  if (script.whoCan) await inAct(() => vi.waitFor(() => expect(dock.model.grants.getSnapshot().whoCan._tag).toBe("Granted")));
  return { dock, reads: () => reads };
};

describe("a viewer refused who can", () => {
  it("finds no directory subject, group or word in the select, and the directory is never read", async () => {
    const { dock, reads } = await dockFor({ whoCan: false });
    await inAct(() => dock.model.matrix.loadDirectory());
    await pressAnother(dock);

    const options = optionsOf(dock);
    expect(dock.model.grants.getSnapshot().whoCan._tag).toBe("NotGranted");
    expect(options.join("\n")).not.toMatch(/directory/i);
    expect(subjectSelect(dock).textContent).not.toMatch(/directory/i);
    expect(dock.root.querySelector("[data-testid=qadi-sandbox-subject-directory]")).toBeNull();
    expect(reads()).toBe(0);
  });

  it("refuses a directory subject chosen by a script, and the sandbox keeps deciding as the page's own subject", async () => {
    const { dock } = await dockFor({ whoCan: false });
    await startSandbox(dock);

    const result = await inAct(() => Effect.runPromise(dock.sessions.sandbox.setSubject(CandidateSubject.Directory({ subject: dana, seenInLog: false }))));

    expect(result).toEqual({ _tag: "Refused", reason: "DirectoryNotGranted" });
    expect(sandboxNow(dock)?.asYourself).toBe(true);
  });
});

describe("a viewer granted who can", () => {
  it("finds the directory group and its option once the directory is loaded, and chooses it", async () => {
    const { dock, reads } = await dockFor({ whoCan: true });
    await startSandbox(dock);
    await pressAnother(dock);
    expect(optionsOf(dock).join("\n")).not.toMatch(/directory/i);

    await inAct(() => dock.model.matrix.loadDirectory());
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directory._tag).toBe("Loaded")));

    expect(reads()).toBe(1);
    expect(optionsOf(dock)).toContain(`[${dockText.sandbox.directorySubjects}]`);
    expect(optionsOf(dock)).toContain("dana (directory)");
    const log = politeLog(dock);
    await choose(dock, "dana (directory)");
    await inAct(() => vi.waitFor(() => expect(sandboxNow(dock)?.subject._tag).toBe("Directory")));
    expect(log.said.length).toBe(1);
    expect(log.said[0]).toContain("dana (directory)");
    log.stop();
  });

  it("ends a sandbox deciding as a directory subject when the grant is withdrawn, and says so once", async () => {
    const { dock } = await dockFor({ whoCan: true });
    await inAct(() => dock.model.matrix.loadDirectory());
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directory._tag).toBe("Loaded")));
    await startSandbox(dock);
    await pressAnother(dock);
    await choose(dock, "dana (directory)");
    await inAct(() => vi.waitFor(() => expect(sandboxNow(dock)?.subject._tag).toBe("Directory")));
    const log = politeLog(dock);

    await inAct(() => dock.model.configure({}));
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull()));

    expect(log.said).toEqual([sandboxText.withdrawnAnnounced]);
    log.stop();
  });
});
