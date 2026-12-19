/**
 * Choosing another subject from the Sandbox tab, end to end (ADR-QD-248, BEH-QD-1041, DVEXR-03, T-126-108): `Another subject`,
 * the `Subject` select, the controller's switch, the detail line that names the subject and the one announcement.
 *
 * Everything is a press on a rendered control over a stub seam, and what is read is the DOM a viewer sees and the sentence the
 * dock's polite region said.
 */
import { describe, expect, it, vi } from "vitest";
import { makeSubject } from "@qadi/core";
import { CandidateSubject, dockText, sandboxText } from "@qadi/devtools";
import { politeLog } from "../support/politeLog.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { choose, found, pressAnother, sandboxNow, startSandbox, subjectSelect, viewAsDock } from "../support/subjectSelect.ts";
import { inAct } from "./act.ts";

const editorPhrase = "any subject holding role editor";

describe("choosing another subject while the sandbox is on", () => {
  it("switches the sandbox to the chosen role, names it in the detail line and says the switch once", async () => {
    const { dock, stub } = await viewAsDock(stubSeam(makeSubject({ id: "u1" })));
    await startSandbox(dock);
    const log = politeLog(dock);

    await pressAnother(dock);
    expect(dock.within.getByRole("button", dockText.sandbox.anotherSubject).getAttribute("aria-pressed")).toBe("true");
    await choose(dock, editorPhrase);
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));

    const sandbox = sandboxNow(dock);
    expect(sandbox?.asYourself).toBe(false);
    expect(sandbox?.subject._tag).toBe("Role");
    expect(stub.entries[1]?.subject.id).toBe("role:editor");
    if (sandbox === undefined) throw new Error("the sandbox ended");
    expect(found(dock, "qadi-sandbox-detail")?.textContent).toBe(sandboxText.tab.onDetail(sandbox, undefined));
    expect(found(dock, "qadi-sandbox-detail")?.textContent).toContain(editorPhrase);
    expect(log.said).toEqual([sandboxText.switchedAnnounced(sandbox, undefined)]);
    log.stop();
  });

  it("keeps the select showing the choice and returns to the page's own subject through `Yourself`, said once", async () => {
    const { dock, stub } = await viewAsDock(stubSeam(makeSubject({ id: "u1" })));
    await startSandbox(dock);
    await pressAnother(dock);
    await choose(dock, editorPhrase);
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));
    const log = politeLog(dock);

    await inAct(() => dock.within.getByRole("button", dockText.sandbox.yourself).click());
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(3)));

    expect(sandboxNow(dock)?.asYourself).toBe(true);
    expect(stub.entries[2]?.subject.id).toBe("u1");
    expect(dock.within.getByRole("button", dockText.sandbox.yourself).getAttribute("aria-pressed")).toBe("true");
    expect(found(dock, "qadi-sandbox-subject")).toBeNull();
    expect(log.said.length).toBe(1);
    log.stop();
  });

  it("selects the chosen option in the select", async () => {
    const { dock, stub } = await viewAsDock();
    await startSandbox(dock);
    await pressAnother(dock);
    await choose(dock, "a subject with no role");
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));

    expect(sandboxNow(dock)?.subject).toEqual(CandidateSubject.NoRole());
    expect(subjectSelect(dock).selectedOptions[0]?.textContent).toBe("a subject with no role");
  });
});
