/**
 * The question form's directory control (ADR-QD-248, BEH-QD-1021, BEH-QD-1030, INV-QD-498): present only under the who-can
 * grant, one button that reads the host's directory and, once it has, reads it again, the model's sentence for each state of
 * the read, and no button at all where the host gave no directory.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeSubject } from "@qadi/core";
import { dockText, matrixText } from "@qadi/devtools";
import { one, press } from "../support/accessFixtures.ts";
import { grantedDock } from "../support/grants.ts";
import { inAct } from "./act.ts";

afterEach(() => vi.unstubAllGlobals());

const waitOffered = (dock: Awaited<ReturnType<typeof grantedDock>>) =>
  inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directoryOffered).toBe(true)));

describe("the directory control", () => {
  it("reads the directory when its button is pressed, and the same button then offers to read it again", async () => {
    let reads = 0;
    const subjects = {
      list: () =>
        Effect.sync(() => {
          reads += 1;
          return [makeSubject({ id: "dora" })];
        }),
    };
    const dock = await grantedDock({ whoCan: true }, { subjects });
    await waitOffered(dock);
    const button = one(dock, "qadi-access-directory-load");
    expect([button?.textContent, reads]).toEqual([dockText.access.form.loadDirectory(false), 0]);
    expect(one(dock, "qadi-access-directory-sentence")?.textContent).toBe(matrixText.directory(dock.model.matrix.getSnapshot().directory));

    await press(button);
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directory._tag).toBe("Loaded")));

    expect(one(dock, "qadi-access-directory-load")).toBe(button);
    expect(button?.textContent).toBe(dockText.access.form.loadDirectory(true));
    expect(reads).toBe(1);
    expect(one(dock, "qadi-access-directory-sentence")?.textContent).toBe(matrixText.directory(dock.model.matrix.getSnapshot().directory));
  });

  it("says a failing directory in the model's sentence and lists none of its subjects", async () => {
    const dock = await grantedDock({ whoCan: true }, { subjects: { list: () => Effect.fail({ _tag: "DirectoryDown" }) } });
    await waitOffered(dock);

    await press(one(dock, "qadi-access-directory-load"));
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directory._tag).toBe("DirectoryFailed")));

    const sentence = one(dock, "qadi-access-directory-sentence");
    expect(sentence?.textContent).toBe(matrixText.directory(dock.model.matrix.getSnapshot().directory));
    expect(sentence?.className).toContain("qd-ink--error");
    expect(dock.model.matrix.getSnapshot().candidates.candidates.filter((candidate) => candidate._tag === "Directory")).toEqual([]);
  });

  it("holds the toggle that includes the loaded subjects, pressed by default and written to the question", async () => {
    const dock = await grantedDock({ whoCan: true }, { subjects: { list: () => Effect.succeed([makeSubject({ id: "dora" })]) } });
    await waitOffered(dock);
    const toggle = one(dock, "qadi-access-directory-toggle");
    expect([toggle?.textContent, toggle?.getAttribute("aria-pressed")]).toEqual([dockText.access.form.directoryToggle, "true"]);

    await press(toggle);

    expect(dock.model.matrix.getSnapshot().draft.directory).toBe(false);
    expect(one(dock, "qadi-access-directory-toggle")?.getAttribute("aria-pressed")).toBe("false");
  });

  it("offers a muted sentence and no button where the host gave no directory", async () => {
    const dock = await grantedDock({ whoCan: true });
    await waitOffered(dock);

    expect(one(dock, "qadi-access-directory-sentence")?.textContent).toBe(matrixText.directory({ _tag: "NoDirectory" }));
    expect(one(dock, "qadi-access-directory-sentence")?.className).not.toContain("qd-ink--error");
    // The sentence is body text, not the 11px label size (UI review item 9).
    expect(one(dock, "qadi-access-directory-sentence")?.className).not.toContain("qd-small");
    expect([one(dock, "qadi-access-directory-load"), one(dock, "qadi-access-directory-toggle")]).toEqual([null, null]);
  });
});
