/**
 * The dock the app mounts is handed the page's own log: a decision made in the browser is a `Client` row.
 *
 * The stream over `/api` is stubbed to a refusal, so whatever the Log shows came from the in-process source.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasRole } from "@qadi/core";
import { Can, QadiProvider } from "@qadi/react";
import { atoms } from "../src/client/atoms.ts";
import { Dock } from "../src/client/Dock.tsx";
import { catalogue } from "../src/domain/policies.ts";
import { allRoles } from "../src/domain/roles.ts";
import { users } from "../src/domain/subjects.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Mounts the app's dock inside the app's provider beside one guard, and opens it from its pill. */
const openDock = async (): Promise<ShadowRoot> => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 403 }));
  const first = users[0];
  if (first === undefined) throw new Error("nothing to evaluate with");
  const { container } = render(
    <QadiProvider atoms={atoms} subject={first.subject}>
      <Can policy={hasRole("Editor")}>asked</Can>
      <Dock catalogue={{ policies: catalogue, roles: allRoles }} />
    </QadiProvider>,
  );
  const root = await waitFor(() => {
    const found = Array.from(container.querySelectorAll("div")).find((div) => div.shadowRoot !== null)?.shadowRoot;
    if (!found?.querySelector("button.qd-pill")) throw new Error("no pill yet");
    return found;
  });
  fireEvent.click(root.querySelector("button.qd-pill") as HTMLButtonElement);
  return root;
};

describe("the app's dock", () => {
  it("shows a decision the page made in the browser as a Client row in the Log", async () => {
    const root = await openDock();

    await waitFor(
      () => {
        const environments = Array.from(root.querySelectorAll('[role="row"]:not([aria-rowindex="1"]) .qd-col-env'));
        expect(environments.map((cell) => cell.textContent)).toContain("Client");
      },
      { timeout: 3000 },
    );
  });

  it("lists the example's named policies on the Policies tab", async () => {
    const root = await openDock();
    const tab = await waitFor(() => {
      const found = Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'))
        .find((element) => element.textContent?.includes("Policies"));
      if (found === undefined) throw new Error("no Policies tab");
      return found;
    });
    fireEvent.click(tab);

    await waitFor(() => expect(root.textContent).toContain("canPublishArticle"));
  });
});
